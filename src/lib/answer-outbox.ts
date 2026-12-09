import { ACCOUNT_CHANGED_ANSWER_COPY, ACCOUNT_CHANGED_REASON } from "./account-guard";
import { paperKeyOf, VALID_OPTION_SET, type SubmitAnswersResult } from "./answer-grading";
import {
  DONT_KNOW_OPTION,
  isValidMarks,
  normalizeAnswerSeconds,
} from "./answer-marks";
import type { OptionKey } from "./quiz-utils";

/** 作答選項：A–D，或 "" 表示「不會，看答案」 */
export type AnswerOption = OptionKey | "";

/** 舊版未分帳號的 key（上線前殘留直接清除，避免共用電腦跨帳號誤補送） */
export const LEGACY_ANSWER_OUTBOX_KEY = "answers:outbox:v1";
/** 舊版（v1）單一陣列分帳號 key（18a 起自動搬移到每題一鍵 v2，避免跨分頁讀寫互蓋） */
export const ANSWER_OUTBOX_PREFIX = "answers:outbox:v1:";
/** 新版（v2）每題獨立 key 前綴：answers:outbox:v2:<uid>:<questionId>（18a #3） */
export const ANSWER_OUTBOX_ITEM_PREFIX = "answers:outbox:v2:";
/** W1 標記待補送每題獨立 key 前綴：marks:outbox:v1:<uid>:<questionId> */
export const MARK_OUTBOX_ITEM_PREFIX = "marks:outbox:v1:";
/** W1 非 keyed storage 退路用的單一陣列標記 key 前綴 */
export const MARK_OUTBOX_ARRAY_PREFIX = "marks:outbox:arr:v1:";
/** 永久失敗清單 key 前綴：answers-outbox-failed:<uid>（18a #5） */
export const ANSWER_OUTBOX_FAILED_PREFIX = "answers-outbox-failed:";
/** 暫時性錯誤指數退避狀態 key 前綴（18a #5） */
export const ANSWER_OUTBOX_BACKOFF_PREFIX = "answers:outbox:backoff:v1:";

export const ANSWER_OUTBOX_MAX = 2000;
/** 單筆永久失敗重試次數上限（超過 5 次移入失敗清單，不再重試，也不靜默丟棄） */
export const ANSWER_OUTBOX_MAX_TRIES = 5;
/** 單筆暫存／失敗清單有效期限（超過 30 天即過期清除） */
export const ANSWER_OUTBOX_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
/** 暫時性錯誤退避初始延遲（15 秒）與上限（10 分鐘） */
export const ANSWER_OUTBOX_BACKOFF_BASE_MS = 15_000;
export const ANSWER_OUTBOX_BACKOFF_MAX_MS = 10 * 60 * 1000;
/** 單次補送執行最多送幾批（4 × 500 = 2,000，涵蓋完整佇列上限且遇錯即停） */
export const ANSWER_OUTBOX_MAX_BATCHES_PER_FLUSH = 4;

export const ANSWER_OUTBOX_FLUSHED_EVENT = "answers:outbox-flushed";
export const ANSWER_OUTBOX_ENQUEUED_EVENT = "answers:outbox-enqueued";
export const ANSWER_OUTBOX_CHANGED_EVENT = "answers:outbox-changed";
export const ANSWER_OUTBOX_LOCK_PREFIX = "answers-outbox:";
export const ANSWER_OUTBOX_STORAGE_LOCK_PREFIX = "answers:outbox:lock:v1:";
/** 不支援 navigator.locks 時退回 localStorage 短鎖的預設到期時間（30 秒，避免分頁當掉後永久鎖住） */
export const ANSWER_OUTBOX_LOCK_TTL_MS = 30_000;
/** 章節交卷先暫存再送時的「送出中」標記有效時間（30 秒；關頁 pagehide 會立即解除，異常中斷則逾時後自動補送） */
export const ANSWER_OUTBOX_IN_FLIGHT_TTL_MS = 30_000;

const MOCK_RECORDED_FLAG_PREFIX = "mock-exam:recorded:";

/** 單批送出上限：保守低於 submitAnswers 的 1,000 筆／60 份考卷上限，同時對齊資料庫 500 筆 RPC 上限 */
export const FLUSH_BATCH_MAX_ROWS = 500;
export const FLUSH_BATCH_MAX_PAPERS = 50;

export type AnswerSaveStatus = "idle" | "saving" | "saved" | "queued" | "failed" | "account_changed";

export const ANSWER_SAVE_STATUS_COPY: Record<Exclude<AnswerSaveStatus, "idle">, string> = {
  saving: "儲存中…",
  saved: "作答已記錄，答錯的題目已收進錯題管理。",
  queued: "網路不穩，作答先存在這台裝置，連上網路後會自動補送",
  failed: "這次作答沒有存到，請再試一次",
  account_changed: ACCOUNT_CHANGED_ANSWER_COPY,
};

/** 管理者預覽待發布修訂作答時的固定提示（18b #10） */
export const PREVIEW_MODE_NO_RECORD_COPY = "預覽模式：這次作答不計入個人統計";

export interface OutboxEntry {
  questionId: string;
  selectedOption: AnswerOption;
  at: number;
  tries: number;
  /** 作答秒數（0–300；未計時省略或為 0） */
  seconds?: number;
  /** 是否標記不確定（僅 true 時存） */
  unsure?: boolean;
  /** 模擬考項目對應的入帳旗標鍵（mock-exam:recorded:<uid>:<paper>:<group>:<startedAt>），補送成功後寫入 "1"（16c #10） */
  recordedFlag?: string;
  /** 送出中標記到期時間（ms）；未到期前背景補送會跳過，避免與正在送出的交卷請求重複送出（16c #16） */
  inFlightUntil?: number;
}

export interface MarkOutboxEntry {
  questionId: string;
  marks: number;
  at: number;
  tries: number;
}

export interface FailedOutboxEntry {
  questionId: string;
  selectedOption: AnswerOption;
  reason: string;
  at: number;
  failedAt: number;
  seconds?: number;
  unsure?: boolean;
  recordedFlag?: string;
}

export interface OutboxBackoffState {
  failures: number;
  nextRetryAt: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly length?: number;
  key?(index: number): string | null;
}

interface KeyedStorage extends StorageLike {
  readonly length: number;
  key(index: number): string | null;
}

export interface LockManagerLike {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
}

export interface EnqueueOutboxResult {
  /** 是否真的成功寫入 localStorage（無 userId、無有效題目或 storage 寫入失敗皆為 false） */
  written: boolean;
  entries: OutboxEntry[];
}

export type SubmitAnswersFn = (
  rows: {
    questionId: string;
    selectedOption: string;
    isCorrect?: boolean;
    seconds?: number;
    unsure?: boolean;
  }[],
  quizMode: string,
  expectedUserId?: string,
) => Promise<SubmitAnswersResult>;

export interface SetAnswerMarksResponse {
  ok: boolean;
  reason?: string;
  retryable?: boolean;
  marks?: number;
}

export type SetAnswerMarksFn = (
  questionId: string,
  marks: number,
  expectedUserId?: string | null,
) => Promise<SetAnswerMarksResponse>;

function normalizeUserId(userId: string | null | undefined): string | null {
  if (typeof userId !== "string") return null;
  const trimmed = userId.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isKeyedStorage(store: StorageLike): store is KeyedStorage {
  return typeof store.length === "number" && typeof store.key === "function";
}

export function answerOutboxKey(userId: string): string {
  return `${ANSWER_OUTBOX_PREFIX}${userId}`;
}

export function answerOutboxItemPrefix(userId: string): string {
  return `${ANSWER_OUTBOX_ITEM_PREFIX}${userId}:`;
}

export function answerOutboxItemKey(userId: string, questionId: string): string {
  return `${ANSWER_OUTBOX_ITEM_PREFIX}${userId}:${questionId}`;
}

export function markOutboxItemPrefix(userId: string): string {
  return `${MARK_OUTBOX_ITEM_PREFIX}${userId}:`;
}

export function markOutboxItemKey(userId: string, questionId: string): string {
  return `${MARK_OUTBOX_ITEM_PREFIX}${userId}:${questionId}`;
}

function markOutboxArrayKey(userId: string): string {
  return `${MARK_OUTBOX_ARRAY_PREFIX}${userId}`;
}

export function answerOutboxFailedKey(userId: string): string {
  return `${ANSWER_OUTBOX_FAILED_PREFIX}${userId}`;
}

export function answerOutboxBackoffKey(userId: string): string {
  return `${ANSWER_OUTBOX_BACKOFF_PREFIX}${userId}`;
}

export function answerOutboxLockName(userId: string): string {
  return `${ANSWER_OUTBOX_LOCK_PREFIX}${userId}`;
}

export function answerOutboxStorageLockKey(userId: string): string {
  return `${ANSWER_OUTBOX_STORAGE_LOCK_PREFIX}${userId}`;
}

function defaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function dispatchWindowEvent(name: string): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(name));
  } catch {
    // ignore
  }
}

/** 計算第 N 次連續暫時性錯誤後的退避毫秒數（15s → 30s → 60s → … → 上限 10 分鐘）。 */
export function computeOutboxBackoffMs(consecutiveFailures: number): number {
  if (!Number.isFinite(consecutiveFailures) || consecutiveFailures <= 0) return 0;
  const exponent = Math.min(Math.floor(consecutiveFailures) - 1, 10);
  return Math.min(ANSWER_OUTBOX_BACKOFF_BASE_MS * 2 ** exponent, ANSWER_OUTBOX_BACKOFF_MAX_MS);
}

/** 將伺服器／補送錯誤代碼轉為學生看得懂的中文原因。 */
export function formatOutboxErrorReason(reason?: string): string {
  if (!reason) return "伺服器拒絕儲存，請再試一次";
  switch (reason) {
    case ACCOUNT_CHANGED_REASON:
      return ACCOUNT_CHANGED_ANSWER_COPY;
    case "not_logged_in":
      return "登入狀態已失效，請重新登入後再試";
    case "invalid_question_ids":
    case "bad_rows":
      return "題號已失效或格式不符";
    case "invalid_rows":
    case "invalid_quiz_mode":
      return "作答資料格式不符";
    case "too_many_rows":
    case "too_many_papers":
      return "單次送出題數超過伺服器上限";
    case "answer_data_unavailable":
      return "題庫答案暫時無法讀取，請稍後再試";
    case "rows_rejected_by_db":
      return "題庫查無這些題目，無法寫入紀錄";
    case "partial_write_mismatch":
    case "partial_rejected":
      return "部分題目未能寫入資料庫";
    case "network_error":
      return "網路連線中斷";
    default:
      if (reason.startsWith("bad_row")) return "題號已失效或格式不符";
      return "伺服器拒絕儲存，請再試一次";
  }
}

