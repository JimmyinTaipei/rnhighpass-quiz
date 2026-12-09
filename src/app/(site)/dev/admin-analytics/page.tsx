import { notFound } from "next/navigation";
import {
  AdminAnalyticsShell,
  ANALYTICS_RANGES,
  ContentTab,
  OverviewTab,
  PlansTab,
  SystemTab,
  UsageTab,
  type HardRow,
  type HeatRow,
} from "@/components/admin/AdminAnalyticsView";
import {
  MB,
  parseAdminTab,
  type CapacityRow,
  type InactivityBucket,
  type PlanExamDate,
  type PlanStats,
  type ReportStats,
  type RetentionMonth,
  type SignupDay,
} from "@/lib/admin-stats";
import type { AnonUserSummary, SiteTotals, UsageDay } from "@/lib/data";

/**
 * 開發用管理員統計預覽：/dev/admin-analytics?tab=overview|usage|plans|content|system
 * 只在 next dev 存在，上線一律 404。本機看不到管理員畫面，這裡用假資料渲染五個分頁，
 * 供版面檢查與截圖用，不查任何資料庫。數字是編的，不代表真實使用情況。
 */

const BASE = "/dev/admin-analytics";

function dayString(offsetFromToday: number): string {
  const d = new Date(Date.UTC(2026, 11, 9)); // 假資料固定在 2026-12-09，截圖不會隨日期變
  d.setUTCDate(d.getUTCDate() + offsetFromToday);
  return d.toISOString().slice(0, 10);
}

/** 可重現的偽亂數，讓每次截圖一樣 */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function fakeSignups(n: number): SignupDay[] {
  const rnd = seeded(7);
  return Array.from({ length: n }, (_, i) => {
    const offset = i - (n - 1);
    const base = offset > -20 ? 9 : 4;
    const signups = Math.max(0, Math.round(base + rnd() * 10 - (offset < -60 ? 2 : 0)));
    return { day: dayString(offset), signups, signups_answered: Math.round(signups * (0.5 + rnd() * 0.3)) };
  });
}

function fakeUsage(n: number): UsageDay[] {
  const rnd = seeded(11);
  return Array.from({ length: n }, (_, i) => {
    const offset = i - (n - 1);
    const active = Math.round(20 + (i / n) * 40 + rnd() * 25);
    return { day: dayString(offset), active_users: active, answers: active * (14 + Math.round(rnd() * 12)), new_users: Math.round(rnd() * 9) };
  });
}

const TOTALS: SiteTotals = {
  registered_users: 842,
  users_with_answers: 611,
  total_answers: 58214,
  active_users_7d: 203,
  active_users_30d: 377,
  answers_7d: 6120,
};

const RETENTION: RetentionMonth[] = [
  { month: "2026-07-01", registered: 61, answered: 44, returned_7d: 30, returned_28d: 19 },
  { month: "2026-08-01", registered: 88, answered: 63, returned_7d: 41, returned_28d: 26 },
  { month: "2026-09-01", registered: 102, answered: 75, returned_7d: 49, returned_28d: 30 },
  { month: "2026-10-01", registered: 131, answered: 96, returned_7d: 61, returned_28d: 33 },
  { month: "2026-11-01", registered: 214, answered: 160, returned_7d: 94, returned_28d: 38 },
  { month: "2026-12-01", registered: 246, answered: 173, returned_7d: 52, returned_28d: 4 },
];

const INACTIVITY: InactivityBucket[] = [
  { bucket: "7 天內", users: 203 },
  { bucket: "8–30 天", users: 174 },
  { bucket: "31–90 天", users: 188 },
  { bucket: "91 天–1 年", users: 152 },
  { bucket: "1–2 年", users: 71 },
  { bucket: "2–4.5 年", users: 38 },
  { bucket: "4.5 年以上", users: 9 },
  { bucket: "從沒用過", users: 7 },
];

const SUBJECTS_FOR_USERS = ["內外科", "基礎醫學", "護理行政", "產兒科", "精神科"];
const USERS: AnonUserSummary[] = Array.from({ length: 40 }, (_, i) => ({
  user_no: i + 1,
  answers: 640 - i * 14,
  accuracy: 88 - (i % 17),
  active_days: 52 - i,
  top_subject: SUBJECTS_FOR_USERS[i % SUBJECTS_FOR_USERS.length],
  first_active: dayString(-120 + i * 2),
  last_active: dayString(-(i % 9)),
}));

const PLAN_STATS: PlanStats = {
  national_users: 318,
  school_users: 57,
  school_plans: 74,
  both_users: 41,
  national_le30: 12,
  national_31_90: 96,
  national_gt90: 161,
  national_expired: 9,
  national_no_date: 40,
  archived_plans: 23,
};
const PLAN_DATES: PlanExamDate[] = [
  { exam_date: "2027-02-20", users: 96 },
  { exam_date: "2027-07-17", users: 152 },
  { exam_date: "2027-11-20", users: 9 },
  { exam_date: "2026-11-28", users: 9 },
  { exam_date: "2028-02-19", users: 12 },
];

