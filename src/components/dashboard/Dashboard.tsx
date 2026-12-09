import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Flame, RotateCcw, Tag } from "lucide-react";
import { Badge, Button, Chip, FOCUS, LinkButton, ProgressBar, SectionTitle, Stat, TextField } from "@/components/ui/primitives";
import { CUSTOM_MAX_DAYS, WEAK_SPOT_MIN, dayInputValue, type DashboardData, type DashboardRange } from "@/lib/dashboard";
import { formatSeconds, type AnswerSeconds } from "@/lib/stats-marks";
import { cn } from "@/lib/utils";
import { DailyChart } from "./DailyChart";
import { taipeiDay } from "@/lib/spaced-review";
import { stripQuestionLinks } from "@/components/mock-exam/RichText";

const RANGE_LABELS: Record<DashboardRange, string> = { "7": "近 7 天", "14": "近 14 天", "30": "近 30 天", all: "全部", custom: "自訂" };

function Tile({ label, value, sub, className }: { label: string; value: string; sub?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 rounded-card bg-inset p-3", className)}>
      <Stat value={value} label={label} hint={sub} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-card bg-inset p-4">
      <SectionTitle className="mb-3">{title}</SectionTitle>
      {children}
    </section>
  );
}

const NO_SECONDS_TEXT = "從 12/9 開始記錄作答秒數";

/** 答對／答錯最後一次作答的平均秒數對照（某一組沒有資料就不列） */
function secondsCompare(seconds: AnswerSeconds) {
  const parts: string[] = [];
  if (seconds.correct.avg != null) parts.push(`答對 ${formatSeconds(seconds.correct.avg)}`);
  if (seconds.wrong.avg != null) parts.push(`答錯 ${formatSeconds(seconds.wrong.avg)}`);
  return parts;
}

