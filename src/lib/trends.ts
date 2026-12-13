import { readPublicData } from "./public-data";
import type { ExamGroupId } from "./subject-groups";

export interface TrendsYearInfo {
  year: number;
  /** 該年梯次鍵（補考以 m 結尾），例 ["106-1", "106-2", "106-2m"] */
  sittings: string[];
  /** 該年是否含補考梯次 */
  hasMakeup: boolean;
  /** 該年全考卷合計題數（來自 exam_papers，供說明考制題數變化） */
  totalQuestions: number;
}

export interface TrendsSubjectEntry {
  id: string;
  name: string;
  orderIndex: number;
  examGroupId: ExamGroupId;
  chapterCount: number;
  /** 歷年主章題總數（全部年份） */
  total: number;
  /** 近 10 年主章題總數（prev5 + recent5） */
  tenYearTotal: number;
  /** 近 5 年主章題數 */
  recent5: number;
  /** 前 5 年主章題數 */
  prev5: number;
  /** recent5 - prev5 */
  diff: number;
  /** prev5 > 0 時 (recent5 - prev5) / prev5；否則為 null */
  pct: number | null;
  /** 近 10 年逐年主章題數（對應 tenYears） */
  byYear: number[];
}

export interface TrendsChapterEntry {
  id: number;
  subjectId: string;
  subjectName: string;
  examGroupId: ExamGroupId;
  chapterNo: string;
  title: string;
  orderIndex: number;
  /** 歷年主章題總數（全部年份） */
  total: number;
  /** 近 10 年主章題總數（prev5 + recent5） */
  tenYearTotal: number;
  /** 近 5 年主章題數 */
  recent5: number;
  /** 前 5 年主章題數 */
  prev5: number;
  /** recent5 - prev5 */
  diff: number;
  /** prev5 > 0 時 (recent5 - prev5) / prev5；否則為 null */
  pct: number | null;
  /** 近 10 年逐年主章題數（對應 tenYears） */
  byYear: number[];
}

export interface ExamTrendsData {
  allYears: number[];
  tenYears: number[];
  recentYears: [number, number];
  prevYears: [number, number];
  yearDetails: TrendsYearInfo[];
  totalQuestions: number;
  prev5Total: number;
  recent5Total: number;
  subjects: TrendsSubjectEntry[];
  chapters: TrendsChapterEntry[];
  risingTopIds: number[];
  fallingTopIds: number[];
  emergingIds: number[];
}

export type HeatLevel = 0 | 1 | 2 | 3 | 4;
export type HeatmapSortKey = "total" | "diff" | "order";
export type DeltaMode = "diff" | "pct";
/** 全域指標模式：佔比（%）或題數 */
export type TrendsMetricMode = "share" | "count";
/** 年份區間：近 5 年、近 3 年、近 10 年 */
export type TrendsRangeKey = "5y" | "3y" | "10y";
/** 章節熱度圖排序：區間高頻、近期升溫、章節順序 */
export type HeatmapRangeSortKey = "freq" | "trend" | "order";

export interface TrendsRangeInfo {
  range: TrendsRangeKey;
  /** 選定區間包含的年份 */
  years: number[];
  /** 選定區間對應 tenYears / byYear / yearDetails 的索引 */
  indices: number[];
  /** 選定區間年數 */
  spanYears: number;
  /** 完整區間標籤，例「近 5 年（111–115）」 */
  label: string;
  /** 精簡區間標籤，例「近 5 年」 */
  shortLabel: string;
  /** 升溫／降溫比較年數（3 或 5） */
  compareSpan: 3 | 5;
  /** 比較基準：近期索引 */
  recentIndices: number[];
  /** 比較基準：前期索引 */
  prevIndices: number[];
  /** 比較基準：近期起訖年 */
  recentYears: [number, number];
  /** 比較基準：前期起訖年 */
  prevYears: [number, number];
  /** 比較基準文字，例「近 5 年（111–115）vs 前 5 年（106–110）」 */
  compareLabel: string;
}

