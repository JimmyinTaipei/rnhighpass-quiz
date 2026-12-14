// 模擬考離開攔截：模擬考外框（layout，server 元件）的「← 返回／回首頁」連結要知道
// 目前是否正在考試中（計時不會暫停）或成績頁有未存進帳號的作答，先跳出確認視窗。
// MockExamSession 在作答中／成績頁登記 guard，離開或卸載時取消登記；外框的 HomeLink 點擊時查詢。

export interface LeaveGuard {
  /** in_progress：考試計時中返回確認（R4 P1-2）；unsaved_result：未存帳號成績詢問是否保留 */
  kind?: "in_progress" | "unsaved_result";
  /** 離開前是否要跳確認視窗 */
  shouldAsk: () => boolean;
  /** B05：使用者選「保留」前先重寫並回讀核對同場交卷快照，回傳 false 時留在成績頁提示 */
  persistBeforeKeep?: () => boolean;
  /** 使用者選「不保留」（unsaved_result）：清掉這台裝置上這次作答的存檔 */
  discard?: () => void;
  /** 使用者確認離開前呼叫（例如關閉 beforeunload 避免瀏覽器再跳第二次確認） */
  onConfirmLeave?: () => void;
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