/** 統計頁頂端的錯題分析儀表板。secondsLayout：A「tile」第五格、B「section」獨立一張小卡（待使用者選定） */
export function Dashboard({
  data,
  rangeHref,
  subjectId,
  secondsLayout = "tile",
}: {
  data: DashboardData;
  rangeHref: (r: DashboardRange) => string;
  subjectId?: string | null;
  secondsLayout?: "tile" | "section";
}) {
  const { kpi } = data;
  const delta = kpi.accuracyDelta;
  const maxSubject = Math.max(1, ...data.mistakesBySubject.map((s) => s.count));
  // 自訂期間是日期（11/20–12/5），後面接中文時空一格
  const rangeLabel = data.range === "custom" ? `${data.periodLabel} ` : data.periodLabel;
  const today = taipeiDay(new Date());
  const { seconds } = data;
  const hasSeconds = seconds.avgSeconds != null;
  const compare = secondsCompare(seconds);

  return (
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

      <div className={cn("grid grid-cols-2 gap-3", secondsLayout === "tile" ? "md:grid-cols-5" : "md:grid-cols-4")}>
        <Tile label={`${rangeLabel}作答`} value={`${kpi.answered}`} sub="題次" />
        <Tile
          label={`${rangeLabel}正確率`}
          value={kpi.accuracy == null ? "—" : `${kpi.accuracy}%`}
          sub={
            delta == null ? (
              "沒有可比較的前期資料"
            ) : (
              <span className="flex items-center gap-0.5">
                {delta >= 0 ? <ArrowUpRight size={12} aria-hidden /> : <ArrowDownRight size={12} aria-hidden />}
                比前一段 {delta >= 0 ? "+" : ""}
                {delta} 個百分點
              </span>
            )
          }
        />
        <Tile
          label="目前錯題"
          value={`${kpi.currentMistakes}`}
          sub={
            <Link href="/mistakes" className={cn("rounded-chip text-blue-deep hover:underline", FOCUS)}>
              去錯題管理 →
            </Link>
          }
        />
        <Tile
          label="連續學習"
          value={`${kpi.streakDays} 天`}
          sub={
            kpi.streakDays > 0 ? (
              <span className="flex items-center gap-0.5">
                <Flame size={12} aria-hidden />
                保持下去
              </span>
            ) : (
              "今天做一題開始"
            )
          }
        />
        {secondsLayout === "tile" && (
          <Tile
            className="max-md:col-span-2"
            label={`${rangeLabel}平均每題`}
            value={hasSeconds ? formatSeconds(seconds.avgSeconds ?? 0) : "—"}
            sub={
              hasSeconds ? (
                compare.length > 0 ? (
                  <>
                    {compare.map((c) => (
                      <span key={c} className="block">
                        {c}
                      </span>
                    ))}
                  </>
                ) : (
                  `${seconds.timedCount} 題次有計時`
                )
              ) : (
                NO_SECONDS_TEXT
              )
            }
          />
        )}
      </div>

      {secondsLayout === "tile" && hasSeconds && compare.length > 0 && (
        <p className="-mt-2 text-meta text-ink-muted">答對、答錯的秒數是每題最後一次作答的秒數（單題最多記 5 分鐘）</p>
      )}

      {secondsLayout === "section" && (
        <Section title={`${rangeLabel}作答秒數`}>
          {hasSeconds ? (
            <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
              <Stat value={formatSeconds(seconds.avgSeconds ?? 0)} label="平均每題" />
              {seconds.correct.avg != null && (
                <Stat value={formatSeconds(seconds.correct.avg)} label={`答對題（${seconds.correct.count} 題）`} />
              )}
              {seconds.wrong.avg != null && (
                <Stat value={formatSeconds(seconds.wrong.avg)} label={`答錯題（${seconds.wrong.count} 題）`} />
              )}
            </div>
          ) : (
            <p className="text-ui text-ink-muted">{NO_SECONDS_TEXT}</p>
          )}
          {hasSeconds && (
            <p className="mt-2 text-meta text-ink-muted">答對、答錯的秒數是每題最後一次作答的秒數（單題最多記 5 分鐘）</p>
          )}
        </Section>
      )}

      <Section
        title={
          data.range === "all"
            ? `${data.dailyUnit === "week" ? "每週" : "每日"}作答（全部）`
            : `${rangeLabel}每日作答`
        }
      >
        <DailyChart days={data.daily} unit={data.dailyUnit} />
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title={`弱點章節（${rangeLabel}答錯 ≥ ${WEAK_SPOT_MIN} 題）`}>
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
                    <span className="shrink-0 text-meta text-incorrect-ink tabular-nums">錯 {c.wrongQuestions} 題</span>
                    <span className="w-10 shrink-0 text-right text-meta text-ink-muted tabular-nums">{c.accuracy}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={`弱點標籤（${rangeLabel}答錯 ≥ ${WEAK_SPOT_MIN} 題）`}>
          {data.weakTags.length === 0 ? (
            <p className="text-ui text-ink-muted">目前沒有明顯集中的弱點標籤。</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {data.weakTags.map((t) => {
                const chip = (
                  <>
                    <Tag size={12} aria-hidden className="text-incorrect" />
                    {t.value}
                    <span className="text-ink-muted tabular-nums">{t.wrongQuestions}</span>
                  </>
                );
                const cls =
                  "inline-flex items-center gap-1 rounded-full bg-row px-2.5 py-1 text-meta text-ink";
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
        </Section>

        <p className="-mt-2 text-meta text-ink-muted md:col-span-2">
          弱點章節與標籤以每題最近一次作答為準，同一題期間內做很多次只算一次
        </p>

        <Section title="頑固題（錯 2 次以上、還沒訂正）">
          {data.stubborn.length === 0 ? (
            <p className="text-ui text-ink-muted">沒有反覆答錯的題目。</p>
          ) : (
            <ul className="space-y-1.5">
              {data.stubborn.map((q) => (
                <li key={q.id} className="flex items-center gap-2 text-ui">
                  <span className="shrink-0 font-mono text-meta text-ink-muted">{q.source}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-strong">{stripQuestionLinks(q.stem)}</span>
                  <Badge tone="incorrect" className="shrink-0">
                    錯 {q.wrongCount} 次
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="各科目前錯題">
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
                      className="flex-1 bg-card"
                    />
                    <span className="w-10 shrink-0 text-right text-meta text-ink-muted tabular-nums">{s.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {data.mistakesBySubject.length > 0 && (
            <LinkButton href="/mistakes" variant="plain" icon={RotateCcw} className="mt-3 -ml-3.5">
              到錯題管理重做
            </LinkButton>
          )}
        </Section>
      </div>
    </div>
  );
}
