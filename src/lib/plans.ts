// 國考目標（D-2／D-3，docs/specs/d-line-plan.md、study-modes.md 第二、四節）。
// 純函式與型別，server／client 共用，不 import server-only 模組。

import type { QuestionState } from "./answer-state";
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
const SITTING_KEY_RE = /^(\d{3}-\d)(m)?$/;
const MOCK_SLUG_RE = /^(\d{3}-\d)(-makeup)?$/;
const PAPER_KEY_RE = /^(\d{3}-\d)(_makeup)?_([A-Z]{2})$/;
const QUESTION_ID_RE = /^(\d{3}-\d)(_makeup)?_([A-Z]{2})_(\d{1,3})$/;

export function isExamGroupId(v: string): v is ExamGroupId {
  return GROUP_SET.has(v);
}

// ===== 梯次／考卷三種寫法互轉 =====
// 1. sittingKey（quiz-index.json、/quiz/paper/[paper]/[group]）：'115-3'、'106-2m'
// 2. mockSlug（/mock-exam/[paper]/[group]，mock-exam/labels.ts）：'115-3'、'106-2-makeup'
// 3. user_paper_state.paper（題號最後一個 _ 之前）：'115-3_BM'、'106-2_makeup_BM'

/** 解析 sittingKey（'106-2m' → { sitting: '106-2', isMakeup: true }） */
export function parseSittingKey(
  sittingKey: string,
): { sitting: string; isMakeup: boolean } | null {
  const m = SITTING_KEY_RE.exec(sittingKey);
  if (!m) return null;
  return { sitting: m[1], isMakeup: Boolean(m[2]) };
}

/** sittingKey → mock-exam 的 paperSlug（'106-2m' → '106-2-makeup'） */
export function sittingKeyToMockSlug(sittingKey: string): string {
  const parsed = parseSittingKey(sittingKey);
  if (!parsed) return sittingKey;
  return parsed.isMakeup ? `${parsed.sitting}-makeup` : parsed.sitting;
}

/** mock-exam 的 paperSlug → sittingKey（'106-2-makeup' → '106-2m'） */
export function mockSlugToSittingKey(slug: string): string | null {
  const m = MOCK_SLUG_RE.exec(slug);
  if (!m) return null;
  return m[2] ? `${m[1]}m` : m[1];
}

/** (sittingKey, group) → user_paper_state.paper（'106-2m', 'BM' → '106-2_makeup_BM'） */
export function paperKeyFromSittingGroup(sittingKey: string, group: ExamGroupId): string {
  const parsed = parseSittingKey(sittingKey);
  if (!parsed) return `${sittingKey}_${group}`;
  return parsed.isMakeup ? `${parsed.sitting}_makeup_${group}` : `${parsed.sitting}_${group}`;
}

export interface ParsedPaperKey {
  /** user_paper_state.paper，如 '106-2_makeup_BM' */
  paper: string;
  /** sittingKey（quiz-index／/quiz/paper），如 '106-2m' */
  sitting: string;
  /** 資料庫 exam_sitting，如 '106-2' */
  baseSitting: string;
  isMakeup: boolean;
  /** mock-exam 網址 slug，如 '106-2-makeup' */
  mockSlug: string;
  group: ExamGroupId;
}

/** user_paper_state.paper → 三種寫法結構（無效回 null） */
export function parsePaperKey(paper: string): ParsedPaperKey | null {
  const m = PAPER_KEY_RE.exec(paper);
  if (!m || !GROUP_SET.has(m[3])) return null;
  const isMakeup = Boolean(m[2]);
  return {
    paper,
    sitting: isMakeup ? `${m[1]}m` : m[1],
    baseSitting: m[1],
    isMakeup,
    mockSlug: isMakeup ? `${m[1]}-makeup` : m[1],
    group: m[3] as ExamGroupId,
  };
}

/** 「整卷模擬」網址：/mock-exam/[paper]/[group]（使用 mockSlug） */
export function mockExamPaperHref(sittingKey: string, group: ExamGroupId): string {
  return `/mock-exam/${encodeURIComponent(sittingKeyToMockSlug(sittingKey))}/${group}`;
}

/** 「只做還沒做的題」網址：/quiz/paper/[paper]/[group]（使用 sittingKey） */
export function paperUnansweredQuizHref(sittingKey: string, group: ExamGroupId): string {
  return `/quiz/paper/${encodeURIComponent(sittingKey)}/${group}`;
}

/** 「歷年考題瀏覽」網址：/exams/[paper]/[group]（使用 sittingKey） */
export function examPaperBrowseHref(sittingKey: string, group: ExamGroupId): string {
  return `/exams/${encodeURIComponent(sittingKey)}/${group}`;
}

