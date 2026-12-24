// 用專案 esbuild 打包至暫存目錄後 node --test 執行，不連線。
import assert from "node:assert/strict";
import test from "node:test";
import { watchAnswerReturn } from "../src/lib/answer-return";
import { answerEventKey, type AnswerEventResult } from "../src/lib/answer-grading";
import { enqueueOutbox, flushOutbox, submitAnswersChunked } from "../src/lib/answer-outbox";
import { reviewFilter, reviewReturnHref } from "../src/lib/notebook";
import { mistakesForRetry } from "../src/lib/quiz-utils";
import { canGoBackInSite, hasQuizSource, markNextVisitReplace, pageKey, recordVisit } from "../src/lib/nav-history";

const uid = "user-a";
const questionId = "114-3_FA_001";
const row = { questionId, at: Date.now(), selectedOption: "A" };
function submit(status: AnswerEventResult["status"], userId = uid) {
  return submitAnswersChunked({
    userId, quizMode: "review", rows: [row], storage: null,
    submitFn: async () => ({ ok: true, eventResults: [{ k: answerEventKey(userId, row), status }] }),
  });
}

for (const path of ["/plan", "/mistakes", "/quiz"] as const) {
  test(path + " 只消耗離開後本帳號的新寫入，排除重複、未知、拒收與原地作答", async () => {
    let count = 0;
    const enter = () => watchAnswerReturn(path, uid, claim => { if (claim()) count++; });
    const leave = enter();
    await submit("ok");
    leave();
    enter()();
    for (const status of ["duplicate", "unknown", "rejected_reset"] as const) {
      assert.deepEqual((await submit(status)).appliedIds, []);
    }
    await submit("ok", "other");
    enter()();
    assert.equal(count, 0);
    for (const status of ["ok", "clamped"] as const) {
      assert.deepEqual((await submit(status)).appliedIds, [questionId]);
    }
    assert.equal(count, 0);
    enter()();
    enter()();
    assert.equal(count, 1);
    assert.deepEqual((await submit("late")).appliedIds, []);
    enter()();
    assert.equal(count, 2); // 晚到更新活動，但不宣告移出。
  });
}

test("其他事件的成功回覆與舊格式重複回覆不觸發刷新", async () => {
  let count = 0;
  const enter = () => watchAnswerReturn("/quiz", uid, claim => { if (claim()) count++; });
  enter()();
  for (const result of [
    { ok: true, eventResults: [{ k: answerEventKey("other", row), status: "ok" as const }] },
    { ok: true, acceptedIds: [questionId], duplicateIds: [questionId], writtenCount: 1 },
  ]) {
    const saved = await submitAnswersChunked({
      userId: uid, quizMode: "review", rows: [row], storage: null, submitFn: async () => result,
    });
    assert.deepEqual(saved.appliedIds ?? [], []);
    enter()();
  }
  assert.equal(count, 0);
});

test("先回清單，再收到同輪兩個回覆，只刷新一次", async () => {
  let count = 0;
  const enter = () => watchAnswerReturn("/plan", "late-reply", claim => { if (claim()) count++; });
  enter()();
  const a = submit("ok", "late-reply");
  const b = submit("clamped", "late-reply");
  const leave = enter();
  assert.equal(count, 0);
  await Promise.all([a, b]);
  assert.equal(count, 1);
  leave();
  enter()();
  assert.equal(count, 1);
});

test("離線排隊不刷新，補送成功才刷新", async () => {
  const storage = new Map<string, string>();
  const store = {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => { storage.set(k, v); },
    removeItem: (k: string) => { storage.delete(k); },
  };
  let count = 0;
  const enter = () => watchAnswerReturn("/quiz", uid, claim => { if (claim()) count++; });
  enter()();
  assert.ok(enqueueOutbox(uid, [row], store).written);
  await flushOutbox(uid, async () => { throw Error("offline"); }, { storage: store });
  enter()();
  assert.equal(count, 0);
  await flushOutbox(uid, async () => ({
    ok: true, eventResults: [{ k: answerEventKey(uid, row), status: "ok" }],
  }), { storage: store });
  enter()();
  assert.equal(count, 1);
});

test("再做一次保留未答錯題，排除已答對、未確認和手滑的題目", () => {
  const previous = new Set(["correct", "skipped", "pending", "slip"]);
  const next = mistakesForRetry(previous, [
    { questionId: "correct", isCorrect: true, saveStatus: "saved", slip: false },
    { questionId: "pending", isCorrect: true, saveStatus: "queued", slip: false },
    { questionId: "slip", isCorrect: false, saveStatus: "saved", slip: true },
    { questionId: "wrong", isCorrect: false, saveStatus: "saved", slip: false },
  ]);
  assert.deepEqual([...next], ["skipped", "wrong"]);
});

