import { HomePlanCardEmpty, HomePlanCardView } from "@/components/plan/HomePlanCardView";
import { todayTaipeiIso } from "@/data/exam-calendar";
import { answeredIds } from "@/lib/answer-state";
import { getAnswerData, getCurrentUser } from "@/lib/data";
import { getActiveNationalPlan } from "@/lib/plan-data";
import { matchesNationalScopeId } from "@/lib/plans";

/**
 * 首頁「我的目標」卡（D-2）：
 * - 未登入：不顯示也不報錯（D-4 再補 localStorage 目標）
 * - 已登入、沒有目標：顯示一行「設定國考日期，追蹤進度」連到 /plan/new
 * - 已登入、有目標：顯示倒數天數、進度條（answer-state.ts 的 answeredIds × quiz-index.json）與「繼續」按鈕
 */
export async function HomePlanCard() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [activeResult, answerData] = await Promise.all([
    getActiveNationalPlan(),
    getAnswerData(),
  ]);

  // 0018 還沒套用（user_plans 不存在）時整張卡不顯示，避免引導到存不了的表單
  if (activeResult.unavailable) return null;

  if (!activeResult.plan) {
    return <HomePlanCardEmpty />;
  }

  // 只送出落在目標範圍內的已作答題號（去重後給前端與 quiz-index.json 算完成進度）
  const scopedAnswered = [
    ...new Set(
      answeredIds(answerData.states).filter((id) =>
        matchesNationalScopeId(id, activeResult.plan!.scope),
      ),
    ),
  ];

  return (
    <HomePlanCardView
      plan={activeResult.plan}
      answeredIds={scopedAnswered}
      todayIso={todayTaipeiIso()}
    />
  );
}
