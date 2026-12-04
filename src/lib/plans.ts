// 國考目標（D-2，docs/specs/d-line-plan.md、study-modes.md 第二、四節）。
// 純函式與型別，server／client 共用，不 import server-only 模組。

import { ALL_SITTINGS, recentYearsRange } from "./global-scope";
import { isValidSittingKey, matchesSittingKey, type SittingFilter } from "./sitting-filter";
import { EXAM_GROUP_ORDER, type ExamGroupId } from "./subject-groups";
import type { QuizIndex } from "./quiz-index";

export type PlanKind = "national" | "school";
export type PlanStatus = "active" | "archived";

export interface NationalPlanScope {
  /** 梯次起點（含）；null＝不限 */
  from: string | null;
  /** 梯次終點（含）；null＝不限 */
  to: string | null;
  /** 包含的考科代碼（五考科子集，至少 1 科） */
  groups: ExamGroupId[];
}

export interface UserPlan {
  id: string;
  kind: PlanKind;
  title: string;
  /** YYYY-MM-DD；未設定為 null */
  examDate: string | null;
  scope: NationalPlanScope;
  status: PlanStatus;
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_NATIONAL_PLAN_TITLE = "護理師國考";

const GROUP_SET = new Set<string>(EXAM_GROUP_ORDER);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const QUESTION_ID_RE = /^(\d{3}-\d)(_makeup)?_([A-Z]{2})_\d{1,3}$/;

/** 預設國考範圍：最近 5 年、5 科全選 */
export function defaultNationalScope(sittings: readonly string[] = ALL_SITTINGS): NationalPlanScope {
  const recent = recentYearsRange(sittings, 5);
  return {
    from: recent?.from ?? null,
    to: recent?.to ?? null,
    groups: [...EXAM_GROUP_ORDER],
  };
}

/** 驗證 YYYY-MM-DD 是否為真實存在的日期 */
export function isValidIsoDate(raw: string): boolean {
  if (!DATE_RE.test(raw)) return false;
  const [y, m, d] = raw.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** 正規化國考範圍（起訖順序、有效梯次鍵、固定五考科順序） */
export function normalizeNationalScope(raw: unknown): NationalPlanScope {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  let from = typeof obj.from === "string" && isValidSittingKey(obj.from) ? obj.from : null;
  let to = typeof obj.to === "string" && isValidSittingKey(obj.to) ? obj.to : null;
  if (from && to && from > to) [from, to] = [to, from];

  const rawGroups = Array.isArray(obj.groups) ? obj.groups : [];
  const chosen = new Set(rawGroups.filter((g): g is ExamGroupId => typeof g === "string" && GROUP_SET.has(g)));
  const groups = EXAM_GROUP_ORDER.filter((g) => chosen.has(g));
  return { from, to, groups };
}

/** 把資料庫 user_plans 的一列轉成前端型別 */
export function parseUserPlanRow(row: {
  id: string;
  kind: string;
  title: string;
  exam_date: string | null;
  scope: unknown;
  status: string;
  created_at: string;
  updated_at: string;
}): UserPlan {
  return {
    id: row.id,
    kind: row.kind === "school" ? "school" : "national",
    title: row.title || DEFAULT_NATIONAL_PLAN_TITLE,
    examDate: row.exam_date,
    scope: normalizeNationalScope(row.scope),
    status: row.status === "archived" ? "archived" : "active",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** 從題目 ID 抽出梯次鍵、考科代碼、考卷鍵（最後一個 _ 之前，同 user_paper_state.paper） */
export function parseQuestionIdMeta(
  questionId: string,
): { sitting: string; group: ExamGroupId; paper: string } | null {
  const m = QUESTION_ID_RE.exec(questionId);
  if (!m) return null;
  const group = m[3];
  if (!GROUP_SET.has(group)) return null;
  const sitting = m[2] ? `${m[1]}m` : m[1];
  const lastUnderscore = questionId.lastIndexOf("_");
  return {
    sitting,
    group: group as ExamGroupId,
    paper: questionId.slice(0, lastUnderscore),
  };
}

/** 判斷單一題目 ID 是否落在國考目標範圍內 */
export function matchesNationalScopeId(questionId: string, scope: NationalPlanScope): boolean {
  if (scope.groups.length === 0) return false;
  const meta = parseQuestionIdMeta(questionId);
  if (!meta) return false;
  if (!scope.groups.includes(meta.group)) return false;
  const filter: SittingFilter = { from: scope.from, to: scope.to };
  return matchesSittingKey(meta.sitting, filter);
}

export interface NationalPlanCounts {
  /** 範圍內主章題數（去重） */
  questionCount: number;
  /** 範圍內考卷數（梯次 × 考科） */
  paperCount: number;
}

export interface NationalPlanProgress extends NationalPlanCounts {
  /** 範圍內已作答過的不重複題數（只看 answeredIds 交集） */
  answeredCount: number;
}

/** 從 public/quiz-index.json 計算國考目標範圍內的題數與卷數（不查 Supabase） */
export function countNationalPlanScope(
  index: QuizIndex,
  scope: NationalPlanScope,
): NationalPlanCounts {
  if (scope.groups.length === 0) return { questionCount: 0, paperCount: 0 };
  const groupSet = new Set<ExamGroupId>(scope.groups);
  const filter: SittingFilter = { from: scope.from, to: scope.to };
  const seen = new Set<string>();
  const papers = new Set<string>();

  for (const rows of Object.values(index.subjects)) {
    for (const [id] of rows) {
      if (seen.has(id)) continue;
      const meta = parseQuestionIdMeta(id);
      if (!meta || !groupSet.has(meta.group)) continue;
      if (!matchesSittingKey(meta.sitting, filter)) continue;
      seen.add(id);
      papers.add(meta.paper);
    }
  }
  return { questionCount: seen.size, paperCount: papers.size };
}

/**
 * 計算國考目標進度（決定 E1）：
 * 只用 answer-state.ts 的 answeredIds（不重複題數）與 quiz-index.json 交集計算。
 */
export function computeNationalPlanProgress(
  index: QuizIndex,
  scope: NationalPlanScope,
  answered: Iterable<string>,
): NationalPlanProgress {
  if (scope.groups.length === 0) {
    return { answeredCount: 0, questionCount: 0, paperCount: 0 };
  }
  const answeredSet = new Set(answered);
  const groupSet = new Set<ExamGroupId>(scope.groups);
  const filter: SittingFilter = { from: scope.from, to: scope.to };
  const seen = new Set<string>();
  const papers = new Set<string>();
  let answeredCount = 0;

  for (const rows of Object.values(index.subjects)) {
    for (const [id] of rows) {
      if (seen.has(id)) continue;
      const meta = parseQuestionIdMeta(id);
      if (!meta || !groupSet.has(meta.group)) continue;
      if (!matchesSittingKey(meta.sitting, filter)) continue;
      seen.add(id);
      papers.add(meta.paper);
      if (answeredSet.has(id)) answeredCount++;
    }
  }
  return {
    answeredCount,
    questionCount: seen.size,
    paperCount: papers.size,
  };
}

/** 首頁「繼續」按鈕在 D-3 之前的去處：帶上目標範圍的刷題頁 */
export function planContinueHref(scope: NationalPlanScope): string {
  const qs = new URLSearchParams();
  if (scope.from) qs.set("from", scope.from);
  if (scope.to) qs.set("to", scope.to);
  return qs.size > 0 ? `/quiz?${qs}` : "/quiz";
}
