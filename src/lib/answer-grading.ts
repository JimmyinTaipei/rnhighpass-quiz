import { hideDbError, isMissingRpcFunctionError } from "./db-errors";
import { DONT_KNOW_OPTION, normalizeAnswerSeconds } from "./answer-marks";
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
  /** "A"–"D"，或 "" 表示「不會，看答案」（必記為答錯） */
  selectedOption: string;
  /** 呼叫端相容保留；伺服器一律依靜態題庫重算，不再使用此欄。 */
  isCorrect?: boolean;
  /** 點選作答的 Unix 毫秒時間，重送沿用 */
  at?: number;
  /** 作答秒數（0–300；未計時省略或為 0） */
  seconds?: number;
  /** 是否標記不確定 */
  unsure?: boolean;
}

export interface GradedAnswerRpcRow {
  q: string;
  o: string;
  c: boolean;
  s?: number;
  u?: boolean;
  t?: number;
  k?: string;
}

export const ANSWER_OUTBOX_ITEM_PREFIX = "answers:outbox:v3:";

export function answerEventKey(userId: string, { questionId, at }: { questionId: string; at: number }): string {
  return `${ANSWER_OUTBOX_ITEM_PREFIX}${userId}:${questionId}:${at}`;
}

const EVENT_STATUSES = ["ok", "clamped", "duplicate", "rejected_reset", "late", "unknown"] as const;
export interface AnswerEventResult {
  k: string;
  status: (typeof EVENT_STATUSES)[number];
}

export type AnswerLookup = (questionIds: string[]) => Promise<Map<string, string>>;

export type PrepareGradedResult =
  | { ok: true; rows: GradedAnswerRpcRow[] }
  | {
      ok: false;
      reason: "too_many_rows" | "too_many_papers" | "answer_data_unavailable";
      retryable?: boolean;
    };

export interface SubmitAnswersResult {
  ok: boolean;
  reason?: string;
  /** true 表示暫時性錯誤（網路、Supabase/RPC 暫時出錯、答案檔暫時讀不到），outbox 不消耗重試次數 */
  retryable?: boolean;
  /** 伺服器確認寫入資料庫的題號清單（前端只移除已確認收下的題目） */
  acceptedIds?: string[];
  duplicateIds?: string[];
  resetRejectedIds?: string[];
  /** 逐筆以 v3 的鍵配對，讓同一題的不同作答能各自確認 */
  eventResults?: AnswerEventResult[];
  /** 永久拒絕的題號清單（格式不符、考卷／題目不存在、資料庫過濾） */
  rejectedIds?: string[];
  /** 送進資料庫的合法題數（與 writtenCount 核對差額） */
  expectedCount?: number;
  /** 資料庫實際回報寫入的筆數 */
  writtenCount?: number;
}

export interface RecordAnswersRpcError {
  message: string;
  code?: string | null;
}

export interface RecordAnswersRpcResponse {
  data: unknown;
  error: RecordAnswersRpcError | null;
}

/** 記錄單次 lookupAnswers 中「讀檔失敗／回空」的考卷集合，不改變回傳的 Map 結構以相容呼叫端 */
const unavailablePapersByLookupResult = new WeakMap<Map<string, string>, ReadonlySet<string>>();

export function getUnavailablePapersForLookup(
  answers: Map<string, string>,
): ReadonlySet<string> | undefined {
  return unavailablePapersByLookupResult.get(answers);
}

/** 判斷 record_answers RPC 錯誤是否屬永久拒絕（參數錯誤／未登入），其餘視為暫時性錯誤 */
export function isPermanentRecordAnswersRpcError(error: RecordAnswersRpcError): boolean {
  if (error.code === "22023" || error.code === "42501") return true;
  const msg = error.message ?? "";
  return msg.startsWith("bad_row") || msg === "bad_rows" || msg === "not_logged_in";
}

export interface PrepareGradedOptions {
  /** meta.json 的有效考卷代號集合；不存在的考卷直接濾掉，不觸發讀檔 */
  knownPapers?: ReadonlySet<string> | (() => Promise<ReadonlySet<string>>);
  eventUserId?: string;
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

