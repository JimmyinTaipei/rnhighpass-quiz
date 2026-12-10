// 成績頁的離開攔截：模擬考外框（layout，server 元件）的「回首頁」連結要知道
// 「這次作答還沒存進帳號」，才能先問使用者要不要保留。
// MockExamSession 在成績頁登記一個 guard，離開成績頁或卸載時取消登記；外框的 HomeLink 點擊時來問。

export interface LeaveGuard {
  /** 這次作答還沒存進帳號，離開前要問 */
  shouldAsk: () => boolean;
  /** 使用者選「不保留」：清掉這台裝置上這次作答的存檔 */
  discard: () => void;
}

let current: LeaveGuard | null = null;

/** 登記 guard，回傳取消登記的函式（只取消自己登記的那一個） */
export function setLeaveGuard(guard: LeaveGuard): () => void {
  current = guard;
  return () => {
    if (current === guard) current = null;
  };
}

export function getLeaveGuard(): LeaveGuard | null {
  return current;
}
