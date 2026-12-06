const DIRTY_AT_KEY = "answers:dirty-at";
const SEEN_PREFIX = "answers:seen:";

export const ANSWERS_SAVED_EVENT = "answers:saved";

/** 作答送出成功後寫入時間戳並廣播事件，讓首頁與 /plan 各自判斷是否需要 router.refresh()。 */
export function markAnswersDirty(): void {
  try {
    window.sessionStorage.setItem(DIRTY_AT_KEY, String(Date.now()));
    window.dispatchEvent(new Event(ANSWERS_SAVED_EVENT));
  } catch {
    // sessionStorage 無法存取時略過
  }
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
