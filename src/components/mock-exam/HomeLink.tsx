"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, House } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { getLeaveGuard, type LeaveGuard } from "@/lib/mock-exam/leave-guard";

/**
 * 模擬考外框的「返回／回首頁」連結：
 * - 考試進行中（R4 P1-2）：先確認「考試還在計時」，確認後暫時離開並保留進度與倒數
 * - 成績頁且作答尚未存進帳號：詢問「要保留這次的作答嗎？」（保留／不保留）
 * - 其他時候直接返回站內上一頁或目標頁
 */
export function HomeLink({ href, label, className, back = false }: { href: string; label: string; className?: string; back?: boolean }) {
  const pathname = usePathname();
  const [dialogKind, setDialogKind] = useState<LeaveGuard["kind"] | null>(null);
  // 模擬考作答頁固定回模擬考列表（/mock-exam/select），不依瀏覽歷史跳去收藏本等無關頁（Muse #14）；
  // 選單頁（/mock-exam/select）則固定回首頁（href）
  const isSelectPage = pathname === "/mock-exam/select" || pathname === "/mock-exam";
  const targetHref = back && !isSelectPage ? "/mock-exam/select" : href;

  const go = () => {
    getLeaveGuard()?.onConfirmLeave?.();
    window.location.assign(targetHref);
  };

  return (
    <>
      <a
        href={targetHref}
        className={className}
        onClick={(e) => {
          if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          const guard = getLeaveGuard();
          if (guard?.shouldAsk()) {
            e.preventDefault();
            setDialogKind(guard.kind ?? "unsaved_result");
          }
        }}
      >
        {back ? <ArrowLeft size={16} aria-hidden /> : <House size={16} aria-hidden />}
        {back ? "返回" : label}
      </a>

      <Dialog
        open={dialogKind === "in_progress"}
        onClose={() => setDialogKind(null)}
        title="考試還在計時，確定要離開嗎？"
        actions={
          <>
            <Button variant="plain" onClick={() => setDialogKind(null)}>
              繼續作答
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setDialogKind(null);
                go();
              }}
            >
              暫時離開
            </Button>
          </>
        }
      >
        離開後作答進度會保留在這台裝置，但考試倒數不會暫停，隨時可以回來繼續作答
      </Dialog>

      <Dialog
        open={dialogKind === "unsaved_result"}
        onClose={() => setDialogKind(null)}
        title="要保留這次的作答嗎？"
        actions={
          <>
            <Button
              variant="danger"
              onClick={() => {
                getLeaveGuard()?.discard?.();
                setDialogKind(null);
                go();
              }}
            >
              不保留
            </Button>
            <Button
              variant="primary"
              autoFocus
              onClick={() => {
                setDialogKind(null);
                go();
              }}
            >
              保留
            </Button>
          </>
        }
      >
        這次作答還沒存進你的帳號。選「保留」會先留在這台裝置，之後可以再存；選「不保留」會清除這台裝置上的這次作答
      </Dialog>
    </>
  );
}
