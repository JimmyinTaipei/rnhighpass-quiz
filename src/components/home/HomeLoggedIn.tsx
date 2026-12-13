import { Suspense } from "react";
import { HomeDashboardView, homeDateLabel } from "@/components/home/HomeDashboardView";
import { HomeFirstVisit } from "@/components/home/HomeFirstVisit";
import { HomeTodayCard } from "@/components/home/HomeTodayCard";
import type { WeakRow } from "@/components/home/HomeWeakCard";
import { HomePlanCard } from "@/components/plan/HomePlanCard";
import { computeWeekCompare, parsePeriod } from "@/lib/dashboard";
import { loadDashboard } from "@/lib/dashboard-data";
import { getAnswerData } from "@/lib/data";
import { loadReviewSchedule } from "@/lib/notebook-data";
import { describeDueBreakdown } from "@/lib/spaced-review";
import { getUserPlans } from "@/lib/plan-data";
import { matchesNationalScopeId, toCompactAnswerEntries } from "@/lib/plans";

/**
 * 已登入首頁的資料與版面（批次 24b）。
 * 全部沿用原本首頁各卡已經在讀的資料（getUserPlans／getAnswerData 有 React.cache，同一個請求只查一次；
 * loadDashboard 與 loadReviewSchedule 是原本 HomeDashboardCard、HomeReviewCard 的），不新增任何 Supabase 查詢。
 */
export async function HomeLoggedIn({ todayIso, userId }: { todayIso: string; userId?: string | null }) {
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
    subjectName: c.subjectName,
    group: c.group,
    label: c.label,
    wrong: c.wrongQuestions,
  }));

  // 完全沒作答過：不放空的「這週」卡；上週的數字用同一份 user_activity.days，不新增查詢
  const stats = states.length === 0 ? null : computeWeekCompare(dash.activity);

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
          userId={userId ?? null}
          dueCount={review.due.length}
          dueNote={describeDueBreakdown(review.due)}
          weak={weak[0] ? { id: weak[0].id, label: `${weak[0].subjectName} ${weak[0].label}`, wrong: weak[0].wrong } : null}
          plan={national}
          answerEntries={scopedEntries}
          dateLabel={homeDateLabel(todayIso)}
        />
      }
      stats={stats}
      weak={weak}
    />
  );
}

/** 載入中的骨架：和 Dashboard 同樣的格子，避免資料進來時版面跳動 */
export function HomeLoggedInSkeleton() {
  const box = "rounded-card border border-line bg-card shadow-(--shadow-dash) motion-safe:animate-pulse";
  return (
    <div aria-hidden className="grid grid-cols-12 gap-3 md:gap-4">
      <div className={`${box} order-2 col-span-12 h-40 md:order-1 md:col-span-6 md:h-56 lg:col-span-5`} />
      <div className={`${box} order-1 col-span-12 h-48 md:order-2 md:col-span-6 md:h-56 lg:col-span-7`} />
      <div className={`${box} order-3 col-span-12 hidden h-24 md:block`} />
      <div className={`${box} order-5 col-span-12 h-28`} />
    </div>
  );
}
