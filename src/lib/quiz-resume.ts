import type { Preferences } from "./preferences";
import { OPTION_KEYS, type OptionKey } from "./quiz-utils";

/**
 * 同組續答本機暫存（D2 / UT-0）：
 * - 依帳號分鍵保存最近一輪章節或自選刷題（`quiz:resume:v2:<userId>`）
 * - 只保存還原所需最小資料（版本、範圍、依序題目 ID、目前位置、選項排列、對答模式、選答、揭曉、註記、計時與寫入識別）
 * - 不存題目全文、筆記或金鑰；未登入不保存也不還原
 */

export const QUIZ_RESUME_SCHEMA_VERSION = 2;
export const QUIZ_RESUME_KEY_PREFIX = "quiz:resume:v2:";
export const MAX_RESUME_QUESTIONS = 2500;

export interface QuizResumeStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type SavedAnswerSaveStatus =
  | "saving"
  | "saving_unqueued"
  | "saved"
  | "saved_late"
  | "queued"
  | "failed"
  | "discarded";

export interface SavedQuizAnswer {
  /** 目前選的選項（"A"–"D"；"" 表示不會看答案；null 表示未選） */
  s: OptionKey | "" | null;
  /** 立即對答模式下是否已送出揭曉 */
  sub: boolean;
  /** 第一次送出的選項 */
  f: OptionKey | "" | null;
  /** 本題作答時間戳（ms），供 outbox 配對與去重 */
  at: number;
  /** W1 標記位元旗標 */
  m: number;
  /** 本題累計作答秒數 */
  sec: number;
  /** 答錯後仍顯示灰色不確定小標（純畫面用） */
  us?: boolean;
  /** 本輪是否已送出或排入 outbox（還原後不可重送新事件） */
  rec?: boolean;
  /** 送出狀態快照 */
  st?: SavedAnswerSaveStatus;
}

export interface QuizResumeScopeConfig {
  kind: "chapter" | "custom";
  label: string;
  /** 不含 resume / q 參數的起始網址 */
  baseHref: string;
  /** 驗證續答來源與範圍的正規簽章 */
  scopeKey: string;
}

export interface ResumableQuizSession {
  v: 2;
  userId: string;
  roundId: string;
  kind: "chapter" | "custom";
  label: string;
  baseHref: string;
  scopeKey: string;
  questionIds: string[];
  /** 離開時正在看的題目位置（0 起算，含跳題） */
  currentIndex: number;
  /** 與 questionIds 對應的 4 字元選項排列（例："BADC"） */
  optionOrders: string[];
  shuffleOptions?: boolean;
  feedback: Preferences["feedback"];
  lockedFeedback: Preferences["feedback"] | null;
  seenIds: string[];
  feedbackSwitchedToImmediate: boolean;
  answers: Record<string, SavedQuizAnswer>;
  /** 本輪累計作答經過毫秒（不含離開頁面期間） */
  elapsedMs: number;
  /** 尚未送出題目的累計毫秒數，供單題計時器續接 */
  questionMs?: Record<string, number>;
  /** 是否依原模式判定為已完成（立即顯示：全答完或已交卷；交卷後顯示：須已交卷） */
  complete: boolean;
  updatedAt: number;
}

export type ResumeLoadErrorReason =
  | "not_logged_in"
  | "storage_failed"
  | "not_found"
  | "unsupported_version"
  | "corrupt"
  | "account_mismatch"
  | "round_mismatch"
  | "scope_mismatch"
  | "missing_questions"
  | "already_completed"
  | "load_failed";

export type ResumeLoadResult =
  | { ok: true; session: ResumableQuizSession }
  | { ok: false; reason: ResumeLoadErrorReason };

const VALID_OPTION_SET = new Set<string>(OPTION_KEYS);
const VALID_SAVE_STATUS = new Set<string>([
  "saving",
  "saving_unqueued",
  "saved",
  "saved_late",
  "queued",
  "failed",
  "discarded",
]);
const QUESTION_ID_RE = /^[0-9A-Za-z_-]{4,32}$/;

export function quizResumeStorageKey(userId: string): string {
  return `${QUIZ_RESUME_KEY_PREFIX}${userId}`;
}

