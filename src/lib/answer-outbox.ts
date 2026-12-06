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

/** 單批補送上限：保守低於 submitAnswers 的 1,000 筆／60 份考卷上限，同時對齊資料庫 500 筆 RPC 上限 */
const FLUSH_BATCH_MAX_ROWS = 500;
const FLUSH_BATCH_MAX_PAPERS = 50;

export type AnswerSaveStatus = "idle" | "saving" | "saved" | "queued";

export const ANSWER_SAVE_STATUS_COPY: Record<Exclude<AnswerSaveStatus, "idle">, string> = {
  saving: "儲存中…",
  saved: "作答已記錄，答錯的題目已收進我的題本。",
  queued: "網路不穩，作答先存在這台裝置，連上網路後會自動補送",
};

export interface OutboxEntry {
  questionId: string;
  selectedOption: OptionKey;
  at: number;
  tries: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type SubmitAnswersFn = (
  rows: { questionId: string; selectedOption: string; isCorrect?: boolean }[],
  quizMode: string,
) => Promise<{ ok: boolean; reason?: string }>;

function normalizeUserId(userId: string | null | undefined): string | null {
  if (typeof userId !== "string") return null;
  const trimmed = userId.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function answerOutboxKey(userId: string): string {
  return `${ANSWER_OUTBOX_PREFIX}${userId}`;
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

  return {
    questionId: obj.questionId,
    selectedOption: opt as OptionKey,
    at: obj.at,
    tries,
  };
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
): void {
  const uid = normalizeUserId(userId);
  if (!uid) return;
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;
  try {
    const key = answerOutboxKey(uid);
    if (entries.length === 0) {
      store.removeItem(key);
    } else {
      store.setItem(key, JSON.stringify(entries));
    }
  } catch {
    // 無痕視窗或容量滿時略過，不影響作答畫面
  }
}

export function enqueueOutbox(
  userId: string | null | undefined,
  rows: readonly { questionId: string; selectedOption: string; at?: number }[],
  storage?: StorageLike | null,
  max = ANSWER_OUTBOX_MAX,
  now = Date.now(),
): OutboxEntry[] {
  const uid = normalizeUserId(userId);
  if (!uid) return [];
  const incoming: OutboxEntry[] = [];
  for (const r of rows) {
    const entry = normalizeEntry(
      {
        questionId: r.questionId,
        selectedOption: r.selectedOption,
        at: r.at ?? now,
        tries: 0,
      },
      now,
    );
    if (entry) incoming.push(entry);
  }
  const existing = readOutbox(uid, storage, now);
  if (incoming.length === 0) return existing;
  const merged = mergeOutboxEntries(existing, incoming, max, now);
  writeOutbox(uid, merged, storage);
  return merged;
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

const inFlightBrowserFlushes = new Map<string, Promise<FlushOutboxResult>>();

async function runFlushOutbox(
  uid: string,
  submitFn: SubmitAnswersFn,
  storage: StorageLike | null | undefined,
  onBatchSuccess: (() => void) | undefined,
  now: number,
): Promise<FlushOutboxResult> {
  const entries = readOutbox(uid, storage, now);
  // 若原本有過期或超過上限的髒項目被讀出過濾，順手寫回清掉 storage key
  if (entries.length === 0) {
    writeOutbox(uid, [], storage);
    return { ok: true, flushed: 0, remaining: 0 };
  }

  let flushed = 0;
  const batches = chunkOutboxForSubmit(entries);
  for (const batch of batches) {
    let result: { ok: boolean; reason?: string };
    try {
      result = await submitFn(
        batch.map((e) => ({ questionId: e.questionId, selectedOption: e.selectedOption })),
        "quiz",
      );
    } catch (err) {
      // 網路例外不算失敗次數
      return {
        ok: false,
        flushed,
        remaining: readOutbox(uid, storage, now).length,
        reason: err instanceof Error ? err.message : "network_error",
      };
    }

    if (!result.ok) {
      const reason = result.reason ?? "submit_failed";
      // not_logged_in 不算次數；其餘伺服器拒絕原因累計 tries，超過 5 次丟棄
      if (reason !== "not_logged_in") {
        const remaining = bumpFailedBatchTries(uid, batch, storage, now).length;
        return { ok: false, flushed, remaining, reason };
      }
      return {
        ok: false,
        flushed,
        remaining: readOutbox(uid, storage, now).length,
        reason,
      };
    }

    removeOutboxEntries(uid, batch, storage, now);
    flushed += batch.length;
    onBatchSuccess?.();
  }

  const remaining = readOutbox(uid, storage, now).length;
  if (flushed > 0 && storage === undefined && typeof window !== "undefined") {
    try {
      window.dispatchEvent(new Event(ANSWER_OUTBOX_FLUSHED_EVENT));
    } catch {
      // ignore
    }
  }
  return { ok: true, flushed, remaining };
}

/**
 * 補送指定使用者 outbox 內的待送出作答。
 * 瀏覽器端以使用者別單分頁鎖防止頁面載入與 online 事件同時重複送出；
 * 網路例外與 not_logged_in 保留且不計 tries；其餘失敗累計 tries，超過 5 次或 30 天自動丟棄。
 */
export function flushOutbox(
  userId: string | null | undefined,
  submitFn: SubmitAnswersFn,
  options?: { storage?: StorageLike | null; onBatchSuccess?: () => void; now?: number },
): Promise<FlushOutboxResult> {
  const uid = normalizeUserId(userId);
  if (!uid) return Promise.resolve({ ok: true, flushed: 0, remaining: 0 });

  const storage = options?.storage;
  const now = options?.now ?? Date.now();
  if (storage !== undefined) {
    return runFlushOutbox(uid, submitFn, storage, options?.onBatchSuccess, now);
  }
  let existing = inFlightBrowserFlushes.get(uid);
  if (!existing) {
    existing = runFlushOutbox(uid, submitFn, undefined, options?.onBatchSuccess, now).finally(() => {
      inFlightBrowserFlushes.delete(uid);
    });
    inFlightBrowserFlushes.set(uid, existing);
  }
  return existing;
}
