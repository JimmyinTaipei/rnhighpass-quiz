import type { Metadata } from "next";
import Link from "next/link";
import { TitleBack } from "@/components/shell/TitleBack";
import { notFound } from "next/navigation";
import { BookOpen, ChevronRight } from "lucide-react";
import { NoteCard } from "@/components/notes/NoteCard";
import { ChapterMap } from "@/components/reading/ChapterMap";
import { TopicHashOpener } from "@/components/reading/ReadingControls";
import { numberTopics } from "@/lib/topic-number";
import { TopicSection } from "@/components/reading/TopicSection";
import { ViewControls } from "@/components/reading/ViewControls";
import {
  dedupeTables,
  getCardsByChapter,
  getChapter,
  getCurrentUser,
  getDiseaseTagsForQuestions,
  getOtherChaptersForQuestions,
  getQuestionsByIds,
  getQuestionsByTopicIds,
  getSubject,
  getTablesForQuestions,
  getTopics,
} from "@/lib/data";
import { TableModalLink } from "@/components/tables/TableModalLink";
import { buildChapterContent, hasContent } from "@/lib/topic-tree";
import { getDevMode } from "@/lib/dev-mode";
import { subjectGroup } from "@/lib/subject-groups";
import { parseViewMode } from "@/lib/view-mode";
import { isFiltering, matchesSitting, sittingsOf } from "@/lib/sitting-filter";
import { isScopeNarrowerThan, resolveSittingFilter } from "@/lib/global-scope";
import { getGlobalScope } from "@/lib/global-scope-server";
import { SittingFilterBar } from "@/components/reading/SittingFilterBar";
import { ChapterActionsProvider, ExportChapterPdf, StartChapterQuiz } from "@/components/reading/ChapterActions";
import { crossIdsByTopic } from "@/lib/cross-placement";
import { chapterCountText, scopeChapterCountText } from "@/lib/question-sets";
import type { Question } from "@/lib/types";
import { chapterMapFor } from "@/lib/knowledge/chapter-map";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";

export async function generateMetadata(props: PageProps<"/chapters/[chapterId]">): Promise<Metadata> {
  const { chapterId } = await props.params;
  const chapterIdNum = Number(chapterId);
  if (!Number.isInteger(chapterIdNum)) return { title: "章節" };
  const chapter = await getChapter(chapterIdNum);
  if (!chapter) return { title: "章節" };
  const subject = await getSubject(chapter.subject_id);
  const label = `${subject ? `${subject.name} ` : ""}${chapter.chapter_no} ${chapter.title}`;
  return {
    title: label,
    description: `${label}護理國考考點地圖與歷屆題目整理`,
  };
}

