import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { ResumableQuizLoader } from "@/components/quiz/ResumableQuizLoader";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { answeredIds, currentMistakeIds, EMPTY_ANSWER_DATA } from "@/lib/answer-state";
import { buildChapterResumeScopeKey } from "@/lib/quiz-resume";
import {
  getCurrentUser,
  getAnswerData,
  getChapter,
  getQuestionsByIds,
  getQuestionsByTopicIds,
  getSubject,
  getTopics,
} from "@/lib/data";
import { LoginRequired } from "@/components/auth/LoginRequired";
import { getDevMode } from "@/lib/dev-mode";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import { crossIdsByTopic } from "@/lib/cross-placement";
import { resolveSittingFilter, scopeRangeLabel } from "@/lib/global-scope";
import { getGlobalScope } from "@/lib/global-scope-server";
import { isFiltering, matchesSitting, parseSittingFilter, sittingsOf } from "@/lib/sitting-filter";

import type { Metadata } from "next";

export async function generateMetadata(
  props: PageProps<"/chapters/[chapterId]/quiz">,
): Promise<Metadata> {
  const { chapterId } = await props.params;
  const chapterIdNum = Number(chapterId);
  if (!Number.isInteger(chapterIdNum)) return { title: "章節測驗" };
  const chapter = await getChapter(chapterIdNum);
  if (!chapter) return { title: "章節測驗" };
  const subject = await getSubject(chapter.subject_id);
  const label = `${subject ? `${subject.name} ` : ""}${chapter.chapter_no} ${chapter.title}`;
  return {
    title: `測驗：${label}`,
    description: `線上練習 ${label} 的護理師國考歷屆試題與詳解`,
  };
}