export function isValidQuestionId(id: unknown): id is string {
  return typeof id === "string" && QUESTION_ID_RE.test(id);
}

export function encodeOptionOrder(order: readonly OptionKey[] | undefined): string {
  if (!order || order.length !== 4) return "ABCD";
  const seen = new Set<string>();
  let out = "";
  for (const k of order) {
    if (!VALID_OPTION_SET.has(k) || seen.has(k)) return "ABCD";
    seen.add(k);
    out += k;
  }
  return out;
}

export function decodeOptionOrder(encoded: unknown): OptionKey[] | null {
  if (typeof encoded !== "string" || encoded.length !== 4) return null;
  const seen = new Set<string>();
  const out: OptionKey[] = [];
  for (const ch of encoded) {
    if (!VALID_OPTION_SET.has(ch) || seen.has(ch)) return null;
    seen.add(ch);
    out.push(ch as OptionKey);
  }
  return out;
}

export function generateRoundId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export function withResumeParam(baseHref: string, roundId: string): string {
  try {
    const url = new URL(baseHref, "http://local.invalid");
    url.searchParams.delete("q");
    url.searchParams.set("resume", roundId);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return baseHref;
  }
}

export function stripResumeParam(href: string): string {
  try {
    const url = new URL(href, "http://local.invalid");
    url.searchParams.delete("resume");
    url.searchParams.delete("q");
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return href;
  }
}

export function buildChapterResumeScopeKey(params: {
  chapterId: number;
  topicId: number | null;
  withCross: boolean;
  unansweredOnly: boolean;
  wrongOnly: boolean;
  from: string | null;
  to: string | null;
}): string {
  return [
    `chapter:${params.chapterId}`,
    `topic:${params.topicId ?? ""}`,
    `xchap:${params.withCross ? 1 : 0}`,
    `unanswered:${params.unansweredOnly ? 1 : 0}`,
    `wrong:${params.wrongOnly ? 1 : 0}`,
    `from:${params.from ?? ""}`,
    `to:${params.to ?? ""}`,
  ].join("|");
}

export function buildCustomResumeScopeKey(params: {
  subjectId: string;
  chapterIds: readonly number[];
  from: string | null;
  to: string | null;
  count: number | null;
  order: "random" | "original";
  pool: "all" | "new" | "wrong";
}): string {
  const sortedChapters = [...new Set(params.chapterIds)].sort((a, b) => a - b).join(",");
  return [
    `custom:${params.subjectId}`,
    `chapters:${sortedChapters}`,
    `from:${params.from ?? ""}`,
    `to:${params.to ?? ""}`,
    `count:${params.count ?? "all"}`,
    `order:${params.order}`,
    `pool:${params.pool}`,
  ].join("|");
}

function isValidChoice(value: unknown): value is OptionKey | "" | null {
  return value === null || value === "" || (typeof value === "string" && VALID_OPTION_SET.has(value));
}

function parseSavedAnswer(raw: unknown): SavedQuizAnswer | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (!isValidChoice(obj.s)) return null;
  if (typeof obj.sub !== "boolean") return null;
  if (!isValidChoice(obj.f)) return null;
  if (typeof obj.at !== "number" || !Number.isFinite(obj.at) || obj.at < 0) return null;
  if (typeof obj.m !== "number" || !Number.isInteger(obj.m) || obj.m < 0) return null;
  if (typeof obj.sec !== "number" || !Number.isFinite(obj.sec) || obj.sec < 0) return null;

  const out: SavedQuizAnswer = {
    s: obj.s,
    sub: obj.sub,
    f: obj.f,
    at: obj.at,
    m: obj.m,
    sec: Math.min(300, Math.round(obj.sec)),
  };
  if (obj.us === true) out.us = true;
  if (obj.rec === true) out.rec = true;
  if (typeof obj.st === "string" && VALID_SAVE_STATUS.has(obj.st)) {
    out.st = obj.st as SavedAnswerSaveStatus;
  }
  return out;
}

