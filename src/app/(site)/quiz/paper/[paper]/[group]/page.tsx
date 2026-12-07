import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { answeredIds } from "@/lib/answer-state";
import { requireUser } from "@/lib/auth";
import { getAnswerData, getQuestionsByIds } from "@/lib/data";
import { getDevMode } from "@/lib/dev-mode";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import {
  isExamGroupId,
  mockExamPaperHref,
  paperKeyFromSittingGroup,
  questionIdsForPaper,
} from "@/lib/plans";
import { getServerQuizIndex } from "@/lib/quiz-index-server";
import { safeDecodeURIComponent } from "@/lib/routes";
import { isValidSittingKey, sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS } from "@/lib/subject-groups";

export async function generateMetadata(
  props: PageProps<"/quiz/paper/[paper]/[group]">,
): Promise<Metadata> {
  const params = await props.params;
  const paper = safeDecodeURIComponent(params.paper);
  const group = safeDecodeURIComponent(params.group);
  if (!paper || !group || !isValidSittingKey(paper) || !isExamGroupId(group)) {
    return { title: "單卷練習" };
  }
  const label = `${sittingLabel(paper)} ${EXAM_GROUP_LABELS[group]}`;
  return {
    title: `${label} 未作答題`,
    description: `練習 ${label} 尚未作答的護理師國考歷屆試題與詳解`,
  };
}

/**
 * 考卷方格「只做還沒做的題」與「繼續」入口（D-3）：
 * - 路徑參數 paper 使用 quiz-index 梯次鍵（如 115-3、106-2m），group 使用五考科代碼（BM/FA/MS/OP/PC）
 * - server 端從 public/quiz-index.json 取出該卷全部題號，扣掉 getAnswerData() 已作答題號後
 *   交給既有 getQuestionsByIds 與 <ChapterQuizRunner />，不新增題目查詢、不改作答流程
 */
export default async function PaperUnansweredQuizPage(
  props: PageProps<"/quiz/paper/[paper]/[group]">,
) {
  const params = await props.params;
  const paper = safeDecodeURIComponent(params.paper);
  const group = safeDecodeURIComponent(params.group);
  if (!paper || !group || !isValidSittingKey(paper) || !isExamGroupId(group)) notFound();

  const selfPath = `/quiz/paper/${encodeURIComponent(paper)}/${encodeURIComponent(group)}`;
  const user = await requireUser(selfPath);

  const [quizIndex, answerData, devMode] = await Promise.all([
    getServerQuizIndex(),
    getAnswerData(),
    getDevMode(),
  ]);
  if (!quizIndex) notFound();

  const allPaperIds = questionIdsForPaper(quizIndex, paper, group);
  if (allPaperIds.length === 0) notFound();

  const answered = new Set(answeredIds(answerData.states));
  const unansweredIds = allPaperIds.filter((id) => !answered.has(id));
  const paperTitle = `${sittingLabel(paper)} ${EXAM_GROUP_LABELS[group]}`;

  if (unansweredIds.length === 0) {
    return (
      <main data-group={group} className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Card padding="none">
          <EmptyState
            icon={CheckCircle2}
            title="這一卷都做完了"
            action={
              <>
                <LinkButton href={mockExamPaperHref(paper, group)} variant="primary" size="lg">
                  整卷模擬
                </LinkButton>
                <LinkButton href="/plan" variant="gray" size="lg">
                  回目標頁
                </LinkButton>
              </>
            }
          >
            {paperTitle} 共 {allPaperIds.length} 題都已經作答過了，可以改做整卷模擬或回目標頁看其他考卷
          </EmptyState>
        </Card>
      </main>
    );
  }

  const fetched = await getQuestionsByIds(unansweredIds);
  const byId = new Map(fetched.map((q) => [q.id, q]));
  // 依 quiz-index 原始題號順序排列，避免 .in() 回傳順序不固定
  const orderedQuestions = unansweredIds
    .map((id) => byId.get(id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  if (orderedQuestions.length === 0) notFound();

  return (
    <main data-group={group} className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <ChapterQuizRunner
        scopeLabel={`${paperTitle}・還沒做的 ${orderedQuestions.length} 題`}
        questions={orderedQuestions}
        knowledgeByQuestion={knowledgeForQuestions(orderedQuestions.map((q) => q.id))}
        isLoggedIn={!!user}
        userId={user.id}
        devMode={devMode}
        reviewHref="/plan"
        reviewLabel="回目標頁"
        recentActivity={{ kind: "paper", paper: paperKeyFromSittingGroup(paper, group) }}
      />
    </main>
  );
}