export default async function ChapterQuizPage(
  props: PageProps<"/chapters/[chapterId]/quiz">,
) {
  const [{ chapterId }, searchParams] = await Promise.all([props.params, props.searchParams]);
  // ?topic=<id>:只練某一節(考點總覽的「練這節」)，含它底下的子段落
  const topicParam = typeof searchParams.topic === "string" ? Number(searchParams.topic) : null;
  // ?xchap=1:含跨章收錄題(章節頁勾「含跨章收錄」)；預設只有主章題(規格 A 第六節)
  const withCross = searchParams.xchap === "1";
  // ?unanswered=1:只出還沒做過的題（A-1 學校考試目標頁「做題」入口，做法同 /quiz/paper/[paper]/[group]）
  const unansweredOnly = searchParams.unanswered === "1";
  // ?wrong=1:只出目前錯題（最近一次答錯；A-3 目標頁「章節弱點」的「做錯題」入口）
  const wrongOnly = !unansweredOnly && searchParams.wrong === "1";
  const returnParam = typeof searchParams.return === "string" ? searchParams.return : null;
  const returnToPlan =
    returnParam === "plan" || returnParam === "plan-school" || returnParam === "plan-national";
  const urlFilter = parseSittingFilter(searchParams);
  // ?q=N:從第 N 題開始（舊書籤相容）；?resume=<roundId>:同組續答（D2 / UT-0）
  const startQ = typeof searchParams.q === "string" ? Number(searchParams.q) : NaN;
  const initialIndex = Number.isInteger(startQ) && startQ >= 1 ? startQ - 1 : 0;
  const resumeParam = typeof searchParams.resume === "string" ? searchParams.resume.trim() : "";
  const selfQuery = new URLSearchParams();
  if (topicParam) selfQuery.set("topic", String(topicParam));
  if (withCross) selfQuery.set("xchap", "1");
  if (unansweredOnly) selfQuery.set("unanswered", "1");
  if (wrongOnly) selfQuery.set("wrong", "1");
  if (returnToPlan && returnParam) selfQuery.set("return", returnParam);
  if (urlFilter.from) selfQuery.set("from", urlFilter.from);
  if (urlFilter.to) selfQuery.set("to", urlFilter.to);
  const user = await getCurrentUser();
  if (!user && (unansweredOnly || wrongOnly)) return <LoginRequired />;
  const chapterIdNum = Number(chapterId);
  if (!Number.isInteger(chapterIdNum)) notFound();

  const chapter = await getChapter(chapterIdNum);
  if (!chapter) notFound();

  const [subject, topics, devMode, globalScope, answerData] = await Promise.all([
    getSubject(chapter.subject_id),
    getTopics(chapterIdNum),
    getDevMode(),
    getGlobalScope(),
    unansweredOnly || wrongOnly ? getAnswerData() : Promise.resolve(EMPTY_ANSWER_DATA),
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

  const scopedQuestions = isFiltering(sittingFilter)
    ? allOrderedQuestions.filter((q) => matchesSitting(q, sittingFilter))
    : allOrderedQuestions;

  const reviewParams = new URLSearchParams({ view: "quiz" });
  if (sittingFilter.from) reviewParams.set("from", sittingFilter.from);
  if (sittingFilter.to) reviewParams.set("to", sittingFilter.to);
  if (withCross) reviewParams.set("xchap", "1");
  const chapterHref = `/chapters/${chapter.id}${scopeTopic ? `?${reviewParams}#topic-${scopeTopic.id}` : ""}`;
  const reviewHref =
    returnParam === "plan-national"
      ? "/plan?tab=national"
      : returnToPlan
        ? "/plan?tab=school"
        : chapterHref;
  const reviewLabel = returnToPlan ? "回目標頁" : "回到本章";

  if (scopedQuestions.length === 0) {
    const allSittings = sittingsOf(allOrderedQuestions);
    const allQs = new URLSearchParams();
    if (topicParam) allQs.set("topic", String(topicParam));
    if (withCross) allQs.set("xchap", "1");
    if (unansweredOnly) allQs.set("unanswered", "1");
    if (wrongOnly) allQs.set("wrong", "1");
    if (returnToPlan && returnParam) allQs.set("return", returnParam);
    if (globalScope && allSittings.length > 0) {
      allQs.set("from", allSittings[0]);
      allQs.set("to", allSittings[allSittings.length - 1]);
    }
    const showAllHref = `/chapters/${chapter.id}/quiz${allQs.size ? `?${allQs}` : ""}`;
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <Card padding="none">
          <EmptyState
            title="這個範圍沒有題目"
            action={
              <>
                <LinkButton href={reviewHref} variant="gray" size="lg">
                  {reviewLabel}
                </LinkButton>
                <LinkButton href={showAllHref} variant="primary" size="lg">
                  看全部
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

  const baseLabel = `${subject?.name ?? ""} / ${chapter.chapter_no} ${chapter.title}${
    scopeTopic ? ` / ${scopeTopic.heading_text}` : ""
  }${withCross ? "（含跨章收錄）" : ""}`;
  const continueLabel = `${subject?.name ?? ""} ${chapter.chapter_no} ${
    scopeTopic ? scopeTopic.heading_text : chapter.title
  }`.trim();
  const continueHref = `/chapters/${chapter.id}/quiz${selfQuery.size ? `?${selfQuery}` : ""}`;
  const resumeSession = {
    kind: "chapter" as const,
    label: continueLabel,
    baseHref: continueHref,
    scopeKey: buildChapterResumeScopeKey({
      chapterId: chapter.id,
      topicId: scopeTopic?.id ?? null,
      withCross,
      unansweredOnly,
      wrongOnly,
      from: sittingFilter.from ?? null,
      to: sittingFilter.to ?? null,
    }),
  };
  const priorWrongCounts = Object.fromEntries(
    answerData.states
      .filter((s) => s.wrongCount > 0)
      .map((s) => [s.questionId, s.wrongCount]),
  );

  // D2 / UT-0：新題池／錯題池會隨答題縮小，明確續答（?resume=）必須在「沒有符合條件」判斷前先處理，
  // 直接用本章／本節完整範圍題庫驗證並還原原組題目，絕不默默換題。
  if (resumeParam) {
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <ResumableQuizLoader
          resumeId={resumeParam}
          userId={user?.id ?? null}
          resumeSession={resumeSession}
          resumePool={scopedQuestions}
          resumeKnowledge={knowledgeForQuestions(scopedQuestions.map((q) => q.id))}
          scopeLabel={
            unansweredOnly
              ? `${baseLabel}・未做續答`
              : wrongOnly
                ? `${baseLabel}・錯題續答`
                : baseLabel
          }
          devMode={devMode}
          reviewHref={reviewHref}
          reviewLabel={reviewLabel}
          mode={wrongOnly ? "mistakes" : undefined}
          priorWrongCounts={priorWrongCounts}
        />
      </main>
    );
  }

  let orderedQuestions = scopedQuestions;
  if (unansweredOnly) {
    const answered = new Set(answeredIds(answerData.states));
    orderedQuestions = scopedQuestions.filter((q) => !answered.has(q.id));
    if (orderedQuestions.length === 0) {
      const redoQs = new URLSearchParams();
      if (topicParam) redoQs.set("topic", String(topicParam));
      if (withCross) redoQs.set("xchap", "1");
      if (returnToPlan && returnParam) redoQs.set("return", returnParam);
      if (urlFilter.from) redoQs.set("from", urlFilter.from);
      if (urlFilter.to) redoQs.set("to", urlFilter.to);
      const redoHref = `/chapters/${chapter.id}/quiz${redoQs.size ? `?${redoQs}` : ""}`;
      return (
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
          <Card padding="none">
            <EmptyState
              icon={CheckCircle2}
              title="這一章都做完了"
              action={
                <>
                  <LinkButton href={reviewHref} variant="gray" size="lg">
                    {reviewLabel}
                  </LinkButton>
                  <LinkButton href={redoHref} variant="primary" size="lg">
                    重做本章全部題目
                  </LinkButton>
                </>
              }
            >
              {chapter.chapter_no} {chapter.title} 在目前範圍內共 {scopedQuestions.length} 題都已經作答過了，可以重做全部題目或回到目標頁
            </EmptyState>
          </Card>
        </main>
      );
    }
  } else if (wrongOnly) {
    const mistakes = new Set(currentMistakeIds(answerData.states));
    orderedQuestions = scopedQuestions.filter((q) => mistakes.has(q.id));
    if (orderedQuestions.length === 0) {
      const redoQs = new URLSearchParams();
      if (topicParam) redoQs.set("topic", String(topicParam));
      if (withCross) redoQs.set("xchap", "1");
      if (returnToPlan && returnParam) redoQs.set("return", returnParam);
      if (urlFilter.from) redoQs.set("from", urlFilter.from);
      if (urlFilter.to) redoQs.set("to", urlFilter.to);
      const redoHref = `/chapters/${chapter.id}/quiz${redoQs.size ? `?${redoQs}` : ""}`;
      return (
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
          <Card padding="none">
            <EmptyState
              icon={CheckCircle2}
              title="這一章目前沒有錯題"
              action={
                <>
                  <LinkButton href={reviewHref} variant="gray" size="lg">
                    {reviewLabel}
                  </LinkButton>
                  <LinkButton href={redoHref} variant="primary" size="lg">
                    重做本章全部題目
                  </LinkButton>
                </>
              }
            >
              {chapter.chapter_no} {chapter.title} 在目前範圍內的錯題都已訂正，可以重做全部題目或回到目標頁
            </EmptyState>
          </Card>
        </main>
      );
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <ChapterQuizRunner
        scopeLabel={
          unansweredOnly
            ? `${baseLabel}・還沒做的 ${orderedQuestions.length} 題`
            : wrongOnly
              ? `${baseLabel}・錯題 ${orderedQuestions.length} 題`
              : baseLabel
        }
        questions={orderedQuestions}
        knowledgeByQuestion={knowledgeForQuestions(orderedQuestions.map((q) => q.id))}
        isLoggedIn={!!user}
        userId={user?.id ?? null}
        devMode={devMode}
        reviewHref={reviewHref}
        reviewLabel={reviewLabel}
        mode={wrongOnly ? "mistakes" : undefined}
        resumeSession={resumeSession}
        initialIndex={initialIndex}
        priorWrongCounts={priorWrongCounts}
        priorMistakeIds={
          wrongOnly ? orderedQuestions.map((q) => q.id) : undefined
        }
      />
    </main>
  );
}