export function parseResumableQuizRaw(raw: string | null): ResumeLoadResult {
  if (raw === null) return { ok: false, reason: "not_found" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "corrupt" };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, reason: "corrupt" };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.v !== QUIZ_RESUME_SCHEMA_VERSION) {
    return {
      ok: false,
      reason: typeof obj.v === "number" ? "unsupported_version" : "corrupt",
    };
  }
  if (
    typeof obj.userId !== "string" ||
    !obj.userId.trim() ||
    typeof obj.roundId !== "string" ||
    !obj.roundId.trim() ||
    (obj.kind !== "chapter" && obj.kind !== "custom") ||
    typeof obj.label !== "string" ||
    !obj.label.trim() ||
    typeof obj.baseHref !== "string" ||
    !obj.baseHref.startsWith("/") ||
    typeof obj.scopeKey !== "string" ||
    !obj.scopeKey.trim() ||
    !Array.isArray(obj.questionIds) ||
    obj.questionIds.length === 0 ||
    obj.questionIds.length > MAX_RESUME_QUESTIONS ||
    (obj.shuffleOptions !== undefined && typeof obj.shuffleOptions !== "boolean") ||
    !Array.isArray(obj.optionOrders) ||
    obj.optionOrders.length !== obj.questionIds.length ||
    typeof obj.currentIndex !== "number" ||
    !Number.isInteger(obj.currentIndex) ||
    (obj.feedback !== "immediate" && obj.feedback !== "end") ||
    (obj.lockedFeedback !== null && obj.lockedFeedback !== "immediate" && obj.lockedFeedback !== "end") ||
    !Array.isArray(obj.seenIds) ||
    typeof obj.feedbackSwitchedToImmediate !== "boolean" ||
    !obj.answers ||
    typeof obj.answers !== "object" ||
    Array.isArray(obj.answers) ||
    typeof obj.elapsedMs !== "number" ||
    !Number.isFinite(obj.elapsedMs) ||
    obj.elapsedMs < 0 ||
    typeof obj.complete !== "boolean" ||
    typeof obj.updatedAt !== "number" ||
    !Number.isFinite(obj.updatedAt)
  ) {
    return { ok: false, reason: "corrupt" };
  }

  const questionIds: string[] = [];
  const idSet = new Set<string>();
  for (const id of obj.questionIds) {
    if (!isValidQuestionId(id) || idSet.has(id)) {
      return { ok: false, reason: "corrupt" };
    }
    idSet.add(id);
    questionIds.push(id);
  }

  const optionOrders: string[] = [];
  for (const ord of obj.optionOrders) {
    if (!decodeOptionOrder(ord)) {
      return { ok: false, reason: "corrupt" };
    }
    optionOrders.push(ord as string);
  }

  if (obj.currentIndex < 0 || obj.currentIndex >= questionIds.length) {
    return { ok: false, reason: "corrupt" };
  }

  const seenIds: string[] = [];
  for (const id of obj.seenIds) {
    if (typeof id !== "string" || !idSet.has(id)) {
      return { ok: false, reason: "corrupt" };
    }
    seenIds.push(id);
  }

  const answers: Record<string, SavedQuizAnswer> = {};
  for (const [id, rawAns] of Object.entries(obj.answers as Record<string, unknown>)) {
    if (!idSet.has(id)) return { ok: false, reason: "corrupt" };
    const parsedAns = parseSavedAnswer(rawAns);
    if (!parsedAns) return { ok: false, reason: "corrupt" };
    answers[id] = parsedAns;
  }

  let questionMs: Record<string, number> | undefined;
  if (obj.questionMs !== undefined) {
    if (!obj.questionMs || typeof obj.questionMs !== "object" || Array.isArray(obj.questionMs)) {
      return { ok: false, reason: "corrupt" };
    }
    questionMs = {};
    for (const [id, ms] of Object.entries(obj.questionMs as Record<string, unknown>)) {
      if (!idSet.has(id)) continue;
      if (typeof ms === "number" && Number.isFinite(ms) && ms > 0) {
        questionMs[id] = Math.round(ms);
      }
    }
  }

  return {
    ok: true,
    session: {
      v: QUIZ_RESUME_SCHEMA_VERSION,
      userId: obj.userId,
      roundId: obj.roundId,
      kind: obj.kind,
      label: obj.label,
      baseHref: stripResumeParam(obj.baseHref),
      scopeKey: obj.scopeKey,
      questionIds,
      currentIndex: obj.currentIndex,
      optionOrders,
      ...(typeof obj.shuffleOptions === "boolean" ? { shuffleOptions: obj.shuffleOptions } : {}),
      feedback: obj.feedback,
      lockedFeedback: obj.lockedFeedback,
      seenIds,
      feedbackSwitchedToImmediate: obj.feedbackSwitchedToImmediate,
      answers,
      elapsedMs: Math.round(obj.elapsedMs),
      ...(questionMs && Object.keys(questionMs).length > 0 ? { questionMs } : {}),
      complete: obj.complete,
      updatedAt: obj.updatedAt,
    },
  };
}

