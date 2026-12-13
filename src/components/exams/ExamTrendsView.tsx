"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronRight, Sparkles } from "lucide-react";
import { BarPlot } from "@/components/ui/bar-chart";
import { Segmented } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import {
  Badge,
  buttonClass,
  Card,
  EmptyState,
  FOCUS,
  SectionTitle,
  Select,
} from "@/components/ui/primitives";
import { EXAM_GROUP_LABELS, EXAM_GROUP_ORDER } from "@/lib/subject-groups";
import {
  formatDeltaDiff,
  formatDeltaPct,
  getEmergingChapters,
  heatLevel,
  rankTrendChapters,
  sortHeatmapChapters,
  summarizeYearSittings,
  type DeltaMode,
  type ExamTrendsData,
  type HeatmapSortKey,
  type HeatLevel,
  type TrendsChapterEntry,
  type TrendsSubjectEntry,
} from "@/lib/trends";
import { cn } from "@/lib/utils";

const SUBJECT_BAR_PLOT_PX = 48;
const subscribeNothing = () => () => {};

const HEAT_CELL_CLASS: Record<HeatLevel, string> = {
  0: "bg-heat-0 text-heat-ink-0",
  1: "bg-heat-1 text-heat-ink-1",
  2: "bg-heat-2 text-heat-ink-2",
  3: "bg-heat-3 text-heat-ink-3",
  4: "bg-heat-4 text-heat-ink-4 font-semibold",
};

const QUICK_LINKS = [
  { href: "#subjects", label: "各科概況" },
  { href: "#heatmap", label: "章節熱度圖" },
  { href: "#movers", label: "升溫／降溫排行" },
  { href: "#emerging", label: "新出現的章" },
] as const;

function DeltaBadge({
  diff,
  pct,
  primary = "diff",
  compact = false,
}: {
  diff: number;
  pct: number | null;
  primary?: DeltaMode;
  compact?: boolean;
}) {
  const up = diff > 0;
  const down = diff < 0;
  const symbol = up ? "▲" : down ? "▼" : "—";
  const diffText = formatDeltaDiff(diff);
  const pctText = formatDeltaPct(pct);
  const main = primary === "pct" ? pctText : diffText;
  const sub = primary === "pct" ? diffText : pctText;

  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums",
        up ? "font-semibold text-blue-deep" : "text-ink-muted",
      )}
    >
      <span aria-hidden>{symbol}</span>
      <span>{main}</span>
      {!compact && <span className="text-meta font-normal text-ink-muted">（{sub}）</span>}
    </span>
  );
}

interface ExamTrendsViewProps {
  data: ExamTrendsData;
}

