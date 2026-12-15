import type { Metadata } from "next";
import Link from "next/link";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { getCurrentUser, getAnswerData, getQuestionsByIds } from "@/lib/data";
import { shuffled } from "@/lib/quiz-utils";
import { LoginRequired } from "@/components/auth/LoginRequired";
import { getDevMode } from "@/lib/dev-mode";
import { parseNotebookSource, reviewFilter, reviewReturnHref, UNCATEGORIZED } from "@/lib/notebook";
import { currentMistakeIds } from "@/lib/answer-state";
import { idsForSubject, loadNotebookIndex, loadReviewSchedule } from "@/lib/notebook-data";
import { subjectGroup } from "@/lib/subject-groups";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";

export async function generateMetadata(props: PageProps<"/quiz/review">): Promise<Metadata> {
  const sp = await props.searchParams;
  if (sp.source === "due") {
    return { title: "今日複習", description: "依間隔複習排程練習今日到期錯題，強化長期記憶" };
  }
  if (sp.source === "favorites") {
    return { title: "重做收藏題", description: "重做已收藏的護理師國考歷屆試題與詳解" };
  }
  return { title: "重做錯題", description: "集中重做答錯過的護理師國考歷屆試題並檢視詳解" };
}

/** 今日複習一次最多出幾題(逾期最久的先出)，做完還有就再按一次 */
const DUE_LIMIT = 50;

/**
 * 重做某一科的錯題或收藏。題目清單在 server 端依登入者身分重新計算，
 * 依來源、科目與篩選條件取得允許重做的題目，再與選取清單取交集。
 * source=due 是間隔複習的「今日複習」：跨科目，題目由作答紀錄排程(lib/spaced-review.ts)。
 */
export default async function ReviewPage(props: PageProps<"/quiz/review">) {
  const searchParams = await props.searchParams;
  const backHref = reviewReturnHref(searchParams);
  if (searchParams.source === "due") return <DueReview backHref={backHref} />;
  const source = parseNotebookSource(
    typeof searchParams.source === "string" ? searchParams.source : undefined,
  );
  const subjectId = typeof searchParams.subject === "string" ? searchParams.subject : "";
  const rawIds = typeof searchParams.ids === "string" ? searchParams.ids : "";
  const requestedIds = rawIds
    ? [...new Set(rawIds.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 100)
    : null;
  const user = await getCurrentUser();
  if (!user) return <LoginRequired />;

  const [index, devMode] = await Promise.all([loadNotebookIndex(source), getDevMode()]);
  const matches = reviewFilter(searchParams);
  const subjectIds = (subjectId ? idsForSubject(index, subjectId) : []).filter(
    id => source !== "mistakes" || matches(index.marksById.get(id) ?? 0, index.history.get(id)?.wrongCount ?? 0),
  );
  const allowedIds = new Set(subjectIds);
  const ids = requestedIds ? requestedIds.filter((id) => allowedIds.has(id)) : subjectIds;
  // 重做時打亂題目順序，避免照著清單順序背答案
  const questions = shuffled(await getQuestionsByIds(ids));

  const subject = index.subjects.find((s) => s.id === subjectId);
  const subjectName = subjectId === UNCATEGORIZED ? "未分類" : (subject?.name ?? "");
  const isFavorites = source === "favorites";
  const backLabel = isFavorites ? "回收藏本" : "回錯題管理";
  const scopePrefix = requestedIds
    ? isFavorites
      ? "重做選取的收藏題"
      : "重做選取的錯題"
    : isFavorites
      ? "重做收藏題"
      : "重做錯題";

  return (
    <main
      data-group={subject ? subjectGroup(subject) : undefined}
      className="mx-auto w-full max-w-4xl flex-1 px-4 py-8"
    >
      {questions.length === 0 ? (
        <div>
          <h1 className="mb-2 text-display font-bold text-subj-deep">沒有可以重做的題目</h1>
          <p className="mb-4 text-sm text-muted">這一科目前沒有{isFavorites ? "收藏" : "錯題"}。</p>
          <Link
            replace href={backHref}
            className="rounded-btn bg-subj-deep px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90"
          >
            {backLabel}
          </Link>
        </div>
      ) : (
        <ChapterQuizRunner
          scopeLabel={`${scopePrefix} / ${subjectName}・${questions.length} 題`}
          questions={questions}
          knowledgeByQuestion={knowledgeForQuestions(questions.map((q) => q.id))}
          isLoggedIn={!!user}
          userId={user.id}
          devMode={devMode}
          reviewHref={backHref}
          reviewLabel={backLabel}
          mode={isFavorites ? "quiz" : "mistakes"}
          priorMistakeIds={(() => {
            const set = new Set(index.mistakeIds);
            return questions.map((q) => q.id).filter((id) => set.has(id));
          })()}
          priorWrongCounts={Object.fromEntries(
            questions.flatMap((q) => {
              const wc = index.history.get(q.id)?.wrongCount ?? 0;
              return wc > 0 ? [[q.id, wc]] : [];
            }),
          )}
        />
      )}
    </main>
  );
}

async function DueReview({ backHref }: { backHref: string }) {
  const backLabel = backHref === "/" ? "回首頁" : "回錯題管理";
  const user = await getCurrentUser();
  if (!user) return <LoginRequired />;
  const [schedule, devMode, answerData] = await Promise.all([
    loadReviewSchedule(),
    getDevMode(),
    getAnswerData(),
  ]);
  const ids = schedule.due.slice(0, DUE_LIMIT).map((i) => i.questionId);
  const questions = shuffled(await getQuestionsByIds(ids));
  const wrongCountById = new Map(answerData.states.map((s) => [s.questionId, s.wrongCount]));
  const priorMistakeSet = new Set(currentMistakeIds(answerData.states));
  const priorMistakeIds = questions.map((q) => q.id).filter((id) => priorMistakeSet.has(id));

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      {questions.length === 0 ? (
        <div>
          <h1 className="mb-2 text-display font-bold text-strong">今天的複習都做完了</h1>
          <p className="mb-4 text-sm text-muted">
            {schedule.upcoming[0] ? `明天有 ${schedule.upcoming[0]} 題要複習。` : "錯題會依記憶間隔自動排進來。"}
          </p>
          <Link replace href={backHref} className="rounded-btn bg-deep px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90">
            {backLabel}
          </Link>
        </div>
      ) : (
        <ChapterQuizRunner
          scopeLabel={`今日複習・${questions.length} 題${schedule.due.length > DUE_LIMIT ? `（共 ${schedule.due.length} 題到期）` : ""}`}
          questions={questions}
          knowledgeByQuestion={knowledgeForQuestions(questions.map((q) => q.id))}
          isLoggedIn={!!user}
          userId={user.id}
          devMode={devMode}
          reviewHref={backHref}
          reviewLabel={backLabel}
          mode="review"
          priorMistakeIds={priorMistakeIds}
          priorWrongCounts={Object.fromEntries(
            questions.flatMap((q) => {
              const wc = wrongCountById.get(q.id) ?? 0;
              return wc > 0 ? [[q.id, wc]] : [];
            }),
          )}
        />
      )}
    </main>
  );
}
