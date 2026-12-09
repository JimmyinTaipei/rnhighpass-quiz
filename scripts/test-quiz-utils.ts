/**
 * S-1 驗證腳本：
 *   1. quiz-utils.ts 答案解析與對錯判定單元測試（含 dev mode console.warn）
 *   2. 全題庫 public/content-data（papers + chapters）新舊邏輯逐題比對（不一致應為 0）
 *   3. answer-grading.ts 伺服器重算對錯、輸入過濾、Worker 快取與 quizMode 白名單測試
 *   4. mock-exam/session.ts validateSession 壞存檔驗證測試
 *
 * 執行：node --experimental-strip-types scripts/test-quiz-utils.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as QuizUtilsMod from "../src/lib/quiz-utils";
import type * as AnswerGradingMod from "../src/lib/answer-grading";
import type * as SessionMod from "../src/lib/mock-exam/session";
import type { MockQuestion } from "../src/lib/mock-exam/data";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = path.join(ROOT, "public", "content-data");

// Node --experimental-strip-types 支援剝除 .ts 型別，但 ESM 預設不補齊無副檔名的 .ts 相對匯入；
// 掛上 resolve hook 讓 src/ 內既有的 extensionless import 可直接執行。
function tryResolveTs(basePath: string): string | null {
  for (const candidate of [basePath, `${basePath}.ts`, `${basePath}.tsx`, path.join(basePath, "index.ts")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

interface ResolveHookContext {
  parentURL?: string;
}
type NextResolve = (specifier: string, context: ResolveHookContext) => unknown;
interface ModuleWithRegisterHooks {
  registerHooks: (hooks: {
    resolve: (specifier: string, context: ResolveHookContext, nextResolve: NextResolve) => unknown;
  }) => void;
}

(module as unknown as ModuleWithRegisterHooks).registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const resolved = tryResolveTs(path.join(ROOT, "src", specifier.slice(2)));
      if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true };
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const resolved = tryResolveTs(path.resolve(parentDir, specifier));
      if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

// 舊版實作（對照基準，僅供比對全庫既有題目）
function legacyParseAcceptedAnswers(answer: string): string[] {
  const correctionMatch = answer.match(/^([A-D])\(原/);
  if (correctionMatch) return [correctionMatch[1]];
  const letters = answer.match(/[A-D]/g);
  return letters ? [...new Set(letters)] : [];
}

function legacyIsAnswerCorrect(answer: string, selected: string): boolean {
  const accepted = legacyParseAcceptedAnswers(answer);
  if (accepted.length === 0) return true;
  return accepted.includes(selected);
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function main() {
  const quizUtils = (await import("../src/lib/quiz-utils")) as typeof QuizUtilsMod;
  const grading = (await import("../src/lib/answer-grading")) as typeof AnswerGradingMod;
  const sessionMod = (await import("../src/lib/mock-exam/session")) as typeof SessionMod;

  const { isAnswerCorrect, isBonusAnswer, parseAcceptedAnswers } = quizUtils;
  const { createCachedAnswerLookup, isValidQuizMode, paperKeyOf, prepareGradedRows } = grading;
  const { validateSession } = sessionMod;

  console.log("=== 1. quiz-utils 答案解析與判定 ===");

  await test("選項順序：同一題＋同一種子永遠同一個順序（27e，跨頁返回不重洗）", () => {
    const q = { id: "114-3_FA_001", option_a: "甲", option_b: "乙", option_c: "丙", option_d: "丁" };
    const first = quizUtils.shuffledOptionOrder(q, 12345);
    for (let i = 0; i < 20; i++) assert.deepEqual(quizUtils.shuffledOptionOrder(q, 12345), first);
    assert.deepEqual([...first].sort(), ["A", "B", "C", "D"]);
  });

  await test("選項順序：不同種子、不同題號會洗出不同順序；沒給種子仍是亂數", () => {
    const base = { option_a: "甲", option_b: "乙", option_c: "丙", option_d: "丁" };
    const orders = new Set<string>();
    for (let seed = 0; seed < 60; seed++) orders.add(quizUtils.shuffledOptionOrder({ ...base, id: "q1" }, seed).join(""));
    assert.ok(orders.size >= 12, `60 個種子只洗出 ${orders.size} 種順序`);
    const byId = new Set<string>();
    for (let n = 1; n <= 40; n++) byId.add(quizUtils.shuffledOptionOrder({ ...base, id: `114-3_FA_${n}` }, 777).join(""));
    assert.ok(byId.size >= 8, `40 題同一種子只洗出 ${byId.size} 種順序`);
    const randoms = new Set<string>();
    for (let i = 0; i < 60; i++) randoms.add(quizUtils.shuffledOptionOrder({ ...base, id: "q1" }).join(""));
    assert.ok(randoms.size > 1);
  });

  await test("選項順序：選項有空白（整題印在圖裡）不打亂，帶種子也一樣", () => {
    const q = { id: "x", option_a: "", option_b: "", option_c: "", option_d: "" };
    assert.deepEqual(quizUtils.shuffledOptionOrder(q, 99), ["A", "B", "C", "D"]);
  });

  await test("單一字母（A–D）", () => {
    for (const k of ["A", "B", "C", "D"]) {
      assert.deepEqual(parseAcceptedAnswers(k), [k]);
      assert.equal(isAnswerCorrect(k, k), true);
      assert.equal(isAnswerCorrect(k, k === "A" ? "B" : "A"), false);
      assert.equal(isBonusAnswer(k), false);
    }
  });

  await test("送分與一律給分（含括號附註）", () => {
    for (const ans of ["送分", "送分(原為C)", "送分（原為C）", "一律給分", "本題一律給分"]) {
      assert.equal(isBonusAnswer(ans), true, ans);
      assert.deepEqual(parseAcceptedAnswers(ans), [], ans);
      assert.equal(isAnswerCorrect(ans, "A"), true, ans);
      assert.equal(isAnswerCorrect(ans, "D"), true, ans);
      assert.equal(isAnswerCorrect(ans, "__none__"), true, ans);
    }
  });

  await test("複選爭議題（B or D / B OR D / 小寫 / 三選）", () => {
    for (const ans of ["B or D", "B OR D", "b or d", " B  Or  D "]) {
      assert.deepEqual(parseAcceptedAnswers(ans), ["B", "D"], ans);
      assert.equal(isAnswerCorrect(ans, "B"), true, ans);
      assert.equal(isAnswerCorrect(ans, "D"), true, ans);
      assert.equal(isAnswerCorrect(ans, "A"), false, ans);
      assert.equal(isAnswerCorrect(ans, "C"), false, ans);
    }
    assert.deepEqual(parseAcceptedAnswers("B or C or D"), ["B", "C", "D"]);
    assert.equal(isAnswerCorrect("B or C or D", "C"), true);
    assert.equal(isAnswerCorrect("B or C or D", "A"), false);
  });

  await test("更正題（半形／全形括號、有無空白、原為／原給）", () => {
    for (const [ans, expected] of [
      ["A(原為C)", "A"],
      ["A (原為C)", "A"],
      ["A（原為C）", "A"],
      ["A （原為C）", "A"],
      ["C(原給D)", "C"],
      ["C (原給D)", "C"],
      ["d（原為a）", "D"],
    ] as const) {
      assert.deepEqual(parseAcceptedAnswers(ans), [expected], ans);
      assert.equal(isAnswerCorrect(ans, expected), true, ans);
      assert.equal(isAnswerCorrect(ans, expected === "A" ? "C" : "A"), false, ans);
    }
  });

  await test("空字串與無法解析答案回傳 false（開發模式 console.warn）", () => {
    const prevEnv = process.env.NODE_ENV;
    const warnings: string[] = [];
    const origWarn = console.warn;
    console.warn = (...args: unknown[]) => warnings.push(args.map(String).join(" "));
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "development";
      for (const bad of ["", "   ", "未知", "無答案", "error"]) {
        assert.equal(isBonusAnswer(bad), false, bad);
        assert.deepEqual(parseAcceptedAnswers(bad), [], bad);
        assert.equal(isAnswerCorrect(bad, "A"), false, bad);
        assert.equal(isAnswerCorrect(bad, "__none__"), false, bad);
      }
      assert.ok(warnings.length >= 5, "開發模式應輸出 console.warn");
    } finally {
      console.warn = origWarn;
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    }
  });

  await test("selected 小寫與前後空白正規化", () => {
    assert.equal(isAnswerCorrect("A", "a"), true);
    assert.equal(isAnswerCorrect("A", "  a \t"), true);
    assert.equal(isAnswerCorrect("B OR D", " d "), true);
    assert.equal(isAnswerCorrect("C(原給D)", " c\n"), true);
    assert.equal(isAnswerCorrect("A", " "), false);
    assert.equal(isAnswerCorrect("A", "E"), false);
  });

  console.log("\n=== 2. 全題庫 public/content-data 新舊判斷一致性掃描 ===");

  await test("掃描 papers 與 chapters 全部題目，新舊判斷不一致為 0 題", () => {
    const seen = new Map<string, string>();
    for (const subdir of ["papers", "chapters"]) {
      const dir = path.join(CONTENT_DIR, subdir);
      for (const file of fs.readdirSync(dir).sort()) {
        if (!file.endsWith(".json")) continue;
        const parsed = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as {
          questions?: { id: string; answer: string }[];
          cross_questions?: { id: string; answer: string }[];
        };
        for (const list of [parsed.questions ?? [], parsed.cross_questions ?? []]) {
          for (const q of list) {
            if (!seen.has(q.id)) seen.set(q.id, q.answer);
          }
        }
      }
    }

    assert.ok(seen.size > 9000, `應掃描到 9,000 題以上，實際 ${seen.size}`);
    const mismatches: string[] = [];
    const testSelections = ["A", "B", "C", "D", "__none__"];

    for (const [qid, answer] of seen.entries()) {
      const oldAcc = legacyParseAcceptedAnswers(answer);
      const newAcc = parseAcceptedAnswers(answer);
      let diff = JSON.stringify(oldAcc) !== JSON.stringify(newAcc);
      if (!diff) {
        for (const sel of testSelections) {
          if (legacyIsAnswerCorrect(answer, sel) !== isAnswerCorrect(answer, sel)) {
            diff = true;
            break;
          }
        }
      }
      if (diff) mismatches.push(`${qid} (${JSON.stringify(answer)})`);
    }

    console.log(`    已掃描題數：${seen.size} 題｜新舊判斷不一致：${mismatches.length} 題`);
    if (mismatches.length > 0) {
      console.error("    不一致題號：", mismatches.slice(0, 20));
    }
    assert.equal(mismatches.length, 0);
  });

  console.log("\n=== 3. answer-grading 伺服器重算與快取 ===");

  await test("偽造 isCorrect: true 但選錯選項 → 重算為 false；選對卻傳 false → 重算為 true", async () => {
    const lookup = createCachedAnswerLookup(async (paperKey) => {
      if (paperKey === "114-3_FA") {
        return [
          { id: "114-3_FA_001", answer: "B" },
          { id: "114-3_FA_002", answer: "送分" },
          { id: "114-3_FA_003", answer: "A (原為C)" },
          { id: "114-3_FA_004", answer: "B OR D" },
        ];
      }
      return null;
    });

    const graded = await prepareGradedRows(
      [
        { questionId: "114-3_FA_001", selectedOption: "A", isCorrect: true }, // 偽造答對，實際錯
        { questionId: "114-3_FA_001", selectedOption: " b ", isCorrect: false }, // 傳錯旗標，實際對
        { questionId: "114-3_FA_002", selectedOption: "d", isCorrect: false }, // 送分題
        { questionId: "114-3_FA_003", selectedOption: "C", isCorrect: true }, // 更正題舊答案算錯
        { questionId: "114-3_FA_004", selectedOption: " d ", isCorrect: false }, // 爭議題多正解
      ],
      lookup,
    );

    assert.deepEqual(graded, {
      ok: true,
      rows: [
        { q: "114-3_FA_001", o: "A", c: false },
        { q: "114-3_FA_001", o: "B", c: true },
        { q: "114-3_FA_002", o: "D", c: true },
        { q: "114-3_FA_003", o: "C", c: false },
        { q: "114-3_FA_004", o: "D", c: true },
      ],
    });
  });

  await test("不合法的題號、選項或查無題目只丟棄該列，不讓整批失敗", async () => {
    let loads = 0;
    const lookup = createCachedAnswerLookup(async (paperKey) => {
      loads += 1;
      if (paperKey === "106-2_makeup_MS") {
        return [{ id: "106-2_makeup_MS_001", answer: "C" }];
      }
      return null;
    });

    const graded = await prepareGradedRows(
      [
        { questionId: "bad-id", selectedOption: "A", isCorrect: true },
        { questionId: "106-2_makeup_MS_001", selectedOption: "E", isCorrect: true },
        { questionId: "106-2_makeup_MS_001", selectedOption: "AB", isCorrect: true },
        { questionId: "106-2_makeup_MS_001", selectedOption: "   ", isCorrect: true },
        { questionId: "999-9_ZZ_001", selectedOption: "A", isCorrect: true }, // 格式對但查無考卷
        { questionId: "106-2_makeup_MS_999", selectedOption: "A", isCorrect: true }, // 考卷存在但查無該題
        { questionId: "106-2_makeup_MS_001", selectedOption: " c ", isCorrect: false }, // 唯一合法列
      ],
      lookup,
    );

    assert.deepEqual(graded, { ok: true, rows: [{ q: "106-2_makeup_MS_001", o: "C", c: true }] });
    // 再查同一考卷應命中記憶體快取，不再呼叫 loadPaper
    const loadsBeforeSecondCall = loads;
    const graded2 = await prepareGradedRows(
      [{ questionId: "106-2_makeup_MS_001", selectedOption: "A", isCorrect: true }],
      lookup,
    );
    assert.deepEqual(graded2, { ok: true, rows: [{ q: "106-2_makeup_MS_001", o: "A", c: false }] });
    assert.equal(loads, loadsBeforeSecondCall, "同一考卷應命中 Worker 記憶體快取");
  });

  await test("真實靜態題庫（第 412 章真實題目）重算驗證", async () => {
    const ch412 = JSON.parse(
      fs.readFileSync(path.join(CONTENT_DIR, "chapters", "412.json"), "utf8"),
    ) as { questions: { id: string; answer: string }[] };
    const sample = ch412.questions.find((q) => ["A", "B", "C", "D"].includes(q.answer));
    assert.ok(sample, "412.json 應有單一字母正解題目");
    const wrongOpt = sample.answer === "A" ? "B" : "A";

    const realLookup = createCachedAnswerLookup(async (paperKey) => {
      const p = path.join(CONTENT_DIR, "papers", `${paperKey}.json`);
      if (!fs.existsSync(p)) return null;
      const d = JSON.parse(fs.readFileSync(p, "utf8")) as { questions: { id: string; answer: string }[] };
      return d.questions;
    });

    const res = await prepareGradedRows(
      [{ questionId: sample.id, selectedOption: wrongOpt, isCorrect: true }],
      realLookup,
    );
    assert.deepEqual(res, { ok: true, rows: [{ q: sample.id, o: wrongOpt, c: false }] });
    console.log(`    412 章抽驗題 ${sample.id}（正解 ${sample.answer}，傳選 ${wrongOpt}＋isCorrect:true → 重算 c=false）`);
  });

  await test("quizMode 白名單與 paperKeyOf 格式", () => {
    for (const m of ["quiz", "practice", "chapter", "exam", "mock", "mistakes", "review", "knowledge", "learn", "tag"]) {
      assert.equal(isValidQuizMode(m), true, m);
    }
    for (const bad of ["", "admin", "QUIZ", "mock ", null, 123, undefined]) {
      assert.equal(isValidQuizMode(bad), false, String(bad));
    }
    assert.equal(paperKeyOf("114-3_FA_032"), "114-3_FA");
    assert.equal(paperKeyOf("106-2_makeup_BM_001"), "106-2_makeup_BM");
    assert.equal(paperKeyOf("114-3_FA_032 "), null);
    assert.equal(paperKeyOf("../meta"), null);
  });

  console.log("\n=== 4. mock-exam/session validateSession 存檔驗證 ===");

  const mockQuestions: MockQuestion[] = [
    { id: "114-3_FA_001", question_no: 1, stem: "Q1", option_a: "a", option_b: "b", option_c: "c", option_d: "d", answer: "A", images: [] },
    { id: "114-3_FA_002", question_no: 2, stem: "Q2", option_a: "a", option_b: "b", option_c: "c", option_d: "d", answer: "B", images: [] },
  ];

  const validRaw = () => ({
    version: 1,
    startedAt: 1700000000000,
    finishedAt: null,
    orders: {
      "114-3_FA_001": ["B", "A", "D", "C"],
      "114-3_FA_002": ["A", "B", "C", "D"],
    },
    answers: { "114-3_FA_001": "A" },
    marks: { "114-3_FA_002": "triangle" },
    index: 1,
    zoom: 100,
    showScore: true,
  });

  await test("合法存檔通過；index 超界 clamp 到 [0, questions.length - 1]", () => {
    const ok = validateSession(validRaw(), mockQuestions);
    assert.ok(ok);
    assert.equal(ok.index, 1);

    const low = validateSession({ ...validRaw(), index: -5 }, mockQuestions);
    assert.ok(low);
    assert.equal(low.index, 0);

    const high = validateSession({ ...validRaw(), index: 99 }, mockQuestions);
    assert.ok(high);
    assert.equal(high.index, 1);
  });

  await test("index 非整數 → 回傳 null", () => {
    for (const badIdx of [1.5, NaN, Infinity, "0", null, undefined]) {
      assert.equal(validateSession({ ...validRaw(), index: badIdx }, mockQuestions), null);
    }
  });

  await test("orders 不合（缺字母、重複、含非 A-D、非陣列）→ 回傳 null", () => {
    const cases = [
      { ...validRaw().orders, "114-3_FA_001": ["A", "B", "C"] },
      { ...validRaw().orders, "114-3_FA_001": ["A", "A", "C", "D"] },
      { ...validRaw().orders, "114-3_FA_001": ["A", "B", "C", "E"] },
      { ...validRaw().orders, "114-3_FA_001": "ABCD" },
    ];
    for (const orders of cases) {
      assert.equal(validateSession({ ...validRaw(), orders }, mockQuestions), null);
    }
    assert.equal(validateSession({ ...validRaw(), orders: [] }, mockQuestions), null);
  });

  await test("answers / marks 非物件或值型別錯 → 回傳 null", () => {
    assert.equal(validateSession({ ...validRaw(), answers: null }, mockQuestions), null);
    assert.equal(validateSession({ ...validRaw(), answers: [] }, mockQuestions), null);
    assert.equal(validateSession({ ...validRaw(), answers: { "114-3_FA_001": "E" } }, mockQuestions), null);
    assert.equal(validateSession({ ...validRaw(), answers: { "114-3_FA_001": 1 } }, mockQuestions), null);

    assert.equal(validateSession({ ...validRaw(), marks: null }, mockQuestions), null);
    assert.equal(validateSession({ ...validRaw(), marks: [] }, mockQuestions), null);
    assert.equal(validateSession({ ...validRaw(), marks: { "114-3_FA_001": "star" } }, mockQuestions), null);
    assert.equal(validateSession({ ...validRaw(), marks: { "114-3_FA_001": true } }, mockQuestions), null);
  });

  console.log(`\n全部通過：${passed} 項測試`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
