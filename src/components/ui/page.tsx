// 頁面骨架(docs/網站/UI/設計規範.md)：頁首與題數文字。沒有狀態，server 元件可用。

import type { ReactNode } from "react";
import { TitleBack } from "@/components/shell/TitleBack";
import { chapterCountText, questionCountText, type QuestionSetCode } from "@/lib/question-sets";
import { cn } from "@/lib/utils";

/**
 * 每頁頂端：← 返回、標題、位置小字、說明、右側動作。標題是這一頁唯一的 h1。
 * size="hero" 只給首頁與章節頁大標，其他頁用預設 display。
 *
 * 2026-12-05 使用者：返回改成後醫的樣子（取代頂端白色返回列）；2026-12-08（20a）：「← 返回」單獨一行放在標題上方，標題不再被往右推，路徑列拿掉，
 * 改成標題下一行的小字（subtitle，例如「知識庫・跨系統」）。「← 返回」只在 md 以上、非分區首頁出現（TitleBack）；
 * hideBack：返回鍵改放在內容卡外面的頁面（比較表）。
 */
export function PageHeader({ title, subtitle, description, actions, meta, size = "display", hideBack = false, className, splitMobileActions }: { splitMobileActions?: boolean; hideBack?: boolean; title: ReactNode; subtitle?: ReactNode; description?: ReactNode; actions?: ReactNode; meta?: ReactNode; size?: "display" | "hero"; className?: string }) {
  return (
    <header className={cn("mb-6 flex flex-col items-start", className)}>
      {!hideBack && <TitleBack className="mb-1" />}
      <div className="w-full min-w-0">
        <div className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-2", splitMobileActions ? "md:flex-nowrap" : "sm:flex-nowrap")}>
          <h1 className={cn("min-w-0 font-bold text-ink-strong [overflow-wrap:anywhere] sm:flex-1", size === "hero" ? "text-hero" : "text-display")}>{title}</h1>
          {/* max-w-full：手機窄螢幕（<640px）折到下一排；sm／768px 以上與電腦版統一靠右排列 */}
          {actions && <div className={cn("flex max-w-full shrink-0 flex-wrap items-center justify-end gap-2", splitMobileActions && "max-md:w-full max-md:[&>a]:min-w-0 max-md:[&>a]:flex-1 max-md:[&>a]:px-3")}>{actions}</div>}
        </div>
        {subtitle && <p className="mt-0.5 text-ui text-ink-muted">{subtitle}</p>}
        {meta && <div className="mt-1 text-meta text-ink-muted">{meta}</div>}
        {description && <p className="mt-2 max-w-(--measure) text-ui text-ink">{description}</p>}
      </div>
    </header>
  );
}

/**
 * 題數文字。用語從 src/lib/question-sets.ts 取(規格 question-sources 第三節)。
 * 章節頁給 cross：「主章 47 題・跨章收錄 103 題」
 */
export function CountLabel({ set = "S2", count, cross, className }: { set?: QuestionSetCode; count: number; cross?: number; className?: string }) {
  const text = cross != null ? chapterCountText(count, cross) : questionCountText(set, count);
  return <span className={cn("tabular-nums", className)}>{text}</span>;
}
