import { staticSource } from "@/lib/content/static-source";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, ChevronRight } from "lucide-react";
import { Badge, Card, EmptyState, LinkButton, Notice } from "@/components/ui/primitives";
import {
  chapterPreviewHref,
  getChapterReadingAccess,
  resolveChapterReadingRoute,
} from "@/lib/chapter-reading/access";
import { ChapterMap } from "@/components/reading/ChapterMap";
import { TopicHashOpener } from "@/components/reading/ReadingControls";
import { numberTopics } from "@/lib/topic-number";
import { TopicSection } from "@/components/reading/TopicSection";
import { ViewControls } from "@/components/reading/ViewControls";
import { ChapterReader } from "@/components/reading/ChapterReader";
import { previewScope, readChunk, readDraft, scopeQuery } from "@/lib/chapter-reading/preview";
import { ChapterPosition, RestoreOnBack } from "@/components/reading/RestoreOnBack";
import {
  getChapterTrend,
  getCurrentUser,
  getDiseaseTagsForQuestions,
  getOtherChaptersForQuestions,
  getQuestionsByIds,
  getQuestionsByTopicIds,
  getTableChapterCounts,
  getTablesForQuestions,
  getTopics,
} from "@/lib/data";
import { selectChapterTables } from "@/lib/table-placement";
import { TableModalLink } from "@/components/tables/TableModalLink";
import { buildChapterContent, hasContent } from "@/lib/topic-tree";
import { getDevMode } from "@/lib/dev-mode";
import { SUBJECT_DISPLAY_NAMES, subjectGroup } from "@/lib/subject-groups";
import { parseViewMode } from "@/lib/view-mode";
import { isFiltering, matchesSitting, sittingsOf } from "@/lib/sitting-filter";
import { isScopeNarrowerThan, resolveSittingFilter } from "@/lib/global-scope";
import { getGlobalScope } from "@/lib/global-scope-server";
import { SittingFilterBar } from "@/components/reading/SittingFilterBar";
import { ChapterActionsProvider, CrossChapterToggle, ExportChapterPdf, StartChapterQuiz } from "@/components/reading/ChapterActions";
import { SchoolPlanChapterBadge } from "@/components/plan/SchoolPlanMarkers";
import { crossIdsByTopic } from "@/lib/cross-placement";
import { chapterCountText, scopeChapterCountText } from "@/lib/question-sets";
import type { Question } from "@/lib/types";
import { chapterMapFor, topicKnowledgeFor } from "@/lib/knowledge/chapter-map";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";

export async function generateMetadata(props: PageProps<"/chapters/[chapterId]">): Promise<Metadata> {
  const { chapterId } = await props.params;
  const chapterIdNum = Number(chapterId);
  if (!Number.isInteger(chapterIdNum)) notFound();
  const chapter = await staticSource.getChapter(chapterIdNum);
  if (!chapter) notFound();
  const [subject, counts] = await Promise.all([
    staticSource.getSubject(chapter.subject_id),
    staticSource.getAllChapterQuestionCounts(),
  ]);
  const label = `${subject ? `${subject.name} ` : ""}${chapter.chapter_no} ${chapter.title}`;
  const count = counts.get(chapter.id) ?? 0;
  return {
    title: label,
    description: `${label}：歷年 ${count} 題、考點總覽與相關知識頁`,
    alternates: { canonical: `/chapters/${chapter.id}` },
  };
}

