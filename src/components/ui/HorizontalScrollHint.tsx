"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface HorizontalScrollHintProps {
  children: React.ReactNode;
  ariaLabel: string;
  /** 套在捲動容器上的 class（例 `rounded-card border border-line`） */
  scrollClassName?: string;
  /** 外層容器 class */
  className?: string;
  /** 捲動區域右側淡出底色，預設 `from-card` */
  fadeFromClassName?: string;
}

/**
 * 寬表格／方格的水平捲動外框（F-5 比較表、F-9 歷年考題方格共用）：
 * - 內容寬於容器時：右側顯示淡出陰影，上方首次顯示「左右滑動看更多」提示
 * - 使用者開始橫向捲動後隱藏提示文字；捲到最右端時隱藏右側淡出
 * - 寬螢幕放得下時不顯示任何提示或淡出
 */
export function HorizontalScrollHint({
  children,
  ariaLabel,
  scrollClassName,
  className,
  fadeFromClassName = "from-card",
}: HorizontalScrollHintProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      setCanScrollRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
    };
    const onScroll = () => {
      if (el.scrollLeft > 8) setHasScrolled(true);
      measure();
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className={cn("min-w-0 max-w-full", className)}>
      {canScrollRight && !hasScrolled && (
        <p
          aria-hidden
          className="mb-1.5 text-right text-meta text-ink-muted print:hidden"
        >
          左右滑動看更多 →
        </p>
      )}
      <div className="relative min-w-0 max-w-full">
        <div
          ref={ref}
          tabIndex={0}
          role="region"
          aria-label={ariaLabel}
          className={cn("overflow-x-auto print:overflow-visible", scrollClassName)}
        >
          {children}
        </div>
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-px right-px z-10 w-8 rounded-r-card bg-gradient-to-l to-transparent transition-opacity duration-(--dur-fast) print:hidden",
            fadeFromClassName,
            canScrollRight ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
    </div>
  );
}
