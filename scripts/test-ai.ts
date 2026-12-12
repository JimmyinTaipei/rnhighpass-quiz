// 用鎖檔內的 esbuild 將測試及相依的 TypeScript 打包到暫存目錄，再以 node --test 執行。
import assert from "node:assert/strict";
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
import { prompt, shortcuts, defaultQuestion } from "../src/lib/ai/prompt";
import { ask, parseReply } from "../src/lib/ai/gemini";
import { price } from "../src/lib/ai/config";
import { snapshot, summary, updateUsage, month, clearUsage } from "../src/lib/ai/usage";
import type { Question } from "../src/lib/types";

const values = new Map<string, string>();
const storage = {
  getItem: (k: string) => values.get(k) ?? null,
  setItem: (k: string, v: string) => values.set(k, v),
  removeItem: (k: string) => values.delete(k),
};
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
  updateUsage("a", { budget: 200 });
  clearLocalActivityOnLogout();
  assert(!values.has(KEY));
  assert.equal(summary(snapshot("a")).budget, 200);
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
  assert.equal(d.學生問題, defaultQuestion);
  assert.equal(d.考選部答案, q.answer);
  assert.deepEqual(Object.values(d.選項), ["甲", "乙", "丙", "丁"]);
  assert.equal(d.現有詳解, "字".repeat(2999) + "🙂");
  assert.match(p.systemInstruction.parts[0].text, /以考選部公布的答案為準/);
  assert(!JSON.stringify(p).includes(secret));
  assert.equal(shortcuts(q.answer)[2], "為什麼答案是（C）？");
  assert.equal(shortcuts(q.answer)[0], "為什麼不是（A）？");
  assert.equal(shortcuts("B or D")[3], "為什麼答案是（D）？");
  assert.deepEqual(shortcuts("一律給分"), ["為什麼這題送分？"]);
  const custom = prompt({ ...q, answer: "送分", correct_reason: "原因" }, "為什麼？");
  assert.match(custom.contents[0].parts[0].text, /送分.*原因.*為什麼？/);
  assert.equal(prompt(q, "問".repeat(301)).question.length, 300);
});
test("牌價、思考、空正文、截斷、600 字", () => {
  assert.equal(price("fast"), "0.49");
  assert.equal(price("careful"), "1.46");
  const r = parseReply("careful", {
    candidates: [{ content: { parts: [{ thought: true, text: "hidden" }, { text: "問".repeat(601) }] } }],
    usageMetadata: { promptTokenCount: 1500, thoughtsTokenCount: 2048, candidatesTokenCount: 700 },
  });
  assert.equal(r.answer, "問".repeat(600) + "\n（回答過長已截斷）");
  assert.equal(r.micro, 1463040);
  assert.match(parseReply("fast", { candidates: [{ finishReason: "MAX_TOKENS" }] }).error!, /計費/);
  assert.match(
    parseReply("fast", {
      candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "部分" }] } }],
    }).answer!,
    /截斷/,
  );
});
test("台灣每月、分帳號、80% 和 100% 各一次、刪除", () => {
  assert.equal(month(Date.parse("2026-12-31T16:00:00Z")), "2027-01");
  assert.equal(summary("").budget, 300);
  updateUsage("a", { budget: 10 });
  const add = (n: number) => updateUsage("a", { used: "fast", micro: n * 1e6 });
  assert.match(add(8), /80%/);
  assert(!add(1));
  assert.match(add(1), /100%/);
  assert(!add(1));
  assert.equal(summary(snapshot("a")).fast, 4);
  assert.equal(snapshot("b"), "");
  const next = summary(snapshot("a"), "2099-05");
  assert.equal(next.micro, 0);
  assert.equal(next.budget, 10);
  assert.equal(next.notified, 0);
  clearUsage("a");
  assert(!snapshot("a"));
});
test("刪除本機帳號紀錄不碰其他帳號的金鑰與預算", () => {
  updateUsage("a", { budget: 220 });
  updateUsage("b", { budget: 180 });
  rememberNeon("a");
  reconcileKey(null, "b");
  clearUsage("b");
  assert.equal(readKey("a"), secret);
  assert.equal(summary(snapshot("a")).budget, 220);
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
      maxOutputTokens: 2948,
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
