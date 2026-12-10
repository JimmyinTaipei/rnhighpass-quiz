"use client";

import { useEffect } from "react";
import { List } from "lucide-react";
import { Sheet } from "@/components/ui/overlays";
import { useHideOnScrollDown } from "@/lib/use-hide-on-scroll";

/**
 * 窄螢幕的目錄：右下角「目錄」鈕＋Sheet 抽屜。知識頁與章節頁共用(2026-12-04 統一，H-13 改用 Sheet)。
 * 按鈕疊在「回到頂端」(ScrollTopButton，size-11)上方，兩顆不重疊；手機還要讓開底部頁籤。
 * 往下捲(在讀內文)時收起不擋字，往上捲才出現；鍵盤聚焦時一定看得到。
 */
/** 目錄欄出現時就不需要這顆鈕。知識頁看視窗寬度(lg)；章節頁看內容區寬度(容器查詢，右側知識面板打開時會變窄) */
const HIDE = { lg: "lg:hidden", container: "@3xl:hidden" } as const;

let mountedTocDrawers = 0;

export function TocDrawer({
  open,
  onOpen,
  onClose,
  children,
  hideAt = "lg",
  title = "目錄",
  header,
}: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: React.ReactNode;
  hideAt?: keyof typeof HIDE;
  title?: string;
  /** 固定在抽屜標題下方、不跟目錄捲動的一列（章節頁放放大鏡＋章名選單） */
  header?: React.ReactNode;
}) {
  const hidden = useHideOnScrollDown();

  useEffect(() => {
    mountedTocDrawers += 1;
    document.documentElement.dataset.hasTocDrawer = "true";
    return () => {
      mountedTocDrawers -= 1;
      if (mountedTocDrawers <= 0) {
        mountedTocDrawers = 0;
        delete document.documentElement.dataset.hasTocDrawer;
      }
    };
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`fixed right-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] z-30 flex items-center gap-1.5 rounded-full bg-deep px-3.5 py-2 text-ui font-medium text-on-accent shadow-pop transition-[opacity,translate] duration-200 ease-out hover:opacity-90 focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100 md:right-6 md:bottom-[calc(1.5rem+2.75rem+0.75rem)] ${HIDE[hideAt]} ${
          hidden ? "pointer-events-none translate-y-3 opacity-0" : ""
        }`}
      >
        <List size={16} aria-hidden /> 目錄
      </button>

      <Sheet open={open} onClose={onClose} title={title} subheader={header}>
        <div className="p-4 pb-8">{children}</div>
      </Sheet>
    </>
  );
}
