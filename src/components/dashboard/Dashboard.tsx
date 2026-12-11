import Link from "next/link";
import { ChevronRight, Flame, Tag } from "lucide-react";
import { Button, Card, Chip, FOCUS, ProgressBar, SectionTitle, TextField } from "@/components/ui/primitives";
import { CUSTOM_MAX_DAYS, WEAK_SPOT_MIN, dayInputValue, streakTone, type DashboardData, type DashboardRange } from "@/lib/dashboard";
import { formatSeconds } from "@/lib/stats-marks";
import { cn } from "@/lib/utils";
import { DailyChart } from "./DailyChart";
import { taipeiDay } from "@/lib/spaced-review";

const RANGE_LABELS: Record<DashboardRange, string> = { "7": "近 7 天", "14": "近 14 天", "30": "近 30 天", all: "全部", custom: "自訂" };

/** 各張卡的錨點（頁首小目錄跳轉用，批次 C 41-7） */
export const STATS_SECTION_IDS = {
  seconds: "stats-seconds",
  daily: "stats-daily",
  weakChapters: "stats-weak-chapters",
  weakTags: "stats-weak-tags",
  subjectMistakes: "stats-subject-mistakes",
  reasons: "stats-reasons",
  chapters: "stats-chapters",
} as const;

/** 錨點跳轉要讓開手機頂欄／電腦頂端（scroll-margin-top） */
export const STATS_ANCHOR_CLASS = "scroll-mt-[calc(3.5rem+var(--chrome-top))] md:scroll-mt-[calc(var(--desk-bar)+1rem)]";

const STREAK_TEXT = { normal: "", warm: "text-warning-ink", hot: "text-incorrect-ink" } as const;

/**
 * 數字卡：標題在左上（粗體）、右上可放動作，下面是大數字與補充（批次 C 41-1、41-2）。
 */
function Tile({
  label,
  value,
  sub,
  action,
  valueClassName,
  className,
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
  action?: React.ReactNode;
  valueClassName?: string;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 rounded-card bg-inset p-3", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-0.5">
        <p className="min-w-0 text-ui font-semibold text-ink-strong">{label}</p>
        {action}
      </div>
      <p className={cn("mt-1 text-display font-semibold whitespace-nowrap text-ink-strong tabular-nums", valueClassName)}>{value}</p>
      {sub && <div className="mt-0.5 text-meta text-ink-muted">{sub}</div>}
    </div>
  );
}

/** 獨立一張卡：標題＋內容（弱點章節、弱點標籤、作答秒數等，批次 C 41-10） */
function StatsCard({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Card id={id} className={STATS_ANCHOR_CLASS}>
      <SectionTitle className="mb-3">{title}</SectionTitle>
      {children}
    </Card>
  );
}

/** 跟前一段比：▲ 變好（綠）、▼ 變差（紅）、持平灰；有符號，色盲也看得出（批次 C 41-6） */
function DeltaText({ delta }: { delta: number }) {
  if (delta === 0) {
    return <span className="text-ink-muted">－ 持平</span>;
  }
  const up = delta > 0;
  const sign = up ? "+" : "-";
  return (
    <span className={cn("flex items-center gap-1 font-medium", up ? "text-correct-ink" : "text-incorrect-ink")}>
      <span aria-hidden>{up ? "▲" : "▼"}</span>
      <span className="sm:hidden">
        比上期 {sign}
        {Math.abs(delta)}
      </span>
      <span className="hidden sm:inline">
        比前一段 {sign}
        {Math.abs(delta)} 個百分點
      </span>
    </span>
  );
}

const NO_SECONDS_TEXT = "從 12/9 開始記錄作答秒數";

/**
 * 統計頁的儀表板：回傳多張獨立的卡片（呼叫端放在 flex／gap 的外層）。
 * 第一張：頁首（header 插槽）、期間切換、四張數字卡；其後作答秒數、每日作答、弱點章節、弱點標籤、各科目前錯題各一張（批次 C 41-10）。
 */
