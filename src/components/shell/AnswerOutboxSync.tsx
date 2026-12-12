"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AlertCircle } from "lucide-react";
import { Dialog, useToast } from "@/components/ui/overlays";
import { Button } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { ACCOUNT_CHANGED_ANSWER_COPY, ACCOUNT_CHANGED_REASON } from "@/lib/account-guard";
import { setAnswerMarks, submitAnswers } from "@/lib/actions";
import {
  ANSWER_OUTBOX_CHANGED_EVENT,
  ANSWER_OUTBOX_ENQUEUED_EVENT,
  ANSWER_OUTBOX_FLUSHED_EVENT,
  answerOutboxFailedKey,
  answerOutboxItemKey,
  clearLegacyOutbox,
  flushOutbox,
  formatOutboxErrorReason,
  nextOutboxInFlightExpiry,
  readFailedOutbox,
  readMarkOutbox,
  readOutbox,
  readOutboxBackoff,
  removeFailedOutboxEntries,
  retryFailedOutboxEntries,
  type FailedOutboxEntry,
} from "@/lib/answer-outbox";
import { markAnswersDirty } from "@/lib/answer-refresh";

/** 切回前景自動重試的最短間隔，避免使用者頻繁切換分頁造成多餘請求 */
const VISIBILITY_RETRY_COOLDOWN_MS = 15_000;
/** 新加入佇列後排程補送的緩衝時間（ms） */
const ENQUEUED_FLUSH_DELAY_MS = 1_500;

function formatFailedTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString("zh-TW", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return "";
  }
}

/**
 * 掛在主站外框的待送出作答補送元件（S-2、16a、16c、18a）：
 * - 確認已登入後清除舊版未分帳號的 answers:outbox:v1 key
 * - 已登入且自己帳號的 outbox 非空時才呼叫 submitAnswers，正常路徑 0 額外請求
 * - 暫時性錯誤不消耗 tries，改採指數退避（上限 10 分鐘）；開頁、online、回到前景與新進佇列時皆會排程補送
 * - 永久拒絕超過上限移入同帳號失敗清單（answers-outbox-failed:<uid>），顯示「有 N 題無法儲存」，點開可再試一次或刪除
 * - 未登入時不送出、也不清空任何帳號的 outbox
 */