    const unavailablePapers = new Set<string>();
    if (missingPapers.size > 0) {
      const loaded = await Promise.all(
        [...missingPapers].map(async (paperKey) => {
          try {
            const questions = await loadPaper(paperKey);
            return { paperKey, questions };
          } catch {
            return { paperKey, questions: null };
          }
        }),
      );
      for (const { paperKey, questions } of loaded) {
        if (!questions || questions.length === 0) {
          unavailablePapers.add(paperKey);
          continue;
        }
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
    if (unavailablePapers.size > 0) {
      unavailablePapersByLookupResult.set(answers, unavailablePapers);
    }
    return answers;
  };
}

/**
 * 清洗並以靜態題庫重算作答對錯，供 submitAnswers 送給 record_answers RPC：
 * - 單次筆數超過 maxRows（預設 1,000）→ 回傳 { ok: false, reason: "too_many_rows" }
 * - questionId 不符資料庫格式者丟棄
 * - selectedOption 經 trim().toUpperCase() 後非 A–D 者丟棄
 * - 若有提供 knownPapers（meta.json 考卷清單），不存在的考卷直接濾掉不讀檔；
 *   已知考卷但答案檔暫時讀不到時，整批回傳 { ok: false, reason: "answer_data_unavailable", retryable: true } 且一筆都不寫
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

  let candidates: {
    questionId: string;
    paperKey: string;
    selectedOption: string;
    seconds: number;
    unsure: boolean;
    at?: number;
  }[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    if (typeof row.questionId !== "string") continue;
    const paperKey = paperKeyOf(row.questionId);
    if (!paperKey) continue;
    if (typeof row.selectedOption !== "string") continue;
    // 只有精確的空字串 "" 視為「不會，看答案」；純空白或其他字串一律拒收
    const isDontKnow = row.selectedOption === DONT_KNOW_OPTION;
    const selectedOption = isDontKnow
      ? DONT_KNOW_OPTION
      : row.selectedOption.trim().toUpperCase();
    if (!isDontKnow && !VALID_OPTION_SET.has(selectedOption)) continue;
    const seconds = normalizeAnswerSeconds(row.seconds);
    const unsure = row.unsure === true && selectedOption !== DONT_KNOW_OPTION;
    if (options?.eventUserId && !Number.isSafeInteger(row.at)) continue;
    candidates.push({ questionId: row.questionId, paperKey, selectedOption, seconds, unsure, at: row.at });
  }
  if (candidates.length === 0) return { ok: true, rows: [] };

  const hasKnownPapers = Boolean(options?.knownPapers);
  if (options?.knownPapers) {
    let known: ReadonlySet<string>;
    try {
      known =
        typeof options.knownPapers === "function"
          ? await options.knownPapers()
          : options.knownPapers;
    } catch {
      return { ok: false, reason: "answer_data_unavailable", retryable: true };
    }
    if (typeof options.knownPapers === "function" && known.size === 0) {
      return { ok: false, reason: "answer_data_unavailable", retryable: true };
    }
    candidates = candidates.filter((c) => known.has(c.paperKey));
    if (candidates.length === 0) return { ok: true, rows: [] };
  }

  const distinctPapers = new Set<string>();
  for (const c of candidates) distinctPapers.add(c.paperKey);
  if (distinctPapers.size > maxPapers) {
    return { ok: false, reason: "too_many_papers" };
  }

  const uniqueIds = [...new Set(candidates.map((c) => c.questionId))];
  let answersById: Map<string, string>;
  try {
    answersById = await lookupAnswers(uniqueIds);
  } catch {
    return { ok: false, reason: "answer_data_unavailable", retryable: true };
  }

  if (hasKnownPapers) {
    const unavailable = getUnavailablePapersForLookup(answersById);
    if (unavailable && unavailable.size > 0) {
      for (const paperKey of distinctPapers) {
        if (unavailable.has(paperKey)) {
          return { ok: false, reason: "answer_data_unavailable", retryable: true };
        }
      }
    }
  }

  const graded: GradedAnswerRpcRow[] = [];
  for (const { questionId, selectedOption, seconds, unsure, at } of candidates) {
    const answer = answersById.get(questionId);
    if (answer === undefined) continue;
    const isCorrect =
      selectedOption === DONT_KNOW_OPTION ? false : isAnswerCorrect(answer, selectedOption);
    const entry: GradedAnswerRpcRow = {
      q: questionId,
      o: selectedOption,
      c: isCorrect,
    };
    if (options?.eventUserId && at !== undefined) {
      entry.t = at;
      entry.k = answerEventKey(options.eventUserId, { questionId, at });
    }
    if (seconds > 0) entry.s = seconds;
    if (unsure) entry.u = true;
    graded.push(entry);
  }
  return { ok: true, rows: graded };
}

/**
 * 執行「評分 → 分批寫入 record_answers RPC → 核對寫入筆數」的核心流程，供 submitAnswers 與單元測試共用：
 * - 已知考卷答案檔暫時讀不到 → retryable: true，一筆都不寫
 * - RPC 暫時錯誤（5xx／逾時／連線）→ retryable: true，保留前面已成功批次的 acceptedIds
 * - RPC 參數錯誤（bad_row／bad_rows）或題號不合法 → retryable: false
 * - RPC 回傳寫入筆數少於送出的合法筆數 → 不回 ok: true，回報差額與已確認收下的 acceptedIds
 */
export async function executeGradedSubmit(
  rows: readonly AnswerRowInput[],
  lookupAnswers: AnswerLookup,
  rpcRecordAnswers: (chunk: GradedAnswerRpcRow[]) => Promise<RecordAnswersRpcResponse>,
  options?: PrepareGradedOptions,
): Promise<SubmitAnswersResult> {
  const prepared = await prepareGradedRows(rows, lookupAnswers, options);
  if (!prepared.ok) {
    return {
      ok: false,
      retryable: Boolean(prepared.retryable),
      reason: prepared.reason,
      acceptedIds: [],
    };
  }

  const graded = options?.eventUserId
    ? [...new Map(prepared.rows.map((row) => [row.k, row])).values()].sort((a, b) => a.t! - b.t!)
    : prepared.rows;
  const gradedIdSet = new Set(graded.map((r) => r.q));
  const preRejectedIds = [
    ...new Set(
      rows
        .map((r) => (r && typeof r.questionId === "string" ? r.questionId.trim() : ""))
        .filter((id) => id.length > 0 && !gradedIdSet.has(id)),
    ),
  ];

  if (graded.length === 0) {
    if (rows.length === 0) {
      return { ok: true, acceptedIds: [], expectedCount: 0, writtenCount: 0 };
    }
    return {
      ok: false,
      retryable: false,
      reason: "invalid_question_ids",
      acceptedIds: [],
      rejectedIds: preRejectedIds,
      expectedCount: rows.length,
      writtenCount: 0,
    };
  }

  const acceptedIdSet = new Set<string>();
  const eventResults: AnswerEventResult[] = [];
  const duplicateIds = new Set<string>();
  const resetRejectedIds = new Set<string>();
  const confirmed = () => ({
    acceptedIds: [...acceptedIdSet],
    ...(options?.eventUserId ? {
      eventResults: [...eventResults],
      duplicateIds: [...duplicateIds],
      resetRejectedIds: [...resetRejectedIds],
    } : {}),
  });
  const dbRejectedIdSet = new Set<string>();
  let totalWritten = 0;
  let hadDbMismatch = false;

  for (let i = 0; i < graded.length; i += 500) {
    const chunk = graded.slice(i, i + 500);
    let rpcRes: RecordAnswersRpcResponse;
    try {
      rpcRes = await rpcRecordAnswers(chunk);
    } catch (err) {
      return {
        ok: false,
        retryable: true,
        reason: hideDbError("record_answers", err, "rpc_network_error"),
        ...confirmed(),
        ...(preRejectedIds.length > 0 ? { rejectedIds: preRejectedIds } : {}),
        expectedCount: graded.length,
        writtenCount: totalWritten,
      };
    }

    if (rpcRes.error) {
      if (options?.eventUserId && isMissingRpcFunctionError(rpcRes.error, "record_answer_events")) {
        return { ok: false, retryable: false, reason: "events_unavailable",
          ...confirmed(), expectedCount: graded.length, writtenCount: totalWritten };
      }
      const permanent = isPermanentRecordAnswersRpcError(rpcRes.error);
      const isNotLoggedIn =
        rpcRes.error.code === "42501" || rpcRes.error.message === "not_logged_in";
      const isBadRow = rpcRes.error.message?.startsWith("bad_row") ?? false;
      return {
        ok: false,
        retryable: !permanent,
        reason: isNotLoggedIn
          ? "not_logged_in"
          : hideDbError("record_answers", rpcRes.error, isBadRow ? "bad_rows" : "rpc_error"),
        ...confirmed(),
        ...(preRejectedIds.length > 0 ? { rejectedIds: preRejectedIds } : {}),
        expectedCount: graded.length,
        writtenCount: totalWritten,
      };
    }

    if (options?.eventUserId) {
      const expected = new Map(chunk.map((row) => [row.k, row.q]));
      const replies = new Map<string, AnswerEventResult>();
      const data = Array.isArray(rpcRes.data) ? rpcRes.data : [];
      for (const reply of data) {
        if (!reply || !expected.has(reply.k) || !EVENT_STATUSES.includes(reply.status)) continue;
        replies.set(reply.k, { k: reply.k, status: reply.status });
      }
      if (data.length !== chunk.length || replies.size !== expected.size) {
        return {
          ok: false, retryable: true, reason: "unexpected_rpc_response",
          ...confirmed(), expectedCount: graded.length, writtenCount: totalWritten,
        };
      }
      for (const reply of replies.values()) {
        eventResults.push(reply);
        if (reply.status === "unknown") continue;
        const qid = expected.get(reply.k)!;
        if (reply.status === "rejected_reset") resetRejectedIds.add(qid);
        else acceptedIdSet.add(qid);
        if (reply.status === "duplicate") duplicateIds.add(qid);
        if (reply.status !== "duplicate" && reply.status !== "rejected_reset") totalWritten += 1;
      }
      continue;
    }

    const writtenCount =
      typeof rpcRes.data === "number" && Number.isFinite(rpcRes.data) ? rpcRes.data : null;
    if (writtenCount === null || writtenCount < 0) {
      return {
        ok: false,
        retryable: true,
        reason: "unexpected_rpc_response",
        ...confirmed(),
        ...(preRejectedIds.length > 0 ? { rejectedIds: preRejectedIds } : {}),
        expectedCount: graded.length,
        writtenCount: totalWritten,
      };
    }

    totalWritten += writtenCount;
    if (writtenCount >= chunk.length) {
      for (const r of chunk) {
        acceptedIdSet.add(r.q);
        if (r.k) eventResults.push({ k: r.k, status: "ok" });
      }
    } else if (writtenCount === 0) {
      hadDbMismatch = true;
      for (const r of chunk) dbRejectedIdSet.add(r.q);
    } else {
      hadDbMismatch = true;
    }
  }

  const allRejectedIds = [...new Set([...preRejectedIds, ...dbRejectedIdSet])];
  if (hadDbMismatch) {
    return {
      ok: false,
      retryable: false,
      reason: totalWritten === 0 ? "rows_rejected_by_db" : "partial_write_mismatch",
      ...confirmed(),
      ...(allRejectedIds.length > 0 ? { rejectedIds: allRejectedIds } : {}),
      expectedCount: graded.length,
      writtenCount: totalWritten,
    };
  }

  if (preRejectedIds.length > 0) {
    return {
      ok: false,
      retryable: false,
      reason: "partial_rejected",
      ...confirmed(),
      rejectedIds: preRejectedIds,
      expectedCount: rows.length,
      writtenCount: totalWritten,
    };
  }

  return {
    ok: true,
    ...confirmed(),
    expectedCount: graded.length,
    writtenCount: totalWritten,
  };
}
