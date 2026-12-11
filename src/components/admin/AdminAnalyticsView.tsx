import Link from "next/link";
import { CustomPeriodForm } from "@/components/dashboard/CustomPeriodForm";
import { UsageChart } from "@/components/dashboard/UsageChart";
import { Segmented, Tabs } from "@/components/ui/controls";
import { Badge, Card, Chip, LinkButton, Notice, SectionTitle } from "@/components/ui/primitives";
import {
  ADMIN_TABS,
  ADMIN_TAB_LABELS,
  CLEANUP_BUCKET,
  DB_LIMIT_BYTES,
  DB_WARN_BYTES,
  NEVER_USED_BUCKET,
  answeredRatio,
  countdownBars,
  dailySignupPoints,
  estimateCapacity,
  formatBytes,
  pct,
  shortDate,
  weeklySignupPoints,
  type AdminTab,
  type CapacityRow,
  type InactivityBucket,
  type PendingCategory,
  type PlanExamDate,
  type PlanStats,
  type ReportStats,
  type RetentionMonth,
  type SignupDay,
} from "@/lib/admin-stats";
import type { AnonUserSummary, SiteTotals, UsageDay } from "@/lib/data";
import { REPORT_CATEGORIES } from "@/lib/report-fields";
import { cn } from "@/lib/utils";

// 站長統計的畫面。純顯示：資料由 /admin/analytics（真資料）或 /dev/admin-analytics（假資料）傳進來。
// 全部是彙總數字，沒有任何使用者的帳號、email、目標標題或回報內文。

const TH = "border-b border-line px-2 py-1.5 text-left text-meta font-medium text-ink-muted";
const TD = "border-b border-line px-2 py-1.5 text-ui";
const NUM = "tabular-nums whitespace-nowrap";

export const ANALYTICS_RANGES = [30, 90, 365] as const;

/** 自訂期間：YYYY-MM-DD 起訖。選了就以日期為準，不帶 days（批次 D 42-8） */
export interface AnalyticsCustomRange {
  from: string;
  to: string;
  /** 最早／最晚可選的日期（表單的 min、max） */
  min: string;
  max: string;
}

const customQuery = (c?: AnalyticsCustomRange | null): Record<string, string> =>
  c ? { custom: "1", from: c.from, to: c.to } : {};

export function analyticsHref(base: string, tab: AdminTab, days: number, extra?: Record<string, string>) {
  const q = new URLSearchParams();
  if (tab !== "overview") q.set("tab", tab);
  if (days !== 30 && !extra?.custom) q.set("days", String(days));
  for (const [k, v] of Object.entries(extra ?? {})) q.set(k, v);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

// ===== 外框：標題、分頁籤、期間 =====

export function AdminAnalyticsShell({
  base,
  tab,
  days,
  custom = null,
  error,
  children,
}: {
  base: string;
  tab: AdminTab;
  days: number;
  /** 目前是自訂期間時帶入；總覽與使用分頁才有「自訂」（內容分頁的資料庫函式只收天數） */
  custom?: AnalyticsCustomRange | null;
  error: string | null;
  children: React.ReactNode;
}) {
  const hasRange = tab === "overview" || tab === "usage" || tab === "content";
  const canCustom = tab === "overview" || tab === "usage";
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-8">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-display font-bold text-ink-strong">使用統計</h1>
          {hasRange && (
            <div className="flex flex-wrap gap-1.5" aria-label="統計期間">
              {ANALYTICS_RANGES.map((r) => (
                <Chip key={r} selected={!custom && days === r} href={analyticsHref(base, tab, r)}>
                  近 {r} 天
                </Chip>
              ))}
              {canCustom && (
                <Chip
                  selected={!!custom}
                  href={custom ? analyticsHref(base, tab, days, customQuery(custom)) : analyticsHref(base, tab, days, { custom: "1" })}
                >
                  自訂
                </Chip>
              )}
            </div>
          )}
        </div>
        {/* 自訂期間：和做題統計同一個日期表單元件 */}
        {canCustom && custom && (
          <div className="mt-3">
            <CustomPeriodForm
              action={base}
              hidden={{ custom: "1", ...(tab !== "overview" ? { tab } : {}) }}
              from={custom.from}
              to={custom.to}
              min={custom.min}
              max={custom.max}
              note="結束日不晚於今天，最長可看 365 天；圖表依選的日期範圍截取"
            />
          </div>
        )}
        <p className="mt-1 text-meta text-ink-muted">
          只顯示彙總數字，看不到任何使用者的帳號或 email。頁面瀏覽量請看 Cloudflare Web Analytics。
        </p>
        <Tabs<AdminTab>
          label="統計分頁"
          idPrefix="admin-tab"
          value={tab}
          className="mt-3"
          tabs={ADMIN_TABS.map((t) => ({ value: t, label: ADMIN_TAB_LABELS[t], href: analyticsHref(base, t, days, customQuery(custom)) }))}
        />
      </Card>
      {error && (
        <Notice tone="incorrect">
          讀取失敗：{error}（migration 0012、0016、0025 套用了嗎？）
        </Notice>
      )}
      <div role="tabpanel" aria-labelledby={`admin-tab-${tab}`} className="flex flex-col gap-4">
        {children}
      </div>
    </main>
  );
}

