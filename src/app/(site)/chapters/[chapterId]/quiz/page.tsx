import { notFound } from "next/navigation";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import {
  getChapter,
  getQuestionsByIds,
  getQuestionsByTopicIds,
  getSubject,
  getTopics,
} from "@/lib/data";
import { requireUser } from "@/lib/auth";
import { getDevMode } from "@/lib/dev-mode";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import { crossIdsByTopic } from "@/lib/cross-placement";
import { resolveSittingFilter, scopeRangeLabel } from "@/lib/global-scope";
import { getGlobalScope } from "@/lib/global-scope-server";
import { isFiltering, matchesSitting, parseSittingFilter, sittingsOf } from "@/lib/sitting-filter";

export default async function ChapterQuizPage(
  props: PageProps<"/chapters/[chapterId]/quiz">,
) {
  const [{ chapterId }, searchParams] = await Promise.all([props.params, props.searchParams]);
  // ?topic=<id>:只練某一節(考點總覽的「練這節」)，含它底下的子段落
  const topicParam = typeof searchParams.topic === "string" ? Number(searchParams.topic) : null;
  // ?xchap=1:含跨章收錄題(章節頁勾「含跨章收錄」)；預設只有主章題(規格 A 第六節)
  const withCross = searchParams.xchap === "1";
  const urlFilter = parseSittingFilter(searchParams);
  const selfQuery = new URLSearchParams();
  if (topicParam) selfQuery.set("topic", String(topicParam));
  if (withCross) selfQuery.set("xchap", "1");
  if (urlFilter.from) selfQuery.set("from", urlFilter.from);
  if (urlFilter.to) selfQuery.set("to", urlFilter.to);
  const user = await requireUser(`/chapters/${chapterId}/quiz${selfQuery.size ? `?${selfQuery}` : ""}`);
  const chapterIdNum = Number(chapterId);
  if (!Number.isInteger(chapterIdNum)) notFound();

  const chapter = await getChapter(chapterIdNum);
  if (!chapter) notFound();

  const [subject, topics, devMode, globalScope] = await Promise.all([
    getSubject(chapter.subject_id),
    getTopics(chapterIdNum),
    getDevMode(),
    getGlobalScope(),
  ]);
  const { filter: sittingFilter } = resolveSittingFilter(searchParams, globalScope);

  const scopeTopic = topicParam ? topics.find((t) => t.id === topicParam) : undefined;
  const scopeTopics = scopeTopic
    ? topics.filter((t) => t.id === scopeTopic.id || t.parent_topic_id === scopeTopic.id)
    : topics;
  const crossIds = withCross ? crossIdsByTopic(chapter.full_title, scopeTopics) : new Map<number, string[]>();
  const [questions, crossPool] = await Promise.all([
    getQuestionsByTopicIds(scopeTopics.map((t) => t.id)),
    getQuestionsByIds([...crossIds.values()].flat()),
  ]);
  const crossById = new Map(crossPool.map((q) => [q.id, q]));
  const byTopic = new Map<number, typeof questions>();
  for (const q of questions) {
    if (q.topic_id == null) continue;
    const list = byTopic.get(q.topic_id) ?? [];
    list.push(q);
    byTopic.set(q.topic_id, list);
  }
  // 每節先主章題、再跨章收錄題；同一題只出一次
  const seen = new Set<string>();
  const allOrderedQuestions = scopeTopics
    .flatMap((t) => [
      ...(byTopic.get(t.id) ?? []),
      ...(crossIds.get(t.id) ?? []).flatMap((id) => crossById.get(id) ?? []),
    ])
    .filter((q) => !seen.has(q.id) && (seen.add(q.id), true));

  if (allOrderedQuestions.length === 0) notFound();

  const orderedQuestions = isFiltering(sittingFilter)
    ? allOrderedQuestions.filter((q) => matchesSitting(q, sittingFilter))
    : allOrderedQuestions;

  const reviewHref = `/chapters/${chapter.id}${scopeTopic ? `#topic-${scopeTopic.id}` : ""}`;

  if (orderedQuestions.length === 0) {
    const allSittings = sittingsOf(allOrderedQuestions);
    const allQs = new URLSearchParams();
    if (topicParam) allQs.set("topic", String(topicParam));
    if (withCross) allQs.set("xchap", "1");
    if (globalScope && allSittings.length > 0) {
      allQs.set("from", allSittings[0]);
      allQs.set("to", allSittings[allSittings.length - 1]);
    }
    const showAllHref = `/chapters/${chapter.id}/quiz${allQs.size ? `?${allQs}` : ""}`;
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Card padding="none">
          <EmptyState
            title="這個範圍沒有題目"
            action={
              <>
                <LinkButton href={showAllHref} variant="primary" size="lg">
                  看全部
                </LinkButton>
                <LinkButton href={reviewHref} variant="gray" size="lg">
                  回到本章
                </LinkButton>
              </>
            }
          >
            目前範圍（{scopeRangeLabel(sittingFilter)}）沒有符合的題目，可以改看全部歷年共{" "}
            {allOrderedQuestions.length} 題
          </EmptyState>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <ChapterQuizRunner
        scopeLabel={`${subject?.name ?? ""} / ${chapter.chapter_no} ${chapter.title}${
          scopeTopic ? ` / ${scopeTopic.heading_text}` : ""
        }${withCross ? "（含跨章收錄）" : ""}`}
        questions={orderedQuestions}
        knowledgeByQuestion={knowledgeForQuestions(orderedQuestions.map((q) => q.id))}
        isLoggedIn={!!user}
        devMode={devMode}
        reviewHref={reviewHref}
        reviewLabel="回到本章"
      />
    </main>
  );
}