export interface ComputedSubjectMetric {
  subject: TrendsSubjectEntry;
  /** 選定區間逐年主章題數 */
  rangeCounts: number[];
  /** 選定區間逐年全考卷總題數 */
  rangeYearTotals: number[];
  /** 選定區間逐年佔該年全考卷總題數百分比（0–100） */
  rangeShares: number[];
  /** 選定區間主章題數合計 */
  rangeCount: number;
  /** 選定區間全考卷總題數合計 */
  rangeTotalQuestions: number;
  /** 選定區間佔全考卷總題數百分比（0–100） */
  rangeShare: number;
  /** 比較基準：近期題數 */
  recentCount: number;
  /** 比較基準：前期題數 */
  prevCount: number;
  /** 比較基準：題數差（recentCount - prevCount） */
  diffCount: number;
  /** 比較基準：近期佔比（0–100） */
  recentShare: number;
  /** 比較基準：前期佔比（0–100） */
  prevShare: number;
  /** 比較基準：佔比變化（百分點，recentShare - prevShare） */
  deltaPp: number;
  /** 比較基準：題數增減比例（prevCount > 0 時） */
  pctCount: number | null;
}

export interface ComputedChapterMetric {
  chapter: TrendsChapterEntry;
  /** 選定區間逐年主章題數 */
  rangeCounts: number[];
  /** 選定區間逐年所屬科目總題數 */
  rangeSubjectTotals: number[];
  /** 選定區間逐年佔該年所屬科目總題數百分比（0–100） */
  rangeShares: number[];
  /** 選定區間主章題數合計 */
  rangeCount: number;
  /** 選定區間所屬科目總題數合計 */
  rangeSubjectTotal: number;
  /** 選定區間佔所屬科目總題數百分比（0–100） */
  rangeShare: number;
  /** 比較基準：近期題數 */
  recentCount: number;
  /** 比較基準：前期題數 */
  prevCount: number;
  /** 比較基準：題數差（recentCount - prevCount） */
  diffCount: number;
  /** 比較基準：近期所屬科目總題數 */
  recentSubjectTotal: number;
  /** 比較基準：前期所屬科目總題數 */
  prevSubjectTotal: number;
  /** 比較基準：近期佔所屬科目百分比（0–100） */
  recentShare: number;
  /** 比較基準：前期佔所屬科目百分比（0–100） */
  prevShare: number;
  /** 比較基準：佔比變化（百分點，recentShare - prevShare） */
  deltaPp: number;
  /** 比較基準：題數增減比例（prevCount > 0 時） */
  pctCount: number | null;
}

export type TrendsReader = <T>(base: string, rel: string) => Promise<T | null>;

/** 讀取靜態建置期彙總檔 public/content-data/trends.json（不查 Supabase） */
export async function loadExamTrends(
  reader: TrendsReader = readPublicData,
): Promise<ExamTrendsData | null> {
  return reader<ExamTrendsData>("/content-data/", "trends.json");
}

/** 依當科最大單年值（佔比或題數）把數值對應到 0–4 五階熱度 */
export function heatLevel(value: number, maxValue: number): HeatLevel {
  if (!Number.isFinite(value) || !Number.isFinite(maxValue) || value <= 0 || maxValue <= 0) {
    return 0;
  }
  const ratio = value / maxValue;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

/** 安全計算百分比（0–100）；分母 ≤ 0 或非有限數時回傳 0，不產生 NaN */
export function calcSharePct(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return 0;
  }
  return (numerator / denominator) * 100;
}

/** 格式化佔比百分比（小數點 1 位，例「14.2%」；zeroShort=true 時 0 顯示「0%」） */
export function formatSharePct(pct: number, zeroShort = false): string {
  const safe = Number.isFinite(pct) ? pct : 0;
  const rounded = Math.round(safe * 10) / 10;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  if (zeroShort && normalized === 0) return "0%";
  return `${normalized.toFixed(1)}%`;
}

/** 格式化佔比變化（百分點），例「+2.4 個百分點」「−1.8 個百分點」「0.0 個百分點」 */
export function formatShareDeltaPp(deltaPp: number): string {
  const safe = Number.isFinite(deltaPp) ? deltaPp : 0;
  const rounded = Math.round(safe * 10) / 10;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  if (normalized > 0) return `+${normalized.toFixed(1)} 個百分點`;
  if (normalized < 0) return `−${Math.abs(normalized).toFixed(1)} 個百分點`;
  return "0.0 個百分點";
}

