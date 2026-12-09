// A-3 單元測試：目標頁章節弱點（國考目標與學校考試範圍、排序、門檻與做錯題連結）
// 執行方式：node --experimental-strip-types scripts/test-weak-chapters.ts

import assert from "node:assert/strict";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as PlansMod from "../src/lib/plans";
import type { NationalPlanScope, PlanAnswerRecord, SchoolPlanScope } from "../src/lib/plans";
import type { QuizIndex } from "../src/lib/quiz-index";

const SRC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");

type RegisterHooksFn = (hooks: {
  resolve: (
    specifier: string,
    context: { parentURL?: string },
    nextResolve: (specifier: string, context: { parentURL?: string }) => unknown,
  ) => unknown;
  load: (
    url: string,
    context: Record<string, unknown>,
    nextLoad: (url: string, context: Record<string, unknown>) => unknown,
  ) => unknown;
}) => void;

const registerHooks = (nodeModule as unknown as { registerHooks: RegisterHooksFn }).registerHooks;

registerHooks({
  resolve(specifier, context, nextResolve) {
    const tryResolve = (base: string) => {
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { url: pathToFileURL(candidate).href, shortCircuit: true };
        }
      }
      return null;
    };
    if (specifier.startsWith("@/")) {
      const hit = tryResolve(path.join(SRC_DIR, specifier.slice(2)));
      if (hit) return hit;
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !path.extname(specifier) &&
      context.parentURL?.startsWith("file://")
    ) {
      const hit = tryResolve(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
      if (hit) return hit;
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith("file://") && url.endsWith(".json")) {
      return {
        format: "module",
        source: `export default ${fs.readFileSync(fileURLToPath(url), "utf8")};`,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const {
  PLAN_WEAK_CHAPTER_EXPANDED_LIMIT,
  PLAN_WEAK_CHAPTER_LIMIT,
  PLAN_WEAK_CHAPTER_MIN_ANSWERED,
  computeNationalWeakChapters,
  computeSchoolPlanAnalytics,
  computeSchoolWeakChapters,
  planChapterWrongQuizHref,
  rankWeakChapters,
} = (await import("../src/lib/plans")) as typeof PlansMod;

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`✓ ${name}`);
}

test("rankWeakChapters：過濾作答 < 5 題與 100% 無錯題，依正確率低到高列前 5 名", () => {
  const result = rankWeakChapters([
    { chapterId: 1, answered: 4, correct: 0 }, // < 5 題，排除
    { chapterId: 2, answered: 10, correct: 10 }, // 100% 無錯題，排除
    { chapterId: 3, answered: 10, correct: 8 }, // 80%（錯 2）
    { chapterId: 4, answered: 5, correct: 2 }, // 40%（錯 3）
    { chapterId: 5, answered: 10, correct: 6 }, // 60%（錯 4）
    { chapterId: 6, answered: 5, correct: 3 }, // 60%（錯 2，同正確率排在 chapter 5 後）
    { chapterId: 7, answered: 6, correct: 3 }, // 50%（錯 3）
    { chapterId: 8, answered: 8, correct: 2 }, // 25%（錯 6）
    { chapterId: 9, answered: 10, correct: 7 }, // 70%（錯 3，第 6 名被截斷）
  ]);

  assert.equal(PLAN_WEAK_CHAPTER_MIN_ANSWERED, 5);
  assert.equal(PLAN_WEAK_CHAPTER_LIMIT, 5);
  assert.deepEqual(
    result.map((r) => r.chapterId),
    [8, 4, 7, 5, 6],
  );
  assert.deepEqual(
    result.map((r) => r.accuracy),
    [25, 40, 50, 60, 60],
  );
  assert.deepEqual(
    result.map((r) => r.wrongCount),
    [6, 3, 3, 4, 2],
  );
});

test("rankWeakChapters：limit 參數讓目標頁能列出更多章（先顯示前 5、按「顯示更多」看其餘）", () => {
  const buckets = Array.from({ length: 12 }, (_, i) => ({ chapterId: i + 1, answered: 10, correct: 9 - (i % 5) }));
  assert.equal(PLAN_WEAK_CHAPTER_EXPANDED_LIMIT, 15);
  assert.equal(rankWeakChapters(buckets).length, PLAN_WEAK_CHAPTER_LIMIT);
  const more = rankWeakChapters(buckets, PLAN_WEAK_CHAPTER_MIN_ANSWERED, PLAN_WEAK_CHAPTER_EXPANDED_LIMIT);
  assert.equal(more.length, 12);
  // 前 5 名和預設呼叫一樣
  assert.deepEqual(
    more.slice(0, PLAN_WEAK_CHAPTER_LIMIT).map((r) => r.chapterId),
    rankWeakChapters(buckets).map((r) => r.chapterId),
  );
});

test("computeNationalWeakChapters：只算目標梯次與考科範圍內，並以最近作答日去重", () => {
  const index: QuizIndex = {
    sittings: ["110-1", "114-1", "115-1"],
    subjects: {
      "07_內外": [
        // ch 101：6 題在 115-1 MS（範圍內），答錯 4 題 → 33%
        ["115-1_MS_001", 101, 2],
        ["115-1_MS_002", 101, 2],
        ["115-1_MS_003", 101, 2],
        ["115-1_MS_004", 101, 2],
        ["115-1_MS_005", 101, 2],
        ["115-1_MS_006", 101, 2],
        // ch 102：6 題在 110-1 MS（範圍外梯次，不計）
        ["110-1_MS_001", 102, 0],
        ["110-1_MS_002", 102, 0],
        ["110-1_MS_003", 102, 0],
        ["110-1_MS_004", 102, 0],
        ["110-1_MS_005", 102, 0],
        ["110-1_MS_006", 102, 0],
      ],
      "05_基護": [
        // ch 201：5 題在 114-1 FA（考科不在 scope.groups，不計）
        ["114-1_FA_001", 201, 1],
        ["114-1_FA_002", 201, 1],
        ["114-1_FA_003", 201, 1],
        ["114-1_FA_004", 201, 1],
        ["114-1_FA_005", 201, 1],
      ],
      "01_生解": [
        // ch 301：5 題在 114-1 BM（範圍內），答錯 1 題 → 80%
        ["114-1_BM_001", 301, 1],
        ["114-1_BM_002", 301, 1],
        ["114-1_BM_003", 301, 1],
        ["114-1_BM_004", 301, 1],
        ["114-1_BM_005", 301, 1],
      ],
    },
  };

  const scope: NationalPlanScope = {
    from: "114-1",
    to: "115-1",
    groups: ["BM", "MS"],
  };

  const records: PlanAnswerRecord[] = [
    // ch 101：其中 001 先錯後對（取 lastDay 較新的對）
    { questionId: "115-1_MS_001", lastCorrect: false, lastDay: 100 },
    { questionId: "115-1_MS_001", lastCorrect: true, lastDay: 105 },
    { questionId: "115-1_MS_002", lastCorrect: true, lastDay: 101 },
    { questionId: "115-1_MS_003", lastCorrect: false, lastDay: 101 },
    { questionId: "115-1_MS_004", lastCorrect: false, lastDay: 101 },
    { questionId: "115-1_MS_005", lastCorrect: false, lastDay: 101 },
    { questionId: "115-1_MS_006", lastCorrect: false, lastDay: 101 },
    // ch 102（範圍外全錯）
    { questionId: "110-1_MS_001", lastCorrect: false, lastDay: 101 },
    { questionId: "110-1_MS_002", lastCorrect: false, lastDay: 101 },
    { questionId: "110-1_MS_003", lastCorrect: false, lastDay: 101 },
    { questionId: "110-1_MS_004", lastCorrect: false, lastDay: 101 },
    { questionId: "110-1_MS_005", lastCorrect: false, lastDay: 101 },
    { questionId: "110-1_MS_006", lastCorrect: false, lastDay: 101 },
    // ch 201（未選考科全錯）
    { questionId: "114-1_FA_001", lastCorrect: false, lastDay: 101 },
    { questionId: "114-1_FA_002", lastCorrect: false, lastDay: 101 },
    { questionId: "114-1_FA_003", lastCorrect: false, lastDay: 101 },
    { questionId: "114-1_FA_004", lastCorrect: false, lastDay: 101 },
    { questionId: "114-1_FA_005", lastCorrect: false, lastDay: 101 },
    // ch 301（範圍內錯 1 題）
    { questionId: "114-1_BM_001", lastCorrect: true, lastDay: 101 },
    { questionId: "114-1_BM_002", lastCorrect: true, lastDay: 101 },
    { questionId: "114-1_BM_003", lastCorrect: true, lastDay: 101 },
    { questionId: "114-1_BM_004", lastCorrect: true, lastDay: 101 },
    { questionId: "114-1_BM_005", lastCorrect: false, lastDay: 101 },
  ];

  const weak = computeNationalWeakChapters(index, scope, records);
  assert.deepEqual(weak, [
    { chapterId: 101, answered: 6, correct: 2, wrongCount: 4, accuracy: 33 },
    { chapterId: 301, answered: 5, correct: 4, wrongCount: 1, accuracy: 80 },
  ]);
});

test("computeSchoolWeakChapters：沿用 computeSchoolPlanAnalytics 並套用學校考試範圍", () => {
  const index: QuizIndex = {
    sittings: ["110-1", "115-1"],
    subjects: {
      "07_內外": [
        ["115-1_MS_001", 101, 1],
        ["115-1_MS_002", 101, 1],
        ["115-1_MS_003", 101, 1],
        ["115-1_MS_004", 101, 1],
        ["115-1_MS_005", 101, 1],
        ["115-1_MS_006", 102, 1],
        ["115-1_MS_007", 102, 1],
        ["115-1_MS_008", 102, 1],
        ["115-1_MS_009", 102, 1],
        ["115-1_MS_010", 102, 1],
        ["115-1_MS_011", 103, 1], // 不在學校考試 chapterIds
        ["115-1_MS_012", 103, 1],
        ["115-1_MS_013", 103, 1],
        ["115-1_MS_014", 103, 1],
        ["115-1_MS_015", 103, 1],
      ],
    },
  };

  const scope: SchoolPlanScope = {
    subjectId: "07_內外",
    chapterIds: [101, 102],
    from: null,
    to: null,
  };
  const records: PlanAnswerRecord[] = [
    // ch 101：3/5 對 → 60%
    { questionId: "115-1_MS_001", lastCorrect: true, lastDay: 10 },
    { questionId: "115-1_MS_002", lastCorrect: true, lastDay: 10 },
    { questionId: "115-1_MS_003", lastCorrect: true, lastDay: 10 },
    { questionId: "115-1_MS_004", lastCorrect: false, lastDay: 10 },
    { questionId: "115-1_MS_005", lastCorrect: false, lastDay: 10 },
    // ch 102：1/5 對 → 20%
    { questionId: "115-1_MS_006", lastCorrect: true, lastDay: 10 },
    { questionId: "115-1_MS_007", lastCorrect: false, lastDay: 10 },
    { questionId: "115-1_MS_008", lastCorrect: false, lastDay: 10 },
    { questionId: "115-1_MS_009", lastCorrect: false, lastDay: 10 },
    { questionId: "115-1_MS_010", lastCorrect: false, lastDay: 10 },
    // ch 103（範圍外全錯）
    { questionId: "115-1_MS_011", lastCorrect: false, lastDay: 10 },
    { questionId: "115-1_MS_012", lastCorrect: false, lastDay: 10 },
    { questionId: "115-1_MS_013", lastCorrect: false, lastDay: 10 },
    { questionId: "115-1_MS_014", lastCorrect: false, lastDay: 10 },
    { questionId: "115-1_MS_015", lastCorrect: false, lastDay: 10 },
  ];

  const analytics = computeSchoolPlanAnalytics(index, scope, { from: "115-1", to: "115-1" }, records);
  const weak = computeSchoolWeakChapters(analytics);
  assert.deepEqual(weak, [
    { chapterId: 102, answered: 5, correct: 1, wrongCount: 4, accuracy: 20 },
    { chapterId: 101, answered: 5, correct: 3, wrongCount: 2, accuracy: 60 },
  ]);
});

test("planChapterWrongQuizHref：正確帶出 wrong=1、梯次區間與返回目標頁參數", () => {
  assert.equal(
    planChapterWrongQuizHref(412, {
      planKind: "national",
      from: "111-1",
      to: "115-3",
    }),
    "/chapters/412/quiz?wrong=1&from=111-1&to=115-3&return=plan-national",
  );
  assert.equal(
    planChapterWrongQuizHref(412, {
      planKind: "national",
      from: null,
      to: null,
      sittings: ["101-1", "115-3"],
    }),
    "/chapters/412/quiz?wrong=1&from=101-1&to=115-3&return=plan-national",
  );
  assert.equal(
    planChapterWrongQuizHref(412, {
      planKind: "school",
      from: null,
      to: null,
    }),
    "/chapters/412/quiz?wrong=1&return=plan-school",
  );
  assert.equal(
    planChapterWrongQuizHref(412, {
      planKind: "school",
      from: "101-1",
      to: "115-3",
    }),
    "/chapters/412/quiz?wrong=1&from=101-1&to=115-3&return=plan-school",
  );
});

console.log(`\n全部通過（${passed}/${passed}）`);
