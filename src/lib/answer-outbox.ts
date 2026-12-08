import { ACCOUNT_CHANGED_ANSWER_COPY, ACCOUNT_CHANGED_REASON } from "./account-guard";
import { paperKeyOf, VALID_OPTION_SET } from "./answer-grading";
import type { OptionKey } from "./quiz-utils";

/** 舊版未分帳號的 key（上線前殘留直接清除，避免共用電腦跨帳號誤補送） */
export const LEGACY_ANSWER_OUTBOX_KEY = "answers:outbox:v1";
export const ANSWER_OUTBOX_PREFIX = "answers:outbox:v1:";
export const ANSWER_OUTBOX_MAX = 2000;
/** 單筆補送失敗次數上限（超過 5 次即丟棄，避免永久性錯誤無限重試） */
export const ANSWER_OUTBOX_MAX_TRIES = 5;
/** 單筆暫存有效期限（超過 30 天即丟棄） */
export const ANSWER_OUTBOX_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
export const ANSWER_OUTBOX_FLUSHED_EVENT = "answers:outbox-flushed";
export const ANSWER_OUTBOX_LOCK_PREFIX = "answers-outbox:";
export const ANSWER_OUTBOX_STORAGE_LOCK_PREFIX = "answers:outbox:lock:v1:";
/** 不支援 navigator.locks 時退回 localStorage 短鎖的預設到期時間（30 秒，避免分頁當掉後永久鎖住） */
export const ANSWER_OUTBOX_LOCK_TTL_MS = 30_000;
/** 章節交卷先暫存再送時的「送出中」標記有效時間（30 秒；關頁 pagehide 會立即解除，異常中斷則逾時後自動補送） */
export const ANSWER_OUTBOX_IN_FLIGHT_TTL_MS = 30_000;

const MOCK_RECORDED_FLAG_PREFIX = "mock-exam:recorded:";

/** 單批補送上限：保守低於 submitAnswers 的 1,000 筆／60 份考卷上限，同時對齊資料庫 500 筆 RPC 上限 */
const FLUSH_BATCH_MAX_ROWS = 500;
const FLUSH_BATCH_MAX_PAPERS = 50;

export type AnswerSaveStatus = "idle" | "saving" | "saved" | "queued" | "failed" | "account_changed";

export const ANSWER_SAVE_STATUS_COPY: Record<Exclude<AnswerSaveStatus, "idle">, string> = {
  saving: "儲存中…",
  saved: "作答已記錄，答錯的題目已收進錯題管理。",
  queued: "網路不穩，作答先存在這台裝置，連上網路後會自動補送",
  failed: "這次作答沒有存到，請再試一次",
  account_changed: ACCOUNT_CHANGED_ANSWER_COPY,
};

export interface OutboxEntry {
  questionId: string;
  selectedOption: OptionKey;
  at: number;
  tries: number;
  /** 模擬考項目對應的入帳旗標鍵（mock-exam:recorded:<uid>:<paper>:<group>:<startedAt>），補送成功後寫入 "1"（16c #10） */
  recordedFlag?: string;
  /** 送出中標記到期時間（ms）；未到期前背景補送會跳過，避免與正在送出的交卷請求重複送出（16c #16） */
  inFlightUntil?: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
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
  rows: { questionId: string; selectedOption: string; isCorrect?: boolean }[],
  quizMode: string,
  expectedUserId?: string,
) => Promise<{ ok: boolean; reason?: string }>;