/** 解析路由參數為 sittingKey（支援 '115-3'、'106-2m' 與 mockSlug '106-2-makeup'） */
export function resolveSittingKeyParam(raw: string): string | null {
  if (isValidSittingKey(raw)) return raw;
  return mockSlugToSittingKey(raw);
}

/** 從靜態考卷清單（meta.json exam_papers）與選填已作答題號，組出 PaperGrid 所需的梯次與格資料 */
export function buildPaperGridData(
  papers: readonly {
    sitting: string;
    isMakeup: boolean;
    groupId: string;
    questionCount: number;
  }[],
  answeredQuestionIds?: Iterable<string>,
): {
  sittingsDesc: string[];
  cells: Record<string, { answered: number; total: number }>;
} {
  const answeredByPaper = new Map<string, Set<string>>();
  if (answeredQuestionIds) {
    for (const qid of answeredQuestionIds) {
      const meta = parseQuestionIdMeta(qid);
      if (!meta) continue;
      let set = answeredByPaper.get(meta.paper);
      if (!set) {
        set = new Set<string>();
        answeredByPaper.set(meta.paper, set);
      }
      set.add(qid);
    }
  }

  const sittingSet = new Set<string>();
  const cells: Record<string, { answered: number; total: number }> = {};

  for (const p of papers) {
    if (!isExamGroupId(p.groupId)) continue;
    const sitting = p.isMakeup ? `${p.sitting}m` : p.sitting;
    sittingSet.add(sitting);
    const paperKey = paperKeyFromSittingGroup(sitting, p.groupId);
    const answered = Math.min(p.questionCount, answeredByPaper.get(paperKey)?.size ?? 0);
    cells[paperKey] = {
      answered,
      total: p.questionCount,
    };
  }

  const sittingsDesc = [...sittingSet].sort((a, b) => b.localeCompare(a));
  return { sittingsDesc, cells };
}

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

/** 從 public/quiz-index.json 取出單張考卷的全部題號（依題號由小到大排序、去重） */
export function questionIdsForPaper(
  index: QuizIndex,
  sittingKey: string,
  group: ExamGroupId,
): string[] {
  const targetPaper = paperKeyFromSittingGroup(sittingKey, group);
  const seen = new Set<string>();
  for (const rows of Object.values(index.subjects)) {
    for (const [id] of rows) {
      if (seen.has(id)) continue;
      const meta = parseQuestionIdMeta(id);
      if (meta && meta.paper === targetPaper) seen.add(id);
    }
  }
  return [...seen].sort((a, b) => {
    const na = Number(a.slice(a.lastIndexOf("_") + 1));
    const nb = Number(b.slice(b.lastIndexOf("_") + 1));
    return na - nb || a.localeCompare(b);
  });
}

// ===== D-3：目標頁進度、考卷方格、繼續去處 =====

/** server → client 傳遞用的精簡作答狀態（只含進度、正確率與最近作答日所需欄位） */
export type CompactAnswerEntry = readonly [
  questionId: string,
  lastCorrect: 0 | 1,
  lastDay: number,
];

export interface PlanAnswerRecord {
  questionId: string;
  lastCorrect: boolean;
  lastDay: number;
}

export function toCompactAnswerEntries(
  states: readonly Pick<QuestionState, "questionId" | "lastCorrect" | "lastDay">[],
): CompactAnswerEntry[] {
  return states.map((s) => [s.questionId, s.lastCorrect ? 1 : 0, s.lastDay] as const);
}

export function fromCompactAnswerEntries(
  entries: readonly CompactAnswerEntry[],
): PlanAnswerRecord[] {
  return entries.map(([questionId, ok, lastDay]) => ({
    questionId,
    lastCorrect: ok === 1,
    lastDay,
  }));
}

export interface PaperStats {
  /** user_paper_state.paper，如 '115-3_BM'、'106-2_makeup_BM' */
  paper: string;
  /** quiz-index 梯次鍵，如 '115-3'、'106-2m' */
  sitting: string;
  group: ExamGroupId;
  total: number;
  answered: number;
  /** 最近一次答對的題數（只算有作答的題） */
  correct: number;
  /** 這張考卷最近一次作答的台北日序號（無作答為 0） */
  lastDay: number;
  /** 是否落在目標範圍內（梯次與考科皆符合） */
  inScope: boolean;
}

export interface GroupProgress {
  group: ExamGroupId;
  /** 這個考科是否在目標範圍內 */
  inScope: boolean;
  /** 目標梯次區間內的總題數 */
  total: number;
  /** 目標梯次區間內已作答題數（去重） */
  answered: number;
  /** 目標梯次區間內最近一次答對題數 */
  correct: number;
  /** 正確率百分比（0–100，只算有作答的題；0 題作答時為 null） */
  accuracy: number | null;
  paperCount: number;
}