/** 格式化題數差，例「+19 題」「−27 題」「0 題」 */
export function formatDeltaDiff(diff: number): string {
  if (diff > 0) return `+${diff.toLocaleString("zh-TW")} 題`;
  if (diff < 0) return `−${Math.abs(diff).toLocaleString("zh-TW")} 題`;
  return "0 題";
}

/** 格式化增減比例，例「+59%」「−39%」「0%」「新增」 */
export function formatDeltaPct(pct: number | null): string {
  if (pct === null) return "新增";
  const rounded = Math.round(pct * 100);
  if (rounded > 0) return `+${rounded}%`;
  if (rounded < 0) return `−${Math.abs(rounded)}%`;
  return "0%";
}

/** 格式化梯次鍵為畫面短寫（106-2m → 106-2 補） */
export function formatSittingShort(sittingKey: string): string {
  return sittingKey.endsWith("m") ? `${sittingKey.slice(0, -1)} 補` : sittingKey;
}

/** 章節熱度圖排序 */
export function sortHeatmapChapters(
  chapters: readonly TrendsChapterEntry[],
  sortBy: HeatmapSortKey,
  deltaMode: DeltaMode = "diff",
): TrendsChapterEntry[] {
  const copy = [...chapters];
  if (sortBy === "order") {
    return copy.sort((a, b) => a.orderIndex - b.orderIndex || a.id - b.id);
  }
  if (sortBy === "total") {
    return copy.sort(
      (a, b) =>
        b.tenYearTotal - a.tenYearTotal ||
        b.total - a.total ||
        a.orderIndex - b.orderIndex ||
        a.id - b.id,
    );
  }
  if (deltaMode === "pct") {
    return copy.sort((a, b) => {
      const pa = a.pct === null ? (a.recent5 > 0 ? Infinity : -Infinity) : a.pct;
      const pb = b.pct === null ? (b.recent5 > 0 ? Infinity : -Infinity) : b.pct;
      return pb - pa || b.diff - a.diff || b.recent5 - a.recent5 || a.orderIndex - b.orderIndex;
    });
  }
  return copy.sort(
    (a, b) => b.diff - a.diff || b.recent5 - a.recent5 || a.orderIndex - b.orderIndex || a.id - b.id,
  );
}

/** 升溫／降溫排行（全科 162 章一起比） */
export function rankTrendChapters(
  chapters: readonly TrendsChapterEntry[],
  direction: "rising" | "falling",
  deltaMode: DeltaMode = "diff",
  limit = 10,
): TrendsChapterEntry[] {
  if (direction === "rising") {
    const filtered = chapters.filter((c) => c.diff > 0);
    filtered.sort((a, b) => {
      if (deltaMode === "pct") {
        const pa = a.pct === null ? Infinity : a.pct;
        const pb = b.pct === null ? Infinity : b.pct;
        return pb - pa || b.diff - a.diff || b.recent5 - a.recent5 || a.id - b.id;
      }
      return b.diff - a.diff || b.recent5 - a.recent5 || a.id - b.id;
    });
    return filtered.slice(0, limit);
  }
  const filtered = chapters.filter((c) => c.diff < 0);
  filtered.sort((a, b) => {
    if (deltaMode === "pct") {
      const pa = a.pct ?? 0;
      const pb = b.pct ?? 0;
      return pa - pb || a.diff - b.diff || b.prev5 - a.prev5 || a.id - b.id;
    }
    return a.diff - b.diff || b.prev5 - a.prev5 || a.id - b.id;
  });
  return filtered.slice(0, limit);
}

/** 新出現的章：前 5 年 0 題、近 5 年 ≥ 2 題 */
export function getEmergingChapters(
  chapters: readonly TrendsChapterEntry[],
): TrendsChapterEntry[] {
  return chapters
    .filter((c) => c.prev5 === 0 && c.recent5 >= 2)
    .sort((a, b) => b.recent5 - a.recent5 || a.id - b.id);
}

/** 把連續年份壓縮成區間字樣，例 [107, 108, 109, 110, 111] → "107–111" */
export function formatYearSpans(years: readonly number[]): string {
  if (years.length === 0) return "";
  const sorted = [...years].sort((a, b) => a - b);
  const spans: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    if (cur === prev + 1) {
      prev = cur;
    } else {
      spans.push(start === prev ? `${start}` : `${start}–${prev}`);
      start = cur;
      prev = cur;
    }
  }
  spans.push(start === prev ? `${start}` : `${start}–${prev}`);
  return spans.join("、");
}

