// 用專案 esbuild 打包至暫存目錄後 node --test 執行，不連線。
import assert from "node:assert/strict";
import test from "node:test";
import { watchAnswerReturn } from "../src/lib/answer-return";
import { answerEventKey, type AnswerEventResult } from "../src/lib/answer-grading";
import { enqueueOutbox, flushOutbox, submitAnswersChunked } from "../src/lib/answer-outbox";
import { reviewFilter, reviewReturnHref } from "../src/lib/notebook";
import { mistakesForRetry } from "../src/lib/quiz-utils";
import { hasQuizSource } from "../src/lib/nav-history";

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