test("白名單返回保留科目、原因、次數與分頁，捨棄未核可的參數", () => {
  const filters = { subject: "07_內外", reason: "8", min: "2", ids: "example", next: "https://example.org" };
  assert.equal(decodeURIComponent(reviewReturnHref(filters)), "/mistakes?subject=07_內外&reason=8&min=2");
  assert.equal(decodeURIComponent(reviewReturnHref({ ...filters, source: "favorites" })), "/favorites?tab=questions&subject=07_內外");
  assert.equal(reviewReturnHref({ ...filters, source: "due" }), "/");
  assert.equal(reviewReturnHref({ source: "due", from: "mistakes", tab: "unsure" }), "/mistakes?tab=unsure");
  assert.equal(reviewReturnHref({ subject: "99_假", reason: "3", min: "9" }), "/mistakes");
});

test("新分頁有可前進的面板紀錄不代表可以後退", () => {
  const location = new URL("https://quiz.test/quiz/review");
  const navigation = {
    currentEntry: { index: 0 },
    entries: () => [{ url: location.origin + "/mistakes" }, { url: location.href }, { url: location.origin + "/k/a" }],
  };
  Object.assign(globalThis, { window: { navigation }, location });
  assert.equal(hasQuizSource(), false);
  navigation.currentEntry.index = 1;
  assert.equal(hasQuizSource(), true);
});

test("整卷離開先回目標，等待寫入；掛載中切走只允許新頁領一次刷新", async () => {
  const owner = "paper-return";
  let waiting = false;
  const requests: Array<() => boolean> = [];
  const enter = () => watchAnswerReturn("/plan", owner, claim => requests.push(claim), value => { waiting = value; });
  enter()();
  const write = submit("ok", owner);
  const leave = enter();
  assert.equal(waiting, true);
  await write;
  assert.equal(waiting, true);
  assert.equal(requests.length, 1);
  leave();
  const leaveAgain = enter();
  assert.equal(requests.length, 2);
  assert.equal(requests[0](), false);
  assert.equal(requests[1](), true);
  assert.equal(waiting, false);
  assert.equal(requests[1](), false);
  leaveAgain();
  enter()();
  assert.equal(requests.length, 2);
});

test("重做沿用錯因、多選位元與最低錯次", () => {
  const matches = reviewFilter({ reason: "8", min: "2" });
  assert.equal(matches(8 | 16, 2), true);
  assert.equal(matches(8, 1), false);
  assert.equal(matches(16, 2), false);
  assert.equal(reviewFilter({ reason: "unmarked" })(0, 1), true);
  assert.equal(reviewFilter({ reason: "unmarked" })(8, 1), false);
});

test("章節頁的讀本章、看考題、考點總覽算不同頁，其他參數仍算同一頁", () => {
  const key = (href: string) => pageKey(new URL(href, "https://example.org"));
  assert.equal(key("/chapters/390"), "/chapters/390");
  assert.equal(key("/chapters/390?view=map"), "/chapters/390");
  assert.equal(key("/chapters/390?from=110-1&xchap=1#cr-1"), "/chapters/390");
  assert.equal(key("/chapters/390?view=quiz&xchap=1&readFrom=7300#topic-7300"), "/chapters/390?view=quiz");
  assert.equal(key("/chapters/390?reveal=1"), "/chapters/390?view=quiz");
  assert.equal(key("/chapters/390?view=map&legacy=1"), "/chapters/390?view=map");
  assert.equal(key("/chapters/390/quiz?topic=1"), "/chapters/390/quiz");
  assert.equal(key("/mistakes?tab=unsure"), "/mistakes");
});

test("讀本章與看考題之間返回，站內紀錄不會越堆越多", () => {
  const store = new Map<string, string>();
  Object.assign(globalThis, { window: { sessionStorage: {
    getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); },
  } } });
  const stack = () => JSON.parse(store.get("nav:stack") ?? "[]");
  for (const page of ["/subjects/a", "/chapters/1", "/chapters/1?view=quiz", "/chapters/1"]) recordVisit(page);
  // 考題 → 讀本章 又回到倒數第二筆：視為返回
  assert.deepEqual(stack(), ["/subjects/a", "/chapters/1"]);
  recordVisit("/chapters/1?view=quiz");
  markNextVisitReplace(); // 「回到本節考題」取代目前這頁
  recordVisit("/chapters/1");
  assert.deepEqual(stack(), ["/subjects/a", "/chapters/1"]);
  recordVisit("/subjects/a");
  assert.deepEqual(stack(), ["/subjects/a"]);
});

test("新頁還沒記進紀錄就按返回，仍回上一頁；取代當頁的換章不算", () => {
  const store = new Map([["nav:stack", '["/chapters/411?view=quiz"]']]);
  const at = (pathname: string, search = "", length = 2) => Object.assign(globalThis, { window: {
    location: { pathname, search }, history: { length }, sessionStorage: { getItem: (k: string) => store.get(k) ?? null },
  } });
  at("/chapters/401");
  assert.equal(canGoBackInSite(), true);
  at("/chapters/411", "?view=quiz");
  assert.equal(canGoBackInSite(), false);
  at("/chapters/401", "", 1);
  assert.equal(canGoBackInSite(), false);
  store.set("nav:replace-next", "1");
  at("/chapters/412", "?view=quiz");
  assert.equal(canGoBackInSite(), false);
});