/** 清除舊版未帶使用者 id 的 outbox key（上線前無需遷移）。 */
export function clearLegacyOutbox(storage?: StorageLike | null): void {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;
  try {
    store.removeItem(LEGACY_ANSWER_OUTBOX_KEY);
  } catch {
    // 無痕視窗或停用 storage 時略過
  }
}

function normalizeEntry(raw: unknown, now: number): OutboxEntry | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.questionId !== "string" || obj.questionId.trim().length === 0) return null;
  if (typeof obj.selectedOption !== "string") return null;
  const isDontKnow = obj.selectedOption === DONT_KNOW_OPTION;
  const opt = isDontKnow ? DONT_KNOW_OPTION : obj.selectedOption.trim().toUpperCase();
  if (!isDontKnow && !VALID_OPTION_SET.has(opt)) return null;
  if (typeof obj.at !== "number" || !Number.isFinite(obj.at)) return null;
  if (now - obj.at > ANSWER_OUTBOX_MAX_AGE_MS) return null;

  const rawTries = obj.tries;
  const tries =
    typeof rawTries === "number" && Number.isFinite(rawTries) && rawTries >= 0
      ? Math.floor(rawTries)
      : 0;
  if (tries > ANSWER_OUTBOX_MAX_TRIES) return null;

  const entry: OutboxEntry = {
    questionId: obj.questionId,
    selectedOption: opt as AnswerOption,
    at: obj.at,
    tries,
  };
  const seconds = normalizeAnswerSeconds(obj.seconds);
  if (seconds > 0) entry.seconds = seconds;
  if (obj.unsure === true && opt !== DONT_KNOW_OPTION) entry.unsure = true;
  if (
    typeof obj.recordedFlag === "string" &&
    obj.recordedFlag.startsWith(MOCK_RECORDED_FLAG_PREFIX) &&
    obj.recordedFlag.length <= 200
  ) {
    entry.recordedFlag = obj.recordedFlag;
  }
  if (
    typeof obj.inFlightUntil === "number" &&
    Number.isFinite(obj.inFlightUntil) &&
    obj.inFlightUntil > now
  ) {
    entry.inFlightUntil = obj.inFlightUntil;
  }
  return entry;
}

function normalizeMarkEntry(raw: unknown, now: number): MarkOutboxEntry | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.questionId !== "string" || obj.questionId.trim().length === 0) return null;
  if (!isValidMarks(obj.marks)) return null;
  if (typeof obj.at !== "number" || !Number.isFinite(obj.at)) return null;
  if (now - obj.at > ANSWER_OUTBOX_MAX_AGE_MS) return null;

  const rawTries = obj.tries;
  const tries =
    typeof rawTries === "number" && Number.isFinite(rawTries) && rawTries >= 0
      ? Math.floor(rawTries)
      : 0;
  if (tries > ANSWER_OUTBOX_MAX_TRIES) return null;

  return {
    questionId: obj.questionId,
    marks: obj.marks,
    at: obj.at,
    tries,
  };
}

function normalizeFailedEntry(raw: unknown, now: number): FailedOutboxEntry | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.questionId !== "string" || obj.questionId.trim().length === 0) return null;
  if (typeof obj.selectedOption !== "string") return null;
  const isDontKnow = obj.selectedOption === DONT_KNOW_OPTION;
  const opt = isDontKnow ? DONT_KNOW_OPTION : obj.selectedOption.trim().toUpperCase();
  if (!isDontKnow && !VALID_OPTION_SET.has(opt)) return null;
  if (typeof obj.at !== "number" || !Number.isFinite(obj.at)) return null;
  const failedAt =
    typeof obj.failedAt === "number" && Number.isFinite(obj.failedAt) ? obj.failedAt : obj.at;
  if (now - obj.at > ANSWER_OUTBOX_MAX_AGE_MS && now - failedAt > ANSWER_OUTBOX_MAX_AGE_MS) {
    return null;
  }
  const reason =
    typeof obj.reason === "string" && obj.reason.trim().length > 0
      ? obj.reason.trim().slice(0, 200)
      : "submit_failed";

  const entry: FailedOutboxEntry = {
    questionId: obj.questionId,
    selectedOption: opt as AnswerOption,
    reason,
    at: obj.at,
    failedAt,
  };
  const seconds = normalizeAnswerSeconds(obj.seconds);
  if (seconds > 0) entry.seconds = seconds;
  if (obj.unsure === true && opt !== DONT_KNOW_OPTION) entry.unsure = true;
  if (
    typeof obj.recordedFlag === "string" &&
    obj.recordedFlag.startsWith(MOCK_RECORDED_FLAG_PREFIX) &&
    obj.recordedFlag.length <= 200
  ) {
    entry.recordedFlag = obj.recordedFlag;
  }
  return entry;
}

/**
 * 合併既有的與新進的 outbox 項目：
 * - 丟棄超過 5 次永久失敗或超過 30 天的舊項目
 * - 同題只留最新一筆（at 較大者優先；at 相同時新進覆蓋舊值）
 * - 依時間順序保留最新 max 筆（預設 2,000 筆）
 */
export function mergeOutboxEntries(
  existing: readonly OutboxEntry[],
  incoming: readonly OutboxEntry[],
  max = ANSWER_OUTBOX_MAX,
  now = Date.now(),
): OutboxEntry[] {
  const byId = new Map<string, { entry: OutboxEntry; seq: number }>();
  let seq = 0;

  for (const raw of existing) {
    const entry = normalizeEntry(raw, now);
    if (!entry) continue;
    const prev = byId.get(entry.questionId);
    if (!prev || entry.at >= prev.entry.at) {
      byId.set(entry.questionId, { entry, seq: seq++ });
    }
  }
  for (const raw of incoming) {
    const entry = normalizeEntry(raw, now);
    if (!entry) continue;
    const prev = byId.get(entry.questionId);
    if (!prev || entry.at >= prev.entry.at) {
      byId.set(entry.questionId, { entry, seq: seq++ });
    }
  }

  const ordered = [...byId.values()]
    .sort((a, b) => a.entry.at - b.entry.at || a.seq - b.seq)
    .map((x) => x.entry);

  if (max <= 0) return [];
  return ordered.length > max ? ordered.slice(ordered.length - max) : ordered;
}

export function parseOutbox(
  raw: unknown,
  max = ANSWER_OUTBOX_MAX,
  now = Date.now(),
): OutboxEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: OutboxEntry[] = [];
  for (const item of raw) {
    const entry = normalizeEntry(item, now);
    if (entry) valid.push(entry);
  }
  return mergeOutboxEntries([], valid, max, now);
}

function readSingleItemKey(store: StorageLike, key: string, now: number): OutboxEntry | null {
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    return normalizeEntry(JSON.parse(raw), now);
  } catch {
    return null;
  }
}

function writeSingleItemKey(
  store: StorageLike,
  uid: string,
  entry: OutboxEntry,
  now: number,
  options?: { overwriteIfOlder?: boolean },
): boolean {
  const key = answerOutboxItemKey(uid, entry.questionId);
  if (!options?.overwriteIfOlder) {
    const existing = readSingleItemKey(store, key, now);
    if (existing && existing.at > entry.at) {
      return true;
    }
  }
  try {
    store.setItem(key, JSON.stringify(entry));
    return true;
  } catch {
    return false;
  }
}

/**
 * 讀取並自動搬移舊版單一陣列 key（answers:outbox:v1:<uid>）到新版每題獨立鍵（answers:outbox:v2:<uid>:<qid>）。
 * 若搬移過程遇到容量不足，保留舊鍵並回傳未搬移的項目，確保舊資料絕不遺失。
 */
function migrateV1OutboxIfPresent(
  uid: string,
  store: KeyedStorage,
  now: number,
): OutboxEntry[] {
  const legacyKey = answerOutboxKey(uid);
  let raw: string | null = null;
  try {
    raw = store.getItem(legacyKey);
  } catch {
    return [];
  }
  if (!raw) return [];

  let entries: OutboxEntry[];
  try {
    entries = parseOutbox(JSON.parse(raw), ANSWER_OUTBOX_MAX, now);
  } catch {
    try {
      store.removeItem(legacyKey);
    } catch {
      // ignore
    }
    return [];
  }

  if (entries.length === 0) {
    try {
      store.removeItem(legacyKey);
    } catch {
      // ignore
    }
    return [];
  }

  let allMigrated = true;
  for (const entry of entries) {
    if (!writeSingleItemKey(store, uid, entry, now)) {
      allMigrated = false;
    }
  }
  if (allMigrated) {
    try {
      store.removeItem(legacyKey);
    } catch {
      // ignore
    }
    return [];
  }
  return entries;
}

function collectV2KeysForUser(uid: string, store: KeyedStorage): string[] {
  const prefix = answerOutboxItemPrefix(uid);
  const keys: string[] = [];
  for (let i = 0; i < store.length; i += 1) {
    const k = store.key(i);
    if (k && k.startsWith(prefix)) keys.push(k);
  }
  return keys;
}

function enforceV2Max(
  uid: string,
  store: KeyedStorage,
  entries: OutboxEntry[],
  max: number,
): OutboxEntry[] {
  if (max <= 0) {
    for (const e of entries) {
      try {
        store.removeItem(answerOutboxItemKey(uid, e.questionId));
      } catch {
        // ignore
      }
    }
    return [];
  }
  if (entries.length <= max) return entries;
  const dropCount = entries.length - max;
  const toDrop = entries.slice(0, dropCount);
  for (const e of toDrop) {
    try {
      store.removeItem(answerOutboxItemKey(uid, e.questionId));
    } catch {
      // ignore
    }
  }
  return entries.slice(dropCount);
}

