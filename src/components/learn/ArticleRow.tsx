import Link from "next/link";
import { ExamPill } from "@/components/learn/ExamPill";
import { FIELD_LABELS, type ArticleSummary } from "@/lib/knowledge/types";
import { ArticleRowLabel, ArticleTag } from "@/components/learn/ArticleRowLabel";
import { hasPediatricContent, PediatricBadge } from "@/components/learn/PediatricBadge";
import { FOCUS, ListCard } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface ArticleRowProps {
  article: ArticleSummary;
  /** 類型小標籤(「依考題數」混合清單用) */
  typeLabel?: string;
  /** 主分類名稱：右側灰色標籤只寫名稱，讀螢幕軟體唸「主分類：」 */
  systemLabel?: string;
  /** 同一篇列在多個器官組時的主要歸屬：樣式同上，讀螢幕軟體唸「主要系統：」 */
  organLabel?: string;
  /** 低調小字,例如「小兒段落:兒童氣喘」 */
  note?: string;
  /** 疾病列右側:明確 related 的藥物、檢驗數 */
  related?: { drug: number; lab: number } | null;
  /** 只有管理者看得到「草稿」 */
  showDraft?: boolean;
  /** 預設顯示考題數，相關內容清單可關閉 */
  showExamCount?: boolean;
  /** 延伸學習區使用無外框、較緊湊的列 */
  variant?: "default" | "reference";
}

/**
 * 緊湊列:標題、一行英文名、右側「分類標籤 → 小兒 → 題數」;不顯示摘要。放在 <ArticleRowList> 裡
 * 手機標題優先:右側放不下就整組換到下一行靠右。
 */
export function ArticleRow({ article, typeLabel, systemLabel, organLabel, note, related, showDraft = false, showExamCount = true, variant = "default" }: ArticleRowProps) {
  const relatedText = related
    ? [related.drug > 0 && `${related.drug} 藥`, related.lab > 0 && `${related.lab} 檢驗`].filter(Boolean).join("・")
    : "";
  const reference = variant === "reference";
  const fieldLabel = !reference && article.field ? FIELD_LABELS[article.field] : undefined;
  return (
    <li>
      <Link
        href={`/learn/${article.slug}`}
        className={cn(
          "flex items-start gap-3 transition-colors duration-(--dur-fast) hover:bg-hover motion-reduce:transition-none",
          FOCUS,
          "focus-visible:-outline-offset-2",
          reference ? "px-3 py-2" : "flex-wrap gap-y-1 px-4 py-2.5 md:flex-nowrap",
        )}
      >
        <ArticleRowLabel
          article={article}
          note={note}
          showDraft={showDraft}
          showField={reference}
          className={reference ? undefined : "flex-auto md:flex-1"}
        />
        {(typeLabel || systemLabel || organLabel || fieldLabel || showExamCount || relatedText || hasPediatricContent(article)) && (
          <span className="ml-auto flex shrink-0 flex-col items-end gap-1 pt-0.5">
            <span className="flex items-center gap-2">
              {typeLabel && <ArticleTag>{typeLabel}</ArticleTag>}
              {systemLabel && <ArticleTag srPrefix="主分類：">{systemLabel}</ArticleTag>}
              {organLabel && <ArticleTag srPrefix="主要系統：">{organLabel}</ArticleTag>}
              {fieldLabel && <ArticleTag>{fieldLabel}</ArticleTag>}
              <PediatricBadge article={article} />
              {showExamCount && <ExamPill count={article.examCount} />}
            </span>
            {relatedText && <span className="text-meta text-ink-muted tabular-nums">{relatedText}</span>}
          </span>
        )}
      </Link>
    </li>
  );
}

export function ArticleRowList({ children, variant = "default" }: { children: React.ReactNode; variant?: "default" | "reference" }) {
  if (variant === "reference") return <ul className="divide-y divide-line">{children}</ul>;
  return <ListCard>{children}</ListCard>;
}