function normalizeUserId(userId: string | null | undefined): string | null {
  if (typeof userId !== "string") return null;
  const trimmed = userId.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function answerOutboxKey(userId: string): string {
  return `${ANSWER_OUTBOX_PREFIX}${userId}`;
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
  const opt =
    typeof obj.selectedOption === "string" ? obj.selectedOption.trim().toUpperCase() : "";
  if (!VALID_OPTION_SET.has(opt)) return null;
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
    selectedOption: opt as OptionKey,
    at: obj.at,
    tries,
  };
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

/**
 * 合併既有的與新進的 outbox 項目：
 * - 丟棄超過 5 次補送失敗或超過 30 天的舊項目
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

export function readOutbox(
  userId: string | null | undefined,
  storage?: StorageLike | null,
  now = Date.now(),
): OutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];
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
    recordedFlag?: string;
    inFlightUntil?: number;
  }[],
  storage?: StorageLike | null,
  max = ANSWER_OUTBOX_MAX,
  now = Date.now(),
): EnqueueOutboxResult {
  const uid = normalizeUserId(userId);
  if (!uid) return { written: false, entries: [] };
  const incoming: OutboxEntry[] = [];
  for (const r of rows) {
    const entry = normalizeEntry(
      {
        questionId: r.questionId,
        selectedOption: r.selectedOption,
        at: r.at ?? now,
        tries: 0,
        recordedFlag: r.recordedFlag,
        inFlightUntil: r.inFlightUntil,
      },
      now,
    );
    if (entry) incoming.push(entry);
  }
  const existing = readOutbox(uid, storage, now);
  if (incoming.length === 0) return { written: false, entries: existing };
  const merged = mergeOutboxEntries(existing, incoming, max, now);
  if (merged.length === 0) return { written: false, entries: existing };
  const written = writeOutbox(uid, merged, storage);
  return { written, entries: written ? merged : existing };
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
): OutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  if (targets.length === 0) return readOutbox(uid, storage, now);
  const targetAtById = new Map<string, number>();
  for (const t of targets) {
    const prev = targetAtById.get(t.questionId);
    if (prev === undefined || t.at > prev) targetAtById.set(t.questionId, t.at);
  }
  const current = readOutbox(uid, storage, now);
  let changed = false;
  const next = current.map((entry) => {
    const targetAt = targetAtById.get(entry.questionId);
    if (targetAt !== undefined && entry.at <= targetAt && entry.inFlightUntil !== undefined) {
      changed = true;
      const copy: OutboxEntry = {
        questionId: entry.questionId,
        selectedOption: entry.selectedOption,
        at: entry.at,
        tries: entry.tries,
      };
      if (entry.recordedFlag) copy.recordedFlag = entry.recordedFlag;
      return copy;
    }
    return entry;
  });
  if (changed) writeOutbox(uid, next, storage);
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
 * 僅移除已成功送出的項目（比對 at，避免把送出期間同一題新寫入的答案誤刪；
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
  if (sent.length === 0) return readOutbox(uid, storage, now);
  const sentAtById = new Map<string, number>();
  for (const s of sent) {
    const prev = sentAtById.get(s.questionId);
    if (prev === undefined || s.at > prev) sentAtById.set(s.questionId, s.at);
  }
  const current = readOutbox(uid, storage, now);
  const remaining = current.filter((entry) => {
    const sentAt = sentAtById.get(entry.questionId);
    return sentAt === undefined || entry.at > sentAt;
  });
  writeOutbox(uid, remaining, storage);
  return remaining;
}

/**
 * 補送遭伺服器拒絕（非 not_logged_in、非網路例外）時將該批條目的 tries + 1；
 * 超過 ANSWER_OUTBOX_MAX_TRIES（5 次）或超過 30 天者直接丟棄，避免永久卡住重試。
 */
function bumpFailedBatchTries(
  uid: string,
  failedBatch: readonly Pick<OutboxEntry, "questionId" | "at">[],
  storage: StorageLike | null | undefined,
  now: number,
): OutboxEntry[] {
  const failedAtById = new Map<string, number>();
  for (const f of failedBatch) {
    const prev = failedAtById.get(f.questionId);
    if (prev === undefined || f.at > prev) failedAtById.set(f.questionId, f.at);
  }
  const current = readOutbox(uid, storage, now);
  const next: OutboxEntry[] = [];
  for (const entry of current) {
    const failedAt = failedAtById.get(entry.questionId);
    if (failedAt !== undefined && entry.at <= failedAt) {
      const tries = entry.tries + 1;
      if (tries <= ANSWER_OUTBOX_MAX_TRIES) {
        next.push({ ...entry, tries });
      }
      // 超過 5 次即丟棄
    } else {
      next.push(entry);
    }
  }
  writeOutbox(uid, next, storage);
  return next;
}

export function clearOutbox(userId: string | null | undefined, storage?: StorageLike | null): void {
  writeOutbox(userId, [], storage);
}

/**
 * 依單批筆數與不同考卷數切批，確保每批都不會超過 submitAnswers 的上限。
 */
export function chunkOutboxForSubmit(
  entries: readonly OutboxEntry[],
  maxRows = FLUSH_BATCH_MAX_ROWS,
  maxPapers = FLUSH_BATCH_MAX_PAPERS,
): OutboxEntry[][] {
  const batches: OutboxEntry[][] = [];
  let batch: OutboxEntry[] = [];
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
  reason?: string;
}

export interface FlushOutboxOptions {
  storage?: StorageLike | null;
  onBatchSuccess?: () => void;
  now?: number;
  /** 覆寫跨分頁鎖（傳 null 表示模擬不支援 navigator.locks，退回 localStorage 短鎖） */
  locks?: LockManagerLike | null;
  /** localStorage 短鎖到期毫秒數（預設 30 秒） */
  lockTtlMs?: number;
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

const inFlightBrowserFlushes = new Map<string, Promise<FlushOutboxResult>>();

async function runFlushOutbox(
  uid: string,
  submitFn: SubmitAnswersFn,
  storage: StorageLike | null | undefined,
  onBatchSuccess: (() => void) | undefined,
  getNow: () => number,
  onBeforeBatch?: () => void,
): Promise<FlushOutboxResult> {
  const now = getNow();
  const allEntries = readOutbox(uid, storage, now);
  // 若原本有過期或超過上限的髒項目被讀出過濾，順手寫回清掉 storage key
  if (allEntries.length === 0) {
    writeOutbox(uid, [], storage);
    return { ok: true, flushed: 0, remaining: 0 };
  }

  // 跳過目前標記為「送出中（inFlightUntil > now）」的項目，避免與章節交卷請求重複送出
  const entries = allEntries.filter(
    (e) => e.inFlightUntil === undefined || e.inFlightUntil <= now,
  );
  if (entries.length === 0) {
    return { ok: true, flushed: 0, remaining: allEntries.length };
  }

  const flagStore = storage === undefined ? defaultStorage() : storage;
  const userRecordedFlagPrefix = `${MOCK_RECORDED_FLAG_PREFIX}${uid}:`;

  let flushed = 0;
  const batches = chunkOutboxForSubmit(entries);
  for (const batch of batches) {
    onBeforeBatch?.();
    let result: { ok: boolean; reason?: string };
    try {
      result = await submitFn(
        batch.map((e) => ({ questionId: e.questionId, selectedOption: e.selectedOption })),
        "quiz",
        uid,
      );
    } catch (err) {
      // 網路例外不算失敗次數
      return {
        ok: false,
        flushed,
        remaining: readOutbox(uid, storage, getNow()).length,
        reason: err instanceof Error ? err.message : "network_error",
      };
    }

    if (!result.ok) {
      const reason = result.reason ?? "submit_failed";
      // not_logged_in 與 account_changed 都不算次數、不移除佇列，且立刻停止這一輪補送
      if (reason !== "not_logged_in" && reason !== ACCOUNT_CHANGED_REASON) {
        const remaining = bumpFailedBatchTries(uid, batch, storage, getNow()).length;
        return { ok: false, flushed, remaining, reason };
      }
      return {
        ok: false,
        flushed,
        remaining: readOutbox(uid, storage, getNow()).length,
        reason,
      };
    }

    const remainingAfterBatch = removeOutboxEntries(uid, batch, storage, getNow());
    // 模擬考補送成功後（該場所有題目皆已清空），補寫本機入帳旗標，重開成績頁不再重覆計次（16c #10）
    if (flagStore) {
      const batchFlags = new Set<string>();
      for (const item of batch) {
        if (item.recordedFlag && item.recordedFlag.startsWith(userRecordedFlagPrefix)) {
          batchFlags.add(item.recordedFlag);
        }
      }
      if (batchFlags.size > 0) {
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
    }
    flushed += batch.length;
    onBatchSuccess?.();
  }

  const remaining = readOutbox(uid, storage, getNow()).length;
  if (flushed > 0 && storage === undefined && typeof window !== "undefined") {
    try {
      window.dispatchEvent(new Event(ANSWER_OUTBOX_FLUSHED_EVENT));
    } catch {
      // ignore
    }
  }
  return { ok: true, flushed, remaining };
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
        return runFlushOutbox(uid, submitFn, storage, options?.onBatchSuccess, getNow);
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
    return runFlushOutbox(uid, submitFn, storage, options?.onBatchSuccess, getNow);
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
    return await runFlushOutbox(
      uid,
      submitFn,
      storage,
      options?.onBatchSuccess,
      getNow,
      () => renewStorageLock(store, lockKey, owner, getNow() + ttlMs),
    );
  } finally {
    releaseStorageLock(store, lockKey, owner);
  }
}

/**
 * 補送指定使用者 outbox 內的待送出作答。
 * - 單分頁內以 inFlightBrowserFlushes 去重（防止頁面載入與 online 事件同時重複送出）
 * - 跨分頁優先用 navigator.locks（answers-outbox:<uid>）包住整個補送，拿到鎖後才讀 outbox
 * - 不支援 navigator.locks 時退回 localStorage 30 秒短鎖，避免分頁當掉後永遠鎖住
 * - 網路例外與 not_logged_in 保留且不計 tries；其餘失敗累計 tries，超過 5 次或 30 天自動丟棄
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
