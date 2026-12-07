"use client";

import { useState, useTransition } from "react";
import { deleteMyData } from "@/lib/actions";
import { clearOutbox } from "@/lib/answer-outbox";
import {
  clearEndedPromptHistory,
  clearGuestArchivedNationalPlans,
  clearGuestPlan,
  clearGuestSchoolPlans,
} from "@/lib/guest-plan";
import { clearUserMockExamStorage } from "@/lib/mock-exam/session";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Dialog } from "./overlays";
import { Button, Notice, TextField } from "./primitives";

function formatDeleteError(reason?: string): string {
  if (reason === "not_logged_in") return "登入已過期，請重新登入後再試";
  if (reason && /[\u4e00-\u9fff]/.test(reason)) return reason;
  return "刪除失敗，請確認網路連線後再試一次";
}

/** 刪除自己所有作答紀錄、收藏與考試目標。要手動輸入「刪除」才會送出。 */
export function DeleteMyData({ userId }: { userId?: string | null }) {
  const viewer = useViewer();
  const favorites = useFavorites();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const deleted = msg === "已刪除。";

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        刪除我的所有紀錄
      </Button>

      {deleted && (
        <Notice tone="correct" className="mt-3">
          {msg}
        </Notice>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="刪除我的所有紀錄"
        actions={
          <>
            <Button variant="plain" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button
              variant="danger"
              disabled={text !== "刪除"}
              loading={isPending}
              onClick={() =>
                startTransition(async () => {
                  try {
                    const res = await deleteMyData(text);
                    if (!res.ok) {
                      setMsg(formatDeleteError(res.reason));
                      return;
                    }
                    setMsg("已刪除。");
                    const uid = userId ?? viewer.userId;
                    clearOutbox(uid);
                    clearUserMockExamStorage(uid);
                    clearGuestPlan();
                    clearGuestArchivedNationalPlans();
                    clearGuestSchoolPlans();
                    clearEndedPromptHistory();
                    await Promise.all([viewer.refresh(), favorites?.refresh()]);
                    setText("");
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
            作答紀錄、錯題本、收藏與考試目標
          </strong>
          ，無法復原。確定的話請輸入「刪除」。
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