export function readOutbox(
  userId: string | null | undefined,
  storage?: StorageLike | null,
  now = Date.now(),
): OutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];

  if (isKeyedStorage(store)) {
    const unmigratedV1 = migrateV1OutboxIfPresent(uid, store, now);
    const keys = collectV2KeysForUser(uid, store);
    const v2Entries: OutboxEntry[] = [];
    for (const key of keys) {
      const entry = readSingleItemKey(store, key, now);
      if (entry) {
        v2Entries.push(entry);
      } else {
        // 過期、超過重試上限或損壞的單題鍵順手清理
        try {
          store.removeItem(key);
        } catch {
          // ignore
        }
      }
    }
    const merged = mergeOutboxEntries(unmigratedV1, v2Entries, Number.MAX_SAFE_INTEGER, now);
    return enforceV2Max(uid, store, merged, ANSWER_OUTBOX_MAX);
  }

  try {
    const raw = store.getItem(answerOutboxKey(uid));
    if (!raw) return [];
    return parseOutbox(JSON.parse(raw), ANSWER_OUTBOX_MAX, now);
  } catch {
    return [];
  }
}

export function writeOutbox(
  userId: string | null | undefined,
  entries: readonly OutboxEntry[],
  storage?: StorageLike | null,
): boolean {
  const uid = normalizeUserId(userId);
  if (!uid) return false;
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return false;

  if (isKeyedStorage(store)) {
    try {
      const existingKeys = new Set(collectV2KeysForUser(uid, store));
      const keepKeys = new Set<string>();
      for (const entry of entries) {
        const key = answerOutboxItemKey(uid, entry.questionId);
        keepKeys.add(key);
        store.setItem(key, JSON.stringify(entry));
      }
      for (const oldKey of existingKeys) {
        if (!keepKeys.has(oldKey)) store.removeItem(oldKey);
      }
      store.removeItem(answerOutboxKey(uid));
      return true;
    } catch {
      return false;
    }
  }

  try {
    const key = answerOutboxKey(uid);
    if (entries.length === 0) {
      store.removeItem(key);
    } else {
      store.setItem(key, JSON.stringify(entries));
    }
    return true;
  } catch {
    // 無痕視窗或容量滿時回傳 false，交由呼叫端顯示未存到提醒
    return false;
  }
}

export function enqueueOutbox(
  userId: string | null | undefined,
  rows: readonly {
    questionId: string;
    selectedOption: string;
    at?: number;
    tries?: number;
    seconds?: number;
    unsure?: boolean;
    recordedFlag?: string;
    inFlightUntil?: number;
  }[],
  storage?: StorageLike | null,
  max = ANSWER_OUTBOX_MAX,
  now = Date.now(),
  options?: { notifyEnqueued?: boolean },
): EnqueueOutboxResult {
  const uid = normalizeUserId(userId);
  if (!uid) return { written: false, entries: [] };
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return { written: false, entries: [] };

  const incomingRaw: OutboxEntry[] = [];
  for (const r of rows) {
    const entry = normalizeEntry(
      {
        questionId: r.questionId,
        selectedOption: r.selectedOption,
        at: r.at ?? now,
        tries: r.tries ?? 0,
        seconds: r.seconds,
        unsure: r.unsure,
        recordedFlag: r.recordedFlag,
        inFlightUntil: r.inFlightUntil,
      },
      now,
    );
    if (entry) incomingRaw.push(entry);
  }
  const incoming = mergeOutboxEntries([], incomingRaw, max, now);
  if (incoming.length === 0) {
    return { written: false, entries: readOutbox(uid, store, now) };
  }

  let written = true;
  let entries: OutboxEntry[];

  if (isKeyedStorage(store)) {
    // 每題寫入獨立 key（answers:outbox:v2:<uid>:<qid>）：
    // 兩分頁即使同時讀到空佇列再各自新增不同題目，各自寫不同 key 也不會互蓋（18a #3）。
    for (const entry of incoming) {
      if (!writeSingleItemKey(store, uid, entry, now)) {
        written = false;
      }
    }
    const all = readOutbox(uid, store, now);
    entries = enforceV2Max(uid, store, all, max);
  } else {
    const existing = readOutbox(uid, store, now);
    const merged = mergeOutboxEntries(existing, incoming, max, now);
    if (merged.length === 0) return { written: false, entries: existing };
    written = writeOutbox(uid, merged, store);
    entries = written ? merged : existing;
  }

  // W1：同一題有新的作答進 outbox 時，清掉該題還沒送出的舊標記，避免舊標記蓋到新紀錄
  if (written) {
    removeMarkOutboxEntries(
      uid,
      incoming.map((e) => ({ questionId: e.questionId, at: e.at })),
      store,
      now,
    );
  }

  if (written && storage === undefined && options?.notifyEnqueued !== false) {
    const hasReadyIncoming = incoming.some(
      (e) => e.inFlightUntil === undefined || e.inFlightUntil <= now,
    );
    if (hasReadyIncoming) {
      dispatchWindowEvent(ANSWER_OUTBOX_ENQUEUED_EVENT);
    }
  }
  return { written, entries };
}

// ===== W1 錯題標記 outbox（marks:outbox:v1:<uid>:<questionId>） =====

function readSingleMarkKey(store: StorageLike, key: string, now: number): MarkOutboxEntry | null {
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    return normalizeMarkEntry(JSON.parse(raw), now);
  } catch {
    return null;
  }
}

function collectMarkKeysForUser(uid: string, store: KeyedStorage): string[] {
  const prefix = markOutboxItemPrefix(uid);
  const keys: string[] = [];
  for (let i = 0; i < store.length; i += 1) {
    const k = store.key(i);
    if (k && k.startsWith(prefix)) keys.push(k);
  }
  return keys;
}

function writeMarkArrayFallback(
  uid: string,
  entries: readonly MarkOutboxEntry[],
  store: StorageLike,
): boolean {
  try {
    const key = markOutboxArrayKey(uid);
    if (entries.length === 0) store.removeItem(key);
    else store.setItem(key, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function readMarkOutbox(
  userId: string | null | undefined,
  storage?: StorageLike | null,
  now = Date.now(),
): MarkOutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];

  if (isKeyedStorage(store)) {
    const keys = collectMarkKeysForUser(uid, store);
    const out: MarkOutboxEntry[] = [];
    for (const key of keys) {
      const entry = readSingleMarkKey(store, key, now);
      if (entry) {
        out.push(entry);
      } else {
        try {
          store.removeItem(key);
        } catch {
          // ignore
        }
      }
    }
    return out.sort((a, b) => a.at - b.at);
  }

  try {
    const raw = store.getItem(markOutboxArrayKey(uid));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const byId = new Map<string, MarkOutboxEntry>();
    for (const item of parsed) {
      const entry = normalizeMarkEntry(item, now);
      if (!entry) continue;
      const prev = byId.get(entry.questionId);
      if (!prev || entry.at >= prev.at) byId.set(entry.questionId, entry);
    }
    return [...byId.values()].sort((a, b) => a.at - b.at);
  } catch {
    return [];
  }
}

export function enqueueMarkOutbox(
  userId: string | null | undefined,
  rows: readonly { questionId: string; marks: number; at?: number; tries?: number }[],
  storage?: StorageLike | null,
  max = ANSWER_OUTBOX_MAX,
  now = Date.now(),
  options?: { notifyEnqueued?: boolean },
): { written: boolean; entries: MarkOutboxEntry[] } {
  const uid = normalizeUserId(userId);
  if (!uid) return { written: false, entries: [] };
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return { written: false, entries: [] };

  const byId = new Map<string, MarkOutboxEntry>();
  for (const r of rows) {
    const entry = normalizeMarkEntry(
      { questionId: r.questionId, marks: r.marks, at: r.at ?? now, tries: r.tries ?? 0 },
      now,
    );
    if (!entry) continue;
    const prev = byId.get(entry.questionId);
    if (!prev || entry.at >= prev.at) byId.set(entry.questionId, entry);
  }
  const incoming = [...byId.values()];
  if (incoming.length === 0) {
    return { written: false, entries: readMarkOutbox(uid, store, now) };
  }

  let written = true;
  let entries: MarkOutboxEntry[];

  if (isKeyedStorage(store)) {
    for (const entry of incoming) {
      const key = markOutboxItemKey(uid, entry.questionId);
      const existing = readSingleMarkKey(store, key, now);
      if (existing && existing.at > entry.at) continue;
      try {
        store.setItem(key, JSON.stringify(entry));
      } catch {
        written = false;
      }
    }
    const all = readMarkOutbox(uid, store, now);
    if (all.length > max && max > 0) {
      const drop = all.slice(0, all.length - max);
      for (const d of drop) {
        try {
          store.removeItem(markOutboxItemKey(uid, d.questionId));
        } catch {
          // ignore
        }
      }
      entries = all.slice(all.length - max);
    } else {
      entries = all;
    }
  } else {
    const existing = readMarkOutbox(uid, store, now);
    const mergedMap = new Map<string, MarkOutboxEntry>();
    for (const e of existing) mergedMap.set(e.questionId, e);
    for (const e of incoming) {
      const prev = mergedMap.get(e.questionId);
      if (!prev || e.at >= prev.at) mergedMap.set(e.questionId, e);
    }
    const merged = [...mergedMap.values()].sort((a, b) => a.at - b.at);
    const trimmed = max > 0 && merged.length > max ? merged.slice(merged.length - max) : merged;
    written = writeMarkArrayFallback(uid, trimmed, store);
    entries = written ? trimmed : existing;
  }

  if (written && storage === undefined && options?.notifyEnqueued !== false) {
    dispatchWindowEvent(ANSWER_OUTBOX_ENQUEUED_EVENT);
  }
  return { written, entries };
}

export function removeMarkOutboxEntries(
  userId: string | null | undefined,
  targets: readonly Pick<MarkOutboxEntry, "questionId" | "at">[],
  storage?: StorageLike | null,
  now = Date.now(),
): MarkOutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];
  if (targets.length === 0) return readMarkOutbox(uid, store, now);

  const targetAtById = new Map<string, number>();
  for (const t of targets) {
    const prev = targetAtById.get(t.questionId);
    if (prev === undefined || t.at > prev) targetAtById.set(t.questionId, t.at);
  }

  if (isKeyedStorage(store)) {
    for (const [questionId, targetAt] of targetAtById) {
      const key = markOutboxItemKey(uid, questionId);
      const existing = readSingleMarkKey(store, key, now);
      if (!existing || existing.at <= targetAt) {
        try {
          store.removeItem(key);
        } catch {
          // ignore
        }
      }
    }
    return readMarkOutbox(uid, store, now);
  }

  const current = readMarkOutbox(uid, store, now);
  const remaining = current.filter((entry) => {
    const targetAt = targetAtById.get(entry.questionId);
    return targetAt === undefined || entry.at > targetAt;
  });
  writeMarkArrayFallback(uid, remaining, store);
  return remaining;
}

