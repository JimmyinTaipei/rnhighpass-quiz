"use client";

import { useEffect } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { submitAnswers } from "@/lib/actions";
import { flushOutbox, readOutbox } from "@/lib/answer-outbox";
import { markAnswersDirty } from "@/lib/answer-refresh";

/**
 * 掛在主站外框的待送出作答補送元件（S-2）：
 * - 已登入且 localStorage outbox 非空時才呼叫 submitAnswers，正常路徑 0 額外請求
 * - 頁面載入（登入狀態就緒後）與瀏覽器 online 事件各觸發一次；成功即清空
 * - 未登入時不送出、也不清空，保留給登入後再補送
 */
export function AnswerOutboxSync() {
  const viewer = useViewer();

  useEffect(() => {
    if (viewer.loading || !viewer.loggedIn) return;

    const tryFlush = () => {
      if (readOutbox().length === 0) return;
      void flushOutbox(submitAnswers, {
        onBatchSuccess: () => markAnswersDirty(),
      });
    };

    tryFlush();
    window.addEventListener("online", tryFlush);
    return () => window.removeEventListener("online", tryFlush);
  }, [viewer.loading, viewer.loggedIn]);

  return null;
}
