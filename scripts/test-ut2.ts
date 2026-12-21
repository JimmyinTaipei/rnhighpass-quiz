import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const registerHooks = (
  module as unknown as {
    registerHooks: (hooks: {
      resolve: (
        specifier: string,
        context: { parentURL?: string },
        nextResolve: (s: string, c: { parentURL?: string }) => unknown,
      ) => unknown;
    }) => void;
  }
).registerHooks;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = path.join(root, "src", specifier.slice(2));
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { url: pathToFileURL(candidate).href, shortCircuit: true };
        }
      }
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL) {
      const base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { url: pathToFileURL(candidate).href, shortCircuit: true };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const quizUtils = (await import(
  pathToFileURL(path.join(root, "src/lib/quiz-utils.ts")).href
)) as typeof import("../src/lib/quiz-utils");
const answerState = (await import(
  pathToFileURL(path.join(root, "src/lib/answer-state.ts")).href
)) as typeof import("../src/lib/answer-state");
const answerMarks = (await import(
  pathToFileURL(path.join(root, "src/lib/answer-marks.ts")).href
)) as typeof import("../src/lib/answer-marks");
const questionSets = (await import(
  pathToFileURL(path.join(root, "src/lib/question-sets.ts")).href
)) as typeof import("../src/lib/question-sets");

function runTest(name: string, fn: () => void) {
  fn();
  console.log(`PASS ${name}`);
}

// 1. D1: DEFAULT_PREFERENCES.shuffleOptions = false（檢查宣告與已存偏好保留邏輯）
runTest("D1 preferences default shuffleOptions is false", () => {
  const prefSrc = fs.readFileSync(path.join(root, "src/lib/preferences.ts"), "utf8");
  assert.match(prefSrc, /shuffleOptions:\s*false/);
  // read() 以 { ...DEFAULT_PREFERENCES, ...parsed } 合併，已存偏好不被預設覆蓋
  assert.match(prefSrc, /\.\.\.DEFAULT_PREFERENCES,\s*\.\.\.parsed/);
});

// 2. D1: 選項換算（單一正解、複數正解、更正題、送分題、掃描圖固定選項）
runTest("D1 display-letter mapping covers single, multi, revised, bonus, and scanned-image questions", () => {
  const order = ["C", "A", "D", "B"] as const; // 畫面 A=原C, B=原A, C=原D, D=原B
  assert.equal(quizUtils.isOptionOrderShuffled(order), true);
  assert.equal(quizUtils.isOptionOrderShuffled(["A", "B", "C", "D"]), false);

  // 若畫面 A 對應原卷 C，選原卷 C 後畫面始終是 A
  assert.equal(quizUtils.toDisplayOptionLetter("C", order), "A");
  assert.equal(quizUtils.toDisplayOptionLetter("B", order), "D");

  const single = quizUtils.formatDisplayCorrectAnswer("C", order);
  assert.equal(single.display, "A");
  assert.equal(single.original, "C");
  assert.equal(single.isShuffled, true);

  const multi = quizUtils.formatDisplayCorrectAnswer("B or D", order);
  assert.deepEqual(multi.displayLetters, ["C", "D"]);
  assert.equal(multi.display, "C/D");
  assert.equal(multi.original, "B/D");

  const revised = quizUtils.formatDisplayCorrectAnswer("A(原為C)", order);
  assert.equal(revised.display, "B");
  assert.equal(revised.original, "A");

  const bonus = quizUtils.formatDisplayCorrectAnswer("一律給分", order);
  assert.equal(bonus.isBonus, true);
  assert.equal(bonus.display, "送分");

  // 掃描圖固定選項（空選項不打亂）
  const scannedOrder = quizUtils.shuffledOptionOrder({
    id: "115-1_BM_001",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
  });
  assert.deepEqual(scannedOrder, ["A", "B", "C", "D"]);
  assert.equal(quizUtils.isOptionOrderShuffled(scannedOrder), false);
});

// 3. D3: 錯題移出回饋（混合新題、手滑、未答、不確定但答對、離線待同步、重複 ID）
runTest("D3 computeRemovedMistakeCount handles mixed, slip, unanswered, unsure-correct, offline, and dedup", () => {
  const states = [
    // q1: 一般目前錯題
    { questionId: "q1", lastCorrect: false, lastOption: "A", lastDay: 10, wrongCount: 2, streak: 0, marks: 0 },
    // q2: 一般目前錯題（本輪不確定但答對）
    { questionId: "q2", lastCorrect: false, lastOption: "B", lastDay: 10, wrongCount: 1, streak: 0, marks: 0 },
    // q3: 先前標了手滑 → 不在目前錯題內
    { questionId: "q3", lastCorrect: false, lastOption: "C", lastDay: 10, wrongCount: 1, streak: 0, marks: answerMarks.MARK_SLIP },
    // q4: 目前錯題，但本輪離線待同步（queued）
    { questionId: "q4", lastCorrect: false, lastOption: "D", lastDay: 10, wrongCount: 1, streak: 0, marks: 0 },
    // q5: 目前錯題，本輪未答／不會／答錯
    { questionId: "q5", lastCorrect: false, lastOption: "A", lastDay: 10, wrongCount: 1, streak: 0, marks: 0 },
    // q6: 目前錯題，本輪還在 saving 或失敗
    { questionId: "q6", lastCorrect: false, lastOption: "A", lastDay: 10, wrongCount: 1, streak: 0, marks: 0 },
  ];

  const priorMistakes = answerState.currentMistakeIds(states);
  assert.deepEqual(priorMistakes.sort(), ["q1", "q2", "q4", "q5", "q6"]);

  const count = quizUtils.computeRemovedMistakeCount(priorMistakes, [
    { questionId: "q1", isCorrect: true, saveStatus: "saved" },
    { questionId: "q1", isCorrect: true, saveStatus: "saved" }, // 重複 ID 不重複計算
    { questionId: "q2", isCorrect: true, saveStatus: "saved" }, // 不確定但答對仍移出目前錯題
    { questionId: "q3", isCorrect: true, saveStatus: "saved" }, // 原為手滑，不在目前錯題
    { questionId: "q-new", isCorrect: true, saveStatus: "saved" }, // 混合新題
    { questionId: "q4", isCorrect: true, saveStatus: "queued" }, // 離線待同步：不計
    { questionId: "q5", isCorrect: false, saveStatus: "saved" }, // 未答／不會／答錯：不計
    { questionId: "q6", isCorrect: true, saveStatus: "saving" }, // 送出中：不計
    { questionId: "q6", isCorrect: true, saveStatus: "failed" }, // 失敗：不計
    { questionId: "q6", isCorrect: true, saveStatus: "discarded" }, // 作廢：不計
  ]);
  assert.equal(count, 2); // 僅 q1 與 q2

  // 全部離線（queued）時必須回 0
  const offlineCount = quizUtils.computeRemovedMistakeCount(priorMistakes, [
    { questionId: "q1", isCorrect: true, saveStatus: "queued" },
    { questionId: "q2", isCorrect: true, saveStatus: "queued" },
  ]);
  assert.equal(offlineCount, 0);
});

// 4. UT-2 #2: 統計「正確率最低的 6 章」排除 0 題章節、按正確率由低到高，未滿 6 章不補空章
runTest("UT-2 #2 selectWeakestChapters excludes 0-question chapters and does not pad", () => {
  const rows = [
    { id: 1, answered: 0, accuracy: null },
    { id: 2, answered: 5, accuracy: 80 },
    { id: 3, answered: 0, accuracy: null },
    { id: 4, answered: 3, accuracy: 33 },
    { id: 5, answered: 4, accuracy: 50 },
    { id: 6, answered: 2, accuracy: 50 },
    { id: 7, answered: 0, accuracy: null },
    { id: 8, answered: 0, accuracy: null },
  ];
  const weakest = quizUtils.selectWeakestChapters(rows, 6);
  assert.deepEqual(
    weakest.map((r) => r.id),
    [4, 5, 6, 2],
  );
  assert.equal(weakest.length, 4);

  // 全為 0 題章節時回空陣列
  assert.deepEqual(
    quizUtils.selectWeakestChapters([
      { id: 1, answered: 0, accuracy: null },
      { id: 2, answered: 0, accuracy: null },
    ]),
    [],
  );

  // 超過 6 章已作答時只取最低 6 章
  const many = Array.from({ length: 10 }, (_, i) => ({
    id: i + 1,
    answered: 10,
    accuracy: (10 - i) * 10,
  }));
  assert.deepEqual(
    quizUtils.selectWeakestChapters(many, 6).map((r) => r.id),
    [10, 9, 8, 7, 6, 5],
  );
});

// 5. D5: 題數口徑用詞統一
runTest("D5 question-sets labels align with 本章題目, 相關考題, 歷年考題", () => {
  assert.equal(questionSets.questionCountText("S1", 100), "歷年考題 100 題");
  assert.equal(questionSets.questionCountText("S2", 47), "本章題目 47 題");
  assert.equal(questionSets.questionCountText("S5", 42), "相關考題 42 題");
  assert.equal(questionSets.questionCountText("S6", 140), "相關考題 140 題");
  assert.equal(questionSets.relatedSectionCountText(12), "相關考題 12 題");
  assert.equal(questionSets.chapterCountText(47, 3), "本章題目 47 題・跨章收錄 3 題");
});

console.log("ALL UT-2 TESTS PASSED");
