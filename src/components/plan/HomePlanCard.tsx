import { GuestPlanAdoptCard } from "@/components/plan/GuestPlanAdoptCard";
import {
  GuestHomePlanCard,
  HomePlanCardEmpty,
  HomePlanCardView,
} from "@/components/plan/HomePlanCardView";
import { todayTaipeiIso } from "@/data/exam-calendar";
import { getAnswerData, getCurrentUser } from "@/lib/data";
import { getUserPlans } from "@/lib/plan-data";
import {
  matchesNationalScopeId,
  parseQuestionIdMeta,
  subjectIdToExamGroup,
  toCompactAnswerEntries,
} from "@/lib/plans";
import type { ExamGroupId } from "@/lib/subject-groups";

/**
 * 首頁「我的目標」卡（D-2～D-4／A-1）：
 * - 未登入：讀本機 localStorage 國考與進行中學校考試；有任一目標即顯示，沒有則顯示單行設定引導
 * - 已登入、無任何進行中目標：顯示單行引導連到 /plan/new
 * - 已登入、有進行中目標：單次讀 getUserPlans() ＋既有 getAnswerData()，同卡顯示國考列＋學校考試（最多 3 列，其餘收合）
 */
export async function HomePlanCard() {
  const todayIso = todayTaipeiIso();
  const user = await getCurrentUser();
  if (!user) return <GuestHomePlanCard todayIso={todayIso} />;

  const [plansResult, answerData] = await Promise.all([
    getUserPlans(),
    getAnswerData(),
  ]);

  // 資料表不存在或讀取失敗時不顯示，避免引導到存不了的表單
  if (plansResult.unavailable) return null;

  const { national, activeSchool } = plansResult;
  if (!national && activeSchool.length === 0) {
    return (
      <>
        <GuestPlanAdoptCard className="w-full max-w-md" />
        <HomePlanCardEmpty />
      </>
    );
  }

  // 只送出可能落在國考目標或任一進行中學校考試對應考科內的作答狀態，維持精簡 payload
  const schoolGroups = new Set<ExamGroupId>();
  for (const sp of activeSchool) {
    const g = subjectIdToExamGroup(sp.scope.subjectId);
    if (g) schoolGroups.add(g);
  }

  const scopedStates = answerData.states.filter((s) => {
    if (national && matchesNationalScopeId(s.questionId, national.scope)) return true;
    if (schoolGroups.size > 0) {
      const meta = parseQuestionIdMeta(s.questionId);
      if (meta && schoolGroups.has(meta.group)) return true;
    }
    return false;
  });

  return (
    <>
      <GuestPlanAdoptCard className="w-full max-w-md" />
      <HomePlanCardView
        plan={national}
        schoolPlans={activeSchool}
        answerEntries={toCompactAnswerEntries(scopedStates)}
        todayIso={todayIso}
      />
    </>
  );
}
