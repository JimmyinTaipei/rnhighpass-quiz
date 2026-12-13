import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { renderHast } from "@/components/learn/ArticleRenderer";
import { TableDetailLayout } from "@/components/tables/TableDetailLayout";
import { loadKnowledgeTable, loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { CATEGORY_LABELS } from "@/lib/knowledge/types";
import { safeDecodeURIComponent } from "@/lib/routes";
import { canonicalTableHref, pairForKb } from "@/lib/table-pairs";

export const dynamic = "force-static";
export const dynamicParams = false;

type Props = { params: Promise<{ tableId: string }> };

export async function generateStaticParams() {
  const index = await loadKnowledgeTableIndex();
  if (!index) throw new Error("缺少知識表格索引，請先執行 knowledge:build");
  // 已合併的 294 張正式頁在 `/tables/<tbl_…>`，由 proxy.ts 307 轉址，這裡只靜態輸出僅知識頁有的表
  return Object.keys(index)
    .filter((tableId) => !pairForKb(tableId))
    .map((tableId) => ({ tableId }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tableId } = await params;
  const decodedId = safeDecodeURIComponent(tableId);
  if (decodedId === null) notFound();
  const ref = (await loadKnowledgeTableIndex())?.[decodedId];
  if (!ref) notFound();
  return {
    title: ref.title,
    description: `護理國考知識庫表格〈${ref.title}〉，出自〈${ref.articleTitle}〉`,
    alternates: { canonical: canonicalTableHref(decodedId) },
  };
}

export default async function KnowledgeTablePage({ params }: Props) {
  const { tableId } = await params;
  const decodedId = safeDecodeURIComponent(tableId);
  if (decodedId === null) notFound();
  // 防護：若直接進到此頁且屬已合併表，導向正式比較表頁
  if (pairForKb(decodedId)) {
    redirect(canonicalTableHref(decodedId));
  }

  const table = await loadKnowledgeTable(decodedId);
  if (!table) notFound();
  const { ref, article, content } = table;
  const sourceHref = `/learn/${ref.articleSlug}${ref.sectionId ? `#${ref.sectionId}` : ""}`;
  const categoryLabel = CATEGORY_LABELS[article.category];

  return (
    <TableDetailLayout
      tableId={decodedId}
      subtitle={categoryLabel ? `知識庫表格・${categoryLabel}` : "知識庫表格"}
      title={ref.title}
      favoriteId={decodedId}
      source={{ href: sourceHref, articleTitle: ref.articleTitle }}
    >
      <div className="kb-prose">
        {renderHast(content, {
          article,
          questions: new Map(),
          tablesByQuestion: new Map(),
          otherChaptersByQuestion: new Map(),
          diseaseTagsByQuestion: new Map(),
          isLoggedIn: false,
          devMode: false,
          editSlug: null,
          embedDepth: 0,
          tableStandalone: true,
        })}
      </div>
    </TableDetailLayout>
  );
}