export function clearMarkOutbox(
  userId: string | null | undefined,
  storage?: StorageLike | null,
): void {
  const uid = normalizeUserId(userId);
  if (!uid) return;
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;

  if (isKeyedStorage(store)) {
    for (const key of collectMarkKeysForUser(uid, store)) {
      try {
        store.removeItem(key);
      } catch {
        // ignore
      }
    }
  }
  try {
    store.removeItem(markOutboxArrayKey(uid));
  } catch {
    // ignore
  }
}

function bumpMarkEntryTries(
  uid: string,
  entry: MarkOutboxEntry,
  storage: StorageLike | null | undefined,
  now: number,
  dropImmediately = false,
): void {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;
  const nextTries = entry.tries + 1;
  if (dropImmediately || nextTries > ANSWER_OUTBOX_MAX_TRIES) {
    removeMarkOutboxEntries(uid, [{ questionId: entry.questionId, at: entry.at }], store, now);
    return;
  }
  const updated: MarkOutboxEntry = { ...entry, tries: nextTries };
  if (isKeyedStorage(store)) {
    const key = markOutboxItemKey(uid, entry.questionId);
    const existing = readSingleMarkKey(store, key, now);
    if (!existing || existing.at > entry.at) return;
    try {
      store.setItem(key, JSON.stringify(updated));
    } catch {
      // ignore
    }
  } else {
    const current = readMarkOutbox(uid, store, now);
    const next = current.map((e) =>
      e.questionId === entry.questionId && e.at <= entry.at ? updated : e,
    );
    writeMarkArrayFallback(uid, next, store);
  }
}

/**
 * 解除指定項目的「送出中（inFlightUntil）」標記（交卷送出失敗、換帳號或 pagehide 關頁時呼叫），
 * 讓這些暫存答案立刻可以被全站補送機制接手送出。
 */
export function clearOutboxInFlight(
  userId: string | null | undefined,
  targets: readonly Pick<OutboxEntry, "questionId" | "at">[],
  storage?: StorageLike | null,
  now = Date.now(),
  options?: { notifyEnqueued?: boolean },
): OutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];
  if (targets.length === 0) return readOutbox(uid, store, now);

  const targetAtById = new Map<string, number>();
  for (const t of targets) {
    const prev = targetAtById.get(t.questionId);
    if (prev === undefined || t.at > prev) targetAtById.set(t.questionId, t.at);
  }

  let changed = false;
  let next: OutboxEntry[];

  if (isKeyedStorage(store)) {
    migrateV1OutboxIfPresent(uid, store, now);
    for (const [questionId, targetAt] of targetAtById) {
      const key = answerOutboxItemKey(uid, questionId);
      const entry = readSingleItemKey(store, key, now);
      if (entry && entry.at <= targetAt && entry.inFlightUntil !== undefined) {
        const copy: OutboxEntry = {
          questionId: entry.questionId,
          selectedOption: entry.selectedOption,
          at: entry.at,
          tries: entry.tries,
        };
        if (entry.seconds !== undefined) copy.seconds = entry.seconds;
        if (entry.unsure) copy.unsure = true;
        if (entry.recordedFlag) copy.recordedFlag = entry.recordedFlag;
        if (writeSingleItemKey(store, uid, copy, now, { overwriteIfOlder: true })) {
          changed = true;
        }
      }
    }
    next = readOutbox(uid, store, now);
  } else {
    const current = readOutbox(uid, store, now);
    next = current.map((entry) => {
      const targetAt = targetAtById.get(entry.questionId);
      if (targetAt !== undefined && entry.at <= targetAt && entry.inFlightUntil !== undefined) {
        changed = true;
        const copy: OutboxEntry = {
          questionId: entry.questionId,
          selectedOption: entry.selectedOption,
          at: entry.at,
          tries: entry.tries,
        };
        if (entry.seconds !== undefined) copy.seconds = entry.seconds;
        if (entry.unsure) copy.unsure = true;
        if (entry.recordedFlag) copy.recordedFlag = entry.recordedFlag;
        return copy;
      }
      return entry;
    });
    if (changed) writeOutbox(uid, next, store);
  }

  if (changed && storage === undefined && options?.notifyEnqueued !== false) {
    dispatchWindowEvent(ANSWER_OUTBOX_ENQUEUED_EVENT);
  }
  return next;
}

/** 找出 outbox 中最早到期的 inFlightUntil（若沒有送出中的項目則回 null）。 */
export function nextOutboxInFlightExpiry(
  entries: readonly OutboxEntry[],
  now = Date.now(),
): number | null {
  let earliest: number | null = null;
  for (const entry of entries) {
    if (entry.inFlightUntil !== undefined && entry.inFlightUntil > now) {
      if (earliest === null || entry.inFlightUntil < earliest) {
        earliest = entry.inFlightUntil;
      }
    }
  }
  return earliest;
}

/**
 * 僅移除已確認收下的項目（比對 at，避免把送出期間同一題新寫入的答案誤刪；
 * 亦用於一般 submitAnswers 成功後清掉 outbox 裡較舊的同題答案，防止舊答案覆蓋新答案）。
 */
export function removeOutboxEntries(
  userId: string | null | undefined,
  sent: readonly Pick<OutboxEntry, "questionId" | "at">[],
  storage?: StorageLike | null,
  now = Date.now(),
): OutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];
  if (sent.length === 0) return readOutbox(uid, store, now);

  const sentAtById = new Map<string, number>();
  for (const s of sent) {
    const prev = sentAtById.get(s.questionId);
    if (prev === undefined || s.at > prev) sentAtById.set(s.questionId, s.at);
  }

  if (isKeyedStorage(store)) {
    migrateV1OutboxIfPresent(uid, store, now);
    for (const [questionId, sentAt] of sentAtById) {
      const key = answerOutboxItemKey(uid, questionId);
      const existing = readSingleItemKey(store, key, now);
      if (!existing || existing.at <= sentAt) {
        try {
          store.removeItem(key);
        } catch {
          // ignore
        }
      }
    }
    return readOutbox(uid, store, now);
  }

  const current = readOutbox(uid, store, now);
  const remaining = current.filter((entry) => {
    const sentAt = sentAtById.get(entry.questionId);
    return sentAt === undefined || entry.at > sentAt;
  });
  writeOutbox(uid, remaining, store);
  return remaining;
}

// ===== 失敗清單（answers-outbox-failed:<uid>） =====

export function readFailedOutbox(
  userId: string | null | undefined,
  storage?: StorageLike | null,
  now = Date.now(),
): FailedOutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];
  try {
    const raw = store.getItem(answerOutboxFailedKey(uid));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const byId = new Map<string, FailedOutboxEntry>();
    let droppedExpired = false;
    for (const item of parsed) {
      const entry = normalizeFailedEntry(item, now);
      if (!entry) {
        droppedExpired = true;
        continue;
      }
      const prev = byId.get(entry.questionId);
      if (!prev || entry.failedAt >= prev.failedAt) {
        byId.set(entry.questionId, entry);
      }
    }
    const list = [...byId.values()].sort((a, b) => b.failedAt - a.failedAt);
    if (droppedExpired) {
      writeFailedOutbox(uid, list, store);
    }
    return list;
  } catch {
    return [];
  }
}

function writeFailedOutbox(
  uid: string,
  entries: readonly FailedOutboxEntry[],
  store: StorageLike,
  notify = false,
): boolean {
  try {
    const key = answerOutboxFailedKey(uid);
    if (entries.length === 0) {
      store.removeItem(key);
    } else {
      const trimmed = entries.length > ANSWER_OUTBOX_MAX ? entries.slice(0, ANSWER_OUTBOX_MAX) : entries;
      store.setItem(key, JSON.stringify(trimmed));
    }
    if (notify) dispatchWindowEvent(ANSWER_OUTBOX_CHANGED_EVENT);
    return true;
  } catch {
    return false;
  }
}

export function addFailedOutboxEntries(
  userId: string | null | undefined,
  items: readonly FailedOutboxEntry[],
  storage?: StorageLike | null,
  now = Date.now(),
): FailedOutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];
  if (items.length === 0) return readFailedOutbox(uid, store, now);

  const current = readFailedOutbox(uid, store, now);
  const byId = new Map<string, FailedOutboxEntry>();
  for (const e of current) byId.set(e.questionId, e);
  for (const raw of items) {
    const entry = normalizeFailedEntry(raw, now);
    if (!entry) continue;
    const prev = byId.get(entry.questionId);
    if (!prev || entry.failedAt >= prev.failedAt) {
      byId.set(entry.questionId, entry);
    }
  }
  const next = [...byId.values()].sort((a, b) => b.failedAt - a.failedAt);
  writeFailedOutbox(uid, next, store, storage === undefined);
  return next;
}

export function removeFailedOutboxEntries(
  userId: string | null | undefined,
  questionIds: readonly string[],
  storage?: StorageLike | null,
  now = Date.now(),
): FailedOutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];
  const removeSet = new Set(questionIds);
  const next = readFailedOutbox(uid, store, now).filter((e) => !removeSet.has(e.questionId));
  writeFailedOutbox(uid, next, store, storage === undefined);
  return next;
}

export function clearFailedOutbox(
  userId: string | null | undefined,
  storage?: StorageLike | null,
): void {
  const uid = normalizeUserId(userId);
  if (!uid) return;
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;
  try {
    store.removeItem(answerOutboxFailedKey(uid));
    if (storage === undefined) dispatchWindowEvent(ANSWER_OUTBOX_CHANGED_EVENT);
  } catch {
    // ignore
  }
}

/**
 * 將失敗清單中的指定題目（未指定時全部）移回待送出佇列（重置 tries = 0），並立即排程補送。
 */