export interface NationalPlanOverallProgress extends NationalPlanProgress {
  correctCount: number;
  accuracy: number | null;
}

export interface NationalPlanAnalytics {
  /** 全題庫梯次（新到舊） */
  sittingsDesc: string[];
  /** 落在目標梯次區間內的梯次（新到舊） */
  inScopeSittings: string[];
  /** key = user_paper_state.paper（paperKeyFromSittingGroup） */
  papers: Record<string, PaperStats>;
  /** 固定 5 考科順序 */
  groups: GroupProgress[];
  /** 目標範圍內總進度（梯次與考科皆符合，與決定 E1 一致） */
  overall: NationalPlanOverallProgress;
}

export interface ContinuePaperTarget {
  paper: string;
  sitting: string;
  group: ExamGroupId;
  answered: number;
  total: number;
  unanswered: number;
  reason: "recent_incomplete" | "newest_lowest";
}

const GROUP_RANK: Record<ExamGroupId, number> = {
  BM: 0,
  FA: 1,
  MS: 2,
  OP: 3,
  PC: 4,
};

/**
 * 一次掃過 quiz-index.json 與作答狀態，算出：
 * - 全部考卷方格（含範圍外梯次，供展開瀏覽與作答）
 * - 5 考科進度與正確率（最近一次答對比例，只算有作答的題）
 * - 目標範圍內總進度
 */
export function computeNationalPlanAnalytics(
  index: QuizIndex,
  scope: NationalPlanScope,
  records: readonly PlanAnswerRecord[],
): NationalPlanAnalytics {
  const answerById = new Map<string, PlanAnswerRecord>();
  for (const r of records) {
    const prev = answerById.get(r.questionId);
    if (!prev || r.lastDay >= prev.lastDay) answerById.set(r.questionId, r);
  }

  const groupSet = new Set<ExamGroupId>(scope.groups);
  const filter: SittingFilter = { from: scope.from, to: scope.to };
  const sittingsDesc = [...new Set(index.sittings)].sort((a, b) => b.localeCompare(a));
  const inScopeSittings = sittingsDesc.filter((s) => matchesSittingKey(s, filter));

  const seenQuestions = new Set<string>();
  const papers: Record<string, PaperStats> = {};

  for (const rows of Object.values(index.subjects)) {
    for (const [id] of rows) {
      if (seenQuestions.has(id)) continue;
      const meta = parseQuestionIdMeta(id);
      if (!meta) continue;
      seenQuestions.add(id);

      let cell = papers[meta.paper];
      if (!cell) {
        const inSitting = matchesSittingKey(meta.sitting, filter);
        cell = {
          paper: meta.paper,
          sitting: meta.sitting,
          group: meta.group,
          total: 0,
          answered: 0,
          correct: 0,
          lastDay: 0,
          inScope: inSitting && groupSet.has(meta.group),
        };
        papers[meta.paper] = cell;
      }

      cell.total++;
      const ans = answerById.get(id);
      if (ans) {
        cell.answered++;
        if (ans.lastCorrect) cell.correct++;
        if (ans.lastDay > cell.lastDay) cell.lastDay = ans.lastDay;
      }
    }
  }

  const groupBuckets = new Map<
    ExamGroupId,
    { total: number; answered: number; correct: number; paperCount: number }
  >();
  for (const g of EXAM_GROUP_ORDER) {
    groupBuckets.set(g, { total: 0, answered: 0, correct: 0, paperCount: 0 });
  }

  let overallTotal = 0;
  let overallAnswered = 0;
  let overallCorrect = 0;
  let overallPapers = 0;

  for (const cell of Object.values(papers)) {
    if (matchesSittingKey(cell.sitting, filter)) {
      const b = groupBuckets.get(cell.group)!;
      b.total += cell.total;
      b.answered += cell.answered;
      b.correct += cell.correct;
      if (cell.total > 0) b.paperCount++;
    }
    if (cell.inScope) {
      overallTotal += cell.total;
      overallAnswered += cell.answered;
      overallCorrect += cell.correct;
      if (cell.total > 0) overallPapers++;
    }
  }

  const groups: GroupProgress[] = EXAM_GROUP_ORDER.map((group) => {
    const b = groupBuckets.get(group)!;
    return {
      group,
      inScope: groupSet.has(group),
      total: b.total,
      answered: b.answered,
      correct: b.correct,
      accuracy: b.answered > 0 ? Math.round((b.correct / b.answered) * 100) : null,
      paperCount: b.paperCount,
    };
  });

  return {
    sittingsDesc,
    inScopeSittings,
    papers,
    groups,
    overall: {
      answeredCount: overallAnswered,
      questionCount: overallTotal,
      paperCount: overallPapers,
      correctCount: overallCorrect,
      accuracy: overallAnswered > 0 ? Math.round((overallCorrect / overallAnswered) * 100) : null,
    },
  };
}

