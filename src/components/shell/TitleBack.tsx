"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { FOCUS } from "@/components/ui/primitives";
import { useBackLink } from "@/lib/use-back-link";
import { cn } from "@/lib/utils";

const BTN =
  "relative inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink transition-colors duration-(--dur-fast) after:absolute after:-inset-1 after:content-[''] hover:bg-hover";

/**
 * 標題左邊的「←」（2026-12-05 使用者：改成後醫的樣子，取代頂端白色返回列）。
 * - 只在電腦與平板（md 以上）出現；手機用 MobileTopBar 的返回鍵
 * - 分區首頁（parentOf 是 null）不出現
 * - 標題捲出畫面後，左上角浮出一顆圓形的 ←（對齊原本的位置），不用捲回頂端
 * - 行為同 useBackLink：站內有上一頁就回上一頁（保留捲動位置），否則到上一層
 */
export function TitleBack({ className }: { className?: string }) {
  const { parent, onClick } = useBackLink();
  const slot = useRef<HTMLDivElement>(null);
  const [out, setOut] = useState(false);
  const [left, setLeft] = useState(12);

  useEffect(() => {
    const el = slot.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => setOut(!e.isIntersecting && e.boundingClientRect.top < 0),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [parent]);

  useLayoutEffect(() => {
    if (!out) return;
    const measure = () => {
      const r = slot.current?.getBoundingClientRect();
      if (r) setLeft(Math.max(12, r.left));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [out]);

  if (!parent) return null;

  const button = (
    <Link href={parent.href} onClick={onClick} aria-label="返回" title="回到上一頁" className={cn(BTN, FOCUS)}>
      <ArrowLeft size={20} aria-hidden />
    </Link>
  );

  return (
    <div ref={slot} data-title-back className={cn("-ml-2 hidden shrink-0 md:block print:hidden", className)}>
      {button}
      {out && (
        <div
          className="ui-pop fixed z-40 rounded-full border border-line bg-card px-1 py-0.5 shadow-pop"
          style={{ top: "calc(var(--chrome-top) + 8px)", left }}
        >
          {button}
        </div>
      )}
    </div>
  );
}
