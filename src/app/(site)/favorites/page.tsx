import { getNoteUsage } from "@/lib/notes/actions";
import { canUseAnyNotes } from "@/lib/notes/access";
import { BookSection } from "@/components/notes/BookSection";
import type { Metadata } from "next";
import { Star } from "lucide-react";
import { getCurrentUserStatus, getAllTables, getKnowledgeFavorites, getQuestionsByIds, getTableFavorites } from "@/lib/data";
import { loadKnowledgeTableIndex } from "@/lib/knowledge/tables";
import { resolveTableFavorite } from "@/lib/table-pairs";
import { TableFavoriteList } from "@/components/notebook/TableFavoriteList";
import { FavoriteCount } from "@/components/favorites/FavoriteCount";
import { FavoriteLoadError, PartialFavoritesWarning } from "@/components/favorites/FavoriteLoadError";
import { FavoritesSnapshotSync } from "@/components/favorites/FavoritesSnapshotSync";
import type { FavoriteKind } from "@/lib/favorites-state";
import { getDomain, hrefFor, knowledgeIndex, previewFor, taxonomy } from "@/lib/knowledge";
import { resolveChapterSection } from "@/lib/chapter-reading/section-target";
import {
  chapterFavoriteTarget,
  groupKnowledgeFavoritesWithLookup,
  type KnowledgeFavoriteLookup,
} from "@/lib/knowledge-favorites";
import { LoginRequired } from "@/components/auth/LoginRequired";
import { getDevMode } from "@/lib/dev-mode";
import { busiestSubject, groupByChapter, subjectIdOf, UNCATEGORIZED } from "@/lib/notebook";
import { idsForSubject, loadNotebookIndex } from "@/lib/notebook-data";
import { subjectGroup } from "@/lib/subject-groups";
import { FavoritesTabShell } from "@/components/favorites/FavoritesTabShell";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { FavoritesQuestionSection } from "@/components/notebook/FavoritesQuestionSection";
import type { NotebookItem } from "@/components/notebook/NotebookList";
import { KnowledgeFavoriteList } from "@/components/notebook/KnowledgeFavoriteList";

function groupKnowledgeFavorites(
  rows: { target: string }[],
  chapters?: KnowledgeFavoriteLookup["chapters"],
) {
  return groupKnowledgeFavoritesWithLookup(rows, {
    articles: knowledgeIndex.articles,
    chapters,
    sectionOrder: Object.keys(knowledgeIndex.sections),
    hrefFor,
    previewFor,
    domainName: (id) => getDomain(id)?.name,
  });
}

const SYSTEM_ORDER = taxonomy.domains.map((d) => d.id);

function systemForArticleSlug(slug: string | undefined) {
  const sysId = slug ? knowledgeIndex.articles[slug]?.system : undefined;
  const sysName = sysId ? getDomain(sysId)?.name : undefined;
  return sysId && sysName ? { systemId: sysId, systemName: sysName } : {};
}