/**
 * 「繼續」去處（首頁卡片與 /plan 共用）：
 * 1. 上次沒做完的那一卷（user_paper_state 裡最近作答日、在範圍內且還沒做完的卷；不依賴未建表的 user_last_visit）
 * 2. 範圍內最新、完成度最低的一卷
 * 3. 若範圍內全部考卷都已完成則回 null
 */
export function pickContinuePaper(analytics: NationalPlanAnalytics): ContinuePaperTarget | null {
  const incomplete = Object.values(analytics.papers).filter(
    (p) => p.inScope && p.total > 0 && p.answered < p.total,
  );
  if (incomplete.length === 0) return null;

  const started = incomplete.filter((p) => p.answered > 0);
  if (started.length > 0) {
    started.sort(
      (a, b) =>
        b.lastDay - a.lastDay ||
        b.sitting.localeCompare(a.sitting) ||
        a.answered / a.total - b.answered / b.total ||
        GROUP_RANK[a.group] - GROUP_RANK[b.group],
    );
    const chosen = started[0];
    return {
      paper: chosen.paper,
      sitting: chosen.sitting,
      group: chosen.group,
      answered: chosen.answered,
      total: chosen.total,
      unanswered: chosen.total - chosen.answered,
      reason: "recent_incomplete",
    };
  }

  incomplete.sort(
    (a, b) =>
      b.sitting.localeCompare(a.sitting) ||
      a.answered / a.total - b.answered / b.total ||
      GROUP_RANK[a.group] - GROUP_RANK[b.group],
  );
  const chosen = incomplete[0];
  return {
    paper: chosen.paper,
    sitting: chosen.sitting,
    group: chosen.group,
    answered: chosen.answered,
    total: chosen.total,
    unanswered: chosen.total - chosen.answered,
    reason: "newest_lowest",
  };
}

/** 「繼續」按鈕連結（首頁卡片與 /plan 共用）：連到目標卷的「只做還沒做的題」；全部完成時回 /plan */
export function planContinueHref(target: ContinuePaperTarget | null): string {
  if (!target) return "/plan";
  return paperUnansweredQuizHref(target.sitting, target.group);
}

// ===== D-4：考試結束判斷與未登入本機目標解析 =====

/** 考試日期是否已過（嚴格小於台北今日；當天不算已過） */
export function isExamDatePast(examDate: string | null, todayIso: string): boolean {
  return typeof examDate === "string" && isValidIsoDate(examDate) && examDate < todayIso;
}

/** 「考完了嗎？」已詢問紀錄的鍵值（同一個目標＋同一個考試日只問一次） */
export function endedPromptKey(planId: string, examDate: string): string {
  return `${planId}:${examDate}`;
}

/** 解析存在 localStorage 的未登入國考目標；格式不合法時回 null */
export function parseGuestPlanPayload(raw: unknown): UserPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const examDate = typeof obj.examDate === "string" ? obj.examDate.trim() : "";
  if (!isValidIsoDate(examDate)) return null;
  const scope = normalizeNationalScope(obj.scope);
  if (scope.groups.length === 0) return null;

  const id =
    typeof obj.id === "string" && obj.id.trim().length > 0 && obj.id.length <= 80
      ? obj.id.trim()
      : "local-national-plan";
  const nowIso = new Date().toISOString();
  const createdAt = typeof obj.createdAt === "string" && obj.createdAt ? obj.createdAt : nowIso;
  const updatedAt = typeof obj.updatedAt === "string" && obj.updatedAt ? obj.updatedAt : createdAt;

  return {
    id,
    kind: "national",
    title:
      typeof obj.title === "string" && obj.title.trim()
        ? obj.title.trim()
        : DEFAULT_NATIONAL_PLAN_TITLE,
    examDate,
    scope,
    status: "active",
    createdAt,
    updatedAt,
  };
}

/** 判斷 PostgREST／PostgreSQL 錯誤是否為指定資料表尚未建立（42P01／PGRST205） */
export function isMissingTableError(
  error: { code?: string; message?: string } | null | undefined,
  tableName: string,
): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes(tableName.toLowerCase()) &&
    (msg.includes("does not exist") || msg.includes("could not find"))
  );
}
