import { FIELD_LABELS, type ArticleSummary } from "@/lib/knowledge/types";
import { cn } from "@/lib/utils";

export type ArticleRowMetadata = Pick<ArticleSummary, "title" | "subtitle" | "field" | "peds" | "pedsSections" | "reviewed">;

/** 灰色分類標籤；srPrefix 只給讀螢幕軟體，例如「主分類：」 */
export function ArticleTag({ children, srPrefix }: { children: string; srPrefix?: string }) {
  return (
    <span className="shrink-0 rounded-chip bg-sidebar px-1.5 text-meta text-ink-muted">
      {srPrefix && <span className="sr-only">{srPrefix}</span>}
      {children}
    </span>
  );
}

/** 一般文章列與延伸學習引用列共用中英文、標籤呈現 */
export function ArticleRowLabel({ article, note, showField = true, className }: {
  article: ArticleRowMetadata;
  note?: string;
  /** 解剖／生理／生化標籤放在標題旁；一般列改放右側，傳 false */
  showField?: boolean;
  className?: string;
  /** C-3 後不再顯示草稿（12-17），參數保留給呼叫端，之後一併移除 */
  showDraft?: boolean;
}) {
  const meta = [note].filter(Boolean);
  return (
    <span className={cn("min-w-0 flex-1", className)}>
      {/* 桌面中英文可同行；手機英文另起一行 */}
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-ui font-semibold text-ink-strong md:min-w-0 md:max-w-full md:truncate">{article.title}</span>
        <span className="flex min-w-0 max-w-full items-baseline gap-x-2">
          {showField && article.field && <ArticleTag>{FIELD_LABELS[article.field]}</ArticleTag>}
          {article.subtitle && <span className="hidden min-w-0 truncate text-meta text-ink md:block">{article.subtitle}</span>}
        </span>
      </span>
      {/* w-0 min-w-full：英文名與附註不撐寬，手機右側標籤只依標題長度決定要不要換行 */}
      {article.subtitle && <span className="block w-0 min-w-full truncate text-meta text-ink md:hidden">{article.subtitle}</span>}
      {meta.length > 0 && <span className="block w-0 min-w-full text-meta text-ink-muted">{meta.join("・")}</span>}
    </span>
  );
}
