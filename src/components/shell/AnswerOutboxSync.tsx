"use client";

import { useEffect } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { submitAnswers } from "@/lib/actions";
import { clearLegacyOutbox, flushOutbox, readOutbox } from "@/lib/answer-outbox";
import { markAnswersDirty } from "@/lib/answer-refresh";

/**
 * 掛在主站外框的待送出作答補送元件（S-2）：
 * - 掛載時清除舊版未分帳號的 answers:outbox:v1 key（尚未上線，無需遷移）
 * - 已登入且自己帳號的 outbox（answers:outbox:v1:<userId>）非空時才呼叫 submitAnswers，正常路徑 0 額外請求
 * - 頁面載入（登入狀態就緒後）與瀏覽器 online 事件各觸發一次；成功即清空
 * - 未登入時不送出、也不清空任何帳號的 outbox
 */
export function AnswerOutboxSync() {
  const viewer = useViewer();

  useEffect(() => {
    clearLegacyOutbox();
  }, []);

  useEffect(() => {
    if (viewer.loading || !viewer.loggedIn || !viewer.userId) return;
    const userId = viewer.userId;

    const tryFlush = () => {
      if (readOutbox(userId).length === 0) return;
      void flushOutbox(userId, submitAnswers, {
        onBatchSuccess: () => markAnswersDirty(),
      });
    };

    tryFlush();
    window.addEventListener("online", tryFlush);
    return () => window.removeEventListener("online", tryFlush);
  }, [viewer.loading, viewer.loggedIn, viewer.userId]);

  return null;
}