// ===== 小元件 =====

function StatTile({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="rounded-card bg-inset p-3">
      <p className="text-meta text-ink-muted">{label}</p>
      <p className={cn("mt-1 text-title font-bold text-ink-strong", NUM)}>{value}</p>
      {hint && <p className="mt-0.5 text-meta text-ink-muted">{hint}</p>}
    </div>
  );
}

function BarList({
  rows,
  max,
  unit = "人",
}: {
  rows: { label: string; value: number; tone?: "normal" | "warn"; note?: React.ReactNode }[];
  max?: number;
  unit?: string;
}) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-2 text-ui">
          <span className="w-28 shrink-0 text-ink">{r.label}</span>
          <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-fill">
            <span
              className={cn("block h-full rounded-full", r.tone === "warn" ? "bg-warning" : "bg-blue-accent")}
              style={{ width: `${(r.value / top) * 100}%` }}
            />
          </span>
          <span className={cn("w-14 shrink-0 text-right text-meta text-ink-muted", NUM)}>
            {r.value.toLocaleString()} {unit}
          </span>
          {r.note}
        </li>
      ))}
    </ul>
  );
}

function fmt(n: number | null | undefined, suffix = "") {
  return n == null ? "—" : `${Number(n).toLocaleString()}${suffix}`;
}

// ===== 總覽 =====

export function OverviewTab({
  days,
  rangeText = `近 ${days} 天`,
  totals,
  usage,
  signups30,
}: {
  days: number;
  /** 圖表標題的期間文字；自訂期間時是「11/20–12/5」 */
  rangeText?: string;
  totals: SiteTotals | null;
  usage: UsageDay[];
  signups30: SignupDay[];
}) {
  const ratio = answeredRatio(signups30);
  return (
    <>
      {totals && (
        <Card padding="sm">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label="註冊人數" value={fmt(totals.registered_users)} />
            <StatTile label="有作答過" value={fmt(totals.users_with_answers)} />
            <StatTile label="近 7 天活躍" value={fmt(totals.active_users_7d)} />
            <StatTile label="近 30 天活躍" value={fmt(totals.active_users_30d)} />
            <StatTile label="近 7 天作答" value={fmt(totals.answers_7d)} />
            <StatTile label="累計作答" value={fmt(totals.total_answers)} />
            <StatTile label="近 30 天新註冊" value={fmt(ratio.signups)} />
            <StatTile
              label="註冊後有作答的比例"
              value={ratio.pct == null ? "—" : `${ratio.pct}%`}
              hint={ratio.signups > 0 ? `近 30 天註冊的 ${ratio.signups} 人中 ${ratio.answered} 人` : undefined}
            />
          </div>
        </Card>
      )}
      <Card>
        <UsageChart
          title={`每日活躍人數（${rangeText}）`}
          points={usage.map((u) => ({
            label: shortDate(u.day),
            value: u.active_users,
            detail: `${u.active_users} 人・作答 ${u.answers} 題・新使用者 ${u.new_users}`,
          }))}
        />
      </Card>
    </>
  );
}

// ===== 使用 =====

