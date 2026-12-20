"use client";

import { useState, useTransition } from "react";
import {
  ACCOUNT_CHANGED_DELETE_COPY,
  formatDeleteError,
} from "@/lib/account-guard";
import { deleteMyData } from "@/lib/actions";
import { AI_CLEANUP_WARNING, reconcileKey } from "@/lib/ai/key-store";
import { clearUsage } from "@/lib/ai/usage";
import { clearTabActivityOnAccountChange } from "@/lib/logout-cleanup";
import { clearOutbox } from "@/lib/answer-outbox";
import { markAnswersDirty } from "@/lib/answer-refresh";
import { clearEndedPromptHistory } from "@/lib/plan-ended-prompt";
import {
  clearUserMockExamStorage,
  revokeAdoptedGuestSessionsForUser,
} from "@/lib/mock-exam/session";
import { clearAnswerProgressCache } from "@/lib/quiz-index";
import { clearResumableQuiz } from "@/lib/quiz-resume";
import { clearRecentQuizzes } from "@/lib/recent-quiz";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Dialog } from "./overlays";
import { Button, Notice, TextField } from "./primitives";

/** 刪除自己所有作答紀錄、收藏與考試目標。要手動輸入「刪除」才會送出，並核對預期帳號。 */
export function DeleteMyData({ userId }: { userId?: string | null }) {
  const viewer = useViewer();
  const favorites = useFavorites();
  const [open, setOpen] = useState(false);
  const [dialogUserId, setDialogUserId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // 確認框開著時若 viewer 的 UID 變了（另一分頁登出或換帳號），自動關閉確認框並顯示提示
  if (open && !viewer.loading && dialogUserId && viewer.userId !== dialogUserId) {
    setOpen(false);
    setDialogUserId(null);
    setText("");
    setMsg(null);
    setWarning(ACCOUNT_CHANGED_DELETE_COPY);
  }

  const deleted = msg === "已刪除";

  function handleOpen() {
    if (!viewer.loading && userId && viewer.userId !== userId) {
      setWarning(ACCOUNT_CHANGED_DELETE_COPY);
      return;
    }
    const targetUid = (!viewer.loading ? viewer.userId : null) ?? userId ?? null;
    if (!targetUid) {
      setWarning(ACCOUNT_CHANGED_DELETE_COPY);
      return;
    }
    setWarning(null);
    setMsg(null);
    setText("");
    setDialogUserId(targetUid);
    setOpen(true);
  }

  function handleClose() {
    setOpen(false);
    setDialogUserId(null);
  }

  return (
    <>
      <Button variant="danger" onClick={handleOpen}>
        刪除我的所有紀錄
      </Button>

      {warning && (
        <Notice tone="warning" className="mt-3">
          {warning}
        </Notice>
      )}

      {deleted && !warning && (
        <Notice tone="correct" className="mt-3">
          {msg}
        </Notice>
      )}

      <Dialog
        open={open}
        onClose={handleClose}
        title="刪除我的所有紀錄"
        actions={
          <>
            <Button variant="plain" onClick={handleClose}>
              取消
            </Button>
            <Button
              variant="danger"
              disabled={text !== "刪除"}
              loading={isPending}
              onClick={() =>
                startTransition(async () => {
                  try {
                    const res = await deleteMyData(text, dialogUserId);
                    if (!res.ok) {
                      setMsg(formatDeleteError(res.reason));
                      return;
                    }
                    setMsg("已刪除");
                    // 一律使用伺服器回傳的實際刪除 userId 清理本機，避免換帳號清錯人；
                    // 先比對撤銷該帳號已承接的訪客模擬考副本與 adopt intent（16c #8），再清該帳號存檔與進度快取（16c #9）
                    if (res.userId) {
                      revokeAdoptedGuestSessionsForUser(res.userId);
                      const cleanup = reconcileKey(null, res.userId);
                      if (!cleanup?.keyCleared || !cleanup.cachesCleared) {
                        setWarning("雲端紀錄已刪除。" + AI_CLEANUP_WARNING);
                      }
                      clearUsage(res.userId);
                      clearOutbox(res.userId);
                      clearTabActivityOnAccountChange();
                      clearUserMockExamStorage(res.userId);
                      clearAnswerProgressCache(res.userId);
                      clearResumableQuiz(res.userId);
                    } else {
                      clearAnswerProgressCache();
                    }
                    clearRecentQuizzes();
                    markAnswersDirty();
                    clearEndedPromptHistory();
                    await Promise.all([viewer.refresh(), favorites?.refresh()]);
                    setText("");
                    setDialogUserId(null);
                    setOpen(false);
                  } catch {
                    setMsg("連線異常，無法刪除紀錄。請確認網路連線後再試一次");
                  }
                })
              }
            >
              {isPending ? "刪除中…" : "確定刪除"}
            </Button>
          </>
        }
      >
        <p className="text-ui text-ink">
          會永久刪除你的
          <strong className="font-semibold text-ink-strong">
            作答紀錄、錯題本、收藏、考試目標、題目留言（含已公開的留言）、按讚與檢舉、若有儲存的知識頁螢光、個人筆記、AI 筆記、帳號的 AI 設定與用量，以及本機 AI 金鑰
          </strong>
          ，無法復原。確定的話請輸入「刪除」
        </p>
        <TextField
          label="輸入「刪除」確認"
          hideLabel
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="刪除"
          error={msg && !deleted ? msg : undefined}
          className="mt-3"
        />
      </Dialog>
    </>
  );
}
