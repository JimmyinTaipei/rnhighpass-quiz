import { isAnswerCorrect } from "./quiz-utils";

/** 與資料庫 record_answers / apply_answers_for（migration 0016）相同的題號格式 */
export const SUBMIT_QUESTION_ID_RE = /^\d{3}-\d(_makeup)?_[A-Z]{2}_\d{1,3}$/;

export const VALID_OPTION_SET = new Set(["A", "B", "C", "D"]);

/** 現有呼叫端（QuestionCard、ChapterQuizRunner、MockExamSession）傳入的 quizMode 白名單 */
export const VALID_QUIZ_MODES = new Set([
  "quiz",
  "practice",
  "chapter",
  "exam",
  "mock",
  "mistakes",
  "review",
  "knowledge",
  "learn",
  "tag",
]);

export interface AnswerRowInput {
  questionId: string;
  selectedOption: string;
  /** 呼叫端相容保留；伺服器一律依靜態題庫重算，不再使用此欄。 */
  isCorrect?: boolean;
}

export interface GradedAnswerRpcRow {
  q: string;
  o: string;
  c: boolean;
}

export type AnswerLookup = (questionIds: string[]) => Promise<Map<string, string>>;

/** 依題號取得對應的考卷檔名（如 114-3_FA_032 → 114-3_FA），不符格式回傳 null */
export function paperKeyOf(questionId: string): string | null {
  if (!SUBMIT_QUESTION_ID_RE.test(questionId)) return null;
  const idx = questionId.lastIndexOf("_");
  return idx > 0 ? questionId.slice(0, idx) : null;
}

export function isValidQuizMode(quizMode: unknown): quizMode is string {
  return typeof quizMode === "string" && VALID_QUIZ_MODES.has(quizMode);
}

/**
 * 同一個 Worker 執行個體內快取已載入考卷的題目答案表（僅保留 questionId → answer）。
 * 135 份考卷全載入也僅 ~9,210 筆短字串，記憶體極小；不存在的考卷不進快取，避免假題號撐爆記憶體。
 */
export function createCachedAnswerLookup(
  loadPaper: (paperKey: string) => Promise<{ id: string; answer: string }[] | null>,
): AnswerLookup {
  const paperCache = new Map<string, Map<string, string>>();
  const inFlight = new Map<string, Promise<Map<string, string> | null>>();

  async function ensurePaper(paperKey: string): Promise<Map<string, string> | null> {
    const cached = paperCache.get(paperKey);
    if (cached) return cached;
    let pending = inFlight.get(paperKey);
    if (!pending) {
      pending = loadPaper(paperKey)
        .then((questions) => {
          if (!questions || questions.length === 0) return null;
          const map = new Map<string, string>();
          for (const q of questions) map.set(q.id, q.answer);
          paperCache.set(paperKey, map);
          return map;
        })
        .finally(() => {
          inFlight.delete(paperKey);
        });
      inFlight.set(paperKey, pending);
    }
    return pending;
  }

  return async (questionIds: string[]): Promise<Map<string, string>> => {
    const missingPapers = new Set<string>();
    for (const id of questionIds) {
      const paper = paperKeyOf(id);
      if (paper && !paperCache.has(paper)) missingPapers.add(paper);
    }
    if (missingPapers.size > 0) {
      await Promise.all([...missingPapers].map((p) => ensurePaper(p)));
    }
    const answers = new Map<string, string>();
    for (const id of questionIds) {
      const paper = paperKeyOf(id);
      if (!paper) continue;
      const ans = paperCache.get(paper)?.get(id);
      if (ans !== undefined) answers.set(id, ans);
    }
    return answers;
  };
}

/**
 * 清洗並以靜態題庫重算作答對錯，供 submitAnswers 送給 record_answers RPC：
 * - questionId 不符資料庫格式者丟棄
 * - selectedOption 經 trim().toUpperCase() 後非 A–D 者丟棄
 * - 靜態題庫找不到該題者丟棄
 * - 忽略前端傳入的 isCorrect，改以題庫 answer＋isAnswerCorrect() 計算
 */
export async function prepareGradedRows(
  rows: readonly AnswerRowInput[],
  lookupAnswers: AnswerLookup,
): Promise<GradedAnswerRpcRow[]> {
  const candidates: { questionId: string; selectedOption: string }[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    if (typeof row.questionId !== "string" || !SUBMIT_QUESTION_ID_RE.test(row.questionId)) {
      continue;
    }
    const selectedOption =
      typeof row.selectedOption === "string" ? row.selectedOption.trim().toUpperCase() : "";
    if (!VALID_OPTION_SET.has(selectedOption)) continue;
    candidates.push({ questionId: row.questionId, selectedOption });
  }
  if (candidates.length === 0) return [];

  const uniqueIds = [...new Set(candidates.map((c) => c.questionId))];
  const answersById = await lookupAnswers(uniqueIds);

  const graded: GradedAnswerRpcRow[] = [];
  for (const { questionId, selectedOption } of candidates) {
    const answer = answersById.get(questionId);
    if (answer === undefined) continue;
    graded.push({
      q: questionId,
      o: selectedOption,
      c: isAnswerCorrect(answer, selectedOption),
    });
  }
  return graded;
}