export function UsageTab({
  base,
  days,
  custom = null,
  rangeText = `近 ${days} 天`,
  view,
  signups,
  retention,
  inactivity,
  loginOnly,
  users,
}: {
  base: string;
  days: number;
  custom?: AnalyticsCustomRange | null;
  rangeText?: string;
  view: "day" | "week";
  signups: SignupDay[];
  retention: RetentionMonth[];
  inactivity: InactivityBucket[];
  /** 0026 還沒套用時為 null（隱藏卡片） */
  loginOnly: number | null;
  users: AnonUserSummary[];
}) {
  const points = view === "week" ? weeklySignupPoints(signups) : dailySignupPoints(signups);
  const months = [...retention].reverse().slice(0, 18);
  const cleanup = inactivity.find((b) => b.bucket === CLEANUP_BUCKET)?.users ?? 0;
  return (
    <>
      <Card>
        <SectionTitle
          action={
            <Segmented<"day" | "week">
              label="註冊圖單位"
              value={view}
              options={[
                { value: "day", label: "每日", href: analyticsHref(base, "usage", days, customQuery(custom)) },
                { value: "week", label: "每週", href: analyticsHref(base, "usage", days, { ...customQuery(custom), view: "week" }) },
              ]}
            />
          }
        >
          新註冊（{rangeText}）
        </SectionTitle>
        <UsageChart
          title={view === "week" ? "每週新註冊人數（標籤為該週週一）" : "每日新註冊人數"}
          points={points.map((p) => ({
            label: p.label,
            value: p.signups,
            detail: `${p.signups} 人註冊・其中 ${p.answered} 人有作答過`,
          }))}
        />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <SectionTitle>註冊月份的留存</SectionTitle>
          <p className="mb-2 text-meta text-ink-muted">
            百分比的分母是「有作答過」的人。「7 天後還在」＝第一次作答後 7 天以上又作答；近期註冊的月份還沒有足夠時間，數字偏低。
          </p>
          <div className="max-h-72 overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-card">
                <tr>
                  <th className={TH}>註冊月份</th>
                  <th className={cn(TH, "text-right")}>註冊</th>
                  <th className={cn(TH, "text-right")}>有作答</th>
                  <th className={cn(TH, "text-right")}>7 天後還在</th>
                  <th className={cn(TH, "text-right")}>28 天後還在</th>
                </tr>
              </thead>
              <tbody>
                {months.map((m) => (
                  <tr key={m.month}>
                    <td className={TD}>{m.month.slice(0, 7)}</td>
                    <td className={cn(TD, "text-right", NUM)}>{m.registered}</td>
                    <td className={cn(TD, "text-right", NUM)}>
                      {m.answered}
                      <span className="ml-1 text-meta text-ink-muted">({fmt(pct(m.answered, m.registered), "%")})</span>
                    </td>
                    <td className={cn(TD, "text-right", NUM)}>
                      {m.returned_7d}
                      <span className="ml-1 text-meta text-ink-muted">({fmt(pct(m.returned_7d, m.answered), "%")})</span>
                    </td>
                    <td className={cn(TD, "text-right", NUM)}>
                      {m.returned_28d}
                      <span className="ml-1 text-meta text-ink-muted">({fmt(pct(m.returned_28d, m.answered), "%")})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <SectionTitle>最後活躍距今</SectionTitle>
          <p className="mb-3 text-meta text-ink-muted">
            取作答、開知識頁、登入三者中最近的一次。每個帳號只算一次。
          </p>
          <BarList
            rows={inactivity
              .filter((b) => b.bucket !== NEVER_USED_BUCKET)
              .map((b) => ({
                label: b.bucket,
                value: b.users,
                tone: b.bucket === CLEANUP_BUCKET ? "warn" : "normal",
              }))}
          />
          {loginOnly !== null && (
            <div className="mt-3">
              <StatTile
                label="只登入、沒用過"
                value={`${loginOnly} 人`}
                hint="沒作答、也沒開過知識頁（登入本身不算使用）"
              />
            </div>
          )}
          <div className="mt-3">
            <Notice tone="warning">
              「{CLEANUP_BUCKET}」目前 {cleanup} 人，是日後清理的對象（這批只看人數，不做刪除）。
            </Notice>
          </div>
        </Card>
      </div>

      <Card>
        <SectionTitle>使用者分佈（匿名）</SectionTitle>
        <p className="mb-2 text-meta text-ink-muted">編號依第一次作答時間排序，每次查詢重新計算，無法對應到真實帳號。</p>
        <div className="max-h-80 overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-card">
              <tr>
                <th className={TH}>使用者</th>
                <th className={cn(TH, "text-right")}>作答</th>
                <th className={cn(TH, "text-right")}>正確率</th>
                <th className={cn(TH, "text-right")}>活躍天數</th>
                <th className={TH}>最常做</th>
                <th className={TH}>第一次</th>
                <th className={TH}>最後活躍</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_no}>
                  <td className={TD}>#{u.user_no}</td>
                  <td className={cn(TD, "text-right", NUM)}>{u.answers}</td>
                  <td className={cn(TD, "text-right", NUM)}>{u.accuracy}%</td>
                  <td className={cn(TD, "text-right", NUM)}>{u.active_days}</td>
                  <td className={TD}>{u.top_subject ?? "—"}</td>
                  <td className={TD}>{u.first_active}</td>
                  <td className={TD}>{u.last_active}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

// ===== 目標 =====

export function PlansTab({ stats, dates }: { stats: PlanStats | null; dates: PlanExamDate[] }) {
  if (!stats) return <Card><p className="text-ui text-ink-muted">沒有資料。</p></Card>;
  const bars = countdownBars(stats);
  return (
    <>
      <Card padding="sm">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <StatTile label="設了國考目標" value={fmt(stats.national_users)} hint="進行中，單位：人" />
          <StatTile label="設了學校考試目標" value={fmt(stats.school_users)} hint={`共 ${stats.school_plans} 筆進行中`} />
          <StatTile label="兩種都有" value={fmt(stats.both_users)} hint="單位：人" />
          <StatTile label="學校考試目標筆數" value={fmt(stats.school_plans)} hint="進行中" />
          <StatTile label="已封存目標" value={fmt(stats.archived_plans)} hint="兩種合計，單位：筆" />
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <SectionTitle>國考目標倒數分布</SectionTitle>
          <p className="mb-3 text-meta text-ink-muted">以進行中的國考目標計算，距離考試日期還有幾天。</p>
          <BarList rows={bars} />
        </Card>
        <Card>
          <SectionTitle>國考目標的考試日期</SectionTitle>
          <p className="mb-2 text-meta text-ink-muted">看大家設的是哪一個梯次，只列日期與人數。</p>
          {dates.length === 0 ? (
            <p className="text-ui text-ink-muted">還沒有人設日期。</p>
          ) : (
            <div className="max-h-72 overflow-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-card">
                  <tr>
                    <th className={TH}>考試日期</th>
                    <th className={cn(TH, "text-right")}>人數</th>
                  </tr>
                </thead>
                <tbody>
                  {dates.map((d) => (
                    <tr key={d.exam_date}>
                      <td className={TD}>{d.exam_date}</td>
                      <td className={cn(TD, "text-right", NUM)}>{d.users}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

// ===== 內容 =====

export interface HeatRow {
  chapterId: number;
  label: string;
  answers: number;
  users: number;
  accuracy: number;
}
export interface HardRow {
  questionId: string;
  source: string;
  stem: string;
  chapterId: number | null;
  users: number;
  wrongRate: number;
}

export function ContentTab({
  days,
  subjectRows,
  heat,
  hardest,
}: {
  days: number;
  subjectRows: { name: string; answers: number }[];
  heat: HeatRow[];
  hardest: HardRow[];
}) {
  const maxSubject = Math.max(1, ...subjectRows.map((r) => r.answers));
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <SectionTitle>各科作答量（近 {days} 天）</SectionTitle>
          <ul className="space-y-1.5">
            {subjectRows.map((r) => (
              <li key={r.name} className="flex items-center gap-2 text-ui">
                <span className="w-32 shrink-0 text-ink">{r.name}</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-fill">
                  <span className="block h-full rounded-full bg-blue-accent" style={{ width: `${(r.answers / maxSubject) * 100}%` }} />
                </span>
                <span className={cn("w-14 shrink-0 text-right text-meta text-ink-muted", NUM)}>{r.answers.toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle>熱門章節（近 {days} 天，前 20）</SectionTitle>
          <div className="max-h-96 overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-card">
                <tr>
                  <th className={TH}>章節</th>
                  <th className={cn(TH, "text-right")}>作答</th>
                  <th className={cn(TH, "text-right")}>人數</th>
                  <th className={cn(TH, "text-right")}>正確率</th>
                </tr>
              </thead>
              <tbody>
                {heat.slice(0, 20).map((h) => (
                  <tr key={h.chapterId}>
                    <td className={TD}>
                      <Link href={`/chapters/${h.chapterId}`} className="hover:underline">
                        {h.label}
                      </Link>
                    </td>
                    <td className={cn(TD, "text-right", NUM)}>{h.answers}</td>
                    <td className={cn(TD, "text-right", NUM)}>{h.users}</td>
                    <td className={cn(TD, "text-right", NUM)}>{h.accuracy}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card>
        <SectionTitle>全站錯最多的題目</SectionTitle>
        <p className="mb-2 text-meta text-ink-muted">以每人最近一次作答計算，至少 5 人作答才列入。只有站長看得到。</p>
        {hardest.length === 0 ? (
          <p className="text-ui text-ink-muted">作答人數還不夠。</p>
        ) : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-card">
                <tr>
                  <th className={TH}>題目</th>
                  <th className={cn(TH, "text-right")}>作答人數</th>
                  <th className={cn(TH, "text-right")}>答錯率</th>
                </tr>
              </thead>
              <tbody>
                {hardest.map((h) => (
                  <tr key={h.questionId}>
                    <td className={cn(TD, "max-w-xl")}>
                      <span className="mr-2 font-mono text-meta text-ink-muted">{h.source}</span>
                      {h.chapterId ? (
                        <Link href={`/chapters/${h.chapterId}`} className="hover:underline">
                          {h.stem}
                        </Link>
                      ) : (
                        h.stem
                      )}
                    </td>
                    <td className={cn(TD, "text-right", NUM)}>{h.users}</td>
                    <td className={cn(TD, "text-right font-bold text-incorrect-ink", NUM)}>{h.wrongRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

// ===== 系統：回報、容量 =====

function CapacityBar({ label, bytes }: { label: string; bytes: number }) {
  const w = Math.min(100, (bytes / DB_LIMIT_BYTES) * 100);
  const tone = bytes >= DB_LIMIT_BYTES ? "bg-incorrect" : bytes >= DB_WARN_BYTES ? "bg-warning" : "bg-blue-accent";
  const warnAt = (DB_WARN_BYTES / DB_LIMIT_BYTES) * 100;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-ui">
        <span className="text-ink">{label}</span>
        <span className={cn("font-semibold text-ink-strong", NUM)}>{formatBytes(bytes)}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(bytes / (1024 * 1024))}
        aria-valuemin={0}
        aria-valuemax={500}
        className="relative h-3 overflow-hidden rounded-full bg-fill"
      >
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${w}%` }} />
        <span aria-hidden className="absolute inset-y-0 w-0.5 bg-ink-muted" style={{ left: `${warnAt}%` }} />
      </div>
      <div className="relative mt-1 h-4 text-meta text-ink-muted">
        <span className="absolute -translate-x-1/2" style={{ left: `${warnAt}%` }}>
          350
        </span>
        <span className="absolute right-0">500 MB</span>
      </div>
    </div>
  );
}

export function SystemTab({
  reports,
  pending,
  capacity,
  reportsHref,
}: {
  reports: ReportStats | null;
  pending: PendingCategory[];
  capacity: CapacityRow[];
  reportsHref: string;
}) {
  const est = estimateCapacity(capacity);
  const tables = capacity.filter((c) => c.kind === "table");
  const maxPending = Math.max(1, ...pending.map((p) => p.pending));
  return (
    <>
      <Card>
        <SectionTitle
          action={
            <LinkButton href={reportsHref} variant="soft">
              前往回報管理
            </LinkButton>
          }
        >
          回報處理狀況
        </SectionTitle>
        {reports ? (
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr] [&>*]:min-w-0">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatTile label="待處理" value={fmt(reports.new_count)} />
              <StatTile label="已處理" value={fmt(reports.resolved_count)} />
              <StatTile label="不處理" value={fmt(reports.wontfix_count)} />
              <StatTile label="已撤回" value={fmt(reports.withdrawn_count)} />
              <StatTile
                label="最舊待處理"
                value={reports.oldest_pending_days == null ? "—" : `${reports.oldest_pending_days} 天`}
                hint={reports.oldest_pending_days == null ? "目前沒有待處理" : "距今"}
              />
              <StatTile
                label="平均處理天數"
                value={reports.avg_handle_days == null ? "—" : `${reports.avg_handle_days} 天`}
                hint="近 90 天處理完的"
              />
              <StatTile
                label="中位處理天數"
                value={reports.median_handle_days == null ? "—" : `${reports.median_handle_days} 天`}
                hint="近 90 天處理完的"
              />
            </div>
            <div>
              <p className="mb-2 text-meta font-medium text-ink-muted">待處理的分類</p>
              {pending.length === 0 ? (
                <p className="text-ui text-ink-muted">沒有待處理的回報。</p>
              ) : (
                <BarList
                  max={maxPending}
                  unit="筆"
                  rows={pending.map((p) => ({
                    label: REPORT_CATEGORIES[p.category as keyof typeof REPORT_CATEGORIES] ?? p.category,
                    value: p.pending,
                  }))}
                />
              )}
            </div>
          </div>
        ) : (
          <p className="text-ui text-ink-muted">沒有資料。</p>
        )}
      </Card>

      <Card>
        <SectionTitle>資料庫容量</SectionTitle>
        <p className="mb-3 text-meta text-ink-muted">
          刻度 350 MB 是警示線，500 MB 是免費方案上限（超過會變唯讀）；免費額度以整個計費週期的日平均計算。
        </p>
        {!est ? (
          <p className="text-ui text-ink-muted">沒有資料。</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
            <div className="space-y-5">
              <CapacityBar label="目前大小" bytes={est.databaseBytes} />
              {est.projectedBytes != null && (
                <CapacityBar label={`換算 ${est.targetUsers.toLocaleString()} 人的預估`} bytes={est.projectedBytes} />
              )}
              {est.level !== "ok" && (
                <Notice tone={est.level === "over" ? "incorrect" : "warning"}>
                  考慮升級 Pro：預估 {est.targetUsers.toLocaleString()} 人時{est.level === "over" ? "已超過 500 MB 免費上限" : "會超過 350 MB 警示線"}
                </Notice>
              )}
              <div className="rounded-card bg-inset p-3 text-meta text-ink">
                <p className="mb-1 font-medium text-ink-strong">預估怎麼算</p>
                <p>
                  使用者相關 {formatBytes(est.userBytes)}
                  {est.perUserBytes != null && `（每位註冊者約 ${formatBytes(est.perUserBytes)}，現有 ${est.registeredUsers.toLocaleString()} 人）`}
                  ，乘上 {est.targetUsers.toLocaleString()} 人，再加內容表 {formatBytes(est.contentBytes)}、系統其他{" "}
                  {formatBytes(est.systemBytes)}。
                </p>
                {est.registeredUsers < 100 && <p className="mt-1">註冊人數還少，預估誤差大，只能當參考。</p>}
              </div>
            </div>
            <div>
              <p className="mb-2 text-meta font-medium text-ink-muted">最大的 15 張表</p>
              <div className="max-h-96 overflow-auto">
                <table className="w-full">
                  <thead className="sticky top-0 bg-card">
                    <tr>
                      <th className={TH}>表</th>
                      <th className={cn(TH, "text-right")}>大小</th>
                      <th className={cn(TH, "text-right")}>估計列數</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tables.map((t) => (
                      <tr key={t.name}>
                        <td className={TD}>
                          <span className="font-mono text-meta">{t.name}</span>
                          {t.user_data && (
                            <Badge tone="blue" className="ml-2">
                              使用者資料
                            </Badge>
                          )}
                        </td>
                        <td className={cn(TD, "text-right", NUM)}>{formatBytes(t.bytes)}</td>
                        <td className={cn(TD, "text-right", NUM)}>{t.est_rows.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
