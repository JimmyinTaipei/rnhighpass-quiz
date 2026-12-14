import assert from "node:assert/strict";
import type * as SpacedReviewMod from "../src/lib/spaced-review";
import type * as RoutesMod from "../src/lib/routes";
import type * as NavItemsMod from "../src/lib/nav-items";
import type { QuestionState } from "../src/lib/answer-state";

const { REVIEW_INTERVALS, reviewSchedule, taipeiDay } = (await import(
  new URL("../src/lib/spaced-review.ts", import.meta.url).href
)) as typeof SpacedReviewMod;
const { isProtectedPath, legacyMistakesRedirect } = (await import(
  new URL("../src/lib/routes.ts", import.meta.url).href
)) as typeof RoutesMod;
const { NAV_SECTIONS, activeItemHref, parentOf, sectionOf, segmentsFor, titleOf } = (await import(
  new URL("../src/lib/nav-items.ts", import.meta.url).href
)) as typeof NavItemsMod;

const NOW = new Date("2026-12-06T08:00:00+08:00");
const TODAY = taipeiDay(NOW);

function makeState(
  questionId: string,
  opts: Partial<QuestionState> & { wrongCount: number; streak: number; lastDay: number },
): QuestionState {
  return {
    questionId,
    lastOption: opts.lastOption ?? "A",
    lastCorrect: opts.lastCorrect ?? opts.streak > 0,
    wrongCount: opts.wrongCount,
    streak: opts.streak,
    lastDay: opts.lastDay,
  };
}

// 1. 錯題連續答對 5 次畢業後不再出現在 due／upcoming，並計入 graduated
{
  assert.deepEqual([...REVIEW_INTERVALS], [1, 3, 7, 14, 30]);
  const states: QuestionState[] = [
    makeState("115-1_MS_001", { wrongCount: 1, streak: 5, lastDay: TODAY - 40 }),
    makeState("115-1_MS_002", { wrongCount: 2, streak: 6, lastDay: TODAY - 100 }),
    makeState("115-1_MS_003", { wrongCount: 1, streak: 4, lastDay: TODAY - 30 }), // 尚未畢業，今天到期
  ];
  const schedule = reviewSchedule(states, NOW);
  assert.equal(schedule.graduated, 2);
  assert.deepEqual(
    schedule.due.map((i) => i.questionId),
    ["115-1_MS_003"],
  );
  assert.deepEqual(schedule.upcoming, [0, 0, 0, 0, 0, 0, 0]);
}

// 2. 間隔排程順序：逾期越久越前面；未來 7 天算進 upcoming
{
  const states: QuestionState[] = [
    makeState("q-overdue-3", { wrongCount: 1, streak: 0, lastDay: TODAY - 4 }), // due = today - 3
    makeState("q-due-today", { wrongCount: 1, streak: 1, lastDay: TODAY - 3 }), // due = today
    makeState("q-tomorrow", { wrongCount: 1, streak: 0, lastDay: TODAY }), // due = today + 1
    makeState("q-in-7-days", { wrongCount: 1, streak: 2, lastDay: TODAY }), // due = today + 7
    makeState("q-in-14-days", { wrongCount: 1, streak: 3, lastDay: TODAY }), // due = today + 14（超出 7 天視窗）
  ];
  const schedule = reviewSchedule(states, NOW);
  assert.deepEqual(
    schedule.due.map((i) => i.questionId),
    ["q-overdue-3", "q-due-today"],
  );
  assert.deepEqual(schedule.upcoming, [1, 0, 0, 0, 0, 0, 1]);
  assert.equal(schedule.graduated, 0);
}

// 3. 只算錯題：收藏一題沒做過（不在 states）或從未答錯（wrongCount = 0）都不會增加 due
{
  assert.equal(reviewSchedule.length, 1); // 只收 states（now 為選填預設參數），不再收 favoriteIds
  const baselineStates: QuestionState[] = [
    makeState("q-wrong", { wrongCount: 1, streak: 0, lastDay: TODAY - 1 }),
    makeState("q-never-wrong", { wrongCount: 0, streak: 1, lastDay: TODAY - 5, lastCorrect: true }),
  ];
  const before = reviewSchedule(baselineStates, NOW);
  assert.deepEqual(
    before.due.map((i) => i.questionId),
    ["q-wrong"],
  );
  // 模擬使用者收藏一題還沒做過的題目（不改變作答狀態）
  const afterFavoriteUnattempted = reviewSchedule(baselineStates, NOW);
  assert.equal(afterFavoriteUnattempted.due.length, before.due.length);
  // 完全沒有錯題時排程為空
  const empty = reviewSchedule([makeState("q-only-right", { wrongCount: 0, streak: 2, lastDay: TODAY - 10, lastCorrect: true })], NOW);
  assert.equal(empty.due.length, 0);
  assert.equal(empty.graduated, 0);
  assert.deepEqual(empty.upcoming, [0, 0, 0, 0, 0, 0, 0]);
}