export function retryFailedOutboxEntries(
  userId: string | null | undefined,
  questionIds?: readonly string[],
  storage?: StorageLike | null,
  now = Date.now(),
): { retried: number; remainingFailed: FailedOutboxEntry[] } {
  const uid = normalizeUserId(userId);
  if (!uid) return { retried: 0, remainingFailed: [] };
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return { retried: 0, remainingFailed: [] };

  const currentFailed = readFailedOutbox(uid, store, now);
  if (currentFailed.length === 0) return { retried: 0, remainingFailed: [] };

  const filterSet = questionIds ? new Set(questionIds) : null;
  const toRetry = filterSet
    ? currentFailed.filter((e) => filterSet.has(e.questionId))
    : currentFailed;
  if (toRetry.length === 0) return { retried: 0, remainingFailed: currentFailed };

  const enq = enqueueOutbox(
    uid,
    toRetry.map((e) => ({
      questionId: e.questionId,
      selectedOption: e.selectedOption,
      at: Math.max(e.at, now),
      tries: 0,
      ...(e.seconds !== undefined ? { seconds: e.seconds } : {}),
      ...(e.unsure ? { unsure: true } : {}),
      recordedFlag: e.recordedFlag,
    })),
    storage,
    ANSWER_OUTBOX_MAX,
    now,
  );
  if (!enq.written) {
    return { retried: 0, remainingFailed: currentFailed };
  }

  const retriedIds = new Set(toRetry.map((e) => e.questionId));
  const remainingFailed = currentFailed.filter((e) => !retriedIds.has(e.questionId));
  writeFailedOutbox(uid, remainingFailed, store, storage === undefined);
  clearOutboxBackoff(uid, storage);
  return { retried: toRetry.length, remainingFailed };
}

// ===== 暫時性錯誤退避狀態 =====

export function readOutboxBackoff(
  userId: string | null | undefined,
  storage?: StorageLike | null,
  now = Date.now(),
): OutboxBackoffState | null {
  const uid = normalizeUserId(userId);
  if (!uid) return null;
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return null;
  try {
    const raw = store.getItem(answerOutboxBackoffKey(uid));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.failures !== "number" || !Number.isFinite(obj.failures) || obj.failures < 1) {
      return null;
    }
    if (typeof obj.nextRetryAt !== "number" || !Number.isFinite(obj.nextRetryAt)) return null;
    // 防系統時鐘異常大幅前撥造成卡住：上限為 now + ANSWER_OUTBOX_BACKOFF_MAX_MS
    const clampedNextRetry = Math.min(obj.nextRetryAt, now + ANSWER_OUTBOX_BACKOFF_MAX_MS);
    return { failures: Math.floor(obj.failures), nextRetryAt: clampedNextRetry };
  } catch {
    return null;
  }
}