function defaultStorage(): QuizResumeStorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readResumableQuiz(
  userId: string | null | undefined,
  storage?: QuizResumeStorageLike | null,
): ResumeLoadResult {
  const uid = typeof userId === "string" ? userId.trim() : "";
  if (!uid) return { ok: false, reason: "not_logged_in" };
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return { ok: false, reason: "storage_failed" };
  let raw: string | null;
  try {
    raw = store.getItem(quizResumeStorageKey(uid));
  } catch {
    return { ok: false, reason: "storage_failed" };
  }
  const parsed = parseResumableQuizRaw(raw);
  if (!parsed.ok) return parsed;
  if (parsed.session.userId !== uid) {
    return { ok: false, reason: "account_mismatch" };
  }
  return parsed;
}

export function validateResumableQuizForRoute(
  result: ResumeLoadResult,
  expected: {
    userId: string;
    roundId: string;
    scopeKey: string;
    allowedQuestionIds?: ReadonlySet<string> | null;
  },
): ResumeLoadResult {
  if (!result.ok) return result;
  const { session } = result;
  if (session.userId !== expected.userId) {
    return { ok: false, reason: "account_mismatch" };
  }
  if (session.roundId !== expected.roundId) {
    return { ok: false, reason: "round_mismatch" };
  }
  if (session.scopeKey !== expected.scopeKey) {
    return { ok: false, reason: "scope_mismatch" };
  }
  if (session.complete) {
    return { ok: false, reason: "already_completed" };
  }
  if (expected.allowedQuestionIds) {
    for (const id of session.questionIds) {
      if (!expected.allowedQuestionIds.has(id)) {
        return { ok: false, reason: "missing_questions" };
      }
    }
  }
  return result;
}

const listeners = new Set<() => void>();
let cachedUid: string | null = null;
let cachedRaw: string | null | undefined = undefined;
let cachedSession: ResumableQuizSession | null = null;

function notifyResumeListeners() {
  cachedRaw = undefined;
  for (const listener of listeners) listener();
}

export function subscribeResumableQuiz(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", listener);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", listener);
    }
  };
}

/** 舊頁的背景存檔不可覆蓋另一頁已推進的同輪位置，也不可復活已放棄的輪次。 */
export function ownsResumeSnapshot(
  saved: ResumableQuizSession | null,
  roundId: string,
  lastWrite: number | undefined,
): boolean {
  return lastWrite === undefined || (saved?.roundId === roundId && saved.updatedAt === lastWrite);
}

export function writeResumableQuiz(
  session: ResumableQuizSession,
  storage?: QuizResumeStorageLike | null,
): { ok: true; bytes: number } | { ok: false; reason: "storage_failed" } {
  const uid = session.userId.trim();
  if (!uid) return { ok: false, reason: "storage_failed" };
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return { ok: false, reason: "storage_failed" };
  try {
    const serialized = JSON.stringify(session);
    store.setItem(quizResumeStorageKey(uid), serialized);
    if (storage === undefined) notifyResumeListeners();
    return { ok: true, bytes: serialized.length };
  } catch {
    return { ok: false, reason: "storage_failed" };
  }
}

export function clearResumableQuiz(
  userId: string | null | undefined,
  options?: { roundId?: string; storage?: QuizResumeStorageLike | null },
): void {
  const uid = typeof userId === "string" ? userId.trim() : "";
  if (!uid) return;
  const store = options?.storage === undefined ? defaultStorage() : options.storage;
  if (!store) return;
  const key = quizResumeStorageKey(uid);
  try {
    if (options?.roundId) {
      const current = readResumableQuiz(uid, store);
      if (current.ok && current.session.roundId !== options.roundId) {
        return;
      }
    }
    store.removeItem(key);
  } catch {
    // ignore
  }
  if (options?.storage === undefined) {
    if (cachedUid === uid) {
      cachedRaw = null;
      cachedSession = null;
    }
    notifyResumeListeners();
  }
}

