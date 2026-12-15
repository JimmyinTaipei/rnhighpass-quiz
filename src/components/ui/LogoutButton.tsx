"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { ACCOUNT_CHANGED_REASON } from "@/lib/account-guard";
import { setAnswerMarks, submitAnswers } from "@/lib/actions";
import { flushOutbox, readMarkOutbox, readOutbox } from "@/lib/answer-outbox";
import { AI_CLEANUP_WARNING } from "@/lib/ai/key-store";
import { markAnswersDirty } from "@/lib/answer-refresh";
import { broadcastAuthUidChanged } from "@/lib/auth-sync";
import {
  clearLocalActivityOnLogout,
  clearUserDeviceAnswersOnLogout,
} from "@/lib/logout-cleanup";
import { Dialog } from "./overlays";
import { Button, Checkbox, Notice } from "./primitives";

export function LogoutButton({ userId }: { userId?: string | null }) {
  const router = useRouter();
  const viewer = useViewer();
  const [open, setOpen] = useState(false);
  const [clearDeviceAnswers, setClearDeviceAnswers] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [status, setStatus] = useState<"idle" | "syncing" | "logging_out">("idle");
  const [syncError, setSyncError] = useState<string | null>(null);

  const effectiveUid = viewer.userId ?? userId ?? null;
  const busy = status !== "idle";

  const handleOpen = () => {
    setClearDeviceAnswers(false);
    setSyncError(null);
    setStatus("idle");
    setPendingCount(readOutbox(effectiveUid).length + readMarkOutbox(effectiveUid).length);
    setOpen(true);
  };

  const handleClose = () => {
    if (busy) return;
    setOpen(false);
  };

  const performLogout = async (shouldClearDeviceAnswers: boolean) => {
    setStatus("logging_out");
    setSyncError(null);
    const uid = effectiveUid;
    // 先登出，成功了才清本機與廣播；登出失敗（沒網路等）時什麼都不動，維持對話框讓使用者再試
    let signOutFailed = false;
    try {
      const { createClient } = await import("@/lib/supabase");
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      signOutFailed = Boolean(error);
    } catch {
      signOutFailed = true;
    }
    if (signOutFailed) {
      setSyncError("登出失敗，請檢查網路後再試");
      setStatus("idle");
      return;
    }
    const cleanup = clearLocalActivityOnLogout();
    if (shouldClearDeviceAnswers && uid) {
      clearUserDeviceAnswersOnLogout(uid);
    }
    if (uid) {
      broadcastAuthUidChanged(uid, null);
    }
    // 私人頁更新身分時會直接重載，先讓使用者確認警告。
    if (!cleanup.keyCleared || !cleanup.cachesCleared) {
      window.alert("已登出。" + AI_CLEANUP_WARNING);
    }
    setOpen(false);
    setStatus("idle");
    await viewer.refresh({ broadcast: false });
    router.refresh();
  };

  const handleSyncAndLogout = async () => {
    const uid = effectiveUid;
    if (!uid) {
      await performLogout(clearDeviceAnswers);
      return;
    }
    setStatus("syncing");
    setSyncError(null);
    try {
      const res = await flushOutbox(uid, submitAnswers, {
        onBatchSuccess: () => markAnswersDirty(),
        setMarksFn: setAnswerMarks,
      });
      const remaining = readOutbox(uid).length + readMarkOutbox(uid).length;
      setPendingCount(remaining);
      if (res.ok && remaining === 0) {
        await performLogout(clearDeviceAnswers);
        return;
      }
      if (res.reason === ACCOUNT_CHANGED_REASON) {
        setSyncError("登入帳號已變更，這批作答會保留在原帳號，重新登入原帳號後再補送");
      } else {
        setSyncError("同步失敗，請確認網路連線後再試，或改用一般登出保留作答");
      }
    } catch {
      setPendingCount(readOutbox(uid).length + readMarkOutbox(uid).length);
      setSyncError("同步失敗，請確認網路連線後再試，或改用一般登出保留作答");
    } finally {
      setStatus("idle");
    }
  };

  return (
    <>
      <button
        onClick={handleOpen}
        type="button"
        className="relative text-meta text-blue-deep underline after:absolute after:-inset-x-2 after:-inset-y-3 after:content-['']"
      >
        登出
      </button>

      <Dialog
        open={open}
        onClose={handleClose}
        title="登出帳號"
        actions={
          <>
            <Button variant="plain" onClick={handleClose} disabled={busy}>
              取消
            </Button>
            {pendingCount > 0 ? (
              <>
                <Button
                  variant={clearDeviceAnswers ? "danger" : "gray"}
                  onClick={() => void performLogout(clearDeviceAnswers)}
                  loading={status === "logging_out"}
                  disabled={busy}
                >
                  {clearDeviceAnswers ? "清除並登出" : "直接登出"}
                </Button>
                <Button
                  variant="primary"
                  onClick={() => void handleSyncAndLogout()}
                  loading={status === "syncing"}
                  disabled={busy}
                >
                  {status === "syncing" ? "同步中…" : "先同步再登出"}
                </Button>
              </>
            ) : (
              <Button
                variant={clearDeviceAnswers ? "danger" : "primary"}
                onClick={() => void performLogout(clearDeviceAnswers)}
                loading={status === "logging_out"}
                disabled={busy}
              >
                {clearDeviceAnswers ? "清除並登出" : "登出"}
              </Button>
            )}
          </>
        }
      >
        <p className="text-ui text-ink">
          登出後會清除閱讀位置、最近測驗與搜尋紀錄，預設保留待補送的作答以便下次登入同步
        </p>

        <div className="mt-3">
          <Checkbox
            label="這是共用電腦，一併清除這台裝置上的作答紀錄"
            checked={clearDeviceAnswers}
            disabled={busy}
            onChange={(e) => setClearDeviceAnswers(e.target.checked)}
          />
          <p className="mt-1 pl-7 text-meta text-ink-muted">
            會清除此帳號在這台裝置上的待補送作答、模擬考進度與入帳旗標
          </p>
        </div>

        {pendingCount > 0 && (
          <Notice tone="warning" className="mt-3">
            還有 {pendingCount} 題尚未同步，清除後會遺失
          </Notice>
        )}

        {syncError && (
          <Notice tone="incorrect" className="mt-3">
            {syncError}
          </Notice>
        )}
      </Dialog>
    </>
  );
}
