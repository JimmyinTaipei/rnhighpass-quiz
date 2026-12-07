import { FileDown } from "lucide-react";
import { getAllChapters, getAllTables, getSubjects, getTableChapterCounts } from "@/lib/data";
import { subjectGroup } from "@/lib/subject-groups";
import { busiestSubject, UNCATEGORIZED } from "@/lib/notebook";
import { placeTables, sectionsForSubject, tableCountsBySubject } from "@/lib/table-placement";
import { PageHeader } from "@/components/ui/page";
import { Card, LinkButton } from "@/components/ui/primitives";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { TablesBrowser } from "@/components/tables/TablesBrowser";
import { KnowledgeTablesBrowser, type KnowledgeTableGroup } from "@/components/tables/KnowledgeTablesBrowser";
import { Tabs } from "@/components/ui/controls";
import { knowledgeIndex } from "@/lib/knowledge";
import { loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { CATEGORY_LABELS, type KnowledgeCategory } from "@/lib/knowledge/types";
import { pairForKb, pairForPdf } from "@/lib/table-pairs";

export const metadata = {
  title: "比較表",
  description: "依科目與章節整理護理國考高頻比較表與知識庫表格，支援快速篩選與匯出 PDF",
  alternates: { canonical: "/tables" },
};

export default async function TablesPage(props: PageProps<"/tables">) {
  const [searchParams, tables, subjects, chapters, counts, kbIndex] = await Promise.all([
    props.searchParams,
    getAllTables(),
    getSubjects(),
    getAllChapters(),
    getTableChapterCounts(),
    loadKnowledgeTableIndex(),
  ]);
  const source = searchParams.source === "kb" ? "kb" : "pdf";

  // 知識庫表格：已和比較表合併的不重複列(C2)
  const kbRefs = Object.values(kbIndex ?? {}).filter((t) => !pairForKb(t.id));
  const categoryOf = (slug: string) => knowledgeIndex.articles[slug]?.category as KnowledgeCategory | undefined;
  const kbCounts = new Map<KnowledgeCategory, number>();
  for (const t of kbRefs) {
    const c = categoryOf(t.articleSlug);
    if (c) kbCounts.set(c, (kbCounts.get(c) ?? 0) + 1);
  }
  const requestedCat = typeof searchParams.cat === "string" ? (searchParams.cat as KnowledgeCategory) : null;
  const category: KnowledgeCategory =
    requestedCat && requestedCat in CATEGORY_LABELS && (kbCounts.get(requestedCat) ?? 0) > 0
      ? requestedCat
      : ([...kbCounts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "disease");
  const kbGroups: KnowledgeTableGroup[] = [];
  if (source === "kb") {
    const bySlug = new Map<string, KnowledgeTableGroup>();
    for (const t of kbRefs) {
      if (categoryOf(t.articleSlug) !== category) continue;
      let g = bySlug.get(t.articleSlug);
      if (!g) bySlug.set(t.articleSlug, (g = { slug: t.articleSlug, articleTitle: t.articleTitle, tables: [] }));
      g.tables.push(t);
    }
    kbGroups.push(...[...bySlug.values()].sort((a, b) => a.articleTitle.localeCompare(b.articleTitle, "zh-Hant")));
  }
  // 比較表卡片上的「出自〈知識頁〉」
  const origins: Record<string, string> = {};
  for (const t of tables) {
    const pair = pairForPdf(t.id);
    const ref = pair ? kbIndex?.[pair.kb] : undefined;
    if (ref) origins[t.id] = ref.articleTitle;
  }

  const placed = placeTables(tables, counts, chapters, subjects);
  const countBySubject = tableCountsBySubject(placed);
  const requested = typeof searchParams.subject === "string" ? searchParams.subject : null;
  const subjectId =
    requested && (countBySubject.get(requested) ?? 0) > 0
      ? requested
      : (busiestSubject(countBySubject, subjects) ?? UNCATEGORIZED);
  const subject = subjects.find((s) => s.id === subjectId);
  const subjectName = (id: string) =>
    id === UNCATEGORIZED ? "跨科共用" : (subjects.find((s) => s.id === id)?.name ?? id);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader
          title="比較表"
          className="mb-4 [&_h1]:max-md:sr-only"
          description={
            source === "kb" ? (
              <>知識庫各頁裡的表格，依知識庫分類與文章列出；和考題比較表內容相同的，列在「考題比較表」並標示出處。</>
            ) : (
              <>
                共 {tables.length} 張，依「最常出題的章節」歸類；其他相關章節會以
                <span className="mx-1 rounded-chip border border-dashed border-line px-1.5 text-meta text-ink-muted">
                  連結卡
                </span>
                連回主要位置。
              </>
            )
          }
        />
        <Tabs
          label="表格來源"
          idPrefix="tables-tab"
          value={source}
          className="mb-4"
          tabs={[
            { value: "pdf", href: "/tables", label: <>考題比較表 <span className="ml-1 text-meta font-normal tabular-nums">{tables.length}</span></> },
            { value: "kb", href: "/tables?source=kb", label: <>知識庫表格 <span className="ml-1 text-meta font-normal tabular-nums">{kbRefs.length}</span></> },
          ]}
        />
        {source === "kb" ? (
          <div role="tabpanel" aria-labelledby="tables-tab-kb">
            <KnowledgeTablesBrowser category={category} counts={kbCounts} groups={kbGroups} />
          </div>
        ) : (
        <div role="tabpanel" aria-labelledby="tables-tab-pdf">
        <div className="mb-6 flex flex-col gap-3">
          <LinkButton
            href={`/print/tables?subject=${encodeURIComponent(subjectId)}`}
            target="_blank"
            variant="gray"
            icon={FileDown}
            className="self-end"
          >
            匯出本科比較表 PDF
          </LinkButton>
          <SubjectPicker
            subjects={subjects}
            counts={countBySubject}
            selected={subjectId}
            hrefFor={(id) => `/tables?subject=${encodeURIComponent(id)}`}
            unit="張"
          />
        </div>
        <div data-group={subject ? subjectGroup(subject) : undefined}>
          <TablesBrowser
            key={subjectId}
            subjectId={subjectId}
            sections={sectionsForSubject(placed, subjectId, chapters)}
            subjectName={subjectName(subjectId)}
            origins={origins}
          />
        </div>
        </div>
        )}
      </Card>
    </main>
  );
}
