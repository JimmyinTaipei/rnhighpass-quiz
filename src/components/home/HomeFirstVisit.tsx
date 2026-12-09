import { FirstVisitCardView } from "@/components/home/FirstVisitCard";
import { getUserPlans } from "@/lib/plan-data";

interface HomeFirstVisitProps {
  isLoggedIn: boolean;
  todayIso: string;
}

/**
 * 首頁首次進站三選一的 server 包裝（A-2／N1）：
 * - 未登入：零資料庫查詢，由 client 依 localStorage 判斷是否已選過（目標需登入才能建立，選完提示登入）
 * - 已登入：共用 getUserPlans() 的 React.cache()（與 HomePlanCard 同一次查詢，淨新增 0 查詢）；
 *   已有任一進行中目標或資料表不可用時直接不顯示
 */
export async function HomeFirstVisit({
  isLoggedIn,
  todayIso,
}: HomeFirstVisitProps) {
  if (!isLoggedIn) {
    return <FirstVisitCardView hasServerPlan={false} todayIso={todayIso} />;
  }

  const plansResult = await getUserPlans();
  if (plansResult.unavailable) return null;

  const hasServerPlan =
    plansResult.national !== null || plansResult.activeSchool.length > 0;
  if (hasServerPlan) return null;

  return <FirstVisitCardView hasServerPlan={false} todayIso={todayIso} />;
}