export function Dashboard({
  data,
  rangeHref,
  subjectId,
  header,
}: {
  data: DashboardData;
  rangeHref: (r: DashboardRange) => string;
  subjectId?: string | null;
  /** 第一張卡最上面（頁標題與小目錄） */
  header?: React.ReactNode;
}) {
  const { kpi } = data;
  const delta = kpi.accuracyDelta;
  const maxSubject = Math.max(1, ...data.mistakesBySubject.map((s) => s.count));
  // 自訂期間是日期（11/20–12/5），後面接中文時空一格
  const rangeLabel = data.range === "custom" ? `${data.periodLabel} ` : data.periodLabel;
  const periodText = data.periodLabel;
  const today = taipeiDay(new Date());
  const { seconds } = data;
  const hasSeconds = seconds.avgSeconds != null;
  const streakTone_ = streakTone(kpi.streakDays);

  return (
    <>
      <Card>
        {header}
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(RANGE_LABELS) as DashboardRange[]).map((r) => (
              <Chip key={r} href={rangeHref(r)} selected={data.range === r}>
                {RANGE_LABELS[r]}
              </Chip>
            ))}
          </div>

          {/* 自訂期間：一般的 GET 表單，不用 JS；超出範圍的日期由 parsePeriod 收回 */}
          {data.range === "custom" && (
            <form action="/stats" method="get" className="flex flex-wrap items-end gap-3 rounded-card bg-inset p-3">
              <input type="hidden" name="range" value="custom" />
              {subjectId && <input type="hidden" name="subject" value={subjectId} />}
              <TextField
                type="date"
                name="from"
                label="從"
                defaultValue={dayInputValue(data.period.from ?? today)}
                min={dayInputValue(today - CUSTOM_MAX_DAYS + 1)}
                max={dayInputValue(today)}
                className="w-44"
              />
              <TextField
                type="date"
                name="to"
                label="到"
                defaultValue={dayInputValue(data.period.to)}
                min={dayInputValue(today - CUSTOM_MAX_DAYS + 1)}
                max={dayInputValue(today)}
                className="w-44"
              />
              <Button type="submit" variant="primary">
                套用
              </Button>
              <p className="w-full text-meta text-ink-muted">
                最早可選到 {CUSTOM_MAX_DAYS} 天前。弱點章節與標籤算的是「最後一次作答落在這段期間」的題
              </p>
            </form>
          )}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label={`題次（${periodText}）`} value={`${kpi.answered}`} />
            <Tile
              label={`正確率（${periodText}）`}
              value={kpi.accuracy == null ? "—" : `${kpi.accuracy}%`}
              sub={
                // 「全部」沒有前期可比，整行不顯示（批次 C 41-3）
                delta == null ? (
                  data.range === "all" ? undefined : "沒有可比較的前期資料"
                ) : (
                  <DeltaText delta={delta} />
                )
              }
            />
            <Tile
              label="目前錯題"
              value={`${kpi.currentMistakes}`}
              action={
                <Link
                  href="/mistakes"
                  aria-label="去錯題管理"
                  className={cn("shrink-0 whitespace-nowrap rounded-chip text-meta text-blue-deep hover:underline", FOCUS)}
                >
                  <span className="sm:hidden">管理 →</span>
                  <span className="max-sm:hidden">去錯題管理 →</span>
                </Link>
              }
            />
            <Tile
              label="連續學習"
              value={`${kpi.streakDays} 天`}
              valueClassName={STREAK_TEXT[streakTone_]}
              sub={
                kpi.streakDays > 0 ? (
                  <span className={cn("flex items-center gap-0.5", STREAK_TEXT[streakTone_])}>
                    <Flame size={12} aria-hidden />
                    保持下去
                  </span>
                ) : (
                  "今天做一題開始"
                )
              }
            />
          </div>
        </div>
      </Card>

      {/* 作答秒數：平均、答對、答錯各一格（批次 C 41-4） */}
      <StatsCard id={STATS_SECTION_IDS.seconds} title={`${rangeLabel}作答秒數`}>
        {hasSeconds ? (
          <>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <Tile
                label="平均每題"
                valueClassName="max-sm:text-title"
                value={formatSeconds(seconds.avgSeconds ?? 0)}
                sub={`有記秒數 ${seconds.timedCount} 題`}
              />
              <Tile
                label="答對題"
                valueClassName="max-sm:text-title"
                value={seconds.correct.avg != null ? formatSeconds(seconds.correct.avg) : "—"}
                sub={`有記秒數 ${seconds.correct.count} 題`}
              />
              <Tile
                label="答錯題"
                valueClassName="max-sm:text-title"
                value={seconds.wrong.avg != null ? formatSeconds(seconds.wrong.avg) : "—"}
                sub={`有記秒數 ${seconds.wrong.count} 題`}
              />
            </div>
            <p className="mt-2 text-meta text-ink-muted">答對、答錯的秒數是每題最後一次作答的秒數（單題最多記 5 分鐘）</p>
          </>
        ) : (
          <p className="text-ui text-ink">{NO_SECONDS_TEXT}</p>
        )}
      </StatsCard>

      <StatsCard
        id={STATS_SECTION_IDS.daily}
        title={
          data.range === "all"
            ? `${data.dailyUnit === "week" ? "每週" : "每日"}作答（全部）`
            : `${rangeLabel}每日作答`
        }
      >
        <DailyChart days={data.daily} unit={data.dailyUnit} />
      </StatsCard>

      <StatsCard id={STATS_SECTION_IDS.weakChapters} title={`弱點章節（${rangeLabel}答錯 ≥ ${WEAK_SPOT_MIN} 題）`}>
        {data.weakChapters.length === 0 ? (
          <p className="text-ui text-ink-muted">目前沒有明顯集中的弱點章節。</p>
        ) : (
          <ul className="space-y-1">
            {data.weakChapters.map((c) => (
              <li key={c.chapterId}>
                <Link
                  href={`/chapters/${c.chapterId}`}
                  className={cn(
                    "flex min-h-(--tap) items-center gap-2 rounded-btn px-2 py-1.5 text-ui no-underline transition-colors duration-(--dur-fast) hover:bg-hover",
                    FOCUS,
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">
                    <span className="text-meta text-ink-muted">{c.subjectName} </span>
                    <span className="text-ink-strong">{c.label}</span>
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-meta text-incorrect-ink tabular-nums">錯 {c.wrongQuestions} 題</span>
                  <span className="w-10 shrink-0 text-right text-meta text-ink-muted tabular-nums">{c.accuracy}%</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </StatsCard>

      <StatsCard id={STATS_SECTION_IDS.weakTags} title={`弱點標籤（${rangeLabel}答錯 ≥ ${WEAK_SPOT_MIN} 題）`}>
        {data.weakTags.length === 0 ? (
          <p className="text-ui text-ink-muted">目前沒有明顯集中的弱點標籤。</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {data.weakTags.map((t) => {
              const chip = (
                <>
                  <Tag size={14} aria-hidden className="text-incorrect" />
                  {t.value}
                  <span className="text-ink-muted tabular-nums">{t.wrongQuestions}</span>
                </>
              );
              // 膠囊稍微放大（批次 C 41-9）：字 text-ui、高 36px
              const cls = "inline-flex min-h-9 items-center gap-1.5 rounded-full bg-fill px-3.5 py-1.5 text-ui text-ink";
              // 只有疾病標籤有對應頁面
              return t.type === "dz" ? (
                <Link
                  key={`${t.type}:${t.value}`}
                  href={`/diseases/${encodeURIComponent(t.value)}`}
                  className={cn(cls, "no-underline transition-colors duration-(--dur-fast) hover:bg-hover", FOCUS)}
                >
                  {chip}
                </Link>
              ) : (
                <span key={`${t.type}:${t.value}`} className={cls}>
                  {chip}
                </span>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-meta text-ink-muted">
          弱點章節與標籤以每題最近一次作答為準，同一題期間內做很多次只算一次
        </p>
      </StatsCard>

      <StatsCard id={STATS_SECTION_IDS.subjectMistakes} title="各科目前錯題">
        {data.mistakesBySubject.length === 0 ? (
          <p className="text-ui text-ink-muted">目前沒有錯題。</p>
        ) : (
          <ul className="space-y-1.5">
            {data.mistakesBySubject.map((s) => (
              <li key={s.subjectId}>
                <Link
                  href={`/mistakes?subject=${encodeURIComponent(s.subjectId)}`}
                  className={cn("flex min-h-8 items-center gap-2 rounded-btn px-1 text-ui no-underline hover:underline", FOCUS)}
                >
                  <span className="w-12 shrink-0 text-ink">{s.name}</span>
                  <ProgressBar
                    value={s.count}
                    max={maxSubject}
                    label={`${s.name} 目前錯題 ${s.count} 題`}
                    tone="blue"
                    className="flex-1"
                  />
                  <span className="w-10 shrink-0 text-right text-meta text-ink-muted tabular-nums">{s.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {(data.mistakesBySubject.length > 0 || data.stubbornCount > 0) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
            {data.mistakesBySubject.length > 0 && (
              <Link href="/mistakes" className={cn("inline-flex min-h-8 items-center gap-0.5 rounded-chip text-ui text-blue-deep hover:underline", FOCUS)}>
                看錯題本
                <ChevronRight size={14} aria-hidden />
              </Link>
            )}
            {/* 頑固題：不再獨立成一個區塊（批次 31），一行放在錯題區底部 */}
            {data.stubbornCount > 0 && (
              <Link
                href={data.stubbornTop ? `/mistakes?min=2&subject=${encodeURIComponent(data.stubbornTop.subjectId)}` : "/mistakes?min=2"}
                className={cn("inline-flex min-h-8 items-center gap-1 rounded-chip text-ui text-ink no-underline hover:text-blue-deep", FOCUS)}
              >
                <span>
                  錯 2 次以上、還沒訂正：
                  <span className="font-semibold text-ink-strong tabular-nums">{data.stubbornCount} 題</span>
                  {data.stubbornTop && (
                    <span className="ml-2 whitespace-nowrap text-meta text-ink-muted">
                      最多：{data.stubbornTop.name} {data.stubbornTop.count}
                    </span>
                  )}
                </span>
                <ChevronRight size={14} aria-hidden className="shrink-0 text-ink-muted" />
              </Link>
            )}
          </div>
        )}
      </StatsCard>
    </>
  );
}
