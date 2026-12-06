import { isAnswerCorrect } from "./quiz-utils";

/** 單次 submitAnswers 最多接受的作答筆數 */
export const MAX_SUBMIT_ROWS = 1000;

/** 單次 submitAnswers 最多可橫跨的不同考卷份數 */
export const MAX_SUBMIT_PAPERS = 60;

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

export type PrepareGradedResult =
  | { ok: true; rows: GradedAnswerRpcRow[] }
  | { ok: false; reason: "too_many_rows" | "too_many_papers" };

export interface PrepareGradedOptions {
  /** meta.json 的有效考卷代號集合；不存在的考卷直接濾掉，不觸發讀檔 */
  knownPapers?: ReadonlySet<string> | (() => Promise<ReadonlySet<string>>);
  maxRows?: number;
  maxPapers?: number;
}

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
 * 同一個 Worker 執行個體內快取已載入考卷的題目答案表（僅保留純資料 Map<questionId, answer>）。
 * 不在模組層級共用進行中的 Promise（Cloudflare Workers 禁止跨請求共用 I/O）；
 * 單次呼叫內的重複考卷改用區域變數去重。
 * 135 份考卷全載入也僅 ~9,210 筆短字串，記憶體極小；不存在的考卷不進快取，避免假題號撐爆記憶體。
 */
export function createCachedAnswerLookup(
  loadPaper: (paperKey: string) => Promise<{ id: string; answer: string }[] | null>,
): AnswerLookup {
  const paperCache = new Map<string, Map<string, string>>();

  return async (questionIds: string[]): Promise<Map<string, string>> => {
    const missingPapers = new Set<string>();
    for (const id of questionIds) {
      const paper = paperKeyOf(id);
      if (paper && !paperCache.has(paper)) missingPapers.add(paper);
    }

    if (missingPapers.size > 0) {
      const loaded = await Promise.all(
        [...missingPapers].map(async (paperKey) => {
          const questions = await loadPaper(paperKey);
          return { paperKey, questions };
        }),
      );
      for (const { paperKey, questions } of loaded) {
        if (!questions || questions.length === 0) continue;
        const map = new Map<string, string>();
        for (const q of questions) map.set(q.id, q.answer);
        paperCache.set(paperKey, map);
      }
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
 * - 單次筆數超過 maxRows（預設 1,000）→ 回傳 { ok: false, reason: "too_many_rows" }
 * - questionId 不符資料庫格式者丟棄
 * - selectedOption 經 trim().toUpperCase() 後非 A–D 者丟棄
 * - 若有提供 knownPapers（meta.json 考卷清單），不存在的考卷直接濾掉不讀檔
 * - 單次有效考卷數超過 maxPapers（預設 60）→ 回傳 { ok: false, reason: "too_many_papers" }
 * - 靜態題庫找不到該題者丟棄
 * - 忽略前端傳入的 isCorrect，改以題庫 answer＋isAnswerCorrect() 計算
 */
export async function prepareGradedRows(
  rows: readonly AnswerRowInput[],
  lookupAnswers: AnswerLookup,
  options?: PrepareGradedOptions,
): Promise<PrepareGradedResult> {
  const maxRows = options?.maxRows ?? MAX_SUBMIT_ROWS;
  const maxPapers = options?.maxPapers ?? MAX_SUBMIT_PAPERS;
  if (rows.length > maxRows) {
    return { ok: false, reason: "too_many_rows" };
  }

  let candidates: { questionId: string; paperKey: string; selectedOption: string }[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    if (typeof row.questionId !== "string") continue;
    const paperKey = paperKeyOf(row.questionId);
    if (!paperKey) continue;
    const selectedOption =
      typeof row.selectedOption === "string" ? row.selectedOption.trim().toUpperCase() : "";
    if (!VALID_OPTION_SET.has(selectedOption)) continue;
    candidates.push({ questionId: row.questionId, paperKey, selectedOption });
  }
  if (candidates.length === 0) return { ok: true, rows: [] };

  if (options?.knownPapers) {
    const known =
      typeof options.knownPapers === "function"
        ? await options.knownPapers()
        : options.knownPapers;
    candidates = candidates.filter((c) => known.has(c.paperKey));
    if (candidates.length === 0) return { ok: true, rows: [] };
  }

  const distinctPapers = new Set<string>();
  for (const c of candidates) distinctPapers.add(c.paperKey);
  if (distinctPapers.size > maxPapers) {
    return { ok: false, reason: "too_many_papers" };
  }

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
  return { ok: true, rows: graded };
}