/** 依各年梯次資訊組合頁尾註記（標出補考與梯次數不同的年份） */
export function summarizeYearSittings(yearDetails: readonly TrendsYearInfo[]): {
  makeupNotes: string[];
  sittingGroups: { count: number; yearsText: string }[];
  hasVariablePerYearTotals: boolean;
} {
  const makeupNotes = yearDetails
    .filter((d) => d.hasMakeup)
    .map(
      (d) =>
        `${d.year} 年含補考共 ${d.sittings.length} 梯次（${d.sittings.map(formatSittingShort).join("、")}）`,
    );

  const byCount = new Map<number, number[]>();
  for (const d of yearDetails) {
    if (d.hasMakeup) continue;
    const count = d.sittings.length;
    const list = byCount.get(count) ?? [];
    list.push(d.year);
    byCount.set(count, list);
  }
  const sittingGroups = [...byCount.entries()]
    .sort((a, b) => (a[1][0] ?? 0) - (b[1][0] ?? 0))
    .map(([count, yrs]) => ({
      count,
      yearsText: formatYearSpans(yrs),
    }));

  const uniqueTotals = new Set(yearDetails.map((d) => d.totalQuestions).filter((n) => n > 0));
  return {
    makeupNotes,
    sittingGroups,
    hasVariablePerYearTotals: uniqueTotals.size > 1,
  };
}

function makeRangeIndices(start: number, endExclusive: number): number[] {
  const out: number[] = [];
  for (let i = Math.max(0, start); i < endExclusive; i++) {
    out.push(i);
  }
  return out;
}

function sumAt(values: readonly number[], indices: readonly number[]): number {
  let total = 0;
  for (const idx of indices) {
    total += values[idx] ?? 0;
  }
  return total;
}

function pairBounds(years: readonly number[], indices: readonly number[]): [number, number] {
  if (indices.length === 0 || years.length === 0) return [0, 0];
  const first = years[indices[0]] ?? years[0];
  const last = years[indices[indices.length - 1]] ?? years[years.length - 1];
  return [first, last];
}

/** 依 tenYears 動態推導三種年份區間與對應的前後期比較基準（不寫死年份） */
export function resolveTrendsRange(
  tenYears: readonly number[],
  range: TrendsRangeKey,
): TrendsRangeInfo {
  const n = tenYears.length;
  const span = range === "3y" ? Math.min(3, n) : range === "5y" ? Math.min(5, n) : n;
  const indices = makeRangeIndices(n - span, n);
  const years = indices.map((i) => tenYears[i]);
  const [rangeStart, rangeEnd] = pairBounds(tenYears, indices);

  const compareSpan: 3 | 5 = range === "3y" ? 3 : 5;
  const recentLen = Math.min(compareSpan, n);
  const recentIndices = makeRangeIndices(n - recentLen, n);
  const prevEnd = Math.max(0, n - recentLen);
  const prevStart = Math.max(0, prevEnd - compareSpan);
  const prevIndices = makeRangeIndices(prevStart, prevEnd);

  const recentYears = pairBounds(tenYears, recentIndices);
  const prevYears = pairBounds(tenYears, prevIndices);

  const shortLabel = range === "3y" ? "近 3 年" : range === "5y" ? "近 5 年" : `近 ${span} 年`;
  const label =
    years.length > 0 ? `${shortLabel}（${rangeStart}–${rangeEnd}）` : shortLabel;
  const compareLabel =
    prevIndices.length > 0 && recentIndices.length > 0
      ? `近 ${compareSpan} 年（${recentYears[0]}–${recentYears[1]}）vs 前 ${compareSpan} 年（${prevYears[0]}–${prevYears[1]}）`
      : `近 ${compareSpan} 年`;

  return {
    range,
    years,
    indices,
    spanYears: years.length,
    label,
    shortLabel,
    compareSpan,
    recentIndices,
    prevIndices,
    recentYears,
    prevYears,
    compareLabel,
  };
}

