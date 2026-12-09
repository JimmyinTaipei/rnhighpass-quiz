// 錯題標記 500 ms 防抖動佇列：連點多個膠囊時合併成一次請求，切題或離開頁面時立即送出。
// 純函式／類別，不依賴 React，方便單元測試。

export const MARK_DEBOUNCE_MS = 500;

export interface DebouncedMarkSender {
  /** 排程送出某題最新標記（同題 500 ms 內再呼叫會重置計時並以最後一次為準） */
  schedule(questionId: string, marks: number): void;
  /** 立即送出指定題目的待送標記（切題、收合卡片時呼叫） */
  flushQuestion(questionId: string): void;
  /** 立即送出所有待送標記（離開頁面、pagehide、卸載時呼叫） */
  flushAll(): void;
  /** 取消指定題目的待送標記（例如同題剛重新作答） */
  cancelQuestion(questionId: string): void;
  /** 目前尚未送出的題目數量 */
  pendingCount(): number;
}

export function createDebouncedMarkSender(
  onFlush: (questionId: string, marks: number) => void,
  delayMs = MARK_DEBOUNCE_MS,
): DebouncedMarkSender {
  const pending = new Map<string, { marks: number; timer: ReturnType<typeof setTimeout> }>();

  const flushQuestion = (questionId: string) => {
    const item = pending.get(questionId);
    if (!item) return;
    clearTimeout(item.timer);
    pending.delete(questionId);
    onFlush(questionId, item.marks);
  };

  const schedule = (questionId: string, marks: number) => {
    const existing = pending.get(questionId);
    if (existing) clearTimeout(existing.timer);
    const timer = setTimeout(() => {
      flushQuestion(questionId);
    }, delayMs);
    pending.set(questionId, { marks, timer });
  };

  const flushAll = () => {
    const ids = [...pending.keys()];
    for (const id of ids) {
      flushQuestion(id);
    }
  };

  const cancelQuestion = (questionId: string) => {
    const existing = pending.get(questionId);
    if (!existing) return;
    clearTimeout(existing.timer);
    pending.delete(questionId);
  };

  const pendingCount = () => pending.size;

  return { schedule, flushQuestion, flushAll, cancelQuestion, pendingCount };
}