export default async function ChapterPage(props: PageProps<"/chapters/[chapterId]">) {
  const [{ chapterId }, searchParams] = await Promise.all([
    props.params,
    props.searchParams,
  ]);
  const chapterIdNum = Number(chapterId);
  if (!Number.isInteger(chapterIdNum)) notFound();

  const chapter = await getChapter(chapterIdNum);
  if (!chapter) notFound();

  // 側邊欄(科目切換 + Ch 列表 + 節點樹)在 chapters/layout.tsx 與 @tree slot，
  // 這一頁只負責右欄內容，所以不再查 subjects / siblingChapters / 章節計數。
  const [subject, topics, cards, user, devMode, globalScope] = await Promise.all([
    getSubject(chapter.subject_id),
    getTopics(chapterIdNum),
    getCardsByChapter(chapterIdNum),
    getCurrentUser(),
    getDevMode(),
    getGlobalScope(),
  ]);

  // 跨章收錄題(規格 A 的 S3)：收在本章哪一節由建置期資料決定，題目本身另外查
  const crossIdMap = crossIdsByTopic(chapter.full_title, topics);
  const [questions, crossPool] = await Promise.all([
    getQuestionsByTopicIds(topics.map((t) => t.id)),
    getQuestionsByIds([...crossIdMap.values()].flat()),
  ]);
  const crossById = new Map(crossPool.map((q) => [q.id, q]));
  const mainIds = new Set(questions.map((q) => q.id));
  const crossQuestions: Question[] = [...new Map(
    [...crossIdMap.values()].flat().flatMap((id) => {
      const q = crossById.get(id);
      return q && !mainIds.has(id) ? [[id, q] as const] : [];
    }),
  ).values()];
  // 比較表整章查一次，往下傳給每個主題；匯總區則是把它去重攤平
  const questionIds = [...questions, ...crossQuestions].map((q) => q.id);
  const [tablesByQuestion, otherChaptersByQuestion, diseaseTagsByQuestion] = await Promise.all([
    getTablesForQuestions(questionIds),
    // 「其他章節」= question_chapters 扣掉當前這一章
    getOtherChaptersForQuestions(questionIds, chapterIdNum),
    getDiseaseTagsForQuestions(questionIds),
  ]);
  const chapterTables = dedupeTables(tablesByQuestion);
  const knowledgeByQuestion = knowledgeForQuestions(questionIds);
  const { filter: sittingFilter } = resolveSittingFilter(searchParams, globalScope);
  const allChapterSittings = sittingsOf([...questions, ...crossQuestions]);
  const isNarrowed = isScopeNarrowerThan(sittingFilter, allChapterSittings);
  const inRange = (q: Question) => !isFiltering(sittingFilter) || matchesSitting(q, sittingFilter);
  const shownQuestions = questions.filter(inRange);
  const shownCross = crossQuestions.filter(inRange);
  const crossByTopic = new Map<number, Question[]>();
  for (const [topicId, ids] of crossIdMap) {
    const list = ids.flatMap((id) => {
      const q = crossById.get(id);
      return q && !mainIds.has(id) && inRange(q) ? [q] : [];
    });
    if (list.length) crossByTopic.set(topicId, list);
  }
  const content = buildChapterContent(chapter, topics, shownQuestions, cards, crossByTopic);
  // 小節編號(一、(一)…)跟左側目錄一致：用沒篩梯次的整章樹編，篩選後編號不跳動
  const fullCross = new Map<number, Question[]>();
  for (const [topicId, ids] of crossIdMap) {
    const list = ids.flatMap((id) => (crossById.has(id) && !mainIds.has(id) ? [crossById.get(id)!] : []));
    if (list.length) fullCross.set(topicId, list);
  }
  const prune = (nodes: typeof content.tree): typeof content.tree =>
    nodes.filter(hasContent).map((n) => ({ ...n, children: prune(n.children) }));
  const topicNumbers = numberTopics(prune(buildChapterContent(chapter, topics, questions, cards, fullCross).tree), (n) => n.topic.id);
  // 頁首：主章 47 題・跨章收錄 103 題；套用梯次範圍時顯示範圍內／歷年兩個數字
  const countLabel = isNarrowed
    ? scopeChapterCountText(
        shownQuestions.length,
        questions.length,
        shownCross.length,
        crossQuestions.length,
      )
    : chapterCountText(questions.length, crossQuestions.length);
  const visibleTopics = content.tree.filter(hasContent);

  const mapData = chapterMapFor(chapter.full_title);
  const defaultView = mapData?.fullyCovered ? "map" : "quiz";
  const view = parseViewMode(
    typeof searchParams.view === "string" ? searchParams.view : undefined,
    defaultView,
  );
  const reveal = searchParams.reveal === "1";
  const group = subject ? subjectGroup(subject) : undefined;

  return (
    <div data-group={group} className="min-w-0">
      <ChapterActionsProvider
        chapterId={chapter.id}
        hasMain={questions.length > 0}
        crossCount={crossQuestions.length}
        from={sittingFilter.from}
        to={sittingFilter.to}
      >
        {/* 測驗在標題同一行右側(2026-12-04：刷題、測驗一律在右上角) */}
        {/* 2026-12-05：返回改成標題左邊的 ←（後醫樣式），路徑列改成標題下一行的科目名 */}
        <div className="mb-4 flex items-start gap-2">
          <TitleBack className="mt-1" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
              <h1 className="flex min-w-0 items-center gap-2 text-hero font-bold text-subj-deep">
                <BookOpen className="shrink-0 text-subj-accent" />
                {chapter.chapter_no} {chapter.title}
              </h1>
              <StartChapterQuiz />
            </div>
            {subject && (
              <p className="mt-0.5 text-ui text-ink-muted">
                <Link href={`/subjects/${encodeURIComponent(chapter.subject_id)}`} className="hover:text-subj-deep">
                  {subject.name}
                </Link>
              </p>
            )}
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-2">
          <ViewControls view={view} reveal={reveal} defaultView={defaultView} />
          {/* 全部展開／收合在左側目錄標題的 ⌃⌄；這裡只負責帶 #topic-… 進來時打開目標 */}
          <TopicHashOpener />
          <ExportChapterPdf />
        </div>
      </ChapterActionsProvider>

      {view !== "map" && questions.length + crossQuestions.length > 0 && (
        <SittingFilterBar
          sittings={allChapterSittings}
          shown={shownQuestions.length + shownCross.length}
          label={countLabel}
          effectiveFrom={sittingFilter.from}
          effectiveTo={sittingFilter.to}
          hasGlobalScope={globalScope !== null}
          isNarrowed={isNarrowed}
        />
      )}

      {view === "map" && mapData && (
        <ChapterMap chapterId={chapter.id} data={mapData} topics={topics} />
      )}

      {view !== "map" && visibleTopics.map((node) => (
        <TopicSection
          key={node.topic.id}
          node={node}
          depth={0}
          numbers={topicNumbers}
          view={view}
          reveal={reveal}
          isLoggedIn={!!user}
          tablesByQuestion={tablesByQuestion}
          otherChaptersByQuestion={otherChaptersByQuestion}
          diseaseTagsByQuestion={diseaseTagsByQuestion}
          knowledgeByQuestion={knowledgeByQuestion}
          devMode={devMode}
        />
      ))}

      {chapterTables.length > 0 && (
        <details data-topic className="group mb-6">
          <summary className="-mx-2 flex cursor-pointer list-none items-center gap-2 rounded-btn border-b border-card-border px-2 py-2 transition-colors hover:bg-surface-hover/60">
            <ChevronRight
              size={16}
              className="shrink-0 text-muted transition-transform group-open:rotate-90"
            />
            <span className="text-title font-bold text-subj-deep">本章相關比較表</span>
            <span className="text-meta text-ink-muted">{chapterTables.length} 張</span>
          </summary>
          <div className="mt-2 ml-2 grid gap-2 border-l border-card-border pl-4 transition-colors md:grid-cols-2 hover:border-subj-mid">
            {chapterTables.map((t) => (
              <TableModalLink key={t.id} tableId={t.id} title={t.title} variant="card" />
            ))}
          </div>
        </details>
      )}

      {/* 比對不到主題的筆記卡掛在章節層，確保不會有卡片憑空消失 */}
      {view !== "map" && content.orphanCards.length > 0 && (
        <details data-topic className="group mb-6">
          <summary className="-mx-2 flex cursor-pointer list-none items-center gap-2 rounded-btn border-b border-card-border px-2 py-2 transition-colors hover:bg-surface-hover/60">
            <ChevronRight
              size={16}
              className="shrink-0 text-muted transition-transform group-open:rotate-90"
            />
            <span className="text-title font-bold text-subj-deep">其他筆記</span>
            <span className="text-meta text-ink-muted">
              {content.orphanCards.length} 筆記
            </span>
          </summary>
          <div className="mt-2 ml-2 border-l border-card-border pl-4 transition-colors hover:border-subj-mid">
            {content.orphanCards.map((c) => (
              <NoteCard key={c.node_id} card={c} />
            ))}
          </div>
        </details>
      )}

      {visibleTopics.length === 0 &&
        content.orphanCards.length === 0 &&
        chapterTables.length === 0 &&
        questions.length + crossQuestions.length === 0 && (
        <p className="text-ui text-ink-muted">這個章節還沒有題目或筆記。</p>
      )}
    </div>
  );
}