export default async function ChapterPage(props: PageProps<"/chapters/[chapterId]">) {
  const [{ chapterId }, searchParams] = await Promise.all([
    props.params,
    props.searchParams,
  ]);
  const chapterIdNum = Number(chapterId);
  if (!Number.isInteger(chapterIdNum)) notFound();

  const chapter = await staticSource.getChapter(chapterIdNum);
  if (!chapter) notFound();

  // 側邊欄(科目切換 + Ch 列表 + 節點樹)在 chapters/layout.tsx 與 @tree slot，
  // 這一頁只負責右欄內容，所以不再查 subjects / siblingChapters / 章節計數。
  // 存取判定集中在 getChapterReadingAccess（同請求與 @tree 共用快取；無 devmode cookie 不查 admins 表）。
  const [subject, readingAccess] = await Promise.all([
    staticSource.getSubject(chapter.subject_id),
    getChapterReadingAccess(chapterIdNum),
  ]);
  const routeDecision = resolveChapterReadingRoute(readingAccess, searchParams);
  const mapData = chapterMapFor(chapter.full_title);
  const group = subject ? subjectGroup(subject) : undefined;

  if (routeDecision.mode === "dev_preview_ready" && routeDecision.disablePersonalWrites) {
    const scope = await previewScope(chapterIdNum, searchParams);
    const first = scope && await readChunk(scope.manifest, scope.manifest.sections[0].group);
    if (scope && first) {
      const { manifest, filter, sittings, globalScope, source } = scope;
      const groups = manifest.sections.filter(s => !s.parent);
      const main = groups.flatMap(s => s.main).length;
      const cross = groups.flatMap(s => s.cross).length;
      const query = scopeQuery(filter);
      return <div data-group={group}>
        <ChapterReader key={manifest.sourceDigest + query} manifest={manifest} first={first}
          title={chapter.chapter_no + " " + chapter.title} query={query}>
          <SittingFilterBar sittings={sittings} shown={main + cross}
            label={chapterCountText(main, cross) + " · " + ({ all: "全部歷年", global: "跟隨全域", url: "指定梯次" })[source]}
            effectiveFrom={filter.from} effectiveTo={filter.to} hasGlobalScope={!!globalScope}
            isNarrowed={isScopeNarrowerThan(filter, sittings)} />
        </ChapterReader>
      </div>;
    }
  }

  if (routeDecision.isPreviewActive) {
    return (
      <div
        data-group={group}
        data-chapter-reading-preview="empty"
        className="min-w-0 space-y-6"
      >
        <div className="space-y-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="flex min-w-0 items-center gap-2 text-hero font-bold text-subj-deep">
              <BookOpen className="shrink-0 text-subj-accent" />
              {chapter.chapter_no} {chapter.title}
            </h1>
            <Badge tone="warning">DEV 預覽・不記錄</Badge>
          </div>
          {subject && (
            <p className="text-ui text-ink-muted">
              科目・
              <Link href={`/subjects/${encodeURIComponent(chapter.subject_id)}`} className="hover:text-subj-deep">
                <span className="hidden @4xl:inline">{SUBJECT_DISPLAY_NAMES[subject.id] ?? subject.name}</span>
                <span className="@4xl:hidden">{subject.name}</span>
              </Link>
            </p>
          )}
        </div>

        <Notice tone="warning">
          管理者 DEV 預看模式（狀態：未打包・不記錄）。此畫面不讀取草稿，也不寫入續讀、作答、收藏、筆記、留言或 AI
        </Notice>

        <Card padding="none">
          <EmptyState
            icon={BookOpen}
            title="尚無預覽稿"
            action={
              <>
                {mapData && (
                  <LinkButton href={`/chapters/${chapter.id}?view=map&legacy=1`} variant="gray">
                    看考點總覽
                  </LinkButton>
                )}
                <LinkButton href={`/chapters/${chapter.id}?view=quiz`} variant="soft">
                  看考題
                </LinkButton>
              </>
            }
          >
            本章尚未打包可預看的章節閱讀稿，請返回既有考點或題目檢視
          </EmptyState>
        </Card>
      </div>
    );
  }

  const [topics, chapterTrend, user, devMode, globalScope] = await Promise.all([
    getTopics(chapterIdNum),
    getChapterTrend(chapterIdNum),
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
  // 比較表整章查一次，往下傳給每個主題（單題各自保留）；匯總區依章節相關度篩選，排除零星單題外章表
  const questionIds = [...questions, ...crossQuestions].map((q) => q.id);
  const [tablesByQuestion, tableChapterCounts, otherChaptersByQuestion, diseaseTagsByQuestion] = await Promise.all([
    getTablesForQuestions(questionIds),
    getTableChapterCounts(),
    // 「其他章節」= question_chapters 扣掉當前這一章
    getOtherChaptersForQuestions(questionIds, chapterIdNum),
    getDiseaseTagsForQuestions(questionIds),
  ]);
  const chapterTables = selectChapterTables(tablesByQuestion, chapterIdNum, tableChapterCounts);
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
  const content = buildChapterContent(topics, shownQuestions, crossByTopic);
  // 小節編號(一、(一)…)跟左側目錄一致：用沒篩梯次的整章樹編，篩選後編號不跳動
  const fullCross = new Map<number, Question[]>();
  for (const [topicId, ids] of crossIdMap) {
    const list = ids.flatMap((id) => (crossById.has(id) && !mainIds.has(id) ? [crossById.get(id)!] : []));
    if (list.length) fullCross.set(topicId, list);
  }
  const prune = (nodes: typeof content.tree): typeof content.tree =>
    nodes.filter(hasContent).map((n) => ({ ...n, children: prune(n.children) }));
  const topicNumbers = numberTopics(prune(buildChapterContent(topics, questions, fullCross).tree), (n) => n.topic.id);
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

  const topicKnowledge = topicKnowledgeFor(chapter.full_title);
  const defaultView = mapData?.fullyCovered ? "map" : "quiz";
  const view = searchParams.reveal === "1" && !searchParams.view ? "quiz" : parseViewMode(
    typeof searchParams.view === "string" ? searchParams.view : undefined,
    defaultView,
  );
  const reveal = searchParams.reveal === "1";
  const origin = view === "quiz" && readingAccess.hasPreviewArtifact && typeof searchParams.readFrom === "string"
    ? (await readDraft(chapter.id))?.sections.find(s => String(s.topicId) === searchParams.readFrom)
    : undefined;

  return (
    <RestoreOnBack
      key={`${chapterId}|${view}|${reveal}|${sittingFilter.from}|${sittingFilter.to}`}
      path={`/chapters/${chapterId}`}
      data-group={group}
      data-legacy-chapter={chapterId}
      className="min-w-0"
    >
      {subject && <ChapterPosition subjectId={subject.id} chapterId={chapter.id} label={`${subject.name} ${chapter.chapter_no} ${chapter.title}`} />}
      {origin && <a className="mb-4 inline-flex text-ui font-semibold text-subj-deep hover:underline"
        href={`/chapters/${chapter.id}?view=map&${scopeQuery(sittingFilter)}#${origin.id}-questions`}>← 回到{origin.title}</a>}
      <ChapterActionsProvider
        chapterId={chapter.id}
        hasMain={questions.length > 0}
        crossCount={crossQuestions.length}
        from={sittingFilter.from}
        to={sittingFilter.to}
      >
        {/* 桌機在標題右側，手機分到檢視切換與閱讀工具兩列。 */}
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2">
          {/* 學校考試標記（◎期中考）在章標題右側（批次 27d）：目錄欄的章名下拉鈕不再放 */}
          <div className="col-span-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 sm:col-span-1">
            <h1 className="flex min-w-0 items-center gap-2 text-hero font-bold text-subj-deep">
              <BookOpen className="shrink-0 text-subj-accent" />
              {chapter.chapter_no} {chapter.title}
            </h1>
            <SchoolPlanChapterBadge chapterId={chapter.id} />
          </div>
          {subject && (
            <p className="col-span-2 -mt-1.5 text-ui text-ink-muted sm:col-span-1 sm:row-start-2">
              科目・
              <Link href={`/subjects/${encodeURIComponent(chapter.subject_id)}`} className="hover:text-subj-deep">
                {/* 全名從科目資料取（SUBJECT_DISPLAY_NAMES）；目錄展開或窄螢幕、內容區被壓縮時才用縮寫 */}
                <span className="hidden @4xl:inline">{SUBJECT_DISPLAY_NAMES[subject.id] ?? subject.name}</span>
                <span className="@4xl:hidden">{subject.name}</span>
              </Link>
            </p>
          )}
          <div className="col-start-2 row-span-2 row-start-1 hidden flex-wrap items-center gap-3 justify-self-end md:flex">
            <CrossChapterToggle />
            <StartChapterQuiz />
          </div>
        </div>

        <div className="mb-6">
          <ViewControls
            view={view}
            reveal={reveal}
            defaultView={defaultView}
            mobileAction={<StartChapterQuiz />}
            trailing={
              <>
                <ExportChapterPdf />
                {readingAccess.canShowPreviewEntry && (
                  <LinkButton
                    href={chapterPreviewHref(chapter.id)}
                    variant="soft"
                    icon={BookOpen}
                    title="管理者 DEV 預看本章閱讀稿（不記錄任何操作）"
                  >
                    預看本章
                  </LinkButton>
                )}
              </>
            }
          >
            <div className="contents md:hidden"><CrossChapterToggle /></div>
            <TopicHashOpener />
          </ViewControls>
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
        <ChapterMap chapterId={chapter.id} data={mapData} topics={topics} trend={chapterTrend} />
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
          userId={user?.id ?? null}
          tablesByQuestion={tablesByQuestion}
          otherChaptersByQuestion={otherChaptersByQuestion}
          diseaseTagsByQuestion={diseaseTagsByQuestion}
          knowledgeByQuestion={knowledgeByQuestion}
          topicKnowledge={topicKnowledge}
          devMode={devMode}
        />
      ))}

      {chapterTables.length > 0 && (
        <details id="chapter-comparison-tables" data-topic open className="group mb-6">
          <summary className="-mx-2 flex cursor-pointer list-none items-center gap-2 rounded-btn border-b border-card-border px-2 py-2 transition-colors hover:bg-surface-hover/60">
            <ChevronRight
              size={16}
              className="shrink-0 text-muted transition-transform group-open:rotate-90"
            />
            <span className="min-w-0 flex-1 text-title font-bold text-subj-deep">本章相關比較表</span>
            <span className="shrink-0 whitespace-nowrap text-meta text-ink-muted">{chapterTables.length} 張</span>
          </summary>
          <div className="mt-2 ml-2 grid gap-2 border-l border-card-border pl-4 transition-colors md:grid-cols-2 hover:border-subj-mid">
            {chapterTables.map((t) => (
              <TableModalLink key={t.id} tableId={t.id} title={t.title} variant="card" />
            ))}
          </div>
        </details>
      )}

      {visibleTopics.length === 0 &&
        chapterTables.length === 0 &&
        questions.length + crossQuestions.length === 0 && (
        <p className="text-ui text-ink-muted">這個章節還沒有題目。</p>
      )}
    </RestoreOnBack>
  );
}
