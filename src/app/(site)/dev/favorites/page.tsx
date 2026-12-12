import { PreviewBook } from "@/components/notes/PreviewBook";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KnowledgeFavoriteList, type KnowledgeFavoriteGroup } from "@/components/notebook/KnowledgeFavoriteList";
import { NotebookList, type NotebookGroup } from "@/components/notebook/NotebookList";
import { TableFavoriteList } from "@/components/notebook/TableFavoriteList";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { Tabs } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import { Card } from "@/components/ui/primitives";
import { getAllChapters, getAllTables, getQuestionsByTopicIds, getSubjects, getTopics } from "@/lib/data";
import { getDomain, hrefFor, knowledgeIndex, previewFor, taxonomy } from "@/lib/knowledge";
import { loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { pairForKb, resolveTableFavorite } from "@/lib/table-pairs";
import { subjectGroup } from "@/lib/subject-groups";

export const metadata: Metadata = { title: "收藏本" };

type DevFavoriteTab = "questions" | "knowledge" | "tables" | "notes";

/**
 * 開發用收藏本預覽：/dev/favorites
 * 只在 next dev 存在，上線一律 404。正式 /favorites 要登入，這裡用靜態題目、知識頁與表格組出範例收藏本，
 * 供淺色／深色模式檢查與截圖用，不查個人資料表。
 */
export default async function DevFavoritesPreviewPage(props: PageProps<"/dev/favorites">) {
  if (process.env.NODE_ENV !== "development") notFound();

  const searchParams = await props.searchParams;
  const rawTab = typeof searchParams.tab === "string" ? searchParams.tab : undefined;
  const activeTab: DevFavoriteTab =
    rawTab === "notes" ? "notes" : rawTab === "knowledge" ? "knowledge" : rawTab === "tables" ? "tables" : "questions";

  const [subjects, chapters, tableIndex, allTables] = await Promise.all([
    getSubjects(),
    getAllChapters(),
    loadKnowledgeTableIndex(),
    getAllTables(),
  ]);
  const subject = subjects.find((s) => s.id === "07_內外") ?? subjects[0];
  const msChapters = chapters
    .filter((c) => c.subject_id === subject.id)
    .sort((a, b) => a.order_index - b.order_index)
    .slice(0, 2);

  const groups: NotebookGroup[] = [];
  for (const ch of msChapters) {
    const topics = await getTopics(ch.id);
    const qs = (await getQuestionsByTopicIds(topics.slice(0, 2).map((t) => t.id))).slice(0, 3);
    if (qs.length > 0) {
      groups.push({
        chapterId: ch.id,
        label: `${ch.chapter_no} ${ch.title}`,
        items: qs.map((q, idx) => ({
          question: q,
          wrongCount: idx === 0 ? 1 : 0,
          date: `2026-12-0${6 - idx}T08:00:00Z`,
        })),
      });
    }
  }

  const countsBySubject = new Map<string, number>(
    subjects.map((s, i) => [s.id, s.id === subject.id ? 6 : Math.max(0, 4 - i)]),
  );

  // 範例收藏知識頁（跨系統挑選 3 篇與段落，展示主分類分組與系統下拉）
  const systemOrder = taxonomy.domains.map((d) => d.id);
  const demoSlugs = ["heart-failure", "arrhythmias", "diabetes"].filter((s) => knowledgeIndex.articles[s]);
  const allSectionKeys = Object.keys(knowledgeIndex.sections);
  const knowledgeGroups: KnowledgeFavoriteGroup[] = demoSlugs.map((slug, idx) => {
    const article = knowledgeIndex.articles[slug];
    const sysId = article.system || undefined;
    const sysName = sysId ? getDomain(sysId)?.name : undefined;
    const sections = allSectionKeys
      .filter((k) => k.startsWith(`${slug}#`))
      .slice(0, idx === 0 ? 2 : 1)
      .flatMap((k) => {
        const p = previewFor(k);
        return p ? [p] : [];
      });
    return {
      slug,
      title: article.title,
      href: hrefFor(slug),
      systemId: sysName ? sysId : undefined,
      systemName: sysName,
      pageSaved: true,
      sections,
    };
  });

  // 範例收藏表格（混放 2 張已合併比較表與 2 張僅知識頁表格，依所屬知識頁主分類分組）
  const pdfTitleById = new Map(allTables.map((t) => [t.id, t.title]));
  const allKbEntries = Object.entries(tableIndex ?? {});
  const mergedSample = allKbEntries.filter(([id]) => Boolean(pairForKb(id))).slice(0, 2);
  const kbOnlySample = allKbEntries.filter(([id]) => !pairForKb(id)).slice(0, 2);
  const demoTables = [...mergedSample, ...kbOnlySample].map(([id, table]) => {
    const sysId = table?.articleSlug ? knowledgeIndex.articles[table.articleSlug]?.system : undefined;
    const sysName = sysId ? getDomain(sysId)?.name : undefined;
    return {
      id,
      table: resolveTableFavorite(id, table, pdfTitleById),
      systemId: sysName ? sysId : undefined,
      systemName: sysName,
    };
  });

  const tabHref = (tab: DevFavoriteTab) => `/dev/favorites?tab=${tab}`;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader title="收藏本" className="mb-4" />

        <Tabs
          label="收藏本分頁"
          idPrefix="dev-favorites-tab"
          value={activeTab}
          className="mb-4"
          tabs={[
            {
              value: "questions",
              href: tabHref("questions"),
              label: (
                <>
                  題目 <span className="ml-1 text-meta font-normal tabular-nums">12</span>
                </>
              ),
            },
            {
              value: "knowledge",
              href: tabHref("knowledge"),
              label: (
                <>
                  知識頁 <span className="ml-1 text-meta font-normal tabular-nums">5</span>
                </>
              ),
            },
            {
              value: "tables",
              href: tabHref("tables"),
              label: (
                <>
                  表格 <span className="ml-1 text-meta font-normal tabular-nums">{demoTables.length}</span>
                </>
              ),
            },
            { value: "notes", href: tabHref("notes"), label: "筆記" },
          ]}
        />

        <div role="tabpanel" aria-labelledby={`dev-favorites-tab-${activeTab}`}>
          {activeTab === "notes" ? (
            <PreviewBook subjects={subjects} empty={searchParams.state === "empty"} />
          ) : activeTab === "tables" ? (
            <>
              <p className="mb-4 text-meta text-ink-muted">
                收藏常用的比較表與知識庫表格，方便隨時回來複習。手機可在比較表頁或知識頁「放大閱讀」中按星號收藏。
              </p>
              <TableFavoriteList items={demoTables} systemOrder={systemOrder} syncWithFavorites={false} />
            </>
          ) : activeTab === "knowledge" ? (
            <KnowledgeFavoriteList groups={knowledgeGroups} systemOrder={systemOrder} syncWithFavorites={false} />
          ) : (
            <>
              <div className="mb-6">
                <SubjectPicker
                  subjects={subjects}
                  counts={countsBySubject}
                  selected={subject.id}
                  hrefFor={() => "/dev/favorites?tab=questions"}
                  responsive
                />
              </div>
              <div data-group={subjectGroup(subject)}>
                <NotebookList
                  source="favorites"
                  subjectName={subject.name}
                  groups={groups}
                  reviewHref="/dev/quiz?chapter=412"
                  exportHref="/print/questions?source=chapter&chapter=412"
                  devMode={false}
                  syncWithFavorites={false}
                />
              </div>
            </>
          )}
        </div>
      </Card>
    </main>
  );
}
