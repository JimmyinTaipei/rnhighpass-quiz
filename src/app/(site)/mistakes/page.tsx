import Link from "next/link";
import { BookOpen, CheckCircle2, Flag, Star } from "lucide-react";
import { getKnowledgeFavorites, getQuestionsByIds, getTableFavorites } from "@/lib/data";
import { loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { TableFavoriteList } from "@/components/notebook/TableFavoriteList";
import { FavoriteCount } from "@/components/favorites/FavoriteCount";
import { hrefFor, knowledgeIndex, previewFor } from "@/lib/knowledge";
import type { KnowledgePreview } from "@/lib/knowledge/types";
import { weakArticles } from "@/lib/knowledge/exam";
import { WeakArticles } from "@/components/learn/WeakArticles";
import { requireUser } from "@/lib/auth";
import { getDevMode } from "@/lib/dev-mode";
import {
  busiestSubject,
  groupByChapter,
  parseNotebookSource,
  UNCATEGORIZED,
} from "@/lib/notebook";
import { idsForSubject, loadNotebookIndex, loadReviewSchedule } from "@/lib/notebook-data";
import { subjectGroup } from "@/lib/subject-groups";
import { Tabs } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, FOCUS, LinkButton } from "@/components/ui/primitives";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { NotebookList, type NotebookItem } from "@/components/notebook/NotebookList";
import { KnowledgeFavoriteList, type KnowledgeFavoriteGroup } from "@/components/notebook/KnowledgeFavoriteList";
import { cn } from "@/lib/utils";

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

export const metadata = { title: "我的題本 | 多保命" };

export default async function NotebookPage(props: PageProps<"/mistakes">) {
  await requireUser("/mistakes");
  const searchParams = await props.searchParams;
  const rawTab = typeof searchParams.tab === "string" ? searchParams.tab : undefined;
  const showKnowledge = rawTab === "knowledge";
  const showTables = rawTab === "tables";
  const source = parseNotebookSource(rawTab);

  const [index, devMode, knowledgeRows, schedule, tableRows, tableIndex] = await Promise.all([
    loadNotebookIndex(source),
    getDevMode(),
    getKnowledgeFavorites(),
    loadReviewSchedule(),
    getTableFavorites(),
    showTables ? loadKnowledgeTableIndex() : Promise.resolve(null),
  ]);
  const knowledgeGroups = groupKnowledgeFavorites(knowledgeRows);
  const { subjects, countsBySubject, totals } = index;

  // 指定的科目沒有題目時(例如剛答對最後一題)，退回題數最多的科目
  const requested = typeof searchParams.subject === "string" ? searchParams.subject : null;
  const subjectId =
    requested && (countsBySubject.get(requested) ?? 0) > 0
      ? requested
      : busiestSubject(countsBySubject, subjects);

  const ids = subjectId ? idsForSubject(index, subjectId) : [];
  const questions = await getQuestionsByIds(ids);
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
  const tabHref = (tab: string) => `/mistakes?tab=${tab}`;
  const subjectHref = (id: string) =>
    `/mistakes?tab=${source}&subject=${encodeURIComponent(id)}`;
  const scopeQuery = subjectId
    ? `source=${source}&subject=${encodeURIComponent(subjectId)}`
    : "";

  const tabs = [
    { key: "mistakes" as const, label: "錯題", count: totals.mistakes },
    { key: "favorites" as const, label: "收藏", count: totals.favorites },
    { key: "knowledge" as const, label: "知識頁", count: knowledgeRows.length },
    { key: "tables" as const, label: "表格", count: <FavoriteCount kind="table" initialCount={tableRows.length} /> },
  ];
  const activeTab = showTables ? "tables" : showKnowledge ? "knowledge" : source;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader
          title="我的題本"
          className="mb-4 [&_h1]:max-md:sr-only"
          actions={
            <LinkButton href="/report" variant="plain" icon={Flag} className="ml-auto">
              我的回報進度
            </LinkButton>
          }
        />

        {schedule.due.length > 0 && (
          <Link
            href="/quiz/review?source=due"
            className={cn(
              "mb-4 flex items-center justify-between gap-3 rounded-card bg-blue-light px-4 py-3 text-ui text-blue-ink transition-colors duration-(--dur-fast) hover:bg-blue-mid",
              FOCUS,
            )}
          >
            <span>
              <span className="font-semibold">今天該複習 {schedule.due.length} 題</span>
              <span className="ml-2 text-meta text-ink">錯題與收藏依記憶間隔排程</span>
            </span>
            <span className="shrink-0 font-semibold">開始 →</span>
          </Link>
        )}

        <Tabs
          label="題本分頁"
          idPrefix="notebook-tab"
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

        <div role="tabpanel" aria-labelledby={`notebook-tab-${activeTab}`}>
          {showTables ? (
            <>
              <p className="mb-4 text-meta text-ink-muted">收藏常用的表格，方便隨時回來複習。手機可在「放大閱讀」中按星號收藏。</p>
              <TableFavoriteList items={tableRows.map(({ table_id }) => ({ id: table_id, table: tableIndex?.[table_id] ?? null }))} />
            </>
          ) : showKnowledge ? (
            <>
              <p className="mb-4 text-meta text-ink-muted">在知識頁標題右邊按星號收整頁，或按段落標題旁的星號收單一段。</p>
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
              <p className="mb-4 text-meta text-ink-muted">
                {source === "mistakes"
                  ? "答錯自動收錄，答對後自動移出。"
                  : "在任何題目右上角按星號就能收藏。"}
              </p>

              {!subjectId ? (
                <EmptyState
                  icon={source === "mistakes" ? CheckCircle2 : Star}
                  title={source === "mistakes" ? "目前沒有錯題，繼續保持" : "還沒有收藏的題目"}
                  action={
                    <LinkButton href="/quiz" variant="primary">
                      去做題
                    </LinkButton>
                  }
                >
                  {source === "mistakes"
                    ? "答錯的題目會自動收錄到這裡，答對後自動移出"
                    : "在任何題目右上角按星號就能收藏"}
                </EmptyState>
              ) : (
                <>
                  {source === "mistakes" && <WeakArticles articles={weakArticles([...index.dateById.keys()])} />}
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
                      key={`${source}-${subjectId}`}
                      source={source}
                      subjectName={subjectName}
                      groups={groups}
                      reviewHref={`/quiz/review?${scopeQuery}`}
                      exportHref={`/print/questions?${scopeQuery}`}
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
