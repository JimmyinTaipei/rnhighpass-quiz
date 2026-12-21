"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { useRecentScroll } from "@/lib/use-hide-on-scroll";

/** 停止捲動後多久淡出；目錄鈕（TocDrawer）多留 2 秒 */
export const SCROLL_TOP_LINGER_MS = 1000;

/** 電腦版對齊白色主內容區右緣的幾何常數 */
const DESKTOP_MIN_WIDTH = 1024;
const EDGE_GAP = 16; // 與白色主內容區右緣的間距
const VIEWPORT_MARGIN = 16; // 距視窗最右緣的最小保留
const DEFAULT_RIGHT_PX = 24; // md:right-6

/**
 * 右下角「回到頂端」。捲過約一個畫面高度、而且正在捲動（上滑下滑都算）時出現，
 * 停止捲動約 1 秒後淡出（批次 B 35-1：和目錄鈕一起出現，目錄鈕多留 2 秒）；
 * 鍵盤聚焦時一定看得到；手機放在底部頁籤上方。
 * 電腦版（≥ 1024px）自動偵測主內容區右緣並設定 `--desktop-float-right`，
 * 讓「回到頂端」與同欄浮動鈕貼齊白色主內容區外側 16px，不孤立在超寬螢幕角落；
 * 留白不足或手機／iPad 時維持原本順手的右下角位置。
 * 偏好減少動態效果時直接跳到頂端，不用平滑捲動。
 */
export function ScrollTopButton() {
  const pathname = usePathname();
  const [pastFirstScreen, setPastFirstScreen] = useState(false);
  const scrolling = useRecentScroll(SCROLL_TOP_LINGER_MS);
  const button = useRef<HTMLButtonElement>(null);
  const show = pastFirstScreen && scrolling;

  // 捲動時若右下角恰好有題卡操作，暫時讓出位置。保留排版以免反覆觸發量測。
  useEffect(() => {
    const el = button.current;
    if (!el || !show || !/^\/(learn|chapters)\//.test(pathname)) return;
    const check = () => {
      const r = el.getBoundingClientRect();
      const card = document.elementsFromPoint(r.left, r.top + r.height / 2)
        .find(n => n.matches("[data-chain-id]"));
      const overlaps = card && Array.from(card.querySelectorAll("button,a,[role=radio],summary")).some(n => {
        const b = n.getBoundingClientRect();
        return b.right > r.left && b.left < r.right && b.bottom > r.top && b.top < r.bottom;
      });
      el.style.visibility = overlaps && document.activeElement !== el ? "hidden" : "";
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      window.removeEventListener("scroll", check);
      el.style.visibility = "";
    };
  }, [show, pathname]);

  useEffect(() => {
    const onScroll = () => setPastFirstScreen(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let ro: ResizeObserver | null = null;
    let raf = 0;

    const measure = () => {
      const root = document.documentElement;
      const vw = root.clientWidth;
      if (window.innerWidth < DESKTOP_MIN_WIDTH) {
        root.style.removeProperty("--desktop-float-right");
        return;
      }
      const target =
        document.querySelector<HTMLElement>("[data-content-frame]") ??
        document.querySelector<HTMLElement>("main");
      if (!target) {
        root.style.removeProperty("--desktop-float-right");
        return;
      }
      const rect = target.getBoundingClientRect();
      if (rect.width === 0) {
        root.style.removeProperty("--desktop-float-right");
        return;
      }
      const style = getComputedStyle(target);
      const hasOwnBg =
        style.backgroundColor !== "rgba(0, 0, 0, 0)" && style.backgroundColor !== "transparent";
      const pr = hasOwnBg ? 0 : parseFloat(style.paddingRight || "0");
      const contentRight = rect.right - pr;
      const width = document.getElementById("site-floats")?.offsetWidth ?? 0;
      const rightGutter = vw - contentRight;
      const nextRight =
        rightGutter >= EDGE_GAP + width + VIEWPORT_MARGIN
          ? Math.max(VIEWPORT_MARGIN, Math.round(rightGutter - EDGE_GAP - width))
          : DEFAULT_RIGHT_PX;
      root.style.setProperty("--desktop-float-right", `${nextRight}px`);
    };

    const bind = () => {
      ro?.disconnect();
      measure();
      const target =
        document.querySelector<HTMLElement>("[data-content-frame]") ??
        document.querySelector<HTMLElement>("main");
      if (typeof ResizeObserver !== "undefined" && target) {
        ro = new ResizeObserver(measure);
        ro.observe(target);
        const floats = document.getElementById("site-floats");
        if (floats) ro.observe(floats);
        if (target.parentElement) ro.observe(target.parentElement);
      }
    };

    bind();
    raf = requestAnimationFrame(bind);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [pathname, pastFirstScreen]);

  const toTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      ref={button}
      onClick={toTop}
      aria-label="回到頂端"
      title="回到頂端"
      tabIndex={pastFirstScreen ? 0 : -1}
      aria-hidden={!pastFirstScreen}
      className={`order-1 md:order-last flex size-11 items-center justify-center rounded-full border border-line bg-card/90 text-blue-accent shadow-pop backdrop-blur-xl transition-[opacity,translate] duration-(--dur) ease-out hover:bg-hover focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100 motion-reduce:transition-none ${
        show ? "opacity-100" : "absolute pointer-events-none opacity-0 focus-visible:static"
      }`}
    >
      <ArrowUp size={20} strokeWidth={2.2} />
    </button>
  );
}
