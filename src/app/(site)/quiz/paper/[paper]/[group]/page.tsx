import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { PaperAttemptButton } from "@/components/plan/PaperAttemptDialog";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { answeredIds } from "@/lib/answer-state";
import { requireUser } from "@/lib/auth";
import { getAnswerData, getQuestionsByIds } from "@/lib/data";
import { getDevMode } from "@/lib/dev-mode";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import {
  examPaperBrowseHref,
  isExamGroupId,
  paperFullQuizHref,
  paperKeyFromSittingGroup,
  paperUnansweredQuizHref,
  questionIdsForPaper,
} from "@/lib/plans";
import { questionCountText } from "@/lib/question-sets";
import { getServerQuizIndex } from "@/lib/quiz-index-server";
import { safeDecodeURIComponent } from "@/lib/routes";
import { isValidSittingKey, sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS } from "@/lib/subject-groups";

export async function generateMetadata(
  props: PageProps<"/quiz/paper/[paper]/[group]">,
): Promise<Metadata> {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const paper = safeDecodeURIComponent(params.paper);
  const group = safeDecodeURIComponent(params.group);
  if (!paper || !group || !isValidSittingKey(paper) || !isExamGroupId(group)) {
    return { title: "單卷練習" };
  }
  const label = `${sittingLabel(paper)} ${EXAM_GROUP_LABELS[group]}`;
  if (searchParams.all === "1") {
    return { title: `${label} 整卷一般作答` };
  }
  return {
    title: `${label} 未作答題`,
    description: `練習 ${label} 尚未作答的護理師國考歷屆試題與詳解`,
  };
}

/**
 * 單卷練習：整卷一般作答（all=1）或只做還沒做的題（預設）。
 * 從 quiz-index 取原卷題號，再沿用 ChapterQuizRunner 的記錄流程。
 */
export default async function PaperQuizPage(
  props: PageProps<"/quiz/paper/[paper]/[group]">,
) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const paper = safeDecodeURIComponent(params.paper);
  const group = safeDecodeURIComponent(params.group);
  if (!paper || !group || !isValidSittingKey(paper) || !isExamGroupId(group)) notFound();

  const fullPaper = searchParams.all === "1";
  const selfPath = fullPaper ? paperFullQuizHref(paper, group) : paperUnansweredQuizHref(paper, group);
  const user = await requireUser(selfPath);

  const [quizIndex, answerData, devMode] = await Promise.all([
    getServerQuizIndex(),
    fullPaper ? null : getAnswerData(),
    getDevMode(),
  ]);
  if (!quizIndex) notFound();

  const allPaperIds = questionIdsForPaper(quizIndex, paper, group);
  if (allPaperIds.length === 0) notFound();

  const answered = new Set(answerData ? answeredIds(answerData.states) : []);
  const questionIds = fullPaper ? allPaperIds : allPaperIds.filter((id) => !answered.has(id));
  const paperTitle = `${sittingLabel(paper)} ${EXAM_GROUP_LABELS[group]}`;

  if (questionIds.length === 0) {
    return (
      <main data-group={group} className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Card padding="none">
          <EmptyState
            icon={CheckCircle2}
            title="這一卷都做完了"
            action={
              <>
                <LinkButton href="/plan" variant="gray" size="lg">
                  回目標頁
                </LinkButton>
                <PaperAttemptButton
                  sitting={paper}
                  group={group}
                  total={allPaperIds.length}
                  answered={allPaperIds.length}
                  isLoggedIn
                  variant="primary"
                />
              </>
            }
          >
            {paperTitle} 共 {questionCountText("S9", allPaperIds.length)}都已經作答過了，可以再寫一次整卷或做仿真國考
          </EmptyState>
        </Card>
      </main>
    );
  }

  const fetched = await getQuestionsByIds(questionIds);
  const byId = new Map(fetched.map((q) => [q.id, q]));
  // 依 quiz-index 原始題號順序排列。
  const orderedQuestions = questionIds
    .map((id) => byId.get(id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  if (orderedQuestions.length === 0) notFound();

  return (
    <main data-group={group} className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <ChapterQuizRunner
        key={fullPaper ? "full" : "unanswered"}
        scopeLabel={`${paperTitle}・${fullPaper ? "整卷" : "還沒做的"} ${questionCountText("S9", orderedQuestions.length)}`}
        questions={orderedQuestions}
        knowledgeByQuestion={knowledgeForQuestions(orderedQuestions.map((q) => q.id))}
        isLoggedIn={!!user}
        userId={user.id}
        devMode={devMode}
        hideTimer={fullPaper}
        reviewHref={fullPaper ? examPaperBrowseHref(paper, group) : "/plan"}
        reviewLabel={fullPaper ? "回考卷" : "回目標頁"}
        recentActivity={{ kind: "paper", paper: paperKeyFromSittingGroup(paper, group) }}
      />
    </main>
  );
}
