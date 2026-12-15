"use client";

import { useEffect, useState } from "react";
import { FloatingItem } from "./FloatingItem";
import { List } from "lucide-react";
import { Sheet } from "@/components/ui/overlays";
import { useRecentScroll } from "@/lib/use-hide-on-scroll";
import { SCROLL_TOP_LINGER_MS } from "@/components/shell/ScrollTopButton";

/**
 * 窄螢幕的目錄：右下角「目錄」鈕＋Sheet 抽屜。知識頁與章節頁共用(2026-12-04 統一，H-13 改用 Sheet)。
 * 按鈕疊在「回到頂端」(ScrollTopButton，size-11)上方，兩顆不重疊；手機還要讓開底部頁籤。
 * 捲動時（上滑下滑都算）和「回到頂端」一起出現，停止捲動後比回到頂端多留 2 秒才淡出；頁面頂端附近與鍵盤聚焦時一定看得到。
 */
/** 目錄欄出現時就不需要這顆鈕。知識頁看視窗寬度(lg)；章節頁與統計頁須同時滿足視窗 ≥lg 且內容區 ≥@3xl（右側面板打開變窄時仍顯示） */
const HIDE = { lg: "lg:hidden", container: "lg:@3xl:hidden" } as const;

/** 停止捲動後，目錄鈕比回到頂端多留的時間 */
const TOC_EXTRA_LINGER_MS = 2000;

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
  const scrolling = useRecentScroll(SCROLL_TOP_LINGER_MS + TOC_EXTRA_LINGER_MS);
  const [nearTop, setNearTop] = useState(true);
  const hidden = !scrolling && !nearTop;

  useEffect(() => {
    const onScroll = () => setNearTop(window.scrollY < 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <FloatingItem hide={HIDE[hideAt]}>
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`order-2 flex min-h-(--tap) items-center gap-1.5 rounded-full bg-deep px-3.5 py-2 text-ui font-medium text-on-accent shadow-pop transition-[opacity,translate] duration-200 ease-out hover:opacity-90 focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100 ${
          hidden ? "absolute pointer-events-none opacity-0 focus-visible:static" : ""
        }`}
      >
        <List size={16} aria-hidden /> 目錄
      </button>
      </FloatingItem>

      <Sheet open={open} onClose={onClose} title={title} subheader={header}>
        <div className="p-4 pb-8">{children}</div>
      </Sheet>
    </>
  );
}
