import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Play } from "lucide-react";
import { PaperAttemptButton } from "@/components/plan/PaperAttemptDialog";
import { PagedQuestionList, TrackedQuestionCard } from "@/components/quiz/PagedQuestionList";
import { ViewControls } from "@/components/reading/ViewControls";
import { CountLabel, PageHeader } from "@/components/ui/page";
import { LinkButton } from "@/components/ui/primitives";
import { answerStatusMap, answeredIds } from "@/lib/answer-state";
import {
  getAnswerData,
  getCurrentUser,
  getDiseaseTagsForQuestions,
  getExamPaperQuestions,
  getOtherChaptersForQuestions,
  getTablesForQuestions,
} from "@/lib/data";
import { getDevMode } from "@/lib/dev-mode";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import {
  examPaperBrowseHref,
  isExamGroupId,
  paperKeyFromSittingGroup,
  paperUnansweredQuizHref,
  resolveSittingKeyParam,
} from "@/lib/plans";
import { safeDecodeURIComponent } from "@/lib/routes";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_FULL_NAMES } from "@/lib/subject-groups";

export async function generateMetadata(
  props: PageProps<"/exams/[paper]/[group]">,
): Promise<Metadata> {
  const params = await props.params;
  const rawPaper = safeDecodeURIComponent(params.paper);
  const group = safeDecodeURIComponent(params.group);
  const sitting = rawPaper !== null ? resolveSittingKeyParam(rawPaper) : null;
  if (!sitting || !group || !isExamGroupId(group)) {
    notFound();
  }
  const paperKey = paperKeyFromSittingGroup(sitting, group);
  const items = await getExamPaperQuestions(paperKey);
  if (!items || items.length === 0) {
    notFound();
  }
  const label = `${sittingLabel(sitting)} ${EXAM_GROUP_FULL_NAMES[group]}`;
  return {
    title: `${label}｜歷年考題`,
    description: `${label}護理師國考歷年考題完整題目與詳解瀏覽`,
    alternates: { canonical: examPaperBrowseHref(sitting, group) },
  };
}

/**
 * 單張歷年考卷瀏覽頁 `/exams/[paper]/[group]`（B-1）：
 * - 資料直接讀取 S1 靜態檔 public/content-data/papers/<梯次>_<考科>.json，不查 Supabase 題目
 * - 依考卷題號順序顯示整卷，沿用章節頁題卡與「直接顯示答案」切換
 * - 不計時、不交卷；直接顯示答案與「看這一題的答案與詳解」皆不記入作答紀錄（Q4）
 * - 頁首提供「寫整卷」與「只做還沒做的題」兩個入口
 */
export default async function ExamPaperPage(props: PageProps<"/exams/[paper]/[group]">) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const rawPaper = safeDecodeURIComponent(params.paper);
  const group = safeDecodeURIComponent(params.group);
  const sitting = rawPaper !== null ? resolveSittingKeyParam(rawPaper) : null;
  if (!sitting || !group || !isExamGroupId(group)) notFound();

  const paperKey = paperKeyFromSittingGroup(sitting, group);
  const items = await getExamPaperQuestions(paperKey);
  if (!items || items.length === 0) notFound();

  const questionIds = items.map((item) => item.question.id);
  const [user, devMode, tablesByQuestion, otherChaptersByQuestion, diseaseTagsByQuestion] =
    await Promise.all([
      getCurrentUser(),
      getDevMode(),
      getTablesForQuestions(questionIds),
      getOtherChaptersForQuestions(questionIds, null),
      getDiseaseTagsForQuestions(questionIds),
    ]);

  const answerData = user ? await getAnswerData() : null;
  let answeredCount = 0;
  if (answerData) {
    const answeredSet = new Set(answeredIds(answerData.states));
    for (const qid of questionIds) {
      if (answeredSet.has(qid)) answeredCount++;
    }
  }

  const statuses = answerData ? answerStatusMap(answerData.states, questionIds) : {};
  const rawGroup = Array.isArray(searchParams.g) ? searchParams.g[0] : searchParams.g;
  const initialGroup = Number.parseInt(rawGroup ?? "1", 10) || 1;

  const knowledgeByQuestion = knowledgeForQuestions(questionIds);
  const reveal = searchParams.reveal === "1";
  const paperTitle = `${sittingLabel(sitting)} ${EXAM_GROUP_FULL_NAMES[group]}`;
  // 未登入只有「寫整卷」（仿真國考）能直接用，當主要按鈕放右邊；登入後主要是補做還沒做的題
  const attemptButton = (
    <PaperAttemptButton
      sitting={sitting}
      group={group}
      total={items.length}
      answered={answeredCount}
      isLoggedIn={Boolean(user)}
      variant={user ? "gray" : "primary"}
    />
  );

  return (
    <main data-group={group} className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <PageHeader
        title={paperTitle}
        subtitle={
          <Link href="/exams" className="hover:text-subj-deep">
            歷年考題
          </Link>
        }
        meta={
          <span className="tabular-nums">
            <CountLabel set="S9" count={items.length} />
            {user && `・已完成 ${answeredCount}／${items.length} 題`}
          </span>
        }
        actions={
          <>
            {user && attemptButton}
            <LinkButton
              href={paperUnansweredQuizHref(sitting, group)}
              prefetch={false}
              variant={user ? "primary" : "gray"}
              size="lg"
              icon={Play}
            >
              只做還沒做的題{!user && "（登入後可用）"}
            </LinkButton>
            {!user && attemptButton}
          </>
        }
      />

      <div className="mb-6">
        <ViewControls
          view="quiz"
          reveal={reveal}
          modes={["quiz"]}
          trailing={<span className="text-meta text-ink-muted">不計入作答紀錄</span>}
        />
      </div>

      {/* 題目依裝置偏好分組，網址 ?g= 記住目前組別 */}
      <PagedQuestionList
        key={String(reveal)}
        initialGroup={initialGroup}
        initialStatuses={statuses}
        showStatusLegend={!!user}
        label="考卷題目分組"
        items={items.map(({ question, images }) => ({
          id: question.id,
          node: (
            <TrackedQuestionCard
              question={question}
              images={images}
              mode="exam"
              isLoggedIn={!!user}
              userId={user?.id ?? null}
              browseMode={reveal}
              shuffleOptions={false}
              tables={tablesByQuestion.get(question.id)}
              otherChapters={otherChaptersByQuestion.get(question.id)}
              diseaseTags={diseaseTagsByQuestion.get(question.id)}
              knowledge={knowledgeByQuestion[question.id]}
              devMode={devMode}
            />
          ),
        }))}
      />
    </main>
  );
}