export function recordOutboxTransientFailure(
  userId: string | null | undefined,
  storage?: StorageLike | null,
  now = Date.now(),
): OutboxBackoffState {
  const uid = normalizeUserId(userId);
  if (!uid) return { failures: 1, nextRetryAt: now + ANSWER_OUTBOX_BACKOFF_BASE_MS };
  const store = storage === undefined ? defaultStorage() : storage;
  const prev = readOutboxBackoff(uid, store, now);
  const failures = (prev?.failures ?? 0) + 1;
  const delayMs = computeOutboxBackoffMs(failures);
  const next: OutboxBackoffState = { failures, nextRetryAt: now + delayMs };
  if (store) {
    try {
      store.setItem(answerOutboxBackoffKey(uid), JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function clearOutboxBackoff(
  userId: string | null | undefined,
  storage?: StorageLike | null,
): void {
  const uid = normalizeUserId(userId);
  if (!uid) return;
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;
  try {
    store.removeItem(answerOutboxBackoffKey(uid));
  } catch {
    // ignore
  }
}

/**
 * 補送遭伺服器永久拒絕（retryable: false，非 not_logged_in / account_changed）時，
 * 將該批條目的 tries + 1；超過 ANSWER_OUTBOX_MAX_TRIES（5 次）時不靜默丟棄，
 * 改移入同帳號失敗清單（answers-outbox-failed:<uid>）。
 */
function bumpFailedBatchTries(
  uid: string,
  failedBatch: readonly Pick<OutboxEntry, "questionId" | "at">[],
  reason: string,
  storage: StorageLike | null | undefined,
  now: number,
): { remaining: OutboxEntry[]; movedToFailed: number } {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return { remaining: [], movedToFailed: 0 };

  const failedAtById = new Map<string, number>();
  for (const f of failedBatch) {
    const prev = failedAtById.get(f.questionId);
    if (prev === undefined || f.at > prev) failedAtById.set(f.questionId, f.at);
  }

  const movedEntries: FailedOutboxEntry[] = [];

  if (isKeyedStorage(store)) {
    migrateV1OutboxIfPresent(uid, store, now);
    for (const [questionId, failedAt] of failedAtById) {
      const key = answerOutboxItemKey(uid, questionId);
      const entry = readSingleItemKey(store, key, now);
      if (!entry || entry.at > failedAt) continue;
      const tries = entry.tries + 1;
      if (tries <= ANSWER_OUTBOX_MAX_TRIES) {
        const updated: OutboxEntry = {
          questionId: entry.questionId,
          selectedOption: entry.selectedOption,
          at: entry.at,
          tries,
        };
        if (entry.seconds !== undefined) updated.seconds = entry.seconds;
        if (entry.unsure) updated.unsure = true;
        if (entry.recordedFlag) updated.recordedFlag = entry.recordedFlag;
        writeSingleItemKey(store, uid, updated, now, { overwriteIfOlder: true });
      } else {
        try {
          store.removeItem(key);
        } catch {
          // ignore
        }
        movedEntries.push({
          questionId: entry.questionId,
          selectedOption: entry.selectedOption,
          reason,
          at: entry.at,
          failedAt: now,
          ...(entry.seconds !== undefined ? { seconds: entry.seconds } : {}),
          ...(entry.unsure ? { unsure: true } : {}),
          ...(entry.recordedFlag ? { recordedFlag: entry.recordedFlag } : {}),
        });
      }
    }
    if (movedEntries.length > 0) {
      addFailedOutboxEntries(uid, movedEntries, storage, now);
    }
    return {
      remaining: readOutbox(uid, store, now),
      movedToFailed: movedEntries.length,
    };
  }

  const current = readOutbox(uid, store, now);
  const next: OutboxEntry[] = [];
  for (const entry of current) {
    const failedAt = failedAtById.get(entry.questionId);
    if (failedAt !== undefined && entry.at <= failedAt) {
      const tries = entry.tries + 1;
      if (tries <= ANSWER_OUTBOX_MAX_TRIES) {
        const updated: OutboxEntry = {
          questionId: entry.questionId,
          selectedOption: entry.selectedOption,
          at: entry.at,
          tries,
        };
        if (entry.seconds !== undefined) updated.seconds = entry.seconds;
        if (entry.unsure) updated.unsure = true;
        if (entry.recordedFlag) updated.recordedFlag = entry.recordedFlag;
        next.push(updated);
      } else {
        movedEntries.push({
          questionId: entry.questionId,
          selectedOption: entry.selectedOption,
          reason,
          at: entry.at,
          failedAt: now,
          ...(entry.seconds !== undefined ? { seconds: entry.seconds } : {}),
          ...(entry.unsure ? { unsure: true } : {}),
          ...(entry.recordedFlag ? { recordedFlag: entry.recordedFlag } : {}),
        });
      }
    } else {
      next.push(entry);
    }
  }
  writeOutbox(uid, next, store);
  if (movedEntries.length > 0) {
    addFailedOutboxEntries(uid, movedEntries, storage, now);
  }
  return { remaining: next, movedToFailed: movedEntries.length };
}

export function clearOutbox(userId: string | null | undefined, storage?: StorageLike | null): void {
  const uid = normalizeUserId(userId);
  if (!uid) return;
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;

  if (isKeyedStorage(store)) {
    for (const key of collectV2KeysForUser(uid, store)) {
      try {
        store.removeItem(key);
      } catch {
        // ignore
      }
    }
  }
  try {
    store.removeItem(answerOutboxKey(uid));
  } catch {
    // ignore
  }
  clearMarkOutbox(uid, storage);
  clearFailedOutbox(uid, storage);
  clearOutboxBackoff(uid, storage);
}

/**
 * 依單批筆數與不同考卷數切批，確保每批都不會超過 submitAnswers 的上限。
 */
export function chunkOutboxForSubmit<T extends { questionId: string }>(
  entries: readonly T[],
  maxRows = FLUSH_BATCH_MAX_ROWS,
  maxPapers = FLUSH_BATCH_MAX_PAPERS,
): T[][] {
  const batches: T[][] = [];
  let batch: T[] = [];
  let papers = new Set<string>();

  for (const entry of entries) {
    const paper = paperKeyOf(entry.questionId) ?? entry.questionId;
    const exceedsRows = batch.length >= maxRows;
    const exceedsPapers = !papers.has(paper) && papers.size >= maxPapers;
    if (batch.length > 0 && (exceedsRows || exceedsPapers)) {
      batches.push(batch);
      batch = [];
      papers = new Set<string>();
    }
    batch.push(entry);
    papers.add(paper);
  }
  if (batch.length > 0) batches.push(batch);
  return batches;
}

export interface FlushOutboxResult {
  ok: boolean;
  flushed: number;
  remaining: number;
  /** W1：本次一併補送成功的錯題標記筆數 */
  flushedMarks?: number;
  /** W1：剩餘待補送的錯題標記筆數 */
  remainingMarks?: number;
  reason?: string;
  retryable?: boolean;
  nextRetryAt?: number;
  movedToFailed?: number;
}

export interface FlushOutboxOptions {
  storage?: StorageLike | null;
  onBatchSuccess?: () => void;
  now?: number;
  /** 覆寫跨分頁鎖（傳 null 表示模擬不支援 navigator.locks，退回 localStorage 短鎖） */
  locks?: LockManagerLike | null;
  /** localStorage 短鎖到期毫秒數（預設 30 秒） */
  lockTtlMs?: number;
  /** 是否在退避期內跳過本次補送（背景排程／回到前景用；online 與手動同步預設 false） */
  respectBackoff?: boolean;
  /** 單次呼叫最多送出幾批（預設 ANSWER_OUTBOX_MAX_BATCHES_PER_FLUSH = 4） */
  maxBatches?: number;
  /** W1：補送完作答後接著補送標記用的 RPC 函式（省略時只補送作答） */
  setMarksFn?: SetAnswerMarksFn;
}

interface StorageLockRecord {
  owner: string;
  expiresAt: number;
}

let lockOwnerSeq = 0;

function nextLockOwner(now: number): string {
  lockOwnerSeq += 1;
  return `${now}-${lockOwnerSeq}-${Math.random().toString(36).slice(2, 10)}`;
}

function defaultLocks(): LockManagerLike | null {
  if (typeof navigator === "undefined") return null;
  try {
    const locks = navigator.locks;
    if (locks && typeof locks.request === "function") {
      return {
        request: <T,>(name: string, callback: () => Promise<T>): Promise<T> =>
          locks.request(name, () => callback()) as Promise<T>,
      };
    }
  } catch {
    // 受限環境讀取 navigator.locks 可能拋錯，退回 localStorage 短鎖
  }
  return null;
}

function readStorageLock(store: StorageLike, key: string): StorageLockRecord | null {
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.owner !== "string" || obj.owner.length === 0) return null;
    if (typeof obj.expiresAt !== "number" || !Number.isFinite(obj.expiresAt)) return null;
    return { owner: obj.owner, expiresAt: obj.expiresAt };
  } catch {
    return null;
  }
}

function renewStorageLock(store: StorageLike, key: string, owner: string, expiresAt: number): void {
  try {
    if (readStorageLock(store, key)?.owner !== owner) return;
    store.setItem(key, JSON.stringify({ owner, expiresAt }));
  } catch {
    // 續約失敗不影響已開始的補送
  }
}

function releaseStorageLock(store: StorageLike, key: string, owner: string): void {
  try {
    // 僅釋放自己持有的鎖，避免逾時後被其他分頁接手時誤刪對方的鎖
    if (readStorageLock(store, key)?.owner === owner) {
      store.removeItem(key);
    }
  } catch {
    // ignore
  }
}

const TRANSIENT_LEGACY_REASONS = new Set([
  "network_error",
  "answer_data_unavailable",
  "unexpected_rpc_response",
]);

function isResultTransient(result: SubmitAnswersResult): boolean {
  if (typeof result.retryable === "boolean") return result.retryable;
  return Boolean(result.reason && TRANSIENT_LEGACY_REASONS.has(result.reason));
}

function maybeWriteRecordedFlags(
  uid: string,
  acceptedBatch: readonly OutboxEntry[],
  remainingAfterBatch: readonly OutboxEntry[],
  flagStore: StorageLike | null,
): void {
  if (!flagStore || acceptedBatch.length === 0) return;
  const userRecordedFlagPrefix = `${MOCK_RECORDED_FLAG_PREFIX}${uid}:`;
  const batchFlags = new Set<string>();
  for (const item of acceptedBatch) {
    if (item.recordedFlag && item.recordedFlag.startsWith(userRecordedFlagPrefix)) {
      batchFlags.add(item.recordedFlag);
    }
  }
  if (batchFlags.size === 0) return;
  const remainingFlags = new Set(
    remainingAfterBatch
      .map((e) => e.recordedFlag)
      .filter((f): f is string => typeof f === "string" && f.length > 0),
  );
  for (const flag of batchFlags) {
    if (!remainingFlags.has(flag)) {
      try {
        flagStore.setItem(flag, "1");
      } catch {
        // 無痕或停用 storage 時略過
      }
    }
  }
}

const inFlightBrowserFlushes = new Map<string, Promise<FlushOutboxResult>>();

async function runFlushOutbox(
  uid: string,
  submitFn: SubmitAnswersFn,
  storage: StorageLike | null | undefined,
  onBatchSuccess: (() => void) | undefined,
  getNow: () => number,
  options?: {
    onBeforeBatch?: () => void;
    respectBackoff?: boolean;
    maxBatches?: number;
    setMarksFn?: SetAnswerMarksFn;
  },
): Promise<FlushOutboxResult> {
  const now = getNow();
  const allEntries = readOutbox(uid, storage, now);
  const initialMarkEntries = options?.setMarksFn ? readMarkOutbox(uid, storage, now) : [];
  // 若原本有過期或超過上限的髒項目被讀出過濾，順手寫回清掉殘留 key
  if (allEntries.length === 0 && initialMarkEntries.length === 0) {
    if (!isKeyedStorage((storage === undefined ? defaultStorage() : storage) ?? { getItem: () => null, setItem: () => {}, removeItem: () => {} })) {
      writeOutbox(uid, [], storage);
    }
    return { ok: true, flushed: 0, remaining: 0 };
  }

  // 跳過目前標記為「送出中（inFlightUntil > now）」的項目，避免與章節交卷請求重複送出
  const entries = allEntries.filter(
    (e) => e.inFlightUntil === undefined || e.inFlightUntil <= now,
  );
  const inFlightAnswerIds = new Set(
    allEntries
      .filter((e) => e.inFlightUntil !== undefined && e.inFlightUntil > now)
      .map((e) => e.questionId),
  );
  const hasReadyMarks =
    Boolean(options?.setMarksFn) &&
    initialMarkEntries.some((m) => !inFlightAnswerIds.has(m.questionId));
  if (entries.length === 0 && !hasReadyMarks) {
    return { ok: true, flushed: 0, remaining: allEntries.length };
  }

  if (options?.respectBackoff) {
    const backoff = readOutboxBackoff(uid, storage, now);
    if (backoff && backoff.nextRetryAt > now) {
      return {
        ok: false,
        flushed: 0,
        remaining: allEntries.length,
        reason: "backoff",
        retryable: true,
        nextRetryAt: backoff.nextRetryAt,
      };
    }
  }

  const flagStore = storage === undefined ? defaultStorage() : storage;
  const maxBatches =
    typeof options?.maxBatches === "number" && options.maxBatches > 0
      ? Math.floor(options.maxBatches)
      : ANSWER_OUTBOX_MAX_BATCHES_PER_FLUSH;

  let flushed = 0;
  const batches = chunkOutboxForSubmit(entries).slice(0, maxBatches);
  for (const batch of batches) {
    options?.onBeforeBatch?.();
    let result: SubmitAnswersResult;
    try {
      result = await submitFn(
        batch.map((e) => ({
          questionId: e.questionId,
          selectedOption: e.selectedOption,
          ...(e.seconds !== undefined ? { seconds: e.seconds } : {}),
          ...(e.unsure ? { unsure: true } : {}),
        })),
        "quiz",
        uid,
      );
    } catch (err) {
      // 網路例外不算失敗次數，進入指數退避延後補送
      const backoff = recordOutboxTransientFailure(uid, storage, getNow());
      return {
        ok: false,
        flushed,
        remaining: readOutbox(uid, storage, getNow()).length,
        reason: err instanceof Error ? err.message : "network_error",
        retryable: true,
        nextRetryAt: backoff.nextRetryAt,
      };
    }

    // 只移除伺服器確認收下的題目（18a #6）；相容未帶 acceptedIds 的舊回傳（ok: true 視同整批收下）
    const acceptedInBatch = Array.isArray(result.acceptedIds)
      ? (() => {
          const acceptedSet = new Set(result.acceptedIds);
          return batch.filter((e) => acceptedSet.has(e.questionId));
        })()
      : result.ok
        ? batch
        : [];

    if (acceptedInBatch.length > 0) {
      const remainingAfterAccepted = removeOutboxEntries(uid, acceptedInBatch, storage, getNow());
      maybeWriteRecordedFlags(uid, acceptedInBatch, remainingAfterAccepted, flagStore);
      flushed += acceptedInBatch.length;
      clearOutboxBackoff(uid, storage);
      onBatchSuccess?.();
    }

    if (!result.ok) {
      const reason = result.reason ?? "submit_failed";
      // not_logged_in 與 account_changed 都不算次數、不移入失敗清單，且立刻停止這一輪補送
      if (reason === "not_logged_in" || reason === ACCOUNT_CHANGED_REASON) {
        return {
          ok: false,
          flushed,
          remaining: readOutbox(uid, storage, getNow()).length,
          reason,
        };
      }

      // 暫時性錯誤：不消耗 tries，改進退避佇列延後補送（18a #5）
      if (isResultTransient(result)) {
        const backoff = recordOutboxTransientFailure(uid, storage, getNow());
        return {
          ok: false,
          flushed,
          remaining: readOutbox(uid, storage, getNow()).length,
          reason,
          retryable: true,
          nextRetryAt: backoff.nextRetryAt,
        };
      }

      // 永久拒絕：只針對未被確認收下的題目累計 tries，超過上限移入失敗清單（18a #5）
      const acceptedSet = new Set(acceptedInBatch.map((e) => e.questionId));
      const rejectedFilter =
        Array.isArray(result.rejectedIds) && result.rejectedIds.length > 0
          ? new Set(result.rejectedIds)
          : null;
      const toBump = batch.filter(
        (e) => !acceptedSet.has(e.questionId) && (!rejectedFilter || rejectedFilter.has(e.questionId)),
      );
      const bumpTargets = toBump.length > 0 ? toBump : batch.filter((e) => !acceptedSet.has(e.questionId));
      const bumped = bumpFailedBatchTries(uid, bumpTargets, reason, storage, getNow());
      return {
        ok: false,
        flushed,
        remaining: bumped.remaining.length,
        reason,
        ...(bumped.movedToFailed > 0 ? { movedToFailed: bumped.movedToFailed } : {}),
      };
    }

    // 伺服器回 ok: true 但 acceptedIds 竟未涵蓋整批的防禦性檢查
    if (acceptedInBatch.length < batch.length) {
      const remaining = readOutbox(uid, storage, getNow()).length;
      return {
        ok: false,
        flushed,
        remaining,
        reason: "partial_write_mismatch",
      };
    }
  }

  // W1：先送完作答再送標記，只送「目前沒有同題待送作答」的標記，避免標記先到被拒或覆蓋新答
  let flushedMarks = 0;
  if (options?.setMarksFn) {
    const remainingAnswersNow = readOutbox(uid, storage, getNow());
    const pendingAnswerIds = new Set(remainingAnswersNow.map((e) => e.questionId));
    const readyMarks = readMarkOutbox(uid, storage, getNow()).filter(
      (m) => !pendingAnswerIds.has(m.questionId),
    );

    for (const markEntry of readyMarks) {
      options.onBeforeBatch?.();
      let markRes: SetAnswerMarksResponse;
      try {
        markRes = await options.setMarksFn(markEntry.questionId, markEntry.marks, uid);
      } catch (err) {
        const backoff = recordOutboxTransientFailure(uid, storage, getNow());
        return {
          ok: false,
          flushed,
          remaining: readOutbox(uid, storage, getNow()).length,
          flushedMarks,
          remainingMarks: readMarkOutbox(uid, storage, getNow()).length,
          reason: err instanceof Error ? err.message : "network_error",
          retryable: true,
          nextRetryAt: backoff.nextRetryAt,
        };
      }

      if (markRes.ok) {
        removeMarkOutboxEntries(uid, [markEntry], storage, getNow());
        flushedMarks += 1;
        clearOutboxBackoff(uid, storage);
        onBatchSuccess?.();
        continue;
      }

      const reason = markRes.reason ?? "set_marks_failed";
      if (reason === "not_logged_in" || reason === ACCOUNT_CHANGED_REASON) {
        return {
          ok: false,
          flushed,
          remaining: readOutbox(uid, storage, getNow()).length,
          flushedMarks,
          remainingMarks: readMarkOutbox(uid, storage, getNow()).length,
          reason,
        };
      }
      if (markRes.retryable || reason === "marks_rate_limited") {
        const backoff = recordOutboxTransientFailure(uid, storage, getNow());
        return {
          ok: false,
          flushed,
          remaining: readOutbox(uid, storage, getNow()).length,
          flushedMarks,
          remainingMarks: readMarkOutbox(uid, storage, getNow()).length,
          reason,
          retryable: true,
          nextRetryAt: backoff.nextRetryAt,
        };
      }

      // 永久性標記錯誤（例如格式不符、已重做答對不能寫錯因、0027 尚未套用）：不再卡住佇列
      const dropNow =
        reason === "bad_marks" ||
        reason === "invalid_marks_for_correct" ||
        reason === "marks_unavailable";
      bumpMarkEntryTries(uid, markEntry, storage, getNow(), dropNow);
    }
  }

  const remaining = readOutbox(uid, storage, getNow()).length;
  const remainingMarks = options?.setMarksFn ? readMarkOutbox(uid, storage, getNow()).length : 0;
  if ((flushed > 0 || flushedMarks > 0) && storage === undefined) {
    dispatchWindowEvent(ANSWER_OUTBOX_FLUSHED_EVENT);
  }
  return {
    ok: true,
    flushed,
    remaining,
    ...(options?.setMarksFn ? { flushedMarks, remainingMarks } : {}),
  };
}

async function runFlushWithCrossTabLock(
  uid: string,
  submitFn: SubmitAnswersFn,
  options?: FlushOutboxOptions,
): Promise<FlushOutboxResult> {
  const storage = options?.storage;
  const getNow = () => options?.now ?? Date.now();
  const locks =
    options?.locks !== undefined ? options.locks : storage === undefined ? defaultLocks() : null;

  if (locks) {
    let entered = false;
    try {
      return await locks.request(answerOutboxLockName(uid), () => {
        entered = true;
        return runFlushOutbox(uid, submitFn, storage, options?.onBatchSuccess, getNow, {
          respectBackoff: options?.respectBackoff,
          maxBatches: options?.maxBatches,
          setMarksFn: options?.setMarksFn,
        });
      });
    } catch (err) {
      if (entered || options?.locks !== undefined) throw err;
      // 瀏覽器 navigator.locks 在受限環境拋錯（如 SecurityError）時退回 localStorage 短鎖
    }
  }

  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return { ok: true, flushed: 0, remaining: 0 };

  const lockKey = answerOutboxStorageLockKey(uid);
  const ttlMs =
    typeof options?.lockTtlMs === "number" && Number.isFinite(options.lockTtlMs) && options.lockTtlMs > 0
      ? options.lockTtlMs
      : ANSWER_OUTBOX_LOCK_TTL_MS;
  const currentNow = getNow();
  const held = readStorageLock(store, lockKey);
  if (held && held.expiresAt > currentNow) {
    return {
      ok: false,
      flushed: 0,
      remaining: readOutbox(uid, store, currentNow).length,
      reason: "locked",
    };
  }

  const owner = nextLockOwner(currentNow);
  let acquired = false;
  try {
    store.setItem(lockKey, JSON.stringify({ owner, expiresAt: currentNow + ttlMs }));
    acquired = readStorageLock(store, lockKey)?.owner === owner;
  } catch {
    // 無法寫入短鎖（如空間已滿）：仍嘗試補送以釋放 outbox（若完全無法存取 storage，readOutbox 會回空）
    return runFlushOutbox(uid, submitFn, storage, options?.onBatchSuccess, getNow, {
      respectBackoff: options?.respectBackoff,
      maxBatches: options?.maxBatches,
      setMarksFn: options?.setMarksFn,
    });
  }

  if (!acquired) {
    return {
      ok: false,
      flushed: 0,
      remaining: readOutbox(uid, store, getNow()).length,
      reason: "locked",
    };
  }

  try {
    return await runFlushOutbox(uid, submitFn, storage, options?.onBatchSuccess, getNow, {
      onBeforeBatch: () => renewStorageLock(store, lockKey, owner, getNow() + ttlMs),
      respectBackoff: options?.respectBackoff,
      maxBatches: options?.maxBatches,
      setMarksFn: options?.setMarksFn,
    });
  } finally {
    releaseStorageLock(store, lockKey, owner);
  }
}

/**
 * 補送指定使用者 outbox 內的待送出作答。
 * - 單分頁內以 inFlightBrowserFlushes 去重（防止頁面載入與 online 事件同時重複送出）
 * - 跨分頁優先用 navigator.locks（answers-outbox:<uid>）包住整個補送，拿到鎖後才讀 outbox
 * - 不支援 navigator.locks 時退回 localStorage 30 秒短鎖，避免分頁當掉後永遠鎖住
 * - 網路例外、暫時性錯誤（retryable: true）、not_logged_in 與 account_changed 都不累計 tries；
 *   永久失敗累計 tries，超過 5 次移入同帳號失敗清單（answers-outbox-failed:<uid>），不靜默丟棄
 */
export function flushOutbox(
  userId: string | null | undefined,
  submitFn: SubmitAnswersFn,
  options?: FlushOutboxOptions,
): Promise<FlushOutboxResult> {
  const uid = normalizeUserId(userId);
  if (!uid) return Promise.resolve({ ok: true, flushed: 0, remaining: 0 });

  if (options?.storage !== undefined) {
    return runFlushWithCrossTabLock(uid, submitFn, options);
  }
  let existing = inFlightBrowserFlushes.get(uid);
  if (!existing) {
    existing = runFlushWithCrossTabLock(uid, submitFn, options).finally(() => {
      inFlightBrowserFlushes.delete(uid);
    });
    inFlightBrowserFlushes.set(uid, existing);
  }
  return existing;
}

// ===== 直接交卷分批送出（18a #7） =====

export interface SubmitAnswersChunkedRow {
  questionId: string;
  selectedOption: string;
  isCorrect?: boolean;
  seconds?: number;
  unsure?: boolean;
  at?: number;
  recordedFlag?: string;
}

export interface SubmitAnswersChunkedOptions {
  userId: string;
  rows: readonly SubmitAnswersChunkedRow[];
  quizMode: string;
  submitFn: SubmitAnswersFn;
  storage?: StorageLike | null;
  now?: number;
  /** 外層已先將 rows 寫入 outbox 並標記 inFlightUntil 時設 true（如 ChapterQuizRunner） */
  preEnqueuedInFlight?: boolean;
  /** 偵測網路是否在線（預設讀 navigator.onLine） */
  isOnline?: () => boolean;
  /** 每有一批確認收下時回呼（例如 markAnswersDirty） */
  onBatchSuccess?: () => void;
}

export interface SubmitAnswersChunkedResult {
  ok: boolean;
  status: Exclude<AnswerSaveStatus, "idle" | "saving">;
  message: string;
  acceptedIds: string[];
  queuedIds: string[];
  failedIds: string[];
  reason?: string;
  retryable?: boolean;
  isNetworkError: boolean;
}

/**
 * 直接交卷（ChapterQuizRunner、QuestionCard、MockExamSession）共用的分批送出核心（18a #6、#7）：
 * 1. 超過 500 題（或 50 份考卷）自動切成 ≤500 題一批依序送出
 * 2. 每批只有伺服器確認收下（acceptedIds）才算成功並從 outbox 移除
 * 3. 失敗的批次才進 outbox（或解除 inFlight 標記），並立即通知全站補送排程
 * 4. 只有真正的連線問題（fetch 拋錯或 navigator.onLine === false）才回傳「網路不穩」文案；
 *    伺服器暫時錯誤／永久拒絕各自回傳對應文案
 */
export async function submitAnswersChunked(
  options: SubmitAnswersChunkedOptions,
): Promise<SubmitAnswersChunkedResult> {
  const uid = normalizeUserId(options.userId);
  const now = options.now ?? Date.now();
  if (!uid) {
    return {
      ok: false,
      status: "failed",
      message: formatOutboxErrorReason("not_logged_in"),
      acceptedIds: [],
      queuedIds: [],
      failedIds: [],
      reason: "not_logged_in",
      retryable: false,
      isNetworkError: false,
    };
  }

  const normalizedRows: Array<{
    questionId: string;
    selectedOption: AnswerOption;
    isCorrect?: boolean;
    seconds?: number;
    unsure?: boolean;
    at: number;
    recordedFlag?: string;
  }> = [];
  for (const r of options.rows) {
    const entry = normalizeEntry(
      {
        questionId: r.questionId,
        selectedOption: r.selectedOption,
        at: r.at ?? now,
        tries: 0,
        seconds: r.seconds,
        unsure: r.unsure,
        recordedFlag: r.recordedFlag,
      },
      now,
    );
    if (!entry) continue;
    normalizedRows.push({
      questionId: entry.questionId,
      selectedOption: entry.selectedOption,
      isCorrect: r.isCorrect,
      ...(entry.seconds !== undefined ? { seconds: entry.seconds } : {}),
      ...(entry.unsure ? { unsure: true } : {}),
      at: entry.at,
      recordedFlag: entry.recordedFlag,
    });
  }

  if (normalizedRows.length === 0) {
    return {
      ok: true,
      status: "saved",
      message: ANSWER_SAVE_STATUS_COPY.saved,
      acceptedIds: [],
      queuedIds: [],
      failedIds: [],
      isNetworkError: false,
    };
  }

  const isOnlineFn =
    options.isOnline ??
    (() => (typeof navigator === "undefined" ? true : navigator.onLine !== false));

  const batches = chunkOutboxForSubmit(normalizedRows);
  const acceptedIds: string[] = [];
  const queuedIds: string[] = [];
  const failedIds: string[] = [];
  let firstErrorReason: string | undefined;
  let sawNetworkError = false;
  let sawTransientError = false;
  let sawPermanentError = false;
  let sawAccountChanged = false;
  let sawNotLoggedIn = false;
  let persistedAllUnaccepted = true;

  const persistUnaccepted = (
    items: readonly (typeof normalizedRows)[number][],
    persistOptions: { notifyEnqueued: boolean; bumpTriesReason?: string },
  ) => {
    if (items.length === 0) return;
    let persisted = false;
    if (options.preEnqueuedInFlight) {
      clearOutboxInFlight(
        uid,
        items.map((x) => ({ questionId: x.questionId, at: x.at })),
        options.storage,
        now,
        { notifyEnqueued: persistOptions.notifyEnqueued },
      );
      const currentIds = new Set(readOutbox(uid, options.storage, now).map((e) => e.questionId));
      const missing = items.filter((x) => !currentIds.has(x.questionId));
      if (missing.length === 0) {
        persisted = true;
      } else {
        const reEnq = enqueueOutbox(
          uid,
          missing.map((x) => ({
            questionId: x.questionId,
            selectedOption: x.selectedOption,
            ...(x.seconds !== undefined ? { seconds: x.seconds } : {}),
            ...(x.unsure ? { unsure: true } : {}),
            at: x.at,
            recordedFlag: x.recordedFlag,
          })),
          options.storage,
          ANSWER_OUTBOX_MAX,
          now,
          { notifyEnqueued: persistOptions.notifyEnqueued },
        );
        persisted = reEnq.written;
      }
    } else {
      const enq = enqueueOutbox(
        uid,
        items.map((x) => ({
          questionId: x.questionId,
          selectedOption: x.selectedOption,
          ...(x.seconds !== undefined ? { seconds: x.seconds } : {}),
          ...(x.unsure ? { unsure: true } : {}),
          at: x.at,
          recordedFlag: x.recordedFlag,
        })),
        options.storage,
        ANSWER_OUTBOX_MAX,
        now,
        { notifyEnqueued: persistOptions.notifyEnqueued },
      );
      persisted = enq.written;
    }

    if (persisted && persistOptions.bumpTriesReason) {
      bumpFailedBatchTries(
        uid,
        items.map((x) => ({ questionId: x.questionId, at: x.at })),
        persistOptions.bumpTriesReason,
        options.storage,
        now,
      );
    }

    if (persisted) {
      queuedIds.push(...items.map((x) => x.questionId));
    } else {
      persistedAllUnaccepted = false;
      failedIds.push(...items.map((x) => x.questionId));
    }
  };

  for (let bIdx = 0; bIdx < batches.length; bIdx += 1) {
    const batch = batches[bIdx];
    let result: SubmitAnswersResult;
    try {
      result = await options.submitFn(
        batch.map((r) => ({
          questionId: r.questionId,
          selectedOption: r.selectedOption,
          isCorrect: r.isCorrect,
          ...(r.seconds !== undefined ? { seconds: r.seconds } : {}),
          ...(r.unsure ? { unsure: true } : {}),
        })),
        options.quizMode,
        uid,
      );
    } catch (err) {
      sawNetworkError = true;
      sawTransientError = true;
      firstErrorReason ??= err instanceof Error ? err.message : "network_error";
      const remainingItems = batches.slice(bIdx).flat();
      persistUnaccepted(remainingItems, { notifyEnqueued: true });
      recordOutboxTransientFailure(uid, options.storage, now);
      break;
    }

    const acceptedInBatch = Array.isArray(result.acceptedIds)
      ? (() => {
          const acceptedSet = new Set(result.acceptedIds);
          return batch.filter((r) => acceptedSet.has(r.questionId));
        })()
      : result.ok
        ? batch
        : [];

    if (acceptedInBatch.length > 0) {
      const acceptedTargets = acceptedInBatch.map((r) => ({ questionId: r.questionId, at: r.at }));
      removeOutboxEntries(uid, acceptedTargets, options.storage, now);
      // 清除比本次作答更舊的未送標記，保留本次作答之後才排入的新標記（at > r.at）
      removeMarkOutboxEntries(uid, acceptedTargets, options.storage, now);
      acceptedIds.push(...acceptedInBatch.map((r) => r.questionId));
      clearOutboxBackoff(uid, options.storage);
      options.onBatchSuccess?.();
    }

    const acceptedSet = new Set(acceptedInBatch.map((r) => r.questionId));
    const unacceptedInBatch = batch.filter((r) => !acceptedSet.has(r.questionId));

    if (result.ok && unacceptedInBatch.length === 0) {
      continue;
    }

    const reason = result.reason ?? "submit_failed";
    firstErrorReason ??= reason;

    if (reason === ACCOUNT_CHANGED_REASON) {
      sawAccountChanged = true;
      const remainingItems = [...unacceptedInBatch, ...batches.slice(bIdx + 1).flat()];
      persistUnaccepted(remainingItems, { notifyEnqueued: false });
      break;
    }

    if (reason === "not_logged_in") {
      sawNotLoggedIn = true;
      const remainingItems = [...unacceptedInBatch, ...batches.slice(bIdx + 1).flat()];
      persistUnaccepted(remainingItems, { notifyEnqueued: false });
      break;
    }

    const offline = !isOnlineFn();
    if (offline || isResultTransient(result)) {
      if (offline) sawNetworkError = true;
      sawTransientError = true;
      const remainingItems = [...unacceptedInBatch, ...batches.slice(bIdx + 1).flat()];
      persistUnaccepted(remainingItems, { notifyEnqueued: true });
      recordOutboxTransientFailure(uid, options.storage, now);
      break;
    }

    // 永久拒絕（retryable: false）：只針對本批未收下題目累計 tries，後續批次仍可照常送出
    sawPermanentError = true;
    persistUnaccepted(unacceptedInBatch, {
      notifyEnqueued: false,
      bumpTriesReason: reason,
    });
  }

  const unacceptedCount = queuedIds.length + failedIds.length;
  if (unacceptedCount === 0) {
    return {
      ok: true,
      status: "saved",
      message: ANSWER_SAVE_STATUS_COPY.saved,
      acceptedIds,
      queuedIds: [],
      failedIds: [],
      isNetworkError: false,
    };
  }

  if (sawAccountChanged) {
    const status = persistedAllUnaccepted ? "account_changed" : "failed";
    return {
      ok: false,
      status,
      message: persistedAllUnaccepted
        ? ACCOUNT_CHANGED_ANSWER_COPY
        : "登入帳號已變更且瀏覽器無法暫存，這次作答沒有存到",
      acceptedIds,
      queuedIds,
      failedIds,
      reason: ACCOUNT_CHANGED_REASON,
      retryable: false,
      isNetworkError: false,
    };
  }

  if (sawNotLoggedIn) {
    return {
      ok: false,
      status: persistedAllUnaccepted ? "queued" : "failed",
      message: persistedAllUnaccepted
        ? "登入狀態已失效，作答先存在這台裝置，重新登入後會自動補送"
        : "登入狀態已失效，請重新登入後再試",
      acceptedIds,
      queuedIds,
      failedIds,
      reason: "not_logged_in",
      retryable: false,
      isNetworkError: false,
    };
  }

  if (sawNetworkError) {
    const status = persistedAllUnaccepted ? "queued" : "failed";
    const message = persistedAllUnaccepted
      ? acceptedIds.length > 0
        ? `已儲存 ${acceptedIds.length} 題；網路不穩，其餘 ${unacceptedCount} 題先存在這台裝置，連上網路後會自動補送`
        : ANSWER_SAVE_STATUS_COPY.queued
      : "網路不穩且瀏覽器無法暫存，這次作答沒有存到，請再試一次";
    return {
      ok: false,
      status,
      message,
      acceptedIds,
      queuedIds,
      failedIds,
      reason: firstErrorReason ?? "network_error",
      retryable: true,
      isNetworkError: true,
    };
  }

  if (sawTransientError && !sawPermanentError) {
    const status = persistedAllUnaccepted ? "queued" : "failed";
    const transientPrefix =
      firstErrorReason === "answer_data_unavailable"
        ? "題庫答案暫時無法讀取"
        : "伺服器暫時忙碌";
    const message = persistedAllUnaccepted
      ? acceptedIds.length > 0
        ? `已儲存 ${acceptedIds.length} 題；${transientPrefix}，其餘 ${unacceptedCount} 題已存在這台裝置，稍後會自動補送`
        : `${transientPrefix}，作答已存在這台裝置，稍後會自動補送`
      : `${transientPrefix}且瀏覽器無法暫存，這次作答沒有存到，請再試一次`;
    return {
      ok: false,
      status,
      message,
      acceptedIds,
      queuedIds,
      failedIds,
      reason: firstErrorReason,
      retryable: true,
      isNetworkError: false,
    };
  }

  // 永久性伺服器拒絕（絕對不誤報「網路不穩」）
  const reasonLabel = formatOutboxErrorReason(firstErrorReason);
  const message =
    acceptedIds.length > 0
      ? `已儲存 ${acceptedIds.length} 題，另有 ${unacceptedCount} 題無法儲存（${reasonLabel}）`
      : `這次作答無法儲存（${reasonLabel}）`;
  return {
    ok: false,
    status: "failed",
    message,
    acceptedIds,
    queuedIds,
    failedIds,
    reason: firstErrorReason,
    retryable: false,
    isNetworkError: false,
  };
}
