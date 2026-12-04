// 頁面骨架(docs/ui-system.md)：頁首與題數文字。沒有狀態，server 元件可用。

import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { chapterCountText, questionCountText, type QuestionSetCode } from "@/lib/question-sets";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * 每頁頂端：麵包屑、標題、說明、右側動作。標題是這一頁唯一的 h1。
 * size="hero" 只給首頁與章節頁大標，其他頁用預設 display。
 */
export function PageHeader({ title, crumbs, description, actions, meta, size = "display", className }: { title: ReactNode; crumbs?: Crumb[]; description?: ReactNode; actions?: ReactNode; meta?: ReactNode; size?: "display" | "hero"; className?: string }) {
  return (
    <header className={cn("mb-6", className)}>
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="麵包屑" className="mb-1 flex flex-wrap items-center gap-1 text-meta text-ink-muted">
          {crumbs.map((c, i) => (
            <Fragment key={`${c.label}-${i}`}>
              {i > 0 && <ChevronRight size={14} aria-hidden />}
              {c.href ? (
                <Link href={c.href} className="no-underline hover:text-blue-deep">
                  {c.label}
                </Link>
              ) : (
                <span aria-current={i === crumbs.length - 1 ? "page" : undefined}>{c.label}</span>
              )}
            </Fragment>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h1 className={cn("min-w-0 font-bold text-ink-strong [overflow-wrap:anywhere]", size === "hero" ? "text-hero" : "text-display")}>{title}</h1>
        {/* max-w-full：窄螢幕兩顆鈕放不下時換行，不要擠出畫面 */}
        {actions && <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {meta && <div className="mt-1 text-meta text-ink-muted">{meta}</div>}
      {description && <p className="mt-2 max-w-(--measure) text-ui text-ink">{description}</p>}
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
