// 考試目標：國考目標（D-2～D-4）＋學校考試目標（A-1，docs/specs/study-modes.md 第二、三、四節）。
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

export interface SchoolPlanScope {
  /** 分章科目 id，如 '07_內外' */
  subjectId: string;
  /** 所選章節 id（至少 1 章，去重排序） */
  chapterIds: number[];
  /** 梯次起點（含）；from 與 to 皆為 null 代表「跟隨全域題目範圍」；選「全部」時寫最早、最新梯次 */
  from: string | null;
  /** 梯次終點（含） */
  to: string | null;
}

export interface BasePlan {
  id: string;
  title: string;
  /** YYYY-MM-DD；未設定為 null（學校考試必填） */
  examDate: string | null;
  status: PlanStatus;
  createdAt: string;
  updatedAt: string;
}

export interface NationalPlan extends BasePlan {
  kind: "national";
  scope: NationalPlanScope;
}

export interface SchoolPlan extends BasePlan {
  kind: "school";
  scope: SchoolPlanScope;
}

/** 國考目標型別（保留既有別名，維持 D-2～D-4 呼叫端相容） */
export type UserPlan = NationalPlan;

export type AnyUserPlan = NationalPlan | SchoolPlan;

export const DEFAULT_NATIONAL_PLAN_TITLE = "護理師國考";
/** 進行中的學校考試目標上限（A-1：server action 與未登入 localStorage 一致把關） */
export const MAX_ACTIVE_SCHOOL_PLANS = 12;
export const MAX_SCHOOL_PLAN_TITLE_LEN = 60;
/** 首頁 Dashboard 的目標卡最多列幾場學校考試，其餘寫「還有 N 個」（批次 24b） */
export const MAX_HOME_SCHOOL_PLANS_VISIBLE = 2;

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

export interface RawUserPlanRow {
  id: string;
  kind: string;
  title: string;
  exam_date: string | null;
  scope: unknown;
  status: string;
  created_at: string;
  updated_at: string;
}