/** 計算各科在選定年份區間的題數、佔全考卷總題數百分比與前後期比較 */
export function computeSubjectRangeMetrics(
  data: ExamTrendsData,
  range: TrendsRangeKey,
): ComputedSubjectMetric[] {
  const info = resolveTrendsRange(data.tenYears, range);
  const yearTotals = data.yearDetails.map((d) => d.totalQuestions);
  const rangeYearTotals = info.indices.map((i) => yearTotals[i] ?? 0);
  const rangeTotalQuestions = rangeYearTotals.reduce((a, b) => a + b, 0);
  const recentAllTotal = sumAt(yearTotals, info.recentIndices);
  const prevAllTotal = sumAt(yearTotals, info.prevIndices);

  return data.subjects.map((subject) => {
    const rangeCounts = info.indices.map((i) => subject.byYear[i] ?? 0);
    const rangeShares = rangeCounts.map((cnt, k) => calcSharePct(cnt, rangeYearTotals[k] ?? 0));
    const rangeCount = rangeCounts.reduce((a, b) => a + b, 0);
    const rangeShare = calcSharePct(rangeCount, rangeTotalQuestions);

    const recentCount = sumAt(subject.byYear, info.recentIndices);
    const prevCount = sumAt(subject.byYear, info.prevIndices);
    const diffCount = recentCount - prevCount;
    const recentShare = calcSharePct(recentCount, recentAllTotal);
    const prevShare = calcSharePct(prevCount, prevAllTotal);
    const deltaPp = recentShare - prevShare;
    const pctCount = prevCount > 0 ? diffCount / prevCount : null;

    return {
      subject,
      rangeCounts,
      rangeYearTotals,
      rangeShares,
      rangeCount,
      rangeTotalQuestions,
      rangeShare,
      recentCount,
      prevCount,
      diffCount,
      recentShare,
      prevShare,
      deltaPp,
      pctCount,
    };
  });
}

/** 計算各章在選定年份區間的題數、佔所屬科目總題數百分比與前後期比較 */
export function computeChapterRangeMetrics(
  data: ExamTrendsData,
  range: TrendsRangeKey,
): ComputedChapterMetric[] {
  const info = resolveTrendsRange(data.tenYears, range);
  const subjectMap = new Map(data.subjects.map((s) => [s.id, s]));

  return data.chapters.map((chapter) => {
    const subj = subjectMap.get(chapter.subjectId);
    const subjByYear = subj?.byYear ?? [];

    const rangeCounts = info.indices.map((i) => chapter.byYear[i] ?? 0);
    const rangeSubjectTotals = info.indices.map((i) => subjByYear[i] ?? 0);
    const rangeShares = rangeCounts.map((cnt, k) => calcSharePct(cnt, rangeSubjectTotals[k] ?? 0));
    const rangeCount = rangeCounts.reduce((a, b) => a + b, 0);
    const rangeSubjectTotal = rangeSubjectTotals.reduce((a, b) => a + b, 0);
    const rangeShare = calcSharePct(rangeCount, rangeSubjectTotal);

    const recentCount = sumAt(chapter.byYear, info.recentIndices);
    const prevCount = sumAt(chapter.byYear, info.prevIndices);
    const diffCount = recentCount - prevCount;
    const recentSubjectTotal = sumAt(subjByYear, info.recentIndices);
    const prevSubjectTotal = sumAt(subjByYear, info.prevIndices);
    const recentShare = calcSharePct(recentCount, recentSubjectTotal);
    const prevShare = calcSharePct(prevCount, prevSubjectTotal);
    const deltaPp = recentShare - prevShare;
    const pctCount = prevCount > 0 ? diffCount / prevCount : null;

    return {
      chapter,
      rangeCounts,
      rangeSubjectTotals,
      rangeShares,
      rangeCount,
      rangeSubjectTotal,
      rangeShare,
      recentCount,
      prevCount,
      diffCount,
      recentSubjectTotal,
      prevSubjectTotal,
      recentShare,
      prevShare,
      deltaPp,
      pctCount,
    };
  });
}

