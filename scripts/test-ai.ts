// 用鎖檔內的 esbuild 將測試及相依的 TypeScript 打包到暫存目錄，再以 node --test 執行。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { beforeEach } from "node:test";
import { clearLocalActivityOnLogout } from "../src/lib/logout-cleanup";
import {
  KEY,
  clearKey,
  storeKey,
  keyStatus,
  readKey,
  reconcileKey,
  skipNeonConfirm,
  rememberNeon,
} from "../src/lib/ai/key-store";
import { prompt, shortcuts, systemFor } from "../src/lib/ai/prompt";
import { ask, parseReply } from "../src/lib/ai/gemini";
import { AI_MODELS, price } from "../src/lib/ai/config";
import {
  MAX_CACHED_REPLIES,
  readReplyCache,
  removeReplyCache,
  replyCacheKey,
  writeReplyCache,
} from "../src/lib/ai/draft-cache";
import { legacyKey, legacyUsage, importKey, pendingPrefix, month, clearUsage } from "../src/lib/ai/usage";
import type { Question } from "../src/lib/types";

const values = new Map<string, string>();
const storage = {
  get length() { return values.size; },
  key: (index: number) => [...values.keys()][index] ?? null,
  getItem: (k: string) => values.get(k) ?? null,
  setItem: (k: string, v: string) => values.set(k, v),
  removeItem: (k: string) => values.delete(k),
};
function seedUsage(uid: string, budget: number) {
  storage.setItem(legacyKey(uid), JSON.stringify({ month: month(), budget }));
}
const snapshot = (uid: string) => storage.getItem(legacyKey(uid)) ?? "";
const secret = "local-fixture-1234";
const q = {
  id: "113-2_MS_012",
  source_text: "113-2-內外-12",
  answer: "C（原為A）",
  stem: "題幹",
  option_a: "甲",
  option_b: "乙",
  option_c: "丙",
  option_d: "丁",
  explanation_text: "字".repeat(2999) + "🙂末",
} as Question;
beforeEach(() => {
  values.clear();
  Object.assign(globalThis, {
    localStorage: storage,
    window: Object.assign(new EventTarget(), { localStorage: storage, sessionStorage: storage }),
  });
  assert(storeKey("a", secret));
});
test("登出清金鑰，保留用量", () => {
  seedUsage("a", 200);
  assert.deepEqual(clearLocalActivityOnLogout(), { keyCleared: true, cachesCleared: true });
  assert(!values.has(KEY));
  assert.equal(legacyUsage(snapshot("a"))?.budget, 200);
});
test("跨分頁登出或換帳號，延遲通知不清新帳號", () => {
  reconcileKey(null, "a");
  assert(!values.has(KEY));
  storeKey("a", secret);
  reconcileKey("b", "a");
  assert(!values.has(KEY));
  storeKey("b", secret);
  reconcileKey(null, "a");
  assert.equal(readKey("b"), secret);
});
test("開頁確認未登入或 uid 不合才刪", () => {
  reconcileKey("a");
  assert.equal(readKey("a"), secret);
  reconcileKey(null);
  assert(!values.has(KEY));
  storeKey("a", secret);
  reconcileKey("b");
  assert(!values.has(KEY));
});
test("設定手動清除與換金鑰重設提醒", () => {
  rememberNeon("a");
  assert(skipNeonConfirm("a"));
  storeKey("a", "different-key");
  assert(!skipNeonConfirm("a"));
  assert(clearKey());
  assert(!values.has(KEY));
});
test("金鑰不可跨帳號讀取，畫面只見末四碼", () => {
  assert.deepEqual(Object.keys(JSON.parse(values.get(KEY)!)), ["uid", "key", "savedAt"]);
  assert.equal(keyStatus("b"), "");
  assert(keyStatus("a").endsWith("1234") && !keyStatus("a").includes(secret));
  assert.equal(readKey("b"), null);
  assert.equal(values.size, 0);
});
test("身分與金鑰不進提示詞，保留更正及送分，詳解依字元截斷", () => {
  const p = prompt(q, "  ");
  const d = JSON.parse(p.contents[0].parts[0].text);
  assert.equal(d.題號, "113-2 內外 第 12 題");
  assert.equal(d.學生問題, "請解釋這題為什麼選這個答案");
  assert.equal(d.考選部答案, q.answer);
  assert.deepEqual(Object.values(d.選項), ["甲", "乙", "丙", "丁"]);
  assert.equal(d.現有詳解, "字".repeat(2999) + "🙂");
  assert.match(p.systemInstruction.parts[0].text, /以考選部公布的最終答案為準/);
  assert(!JSON.stringify(p).includes(secret));
  assert.equal(shortcuts(q.answer)[2], "為什麼答案是（C）？");
  assert.equal(shortcuts(q.answer)[0], "為什麼不是（A）？");
  assert.equal(shortcuts("B or D")[3], "為什麼答案是（D）？");
  assert.deepEqual(shortcuts("一律給分"), ["為什麼這題送分？"]);
  const custom = prompt({ ...q, answer: "送分", correct_reason: "原因" }, "為什麼？");
  assert.match(custom.contents[0].parts[0].text, /送分.*原因.*為什麼？/);
  assert.equal(prompt(q, "問".repeat(301)).question.length, 300);
});
for (const [id, title, answer, question] of [
  ["106-2_MS_027", "106-2 內外 第 27 題", "送分", "請解釋這題為什麼送分"],
  ["106-2_makeup_OP_002", "106-2 補考 產兒 第 2 題", "A or B", "請解釋這題為什麼這些選項都算正解"],
  ["115-3_BM_010", "115-3 基醫 第 10 題", "D(原為C)", "請解釋這題為什麼選這個答案"],
  ["105-2_BM_024", "105-2 基醫 第 24 題", "B", "請解釋這題為什麼選這個答案"],
]) {
  test(id + " 留白提問與題庫 JSON", () => {
    const paper = id.slice(0, id.lastIndexOf("_"));
    const { questions }: { questions: Question[] } = JSON.parse(
      readFileSync(`public/content-data/papers/${paper}.json`, "utf8"),
    );
    const item = questions.find((entry) => entry.id === id);
    assert(item);
    const result = prompt(item, "");
    const data = JSON.parse(result.contents[0].parts[0].text);
    assert.equal(result.question, question);
    assert.equal(data.學生問題, question);
    assert.equal(data.題號, title);
    assert.equal(data.題幹, item.stem);
    assert.equal(data.考選部答案, answer);
    assert(data.現有詳解.length > 0);
    // 105-2_BM_024 的選項已補回文字（70156575），題幹仍寫「如圖」，所以還是要提示缺圖
    assert(item.option_a && item.option_b && item.option_c && item.option_d);
    assert.deepEqual(data.選項, { A: item.option_a, B: item.option_b, C: item.option_c, D: item.option_d });
    assert.equal(data.附圖, id === "105-2_BM_024" ? "系統未提供圖片" : undefined);
  });
}
test("如圖、下圖或全空白選項各自觸發缺圖提示，單一空白不觸發", () => {
  const data = (changes: Partial<Question>) => JSON.parse(prompt({ ...q, ...changes }, " ").contents[0].parts[0].text);
  for (const stem of ["如圖所示", "請看下圖"]) assert.equal(data({ stem }).附圖, "系統未提供圖片");
  assert.equal(data({ option_a: " ", option_b: "", option_c: "", option_d: "" }).附圖, "系統未提供圖片");
  assert(!("附圖" in data({ option_a: "" })));
});
test("牌價、思考、空正文、截斷（快速 1,200 字／仔細 3,000 字）與預估秒數", () => {
  assert.equal(price("fast"), "0.49");
  assert.equal(price("careful"), "1.46");
  assert.equal(AI_MODELS.fast.estimatedSeconds, 20);
  assert.equal(AI_MODELS.careful.estimatedSeconds, 30);
  assert.match(systemFor("fast"), /300～500 字/);
  assert.match(systemFor("careful"), /不設固定字數上限/);
  assert.match(systemFor("fast"), /Markdown 表格/);
  assert.match(systemFor("careful"), /Markdown 表格/);
  assert.match(systemFor("fast"), /不使用程式碼框或圖片/);
  const fastOver = parseReply("fast", {
    candidates: [{ content: { parts: [{ thought: true, text: "hidden" }, { text: "問".repeat(1201) }] } }],
    usageMetadata: { promptTokenCount: 1500, thoughtsTokenCount: 1024, candidatesTokenCount: 700 },
  });
  assert.equal(fastOver.answer, "問".repeat(1200) + "\n（回答過長已截斷）");
  const carefulOk = parseReply("careful", {
    candidates: [{ content: { parts: [{ text: "問".repeat(1500) }] } }],
    usageMetadata: { promptTokenCount: 1500, thoughtsTokenCount: 2048, candidatesTokenCount: 700 },
  });
  assert.equal(carefulOk.answer, "問".repeat(1500));
  assert.equal(carefulOk.micro, 1463040);
  const carefulOver = parseReply("careful", {
    candidates: [{ content: { parts: [{ text: "問".repeat(3001) }] } }],
  });
  assert.equal(carefulOver.answer, "問".repeat(3000) + "\n（回答過長已截斷）");
  assert.match(parseReply("fast", { candidates: [{ finishReason: "MAX_TOKENS" }] }).error!, /計費/);
  assert.match(
    parseReply("fast", {
      candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "部分" }] } }],
    }).answer!,
    /截斷/,
  );
});
test("本機自動暫存：最近 10 題淘汰最舊、分帳號隔離、清除與登出清空", () => {
  for (let i = 1; i <= MAX_CACHED_REPLIES + 2; i++) {
    writeReplyCache("a", {
      questionId: `q-${i}`,
      question: `問題 ${i}`,
      answer: `回答 ${i}`,
      mode: i % 2 === 0 ? "careful" : "fast",
      micro: i * 1000,
    });
  }
  assert.equal(readReplyCache("a", "q-1"), null);
  assert.equal(readReplyCache("a", "q-2"), null);
  assert.equal(readReplyCache("a", "q-3")?.answer, "回答 3");
  assert.equal(readReplyCache("a", "q-12")?.answer, "回答 12");
  assert.equal(readReplyCache("b", "q-12"), null);
  removeReplyCache("a", "q-12");
  assert.equal(readReplyCache("a", "q-12"), null);
  clearLocalActivityOnLogout();
  assert.equal(readReplyCache("a", "q-3"), null);
});
test("本機暫存鍵區分題目／段落／選字／表格，並相容舊題目鍵與登出全清", () => {
  const qKey = replyCacheKey("question", "113-2_MS_012");
  const secKey = replyCacheKey("kb_section", "abg#summary");
  const selA = replyCacheKey("kb_selection", "abg#summary", "PaCO₂ 上升");
  const selB = replyCacheKey("kb_selection", "abg#summary", "HCO₃⁻ 代償");
  const tblKey = replyCacheKey("table", "kb-abg-1");
  assert.equal(new Set([qKey, secKey, selA, selB, tblKey]).size, 5);
  assert.equal(selA, replyCacheKey("kb_selection", "abg#summary", "  PaCO₂   上升 "));

  // 相容舊版未加 question: 前綴的暫存項目
  writeReplyCache("a", { questionId: "113-2_MS_012", question: "舊問", answer: "舊答", mode: "fast" });
  assert.equal(readReplyCache("a", qKey)?.answer, "舊答");
  writeReplyCache("a", { questionId: qKey, question: "新問", answer: "新答", mode: "careful" });
  assert.equal(readReplyCache("a", qKey)?.answer, "新答");

  writeReplyCache("a", { questionId: secKey, question: "段落問", answer: "段落答", mode: "fast" });
  writeReplyCache("a", { questionId: selA, question: "選字問A", answer: "選字答A", mode: "fast" });
  writeReplyCache("a", { questionId: selB, question: "選字問B", answer: "選字答B", mode: "careful" });
  writeReplyCache("a", { questionId: tblKey, question: "表格問", answer: "表格答", mode: "fast" });

  assert.equal(readReplyCache("a", secKey)?.answer, "段落答");
  assert.equal(readReplyCache("a", selA)?.answer, "選字答A");
  assert.equal(readReplyCache("a", selB)?.answer, "選字答B");
  assert.equal(readReplyCache("a", tblKey)?.answer, "表格答");

  removeReplyCache("a", secKey);
  assert.equal(readReplyCache("a", secKey), null);
  assert.equal(readReplyCache("a", tblKey)?.answer, "表格答");

  assert(clearKey());
  assert.equal(readReplyCache("a", qKey), null);
  assert.equal(readReplyCache("a", selA), null);
  assert.equal(readReplyCache("a", tblKey), null);
});
// 累加、換月與 80%／100% 提醒改由 test-ai-usage-d1.mjs 實測伺服器動作。
test("台灣月份、舊資料欄位與待送清除依帳號隔離", () => {
  assert.equal(month(Date.parse("2026-12-31T16:00:00Z")), "2027-01");
  assert.equal(legacyUsage("bad"), null);
  assert.equal(legacyUsage(JSON.stringify({ month: month() }))?.budget, 300);
  seedUsage("a", 10);
  storage.setItem(importKey("a"), "done");
  storage.setItem(pendingPrefix("a") + "1", "pending");
  storage.setItem(pendingPrefix("b") + "1", "pending");
  clearUsage("a");
  assert(!snapshot("a"));
  assert(!storage.getItem(importKey("a")));
  assert(!storage.getItem(pendingPrefix("a") + "1"));
  assert(storage.getItem(pendingPrefix("b") + "1"));
});
test("刪除本機帳號紀錄不碰其他帳號的金鑰與預算", () => {
  seedUsage("a", 220);
  seedUsage("b", 180);
  rememberNeon("a");
  reconcileKey(null, "b");
  clearUsage("b");
  assert.equal(readKey("a"), secret);
  assert.equal(legacyUsage(snapshot("a"))?.budget, 220);
  assert(!snapshot("b"));
  reconcileKey(null, "a");
  clearUsage("a");
  assert(!values.has(KEY) && !skipNeonConfirm("a") && !snapshot("a"));
});
test("Google 直連、單一請求、取消、錯誤不洩漏也不重送", async (t) => {
  let calls = 0;
  const controller = new AbortController();
  const run = () => ask("a", q, "", "careful", controller.signal);
  const mock = t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    calls++;
    assert.equal(
      url,
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-neon:generateContent",
    );
    assert.equal(new Headers(options.headers).get("x-goog-api-key"), secret);
    assert(!String(options.body).includes(secret));
    assert.deepEqual(JSON.parse(String(options.body)).generationConfig, {
      maxOutputTokens: 6144,
      thinkingConfig: { thinkingLevel: "HIGH" },
    });
    return new Response(secret, { status: 429 });
  });
  const first = run();
  assert.match((await run()).error!, /上一題/);
  assert.match((await first).error!, /頻繁/);
  assert.equal(calls, 1);
  for (const status of [400, 403, 500]) {
    mock.mock.mockImplementation(async () => new Response(secret, { status }));
    const result = await run();
    assert(result.error && !result.error.includes(secret));
  }
  mock.mock.mockImplementation(
    async () => new Promise<Response>((_, reject) => controller.signal.addEventListener("abort", reject)),
  );
  const waiting = run();
  controller.abort();
  assert.match((await waiting).error!, /取消/);
});

