/**
 * S-2 驗證腳本：
 *   1. answer-outbox.ts：加入、同題覆蓋、2,000 筆上限、分批補送、成功清除、失敗保留、髒資料防護
 *   2. answer-grading.ts：knownPapers 過濾不存在考卷不讀檔、超過 1,000 筆 / 60 份考卷回錯、無跨請求共用 Promise
 *   3. quiz-utils.ts：isValidQuestionAnswer（管理員編輯答案驗證）與送分判斷統一
 *   4. mock-exam/session.ts：濾掉非本卷 answers/marks 鍵、zoom 夾在 70–200、storage key 含 userId/guest
 *
 * 執行：node --experimental-strip-types scripts/test-answer-outbox.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as OutboxMod from "../src/lib/answer-outbox";
import type * as GradingMod from "../src/lib/answer-grading";
import type * as QuizUtilsMod from "../src/lib/quiz-utils";
import type * as SessionMod from "../src/lib/mock-exam/session";
import type { MockQuestion } from "../src/lib/mock-exam/data";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = path.join(ROOT, "public", "content-data");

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

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
    removeItem(key: string) {
      data.delete(key);
    },
  };
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function main() {
  const outbox = (await import("../src/lib/answer-outbox")) as typeof OutboxMod;
  const grading = (await import("../src/lib/answer-grading")) as typeof GradingMod;
  const quizUtils = (await import("../src/lib/quiz-utils")) as typeof QuizUtilsMod;
  const sessionMod = (await import("../src/lib/mock-exam/session")) as typeof SessionMod;

  const {
    ANSWER_OUTBOX_KEY,
    ANSWER_OUTBOX_MAX,
    chunkOutboxForSubmit,
    clearOutbox,
    enqueueOutbox,
    flushOutbox,
    readOutbox,
  } = outbox;
  const {
    createCachedAnswerLookup,
    MAX_SUBMIT_PAPERS,
    MAX_SUBMIT_ROWS,
    prepareGradedRows,
  } = grading;
  const { isValidQuestionAnswer } = quizUtils;
  const { sessionStorageKey, validateSession } = sessionMod;

  console.log("=== 1. answer-outbox 暫存與補送 ===");

  await test("加入 outbox 並寫入 answers:outbox:v1，正規化選項大小寫", () => {
    const store = createMemoryStorage();
    const res = enqueueOutbox(
      [
        { questionId: "114-3_FA_001", selectedOption: "a", at: 1000 },
        { questionId: "114-3_FA_002", selectedOption: " B ", at: 1001 },
        { questionId: "114-3_FA_003", selectedOption: "E", at: 1002 }, // 非 A–D 丟棄
      ],
      store,
    );
    assert.equal(res.length, 2);
    assert.deepEqual(readOutbox(store), [
      { questionId: "114-3_FA_001", selectedOption: "A", at: 1000 },
      { questionId: "114-3_FA_002", selectedOption: "B", at: 1001 },
    ]);
    assert.ok(store.getItem(ANSWER_OUTBOX_KEY));
  });

  await test("同題只留最新一筆（新 at 覆蓋舊值，舊 at 不覆蓋新值）", () => {
    const store = createMemoryStorage();
    enqueueOutbox([{ questionId: "114-3_FA_001", selectedOption: "A", at: 2000 }], store);
    enqueueOutbox([{ questionId: "114-3_FA_001", selectedOption: "C", at: 3000 }], store);
    enqueueOutbox([{ questionId: "114-3_FA_001", selectedOption: "D", at: 1000 }], store);
    assert.deepEqual(readOutbox(store), [
      { questionId: "114-3_FA_001", selectedOption: "C", at: 3000 },
    ]);
  });

  await test("上限 2,000 筆：超過時丟掉最舊、保留最新 2,000 筆", () => {
    assert.equal(ANSWER_OUTBOX_MAX, 2000);
    const store = createMemoryStorage();
    const rows = Array.from({ length: 2050 }, (_, i) => ({
      questionId: `114-3_FA_${String((i % 80) + 1).padStart(3, "0")}_${i}`,
      selectedOption: (["A", "B", "C", "D"] as const)[i % 4],
      at: 10_000 + i,
    }));
    const saved = enqueueOutbox(rows, store);
    assert.equal(saved.length, 2000);
    assert.equal(saved[0].at, 10_050);
    assert.equal(saved[saved.length - 1].at, 12_049);
    assert.equal(readOutbox(store).length, 2000);
  });

  await test("flushOutbox：失敗或例外時保留 outbox，恢復成功後清除並移除 key", async () => {
    const store = createMemoryStorage();
    enqueueOutbox(
      [
        { questionId: "114-3_FA_001", selectedOption: "A", at: 100 },
        { questionId: "114-3_FA_002", selectedOption: "B", at: 101 },
      ],
      store,
    );

    // 1. 離線（fetch 拋例外）
    const failThrow = await flushOutbox(
      async () => {
        throw new TypeError("Failed to fetch");
      },
      { storage: store },
    );
    assert.equal(failThrow.ok, false);
    assert.equal(failThrow.flushed, 0);
    assert.equal(failThrow.remaining, 2);
    assert.equal(readOutbox(store).length, 2);

    // 2. 伺服器回 ok: false（例如未登入或暫時錯誤）
    const failResp = await flushOutbox(
      async () => ({ ok: false, reason: "not_logged_in" }),
      { storage: store },
    );
    assert.equal(failResp.ok, false);
    assert.equal(failResp.remaining, 2);
    assert.equal(readOutbox(store).length, 2);

    // 3. 恢復連線成功送出 → 清空並移除 storage key
    const sentBatches: { questionId: string; selectedOption: string }[][] = [];
    let callbackCount = 0;
    const okRes = await flushOutbox(
      async (rows) => {
        sentBatches.push(rows);
        return { ok: true };
      },
      { storage: store, onBatchSuccess: () => { callbackCount += 1; } },
    );
    assert.equal(okRes.ok, true);
    assert.equal(okRes.flushed, 2);
    assert.equal(okRes.remaining, 0);
    assert.equal(callbackCount, 1);
    assert.equal(sentBatches.length, 1);
    assert.equal(store.getItem(ANSWER_OUTBOX_KEY), null);
  });

  await test("flushOutbox：送出期間同題新答不誤刪；橫跨 >50 份考卷自動切批", async () => {
    const store = createMemoryStorage();
    const entries = Array.from({ length: 65 }, (_, i) => ({
      questionId: `${String(100 + Math.floor(i / 5))}-${(i % 3) + 1}_FA_001`,
      selectedOption: "A",
      at: 500 + i,
    }));
    // 確保 65 筆落在不同考卷（用不同年份）
    const distinctPaperRows = Array.from({ length: 65 }, (_, i) => ({
      questionId: `${String(100 + i)}-1_FA_001`,
      selectedOption: "A",
      at: 500 + i,
    }));
    enqueueOutbox(distinctPaperRows, store);
    const chunks = chunkOutboxForSubmit(readOutbox(store));
    assert.equal(chunks.length, 2);
    assert.equal(chunks[0].length, 50);
    assert.equal(chunks[1].length, 15);
    assert.ok(entries.length > 0);

    // 送出中同一題更新為更新的 at，送完舊批後新答應保留在 outbox
    let firstBatch = true;
    const res = await flushOutbox(
      async () => {
        if (firstBatch) {
          firstBatch = false;
          enqueueOutbox([{ questionId: "100-1_FA_001", selectedOption: "D", at: 9999 }], store);
        }
        return { ok: true };
      },
      { storage: store },
    );
    assert.equal(res.ok, true);
    assert.equal(res.flushed, 65);
    assert.deepEqual(readOutbox(store), [
      { questionId: "100-1_FA_001", selectedOption: "D", at: 9999 },
    ]);
    clearOutbox(store);
    assert.equal(readOutbox(store).length, 0);
  });

  await test("outbox 讀到髒資料（非陣列、壞 JSON）回傳空陣列不報錯", () => {
    const store = createMemoryStorage();
    for (const bad of ["{bad json", "null", "123", '{"a":1}', '["oops", {"questionId": "", "selectedOption": "A", "at": 1}]']) {
      store.setItem(ANSWER_OUTBOX_KEY, bad);
      assert.deepEqual(readOutbox(store), []);
    }
  });

  console.log("\n=== 2. prepareGradedRows 上限與 knownPapers 過濾 ===");

  await test("不存在考卷經 meta.json 過濾後不觸發讀檔（0 次 loadPaper）", async () => {
    const meta = JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, "meta.json"), "utf8")) as {
      exam_papers: { exam_sitting: string; exam_group_id: string; is_makeup: boolean }[];
    };
    const knownPapers = new Set(
      meta.exam_papers.map((p) =>
        p.is_makeup ? `${p.exam_sitting}_makeup_${p.exam_group_id}` : `${p.exam_sitting}_${p.exam_group_id}`,
      ),
    );
    assert.ok(knownPapers.size >= 100);

    const readKeys: string[] = [];
    const lookup = createCachedAnswerLookup(async (paperKey) => {
      readKeys.push(paperKey);
      if (paperKey === "114-3_FA") return [{ id: "114-3_FA_001", answer: "B" }];
      return null;
    });

    // 全是假考卷 → 0 次讀檔
    const fakeOnly = await prepareGradedRows(
      [
        { questionId: "999-9_ZZ_001", selectedOption: "A" },
        { questionId: "888-1_FA_002", selectedOption: "B" },
      ],
      lookup,
      { knownPapers },
    );
    assert.deepEqual(fakeOnly, { ok: true, rows: [] });
    assert.deepEqual(readKeys, [], "不存在的考卷不應觸發任何讀檔");

    // 混雜真假考卷 → 只讀真考卷一次
    const mixed = await prepareGradedRows(
      [
        { questionId: "999-9_ZZ_001", selectedOption: "A" },
        { questionId: "114-3_FA_001", selectedOption: "B" },
        { questionId: "114-3_FA_001", selectedOption: "A" },
      ],
      lookup,
      { knownPapers },
    );
    assert.deepEqual(mixed, {
      ok: true,
      rows: [
        { q: "114-3_FA_001", o: "B", c: true },
        { q: "114-3_FA_001", o: "A", c: false },
      ],
    });
    assert.deepEqual(readKeys, ["114-3_FA"]);
  });

  await test("超過 1,000 筆回 too_many_rows，且不觸發讀檔", async () => {
    assert.equal(MAX_SUBMIT_ROWS, 1000);
    let loads = 0;
    const lookup = createCachedAnswerLookup(async () => {
      loads += 1;
      return [{ id: "114-3_FA_001", answer: "A" }];
    });
    const overRows = Array.from({ length: 1001 }, () => ({
      questionId: "114-3_FA_001",
      selectedOption: "A",
    }));
    const res = await prepareGradedRows(overRows, lookup);
    assert.deepEqual(res, { ok: false, reason: "too_many_rows" });
    assert.equal(loads, 0);
  });

  await test("超過 60 份不同考卷回 too_many_papers，且不觸發讀檔", async () => {
    assert.equal(MAX_SUBMIT_PAPERS, 60);
    let loads = 0;
    const lookup = createCachedAnswerLookup(async () => {
      loads += 1;
      return [];
    });
    const known = new Set(Array.from({ length: 61 }, (_, i) => `${String(100 + i)}-1_FA`));
    const rows = [...known].map((p) => ({ questionId: `${p}_001`, selectedOption: "A" }));
    const res = await prepareGradedRows(rows, lookup, { knownPapers: known });
    assert.deepEqual(res, { ok: false, reason: "too_many_papers" });
    assert.equal(loads, 0);
  });

  await test("createCachedAnswerLookup 不跨請求共用 inFlight Promise，單次呼叫內重複考卷仍去重", async () => {
    let calls = 0;
    const resolvers: (() => void)[] = [];
    const lookup = createCachedAnswerLookup(async (paperKey) => {
      calls += 1;
      await new Promise<void>((resolve) => {
        resolvers.push(resolve);
      });
      return [{ id: `${paperKey}_001`, answer: "C" }];
    });

    // 模擬兩個併發請求同時查同一份尚未進快取的考卷：不應共用同一個 I/O Promise
    const reqA = lookup(["114-3_FA_001", "114-3_FA_001"]);
    const reqB = lookup(["114-3_FA_001"]);
    assert.equal(calls, 2, "兩個獨立呼叫各讀各的，不跨請求共用讀取中 Promise");
    resolvers.forEach((r) => r());
    const [resA, resB] = await Promise.all([reqA, reqB]);
    assert.equal(resA.get("114-3_FA_001"), "C");
    assert.equal(resB.get("114-3_FA_001"), "C");

    // 落袋成純資料 Map 後，第三次呼叫直接命中快取（不再讀檔）
    const resC = await lookup(["114-3_FA_001"]);
    assert.equal(resC.get("114-3_FA_001"), "C");
    assert.equal(calls, 2);
  });

  console.log("\n=== 3. 送分判斷與管理員答案驗證 ===");

  await test("isValidQuestionAnswer：送分與可解析字母通過，空字串或亂填擋下", () => {
    for (const ok of ["A", "b", "B or D", "B OR D", "A(原為C)", "A（原為C）", "送分", "送分(原為C)", "一律給分"]) {
      assert.equal(isValidQuestionAnswer(ok), true, ok);
    }
    for (const bad of ["", "   ", "E", "無答案", "未知", "AB", "1"]) {
      assert.equal(isValidQuestionAnswer(bad), false, bad);
    }
  });

  console.log("\n=== 4. 模擬考 validateSession 與 storage key 隔離 ===");

  const mockQuestions: MockQuestion[] = [
    { id: "114-3_FA_001", question_no: 1, stem: "Q1", option_a: "a", option_b: "b", option_c: "c", option_d: "d", answer: "A", images: [] },
    { id: "114-3_FA_002", question_no: 2, stem: "Q2", option_a: "a", option_b: "b", option_c: "c", option_d: "d", answer: "B", images: [] },
  ];

  const baseRaw = () => ({
    version: 1,
    startedAt: 1700000000000,
    finishedAt: null,
    orders: {
      "114-3_FA_001": ["A", "B", "C", "D"],
      "114-3_FA_002": ["D", "C", "B", "A"],
    },
    answers: { "114-3_FA_001": "A", "999-9_ZZ_999": "B" },
    marks: { "114-3_FA_002": "circle", "999-9_ZZ_999": "square" },
    index: 0,
    zoom: 100,
  });

  await test("validateSession 濾掉非本卷 answers/marks 鍵，zoom 夾在 70–200", () => {
    const cleaned = validateSession({ ...baseRaw(), zoom: 30 }, mockQuestions);
    assert.ok(cleaned);
    assert.deepEqual(cleaned.answers, { "114-3_FA_001": "A" });
    assert.deepEqual(cleaned.marks, { "114-3_FA_002": "circle" });
    assert.equal(cleaned.zoom, 70);

    const highZoom = validateSession({ ...baseRaw(), zoom: 500 }, mockQuestions);
    assert.ok(highZoom);
    assert.equal(highZoom.zoom, 200);

    assert.equal(validateSession({ ...baseRaw(), zoom: Number.NaN }, mockQuestions), null);
  });

  await test("sessionStorageKey 依使用者隔離（userId / guest / 未隔離考場站）", () => {
    assert.equal(sessionStorageKey("114-3", "FA"), "mock-exam:v1:114-3:FA");
    assert.equal(sessionStorageKey("114-3", "FA", "guest"), "mock-exam:v1:guest:114-3:FA");
    assert.equal(sessionStorageKey("114-3", "FA", "user-a"), "mock-exam:v1:user-a:114-3:FA");
    assert.notEqual(
      sessionStorageKey("114-3", "FA", "user-a"),
      sessionStorageKey("114-3", "FA", "user-b"),
    );
  });

  console.log(`\n全部通過：${passed} 項測試`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