/** 把資料庫 user_plans 的國考列轉成前端型別 */
export function parseUserPlanRow(row: RawUserPlanRow): NationalPlan {
  return {
    id: row.id,
    kind: "national",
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

/** 產生本機訪客目標的穩定識別碼（建立時與舊資料補 ID 共用） */
export function createStableGuestPlanId(prefix: "local-national" | "local-school"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** 解析存在 localStorage 的未登入國考目標，並標記舊資料是否需要補寫穩定 ID */
export function parseGuestPlanPayloadWithMeta(raw: unknown): {
  plan: UserPlan | null;
  needsIdBackfill: boolean;
} {
  if (!raw || typeof raw !== "object") return { plan: null, needsIdBackfill: false };
  const obj = raw as Record<string, unknown>;
  const examDate = typeof obj.examDate === "string" ? obj.examDate.trim() : "";
  if (!isValidIsoDate(examDate)) return { plan: null, needsIdBackfill: false };
  const scope = normalizeNationalScope(obj.scope);
  if (scope.groups.length === 0) return { plan: null, needsIdBackfill: false };

  const hasValidId =
    typeof obj.id === "string" && obj.id.trim().length > 0 && obj.id.trim().length <= 80;
  const id = hasValidId ? (obj.id as string).trim() : createStableGuestPlanId("local-national");
  const nowIso = new Date().toISOString();
  const createdAt = typeof obj.createdAt === "string" && obj.createdAt ? obj.createdAt : nowIso;
  const updatedAt = typeof obj.updatedAt === "string" && obj.updatedAt ? obj.updatedAt : createdAt;

  return {
    needsIdBackfill: !hasValidId,
    plan: {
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
    },
  };
}

/** 解析存在 localStorage 的未登入國考目標；格式不合法時回 null */
export function parseGuestPlanPayload(raw: unknown): UserPlan | null {
  return parseGuestPlanPayloadWithMeta(raw).plan;
}

/** 解析存在 localStorage 的未登入已封存國考目標清單；格式不合法的單筆會略過 */
export function parseGuestArchivedNationalPlansPayload(raw: unknown): NationalPlan[] {
  if (!Array.isArray(raw)) return [];
  const out: NationalPlan[] = [];
  const seenIds = new Set<string>();
  const nowIso = new Date().toISOString();

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const examDate = typeof obj.examDate === "string" ? obj.examDate.trim() : "";
    if (!isValidIsoDate(examDate)) continue;
    const scope = normalizeNationalScope(obj.scope);
    if (scope.groups.length === 0) continue;

    const id =
      typeof obj.id === "string" && obj.id.trim().length > 0 && obj.id.length <= 80
        ? obj.id.trim()
        : `local-national-archived-${out.length + 1}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const createdAt = typeof obj.createdAt === "string" && obj.createdAt ? obj.createdAt : nowIso;
    const updatedAt = typeof obj.updatedAt === "string" && obj.updatedAt ? obj.updatedAt : createdAt;

    out.push({
      id,
      kind: "national",
      title:
        typeof obj.title === "string" && obj.title.trim()
          ? obj.title.trim()
          : DEFAULT_NATIONAL_PLAN_TITLE,
      examDate,
      scope,
      status: "archived",
      createdAt,
      updatedAt,
    });
  }

  return sortArchivedPlans(out);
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

// ===== A-1：期中期末模式（學校考試目標）=====

/** 學校考試預設名稱：「科目名＋期中考」 */
export function defaultSchoolPlanTitle(subjectName: string): string {
  const clean = subjectName.trim();
  return clean ? `${clean} 期中考` : "期中考";
}

/** 學校考試名稱的快速選項（表單與章節標記共用） */
export const SCHOOL_PLAN_QUICK_NAMES = ["期中考", "期末考", "小考"] as const;

/** 章節標記上最多顯示的字數，完整名稱放 tooltip */
export const SCHOOL_PLAN_MARKER_MAX_CHARS = 6;

/**
 * 章節標記用的短名稱（20b）：預設名稱是「科目名 期中考」，標記上去掉科目名（第一個空白前的字），
 * 最多顯示 6 個字，超過加「…」。只有一個詞（沒有空白）時整個保留。
 */
export function schoolPlanMarkerLabel(title: string): string {
  const clean = title.trim().replace(/\s+/g, " ");
  const spaceAt = clean.indexOf(" ");
  const short = spaceAt > 0 ? clean.slice(spaceAt + 1) : clean;
  const chars = Array.from(short);
  return chars.length > SCHOOL_PLAN_MARKER_MAX_CHARS
    ? `${chars.slice(0, SCHOOL_PLAN_MARKER_MAX_CHARS).join("")}…`
    : short;
}

/** 正規化學校考試範圍（科目、去重排序章節 ID、梯次起訖） */
export function normalizeSchoolScope(raw: unknown): SchoolPlanScope {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const subjectId = typeof obj.subjectId === "string" ? obj.subjectId.trim() : "";

  const rawChapters = Array.isArray(obj.chapterIds) ? obj.chapterIds : [];
  const chapterSet = new Set<number>();
  for (const item of rawChapters) {
    const n = typeof item === "number" ? item : typeof item === "string" ? Number(item) : NaN;
    if (Number.isInteger(n) && n > 0) chapterSet.add(n);
  }
  const chapterIds = [...chapterSet].sort((a, b) => a - b);

  let from = typeof obj.from === "string" && isValidSittingKey(obj.from) ? obj.from : null;
  let to = typeof obj.to === "string" && isValidSittingKey(obj.to) ? obj.to : null;
  if (from && to && from > to) [from, to] = [to, from];

  return { subjectId, chapterIds, from, to };
}

export type ValidateSchoolScopeResult =
  | { ok: true; scope: SchoolPlanScope }
  | {
      ok: false;
      code: "missing_subject" | "invalid_subject" | "missing_chapters" | "invalid_chapters";
      reason: string;
    };

/**
 * 驗證學校考試目標的科目與章節（一般建立與匯入訪客目標共用，18c #14）：
 * - 未傳 validChaptersBySubject 時僅做格式與非空檢查
 * - 傳入 validChaptersBySubject 時，科目須存在且所有章節 ID 皆須隸屬該科目
 */
export function validateSchoolPlanScope(
  raw: unknown,
  validChaptersBySubject?: ReadonlyMap<string, ReadonlySet<number>>,
): ValidateSchoolScopeResult {
  const scope = normalizeSchoolScope(raw);
  if (!scope.subjectId) {
    return { ok: false, code: "missing_subject", reason: "請選擇科目" };
  }
  if (scope.chapterIds.length === 0) {
    return { ok: false, code: "missing_chapters", reason: "請至少選擇一個章節" };
  }
  if (!validChaptersBySubject) {
    return { ok: true, scope };
  }
  const validChapters = validChaptersBySubject.get(scope.subjectId);
  if (!validChapters) {
    return { ok: false, code: "invalid_subject", reason: "找不到所選科目，請重新選擇" };
  }
  if (scope.chapterIds.some((id) => !validChapters.has(id))) {
    return { ok: false, code: "invalid_chapters", reason: "範圍已失效，請重新選擇" };
  }
  return { ok: true, scope };
}

/** 是否為「跟隨全域題目範圍」（from 與 to 皆為 null） */
export function isSchoolScopeFollowGlobal(scope: Pick<SchoolPlanScope, "from" | "to">): boolean {
  return scope.from === null && scope.to === null;
}

/** 「全部」梯次範圍：最早與最新梯次鍵 */
export function allSittingsRange(
  sittings: readonly string[] = ALL_SITTINGS,
): { from: string | null; to: string | null } {
  if (sittings.length === 0) return { from: null, to: null };
  return { from: sittings[0], to: sittings[sittings.length - 1] };
}

/** 解析學校考試目前生效的梯次篩選（from/to 為 null 時吃全域題目範圍） */
export function resolveSchoolSittingFilter(
  scope: Pick<SchoolPlanScope, "from" | "to">,
  globalScope: SittingFilter | null,
): SittingFilter {
  if (isSchoolScopeFollowGlobal(scope)) {
    return globalScope ?? { from: null, to: null };
  }
  return { from: scope.from, to: scope.to };
}

/** 從分章科目 ID（如 '07_內外'）推算對應五考科代碼，供 server 端精簡篩選作答狀態 */
export function subjectIdToExamGroup(subjectId: string): ExamGroupId | null {
  const m = /^(\d{2})_/.exec(subjectId);
  if (!m) return null;
  const idx = Number(m[1]);
  if (idx >= 1 && idx <= 4) return "BM";
  if (idx >= 5 && idx <= 6) return "FA";
  if (idx === 7) return "MS";
  if (idx >= 8 && idx <= 9) return "OP";
  if (idx >= 10 && idx <= 11) return "PC";
  return null;
}

/** 把資料庫 user_plans 的學校考試列轉成前端型別；格式不完整時回 null */
export function parseSchoolPlanRow(row: RawUserPlanRow): SchoolPlan | null {
  if (row.kind !== "school") return null;
  const scope = normalizeSchoolScope(row.scope);
  if (!scope.subjectId || scope.chapterIds.length === 0) return null;
  return {
    id: row.id,
    kind: "school",
    title: row.title.trim() || "學校考試",
    examDate: row.exam_date,
    scope,
    status: row.status === "archived" ? "archived" : "active",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** 學校考試有效狀態：考試日已過自動視為 archived（已結束） */
export function effectiveSchoolPlanStatus(
  plan: Pick<SchoolPlan, "status" | "examDate">,
  todayIso: string,
): PlanStatus {
  if (plan.status === "archived") return "archived";
  if (isExamDatePast(plan.examDate, todayIso)) return "archived";
  return "active";
}

/** 進行中學校考試排序：考試日期由近到遠（同日以建立時間舊到新） */
export function sortActiveSchoolPlans(plans: readonly SchoolPlan[]): SchoolPlan[] {
  return [...plans].sort((a, b) => {
    const da = a.examDate ?? "9999-12-31";
    const db = b.examDate ?? "9999-12-31";
    return (
      da.localeCompare(db) ||
      a.createdAt.localeCompare(b.createdAt) ||
      a.title.localeCompare(b.title, "zh-Hant")
    );
  });
}

/** 已結束／已封存目標排序（國考與學校考試共用）：考試日期新到舊，同日以更新時間新到舊 */
export function sortArchivedPlans<T extends Pick<BasePlan, "examDate" | "updatedAt">>(
  plans: readonly T[],
): T[] {
  return [...plans].sort((a, b) => {
    const da = a.examDate ?? "0000-01-01";
    const db = b.examDate ?? "0000-01-01";
    return db.localeCompare(da) || b.updatedAt.localeCompare(a.updatedAt);
  });
}

/** 已結束學校考試排序：考試日期由近（剛考完）到遠 */
export function sortArchivedSchoolPlans(plans: readonly SchoolPlan[]): SchoolPlan[] {
  return sortArchivedPlans(plans);
}

export interface PartitionedSchoolPlans {
  active: SchoolPlan[];
  archived: SchoolPlan[];
  /** 原始 status 仍為 active、但考試日已過的學校考試 ID */
  expiredActiveIds: string[];
}

/** 將學校考試分為進行中與已結束（考試日過後自動移到已結束，不詢問） */
export function partitionSchoolPlans(
  plans: readonly SchoolPlan[],
  todayIso: string,
): PartitionedSchoolPlans {
  const active: SchoolPlan[] = [];
  const archived: SchoolPlan[] = [];
  const expiredActiveIds: string[] = [];

  for (const plan of plans) {
    if (plan.status === "archived") {
      archived.push(plan);
    } else if (isExamDatePast(plan.examDate, todayIso)) {
      expiredActiveIds.push(plan.id);
      archived.push({ ...plan, status: "archived" });
    } else {
      active.push(plan);
    }
  }

  return {
    active: sortActiveSchoolPlans(active),
    archived: sortArchivedSchoolPlans(archived),
    expiredActiveIds,
  };
}

/** 依指定梯次篩選，從 quiz-index.json 計算各科目與各章節的主章題數（去重） */
export function countChaptersInFilter(
  index: QuizIndex,
  filter: SittingFilter,
): { bySubject: Map<string, number>; byChapter: Map<number, number> } {
  const inRangeSitting = new Set<number>();
  for (let i = 0; i < index.sittings.length; i++) {
    if (matchesSittingKey(index.sittings[i], filter)) inRangeSitting.add(i);
  }
  const bySubject = new Map<string, number>();
  const byChapter = new Map<number, number>();
  for (const [sid, rows] of Object.entries(index.subjects)) {
    const seen = new Set<string>();
    let subjCount = 0;
    for (const [id, ch, sIdx] of rows) {
      if (!inRangeSitting.has(sIdx) || seen.has(id)) continue;
      seen.add(id);
      subjCount++;
      byChapter.set(ch, (byChapter.get(ch) ?? 0) + 1);
    }
    bySubject.set(sid, subjCount);
  }
  return { bySubject, byChapter };
}

export interface SchoolChapterProgress {
  chapterId: number;
  total: number;
  answered: number;
  correct: number;
  /** 正確率百分比（0–100，只算有作答的題；0 題作答時為 null） */
  accuracy: number | null;
  unanswered: number;
}

export interface SchoolPlanAnalytics {
  effectiveFilter: SittingFilter;
  total: number;
  answered: number;
  correct: number;
  accuracy: number | null;
  chapters: SchoolChapterProgress[];
  byChapter: Record<number, SchoolChapterProgress>;
}

/**
 * 計算單場學校考試的進度與各章節統計（A-1）：
 * - 完成定義同國考：範圍內的主章題，已作答的不重複題數
 * - 資料只讀 public/quiz-index.json 的章節欄與已有的作答狀態，不新增查詢
 */
export function computeSchoolPlanAnalytics(
  index: QuizIndex,
  scope: SchoolPlanScope,
  globalScope: SittingFilter | null,
  records: readonly PlanAnswerRecord[],
): SchoolPlanAnalytics {
  const effectiveFilter = resolveSchoolSittingFilter(scope, globalScope);
  const answerById = new Map<string, PlanAnswerRecord>();
  for (const r of records) {
    const prev = answerById.get(r.questionId);
    if (!prev || r.lastDay >= prev.lastDay) answerById.set(r.questionId, r);
  }

  const inRangeSitting = new Set<number>();
  for (let i = 0; i < index.sittings.length; i++) {
    if (matchesSittingKey(index.sittings[i], effectiveFilter)) inRangeSitting.add(i);
  }

  const buckets = new Map<number, { total: number; answered: number; correct: number }>();
  for (const chId of scope.chapterIds) {
    buckets.set(chId, { total: 0, answered: 0, correct: 0 });
  }

  const rows = index.subjects[scope.subjectId] ?? [];
  const seen = new Set<string>();
  for (const [id, chId, sIdx] of rows) {
    if (!inRangeSitting.has(sIdx)) continue;
    const bucket = buckets.get(chId);
    if (!bucket || seen.has(id)) continue;
    seen.add(id);
    bucket.total++;
    const ans = answerById.get(id);
    if (ans) {
      bucket.answered++;
      if (ans.lastCorrect) bucket.correct++;
    }
  }

  let total = 0;
  let answered = 0;
  let correct = 0;
  const chapters: SchoolChapterProgress[] = [];
  const byChapter: Record<number, SchoolChapterProgress> = {};

  for (const chId of scope.chapterIds) {
    const b = buckets.get(chId)!;
    total += b.total;
    answered += b.answered;
    correct += b.correct;
    const item: SchoolChapterProgress = {
      chapterId: chId,
      total: b.total,
      answered: b.answered,
      correct: b.correct,
      accuracy: b.answered > 0 ? Math.round((b.correct / b.answered) * 100) : null,
      unanswered: Math.max(0, b.total - b.answered),
    };
    chapters.push(item);
    byChapter[chId] = item;
  }

  return {
    effectiveFilter,
    total,
    answered,
    correct,
    accuracy: answered > 0 ? Math.round((correct / answered) * 100) : null,
    chapters,
    byChapter,
  };
}

/** 學校考試單章「做題」連結（固定範圍時帶 from/to 覆蓋全域範圍；跟隨全域時省略讓測驗頁讀全域範圍） */
export function schoolChapterQuizHref(
  chapterId: number,
  scope: Pick<SchoolPlanScope, "from" | "to">,
  opts?: { unansweredOnly?: boolean; returnToPlan?: boolean },
): string {
  const qs = new URLSearchParams();
  if (opts?.unansweredOnly) qs.set("unanswered", "1");
  if (!isSchoolScopeFollowGlobal(scope)) {
    if (scope.from) qs.set("from", scope.from);
    if (scope.to) qs.set("to", scope.to);
  }
  if (opts?.returnToPlan) qs.set("return", "plan");
  return `/chapters/${chapterId}/quiz${qs.size ? `?${qs}` : ""}`;
}

// ===== A-3：目標頁「章節弱點」（沿用統計頁最近一次作答算法）=====

/** 目標頁章節弱點最低作答題數門檻 */
export const PLAN_WEAK_CHAPTER_MIN_ANSWERED = 5;
/** 目標頁章節弱點預設顯示幾章（其餘按「顯示更多」） */
export const PLAN_WEAK_CHAPTER_LIMIT = 5;
/** 按「顯示更多」後最多列幾章 */
export const PLAN_WEAK_CHAPTER_EXPANDED_LIMIT = 15;

export interface PlanWeakChapter {
  chapterId: number;
  /** 目標範圍內已作答題數（去重，>= 5） */
  answered: number;
  /** 最近一次答對題數 */
  correct: number;
  /** 最近一次答錯題數（= answered - correct，>= 1） */
  wrongCount: number;
  /** 正確率百分比（0–100，同統計頁算法） */
  accuracy: number;
}

/**
 * 依目標頁規則排序章節弱點：
 * - 至少作答 minAnswered 題（預設 5）且至少有 1 題最近一次答錯（100% 無錯題不列為弱點）
 * - 正確率由低到高（同正確率以錯題數多、作答數多、章節 id 小優先），取前 limit 名（預設 5）
 */
export function rankWeakChapters(
  buckets: Iterable<{ chapterId: number; answered: number; correct: number }>,
  minAnswered = PLAN_WEAK_CHAPTER_MIN_ANSWERED,
  limit = PLAN_WEAK_CHAPTER_LIMIT,
): PlanWeakChapter[] {
  const ranked: (PlanWeakChapter & { ratio: number })[] = [];
  for (const b of buckets) {
    if (b.answered < minAnswered) continue;
    const wrongCount = b.answered - b.correct;
    if (wrongCount <= 0) continue;
    ranked.push({
      chapterId: b.chapterId,
      answered: b.answered,
      correct: b.correct,
      wrongCount,
      accuracy: Math.round((b.correct / b.answered) * 100),
      ratio: b.correct / b.answered,
    });
  }

  ranked.sort(
    (a, b) =>
      a.ratio - b.ratio ||
      b.wrongCount - a.wrongCount ||
      b.answered - a.answered ||
      a.chapterId - b.chapterId,
  );

  return ranked.slice(0, limit).map((item) => ({
    chapterId: item.chapterId,
    answered: item.answered,
    correct: item.correct,
    wrongCount: item.wrongCount,
    accuracy: item.accuracy,
  }));
}

/**
 * 計算國考目標範圍內的章節弱點（沿用統計頁「每題最近一次作答」口徑）：
 * - 只算落在國考目標梯次與考科範圍內的主章題（讀 public/quiz-index.json，不新增查詢）
 */
export function computeNationalWeakChapters(
  index: QuizIndex,
  scope: NationalPlanScope,
  records: readonly PlanAnswerRecord[],
  limit = PLAN_WEAK_CHAPTER_LIMIT,
): PlanWeakChapter[] {
  if (scope.groups.length === 0 || records.length === 0) return [];
  const answerById = new Map<string, PlanAnswerRecord>();
  for (const r of records) {
    const prev = answerById.get(r.questionId);
    if (!prev || r.lastDay >= prev.lastDay) answerById.set(r.questionId, r);
  }

  const groupSet = new Set<ExamGroupId>(scope.groups);
  const filter: SittingFilter = { from: scope.from, to: scope.to };
  const seen = new Set<string>();
  const buckets = new Map<number, { chapterId: number; answered: number; correct: number }>();

  for (const rows of Object.values(index.subjects)) {
    for (const [id, chId] of rows) {
      if (seen.has(id)) continue;
      const meta = parseQuestionIdMeta(id);
      if (!meta || !groupSet.has(meta.group)) continue;
      if (!matchesSittingKey(meta.sitting, filter)) continue;
      seen.add(id);

      const ans = answerById.get(id);
      if (!ans) continue;
      let bucket = buckets.get(chId);
      if (!bucket) {
        bucket = { chapterId: chId, answered: 0, correct: 0 };
        buckets.set(chId, bucket);
      }
      bucket.answered++;
      if (ans.lastCorrect) bucket.correct++;
    }
  }

  return rankWeakChapters(buckets.values(), PLAN_WEAK_CHAPTER_MIN_ANSWERED, limit);
}

/**
 * 計算單場學校考試範圍內的章節弱點：
 * 直接重用 computeSchoolPlanAnalytics 已算好的各章節統計（同梯次與章節範圍、不重複掃索引）。
 */
export function computeSchoolWeakChapters(
  analytics: SchoolPlanAnalytics,
  limit = PLAN_WEAK_CHAPTER_LIMIT,
): PlanWeakChapter[] {
  return rankWeakChapters(analytics.chapters, PLAN_WEAK_CHAPTER_MIN_ANSWERED, limit);
}

/**
 * 目標頁章節弱點「做錯題」連結（/chapters/[id]/quiz?wrong=1）：
 * - 國考目標：帶目標梯次區間（若目標為全部歷年，顯式帶全梯次頭尾避免被全域範圍蓋掉）
 * - 學校考試：跟隨全域時省略 from/to 讓測驗頁讀全域範圍；固定範圍時帶 from/to
 */
export function planChapterWrongQuizHref(
  chapterId: number,
  opts: {
    planKind: PlanKind;
    from: string | null;
    to: string | null;
    sittings?: readonly string[];
  },
): string {
  const qs = new URLSearchParams();
  qs.set("wrong", "1");
  if (opts.planKind === "national") {
    if (opts.from || opts.to) {
      if (opts.from) qs.set("from", opts.from);
      if (opts.to) qs.set("to", opts.to);
    } else {
      const full = allSittingsRange(opts.sittings ?? ALL_SITTINGS);
      if (full.from) qs.set("from", full.from);
      if (full.to) qs.set("to", full.to);
    }
    qs.set("return", "plan-national");
  } else {
    if (!isSchoolScopeFollowGlobal({ from: opts.from, to: opts.to })) {
      if (opts.from) qs.set("from", opts.from);
      if (opts.to) qs.set("to", opts.to);
    }
    qs.set("return", "plan-school");
  }
  return `/chapters/${chapterId}/quiz?${qs}`;
}

/** 解析存在 localStorage 的未登入學校考試清單，並標記舊資料是否缺少穩定 ID 需要寫回 */
export function parseGuestSchoolPlansPayloadWithMeta(raw: unknown): {
  plans: SchoolPlan[];
  needsIdBackfill: boolean;
} {
  if (!Array.isArray(raw)) return { plans: [], needsIdBackfill: false };
  const out: SchoolPlan[] = [];
  const seenIds = new Set<string>();
  const nowIso = new Date().toISOString();
  let needsIdBackfill = false;

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const examDate = typeof obj.examDate === "string" ? obj.examDate.trim() : "";
    if (!isValidIsoDate(examDate)) continue;
    const scope = normalizeSchoolScope(obj.scope);
    if (!scope.subjectId || scope.chapterIds.length === 0) continue;

    const rawId =
      typeof obj.id === "string" && obj.id.trim().length > 0 && obj.id.trim().length <= 80
        ? obj.id.trim()
        : null;
    let id: string;
    if (rawId && !seenIds.has(rawId)) {
      id = rawId;
    } else {
      needsIdBackfill = true;
      do {
        id = createStableGuestPlanId("local-school");
      } while (seenIds.has(id));
    }
    seenIds.add(id);

    const rawTitle = typeof obj.title === "string" ? obj.title.trim().slice(0, MAX_SCHOOL_PLAN_TITLE_LEN) : "";
    const createdAt = typeof obj.createdAt === "string" && obj.createdAt ? obj.createdAt : nowIso;
    const updatedAt = typeof obj.updatedAt === "string" && obj.updatedAt ? obj.updatedAt : createdAt;

    out.push({
      id,
      kind: "school",
      title: rawTitle || "學校考試",
      examDate,
      scope,
      status: obj.status === "archived" ? "archived" : "active",
      createdAt,
      updatedAt,
    });
  }

  return { plans: out, needsIdBackfill };
}

/** 解析存在 localStorage 的未登入學校考試清單；格式不合法的單筆會略過 */
export function parseGuestSchoolPlansPayload(raw: unknown): SchoolPlan[] {
  return parseGuestSchoolPlansPayloadWithMeta(raw).plans;
}