test("只在 Google 明示安全過濾時提示，略過被擋的片段", () => {
  assert.match(parseReply("fast", { promptFeedback: { blockReason: "SAFETY" } }).error!, /安全過濾/);
  const blocked = parseReply("fast", {
    candidates: [{ finishReason: "SAFETY", content: { parts: [{ text: "未完整回答" }] } }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 2 },
  });
  assert.match(blocked.error!, /安全過濾/);
  assert.equal(blocked.answer, undefined);
  assert.ok(blocked.micro);
  assert.doesNotMatch(parseReply("fast", {}).error!, /安全過濾/);
});

test("延遲模擬涵蓋快速與仔細的期限，取消、逾時與斷線後均可再提問", async (t) => {
  const previous = process.env.NODE_ENV;
  const env = process.env as Record<string, string | undefined>;
  env.NODE_ENV = "development";
  const location = { search: "?aimock=1&aidelay=190000" };
  Object.assign(globalThis, { location });
  t.after(() => {
    if (previous === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = previous;
    Reflect.deleteProperty(globalThis, "location");
  });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const mock = t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  for (const mode of ["fast", "careful"] as const) {
    const run = () => ask("a", q, "", mode, new AbortController().signal);
    const pending = run();
    t.mock.timers.tick(mode === "fast" ? 59999 : 179999);
    assert.match((await run()).error!, /上一題/);
    t.mock.timers.tick(1);
    assert.match((await pending).error!, /逾時.*原請求可能已計費/);
  }
  assert.equal(mock.mock.callCount(), 0);
  location.search = "";
  assert.match((await ask("a", q, "", "fast", new AbortController().signal)).error!, /連線中斷/);
  assert.match((await ask("a", q, "", "fast", AbortSignal.abort())).error!, /已取消/);
  assert.equal(mock.mock.callCount(), 1);
});

test("登出分別回報金鑰與問答清除結果，單項失敗仍清另一項", () => {
  const cache = "ai:reply-cache:v1:a";
  for (const failed of [KEY, cache]) {
    const removed = new Set<string>();
    const localStorage = {
      length: 1, key: () => cache,
      removeItem(key: string) {
        if (key === failed) throw Error();
        removed.add(key);
      },
    };
    assert.deepEqual(clearLocalActivityOnLogout({ localStorage }), {
      keyCleared: failed !== KEY, cachesCleared: failed !== cache,
    });
    assert(removed.has(failed === KEY ? cache : KEY));
  }
  assert.deepEqual(clearLocalActivityOnLogout({ localStorage: null }), {
    keyCleared: false, cachesCleared: false,
  });
  assert.deepEqual(clearLocalActivityOnLogout({ localStorage: { removeItem() {} } }), {
    keyCleared: true, cachesCleared: false,
  });
});
