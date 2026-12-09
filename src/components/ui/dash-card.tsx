// Dashboard 卡片（批次 24b，首頁用；規範見 docs/ui-system.md 第十六節）。
// 和 Card 的差別：半透明底＋模糊（Apple 的「材質」），放在會動的背景插畫上仍然看得清楚。
// 這個檔案沒有 "use client"：server 元件可以直接用。

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type DashTag = "section" | "div" | "article" | "aside";

/**
 * 材質底卡片：bg-card/94＋backdrop-blur-md（94% 是量過的：夜晚天空上 text-ink-muted 對比 ≥ 4.5:1，再透明就不過 AA）。一個畫面最多 8 張（每張都是一層模糊，手機與舊 iPad 會吃效能）。
 * 「降低透明度」偏好由 globals.css 統一處理（半透明底改實心、拿掉模糊）。
 * 整張可點的卡片：標題用 `DashCardTitle href`，它的連結會撐滿整張卡；卡片裡獨立的按鈕和連結要放在標題之後（DOM 順序）。
 */
export function DashCard({
  as: Tag = "section",
  padding = "md",
  className,
  children,
  ...rest
}: {
  as?: DashTag;
  padding?: "none" | "sm" | "md";
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  return (
    <Tag
      className={cn(
        "on-white relative rounded-card border border-line bg-card/94 backdrop-blur-md transition-colors duration-(--dur-fast)",
        "has-[[data-dash-link]:hover]:bg-hover/90",
        padding === "md" && "p-4 lg:p-5",
        padding === "sm" && "p-3.5",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * 卡片標題列。給 `href` 時，標題旁出現 ›，整張卡都可以點（連結用 ::after 撐滿最近的 relative 祖先，也就是 DashCard）；
 * `action` 是右側獨立的按鈕，不會被整張卡的連結蓋住。
 */
export function DashCardTitle({
  children,
  href,
  action,
  className,
}: {
  children: ReactNode;
  href?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-2 flex min-h-8 items-center justify-between gap-3", className)}>
      <h2 className="text-ui font-semibold text-ink-muted">
        {href ? (
          <Link
            href={href}
            data-dash-link
            className={cn(
              "inline-flex items-center gap-0.5 text-ink-muted no-underline transition-colors duration-(--dur-fast) hover:text-blue-deep",
              // 連結本身沒有外框；焦點外框畫在撐滿整張卡的 ::after 上
              "outline-none after:absolute after:inset-0 after:rounded-card after:content-['']",
              "focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-blue-deep",
            )}
          >
            {children}
            <ChevronRight size={15} aria-hidden />
          </Link>
        ) : (
          children
        )}
      </h2>
      {action && <div className="relative z-10 shrink-0">{action}</div>}
    </div>
  );
}
