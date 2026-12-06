const DIRTY_KEY = "answers:dirty";

/** 作答送出成功後設旗標，讓首頁與 /plan 下次進來時 router.refresh() 一次。 */
export function markAnswersDirty(): void {
  try {
    window.sessionStorage.setItem(DIRTY_KEY, "1");
  } catch {
    // sessionStorage 無法存取時略過
  }
}

/** 讀取並清除旗標；回傳 true 代表需要 refresh 一次。 */
export function consumeAnswersDirty(): boolean {
  try {
    if (window.sessionStorage.getItem(DIRTY_KEY) !== "1") return false;
    window.sessionStorage.removeItem(DIRTY_KEY);
    return true;
  } catch {
    return false;
  }
}