// 4. 舊網址 /mistakes?tab=favorites|knowledge|tables 轉到 /favorites?tab=…
{
  assert.equal(legacyMistakesRedirect("/mistakes", { tab: "favorites" }), "/favorites?tab=questions");
  assert.equal(
    legacyMistakesRedirect("/mistakes", { tab: "favorites", subject: "07_內外" }),
    "/favorites?tab=questions&subject=07_%E5%85%A7%E5%A4%96",
  );
  assert.equal(legacyMistakesRedirect("/mistakes", { tab: "knowledge" }), "/favorites?tab=knowledge");
  assert.equal(legacyMistakesRedirect("/mistakes", { tab: "tables" }), "/favorites?tab=tables");
  // URLSearchParams 形式也支援
  assert.equal(
    legacyMistakesRedirect("/mistakes", new URLSearchParams("tab=tables")),
    "/favorites?tab=tables",
  );
  // 錯題本身或其他路徑不轉址
  assert.equal(legacyMistakesRedirect("/mistakes", {}), null);
  assert.equal(legacyMistakesRedirect("/mistakes", { tab: "mistakes" }), null);
  assert.equal(legacyMistakesRedirect("/mistakes", { tab: "mistakes", subject: "07_內外" }), null);
  assert.equal(legacyMistakesRedirect("/favorites", { tab: "tables" }), null);
}

// 5. /favorites 與 /mistakes 均受登入保護
{
  assert.equal(isProtectedPath("/mistakes"), true);
  assert.equal(isProtectedPath("/favorites"), true);
  assert.equal(isProtectedPath("/favorites/sub"), true);
  assert.equal(isProtectedPath("/learn"), false);
}

// 6. 導覽分區、批次 30 手機分段切換、返回鍵與標題
{
  const practice = NAV_SECTIONS.find((s) => s.key === "practice");
  assert.deepEqual(
    practice?.items.map((i) => `${i.label}:${i.href}`),
    ["刷題:/quiz", "國考模擬:/mock-exam"],
  );
  const me = NAV_SECTIONS.find((s) => s.key === "me");
  assert.deepEqual(
    me?.items.map((i) => `${i.label}:${i.href}`),
    [
      "考試目標:/plan",
      "收藏本:/favorites",
      "錯題管理:/mistakes",
      "做題統計:/stats",
      "更多＆設定:/settings",
    ],
  );
  assert.equal(sectionOf("/report"), "me");
  assert.equal(sectionOf("/privacy"), "me");
  assert.deepEqual(
    segmentsFor("/quiz")?.map((i) => i.label),
    ["刷題", "國考模擬"],
  );
  assert.equal(segmentsFor("/favorites"), null);
  assert.equal(segmentsFor("/mistakes"), null);
  assert.equal(sectionOf("/mistakes"), "me");
  assert.equal(sectionOf("/quiz/review"), "me");
  assert.equal(sectionOf("/favorites"), "me");
  assert.equal(activeItemHref("/mistakes"), "/mistakes");
  assert.equal(activeItemHref("/favorites"), "/favorites");
  assert.equal(activeItemHref("/quiz/review"), "/mistakes");
  assert.deepEqual(parentOf("/favorites"), { href: "/me", label: "我的" });
  assert.deepEqual(parentOf("/quiz/review"), { href: "/mistakes", label: "錯題管理" });
  assert.deepEqual(parentOf("/mistakes"), { href: "/me", label: "我的" });
  assert.equal(titleOf("/mistakes"), "錯題管理");
  assert.equal(titleOf("/favorites"), "收藏本");
}

console.log("ALL spaced-review, routes & nav-items tests passed!");
