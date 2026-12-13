"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { Segmented } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import {
  Badge,
  Card,
  FOCUS,
  SectionTitle,
  Select,
} from "@/components/ui/primitives";
import { EXAM_GROUP_LABELS, EXAM_GROUP_ORDER } from "@/lib/subject-groups";
import {
  classifySubjectQuadrants,
  computeChapterRangeMetrics,
  computeSubjectConcentration,
  computeSubjectRangeMetrics,
  formatDeltaDiff,
  formatDeltaPct,
  formatShareDeltaPp,
  formatSharePct,
  heatLevel,
  rankRangeTrendChapters,
  resolveTrendsRange,
  sortRangeHeatmapChapters,
  summarizeYearSittings,
  type ComputedChapterMetric,
  type ExamTrendsData,
  type HeatmapRangeSortKey,
  type HeatLevel,
  type StrategyQuadrantKey,
  type SubjectConcentration,
  type SubjectQuadrantResult,
  type TrendsMetricMode,
  type TrendsRangeInfo,
  type TrendsRangeKey,
} from "@/lib/trends";
import { cn } from "@/lib/utils";

const subscribeNothing = () => () => {};

const HEAT_CELL_CLASS: Record<HeatLevel, string> = {
  0: "bg-heat-0 text-heat-ink-0",
  1: "bg-heat-1 text-heat-ink-1",
  2: "bg-heat-2 text-heat-ink-2",
  3: "bg-heat-3 text-heat-ink-3",
  4: "bg-heat-4 text-heat-ink-4 font-semibold",
};

const QUICK_LINKS = [
  { href: "#heatmap", label: "章節熱度圖" },
  { href: "#movers", label: "升溫／降溫排行" },
  { href: "#strategy", label: "章節策略分析" },
] as const;

const QUADRANT_META: {
  key: StrategyQuadrantKey;
  title: string;
  subtitle: string;
  tone: "blue" | "outline" | "neutral";
}[] = [
  {
    key: "priority",
    title: "優先衝刺",
    subtitle: "高佔比＋近期升溫，投資報酬率最高",
    tone: "blue",
  },
  {
    key: "core",
    title: "穩定基本盤",
    subtitle: "高佔比＋持平或微降，仍是核心必讀大章",
    tone: "outline",
  },
  {
    key: "rising",
    title: "升溫黑馬",
    subtitle: "中低佔比＋近期升溫，留意新興考點動向",
    tone: "blue",
  },
  {
    key: "low",
    title: "低頻放後面",
    subtitle: "中低佔比＋降溫或多次 0 題，時間有限可最後看",
    tone: "neutral",
  },
];

