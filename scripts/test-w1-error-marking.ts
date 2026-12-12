/**
 * W1 錯題標記（docs/archive/specs-2026-12/w1-error-marking-plan.md）單元驗證腳本：
 *   1. 位元旗標、互斥、手滑復原、篩選與秒數封頂（answer-marks.ts）
 *   2. 舊資料（5 格 state、2 格 days）與新資料（7 格 state、4 格 days）並存讀寫（answer-state.ts）
 *   3. 間隔複習：首次答錯手滑不排、舊錯題手滑保留排程、猜對 1 天後出現且不改連對、不會看答案排複習（spaced-review.ts）
 *   4. 評分：不會看答案（""）必記答錯、秒數與不確定選填欄位（answer-grading.ts）
 *   5. 單題計時器暫停／切題／凍結／300 秒封頂（question-timer.ts）
 *   6. 500 ms 標記防抖動佇列（mark-queue.ts）
 *   7. 離線 outbox：先送作答再送標記、「答錯 → 標錯因 → 重做答對」後恢復連線順序與狀態正確（answer-outbox.ts）
 *   8. 模擬考存檔 spentMs 驗證與舊存檔相容（mock-exam/session.ts）
 *
 * 執行：node --experimental-strip-types scripts/test-w1-error-marking.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as MarksMod from "../src/lib/answer-marks";
import type * as StateMod from "../src/lib/answer-state";
import type * as SpacedMod from "../src/lib/spaced-review";
import type * as GradingMod from "../src/lib/answer-grading";
import type * as TimerMod from "../src/lib/question-timer";
import type * as MarkQueueMod from "../src/lib/mark-queue";
import type * as OutboxMod from "../src/lib/answer-outbox";
import type * as SessionMod from "../src/lib/mock-exam/session";
import type { MockQuestion } from "../src/lib/mock-exam/data";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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
  registerHooks?: (hooks: { resolve: (s: string, c: ResolveHookContext, n: NextResolve) => unknown }) => void;
}
(module as unknown as ModuleWithRegisterHooks).registerHooks?.({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const hit = tryResolveTs(path.join(ROOT, "src", specifier.slice(2)));
      if (hit) return { url: pathToFileURL(hit).href, shortCircuit: true };
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file://")) {
      const hit = tryResolveTs(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
      if (hit) return { url: pathToFileURL(hit).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const load = <T,>(rel: string) =>
  import(new URL(rel, import.meta.url).href) as Promise<T>;

const marksMod = await load<typeof MarksMod>("../src/lib/answer-marks.ts");
const stateMod = await load<typeof StateMod>("../src/lib/answer-state.ts");
const spacedMod = await load<typeof SpacedMod>("../src/lib/spaced-review.ts");
const gradingMod = await load<typeof GradingMod>("../src/lib/answer-grading.ts");
const timerMod = await load<typeof TimerMod>("../src/lib/question-timer.ts");
const markQueueMod = await load<typeof MarkQueueMod>("../src/lib/mark-queue.ts");
const outboxMod = await load<typeof OutboxMod>("../src/lib/answer-outbox.ts");
const sessionMod = await load<typeof SessionMod>("../src/lib/mock-exam/session.ts");

class MemoryStorage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

console.log("W1 錯題標記單元測試");

await test("1. 位元旗標驗證、互斥與手滑復原", () => {
  const {
    MARK_UNSURE,
    MARK_UNREAD,
    MARK_FORGOT,
    MARK_CONCEPT,
    MARK_MISREAD,
    MARK_SLIP,
    isValidMarks,
    isValidMarksForCorrect,
    toggleReasonMark,
    toggleSlipMark,
    matchesMistakeReasonFilter,
    clampAnswerSecondsFromMs,
  } = marksMod;

  assert.equal(isValidMarks(0), true);
  assert.equal(isValidMarks(MARK_UNSURE), true);
  assert.equal(isValidMarks(MARK_UNREAD | MARK_FORGOT | MARK_CONCEPT | MARK_MISREAD), true);
  assert.equal(isValidMarks(MARK_SLIP), true);
  assert.equal(isValidMarks(MARK_SLIP | MARK_UNSURE), true);
  // 拒絕不合法位元與手滑＋錯因並存
  for (const bad of [-1, 32, 64, 256, MARK_SLIP | MARK_UNREAD, MARK_SLIP | MARK_CONCEPT, 1.5]) {
    assert.equal(isValidMarks(bad), false, `marks=${bad} 應被拒絕`);
  }
  // 答對題只允許 0 或 1
  assert.equal(isValidMarksForCorrect(0), true);
  assert.equal(isValidMarksForCorrect(MARK_UNSURE), true);
  assert.equal(isValidMarksForCorrect(MARK_FORGOT), false);
  assert.equal(isValidMarksForCorrect(MARK_SLIP), false);

  // 多選錯因 → 點手滑清掉錯因 → 再點手滑復原（歸 0）
  let m = 0;
  m = toggleReasonMark(m, MARK_FORGOT);
  m = toggleReasonMark(m, MARK_MISREAD);
  assert.equal(m, MARK_FORGOT | MARK_MISREAD);
  assert.equal(matchesMistakeReasonFilter(m, "all"), true);
  assert.equal(matchesMistakeReasonFilter(m, MARK_FORGOT), true);
  assert.equal(matchesMistakeReasonFilter(m, MARK_CONCEPT), false);
  assert.equal(matchesMistakeReasonFilter(m, "unmarked"), false);

  m = toggleSlipMark(m);
  assert.equal(m, MARK_SLIP, "點手滑點錯應清掉 1–4 錯因");
  m = toggleSlipMark(m);
  assert.equal(m, 0, "再按一次手滑點錯應原地復原");

  // 手滑狀態下點錯因 → 取消手滑並選這個錯因
  m = toggleSlipMark(0);
  m = toggleReasonMark(m, MARK_CONCEPT);
  assert.equal(m, MARK_CONCEPT);
  assert.equal(matchesMistakeReasonFilter(0, "unmarked"), true);

  // 秒數封頂
  assert.equal(clampAnswerSecondsFromMs(0), 0);
  assert.equal(clampAnswerSecondsFromMs(250), 1);
  assert.equal(clampAnswerSecondsFromMs(12_400), 12);
  assert.equal(clampAnswerSecondsFromMs(999_000), 300);
});

await test("2. 舊資料（5 格 state、2 格 days）與新格式（7 格、4 格）並存讀取不壞", () => {
  const states = stateMod.parsePaperStates([
    {
      paper: "114-1_BM",
      state: {
        "001": [0, 0, 1, 20700, "B"], // 舊 5 格錯題
        "002": [0, 0, 1, 20700, "C", 18, marksMod.MARK_SLIP], // 新 7 格手滑錯題
        "003": [1, 2, 1, 20700, "A", 25, marksMod.MARK_UNSURE], // 新 7 格猜對
        "004": [0, 0, 1, 20700, "", 9, marksMod.MARK_UNREAD], // 不會，看答案
      },
    },
  ]);

  assert.equal(states.length, 4);
  const byId = new Map(states.map((s) => [s.questionId, s]));
  assert.equal(byId.get("114-1_BM_001")?.lastSeconds, 0);
  assert.equal(byId.get("114-1_BM_001")?.marks, 0);
  assert.equal(byId.get("114-1_BM_004")?.lastOption, "");
  assert.equal(byId.get("114-1_BM_004")?.lastCorrect, false);

  // currentMistakeIds 排除手滑點錯（002），保留一般錯題（001）與不會看答案（004）
  assert.deepEqual(stateMod.currentMistakeIds(states).sort(), ["114-1_BM_001", "114-1_BM_004"]);
  // unsureCorrectIds 只列答對且不確定（003）
  assert.deepEqual(stateMod.unsureCorrectIds(states), ["114-1_BM_003"]);

  // user_activity.days 新舊並存（2 格與 4 格）
  const act = stateMod.parseActivity({
    first_day: 20699,
    last_day: 20700,
    active_days: 2,
    total_correct: 5,
    total_wrong: 3,
    days: {
      "20699": [2, 1],
      "20700": [3, 2, 120, 4],
    },
  });
  assert.ok(act);
  assert.deepEqual(act.days.get(20699), { correct: 2, wrong: 1, seconds: 0, timedCount: 0 });
  assert.deepEqual(act.days.get(20700), { correct: 3, wrong: 2, seconds: 120, timedCount: 4 });
});

await test("3. 間隔複習：手滑規則、猜對 1 天後出現、不會看答案排複習", () => {
  const now = new Date("2026-12-09T10:00:00+08:00");
  const today = spacedMod.taipeiDay(now);

  const states: StateMod.QuestionState[] = [
    // 第一次答錯標手滑 → 不排複習
    { questionId: "q-first-slip", lastCorrect: false, streak: 0, wrongCount: 1, lastDay: today - 1, lastOption: "B", marks: marksMod.MARK_SLIP },
    // 舊錯題（累計答錯 ≥ 2）標手滑 → 保留原排程（1 天後到期）
    { questionId: "q-old-slip", lastCorrect: false, streak: 0, wrongCount: 2, lastDay: today - 1, lastOption: "B", marks: marksMod.MARK_SLIP },
    // 從沒答錯過但猜對（不確定＋答對）→ 1 天後到期
    { questionId: "q-never-wrong-unsure", lastCorrect: true, streak: 0, wrongCount: 0, lastDay: today - 1, lastOption: "A", marks: marksMod.MARK_UNSURE },
    // 舊錯題（streak=2）今天猜對 → 明天（today + 1）到期，不變動連對天數
    { questionId: "q-streak2-unsure", lastCorrect: true, streak: 2, wrongCount: 1, lastDay: today, lastOption: "C", marks: marksMod.MARK_UNSURE },
    // 隔天答對且沒按不確定（marks=0, streak=3）→ 回到原本 14 天後排程，不在明天也不在今天
    { questionId: "q-resumed", lastCorrect: true, streak: 3, wrongCount: 1, lastDay: today, lastOption: "C", marks: 0 },
    // 「不會，看答案」→ 記為答錯、排進複習（明天到期）
    { questionId: "q-dont-know", lastCorrect: false, streak: 0, wrongCount: 1, lastDay: today, lastOption: "", marks: marksMod.MARK_UNREAD },
  ];

  const schedule = spacedMod.reviewSchedule(states, now);
  assert.deepEqual(
    schedule.due.map((d) => d.questionId).sort(),
    ["q-never-wrong-unsure", "q-old-slip"],
    "首次手滑不應出現；舊錯題手滑與從沒錯過的猜對題應到期",
  );
  // 明天（upcoming[0]）應有 q-streak2-unsure 與 q-dont-know 共 2 題
  assert.equal(schedule.upcoming[0], 2);

  // 若把首次手滑復原（marks=0）→ 立即回到今天到期清單
  const restored = states.map((s) => (s.questionId === "q-first-slip" ? { ...s, marks: 0 } : s));
  const afterRestore = spacedMod.reviewSchedule(restored, now);
  assert.ok(afterRestore.due.some((d) => d.questionId === "q-first-slip"), "手滑復原後應回到複習排程");
});

await test("4. 評分：「不會，看答案」必記答錯、秒數封頂、不確定欄位傳遞", async () => {
  const lookup = gradingMod.createCachedAnswerLookup(async () => [
    { id: "114-1_BM_001", answer: "C" },
    { id: "114-1_BM_002", answer: "送分" },
  ]);

  const res = await gradingMod.prepareGradedRows(
    [
      { questionId: "114-1_BM_001", selectedOption: "", seconds: 15, unsure: true }, // 不會看答案（忽略 unsure）
      { questionId: "114-1_BM_002", selectedOption: "", seconds: 999 }, // 送分題按不會仍記為答錯、秒數封頂 300
      { questionId: "114-1_BM_001", selectedOption: "C", seconds: 22, unsure: true }, // 猜對
      { questionId: "114-1_BM_001", selectedOption: "   " }, // 純空白仍被拒
    ],
    lookup,
  );
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.deepEqual(res.rows, [
    { q: "114-1_BM_001", o: "", c: false, s: 15 },
    { q: "114-1_BM_002", o: "", c: false, s: 300 },
    { q: "114-1_BM_001", o: "C", c: true, s: 22, u: true },
  ]);
});

await test("5. 單題計時器：切題累計、visibilitychange 暫停、送出凍結、300 秒封頂", () => {
  const timer = new timerMod.QuestionTimer();
  timer.enter("q1", 1000);
  timer.pause(6000); // q1 +5s
  timer.resume(26000); // 20s 鎖屏不算
  timer.enter("q2", 31000); // q1 +5s = 10s
  timer.enter("q1", 36000); // q2 +5s
  const frozenQ1 = timer.freeze("q1", 40000); // q1 +4s = 14s
  assert.equal(frozenQ1, 14);
  // 凍結後看詳解 50 秒不再增加
  assert.equal(timer.getSeconds("q1", 90000), 14);
  // 超過 300 秒封頂
  timer.enter("q3", 100_000);
  assert.equal(timer.getSeconds("q3", 900_000), 300);
});

await test("6. 500 ms 防抖動佇列：連點合併、切題／離開立即送出、取消不送", async () => {
  const sent: Array<{ q: string; m: number }> = [];
  const sender = markQueueMod.createDebouncedMarkSender((q, m) => sent.push({ q, m }), 40);

  sender.schedule("q1", 2);
  sender.schedule("q1", 6);
  sender.schedule("q1", 14);
  assert.equal(sent.length, 0);
  await new Promise((r) => setTimeout(r, 70));
  assert.deepEqual(sent, [{ q: "q1", m: 14 }], "連點三個錯因只應送出最後一次合併結果");

  sender.schedule("q2", 128);
  sender.flushQuestion("q2");
  assert.deepEqual(sent, [
    { q: "q1", m: 14 },
    { q: "q2", m: 128 },
  ]);

  sender.schedule("q3", 4);
  sender.cancelQuestion("q3");
  await new Promise((r) => setTimeout(r, 70));
  assert.equal(sent.length, 2, "cancelQuestion 後不應送出");
});

await test("7a. 離線「答錯 → 標錯因」恢復連線：先送作答再送標記", async () => {
  const store = new MemoryStorage();
  const uid = "user-w1";
  const now = 1_700_000_000_000;

  outboxMod.enqueueOutbox(
    uid,
    [{ questionId: "114-1_BM_001", selectedOption: "B", seconds: 18, at: now }],
    store,
    undefined,
    now,
  );
  outboxMod.enqueueMarkOutbox(
    uid,
    [{ questionId: "114-1_BM_001", marks: marksMod.MARK_CONCEPT, at: now + 100 }],
    store,
    undefined,
    now + 100,
  );

  const events: string[] = [];
  const res = await outboxMod.flushOutbox(
    uid,
    async (rows) => {
      events.push(`answers:${rows.map((r) => `${r.questionId}=${r.selectedOption}:${r.seconds ?? 0}`).join(",")}`);
      return { ok: true, acceptedIds: rows.map((r) => r.questionId) };
    },
    {
      storage: store,
      now: now + 200,
      setMarksFn: async (qid, marks) => {
        events.push(`marks:${qid}=${marks}`);
        return { ok: true, marks };
      },
    },
  );

  assert.equal(res.ok, true);
  assert.equal(res.flushed, 1);
  assert.equal(res.flushedMarks, 1);
  assert.deepEqual(events, ["answers:114-1_BM_001=B:18", "marks:114-1_BM_001=8"]);
  assert.equal(outboxMod.readOutbox(uid, store, now + 300).length, 0);
  assert.equal(outboxMod.readMarkOutbox(uid, store, now + 300).length, 0);
});

await test("7b. 離線「答錯 → 標錯因 → 重做答對」恢復連線：清掉舊標記、最後答對且沒有錯因", async () => {
  const store = new MemoryStorage();
  const uid = "user-w1";
  const now = 1_700_000_000_000;

  // 1. 離線答錯
  outboxMod.enqueueOutbox(
    uid,
    [{ questionId: "114-1_BM_001", selectedOption: "B", seconds: 15, at: now }],
    store,
    undefined,
    now,
  );
  // 2. 離線標錯因
  outboxMod.enqueueMarkOutbox(
    uid,
    [{ questionId: "114-1_BM_001", marks: marksMod.MARK_FORGOT, at: now + 100 }],
    store,
    undefined,
    now + 100,
  );
  assert.equal(outboxMod.readMarkOutbox(uid, store, now + 100).length, 1);

  // 3. 離線重做答對（同題新答案進 outbox → 應立刻清掉該題舊標記）
  outboxMod.enqueueOutbox(
    uid,
    [{ questionId: "114-1_BM_001", selectedOption: "A", seconds: 12, at: now + 200 }],
    store,
    undefined,
    now + 200,
  );
  assert.equal(
    outboxMod.readMarkOutbox(uid, store, now + 200).length,
    0,
    "新答案進 outbox 時必須清掉該題尚未送出的舊標記",
  );

  // 4. 恢復連線補送
  const events: string[] = [];
  const res = await outboxMod.flushOutbox(
    uid,
    async (rows) => {
      events.push(`answers:${rows.map((r) => `${r.questionId}=${r.selectedOption}`).join(",")}`);
      return { ok: true, acceptedIds: rows.map((r) => r.questionId) };
    },
    {
      storage: store,
      now: now + 300,
      setMarksFn: async (qid, marks) => {
        events.push(`marks:${qid}=${marks}`);
        return { ok: true, marks };
      },
    },
  );

  assert.equal(res.ok, true);
  assert.deepEqual(events, ["answers:114-1_BM_001=B,114-1_BM_001=A"], "保留兩次作答的時間順序，舊錯因不應送出");
});

await test("8. 模擬考 ExamSession.spentMs 驗證與舊存檔相容", () => {
  const qs: MockQuestion[] = [
    {
      id: "114-1_BM_001",
      question_no: 1,
      stem: "題幹",
      option_a: "A",
      option_b: "B",
      option_c: "C",
      option_d: "D",
      answer: "A",
      images: [],
    },
  ];
  const base = {
    version: 1,
    startedAt: 1000,
    finishedAt: null,
    orders: { "114-1_BM_001": ["A", "B", "C", "D"] },
    answers: { "114-1_BM_001": "A" },
    marks: {},
    index: 0,
    zoom: 100,
  };
  // 舊存檔無 spentMs 照常通過
  const oldParsed = sessionMod.validateSession(base, qs);
  assert.ok(oldParsed);
  assert.equal(oldParsed.spentMs, undefined);

  // 新存檔含 spentMs 正常保留
  const newParsed = sessionMod.validateSession(
    { ...base, spentMs: { "114-1_BM_001": 42_500, "999-9_ZZ_999": 1000 } },
    qs,
  );
  assert.ok(newParsed);
  assert.deepEqual(newParsed.spentMs, { "114-1_BM_001": 42_500 });

  // 壞格式 spentMs 被拒
  assert.equal(sessionMod.validateSession({ ...base, spentMs: { "114-1_BM_001": -5 } }, qs), null);
});

console.log(`\nALL ${passed} W1 TESTS PASSED`);