/** 區間章節熱度圖排序：區間高頻、近期升溫、章節順序 */
export function sortRangeHeatmapChapters(
  chapters: readonly ComputedChapterMetric[],
  sortBy: HeatmapRangeSortKey,
  metric: TrendsMetricMode,
): ComputedChapterMetric[] {
  const copy = [...chapters];
  if (sortBy === "order") {
    return copy.sort(
      (a, b) => a.chapter.orderIndex - b.chapter.orderIndex || a.chapter.id - b.chapter.id,
    );
  }
  if (sortBy === "freq") {
    if (metric === "share") {
      return copy.sort(
        (a, b) =>
          b.rangeShare - a.rangeShare ||
          b.rangeCount - a.rangeCount ||
          a.chapter.orderIndex - b.chapter.orderIndex ||
          a.chapter.id - b.chapter.id,
      );
    }
    return copy.sort(
      (a, b) =>
        b.rangeCount - a.rangeCount ||
        a.chapter.orderIndex - b.chapter.orderIndex ||
        a.chapter.id - b.chapter.id,
    );
  }
  // sortBy === "trend"
  if (metric === "share") {
    return copy.sort(
      (a, b) =>
        b.deltaPp - a.deltaPp ||
        b.recentShare - a.recentShare ||
        b.diffCount - a.diffCount ||
        a.chapter.orderIndex - b.chapter.orderIndex ||
        a.chapter.id - b.chapter.id,
    );
  }
  return copy.sort(
    (a, b) =>
      b.diffCount - a.diffCount ||
      b.recentCount - a.recentCount ||
      a.chapter.orderIndex - b.chapter.orderIndex ||
      a.chapter.id - b.chapter.id,
  );
}

/** 全站章節升溫／降溫排行（支援佔比百分點與題數兩種模式，對應選定區間的比較基準） */
export function rankRangeTrendChapters(
  chapters: readonly ComputedChapterMetric[],
  direction: "rising" | "falling",
  metric: TrendsMetricMode,
  limit = 10,
): ComputedChapterMetric[] {
  if (metric === "share") {
    if (direction === "rising") {
      return chapters
        .filter((c) => c.deltaPp > 0)
        .sort(
          (a, b) =>
            b.deltaPp - a.deltaPp ||
            b.recentShare - a.recentShare ||
            b.diffCount - a.diffCount ||
            a.chapter.id - b.chapter.id,
        )
        .slice(0, limit);
    }
    return chapters
      .filter((c) => c.deltaPp < 0)
      .sort(
        (a, b) =>
          a.deltaPp - b.deltaPp ||
          b.prevShare - a.prevShare ||
          a.diffCount - b.diffCount ||
          a.chapter.id - b.chapter.id,
      )
      .slice(0, limit);
  }

  if (direction === "rising") {
    return chapters
      .filter((c) => c.diffCount > 0)
      .sort(
        (a, b) =>
          b.diffCount - a.diffCount ||
          b.recentCount - a.recentCount ||
          a.chapter.id - b.chapter.id,
      )
      .slice(0, limit);
  }
  return chapters
    .filter((c) => c.diffCount < 0)
    .sort(
      (a, b) =>
        a.diffCount - b.diffCount ||
        b.prevCount - a.prevCount ||
        a.chapter.id - b.chapter.id,
    )
    .slice(0, limit);
}

export type StrategyQuadrantKey = "priority" | "core" | "rising" | "low";

export interface SubjectConcentration {
  subject: TrendsSubjectEntry;
  chapterCount: number;
  rangeTotal: number;
  top3Count: number;
  top3Share: number;
  top5Count: number;
  top5Share: number;
  /** 選定區間內每年皆至少出 1 題的章數 */
  everyYearCount: number;
}

export interface SubjectQuadrantResult {
  /** 本科各章在選定區間的平均佔比（0–100） */
  avgShare: number;
  /** 優先衝刺：高佔比（> 平均）＋升溫（deltaPp > 0） */
  priority: ComputedChapterMetric[];
  /** 穩定基本盤：高佔比（> 平均）＋持平或微降（deltaPp ≤ 0） */
  core: ComputedChapterMetric[];
  /** 升溫黑馬：中低佔比（≤ 平均）＋升溫（deltaPp > 0） */
  rising: ComputedChapterMetric[];
  /** 低頻放後面：中低佔比（≤ 平均）＋持平／降溫（deltaPp ≤ 0） */
  low: ComputedChapterMetric[];
}

const FLOAT_EPS = 1e-9;

/**
 * 計算各科核心集中度（80/20）：
 * - 前 3 章／前 5 章涵蓋本科選定區間考題比例
 * - 選定區間內每年皆至少出 1 題（年年必考）的章數
 * - 依前 3 章涵蓋率由高到低排序，方便辨識適合集中攻大章或較分散的科目
 */
