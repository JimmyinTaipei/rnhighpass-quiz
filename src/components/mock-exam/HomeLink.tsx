"use client";

import { useState } from "react";
import { House } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";
import { getLeaveGuard } from "@/lib/mock-exam/leave-guard";

/**
 * 模擬考外框的「回首頁」連結。成績頁上這次作答還沒存進帳號時，先用 Dialog 問「要保留這次的作答嗎？」
 * （保留＝留在這台裝置，之後可再存；不保留＝清掉這台裝置上的這次作答）；其他時候就是一般連結。
 */
export function HomeLink({ href, label, className }: { href: string; label: string; className?: string }) {
  const [open, setOpen] = useState(false);

  const go = () => window.location.assign(href);

  return (
    <>
      <a
        href={href}
        className={className}
        onClick={(e) => {
          if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          if (getLeaveGuard()?.shouldAsk()) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <House size={16} />
        {label}
      </a>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="要保留這次的作答嗎？"
        actions={
          <>
            <Button
              variant="danger"
              onClick={() => {
                getLeaveGuard()?.discard();
                setOpen(false);
                go();
              }}
            >
              不保留
            </Button>
            <Button
              variant="primary"
              autoFocus
              onClick={() => {
                setOpen(false);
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
