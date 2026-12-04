import { Suspense } from "react";
import { TableBackLink } from "@/components/search/TableBackLink";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { renderHast } from "@/components/learn/ArticleRenderer";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { PageHeader } from "@/components/ui/page";
import { FOCUS } from "@/components/ui/primitives";
import { loadKnowledgeTable, loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { pairForKb } from "@/lib/table-pairs";
import { cn } from "@/lib/utils";

export const dynamic = "force-static";
export const dynamicParams = false;

type Props = { params: Promise<{ tableId: string }> };

export async function generateStaticParams() {
  const index = await loadKnowledgeTableIndex();
  if (!index) throw new Error("缺少知識表格索引，請先執行 knowledge:build");
  return Object.keys(index).map((tableId) => ({ tableId }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tableId } = await params;
  const ref = (await loadKnowledgeTableIndex())?.[tableId];
  return { title: ref ? `${ref.title} | 多保命` : "表格不存在 | 多保命" };
}

export default async function KnowledgeTablePage({ params }: Props) {
  const { tableId } = await params;
  const table = await loadKnowledgeTable(tableId);
  if (!table) notFound();
  const { ref, article, content } = table;
  const sourceHref = `/learn/${ref.articleSlug}${ref.sectionId ? `#${ref.sectionId}` : ""}`;
  // 已合併(C2)：PDF 比較表的內容和這張表相同，題目掛在那張表上
  const pair = pairForKb(tableId);

  return (
    <main className="on-white mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-8">
      <Suspense
        fallback={
          <Link href="/search" className={cn("mb-4 inline-flex min-h-(--tap) items-center rounded-btn px-2 text-ui text-blue-deep", FOCUS)}>
            ← 返回搜尋結果
          </Link>
        }
      >
        <TableBackLink />
      </Suspense>
      <PageHeader
        title={<span className="text-blue-deep">{ref.title}</span>}
        actions={<FavoriteButton questionId={tableId} kind="table" label="這張表格" className="kb-table-favorite shrink-0" />}
        meta={
          <>
            來源：
            <Link href={sourceHref} className={cn("rounded-chip text-blue-deep hover:underline", FOCUS)}>
              {ref.articleTitle}
            </Link>
            {pair && pair.questions > 0 && (
              <>
                ・
                <Link href={`/tables/${encodeURIComponent(pair.pdf)}`} className={cn("rounded-chip text-blue-deep hover:underline", FOCUS)}>
                  用到這張表的題目（{pair.questions} 題）
                </Link>
              </>
            )}
          </>
        }
      />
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
    </main>
  );
}
