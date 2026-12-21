"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { FloatingItem } from "./FloatingItem";
import { List } from "lucide-react";
import { Sheet } from "@/components/ui/overlays";
import { useRecentScroll } from "@/lib/use-hide-on-scroll";
import { SCROLL_TOP_LINGER_MS } from "@/components/shell/ScrollTopButton";

// 常駐欄直接定位。抽屜內的動作延後到原生 dialog 關閉、解除捲動鎖之後。
const TocNavigation = createContext((action: () => void) => action());
export const useTocNavigation = () => useContext(TocNavigation);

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
  reader = false,
}: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: React.ReactNode;
  hideAt?: keyof typeof HIDE;
  title?: string;
  reader?: boolean;
  /** 固定在抽屜標題下方、不跟目錄捲動的一列（章節頁放放大鏡＋章名選單） */
  header?: React.ReactNode;
}) {
  const pending = useRef<(() => void) | null>(null);
  const afterUnlock = useCallback(() => {
    const action = pending.current;
    pending.current = null;
    if (!action) return false;
    action();
    return true;
  }, []);
  const select = (action: () => void) => {
    pending.current = action;
    onClose();
  };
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
      {reader && (
        <FloatingItem hide="lg:hidden" hostId="reader-toc-slot">
          <button type="button" className="flex h-12 items-center gap-1 rounded-btn px-2 text-ui font-medium text-blue-deep hover:bg-hover"
            aria-haspopup="dialog" aria-expanded={open} onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); onOpen(); }}>
            <List size={18} aria-hidden /> 目錄
          </button>
        </FloatingItem>
      )}
      {(!reader || hideAt === "container") && (
        <FloatingItem hide={reader ? "hidden lg:block lg:@3xl:hidden" : HIDE[hideAt]}>
          <button
            type="button"
            onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); onOpen(); }}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={`order-2 flex min-h-(--tap) items-center gap-1.5 rounded-full bg-deep px-3.5 py-2 text-ui font-medium text-on-accent shadow-pop transition-[opacity,translate] duration-200 ease-out hover:opacity-90 focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100 ${
              hidden && !reader ? "absolute pointer-events-none opacity-0 focus-visible:static" : ""
            }`}
          >
            <List size={16} aria-hidden /> 目錄
          </button>
        </FloatingItem>
      )}

      <TocNavigation.Provider value={select}>
        <Sheet onUnlocked={reader ? afterUnlock : undefined} open={open} onClose={onClose} title={title} subheader={header}>
          <div className="p-4 pb-8">{children}</div>
        </Sheet>
      </TocNavigation.Provider>
    </>
  );
}