export function readResumableQuizSnapshot(userId: string | null): ResumableQuizSession | null {
  const uid = typeof userId === "string" ? userId.trim() : "";
  if (!uid) return null;
  const store = defaultStorage();
  if (!store) return null;
  let raw: string | null = null;
  try {
    raw = store.getItem(quizResumeStorageKey(uid));
  } catch {
    return null;
  }
  if (uid === cachedUid && raw === cachedRaw) return cachedSession;
  cachedUid = uid;
  cachedRaw = raw;
  const parsed = parseResumableQuizRaw(raw);
  cachedSession = parsed.ok && parsed.session.userId === uid ? parsed.session : null;
  return cachedSession;
}

/** 還原選項排列陣列對照表（供 ChapterQuizRunner 同步初始化） */
export function buildOptionOrdersMap(
  session: Pick<ResumableQuizSession, "questionIds" | "optionOrders">,
): Record<string, OptionKey[]> {
  const out: Record<string, OptionKey[]> = {};
  for (let i = 0; i < session.questionIds.length; i++) {
    const id = session.questionIds[i];
    const decoded = decodeOptionOrder(session.optionOrders[i]);
    out[id] = decoded ?? [...OPTION_KEYS];
  }
  return out;
}

export function resumeErrorCopy(reason: ResumeLoadErrorReason): {
  title: string;
  body: string;
  canRetryLoad?: boolean;
} {
  switch (reason) {
    case "not_logged_in":
      return {
        title: "目前未登入，無法接續這輪刷題",
        body: "未登入狀態不會保存刷題進度。請先登入原帳號，或以訪客身分重新開始一輪練習",
      };
    case "storage_failed":
      return {
        title: "無法讀取本機暫存進度",
        body: "瀏覽器可能停用了本機儲存或處於私密瀏覽模式，無法接續先前的題組。你可以重新開始一輪練習",
      };
    case "unsupported_version":
      return {
        title: "這筆續答暫存是舊格式，無法直接接續",
        body: "系統已更新續答資料格式，先前的本機暫存無法還原。已送出的作答紀錄不受影響，請重新開始一輪練習",
      };
    case "corrupt":
      return {
        title: "本機續答資料不完整，無法接續",
        body: "暫存資料已損壞，為避免誤換題目，系統沒有自動抽新題。已送出的作答紀錄不受影響，請重新開始",
      };
    case "account_mismatch":
      return {
        title: "這個帳號沒有對應的接續進度",
        body: "續答暫存依帳號隔離，無法跨帳號還原其他人的題組。請確認目前登入帳號或重新開始",
      };
    case "round_mismatch":
      return {
        title: "無法接續這一輪刷題",
        body: "這台裝置已開啟較新的刷題進度，或這輪暫存已被放棄／清除。已送出的作答紀錄不受影響，請重新開始",
      };
    case "scope_mismatch":
      return {
        title: "這筆暫存的範圍與目前頁面不符",
        body: "為避免載入錯誤範圍的題目，系統沒有自動改抽新題。你可以重新開始目前範圍的練習",
      };
    case "missing_questions":
      return {
        title: "部分題目已變更或不在目前範圍內",
        body: "原題組有題目已異動，無法完整還原同一組題目。已送出的作答紀錄不受影響，請重新開始一輪練習",
      };
    case "already_completed":
      return {
        title: "這輪刷題已經完成了",
        body: "這組練習已結束，可以直接開始新一輪練習",
      };
    case "load_failed":
      return {
        title: "暫時讀不到原題組內容",
        body: "請確認網路連線後再試一次，或改為重新開始一輪練習",
        canRetryLoad: true,
      };
    case "not_found":
    default:
      return {
        title: "找不到可接續的本機進度",
        body: "本機暫存可能已被清除、放棄，或是在其他裝置開始的練習。已送出的作答紀錄不受影響，請重新開始",
      };
  }
}
