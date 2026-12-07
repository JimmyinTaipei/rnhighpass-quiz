import type { Metadata } from "next";
import { BookOpen, Star } from "lucide-react";
import { getAllTables, getKnowledgeFavorites, getQuestionsByIds, getTableFavorites } from "@/lib/data";
import { loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { resolveTableFavorite } from "@/lib/table-pairs";
import { TableFavoriteList } from "@/components/notebook/TableFavoriteList";
import { FavoriteCount } from "@/components/favorites/FavoriteCount";
import { hrefFor, knowledgeIndex, previewFor } from "@/lib/knowledge";
import type { KnowledgePreview } from "@/lib/knowledge/types";
import { requireUser } from "@/lib/auth";
import { getDevMode } from "@/lib/dev-mode";
import { busiestSubject, groupByChapter, UNCATEGORIZED } from "@/lib/notebook";
import { idsForSubject, loadNotebookIndex } from "@/lib/notebook-data";
import { subjectGroup } from "@/lib/subject-groups";
import { Tabs } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { NotebookList, type NotebookItem } from "@/components/notebook/NotebookList";
import { KnowledgeFavoriteList, type KnowledgeFavoriteGroup } from "@/components/notebook/KnowledgeFavoriteList";

/** 收藏的知識頁依頁分組(最近收藏的頁在前)，段落依頁內順序 */
function groupKnowledgeFavorites(rows: { target: string }[]): KnowledgeFavoriteGroup[] {
  const groups = new Map<string, KnowledgeFavoriteGroup>();
  const order = Object.keys(knowledgeIndex.sections);
  for (const { target } of rows) {
    const [slug, id] = target.split("#");
    const article = knowledgeIndex.articles[slug];
    if (!article) continue; // 頁面已刪除或改名
    const g = groups.get(slug) ?? { slug, title: article.title, href: hrefFor(slug), pageSaved: false, sections: [] };
    if (!id) g.pageSaved = true;
    else {
      const p = previewFor(target);
      if (p) g.sections.push(p);
    }
    groups.set(slug, g);
  }
  const pos = (p: KnowledgePreview) => order.indexOf(p.key);
  for (const g of groups.values()) g.sections.sort((a, b) => pos(a) - pos(b));
  return [...groups.values()];
}

type FavoriteTab = "questions" | "knowledge" | "tables";

function parseFavoriteTab(raw: string | undefined): FavoriteTab {
  if (raw === "knowledge") return "knowledge";
  if (raw === "tables") return "tables";
  return "questions";
}

export const metadata: Metadata = {
  title: "收藏本",
  description: "集中管理收藏的歷屆考題、知識頁段落與比較表，隨時重做或複習",
};

export default async function FavoritesPage(props: PageProps<"/favorites">) {
  const searchParams = await props.searchParams;
  const rawTab = typeof searchParams.tab === "string" ? searchParams.tab : undefined;
  const requested = typeof searchParams.subject === "string" ? searchParams.subject : null;
  const activeTab = parseFavoriteTab(rawTab);

  const nextParams = new URLSearchParams();
  if (rawTab) nextParams.set("tab", activeTab);
  if (activeTab === "questions" && requested) nextParams.set("subject", requested);
  const nextQuery = nextParams.toString();
  const user = await requireUser(nextQuery ? `/favorites?${nextQuery}` : "/favorites");

  const [index, devMode, knowledgeRows, tableRows, tableIndex, allTables] = await Promise.all([
    loadNotebookIndex("favorites"),
    getDevMode(),
    getKnowledgeFavorites(),
    getTableFavorites(),
    activeTab === "tables" ? loadKnowledgeTableIndex() : Promise.resolve(null),
    activeTab === "tables" ? getAllTables() : Promise.resolve(null),
  ]);
  const pdfTitleById = new Map((allTables ?? []).map((t) => [t.id, t.title]));
  const knowledgeGroups = activeTab === "knowledge" ? groupKnowledgeFavorites(knowledgeRows) : [];
  const { subjects, countsBySubject, totals } = index;

  // 指定的科目沒有收藏題時，退回題數最多的科目
  const subjectId =
    requested && (countsBySubject.get(requested) ?? 0) > 0
      ? requested
      : busiestSubject(countsBySubject, subjects);

  const ids = activeTab === "questions" && subjectId ? idsForSubject(index, subjectId) : [];
  const questions = ids.length > 0 ? await getQuestionsByIds(ids) : [];
  const byId = new Map(questions.map((q) => [q.id, q]));
  const items: NotebookItem[] = ids.flatMap((id) => {
    const question = byId.get(id);
    if (!question) return [];
    return [
      {
        question,
        wrongCount: index.history.get(id)?.wrongCount ?? 0,
        date: index.dateById.get(id) ?? null,
      },
    ];
  });
  const groups = groupByChapter(items, index.chapterById).map((g) => ({
    chapterId: g.chapterId,
    label: g.label,
    items: g.items,
  }));

  const subject = subjects.find((s) => s.id === subjectId);
  const subjectName = subjectId === UNCATEGORIZED ? "未分類" : (subject?.name ?? "");
  const tabHref = (tab: FavoriteTab) => `/favorites?tab=${tab}`;
  const subjectHref = (id: string) =>
    `/favorites?tab=questions&subject=${encodeURIComponent(id)}`;
  const scopeQuery = subjectId
    ? `source=favorites&subject=${encodeURIComponent(subjectId)}`
    : "";

  const tabs: { key: FavoriteTab; label: string; count: React.ReactNode }[] = [
    { key: "questions", label: "題目", count: <FavoriteCount kind="question" initialCount={totals.favorites} /> },
    { key: "knowledge", label: "知識頁", count: <FavoriteCount kind="knowledge" initialCount={knowledgeRows.length} /> },
    { key: "tables", label: "表格", count: <FavoriteCount kind="table" initialCount={tableRows.length} /> },
  ];

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader title="收藏本" className="mb-4" />

        <Tabs
          label="收藏本分頁"
          idPrefix="favorites-tab"
          value={activeTab}
          className="mb-4"
          tabs={tabs.map((t) => ({
            value: t.key,
            href: tabHref(t.key),
            label: (
              <>
                {t.label} <span className="ml-1 text-meta font-normal tabular-nums">{t.count}</span>
              </>
            ),
          }))}
        />

        <div role="tabpanel" aria-labelledby={`favorites-tab-${activeTab}`}>
          {activeTab === "tables" ? (
            <>
              <p className="mb-4 text-meta text-ink-muted">
                收藏常用的比較表與知識庫表格，方便隨時回來複習。手機可在比較表頁或知識頁「放大閱讀」中按星號收藏。
              </p>
              <TableFavoriteList
                items={tableRows.map(({ table_id }) => ({
                  id: table_id,
                  table: resolveTableFavorite(table_id, tableIndex?.[table_id] ?? null, pdfTitleById),
                }))}
              />
            </>
          ) : activeTab === "knowledge" ? (
            <>
              <p className="mb-4 text-meta text-ink-muted">
                在知識頁標題右邊按星號收整頁，或按段落標題旁的星號收單一段。
              </p>
              {knowledgeGroups.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="還沒有收藏的知識頁"
                  action={
                    <LinkButton href="/learn" variant="primary">
                      去逛知識庫
                    </LinkButton>
                  }
                >
                  在知識頁標題旁按星號，就能收進這裡方便複習
                </EmptyState>
              ) : (
                <KnowledgeFavoriteList groups={knowledgeGroups} />
              )}
            </>
          ) : (
            <>
              <p className="mb-4 text-meta text-ink-muted">在任何題目右上角按星號就能收藏。</p>

              {!subjectId ? (
                <EmptyState
                  icon={Star}
                  title="還沒有收藏的題目"
                  action={
                    <LinkButton href="/quiz" variant="primary">
                      去做題
                    </LinkButton>
                  }
                >
                  在任何題目右上角按星號就能收藏
                </EmptyState>
              ) : (
                <>
                  <div className="mb-6">
                    <SubjectPicker
                      subjects={subjects}
                      counts={countsBySubject}
                      selected={subjectId}
                      hrefFor={subjectHref}
                    />
                  </div>
                  <div data-group={subject ? subjectGroup(subject) : undefined}>
                    <NotebookList
                      key={`favorites-${subjectId}`}
                      source="favorites"
                      subjectName={subjectName}
                      groups={groups}
                      reviewHref={`/quiz/review?${scopeQuery}`}
                      exportHref={`/print/questions?${scopeQuery}`}
                      userId={user.id}
                      devMode={devMode}
                    />
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </Card>
    </main>
  );
}
