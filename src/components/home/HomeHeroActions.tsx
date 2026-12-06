import { HomeHeroActionsView } from "@/components/home/HomeHeroActionsView";
import { getAnswerData } from "@/lib/data";
import { getUserPlans } from "@/lib/plan-data";
import { matchesNationalScopeId, toCompactAnswerEntries } from "@/lib/plans";

/**
 * 首頁 hero 按鈕列（已登入）：
 * 共用首頁 HomePlanCard 同一請求內的 getUserPlans() 與 getAnswerData()（React.cache()），不新增查詢。
 */
export async function HomeHeroActions() {
  const [plansResult, answerData] = await Promise.all([getUserPlans(), getAnswerData()]);
  const national = plansResult.unavailable ? null : plansResult.national;
  const scopedEntries = national
    ? toCompactAnswerEntries(
        answerData.states.filter((s) => matchesNationalScopeId(s.questionId, national.scope)),
      )
    : [];

  return (
    <HomeHeroActionsView
      isLoggedIn={true}
      plan={national}
      answerEntries={scopedEntries}
    />
  );
}