export function ExamTrendsView({ data }: ExamTrendsViewProps) {
  const {
    allYears,
    tenYears,
    recentYears,
    prevYears,
    yearDetails,
    totalQuestions,
    prev5Total,
    recent5Total,
    subjects,
    chapters,
  } = data;

  const subjectIds = useMemo(() => new Set(subjects.map((s) => s.id)), [subjects]);
  const defaultSubjectId = subjects[0]?.id ?? "";

  // 伺服器與第一次 hydrate 用第一科，hydrate 後讀網址 ?subject=，避免 hydration 不一致
  const urlSubjectId = useSyncExternalStore(
    subscribeNothing,
    () => {
      const param = new URLSearchParams(window.location.search).get("subject");
      return param && subjectIds.has(param) ? param : defaultSubjectId;
    },
    () => defaultSubjectId,
  );
  const [chosenSubjectId, setChosenSubjectId] = useState<string | null>(null);
  const selectedSubjectId = chosenSubjectId ?? urlSubjectId;

  const [heatmapSort, setHeatmapSort] = useState<HeatmapSortKey>("total");
  const [heatmapDeltaMode, setHeatmapDeltaMode] = useState<DeltaMode>("diff");
  const [rankingDeltaMode, setRankingDeltaMode] = useState<DeltaMode>("diff");

  const selectSubject = (id: string, scrollToHeatmap = false) => {
    if (!subjectIds.has(id)) return;
    setChosenSubjectId(id);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("subject", id);
      window.history.replaceState(window.history.state, "", url);
    } catch {
      // 忽略瀏覽器不允許修改歷史狀態的情況
    }
    if (scrollToHeatmap) {
      document.getElementById("heatmap")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const groupedSubjects = useMemo(() => {
    return EXAM_GROUP_ORDER.map((gid) => ({
      id: gid,
      label: EXAM_GROUP_LABELS[gid],
      subjects: subjects.filter((s) => s.examGroupId === gid),
    })).filter((g) => g.subjects.length > 0);
  }, [subjects]);

  const activeSubject: TrendsSubjectEntry | undefined = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0],
    [subjects, selectedSubjectId],
  );

  const subjectChapters = useMemo(() => {
    if (!activeSubject) return [];
    const list = chapters.filter((c) => c.subjectId === activeSubject.id);
    return sortHeatmapChapters(list, heatmapSort, heatmapDeltaMode);
  }, [chapters, activeSubject, heatmapSort, heatmapDeltaMode]);

  const maxHeatmapCell = useMemo(() => {
    let max = 0;
    for (const ch of subjectChapters) {
      for (const n of ch.byYear) {
        if (n > max) max = n;
      }
    }
    return max;
  }, [subjectChapters]);

  const risingChapters = useMemo(
    () => rankTrendChapters(chapters, "rising", rankingDeltaMode, 10),
    [chapters, rankingDeltaMode],
  );
  const fallingChapters = useMemo(
    () => rankTrendChapters(chapters, "falling", rankingDeltaMode, 10),
    [chapters, rankingDeltaMode],
  );
  const emergingChapters = useMemo(() => getEmergingChapters(chapters), [chapters]);

  const sittingSummary = useMemo(() => summarizeYearSittings(yearDetails), [yearDetails]);
  const recentStartIdx = useMemo(
    () => tenYears.findIndex((y) => y === recentYears[0]),
    [tenYears, recentYears],
  );
  const yearRangeText = `${prevYears[0]}–${recentYears[1]} 年`;
  const allRangeText =
    allYears.length > 0 ? `${allYears[0]}–${allYears[allYears.length - 1]} 年` : yearRangeText;

  return (
    <div className="space-y-8">
      <div>
        <PageHeader
          className="mb-3"
          title="國考趨勢"
          meta={
            <span className="tabular-nums">
              主章題統計（不含跨章收錄）・近 10 年 {yearRangeText}（前 5 年 {prevYears[0]}–
              {prevYears[1]} vs 近 5 年 {recentYears[0]}–{recentYears[1]}）
            </span>
          }
          description="從歷年護理師國考主章題整理各科出題分布、每章近 10 年熱度，以及近 5 年升溫與降溫章節"
        />

        <nav aria-label="本頁區塊快速跳轉" className="flex flex-wrap gap-1.5">
          {QUICK_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex min-h-8 items-center rounded-full border border-line bg-card px-3 py-1 text-meta font-medium text-ink transition-colors duration-(--dur-fast) hover:bg-hover hover:text-ink-strong",
                FOCUS,
              )}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      {/* 1. 各科概況 */}
      <section id="subjects" aria-labelledby="heading-subjects" className="scroll-mt-20">
        <SectionTitle
          id="heading-subjects"
          action={
            <span className="text-meta text-ink-muted tabular-nums">
              {subjects.length} 科・歷年主章 {totalQuestions.toLocaleString("zh-TW")} 題
            </span>
          }
        >
          各科概況
        </SectionTitle>
        <p className="mb-3 text-meta text-ink-muted">
          每列為該科近 10 年（{yearRangeText}）逐年主章題數，深色長條為近 5 年（{recentYears[0]}–
          {recentYears[1]}）；點擊任一長條可看當年題數
        </p>

        <Card padding="none">
          <ul className="divide-y divide-line">
            {subjects.map((s) => {
              const isSelected = activeSubject?.id === s.id;
              return (
                <li
                  key={s.id}
                  data-group={s.examGroupId}
                  className="px-4 py-3.5 transition-colors duration-(--dur-fast)"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
                    {/* 科名與跳熱度圖 */}
                    <div className="flex items-start justify-between gap-2 md:w-44 md:shrink-0 md:flex-col md:gap-1">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden
                            className="h-4 w-1 shrink-0 rounded-full bg-subj-accent"
                          />
                          <span className="text-ui font-semibold text-subj-deep">{s.name}</span>
                          <span className="text-meta text-ink-muted">
                            {EXAM_GROUP_LABELS[s.examGroupId]}
                          </span>
                        </div>
                        <p className="mt-0.5 text-meta text-ink-muted tabular-nums">
                          {s.chapterCount} 章・近 10 年 {s.tenYearTotal.toLocaleString("zh-TW")} 題
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectSubject(s.id, true)}
                        className={cn(
                          buttonClass({ variant: isSelected ? "soft" : "plain" }),
                          "shrink-0 px-2.5",
                        )}
                      >
                        看熱度
                      </button>
                    </div>

                    {/* 近 10 年逐年小長條（共用 BarPlot） */}
                    <div className="min-w-0 flex-1">
                      <BarPlot
                        plotPx={SUBJECT_BAR_PLOT_PX}
                        summary={`${s.name} ${yearRangeText}各年主章題數：${tenYears
                          .map((y, idx) => `${y}年${s.byYear[idx] ?? 0}題`)
                          .join("、")}`}
                        items={tenYears.map((year, idx) => {
                          const cnt = s.byYear[idx] ?? 0;
                          return {
                            key: year,
                            value: cnt,
                            fill:
                              cnt === 0
                                ? "bg-line"
                                : year >= recentYears[0]
                                  ? "bg-subj-accent"
                                  : "bg-fill-strong",
                            label: `${year} 年 ${cnt} 題`,
                          };
                        })}
                        startLabel={`${tenYears[0]} 年`}
                        endLabel={`${tenYears[tenYears.length - 1]} 年`}
                      />
                    </div>

                    {/* 近 5 年 vs 前 5 年增減 */}
                    <div className="flex items-baseline justify-between gap-2 border-t border-line pt-2 text-meta tabular-nums md:w-44 md:shrink-0 md:flex-col md:items-end md:border-t-0 md:pt-0">
                      <span className="text-ink-muted">
                        前 5 年 {s.prev5.toLocaleString("zh-TW")} → 近 5 年{" "}
                        <span className="font-medium text-ink-strong">
                          {s.recent5.toLocaleString("zh-TW")} 題
                        </span>
                      </span>
                      <DeltaBadge diff={s.diff} pct={s.pct} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      {/* 2. 章節熱度圖 */}
      <section id="heatmap" aria-labelledby="heading-heatmap" className="scroll-mt-20">
        <SectionTitle
          id="heading-heatmap"
          action={
            activeSubject ? (
              <span className="text-meta text-ink-muted tabular-nums">
                {activeSubject.name}・{activeSubject.chapterCount} 章
              </span>
            ) : null
          }
        >
          章節熱度圖
        </SectionTitle>

        {/* 選一科：手機分組下拉、桌機五大類分組膠囊（元件橫向比較規則） */}
        <div className="mb-3 space-y-3">
          <div className="sm:hidden">
            <Select
              label="選擇科目"
              value={activeSubject?.id ?? ""}
              onChange={(e) => selectSubject(e.target.value)}
            >
              {groupedSubjects.map((g) => (
                <optgroup key={g.id} label={g.label}>
                  {g.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}（{s.chapterCount} 章・近 10 年 {s.tenYearTotal} 題）
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </div>

          <div
            role="radiogroup"
            aria-label="選擇科目"
            className="hidden flex-col gap-2 sm:flex"
          >
            {groupedSubjects.map((g) => (
              <div key={g.id} className="flex flex-wrap items-center gap-1.5">
                <span className="w-20 shrink-0 text-meta text-ink-muted">{g.label}</span>
                {g.subjects.map((s) => {
                  const active = activeSubject?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-group={g.id}
                      onClick={() => selectSubject(s.id)}
                      className={cn(
                        "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-ui transition-colors duration-(--dur-fast)",
                        FOCUS,
                        active
                          ? "border-subj-accent bg-subj-light font-semibold text-subj-ink"
                          : "border-line bg-card text-ink hover:bg-hover",
                      )}
                    >
                      <span>{s.name}</span>
                      <span
                        className={cn(
                          "text-meta tabular-nums",
                          active ? "text-subj-ink" : "text-ink-muted",
                        )}
                      >
                        {s.chapterCount} 章
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* 排序與圖例 */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                label="熱度圖排序"
                value={heatmapSort}
                onChange={setHeatmapSort}
                options={[
                  { value: "total", label: "總題數" },
                  { value: "diff", label: "近 5 年增幅" },
                  { value: "order", label: "章節順序" },
                ]}
              />
              {heatmapSort === "diff" && (
                <Segmented
                  label="增幅排序依據"
                  value={heatmapDeltaMode}
                  onChange={setHeatmapDeltaMode}
                  options={[
                    { value: "diff", label: "題數差" },
                    { value: "pct", label: "比例" },
                  ]}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-meta text-ink-muted tabular-nums">
              <span>低</span>
              <span className="inline-flex items-center gap-1" aria-label="熱度色階由 0 到最高">
                {([0, 1, 2, 3, 4] as const).map((lvl) => (
                  <span
                    key={lvl}
                    className={cn(
                      "inline-flex size-5 items-center justify-center rounded-chip border border-line text-meta",
                      HEAT_CELL_CLASS[lvl],
                    )}
                    title={lvl === 0 ? "0 題" : `熱度第 ${lvl} 階`}
                  >
                    {lvl === 0 ? "0" : ""}
                  </span>
                ))}
              </span>
              <span>高（本科單年最高 {maxHeatmapCell} 題）</span>
            </div>
          </div>
        </div>

        <Card padding="none" data-group={activeSubject?.examGroupId}>
          <div
            className="overflow-x-auto"
            role="region"
            aria-label={`${activeSubject?.name ?? ""}各章近 10 年熱度表`}
          >
            <table className="w-full border-collapse text-meta tabular-nums">
              <thead>
                <tr className="border-b border-line bg-inset text-ink-muted">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 min-w-36 border-r border-line bg-card px-3 py-2.5 text-left font-semibold text-ink-strong sm:min-w-52"
                  >
                    章節
                  </th>
                  {tenYears.map((y, idx) => (
                    <th
                      key={y}
                      scope="col"
                      className={cn(
                        "min-w-11 px-1 py-2.5 text-center font-medium",
                        idx === recentStartIdx && "border-l border-line",
                        y >= recentYears[0] ? "font-semibold text-ink-strong" : "text-ink-muted",
                      )}
                      title={
                        y >= recentYears[0]
                          ? `${y} 年（近 5 年區間）`
                          : `${y} 年（前 5 年區間）`
                      }
                    >
                      {y}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="min-w-16 border-l border-line px-2.5 py-2.5 text-right font-semibold text-ink-strong whitespace-nowrap"
                  >
                    近 10 年
                  </th>
                  <th
                    scope="col"
                    className="min-w-28 px-3 py-2.5 text-right font-semibold text-ink-strong whitespace-nowrap"
                  >
                    5 年增減
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {subjectChapters.map((ch) => (
                  <tr key={ch.id} className="group">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 max-w-44 border-r border-line bg-card px-3 py-2 text-left font-normal transition-colors group-hover:bg-hover sm:max-w-64"
                    >
                      <Link
                        href={`/chapters/${ch.id}?view=map`}
                        className={cn(
                          "block rounded-chip py-0.5 text-ui leading-snug no-underline",
                          FOCUS,
                        )}
                        title={`查看 ${ch.chapterNo} ${ch.title} 考點地圖`}
                      >
                        <span className="mr-1.5 text-meta font-semibold text-subj-deep">
                          {ch.chapterNo}
                        </span>
                        <span className="font-medium text-ink-strong group-hover:text-blue-deep">
                          {ch.title}
                        </span>
                      </Link>
                    </th>
                    {tenYears.map((y, idx) => {
                      const cnt = ch.byYear[idx] ?? 0;
                      const lvl = heatLevel(cnt, maxHeatmapCell);
                      return (
                        <td
                          key={y}
                          className={cn(
                            "px-1 py-1.5 text-center",
                            idx === recentStartIdx && "border-l border-line",
                          )}
                        >
                          <span
                            className={cn(
                              "inline-flex min-h-8 min-w-8 items-center justify-center rounded-chip px-1.5 text-meta",
                              HEAT_CELL_CLASS[lvl],
                            )}
                            title={`${ch.chapterNo} ${ch.title}・${y} 年：主章 ${cnt} 題`}
                          >
                            {cnt}
                          </span>
                        </td>
                      );
                    })}
                    <td
                      className="border-l border-line px-2.5 py-2 text-right font-semibold text-ink-strong whitespace-nowrap"
                      title={`近 10 年主章 ${ch.tenYearTotal} 題（歷年共 ${ch.total} 題）`}
                    >
                      {ch.tenYearTotal} 題
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <DeltaBadge
                        diff={ch.diff}
                        pct={ch.pct}
                        primary={heatmapSort === "diff" ? heatmapDeltaMode : "diff"}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-4 py-2.5 text-meta text-ink-muted">
            點章名可前往該章考點地圖；左半（{prevYears[0]}–{prevYears[1]}）為前 5 年、右半（
            {recentYears[0]}–{recentYears[1]}）為近 5 年；手機可左右滑動表格檢視各年題數
          </p>
        </Card>
      </section>

      {/* 3. 升溫／降溫排行 */}
      <section id="movers" aria-labelledby="heading-movers" className="scroll-mt-20">
        <SectionTitle
          id="heading-movers"
          action={
            <Segmented
              label="排行排序依據"
              value={rankingDeltaMode}
              onChange={setRankingDeltaMode}
              options={[
                { value: "diff", label: "題數差" },
                { value: "pct", label: "比例" },
              ]}
            />
          }
        >
          升溫／降溫排行
        </SectionTitle>
        <p className="mb-3 text-meta text-ink-muted">
          全站 {subjects.length} 科共 {chapters.length} 章比較近 5 年（{recentYears[0]}–
          {recentYears[1]}）與前 5 年（{prevYears[0]}–{prevYears[1]}）主章題數；預設依題數差排序，避免小基數比例放大
        </p>

        <div className="grid gap-4 lg:grid-cols-2">
          <RankingCard
            title="近 5 年升溫前 10 章"
            icon="up"
            chapters={risingChapters}
            deltaMode={rankingDeltaMode}
            emptyText="近 5 年沒有題數增加的章節"
          />
          <RankingCard
            title="近 5 年降溫前 10 章"
            icon="down"
            chapters={fallingChapters}
            deltaMode={rankingDeltaMode}
            emptyText="近 5 年沒有題數減少的章節"
          />
        </div>
      </section>

      {/* 4. 新出現的章 */}
      <section id="emerging" aria-labelledby="heading-emerging" className="scroll-mt-20">
        <SectionTitle
          id="heading-emerging"
          action={
            <span className="text-meta text-ink-muted tabular-nums">
              {emergingChapters.length} 章
            </span>
          }
        >
          新出現的章
        </SectionTitle>
        <p className="mb-3 text-meta text-ink-muted">
          前 5 年（{prevYears[0]}–{prevYears[1]}）0 題、近 5 年（{recentYears[0]}–{recentYears[1]}
          ）達 2 題以上的新考點章節
        </p>

        {emergingChapters.length === 0 ? (
          <Card padding="none">
            <EmptyState
              icon={Sparkles}
              title="目前沒有新出現的章節"
              action={
                <a href="#movers" className={buttonClass({ variant: "soft" })}>
                  查看升溫排行
                </a>
              }
            >
              在 {yearRangeText}區間內，全部 {chapters.length} 章在前 5 年皆已有主章題紀錄；後續新梯次匯入若有全新考點章節會自動顯示在這裡
            </EmptyState>
          </Card>
        ) : (
          <Card padding="none">
            <ol className="divide-y divide-line">
              {emergingChapters.map((ch) => (
                <li key={ch.id} data-group={ch.examGroupId}>
                  <Link
                    href={`/chapters/${ch.id}?view=map`}
                    className={cn(
                      "flex min-h-(--tap) items-center justify-between gap-3 px-4 py-3 no-underline transition-colors duration-(--dur-fast) hover:bg-hover",
                      FOCUS,
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <Badge tone="subject">{ch.subjectName}</Badge>
                      <span className="min-w-0 truncate text-ui font-medium text-ink-strong">
                        {ch.chapterNo} {ch.title}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-meta tabular-nums whitespace-nowrap">
                      <span className="font-semibold text-blue-deep">
                        近 5 年 {ch.recent5} 題
                      </span>
                      <ChevronRight size={16} aria-hidden className="text-ink-muted" />
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </Card>
        )}
      </section>

      {/* 頁尾口徑與考制註記 */}
      <Card as="aside" padding="sm" aria-label="統計口徑與考制註記" className="text-meta text-ink-muted">
        <h2 className="mb-2 text-ui font-semibold text-ink-strong">統計口徑與考制註記</h2>
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">
          <li>
            本頁一律計算各章主章題（不含跨章收錄），與各章考點地圖頁首的「國考趨勢」口徑一致。全題庫共{" "}
            {totalQuestions.toLocaleString("zh-TW")} 題（{allRangeText}），本頁聚焦近 10 年（
            {yearRangeText}）
          </li>
          <li>
            各年梯次數不同：
            {[
              ...sittingSummary.makeupNotes,
              ...sittingSummary.sittingGroups.map((g) => `${g.yearsText} 年每年 ${g.count} 梯次`),
            ].join("；")}
          </li>
          {sittingSummary.hasVariablePerYearTotals && (
            <li>
              111-2 起基礎醫學由每卷 80 題調整為 50 題，112-3 起五考科皆由每卷 80 題調整為 50 題。前 5 年（
              {prevYears[0]}–{prevYears[1]}）全題庫共 {prev5Total.toLocaleString("zh-TW")} 題、近 5 年（
              {recentYears[0]}–{recentYears[1]}）共 {recent5Total.toLocaleString("zh-TW")} 題，各科總題數下降反映考制調整，建議一併對照章節熱度與比例變化
            </li>
          )}
        </ul>
      </Card>
    </div>
  );
}

function RankingCard({
  title,
  icon,
  chapters,
  deltaMode,
  emptyText,
}: {
  title: string;
  icon: "up" | "down";
  chapters: TrendsChapterEntry[];
  deltaMode: DeltaMode;
  emptyText: string;
}) {
  const Icon = icon === "up" ? ArrowUpRight : ArrowDownRight;

  return (
    <Card padding="none">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <Icon
            size={18}
            aria-hidden
            className={icon === "up" ? "text-blue-deep" : "text-ink-muted"}
          />
          <h3 className="text-ui font-semibold text-ink-strong">{title}</h3>
        </div>
        <span className="text-meta text-ink-muted">點章節看考點地圖</span>
      </div>

      {chapters.length === 0 ? (
        <p className="px-4 py-8 text-center text-ui text-ink-muted">{emptyText}</p>
      ) : (
        <ol className="divide-y divide-line">
          {chapters.map((ch, idx) => (
            <li key={ch.id} data-group={ch.examGroupId}>
              <Link
                href={`/chapters/${ch.id}?view=map`}
                className={cn(
                  "flex min-h-(--tap) items-center gap-3 px-4 py-2.5 no-underline transition-colors duration-(--dur-fast) hover:bg-hover",
                  FOCUS,
                )}
              >
                <span className="w-5 shrink-0 text-center text-meta font-semibold text-ink-muted tabular-nums">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="subject">{ch.subjectName}</Badge>
                    <span className="text-meta font-medium text-subj-deep tabular-nums">
                      {ch.chapterNo}
                    </span>
                  </div>
                  <p className="mt-0.5 text-ui font-medium text-ink-strong [overflow-wrap:anywhere]">
                    {ch.title}
                  </p>
                </div>
                <div className="shrink-0 text-right text-meta tabular-nums whitespace-nowrap">
                  <div>
                    <DeltaBadge diff={ch.diff} pct={ch.pct} primary={deltaMode} />
                  </div>
                  <div className="mt-0.5 text-ink-muted">
                    {ch.prev5} → {ch.recent5} 題
                  </div>
                </div>
                <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
