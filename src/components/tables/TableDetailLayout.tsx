import Link from "next/link";
import { StandaloneTableNotes } from "@/components/notes/TargetNotesDrawer";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { BackButton } from "@/components/shell/TitleBack";
import { PageHeader } from "@/components/ui/page";
import { Card, FOCUS } from "@/components/ui/primitives";
import type { ExamGroupId } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

export interface TableDetailSource {
  href: string;
  articleTitle: string;
  /** 接在「出自〈文章名〉」後面的補充說明（例：與知識頁的表格內容相同） */
  note?: string;
}

interface TableDetailLayoutProps {
  tableId: string;
  /** 考科群組色（BM/FA/MS/OP/PC）；未提供時沿用品牌藍 */
  group?: ExamGroupId;
  /** 頁首上方小標（例「比較表・內外科護理學」「知識庫表格・疾病」） */
  subtitle: string;
  /** 表格標題 */
  title: string;
  /** 收藏按鈕對應的 `kb-…` ID；只有 PDF 有的表傳 null（不顯示星號） */
  favoriteId: string | null;
  /** 標題右側其餘動作按鈕（匯出 PDF、回報按鈕等） */
  actions?: React.ReactNode;
  /** 來源知識頁連結 */
  source?: TableDetailSource;
  /** 表格主體前方的區塊（例如 dev mode 編輯表單） */
  beforeTable?: React.ReactNode;
  /** 表格內容本體 */
  children: React.ReactNode;
  /** 表格下方延伸區塊（例如相關題目的各章分佈） */
  afterTable?: React.ReactNode;
}

/**
 * 比較表頁（`/tables/[tableId]`）與知識頁表格頁（`/tables/knowledge/[tableId]`）共用版面元件，
 * 讓兩類表格頁的外框、頁首、收藏星號與出處呈現一致。
 */
export function TableDetailLayout({
  tableId,
  group,
  subtitle,
  title,
  favoriteId,
  actions,
  source,
  beforeTable,
  children,
  afterTable,
}: TableDetailLayoutProps) {
  const headerActions = (
    <>
      {actions}
      <StandaloneTableNotes id={tableId} title={title} />
      {favoriteId && (
        <FavoriteButton
          questionId={favoriteId}
          kind="table"
          label="這張表格"
          className="kb-table-favorite shrink-0"
        />
      )}
    </>
  );

  return (
    <main data-note-table={source?.articleTitle ?? ""} data-group={group} className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col px-4 py-8">
      {/* 沒有目錄的頁面：返回鍵放在內容卡外面的左上角（跟有目錄的頁面同一條水平線），標題捲出畫面後浮出 */}
      <BackButton float className="mb-2" />
      <Card as="div" className="flex-1">
        <PageHeader
          hideBack
          subtitle={subtitle}
          title={<span className="text-subj-deep">{title}</span>}
          actions={headerActions}
        />

        {source && (
          <p className="mb-4 text-ui text-ink-muted">
            出自
            <Link
              href={source.href}
              className={cn("mx-1 rounded-chip text-blue-deep hover:underline", FOCUS)}
            >
              〈{source.articleTitle}〉
            </Link>
            {source.note}
          </p>
        )}

        {beforeTable}
        {children}
        {afterTable}
      </Card>
    </main>
  );
}
