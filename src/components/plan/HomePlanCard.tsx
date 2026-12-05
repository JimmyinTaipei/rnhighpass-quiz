import {
  GuestHomePlanCard,
  HomePlanCardEmpty,
  HomePlanCardView,
} from "@/components/plan/HomePlanCardView";
import { todayTaipeiIso } from "@/data/exam-calendar";
import { getAnswerData, getCurrentUser } from "@/lib/data";
import { getActiveNationalPlan } from "@/lib/plan-data";
import { matchesNationalScopeId, toCompactAnswerEntries } from "@/lib/plans";

/**
 * 首頁「我的目標」卡（D-2／D-3／D-4）：
 * - 未登入：讀本機 localStorage 目標；有目標顯示倒數、範圍與「登入後開始記錄進度」，沒有顯示一行連到 /plan/new
 * - 已登入、沒有目標：顯示一行「設定國考日期，追蹤進度」連到 /plan/new
 * - 已登入、有目標：顯示倒數天數、進度條、卡片標題連到 /plan，「繼續」與 /plan 共用同一去處函式
 */
export async function HomePlanCard() {
  const todayIso = todayTaipeiIso();
  const user = await getCurrentUser();
  if (!user) return <GuestHomePlanCard todayIso={todayIso} />;

  const [activeResult, answerData] = await Promise.all([
    getActiveNationalPlan(),
    getAnswerData(),
  ]);

  // 0018 還沒套用（user_plans 不存在）時整張卡不顯示，避免引導到存不了的表單
  if (activeResult.unavailable) return null;

  if (!activeResult.plan) {
    return <HomePlanCardEmpty />;
  }

  // 只送出落在目標範圍內的作答狀態（含 lastDay 讓「繼續」與 /plan 算到同一卷）
  const scopedStates = answerData.states.filter((s) =>
    matchesNationalScopeId(s.questionId, activeResult.plan!.scope),
  );

  return (
    <HomePlanCardView
      plan={activeResult.plan}
      answerEntries={toCompactAnswerEntries(scopedStates)}
      todayIso={todayIso}
    />
  );
}