export function computeSubjectConcentration(
  subjects: readonly TrendsSubjectEntry[],
  chapterMetrics: readonly ComputedChapterMetric[],
): SubjectConcentration[] {
  const bySubject = new Map<string, ComputedChapterMetric[]>();
  for (const m of chapterMetrics) {
    const list = bySubject.get(m.chapter.subjectId);
    if (list) {
      list.push(m);
    } else {
      bySubject.set(m.chapter.subjectId, [m]);
    }
  }

  return subjects
    .map((subject) => {
      const chs = bySubject.get(subject.id) ?? [];
      const sorted = [...chs].sort(
        (a, b) =>
          b.rangeCount - a.rangeCount ||
          b.rangeShare - a.rangeShare ||
          a.chapter.orderIndex - b.chapter.orderIndex ||
          a.chapter.id - b.chapter.id,
      );
      const rangeTotal = sorted.reduce((acc, m) => acc + m.rangeCount, 0);
      const top3Count = sorted.slice(0, 3).reduce((acc, m) => acc + m.rangeCount, 0);
      const top5Count = sorted.slice(0, 5).reduce((acc, m) => acc + m.rangeCount, 0);
      const everyYearCount = sorted.filter(
        (m) => m.rangeCounts.length > 0 && m.rangeCounts.every((c) => c > 0),
      ).length;

      return {
        subject,
        chapterCount: sorted.length,
        rangeTotal,
        top3Count,
        top3Share: calcSharePct(top3Count, rangeTotal),
        top5Count,
        top5Share: calcSharePct(top5Count, rangeTotal),
        everyYearCount,
      };
    })
    .sort(
      (a, b) =>
        b.top3Share - a.top3Share ||
        b.top5Share - a.top5Share ||
        a.subject.orderIndex - b.subject.orderIndex,
    );
}

/**
 * 單科章節四象限分類（依區間佔比是否高於本科平均 × 近期佔比是否升溫）：
 * - 優先衝刺：rangeShare > avgShare 且 deltaPp > 0
 * - 穩定基本盤：rangeShare > avgShare 且 deltaPp ≤ 0
 * - 升溫黑馬：rangeShare ≤ avgShare 且 deltaPp > 0
 * - 低頻放後面：rangeShare ≤ avgShare 且 deltaPp ≤ 0
 */
export function classifySubjectQuadrants(
  subjectChapters: readonly ComputedChapterMetric[],
): SubjectQuadrantResult {
  if (subjectChapters.length === 0) {
    return { avgShare: 0, priority: [], core: [], rising: [], low: [] };
  }

  const shareSum = subjectChapters.reduce((acc, m) => acc + m.rangeShare, 0);
  const avgShare = shareSum / subjectChapters.length;

  const priority: ComputedChapterMetric[] = [];
  const core: ComputedChapterMetric[] = [];
  const rising: ComputedChapterMetric[] = [];
  const low: ComputedChapterMetric[] = [];

  for (const m of subjectChapters) {
    const isHighShare = m.rangeShare > avgShare + FLOAT_EPS;
    const isRising = m.deltaPp > FLOAT_EPS;
    if (isHighShare && isRising) {
      priority.push(m);
    } else if (isHighShare) {
      core.push(m);
    } else if (isRising) {
      rising.push(m);
    } else {
      low.push(m);
    }
  }

  const byShareDesc = (a: ComputedChapterMetric, b: ComputedChapterMetric) =>
    b.rangeShare - a.rangeShare ||
    b.deltaPp - a.deltaPp ||
    a.chapter.orderIndex - b.chapter.orderIndex ||
    a.chapter.id - b.chapter.id;

  const byMomentumDesc = (a: ComputedChapterMetric, b: ComputedChapterMetric) =>
    b.deltaPp - a.deltaPp ||
    b.rangeShare - a.rangeShare ||
    a.chapter.orderIndex - b.chapter.orderIndex ||
    a.chapter.id - b.chapter.id;

  priority.sort(byShareDesc);
  core.sort(byShareDesc);
  rising.sort(byMomentumDesc);
  low.sort(byShareDesc);

  return { avgShare, priority, core, rising, low };
}

