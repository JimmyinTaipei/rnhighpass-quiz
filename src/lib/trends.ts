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

export type TrendsReader = <T>(base: string, rel: string) => Promise<T | null>;

/** 讀取靜態建置期彙總檔 public/content-data/trends.json（不查 Supabase） */
export async function loadExamTrends(
  reader: TrendsReader = readPublicData,
): Promise<ExamTrendsData | null> {
  return reader<ExamTrendsData>("/content-data/", "trends.json");
}

/** 依當科最大單年題數把題數對應到 0–4 五階熱度 */
export function heatLevel(count: number, maxCount: number): HeatLevel {
  if (count <= 0 || maxCount <= 0) return 0;
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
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

