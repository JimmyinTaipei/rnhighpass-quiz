import { Suspense } from "react";
import { HomeDashboardView } from "@/components/home/HomeDashboardView";
import { HomeFirstVisit } from "@/components/home/HomeFirstVisit";
import type { HomeStatsData } from "@/components/home/HomeStats";
import { HomeTodayCard } from "@/components/home/HomeTodayCard";
import type { WeakRow } from "@/components/home/HomeWeakCard";
import { HomePlanCard } from "@/components/plan/HomePlanCard";
import { parsePeriod } from "@/lib/dashboard";
import { loadDashboard } from "@/lib/dashboard-data";
import { getAnswerData } from "@/lib/data";
import { loadReviewSchedule } from "@/lib/notebook-data";
import { getUserPlans } from "@/lib/plan-data";
import { matchesNationalScopeId, toCompactAnswerEntries } from "@/lib/plans";

/**
 * 已登入首頁的資料與版面（批次 24b）。
 * 全部沿用原本首頁各卡已經在讀的資料（getUserPlans／getAnswerData 有 React.cache，同一個請求只查一次；
 * loadDashboard 與 loadReviewSchedule 是原本 HomeDashboardCard、HomeReviewCard 的），不新增任何 Supabase 查詢。
 */
export async function HomeLoggedIn({ todayIso }: { todayIso: string }) {
  const [plansResult, , dash, review] = await Promise.all([
    getUserPlans(),
    getAnswerData(),
    loadDashboard(parsePeriod({ range: "7" })),
    loadReviewSchedule(),
  ]);
  const { dashboard, states } = dash;

  const national = plansResult.unavailable ? null : plansResult.national;
  const scopedEntries = national
    ? toCompactAnswerEntries(states.filter((s) => matchesNationalScopeId(s.questionId, national.scope)))
    : [];

  const weak: WeakRow[] = dashboard.weakChapters.slice(0, 3).map((c) => ({
    id: c.chapterId,
    label: `${c.subjectName} ${c.label}`,
    wrong: c.wrongQuestions,
  }));

  // 完全沒作答過：不放空的數字卡
  const stats: HomeStatsData | null =
    states.length === 0
      ? null
      : {
          answered: dashboard.kpi.answered,
          accuracy: dashboard.kpi.accuracy,
          wrong: dashboard.daily.reduce((n, d) => n + d.wrong, 0),
          daily: dashboard.daily.map((d) => ({ label: d.label, total: d.correct + d.wrong })),
        };

  return (
    <HomeDashboardView
      goal={
        <>
          {/* 首次進站三選一：這台裝置沒選過、且沒有任何進行中目標時才出現（自己會判斷，沒有就不佔位） */}
          <Suspense fallback={null}>
            <HomeFirstVisit isLoggedIn todayIso={todayIso} />
          </Suspense>
          <HomePlanCard />
        </>
      }
      today={
        <HomeTodayCard
          isLoggedIn
          dueCount={review.due.length}
          weak={weak[0] ? { id: weak[0].id, label: weak[0].label, wrong: weak[0].wrong } : null}
          plan={national}
          answerEntries={scopedEntries}
        />
      }
      stats={stats}
      weak={weak}
    />
  );
}

/** 載入中的骨架：和 Dashboard 同樣的格子，避免資料進來時版面跳動 */
export function HomeLoggedInSkeleton() {
  const box = "rounded-card border border-line bg-card/70 backdrop-blur-md motion-safe:animate-pulse";
  return (
    <div aria-hidden className="grid grid-cols-12 gap-3 md:gap-4">
      <div className={`${box} order-2 col-span-12 h-40 md:order-1 md:col-span-6 md:h-56 lg:col-span-5`} />
      <div className={`${box} order-1 col-span-12 h-48 md:order-2 md:col-span-6 md:h-56 lg:col-span-7`} />
      <div className={`${box} order-3 col-span-4 h-20`} />
      <div className={`${box} order-3 col-span-4 h-20`} />
      <div className={`${box} order-3 col-span-4 h-20`} />
      <div className={`${box} order-6 col-span-12 h-28`} />
    </div>
  );
}