export function AnswerOutboxSync() {
  const viewer = useViewer();
  const toast = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  // 刪除確認：關閉動畫期間文字不能消失，所以內容與開關分開存
  const [deleteIds, setDeleteIds] = useState<string[]>([]);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const activeUserId = !viewer.loading && viewer.loggedIn && viewer.userId ? viewer.userId : null;

  const subscribeFailed = useCallback(
    (onStoreChange: () => void) => {
      if (!activeUserId) return () => {};
      const failedKey = answerOutboxFailedKey(activeUserId);
      const onStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === failedKey) onStoreChange();
      };
      window.addEventListener(ANSWER_OUTBOX_CHANGED_EVENT, onStoreChange);
      window.addEventListener(ANSWER_OUTBOX_ENQUEUED_EVENT, onStoreChange);
      window.addEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, onStoreChange);
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener(ANSWER_OUTBOX_CHANGED_EVENT, onStoreChange);
        window.removeEventListener(ANSWER_OUTBOX_ENQUEUED_EVENT, onStoreChange);
        window.removeEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, onStoreChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    [activeUserId],
  );

  const failedSnapshotRaw = useSyncExternalStore(
    subscribeFailed,
    () => {
      if (!activeUserId) return "";
      try {
        return window.localStorage.getItem(answerOutboxFailedKey(activeUserId)) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );

  const failedEntries: FailedOutboxEntry[] = useMemo(() => {
    if (!activeUserId || !failedSnapshotRaw) return [];
    return readFailedOutbox(activeUserId);
  }, [activeUserId, failedSnapshotRaw]);

  useEffect(() => {
    if (activeUserId) clearLegacyOutbox();
  }, [activeUserId]);

  useEffect(() => {
    if (!activeUserId) return;
    const userId = activeUserId;
    let active = true;
    let stoppedForAccountChange = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let lastAttemptAt = 0;

    const clearTimer = () => {
      if (retryTimer !== null) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
    };

    const scheduleNextFlush = (explicitNextAt?: number) => {
      if (!active || stoppedForAccountChange) return;
      clearTimer();
      const now = Date.now();
      const current = readOutbox(userId, undefined, now);
      const currentMarks = readMarkOutbox(userId, undefined, now);
      if (current.length === 0 && currentMarks.length === 0) return;

      const candidates: number[] = [];
      if (typeof explicitNextAt === "number" && Number.isFinite(explicitNextAt)) {
        candidates.push(explicitNextAt);
      }
      const nextInFlight = nextOutboxInFlightExpiry(current, now);
      if (nextInFlight !== null) {
        candidates.push(nextInFlight + 50);
      }
      const backoff = readOutboxBackoff(userId, undefined, now);
      if (backoff && backoff.nextRetryAt > now) {
        candidates.push(backoff.nextRetryAt);
      }
      if (candidates.length === 0) return;

      const targetAt = Math.min(...candidates);
      retryTimer = setTimeout(() => {
        retryTimer = null;
        tryFlush({ respectBackoff: true });
      }, Math.max(100, targetAt - now));
    };

    const tryFlush = (opts?: { respectBackoff?: boolean }) => {
      if (!active || stoppedForAccountChange) return;
      const now = Date.now();
      const current = readOutbox(userId, undefined, now);
      const currentMarks = readMarkOutbox(userId, undefined, now);
      if (current.length === 0 && currentMarks.length === 0) {
        return;
      }
      const inFlightIds = new Set(
        current
          .filter((e) => e.inFlightUntil !== undefined && e.inFlightUntil > now)
          .map((e) => e.questionId),
      );
      const hasReady =
        current.some((e) => e.inFlightUntil === undefined || e.inFlightUntil <= now) ||
        currentMarks.some((m) => !inFlightIds.has(m.questionId));
      if (!hasReady) {
        scheduleNextFlush();
        return;
      }
      if (opts?.respectBackoff) {
        const backoff = readOutboxBackoff(userId, undefined, now);
        if (backoff && backoff.nextRetryAt > now) {
          scheduleNextFlush(backoff.nextRetryAt);
          return;
        }
      }

      lastAttemptAt = now;
      void flushOutbox(userId, submitAnswers, {
        onBatchSuccess: () => markAnswersDirty(),
        respectBackoff: opts?.respectBackoff,
        setMarksFn: setAnswerMarks,
      }).then((res) => {
        if (!active) return;
        if (!res.ok && res.reason === ACCOUNT_CHANGED_REASON) {
          stoppedForAccountChange = true;
          clearTimer();
          toast(ACCOUNT_CHANGED_ANSWER_COPY, { tone: "error" });
          return;
        }
        if (!res.ok && res.nextRetryAt) {
          scheduleNextFlush(res.nextRetryAt);
          return;
        }
        scheduleNextFlush();
      });
    };

    const onOnline = () => {
      clearTimer();
      tryFlush({ respectBackoff: false });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastAttemptAt < VISIBILITY_RETRY_COOLDOWN_MS) return;
      tryFlush({ respectBackoff: false });
    };

    const onEnqueued = () => {
      const now = Date.now();
      const backoff = readOutboxBackoff(userId, undefined, now);
      if (backoff && backoff.nextRetryAt > now) {
        scheduleNextFlush(backoff.nextRetryAt);
      } else {
        scheduleNextFlush(now + ENQUEUED_FLUSH_DELAY_MS);
      }
    };

    // 開頁時立刻嘗試一次（不受前一次退避阻擋，讓重新開頁立刻能恢復）
    tryFlush({ respectBackoff: false });
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener(ANSWER_OUTBOX_ENQUEUED_EVENT, onEnqueued);
    return () => {
      active = false;
      clearTimer();
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener(ANSWER_OUTBOX_ENQUEUED_EVENT, onEnqueued);
    };
  }, [activeUserId, toast]);

  const handleRetry = async (questionIds?: string[]) => {
    if (!activeUserId || retrying) return;
    setRetrying(true);
    try {
      const { retried, remainingFailed } = retryFailedOutboxEntries(activeUserId, questionIds);
      if (remainingFailed.length === 0) setDialogOpen(false);
      if (retried === 0) return;
      const res = await flushOutbox(activeUserId, submitAnswers, {
        onBatchSuccess: () => markAnswersDirty(),
        setMarksFn: setAnswerMarks,
      });
      if (res.ok && res.flushed > 0) {
        toast(`已重新儲存 ${res.flushed} 題作答`);
      } else if (!res.ok) {
        toast(
          res.retryable
            ? "目前無法連線或伺服器忙碌，已放回待送出佇列稍後重試"
            : formatOutboxErrorReason(res.reason),
          { tone: "error" },
        );
      }
    } finally {
      setRetrying(false);
    }
  };

  const requestDelete = (questionIds: string[]) => {
    setDeleteIds(questionIds);
    setDeleteConfirmOpen(true);
  };

  const handleDelete = (questionIds: string[]) => {
    if (!activeUserId) return;
    const remaining = removeFailedOutboxEntries(activeUserId, questionIds);
    if (remaining.length === 0) setDialogOpen(false);
  };

  if (!activeUserId || failedEntries.length === 0) return null;

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        className="fixed right-4 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 rounded-card border border-line bg-card px-3.5 py-2 shadow-pop md:bottom-4"
      >
        <span className="flex items-center gap-1.5 text-meta font-medium text-incorrect-ink">
          <AlertCircle size={16} aria-hidden className="shrink-0" />
          有 {failedEntries.length} 題無法儲存
        </span>
        <Button variant="gray" size="md" onClick={() => setDialogOpen(true)}>
          查看
        </Button>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="無法儲存的作答"
        actions={
          <>
            <Button variant="plain" onClick={() => setDialogOpen(false)} disabled={retrying}>
              關閉
            </Button>
            <Button
              variant="danger"
              onClick={() => requestDelete(failedEntries.map((e) => answerOutboxItemKey(activeUserId, e.questionId, e.at)))}
              disabled={retrying}
            >
              全部刪除
            </Button>
            <Button
              variant="primary"
              onClick={() => void handleRetry()}
              loading={retrying}
              disabled={retrying}
            >
              全部再試一次
            </Button>
          </>
        }
      >
        <p className="mb-3 text-meta text-ink-muted">
          以下作答多次傳送仍遭伺服器拒絕，已保留在這台裝置（最多保留 30 天）。你可以重新送出或刪除。
        </p>
        <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-btn border border-line bg-inset">
          {failedEntries.map((entry) => (
            <li
              key={answerOutboxItemKey(activeUserId, entry.questionId, entry.at)}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-ui font-medium text-ink-strong">
                  {entry.questionId}（{entry.selectedOption ? `選 ${entry.selectedOption}` : "不會，看答案"}）
                </p>
                <p className="text-meta text-incorrect-ink">
                  {formatOutboxErrorReason(entry.reason)}
                  {entry.failedAt ? `・${formatFailedTime(entry.failedAt)}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  variant="danger"
                  size="md"
                  disabled={retrying}
                  onClick={() => requestDelete([answerOutboxItemKey(activeUserId, entry.questionId, entry.at)])}
                >
                  刪除
                </Button>
                <Button
                  variant="gray"
                  size="md"
                  disabled={retrying}
                  onClick={() => void handleRetry([answerOutboxItemKey(activeUserId, entry.questionId, entry.at)])}
                >
                  再試一次
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Dialog>

      {/* 刪除前確認：取消在左（預設焦點）、刪除（紅）在右 */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title={deleteIds.length > 1 ? `刪除這 ${deleteIds.length} 題作答？` : "刪除這題作答？"}
        actions={
          <>
            <Button variant="plain" onClick={() => setDeleteConfirmOpen(false)}>
              取消
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDeleteConfirmOpen(false);
                handleDelete(deleteIds);
              }}
            >
              刪除
            </Button>
          </>
        }
      >
        這些作答只存在這台裝置，刪除後不會記進你的作答紀錄和統計，也無法復原。
      </Dialog>
    </>
  );
}
