"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { withdrawReport } from "@/lib/actions";

/**
 * 「我的回報」待處理回報右邊的「撤回」文字鈕（批次 21d）。
 * 按下先跳確認視窗：取消在左（預設焦點）、撤回（紅色）在右。
 * 撤回後列仍保留在資料庫（狀態變「已撤回」），只是管理端不再處理。
 */
export function WithdrawReportButton({ reportId }: { reportId: number }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      const res = await withdrawReport(reportId);
      if (res.ok) {
        setOpen(false);
        return; // withdrawReport 內已 refresh()，清單會重新載入，這一列變成「已撤回」
      }
      setError(res.reason ?? "撤回失敗，請稍後再試");
    });

  return (
    <>
      <Button
        variant="plain"
        className="text-incorrect-ink hover:bg-incorrect-bg"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        撤回
      </Button>
      <Dialog
        open={open}
        title="撤回這則回報？"
        onClose={() => !isPending && setOpen(false)}
        actions={
          <>
            <Button size="lg" onClick={() => setOpen(false)} disabled={isPending}>
              取消
            </Button>
            <Button variant="danger" size="lg" onClick={confirm} loading={isPending}>
              撤回
            </Button>
          </>
        }
      >
        <p>撤回後管理端不會再處理</p>
        {error && (
          <p role="alert" className="mt-2 text-meta text-incorrect-ink">
            {error}
          </p>
        )}
      </Dialog>
    </>
  );
}
