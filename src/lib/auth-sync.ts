/**
 * 跨分頁帳號狀態同步與私人頁面判定（批次 16a #5）。
 *
 * - 只使用瀏覽器本機機制（BroadcastChannel，不支援時退回 localStorage storage event）
 * - 不新增任何 Supabase 查詢
 */

export const VIEWER_UID_CHANGED_EVENT = "rnhighpass:viewer-uid-changed";
export const BEFORE_AUTH_RELOAD_EVENT = "rnhighpass:before-auth-reload";
export const AUTH_SYNC_CHANNEL_NAME = "rnhighpass:auth-sync:v1";
export const AUTH_SYNC_STORAGE_KEY = "rnhighpass:auth-sync:v1";

export interface ViewerUidChangeDetail {
  prevUserId: string | null;
  nextUserId: string | null;
  source: "local" | "remote";
}

export type AuthSyncMessage =
  | {
      type: "uid-changed";
      prevUserId: string | null;
      nextUserId: string | null;
      senderId: string;
      at: number;
    }
  | {
      type: "uid-active";
      userId: string;
      senderId: string;
      at: number;
    };

let cachedSenderId: string | null = null;
let messageSeq = 0;

function getTabSenderId(): string {
  if (cachedSenderId) return cachedSenderId;
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    cachedSenderId = crypto.randomUUID();
  } else {
    cachedSenderId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
  return cachedSenderId;
}

/**
 * 判斷是否為「前一位已登入帳號登出（A → null）或換成另一帳號（A → B）」。
 * 匿名 → 登入（null → A）不屬於需要清除前一位私人畫面的事件。
 */
export function isUidSwitchOrLogout(
  prevUserId: string | null | undefined,
  nextUserId: string | null | undefined,
): boolean {
  const prev = typeof prevUserId === "string" && prevUserId.trim() ? prevUserId.trim() : null;
  const next = typeof nextUserId === "string" && nextUserId.trim() ? nextUserId.trim() : null;
  return prev !== null && prev !== next;
}

/**
 * 判斷目前路徑是否屬於「含伺服器渲染個人資料或作答狀態」的私人頁面：
 * 另一分頁登出或換帳號時須整頁重載，並於 pageshow（bfcache 回復）時核對 /api/me。
 *
 * 注意：/privacy 與 /search 不在此清單：
 * - /privacy 須維持掛載以自動關閉刪除確認框並顯示帳號變更提示（16a #1）
 * - /search 改由事件清除記憶體近期搜尋與返回狀態（16a #5）
 */
export function isPrivatePagePath(pathname: string): boolean {
  if (!pathname) return false;
  if (pathname === "/") return true;
  const prefixes = [
    "/me",
    "/stats",
    "/mistakes",
    "/favorites",
    "/plan",
    "/quiz",
    "/settings",
    "/admin",
    "/report",
  ];
  for (const prefix of prefixes) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return true;
  }
  if (pathname.startsWith("/chapters/") && pathname.endsWith("/quiz")) return true;
  if (pathname.startsWith("/learn/") && pathname.endsWith("/quiz")) return true;
  // 伺服器把本人的作答狀態畫進題號方格與題卡；疾病刷題也在這裡
  if (pathname.startsWith("/diseases/")) return true;
  if (pathname === "/exams" || (pathname.startsWith("/exams/") && pathname !== "/exams/trends")) return true;
  if (pathname === "/mock-exam" || pathname.startsWith("/mock-exam/")) return true;
  return false;
}

function parseAuthSyncMessage(raw: unknown): AuthSyncMessage | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.senderId !== "string" || !obj.senderId) return null;
  if (typeof obj.at !== "number" || !Number.isFinite(obj.at)) return null;
  if (obj.type === "uid-changed") {
    const prevUserId = typeof obj.prevUserId === "string" ? obj.prevUserId : null;
    const nextUserId = typeof obj.nextUserId === "string" ? obj.nextUserId : null;
    return {
      type: "uid-changed",
      prevUserId,
      nextUserId,
      senderId: obj.senderId,
      at: obj.at,
    };
  }
  if (obj.type === "uid-active") {
    if (typeof obj.userId !== "string" || !obj.userId.trim()) return null;
    return {
      type: "uid-active",
      userId: obj.userId,
      senderId: obj.senderId,
      at: obj.at,
    };
  }
  return null;
}

function postAuthSyncMessage(message: AuthSyncMessage): void {
  if (typeof window === "undefined") return;
  let sentViaChannel = false;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel(AUTH_SYNC_CHANNEL_NAME);
      ch.postMessage(message);
      ch.close();
      sentViaChannel = true;
    } catch {
      sentViaChannel = false;
    }
  }
  // 不支援 BroadcastChannel 時退回 localStorage storage event
  if (!sentViaChannel) {
    try {
      window.localStorage.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify(message));
      window.localStorage.removeItem(AUTH_SYNC_STORAGE_KEY);
    } catch {
      // 無痕或停用 storage 時略過
    }
  }
}

export function broadcastAuthUidChanged(
  prevUserId: string | null,
  nextUserId: string | null,
): void {
  messageSeq += 1;
  postAuthSyncMessage({
    type: "uid-changed",
    prevUserId,
    nextUserId,
    senderId: getTabSenderId(),
    at: Date.now() * 1000 + (messageSeq % 1000),
  });
}

/**
 * 分頁初始載入取得已登入 UID 時廣播，讓同一瀏覽器中仍停在前一帳號的舊分頁能即時偵測 A → B 切換。
 */
export function broadcastActiveUid(userId: string): void {
  const trimmed = userId.trim();
  if (!trimmed) return;
  messageSeq += 1;
  postAuthSyncMessage({
    type: "uid-active",
    userId: trimmed,
    senderId: getTabSenderId(),
    at: Date.now() * 1000 + (messageSeq % 1000),
  });
}

export function subscribeAuthSync(onMessage: (message: AuthSyncMessage) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const selfId = getTabSenderId();
  const seen = new Set<string>();

  const deliver = (raw: unknown) => {
    const parsed = parseAuthSyncMessage(raw);
    if (!parsed || parsed.senderId === selfId) return;
    const dedupeKey = `${parsed.senderId}:${parsed.at}:${parsed.type}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    if (seen.size > 50) {
      const first = seen.values().next().value;
      if (first) seen.delete(first);
    }
    onMessage(parsed);
  };

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(AUTH_SYNC_CHANNEL_NAME);
      channel.onmessage = (event) => deliver(event.data);
    } catch {
      channel = null;
    }
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== AUTH_SYNC_STORAGE_KEY || !event.newValue) return;
    try {
      deliver(JSON.parse(event.newValue));
    } catch {
      // ignore
    }
  };
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener("storage", onStorage);
    if (channel) {
      try {
        channel.close();
      } catch {
        // ignore
      }
    }
  };
}

export function dispatchViewerUidChanged(detail: ViewerUidChangeDetail): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent<ViewerUidChangeDetail>(VIEWER_UID_CHANGED_EVENT, { detail }));
  } catch {
    // ignore
  }
}

export function dispatchBeforeAuthReload(detail: ViewerUidChangeDetail): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent<ViewerUidChangeDetail>(BEFORE_AUTH_RELOAD_EVENT, { detail }));
  } catch {
    // ignore
  }
}
