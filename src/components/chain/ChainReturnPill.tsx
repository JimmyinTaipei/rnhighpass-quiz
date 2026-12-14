"use client";

// 承上題跳過去之後的「↩ 回到第 N 題」浮動膠囊（批次 25）。掛在 (site) 與 (exam) 兩個外框各一個。
// 另外負責三件事：瀏覽器返回鍵（popstate）退回上一步並捲回原題；跨頁跳走後返回、捲回原題；膠囊的消失時機。
//   · 消失：點了、捲回原題附近、或 30 秒沒動作

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Undo2 } from "lucide-react";
import {
  chainReturn,
  dismissChainPill,
  getChainPill,
  handleChainPop,
  scrollToCard,
  subscribeChain,
  takeCrossReturn,
} from "@/lib/chain-store";
import { cn } from "@/lib/utils";

const IDLE_MS = 30_000;

let lastPopAt = 0;

function inBand(el: Element | null) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return false;
  return r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.25;
}

export function ChainReturnPill({ placement = "site" }: { placement?: "site" | "exam" }) {
  const pill = useSyncExternalStore(subscribeChain, getChainPill, () => null);
  const pathname = usePathname();

  // 返回鍵／前進鍵
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      lastPopAt = Date.now();
      handleChainPop(e);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // 跨頁跳走後按返回：回到原頁就捲回原題（頁面剛掛載，題卡可能還沒出現，等一下）
  useEffect(() => {
    if (Date.now() - lastPopAt > 3000) return;
    const originId = takeCrossReturn(pathname);
    if (!originId) return;
    const t = window.setTimeout(() => scrollToCard(originId, 30), 120);
    return () => window.clearTimeout(t);
  }, [pathname]);

  // 換頁就收掉；30 秒沒動作收掉；捲回原題附近（而且目標已不在視線中央）收掉
  useEffect(() => {
    if (!pill) return;
    let idle = window.setTimeout(dismissChainPill, IDLE_MS);
    const bump = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(dismissChainPill, IDLE_MS);
    };
    const startedAt = Date.now();
    // 捲動（可能是平滑捲動）停下來之後才記「落地位置」，之後再捲開一段才算使用者自己捲
    let landedY: number | null = null;
    const check = window.setInterval(() => {
      if (Date.now() - startedAt < 1200) return;
      if (landedY === null) {
        landedY = window.scrollY;
        return;
      }
      const origin = document.querySelector(`[data-chain-id="${CSS.escape(pill.originId)}"]`);
      const target = document.querySelector(`[data-chain-id="${CSS.escape(pill.targetId)}"]`);
      const moved = Math.abs(window.scrollY - landedY) > 150;
      if (inBand(origin) && (!inBand(target) || moved)) dismissChainPill();
    }, 400);
    window.addEventListener("pointerdown", bump, { passive: true });
    window.addEventListener("keydown", bump);
    return () => {
      window.clearTimeout(idle);
      window.clearInterval(check);
      window.removeEventListener("pointerdown", bump);
      window.removeEventListener("keydown", bump);
    };
  }, [pill]);

  useEffect(() => {
    dismissChainPill();
  }, [pathname]);

  if (!pill) return null;
  return (
    <button
      type="button"
      onClick={chainReturn}
      className={cn(
        "fixed z-40 inline-flex h-11 items-center gap-1.5 rounded-full bg-blue-deep px-4 text-ui font-medium text-on-deep shadow-pop",
        "transition-opacity duration-(--dur-fast) hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-accent",
        placement === "site"
          ? "right-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+var(--scroll-top-mobile-offset,1rem)+3.25rem)] md:right-(--desktop-float-right,1.5rem) md:bottom-20"
          : "right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] md:right-6 md:bottom-6",
      )}
    >
      <Undo2 size={16} aria-hidden />
      回到{pill.label}
    </button>
  );
}
