import type { ReactNode } from "react";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { ReportButton } from "@/components/report/ReportButton";
import { KNOWLEDGE_REPORT_CATEGORIES } from "@/lib/report-fields";

interface KnowledgeHeaderToolbarProps {
  /** 頁首左側項目（例如知識頁的 HighlightLayer 螢光開關；螢光暫停時不顯示） */
  leading?: ReactNode;
  reportTargetLabel: string;
  reportPagePath: string;
  noteButton?: ReactNode;
  favoriteTarget: string;
  favoriteLabel: string;
  className?: string;
}

/**
 * 知識頁與章節頁共用的頁首整行工具列：
 * 由左到右為「（螢光開關）→ 建議改進（旗子）→ 筆記 → 星星」，靠右對齊、圖示大小與點擊區完全一致。
 */
export function KnowledgeHeaderToolbar({
  leading,
  reportTargetLabel,
  reportPagePath,
  noteButton,
  favoriteTarget,
  favoriteLabel,
  className = "mt-2",
}: KnowledgeHeaderToolbarProps) {
  return (
    <div className={`${className} flex flex-wrap items-center justify-end gap-x-3 gap-y-2`}>
      {leading}
      <div className="mr-4 flex shrink-0 items-center gap-1 [&>button]:m-0 [&>button>svg]:size-5 [&>span>button]:m-0 [&>span>button>svg]:size-5">
        <ReportButton
          title="建議改進"
          targetLabel={reportTargetLabel}
          defaultCategory="suggestion"
          categories={KNOWLEDGE_REPORT_CATEGORIES}
          pagePath={reportPagePath}
        />
        {noteButton}
        <FavoriteButton questionId={favoriteTarget} kind="knowledge" label={favoriteLabel} />
      </div>
    </div>
  );
}

interface KnowledgeSectionActionsProps {
  /** 是否顯示建議改進與收藏星號（知識頁頁尾綜合考題或深層 H4 以上不顯示） */
  canFavorite?: boolean;
  reportTargetLabel?: string;
  reportPagePath?: string;
  noteButton?: ReactNode;
  favoriteTarget?: string;
  favoriteLabel?: string;
  /** 預設與知識頁一致：電腦版滑過／聚焦顯示旗子，觸控裝置常顯；設為 true 時所有裝置常顯 */
  alwaysShowReport?: boolean;
}

/**
 * 知識頁段落（CollapsibleSection）與章節頁引用段落共用的右側工具列：
 * 動作順序固定為「建議改進（旗子）→ 筆記 → 星星」，皆掛在知識庫原段落（slug#anchor）。
 */
export function KnowledgeSectionActions({
  canFavorite = true,
  reportTargetLabel,
  reportPagePath,
  noteButton,
  favoriteTarget,
  favoriteLabel = "這一段",
  alwaysShowReport = false,
}: KnowledgeSectionActionsProps) {
  return (
    <div className="kb-section-actions flex shrink-0 items-center gap-3 sm:gap-4">
      {canFavorite && reportTargetLabel && reportPagePath && (
        <span
          className={
            alwaysShowReport
              ? "inline-flex"
              : "inline-flex [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/heading:opacity-100 [@media(hover:hover)]:focus-within:opacity-100"
          }
        >
          <ReportButton
            title="建議改進"
            targetLabel={reportTargetLabel}
            defaultCategory="suggestion"
            categories={KNOWLEDGE_REPORT_CATEGORIES}
            pagePath={reportPagePath}
          />
        </span>
      )}
      {noteButton}
      {canFavorite && favoriteTarget && (
        <FavoriteButton
          questionId={favoriteTarget}
          kind="knowledge"
          label={favoriteLabel}
          className="kb-content-favorite"
        />
      )}
    </div>
  );
}
