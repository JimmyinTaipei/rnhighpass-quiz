"use client";

import { List, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { overlayMotion } from "@/lib/motion";
import { useHideOnScrollDown } from "@/lib/use-hide-on-scroll";

/**
 * 窄螢幕的目錄：右下角「目錄」鈕＋從底部滑上來的抽屜。知識頁與章節頁共用(2026-12-04 統一)。
 * 按鈕疊在「回到頂端」(ScrollTopButton，size-11)上方，兩顆不重疊；手機還要讓開底部頁籤。
 * 往下捲(在讀內文)時收起不擋字，往上捲才出現；鍵盤聚焦時一定看得到。
 */
/** 目錄欄出現時就不需要這顆鈕。知識頁看視窗寬度(lg)；章節頁看內容區寬度(容器查詢，右側知識面板打開時會變窄) */
const HIDE = { lg: "lg:hidden", container: "@3xl:hidden" } as const;

export function TocDrawer({ open, onOpen, onClose, children, hideAt = "lg" }: { open: boolean; onOpen: () => void; onClose: () => void; children: React.ReactNode; hideAt?: keyof typeof HIDE }) {
  const hidden = useHideOnScrollDown();
  const reduce = useReducedMotion();
  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className={`fixed right-4 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem+2.75rem+0.75rem)] z-30 flex items-center gap-1.5 rounded-full bg-deep px-3.5 py-2 text-ui font-medium text-on-accent shadow-pop transition-[opacity,translate] duration-200 ease-out hover:opacity-90 focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100 md:right-6 md:bottom-[calc(1.5rem+2.75rem+0.75rem)] ${HIDE[hideAt]} ${
          hidden ? "pointer-events-none translate-y-3 opacity-0" : ""
        }`}
      >
        <List size={16} /> 目錄
      </button>

      <AnimatePresence>
        {open && (
          <div key="toc" className={`fixed inset-0 z-40 ${HIDE[hideAt]}`} role="dialog" aria-modal="true">
            <motion.button
              {...overlayMotion("scrim", reduce)}
              type="button"
              aria-label="關閉"
              className="absolute inset-0 bg-(--scrim)"
              onClick={onClose}
            />
            <motion.div
              {...overlayMotion("sheet", reduce)}
              className="absolute inset-x-0 bottom-0 max-h-[75vh] overflow-y-auto rounded-t-card bg-card p-4 pb-8 shadow-pop"
            >
              <div className="mb-2 flex justify-end">
                <button type="button" onClick={onClose} className="rounded-chip p-1 text-muted hover:bg-surface-hover" aria-label="關閉">
                  <X size={18} />
                </button>
              </div>
              {children}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
