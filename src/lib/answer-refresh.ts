const DIRTY_AT_KEY = "answers:dirty-at";
const SEEN_PREFIX = "answers:seen:";
const ANSWERS_DIRTY_CHANNEL = "rnhighpass:answers-dirty:v1";
const ANSWERS_DIRTY_STORAGE_KEY = "rnhighpass:answers-dirty:v1";

export const ANSWERS_SAVED_EVENT = "answers:saved";

// sessionStorage 被停用時，仍讓同一份文件內的路由切換收到作答變更。
let memoryDirtyAt = 0;
const memorySeen = new Map<string, number>();

function rememberDirty(at: number) {
  memoryDirtyAt = Math.max(memoryDirtyAt, at);
  try {
    window.sessionStorage.setItem(DIRTY_AT_KEY, String(memoryDirtyAt));
  } catch {
    // 使用分頁記憶體
  }
}

let tabSenderId: string | null = null;
function getSenderId(): string {
  if (tabSenderId) return tabSenderId;
  tabSenderId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return tabSenderId;
}

function broadcastAnswersDirty(ts: number): void {
  if (typeof window === "undefined") return;
  const payload = { ts, senderId: getSenderId() };
  let sent = false;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel(ANSWERS_DIRTY_CHANNEL);
      ch.postMessage(payload);
      ch.close();
      sent = true;
    } catch {
      sent = false;
    }
  }
  if (!sent) {
    try {
      window.localStorage.setItem(ANSWERS_DIRTY_STORAGE_KEY, JSON.stringify(payload));
      window.localStorage.removeItem(ANSWERS_DIRTY_STORAGE_KEY);
    } catch {
      // 無痕或停用 storage 時略過
    }
  }
}

/**
 * 訂閱其他分頁的作答變更通知（刪除紀錄、送出作答），讓其他分頁的 ProgressMeter 等 client 快取重讀。
 * 純瀏覽器本機機制（BroadcastChannel，退回 storage event），0 額外網路請求。
 */
export function subscribeCrossTabAnswersDirty(onDirty: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const selfId = getSenderId();

  const handlePayload = (raw: unknown) => {
    if (!raw || typeof raw !== "object") return;
    const obj = raw as { ts?: unknown; senderId?: unknown };
    if (typeof obj.senderId === "string" && obj.senderId === selfId) return;
    rememberDirty(typeof obj.ts === "number" && Number.isFinite(obj.ts) ? obj.ts : Date.now());
    onDirty();
  };

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(ANSWERS_DIRTY_CHANNEL);
      channel.onmessage = (event) => handlePayload(event.data);
    } catch {
      channel = null;
    }
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== ANSWERS_DIRTY_STORAGE_KEY || !event.newValue) return;
    try {
      handlePayload(JSON.parse(event.newValue));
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

/** 作答送出或刪除成功後寫入時間戳並廣播本分頁與跨分頁事件，讓首頁、/plan 與 ProgressMeter 重讀。 */
export function markAnswersDirty(): void {
  if (typeof window === "undefined") return;
  const now = Date.now();
  rememberDirty(now);
  window.dispatchEvent(new Event(ANSWERS_SAVED_EVENT));
  broadcastAnswersDirty(now);
}

/** 先讀取變更時間，讓頁面在刷新完成後才確認該次變更，避免途中換頁漏掉更新。 */
export function pendingAnswersAt(pathname: string): number {
  try {
    const dirty = Number(window.sessionStorage.getItem(DIRTY_AT_KEY));
    const seen = Number(window.sessionStorage.getItem(SEEN_PREFIX + pathname)) || 0;
    return Number.isFinite(dirty) && dirty > seen ? dirty : 0;
  } catch {
    return memoryDirtyAt > (memorySeen.get(pathname) ?? 0) ? memoryDirtyAt : 0;
  }
}

export function markAnswersSeen(pathname: string, at: number): void {
  memorySeen.set(pathname, Math.max(memorySeen.get(pathname) ?? 0, at));
  try {
    const key = SEEN_PREFIX + pathname;
    const seen = Number(window.sessionStorage.getItem(key)) || 0;
    if (at > seen) window.sessionStorage.setItem(key, String(at));
  } catch {
    // 停用儲存時仍可收到當頁事件
  }
}

/** 純前端進度快取失效後即可標成已讀。 */
export function checkAnswersDirty(pathname: string): boolean {
  const at = pendingAnswersAt(pathname);
  if (at) markAnswersSeen(pathname, at);
  return at > 0;
}
