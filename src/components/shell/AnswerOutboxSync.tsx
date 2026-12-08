"use client";

import { useEffect } from "react";
import { useToast } from "@/components/ui/overlays";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { ACCOUNT_CHANGED_ANSWER_COPY, ACCOUNT_CHANGED_REASON } from "@/lib/account-guard";
import { submitAnswers } from "@/lib/actions";
import {
  clearLegacyOutbox,
  flushOutbox,
  nextOutboxInFlightExpiry,
  readOutbox,
} from "@/lib/answer-outbox";
import { markAnswersDirty } from "@/lib/answer-refresh";

/**
 * 掛在主站外框的待送出作答補送元件（S-2、16a、16c）：
 * - 掛載時清除舊版未分帳號的 answers:outbox:v1 key（尚未上線，無需遷移）
 * - 已登入且自己帳號的 outbox（answers:outbox:v1:<userId>）非空時才呼叫 submitAnswers，正常路徑 0 額外請求
 * - 補送時帶入該佇列對應的 userId 核對身分；若伺服器回 account_changed，保留原帳號佇列並停止這一輪補送
 * - 模擬考項目補送成功時由 flushOutbox 自動補寫 recordedFlag（16c #10）
 * - 若佇列內僅有尚未到期的「送出中（inFlightUntil）」項目，待 TTL 到期後再補送一次（16c #16）
 * - 頁面載入（登入狀態就緒後）與瀏覽器 online 事件各觸發一次；成功即清空
 * - 未登入時不送出、也不清空任何帳號的 outbox
 */
export function AnswerOutboxSync() {
  const viewer = useViewer();
  const toast = useToast();

  useEffect(() => {
    clearLegacyOutbox();
  }, []);

  useEffect(() => {
    if (viewer.loading || !viewer.loggedIn || !viewer.userId) return;
    const userId = viewer.userId;
    let active = true;
    let stoppedForAccountChange = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleInFlightRetry = () => {
      if (!active || stoppedForAccountChange) return;
      if (retryTimer !== null) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      const now = Date.now();
      const nextExpiry = nextOutboxInFlightExpiry(readOutbox(userId, undefined, now), now);
      if (nextExpiry !== null) {
        retryTimer = setTimeout(() => {
          retryTimer = null;
          tryFlush();
        }, Math.max(100, nextExpiry - now + 50));
      }
    };

    const tryFlush = () => {
      if (!active || stoppedForAccountChange) return;
      const now = Date.now();
      const current = readOutbox(userId, undefined, now);
      if (current.length === 0) return;
      const hasReady = current.some(
        (e) => e.inFlightUntil === undefined || e.inFlightUntil <= now,
      );
      if (!hasReady) {
        scheduleInFlightRetry();
        return;
      }
      void flushOutbox(userId, submitAnswers, {
        onBatchSuccess: () => markAnswersDirty(),
      }).then((res) => {
        if (!active) return;
        if (!res.ok && res.reason === ACCOUNT_CHANGED_REASON) {
          stoppedForAccountChange = true;
          toast(ACCOUNT_CHANGED_ANSWER_COPY, { tone: "error" });
          return;
        }
        scheduleInFlightRetry();
      });
    };

    tryFlush();
    window.addEventListener("online", tryFlush);
    return () => {
      active = false;
      if (retryTimer !== null) clearTimeout(retryTimer);
      window.removeEventListener("online", tryFlush);
    };
  }, [viewer.loading, viewer.loggedIn, viewer.userId, toast]);

  return null;
}