function DeltaBadge({
  metric,
  deltaPp,
  diffCount,
  pctCount,
  showCountPct = true,
}: {
  metric: TrendsMetricMode;
  deltaPp: number;
  diffCount: number;
  pctCount: number | null;
  showCountPct?: boolean;
}) {
  if (metric === "share") {
    const ppVal = Math.round((Number.isFinite(deltaPp) ? deltaPp : 0) * 10) / 10;
    const up = ppVal > 0;
    const down = ppVal < 0;
    const symbol = up ? "▲" : down ? "▼" : "—";
    return (
      <span
        className={cn(
          "inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums",
          up ? "font-semibold text-blue-deep" : "text-ink-muted",
        )}
      >
        <span aria-hidden>{symbol}</span>
        <span>{formatShareDeltaPp(deltaPp)}</span>
      </span>
    );
  }

  const up = diffCount > 0;
  const down = diffCount < 0;
  const symbol = up ? "▲" : down ? "▼" : "—";
  const diffText = formatDeltaDiff(diffCount);
  const pctText = formatDeltaPct(pctCount);

  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums",
        up ? "font-semibold text-blue-deep" : "text-ink-muted",
      )}
    >
      <span aria-hidden>{symbol}</span>
      <span>{diffText}</span>
      {showCountPct && <span className="text-meta font-normal text-ink-muted">（{pctText}）</span>}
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

  const [metric, setMetric] = useState<TrendsMetricMode>("share");
  const [range, setRange] = useState<TrendsRangeKey>("5y");
  const [heatmapSort, setHeatmapSort] = useState<HeatmapRangeSortKey>("freq");

  const rangeOptions = useMemo(() => {
    const r5 = resolveTrendsRange(tenYears, "5y");
    const r3 = resolveTrendsRange(tenYears, "3y");
    const r10 = resolveTrendsRange(tenYears, "10y");
    return [r5, r3, r10].map((info) => ({
      value: info.range,
      label: (
        <>
          {info.shortLabel}
          {info.years.length > 0 && (
            <span className="hidden sm:inline">
              （{info.years[0]}–{info.years[info.years.length - 1]}）
            </span>
          )}
        </>
      ),
    }));
  }, [tenYears]);

  const rangeInfo = useMemo(() => resolveTrendsRange(tenYears, range), [tenYears, range]);

  const subjectMetrics = useMemo(
    () => computeSubjectRangeMetrics(data, range),
    [data, range],
  );

  const chapterMetrics = useMemo(
    () => computeChapterRangeMetrics(data, range),
    [data, range],
  );

  const selectSubject = (id: string) => {
    if (!subjectIds.has(id)) return;
    setChosenSubjectId(id);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("subject", id);
      window.history.replaceState(window.history.state, "", url);
    } catch {
      // 忽略瀏覽器不允許修改歷史狀態的情況
    }
  };

  const groupedSubjects = useMemo(() => {
    return EXAM_GROUP_ORDER.map((gid) => ({
      id: gid,
      label: EXAM_GROUP_LABELS[gid],
      subjects: subjectMetrics.filter((m) => m.subject.examGroupId === gid),
    })).filter((g) => g.subjects.length > 0);
  }, [subjectMetrics]);

  const activeSubjectMetric = useMemo(
    () => subjectMetrics.find((m) => m.subject.id === selectedSubjectId) ?? subjectMetrics[0],
    [subjectMetrics, selectedSubjectId],
  );
  const activeSubject = activeSubjectMetric?.subject;

  const subjectChapters = useMemo(() => {
    if (!activeSubject) return [];
    const list = chapterMetrics.filter((m) => m.chapter.subjectId === activeSubject.id);
    return sortRangeHeatmapChapters(list, heatmapSort, metric);
  }, [chapterMetrics, activeSubject, heatmapSort, metric]);

  const maxHeatmapCell = useMemo(() => {
    let max = 0;
    for (const m of subjectChapters) {
      const arr = metric === "share" ? m.rangeShares : m.rangeCounts;
      for (const v of arr) {
        if (v > max) max = v;
      }
    }
    return max;
  }, [subjectChapters, metric]);

  const risingChapters = useMemo(
    () => rankRangeTrendChapters(chapterMetrics, "rising", metric, 10),
    [chapterMetrics, metric],
  );
  const fallingChapters = useMemo(
    () => rankRangeTrendChapters(chapterMetrics, "falling", metric, 10),
    [chapterMetrics, metric],
  );

  const concentrationRows = useMemo(
    () => computeSubjectConcentration(subjects, chapterMetrics),
    [subjects, chapterMetrics],
  );

  const activeSubjectQuadrants = useMemo(
    () => classifySubjectQuadrants(subjectChapters),
    [subjectChapters],
  );

  const sittingSummary = useMemo(() => summarizeYearSittings(yearDetails), [yearDetails]);
  const tenYearSplitIdx = useMemo(
    () =>
      range === "10y"
        ? rangeInfo.years.findIndex((y) => y === rangeInfo.recentYears[0])
        : -1,
    [range, rangeInfo.years, rangeInfo.recentYears],
  );
  const tenYearRangeText = `${prevYears[0]}–${recentYears[1]} 年`;
  const allRangeText =
    allYears.length > 0 ? `${allYears[0]}–${allYears[allYears.length - 1]} 年` : tenYearRangeText;

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <PageHeader
          className="mb-0"
          title="國考章節趨勢"
          meta={
            <span className="tabular-nums">
              主章題統計（不含跨章收錄）・目前區間：{rangeInfo.label}｜升降比較：
              {rangeInfo.compareLabel}
            </span>
          }
          description="從歷年護理師國考主章題整理單科章節熱度圖、全科升溫與降溫排行，以及各科集中度與四象限策略分析"
        />

        {/* 全域指標與年份區間工具列 */}
        <Card padding="sm" className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Segmented
              label="顯示指標"
              value={metric}
              onChange={setMetric}
              options={[
                { value: "share", label: "佔比（%）" },
                { value: "count", label: "題數" },
              ]}
            />
            <Segmented
              label="年份區間"
              value={range}
              onChange={setRange}
              options={rangeOptions}
            />
          </div>
          <p className="text-meta leading-relaxed text-ink-muted">
            {metric === "share" ? (
              <>
                分母口徑：以「所屬科目總題數」為分母計算各章佔比（%），增減以百分點計算（例如
                10.0%→12.4% 為 +2.4 個百分點），跨 80→50 題改制仍可穩定比較
              </>
            ) : (
              <>
                題數口徑：統計各章主章題絕對題數（不含跨章收錄）。因 111-2 基醫與 112-3
                全科由每卷 80 題縮為 50 題，跨年度比較建議切回「佔比（%）」
              </>
            )}
          </p>
        </Card>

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

      {/* 1. 章節熱度圖 */}
      <section id="heatmap" aria-labelledby="heading-heatmap" className="scroll-mt-20">
        <SectionTitle
          id="heading-heatmap"
          action={
            activeSubject ? (
              <span className="text-meta text-ink-muted tabular-nums">
                {activeSubject.name}・{activeSubject.chapterCount} 章・{rangeInfo.shortLabel}{" "}
                {(activeSubjectMetric?.rangeCount ?? 0).toLocaleString("zh-TW")} 題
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
                  {g.subjects.map((m) => (
                    <option key={m.subject.id} value={m.subject.id}>
                      {m.subject.name}（{m.subject.chapterCount} 章・{rangeInfo.shortLabel}{" "}
                      {m.rangeCount} 題）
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
                {g.subjects.map((m) => {
                  const s = m.subject;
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
            <Segmented
              label="熱度圖排序"
              value={heatmapSort}
              onChange={setHeatmapSort}
              options={[
                { value: "freq", label: "區間高頻" },
                { value: "trend", label: "近期升溫" },
                { value: "order", label: "章節順序" },
              ]}
            />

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
                    title={
                      lvl === 0
                        ? metric === "share"
                          ? "0%"
                          : "0 題"
                        : `熱度第 ${lvl} 階`
                    }
                  >
                    {lvl === 0 ? "0" : ""}
                  </span>
                ))}
              </span>
              <span>
                高（本科單年最高{" "}
                {metric === "share"
                  ? formatSharePct(maxHeatmapCell)
                  : `${maxHeatmapCell} 題`}
                ）
              </span>
            </div>
          </div>
        </div>

        <Card padding="none" data-group={activeSubject?.examGroupId}>
          <div
            className="overflow-x-auto"
            role="region"
            aria-label={`${activeSubject?.name ?? ""}各章${rangeInfo.label}熱度表`}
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
                  {rangeInfo.years.map((y, idx) => (
                    <th
                      key={y}
                      scope="col"
                      className={cn(
                        "px-1 py-2.5 text-center font-medium",
                        metric === "share" ? "min-w-14" : "min-w-11",
                        idx === tenYearSplitIdx && "border-l border-line",
                        range !== "10y" || y >= rangeInfo.recentYears[0]
                          ? "font-semibold text-ink-strong"
                          : "text-ink-muted",
                      )}
                      title={
                        range === "10y"
                          ? y >= rangeInfo.recentYears[0]
                            ? `${y} 年（近 5 年區間）`
                            : `${y} 年（前 5 年區間）`
                          : `${y} 年`
                      }
                    >
                      {y}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="min-w-20 border-l border-line px-2.5 py-2.5 text-right font-semibold text-ink-strong whitespace-nowrap"
                  >
                    {metric === "share" ? `${rangeInfo.shortLabel}佔比` : `${rangeInfo.shortLabel}合計`}
                  </th>
                  <th
                    scope="col"
                    className="min-w-32 px-3 py-2.5 text-right font-semibold text-ink-strong whitespace-nowrap"
                    title={
                      metric === "share"
                        ? `佔比變化（百分點）：${rangeInfo.compareLabel}`
                        : `題數變化：${rangeInfo.compareLabel}`
                    }
                  >
                    {metric === "share"
                      ? `${rangeInfo.compareSpan} 年佔比變化`
                      : `${rangeInfo.compareSpan} 年題數變化`}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {subjectChapters.map((m) => {
                  const ch = m.chapter;
                  return (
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
                      {rangeInfo.years.map((y, idx) => {
                        const cnt = m.rangeCounts[idx] ?? 0;
                        const share = m.rangeShares[idx] ?? 0;
                        const subjTotal = m.rangeSubjectTotals[idx] ?? 0;
                        const cellVal = metric === "share" ? share : cnt;
                        const lvl = heatLevel(cellVal, maxHeatmapCell);
                        return (
                          <td
                            key={y}
                            className={cn(
                              "px-1 py-1.5 text-center",
                              idx === tenYearSplitIdx && "border-l border-line",
                            )}
                          >
                            <span
                              className={cn(
                                "inline-flex min-h-8 items-center justify-center rounded-chip px-1.5 text-meta",
                                metric === "share" ? "min-w-12" : "min-w-8",
                                HEAT_CELL_CLASS[lvl],
                              )}
                              title={
                                metric === "share"
                                  ? `${ch.chapterNo} ${ch.title}・${y} 年：佔${ch.subjectName} ${formatSharePct(share)}（主章 ${cnt} / ${subjTotal} 題）`
                                  : `${ch.chapterNo} ${ch.title}・${y} 年：主章 ${cnt} 題`
                              }
                            >
                              {metric === "share" ? formatSharePct(share, true) : cnt}
                            </span>
                          </td>
                        );
                      })}
                      <td
                        className="border-l border-line px-2.5 py-2 text-right font-semibold text-ink-strong whitespace-nowrap"
                        title={
                          metric === "share"
                            ? `${rangeInfo.label}佔${ch.subjectName} ${formatSharePct(m.rangeShare)}（主章 ${m.rangeCount} / ${m.rangeSubjectTotal} 題）`
                            : `${rangeInfo.label}主章 ${m.rangeCount} 題（歷年共 ${ch.total} 題）`
                        }
                      >
                        {metric === "share" ? formatSharePct(m.rangeShare) : `${m.rangeCount} 題`}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <DeltaBadge
                          metric={metric}
                          deltaPp={m.deltaPp}
                          diffCount={m.diffCount}
                          pctCount={m.pctCount}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-4 py-2.5 text-meta text-ink-muted">
            點章名可前往該章考點地圖；變化欄比較 {rangeInfo.compareLabel}
            {metric === "share" ? "的科內佔比（以百分點計）" : "的主章題數差"}
            ；手機可左右滑動表格檢視各年數據
          </p>
        </Card>
      </section>

      {/* 2. 升溫／降溫排行 */}
      <section id="movers" aria-labelledby="heading-movers" className="scroll-mt-20">
        <SectionTitle
          id="heading-movers"
          action={
            <span className="text-meta text-ink-muted tabular-nums">
              {metric === "share" ? "依佔比變化（百分點）" : "依主章題數差"}
            </span>
          }
        >
          升溫／降溫排行
        </SectionTitle>
        <p className="mb-3 text-meta text-ink-muted">
          全站 {subjects.length} 科共 {chapters.length} 章，比較 {rangeInfo.compareLabel}；
          {metric === "share"
            ? "以各章在所屬科目內的佔比增減（百分點）排序，跨 80→50 題改制仍可穩定比對"
            : "以各章主章題數增減排序"}
        </p>

        <div className="grid gap-4 lg:grid-cols-2">
          <RankingCard
            title={`升溫前 10 章（近 ${rangeInfo.compareSpan} 年 vs 前 ${rangeInfo.compareSpan} 年）`}
            icon="up"
            chapters={risingChapters}
            metric={metric}
            emptyText={`近 ${rangeInfo.compareSpan} 年沒有${metric === "share" ? "佔比上升" : "題數增加"}的章節`}
          />
          <RankingCard
            title={`降溫前 10 章（近 ${rangeInfo.compareSpan} 年 vs 前 ${rangeInfo.compareSpan} 年）`}
            icon="down"
            chapters={fallingChapters}
            metric={metric}
            emptyText={`近 ${rangeInfo.compareSpan} 年沒有${metric === "share" ? "佔比下降" : "題數減少"}的章節`}
          />
        </div>
      </section>

      {/* 3. 章節策略分析（預設收合） */}
      <section id="strategy" aria-labelledby="heading-strategy" className="scroll-mt-20">
        <StrategyAnalysisCard
          rangeInfo={rangeInfo}
          concentrationRows={concentrationRows}
          activeSubjectName={activeSubject?.name ?? ""}
          activeSubjectId={activeSubject?.id ?? ""}
          activeSubjectGroupId={activeSubject?.examGroupId}
          quadrants={activeSubjectQuadrants}
          onSelectSubject={selectSubject}
        />
      </section>

      {/* 頁尾口徑與考制註記 */}
      <Card as="aside" padding="sm" aria-label="統計口徑與考制註記" className="text-meta text-ink-muted">
        <h2 className="mb-2 text-ui font-semibold text-ink-strong">統計口徑與考制註記</h2>
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">
          <li>
            本頁一律計算各章主章題（不含跨章收錄），與各章考點地圖頁首的「國考章節趨勢」口徑一致。全題庫共{" "}
            {totalQuestions.toLocaleString("zh-TW")} 題（{allRangeText}），提供近 3 年、近 5 年與近
            10 年（{tenYearRangeText}）切換檢視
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
              111-2 起基礎醫學由每卷 80 題調整為 50 題，112-3 起五考科皆由每卷 80 題調整為 50
              題。前 5 年（{prevYears[0]}–{prevYears[1]}）全題庫共{" "}
              {prev5Total.toLocaleString("zh-TW")} 題、近 5 年（{recentYears[0]}–{recentYears[1]}
              ）共 {recent5Total.toLocaleString("zh-TW")}{" "}
              題，預設以「佔比（%）」呈現各科與各章比例，避免因改制縮題造成全科題數下降的誤判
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
  metric,
  emptyText,
}: {
  title: string;
  icon: "up" | "down";
  chapters: ComputedChapterMetric[];
  metric: TrendsMetricMode;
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
        <span className="shrink-0 text-meta text-ink-muted">點章節看考點地圖</span>
      </div>

      {chapters.length === 0 ? (
        <p className="px-4 py-8 text-center text-ui text-ink-muted">{emptyText}</p>
      ) : (
        <ol className="divide-y divide-line">
          {chapters.map((m, idx) => {
            const ch = m.chapter;
            return (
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
                      <DeltaBadge
                        metric={metric}
                        deltaPp={m.deltaPp}
                        diffCount={m.diffCount}
                        pctCount={m.pctCount}
                      />
                    </div>
                    <div
                      className="mt-0.5 text-ink-muted"
                      title={
                        metric === "share"
                          ? `主章 ${m.prevCount} → ${m.recentCount} 題`
                          : `科內佔比 ${formatSharePct(m.prevShare)} → ${formatSharePct(m.recentShare)}`
                      }
                    >
                      {metric === "share"
                        ? `${formatSharePct(m.prevShare)} → ${formatSharePct(m.recentShare)}`
                        : `${m.prevCount} → ${m.recentCount} 題`}
                    </div>
                  </div>
                  <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

function StrategyAnalysisCard({
  rangeInfo,
  concentrationRows,
  activeSubjectName,
  activeSubjectId,
  activeSubjectGroupId,
  quadrants,
  onSelectSubject,
}: {
  rangeInfo: TrendsRangeInfo;
  concentrationRows: SubjectConcentration[];
  activeSubjectName: string;
  activeSubjectId: string;
  activeSubjectGroupId?: string;
  quadrants: SubjectQuadrantResult;
  onSelectSubject: (id: string) => void;
}) {
  return (
    <Card padding="none">
      <details className="group">
        <summary
          id="heading-strategy"
          className={cn(
            "flex min-h-(--tap) cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-(--dur-fast) hover:bg-hover [&::-webkit-details-marker]:hidden",
            FOCUS,
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronRight
              size={18}
              aria-hidden
              className="shrink-0 text-ink-muted transition-transform duration-(--dur-fast) group-open:rotate-90"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-title font-bold text-ink-strong">章節策略分析</h2>
                <Badge tone="outline">分析報告</Badge>
              </div>
              <p className="mt-0.5 text-meta text-ink-muted">
                展開檢視 11 科核心集中度（80/20）與「{activeSubjectName}」四象限章節分類（跟隨{" "}
                {rangeInfo.label}）
              </p>
            </div>
          </div>
          <span className="shrink-0 text-meta font-medium text-blue-deep">
            <span className="group-open:hidden">展開分析</span>
            <span className="hidden group-open:inline">收合</span>
          </span>
        </summary>

        <div className="space-y-8 border-t border-line px-4 py-5 sm:px-6">
          {/* 分析 1：各科核心集中度（80/20） */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-ui font-semibold text-ink-strong">
                一、各科核心集中度（80/20）
              </h3>
              <span className="text-meta text-ink-muted tabular-nums">
                依 {rangeInfo.label} 前 3 章涵蓋率排序
              </span>
            </div>
            <p className="text-meta leading-relaxed text-ink-muted">
              統計各科「前 3 章／前 5 章」涵蓋本科考題百分比，以及這 {rangeInfo.spanYears}{" "}
              年每年皆至少出 1 題的「年年必考」章數，方便判斷哪科適合先集中攻大章、哪科出題較分散；點科名可同步切換下方四象限與上方熱度圖
            </p>

            <div
              className="overflow-x-auto rounded-btn border border-line"
              role="region"
              aria-label={`各科 ${rangeInfo.label} 核心集中度表`}
            >
              <table className="w-full border-collapse text-meta tabular-nums">
                <thead>
                  <tr className="border-b border-line bg-inset text-ink-muted">
                    <th
                      scope="col"
                      className="min-w-36 px-3 py-2.5 text-left font-semibold text-ink-strong"
                    >
                      科目
                    </th>
                    <th
                      scope="col"
                      className="min-w-36 px-3 py-2.5 text-right font-semibold text-ink-strong whitespace-nowrap"
                    >
                      前 3 章佔比
                    </th>
                    <th
                      scope="col"
                      className="min-w-28 px-3 py-2.5 text-right font-semibold text-ink-strong whitespace-nowrap"
                    >
                      前 5 章佔比
                    </th>
                    <th
                      scope="col"
                      className="min-w-28 px-3 py-2.5 text-right font-semibold text-ink-strong whitespace-nowrap"
                    >
                      年年必考
                    </th>
                    <th
                      scope="col"
                      className="min-w-24 px-3 py-2.5 text-right font-semibold text-ink-strong whitespace-nowrap"
                    >
                      集中程度
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {concentrationRows.map((row) => {
                    const s = row.subject;
                    const isSelected = s.id === activeSubjectId;
                    const level =
                      row.top3Share >= 50
                        ? { label: "高度集中", tone: "blue" as const }
                        : row.top3Share < 35
                          ? { label: "分布較散", tone: "neutral" as const }
                          : { label: "中等集中", tone: "outline" as const };
                    const barPct = Math.max(0, Math.min(100, Math.round(row.top3Share)));

                    return (
                      <tr
                        key={s.id}
                        data-group={s.examGroupId}
                        className={cn(
                          "transition-colors duration-(--dur-fast)",
                          isSelected ? "bg-subj-light" : "hover:bg-hover",
                        )}
                      >
                        <th scope="row" className="px-3 py-1.5 text-left font-normal">
                          <button
                            type="button"
                            onClick={() => onSelectSubject(s.id)}
                            className={cn(
                              "inline-flex min-h-(--tap) items-center gap-2 rounded-chip px-1 py-0.5 text-left",
                              FOCUS,
                            )}
                            title={`切換熱度圖與四象限至${s.name}`}
                          >
                            <span
                              aria-hidden
                              className="h-3.5 w-1 shrink-0 rounded-full bg-subj-accent"
                            />
                            <span className="text-ui font-medium text-ink-strong">{s.name}</span>
                            <span className="text-meta text-ink-muted">
                              {row.chapterCount} 章
                            </span>
                          </button>
                        </th>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            <span
                              aria-hidden
                              className="hidden h-2 w-16 overflow-hidden rounded-full bg-inset sm:inline-block"
                            >
                              <span
                                className="block h-full rounded-full bg-subj-accent"
                                style={{ width: `${barPct}%` }}
                              />
                            </span>
                            <span className="font-semibold text-ink-strong">
                              {formatSharePct(row.top3Share)}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-medium text-ink whitespace-nowrap">
                          {formatSharePct(row.top5Share)}
                          {row.chapterCount <= 5 && (
                            <span className="ml-1 text-ink-muted">（全科）</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right text-ink whitespace-nowrap">
                          {row.everyYearCount} / {row.chapterCount} 章
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <Badge tone={level.tone}>{level.label}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 分析 2：當科四象限分類 */}
          <div className="space-y-3" data-group={activeSubjectGroupId}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-ui font-semibold text-ink-strong">
                  二、{activeSubjectName} 四象限章節分類
                </h3>
                <Badge tone="subject">{activeSubjectName}</Badge>
              </div>
              <span className="text-meta text-ink-muted tabular-nums">
                本科平均佔比 {formatSharePct(quadrants.avgShare)}｜{rangeInfo.compareLabel}
              </span>
            </div>
            <p className="text-meta leading-relaxed text-ink-muted">
              依熱度圖目前選中科目，將各章按「{rangeInfo.shortLabel}佔比高於／不高於本科平均{" "}
              {formatSharePct(quadrants.avgShare)}」與「近期佔比升溫（&gt; 0）／持平或降溫（≤
              0）」分為四組，點擊章節可前往該章考點地圖
            </p>

            <div className="grid gap-3 md:grid-cols-2">
              {QUADRANT_META.map((q) => {
                const items = quadrants[q.key];
                return (
                  <div
                    key={q.key}
                    className="flex flex-col rounded-btn border border-line bg-inset p-3.5"
                  >
                    <div className="mb-2.5 flex items-start justify-between gap-2 border-b border-line pb-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-ui font-semibold text-ink-strong">{q.title}</h4>
                          <Badge tone={q.tone}>{items.length} 章</Badge>
                        </div>
                        <p className="mt-0.5 text-meta text-ink-muted">{q.subtitle}</p>
                      </div>
                    </div>

                    {items.length === 0 ? (
                      <p className="py-4 text-center text-meta text-ink-muted">此象限目前無章節</p>
                    ) : (
                      <ul className="divide-y divide-line">
                        {items.map((m) => {
                          const ch = m.chapter;
                          const ppVal =
                            Math.round((Number.isFinite(m.deltaPp) ? m.deltaPp : 0) * 10) / 10;
                          const up = ppVal > 0;
                          const down = ppVal < 0;
                          const symbol = up ? "▲" : down ? "▼" : "—";
                          return (
                            <li key={ch.id}>
                              <Link
                                href={`/chapters/${ch.id}?view=map`}
                                className={cn(
                                  "flex min-h-(--tap) items-center justify-between gap-2 rounded-chip px-1.5 py-2 no-underline transition-colors duration-(--dur-fast) hover:bg-hover",
                                  FOCUS,
                                )}
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="mr-1.5 text-meta font-semibold text-subj-deep tabular-nums">
                                    {ch.chapterNo}
                                  </span>
                                  <span className="text-ui font-medium text-ink-strong [overflow-wrap:anywhere]">
                                    {ch.title}
                                  </span>
                                </div>
                                <div className="shrink-0 text-right text-meta tabular-nums whitespace-nowrap">
                                  <div className="font-semibold text-ink-strong">
                                    {formatSharePct(m.rangeShare)}
                                  </div>
                                  <div
                                    className={cn(
                                      up ? "font-medium text-blue-deep" : "text-ink-muted",
                                    )}
                                  >
                                    <span aria-hidden>{symbol} </span>
                                    {formatShareDeltaPp(m.deltaPp)}
                                  </div>
                                </div>
                                <ChevronRight
                                  size={16}
                                  aria-hidden
                                  className="shrink-0 text-ink-muted"
                                />
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </details>
    </Card>
  );
}