type FavoriteTab = "questions" | "knowledge" | "tables" | "notes";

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
  const auth = await getCurrentUserStatus();
  if (auth.status === "unauthenticated") return <LoginRequired title="收藏本" />;
  if (auth.status === "unavailable") {
    return (
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
        <Card as="div" className="flex-1">
          <PageHeader title="收藏本" className="mb-4" />
          <FavoriteLoadError kind="question" authUnavailable />
        </Card>
      </main>
    );
  }
  const user = auth.user;
  const searchParams = await props.searchParams;
  const rawTab = typeof searchParams.tab === "string" ? searchParams.tab : undefined;
  const requested = typeof searchParams.subject === "string" ? searchParams.subject : null;
  const open = await canUseAnyNotes();
  // 關閉時仍檢查本人是否已有舊筆記（單次輕量 D1 摘要查詢），有舊筆記就顯示唯讀分頁讓使用者查看、匯出或刪除（R6-03）。
  const existing = !open ? await getNoteUsage().catch(() => undefined) : undefined;
  const notesEnabled = open || Boolean(existing?.ok);
  const activeTab = notesEnabled && rawTab === "notes" ? "notes" : parseFavoriteTab(rawTab);

  const [index, devMode, knowledgeRes, tableRes, tableIndex, allTables] = await Promise.all([
    loadNotebookIndex("favorites"),
    getDevMode(),
    getKnowledgeFavorites(),
    getTableFavorites(),
    activeTab === "tables" ? loadKnowledgeTableIndex() : Promise.resolve(null),
    activeTab === "tables" ? getAllTables() : Promise.resolve(null),
  ]);
  const questionsOk = !index.favoritesFailed;
  const knowledgeOk = knowledgeRes.ok;
  const tableOk = tableRes.ok;
  const knowledgeRows = knowledgeRes.items;
  const tableRows = tableRes.items;
  const pdfTitleById = new Map((allTables ?? []).map((t) => [t.id, t.title]));
  const { subjects, countsBySubject, totals } = index;
  const chapterFavLookup: NonNullable<KnowledgeFavoriteLookup["chapters"]> = {};
  if (activeTab === "knowledge" && knowledgeOk) {
    const subjectNameById = new Map(subjects.map((s) => [s.id, s.name]));
    for (const [id, ch] of index.chapterById) {
      chapterFavLookup[chapterFavoriteTarget(id)] = {
        chapterId: id,
        title: `${ch.chapter_no} ${ch.title}`,
        subjectId: ch.subject_id,
        subjectName: subjectNameById.get(ch.subject_id) ?? "",
        href: `/chapters/${id}`,
      };
    }
    for (const { target } of knowledgeRows) {
      const section = await resolveChapterSection(target);
      if (!section) continue;
      const chapter = chapterFavLookup[chapterFavoriteTarget(section.chapterId)];
      if (chapter) chapterFavLookup[target] = {
        ...chapter, title: chapter.title + "・" + section.title, href: section.href,
      };
    }
  }
  const groupedKnowledge = activeTab === "knowledge" && knowledgeOk
    ? groupKnowledgeFavorites(knowledgeRows, chapterFavLookup)
    : { chapters: [], groups: [], missing: [] };

  // 供用戶端依 useFavorites() 即時更新各科小計（不新增任何資料庫查詢）
  const questionIdsBySubject: Record<string, string[]> = {};
  if (activeTab === "questions") {
    for (const m of index.metas) {
      const sid = subjectIdOf(m, index.chapterById);
      (questionIdsBySubject[sid] ??= []).push(m.id);
    }
  }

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
  const scopeQuery = subjectId
    ? `source=favorites&subject=${encodeURIComponent(subjectId)}`
    : "";

  const tabs: { key: FavoriteTab; label: string; count: React.ReactNode }[] = [
    { key: "questions", label: "題目", count: <FavoriteCount kind="question" initialCount={questionsOk ? totals.favorites : null} /> },
    { key: "knowledge", label: "知識頁", count: <FavoriteCount kind="knowledge" initialCount={knowledgeOk ? knowledgeRows.length : null} /> },
    { key: "tables", label: "表格", count: <FavoriteCount kind="table" initialCount={tableOk ? tableRows.length : null} /> },
  ];
  if (notesEnabled) tabs.push({ key: "notes", label: "筆記", count: null });

  const nonActiveFailedKinds: FavoriteKind[] = [
    ...(!questionsOk && activeTab !== "questions" ? (["question"] as const) : []),
    ...(!knowledgeOk && activeTab !== "knowledge" ? (["knowledge"] as const) : []),
    ...(!tableOk && activeTab !== "tables" ? (["table"] as const) : []),
  ];

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader title="收藏本" className="mb-4" />
        {/* 37-1／A09／B16：只以本次查詢成功的類別對齊全站快取，失敗類別傳 undefined 保留先前快取 */}
        <FavoritesSnapshotSync
          userId={user.id}
          ids={questionsOk ? [...index.dateById.keys()] : undefined}
          knowledge={knowledgeOk ? knowledgeRows.map((r) => r.target) : undefined}
          tables={tableOk ? tableRows.map((r) => r.table_id) : undefined}
          errors={{
            question: !questionsOk,
            knowledge: !knowledgeOk,
            table: !tableOk,
          }}
        />
        <PartialFavoritesWarning failedKinds={nonActiveFailedKinds} />

        <FavoritesTabShell
          label="收藏本分頁"
          idPrefix="favorites-tab"
          activeTab={activeTab}
          tabs={tabs.map((t) => ({
            value: t.key,
            href: tabHref(t.key),
            label: (
              <>
                {t.label} <span className="ml-1 text-meta font-normal tabular-nums">{t.count}</span>
              </>
            ),
          }))}
        >
          {activeTab === "notes" ? (
            <BookSection source={searchParams.noteSource} existing={existing} subjects={subjects} subject={requested} page={Number(searchParams.g)} />
          ) : activeTab === "tables" ? (
            !tableOk ? (
              <FavoriteLoadError kind="table" />
            ) : (
              <>
                <p className="mb-4 text-meta text-ink-muted">
                  收藏常用的比較表與知識庫表格，方便隨時回來複習。手機可在比較表頁或知識頁「放大閱讀」中按星號收藏。
                </p>
                <TableFavoriteList
                  systemOrder={SYSTEM_ORDER}
                  items={tableRows.map(({ table_id }) => {
                    const kbTable = tableIndex?.[table_id] ?? null;
                    return {
                      id: table_id,
                      table: resolveTableFavorite(table_id, kbTable, pdfTitleById),
                      ...systemForArticleSlug(kbTable?.articleSlug),
                    };
                  })}
                />
              </>
            )
          ) : activeTab === "knowledge" ? (
            !knowledgeOk ? (
              <FavoriteLoadError kind="knowledge" />
            ) : (
              <KnowledgeFavoriteList
                chapters={groupedKnowledge.chapters}
                groups={groupedKnowledge.groups}
                missing={groupedKnowledge.missing}
                systemOrder={SYSTEM_ORDER}
              />
            )
          ) : !questionsOk ? (
            <FavoriteLoadError kind="question" />
          ) : !subjectId ? (
            <EmptyState
              icon={Star}
              title="還沒有收藏的題目"
              action={
                <LinkButton href="/quiz" variant="primary">
                  去刷題
                </LinkButton>
              }
            >
              在任何題目右上角按星號就能收藏
            </EmptyState>
          ) : (
            <FavoritesQuestionSection
              subjects={subjects}
              questionIdsBySubject={questionIdsBySubject}
              subjectId={subjectId}
              subjectName={subjectName}
              subjectGroupId={subject ? subjectGroup(subject) : undefined}
              groups={groups}
              reviewHref={`/quiz/review?${scopeQuery}`}
              exportHref={`/print/questions?${scopeQuery}`}
              userId={user.id}
              devMode={devMode}
            />
          )}
        </FavoritesTabShell>
      </Card>
    </main>
  );
}
