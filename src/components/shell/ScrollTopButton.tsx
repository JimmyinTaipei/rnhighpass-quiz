"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { useRecentScroll } from "@/lib/use-hide-on-scroll";

/** 停止捲動後多久淡出；目錄鈕（TocDrawer）多留 2 秒 */
export const SCROLL_TOP_LINGER_MS = 1000;

/**
 * 右下角「回到頂端」。捲過約一個畫面高度、而且正在捲動（上滑下滑都算）時出現，
 * 停止捲動約 1 秒後淡出（批次 B 35-1：和目錄鈕一起出現，目錄鈕多留 2 秒）；
 * 鍵盤聚焦時一定看得到；手機放在底部頁籤上方。
 * 偏好減少動態效果時直接跳到頂端，不用平滑捲動。
 */
export function ScrollTopButton() {
  const [pastFirstScreen, setPastFirstScreen] = useState(false);
  const scrolling = useRecentScroll(SCROLL_TOP_LINGER_MS);
  const show = pastFirstScreen && scrolling;

  useEffect(() => {
    const onScroll = () => setPastFirstScreen(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="回到頂端"
      title="回到頂端"
      tabIndex={pastFirstScreen ? 0 : -1}
      aria-hidden={!pastFirstScreen}
      className={`fixed right-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+var(--scroll-top-mobile-offset,1rem))] z-30 flex size-11 items-center justify-center rounded-full border border-line bg-card/90 text-blue-accent shadow-pop backdrop-blur-xl transition-[opacity,translate] duration-(--dur) ease-out hover:bg-hover focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100 motion-reduce:transition-none md:right-6 md:bottom-6 ${
        show ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <ArrowUp size={20} strokeWidth={2.2} />
    </button>
  );
}