const HEAT: HeatRow[] = Array.from({ length: 20 }, (_, i) => ({
  chapterId: 100 + i,
  label: ["內外科", "基礎醫學", "產兒科", "精神科"][i % 4] + ` ${i + 1} 章節名稱示範`,
  answers: 900 - i * 37,
  users: 140 - i * 4,
  accuracy: 82 - (i % 11),
}));
const HARD: HardRow[] = Array.from({ length: 12 }, (_, i) => ({
  questionId: `demo-${i}`,
  source: `114-${(i % 3) + 1} 內外 #${10 + i}`,
  stem: "有關左心室衰竭病人常見的臨床表徵與護理指導，下列敘述何者正確？",
  chapterId: 100 + i,
  users: 60 - i * 3,
  wrongRate: 78 - i * 3,
}));

const REPORTS: ReportStats = {
  new_count: 14,
  resolved_count: 52,
  wontfix_count: 8,
  withdrawn_count: 5,
  oldest_pending_days: 9,
  avg_handle_days: 2.4,
  median_handle_days: 1.1,
};

const TABLE_NAMES: [string, number, number, boolean][] = [
  ["questions", 61, 9400, false],
  ["explanations", 43, 9400, false],
  ["user_paper_state", 19, 5300, true],
  ["tables_", 8.2, 620, false],
  ["knowledge_pages", 6.1, 660, false],
  ["user_activity", 3.4, 842, true],
  ["user_plans", 0.9, 392, true],
  ["error_reports", 0.5, 79, true],
  ["user_knowledge_favorites", 0.4, 1220, true],
  ["user_table_favorites", 0.2, 640, true],
  ["topics", 0.2, 310, false],
  ["chapters", 0.1, 120, false],
  ["subjects", 0.05, 12, false],
  ["admins", 0.03, 1, true],
  ["user_last_visit", 0.1, 600, true],
];
const CAPACITY: CapacityRow[] = [
  { kind: "database", name: "postgres", bytes: 248 * MB, est_rows: 0, user_data: false },
  { kind: "auth_users", name: "auth.users", bytes: 1.4 * MB, est_rows: 842, user_data: true },
  { kind: "public_user_data", name: "public（有 user_id 的表）", bytes: 24.6 * MB, est_rows: 8400, user_data: true },
  { kind: "public_content", name: "public（其餘的表）", bytes: 119.5 * MB, est_rows: 20000, user_data: false },
  ...TABLE_NAMES.map(([name, mb, rows, user]): CapacityRow => ({ kind: "table", name, bytes: Math.round(mb * MB), est_rows: rows, user_data: user })),
];

export default async function DevAdminAnalyticsPage(props: PageProps<"/dev/admin-analytics">) {
  if (process.env.NODE_ENV !== "development") notFound();

  const sp = await props.searchParams;
  const requested = Number(sp.days);
  const days = (ANALYTICS_RANGES as readonly number[]).includes(requested) ? requested : 30;
  const tab = parseAdminTab(sp.tab);
  const view = sp.view === "week" ? "week" : "day";
  // ?big=1 把預估推過 350 MB 警示線，看警示條的樣子
  const capacity =
    sp.big === "1"
      ? CAPACITY.map((c) => (c.kind === "auth_users" ? { ...c, est_rows: 300 } : c))
      : CAPACITY;

  return (
    <AdminAnalyticsShell base={BASE} tab={tab} days={days} error={null}>
      {tab === "overview" && <OverviewTab days={days} totals={TOTALS} usage={fakeUsage(days)} signups30={fakeSignups(30)} />}
      {tab === "usage" && (
        <UsageTab base={BASE} days={days} view={view} signups={fakeSignups(days)} retention={RETENTION} inactivity={INACTIVITY} loginOnly={sp.loginonly === "0" ? null : 23} users={USERS} />
      )}
      {tab === "plans" && <PlansTab stats={PLAN_STATS} dates={PLAN_DATES} />}
      {tab === "content" && (
        <ContentTab
          days={days}
          subjectRows={[
            { name: "內外科", answers: 21400 },
            { name: "基礎醫學", answers: 12800 },
            { name: "產兒科", answers: 9300 },
            { name: "護理行政", answers: 7200 },
            { name: "精神科", answers: 4100 },
          ]}
          heat={HEAT}
          hardest={HARD}
        />
      )}
      {tab === "system" && <SystemTab reports={REPORTS} pending={[{ category: "question", pending: 6 }, { category: "explanation", pending: 4 }, { category: "site", pending: 3 }, { category: "suggestion", pending: 1 }]} capacity={capacity} reportsHref="/admin/reports" />}
    </AdminAnalyticsShell>
  );
}
