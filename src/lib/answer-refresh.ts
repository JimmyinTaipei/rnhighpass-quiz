const DIRTY_AT_KEY = "answers:dirty-at";
const SEEN_PREFIX = "answers:seen:";
const ANSWERS_DIRTY_CHANNEL = "rnhighpass:answers-dirty:v1";
const ANSWERS_DIRTY_STORAGE_KEY = "rnhighpass:answers-dirty:v1";

export const ANSWERS_SAVED_EVENT = "answers:saved";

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
    try {
      const ts = typeof obj.ts === "number" && Number.isFinite(obj.ts) ? obj.ts : Date.now();
      window.sessionStorage.setItem(DIRTY_AT_KEY, String(ts));
    } catch {
      // ignore
    }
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
  const now = Date.now();
  try {
    window.sessionStorage.setItem(DIRTY_AT_KEY, String(now));
    window.dispatchEvent(new Event(ANSWERS_SAVED_EVENT));
  } catch {
    // sessionStorage 無法存取時略過
  }
  broadcastAnswersDirty(now);
}

/**
 * 比對目前頁面（pathname）看過的時間與最新作答送出時間。
 * 若 dirty-at > seen，更新該頁的 seen 時間戳並回傳 true；否則回傳 false。
 */
export function checkAnswersDirty(pathname: string): boolean {
  try {
    const rawDirty = window.sessionStorage.getItem(DIRTY_AT_KEY);
    if (!rawDirty) return false;
    const dirtyAt = Number(rawDirty);
    if (!Number.isFinite(dirtyAt)) return false;

    const seenKey = `${SEEN_PREFIX}${pathname}`;
    const rawSeen = window.sessionStorage.getItem(seenKey);
    const seenAt = rawSeen ? Number(rawSeen) : 0;
    if (Number.isFinite(seenAt) && dirtyAt <= seenAt) return false;

    window.sessionStorage.setItem(seenKey, String(dirtyAt));
    return true;
  } catch {
    return false;
  }
}
