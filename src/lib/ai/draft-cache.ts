import type { Mode } from "./config";

const PREFIX = "ai:reply-cache:v1:";
export const MAX_CACHED_REPLIES = 10;

export type ReplyCacheKind = "question" | "kb_section" | "kb_selection" | "table";

export type CachedReply = {
  questionId: string;
  question: string;
  answer: string;
  mode: Mode;
  micro?: number;
  simulated?: boolean;
  savedAt: number;
};

function shortHash(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * 產生區分來源的本機暫存鍵（question / kb_section / kb_selection / table）。
 * 選取原文等較長細節以穩定短雜湊區分，避免鍵值過長或跨情境碰撞。
 */
export function replyCacheKey(kind: ReplyCacheKind, targetId: string, detail?: string): string {
  const target = targetId.trim();
  if (!target) return "";
  if (!detail) return `${kind}:${target}`;
  const cleaned = detail.replace(/\s+/g, " ").trim();
  return cleaned ? `${kind}:${target}:${shortHash(cleaned)}` : `${kind}:${target}`;
}

function matchesKey(storedKey: string, lookupKey: string): boolean {
  if (storedKey === lookupKey) return true;
  if (lookupKey.startsWith("question:")) {
    return storedKey === lookupKey.slice("question:".length);
  }
  return false;
}

function cacheKey(uid: string) {
  return PREFIX + uid;
}

function readAll(uid: string): CachedReply[] {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(cacheKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CachedReply =>
        !!item &&
        typeof item.questionId === "string" &&
        typeof item.question === "string" &&
        typeof item.answer === "string" &&
        (item.mode === "fast" || item.mode === "careful") &&
        Number.isFinite(item.savedAt),
    );
  } catch {
    return [];
  }
}

function writeAll(uid: string, items: CachedReply[]) {
  try {
    if (!items.length) localStorage.removeItem(cacheKey(uid));
    else localStorage.setItem(cacheKey(uid), JSON.stringify(items.slice(0, MAX_CACHED_REPLIES)));
  } catch {
    /* 瀏覽器停用或配額已滿時靜默略過，不影響主流程 */
  }
}

export function readReplyCache(uid: string, key: string): CachedReply | null {
  return readAll(uid).find((item) => matchesKey(item.questionId, key)) ?? null;
}

export function writeReplyCache(uid: string, entry: Omit<CachedReply, "savedAt">) {
  if (!uid || !entry.questionId || !entry.answer) return;
  const rest = readAll(uid).filter((item) => !matchesKey(item.questionId, entry.questionId));
  const next: CachedReply = {
    questionId: entry.questionId,
    question: entry.question,
    answer: entry.answer,
    mode: entry.mode,
    micro: entry.micro,
    simulated: entry.simulated,
    savedAt: Date.now(),
  };
  writeAll(uid, [next, ...rest].slice(0, MAX_CACHED_REPLIES));
}

export function removeReplyCache(uid: string, key: string) {
  if (!uid || !key) return;
  const items = readAll(uid);
  const next = items.filter((item) => !matchesKey(item.questionId, key));
  if (next.length !== items.length) writeAll(uid, next);
}

/** 登出或清除金鑰時一併清除此裝置上的 AI 回答本機暫存 */
export function clearAllReplyCaches(
  storage?: Pick<Storage, "removeItem"> & Partial<Pick<Storage, "length" | "key">> | null,
  uid?: string,
) {
  try {
    const target = storage === undefined ? localStorage : storage;
    if (!target) return;
    if (uid) target.removeItem(cacheKey(uid));
    if (typeof target.length === "number" && typeof target.key === "function") {
      const toRemove: string[] = [];
      for (let i = 0; i < target.length; i++) {
        const k = target.key(i);
        if (k && k.startsWith(PREFIX)) toRemove.push(k);
      }
      for (const k of toRemove) target.removeItem(k);
    }
  } catch {
    /* 忽略儲存錯誤 */
  }
}
