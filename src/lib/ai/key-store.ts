import { clearAllReplyCaches } from "./draft-cache";

export const KEY = "ai:gemini-key:v1";
const CONFIRMED = "ai:neon-confirmed:v1";
const CHANGED = "ai:key-changed";
type Entry = { uid: string; key: string; savedAt: number };

export function subscribeKey(refresh: () => void) {
  function changed(event: StorageEvent) {
    if (!event.key || event.key === KEY) refresh();
  }
  window.addEventListener("storage", changed);
  window.addEventListener(CHANGED, refresh);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener(CHANGED, refresh);
  };
}
function notify() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CHANGED));
}

export const AI_CLEANUP_WARNING = "這台裝置可能還留有 AI 金鑰或問答，請清除此網站資料";

export function clearKeyAndCaches(storage?: Pick<Storage, "removeItem"> | null) {
  const owner = storage === undefined ? entry()?.uid : undefined;
  let keyCleared = false;
  try {
    const target = storage === undefined ? localStorage : storage;
    if (target) {
      target.removeItem(KEY);
      target.removeItem(CONFIRMED);
      keyCleared = true;
    }
  } catch {
    // 仍需獨立嘗試清除問答
  }
  const cachesCleared = clearAllReplyCaches(storage, owner);
  if (storage === undefined) notify();
  return { keyCleared, cachesCleared };
}

export function clearKey(storage?: Pick<Storage, "removeItem"> | null) {
  const result = clearKeyAndCaches(storage);
  return result.keyCleared && result.cachesCleared;
}

export function storeKey(uid: string, value: string) {
  const key = value.trim();
  if (!uid || !/^[!-~]{5,}$/.test(key)) return false;
  try {
    localStorage.removeItem(CONFIRMED);
    localStorage.setItem(KEY, JSON.stringify({ uid, key, savedAt: Date.now() }));
    notify();
    return true;
  } catch {
    return false;
  }
}

function entry(): Entry | null {
  try {
    const item = localStorage.getItem(KEY);
    if (!item) return null;
    const record = JSON.parse(item);
    if (
      typeof record?.uid === "string" &&
      typeof record.key === "string" &&
      record.key.length > 4 &&
      Number.isFinite(record.savedAt)
    )
      return record;
  } catch {
    /* 損毀或瀏覽器停用儲存 */
  }
  return null;
}

// 只在 viewer 已確認身分時清除。舊分頁收到延遲的廣播時，不刪新帳號剛存的金鑰。
export function reconcileKey(uid: string | null, previous?: string) {
  const record = entry();
  if (previous && record && record.uid !== previous) return;
  if (!uid || record?.uid !== uid) return clearKeyAndCaches();
}
export function readKey(uid: string) {
  const record = entry();
  if (!uid || record?.uid !== uid) {
    reconcileKey(uid);
    return null;
  }
  return record.key;
}

// React 只訂閱遮罩狀態，不把金鑰放進元件狀態或 server action。
export function keyStatus(uid: string) {
  const record = entry();
  return record?.uid === uid ? record.savedAt + ":" + record.key.slice(-4) : "";
}
export function skipNeonConfirm(uid: string) {
  try {
    return localStorage.getItem(CONFIRMED) === uid;
  } catch {
    return false;
  }
}
export function rememberNeon(uid: string) {
  try {
    localStorage.setItem(CONFIRMED, uid);
  } catch {
    /* 下次仍提醒 */
  }
}
