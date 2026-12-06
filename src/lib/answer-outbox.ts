import { paperKeyOf, VALID_OPTION_SET } from "./answer-grading";
import type { OptionKey } from "./quiz-utils";

export const ANSWER_OUTBOX_KEY = "answers:outbox:v1";
export const ANSWER_OUTBOX_MAX = 2000;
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

function defaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function normalizeEntry(raw: unknown): OutboxEntry | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.questionId !== "string" || obj.questionId.trim().length === 0) return null;
  const opt =
    typeof obj.selectedOption === "string" ? obj.selectedOption.trim().toUpperCase() : "";
  if (!VALID_OPTION_SET.has(opt)) return null;
  if (typeof obj.at !== "number" || !Number.isFinite(obj.at)) return null;
  return {
    questionId: obj.questionId,
    selectedOption: opt as OptionKey,
    at: obj.at,
  };
}

/**
 * 合併既有的與新進的 outbox 項目：
 * - 同題只留最新一筆（at 較大者優先；at 相同時新進覆蓋舊值）
 * - 依時間順序保留最新 max 筆（預設 2,000 筆）
 */
export function mergeOutboxEntries(
  existing: readonly OutboxEntry[],
  incoming: readonly OutboxEntry[],
  max = ANSWER_OUTBOX_MAX,
): OutboxEntry[] {
  const byId = new Map<string, { entry: OutboxEntry; seq: number }>();
  let seq = 0;

  for (const raw of existing) {
    const entry = normalizeEntry(raw);
    if (!entry) continue;
    const prev = byId.get(entry.questionId);
    if (!prev || entry.at >= prev.entry.at) {
      byId.set(entry.questionId, { entry, seq: seq++ });
    }
  }
  for (const raw of incoming) {
    const entry = normalizeEntry(raw);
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

export function parseOutbox(raw: unknown, max = ANSWER_OUTBOX_MAX): OutboxEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: OutboxEntry[] = [];
  for (const item of raw) {
    const entry = normalizeEntry(item);
    if (entry) valid.push(entry);
  }
  return mergeOutboxEntries([], valid, max);
}

export function readOutbox(storage?: StorageLike | null): OutboxEntry[] {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return [];
  try {
    const raw = store.getItem(ANSWER_OUTBOX_KEY);
    if (!raw) return [];
    return parseOutbox(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeOutbox(entries: readonly OutboxEntry[], storage?: StorageLike | null): void {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;
  try {
    if (entries.length === 0) {
      store.removeItem(ANSWER_OUTBOX_KEY);
    } else {
      store.setItem(ANSWER_OUTBOX_KEY, JSON.stringify(entries));
    }
  } catch {
    // 無痕視窗或容量滿時略過，不影響作答畫面
  }
}

export function enqueueOutbox(
  rows: readonly { questionId: string; selectedOption: string; at?: number }[],
  storage?: StorageLike | null,
  max = ANSWER_OUTBOX_MAX,
): OutboxEntry[] {
  const now = Date.now();
  const incoming: OutboxEntry[] = [];
  for (const r of rows) {
    const entry = normalizeEntry({
      questionId: r.questionId,
      selectedOption: r.selectedOption,
      at: r.at ?? now,
    });
    if (entry) incoming.push(entry);
  }
  const existing = readOutbox(storage);
  if (incoming.length === 0) return existing;
  const merged = mergeOutboxEntries(existing, incoming, max);
  writeOutbox(merged, storage);
  return merged;
}

/**
 * 僅移除已成功送出的項目（比對 at，避免把送出期間同一題新寫入的答案誤刪）。
 */
export function removeOutboxEntries(
  sent: readonly Pick<OutboxEntry, "questionId" | "at">[],
  storage?: StorageLike | null,
): OutboxEntry[] {
  if (sent.length === 0) return readOutbox(storage);
  const sentAtById = new Map<string, number>();
  for (const s of sent) {
    const prev = sentAtById.get(s.questionId);
    if (prev === undefined || s.at > prev) sentAtById.set(s.questionId, s.at);
  }
  const current = readOutbox(storage);
  const remaining = current.filter((entry) => {
    const sentAt = sentAtById.get(entry.questionId);
    return sentAt === undefined || entry.at > sentAt;
  });
  writeOutbox(remaining, storage);
  return remaining;
}

export function clearOutbox(storage?: StorageLike | null): void {
  writeOutbox([], storage);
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

let inFlightBrowserFlush: Promise<FlushOutboxResult> | null = null;

async function runFlushOutbox(
  submitFn: SubmitAnswersFn,
  storage: StorageLike | null | undefined,
  onBatchSuccess?: () => void,
): Promise<FlushOutboxResult> {
  const entries = readOutbox(storage);
  if (entries.length === 0) {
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
      return {
        ok: false,
        flushed,
        remaining: readOutbox(storage).length,
        reason: err instanceof Error ? err.message : "network_error",
      };
    }

    if (!result.ok) {
      return {
        ok: false,
        flushed,
        remaining: readOutbox(storage).length,
        reason: result.reason ?? "submit_failed",
      };
    }

    removeOutboxEntries(batch, storage);
    flushed += batch.length;
    onBatchSuccess?.();
  }

  const remaining = readOutbox(storage).length;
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
 * 補送 outbox 內的待送出作答。
 * 瀏覽器端以單分頁鎖防止頁面載入與 online 事件同時重複送出；
 * 任一批失敗或拋出例外時保留未送出的項目，不清空 outbox。
 */
export function flushOutbox(
  submitFn: SubmitAnswersFn,
  options?: { storage?: StorageLike | null; onBatchSuccess?: () => void },
): Promise<FlushOutboxResult> {
  const storage = options?.storage;
  if (storage !== undefined) {
    return runFlushOutbox(submitFn, storage, options?.onBatchSuccess);
  }
  if (!inFlightBrowserFlush) {
    inFlightBrowserFlush = runFlushOutbox(submitFn, undefined, options?.onBatchSuccess).finally(() => {
      inFlightBrowserFlush = null;
    });
  }
  return inFlightBrowserFlush;
}
