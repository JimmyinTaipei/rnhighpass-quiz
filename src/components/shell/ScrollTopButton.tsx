"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

/**
 * 右下角「回到頂端」。捲過約一個畫面高度就出現（批次 21c：以前往下捲時會收起，
 * 使用者回報要捲到最底才看得到，改成一律顯示）；手機放在底部頁籤上方。
 * 偏好減少動態效果時直接跳到頂端，不用平滑捲動。
 */
export function ScrollTopButton() {
  const [pastFirstScreen, setPastFirstScreen] = useState(false);
  const show = pastFirstScreen;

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
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      className={`fixed right-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+var(--scroll-top-mobile-offset,1rem))] z-30 flex size-11 items-center justify-center rounded-full border border-line bg-card/90 text-blue-accent shadow-pop backdrop-blur-xl transition-[opacity,translate] duration-(--dur) ease-out hover:bg-hover motion-reduce:transition-none md:right-6 md:bottom-6 ${
        show ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <ArrowUp size={20} strokeWidth={2.2} />
    </button>
  );
}
