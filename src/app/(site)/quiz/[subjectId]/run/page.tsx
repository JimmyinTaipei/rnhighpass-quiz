import Link from "next/link";
import { notFound } from "next/navigation";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { ResumableQuizLoader } from "@/components/quiz/ResumableQuizLoader";
import {
  getCurrentUser,
  getChapters,
  getQuestionsForScope,
  getSubject,
  getAnswerData,
  yearToSittingBounds,
} from "@/lib/data";
import { LoginRequired } from "@/components/auth/LoginRequired";
import { answeredIds, currentMistakeIds, EMPTY_ANSWER_DATA, everWrongIds } from "@/lib/answer-state";
import { getDevMode } from "@/lib/dev-mode";
import { subjectGroup } from "@/lib/subject-groups";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import { buttonClass } from "@/components/ui/primitives";
import { getServerQuizIndex } from "@/lib/quiz-index-server";
import { buildCustomResumeScopeKey } from "@/lib/quiz-resume";
import { safeDecodeURIComponent } from "@/lib/routes";
import { matchesSitting, parseSittingFilter } from "@/lib/sitting-filter";

export default async function QuizRunPage(props: PageProps<"/quiz/[subjectId]/run">) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const subjectId = safeDecodeURIComponent(params.subjectId);
  if (subjectId === null) notFound();
  const user = await getCurrentUser();
  if (!user) return <LoginRequired />;

  const subject = await getSubject(subjectId);
  if (!subject) notFound();

  const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

  // 章節 id 全部驗證過才用：只保留真的屬於這一科的，避免從 URL 帶別科的章節進來
  const ownChapters = await getChapters(subjectId);
  const ownIds = new Set(ownChapters.map((c) => c.id));
  const chapterIds = (str(searchParams.chapters) ?? "")
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && ownIds.has(n));

  if (chapterIds.length === 0) notFound();

  // 梯次區間 from=114-2&to=115-2(補考 106-2m)；舊連結的 from=110&to=115(只有年)照舊換成整年
  const fromYear = Number(str(searchParams.from));
  const toYear = Number(str(searchParams.to));
  const sitting = parseSittingFilter(searchParams);
  const bounds =
    sitting.from || sitting.to
      ? { sittingKeys: sitting }
      : Number.isFinite(fromYear) && Number.isFinite(toYear)
        ? yearToSittingBounds(fromYear, toYear)
        : {};
  const count = Number(str(searchParams.count));
  const order = str(searchParams.order) === "original" ? "original" : "random";
  // 題目來源：all 全部 / new 沒做過 / wrong 曾答錯(任何一次答錯都算)
  const poolParam = str(searchParams.pool);
  const pool = poolParam === "new" || poolParam === "wrong" ? poolParam : "all";
  const resumeParam = str(searchParams.resume)?.trim() ?? "";

  const selfQuery = new URLSearchParams();
  selfQuery.set("chapters", chapterIds.join(","));
  const rawFrom = str(searchParams.from);
  const rawTo = str(searchParams.to);
  if (rawFrom) selfQuery.set("from", rawFrom);
  if (rawTo) selfQuery.set("to", rawTo);
  if (str(searchParams.count)) selfQuery.set("count", str(searchParams.count)!);
  if (str(searchParams.order)) selfQuery.set("order", str(searchParams.order)!);
  if (str(searchParams.pool)) selfQuery.set("pool", str(searchParams.pool)!);
  const baseHref = `/quiz/${params.subjectId}/run?${selfQuery}`;

  const singleChapter =
    chapterIds.length === 1 ? ownChapters.find((c) => c.id === chapterIds[0]) : undefined;
  const resumeLabel = singleChapter
    ? `${subject.name} ${singleChapter.chapter_no} ${singleChapter.title}`.trim()
    : `${subject.name} ${chapterIds.length} 章刷題`;
  const resumeSession = {
    kind: "custom" as const,
    label: resumeLabel,
    baseHref,
    scopeKey: buildCustomResumeScopeKey({
      subjectId: subject.id,
      chapterIds,
      from: sitting.from ?? (Number.isFinite(fromYear) ? String(fromYear) : null),
      to: sitting.to ?? (Number.isFinite(toYear) ? String(toYear) : null),
      count: Number.isFinite(count) ? count : null,
      order,
      pool,
    }),
  };

  // D2 / UT-0：明確續答（?resume=）在「沒有符合條件」判斷與重新抽樣之前先處理，
  // 僅用靜態 quiz-index 驗證章節與梯次範圍（0 新增 Supabase 查詢），再依已保存題號取回原組。
  if (resumeParam) {
    const [devMode, quizIndex] = await Promise.all([getDevMode(), getServerQuizIndex()]);
    const chapterSet = new Set(chapterIds);
    const allowedQuestionIds: string[] = [];
    if (quizIndex) {
      for (const rows of Object.values(quizIndex.subjects)) {
        for (const [qid, cid, sittingIdx] of rows) {
          if (!chapterSet.has(cid)) continue;
          const sk = quizIndex.sittings[sittingIdx];
          if (!sk) continue;
          const isMakeup = sk.endsWith("m");
          const examSitting = isMakeup ? sk.slice(0, -1) : sk;
          if ("sittingFrom" in bounds && bounds.sittingFrom && examSitting < bounds.sittingFrom) continue;
          if ("sittingTo" in bounds && bounds.sittingTo && examSitting > bounds.sittingTo) continue;
          if (
            "sittingKeys" in bounds &&
            bounds.sittingKeys &&
            !matchesSitting({ exam_sitting: examSitting, is_makeup: isMakeup }, bounds.sittingKeys)
          ) {
            continue;
          }
          allowedQuestionIds.push(qid);
        }
      }
    }
    return (
      <main
        data-group={subjectGroup(subject)}
        className="mx-auto w-full max-w-3xl flex-1 px-4 py-8"
      >
        <ResumableQuizLoader
          resumeId={resumeParam}
          userId={user.id}
          resumeSession={resumeSession}
          allowedQuestionIds={allowedQuestionIds}
          scopeLabel={
            singleChapter
              ? `${subject.name} / ${singleChapter.chapter_no} ${singleChapter.title}`
              : undefined
          }
          scopeLabelPrefix={!singleChapter ? `${subject.name} / ${chapterIds.length} 章` : undefined}
          devMode={devMode}
          reviewHref={`/quiz/${params.subjectId}`}
          reviewLabel="回到刷題設定"
        />
      </main>
    );
  }

  const [devMode, history] = await Promise.all([
    getDevMode(),
    pool === "all" ? Promise.resolve(EMPTY_ANSWER_DATA) : getAnswerData(),
  ]);
  const answered = new Set(answeredIds(history.states));
  const wrong = new Set(everWrongIds(history.states));
  const questions = await getQuestionsForScope({
    chapterIds,
    ...bounds,
    limit: Number.isFinite(count) ? count : undefined,
    order,
    include:
      pool === "new" ? (id) => !answered.has(id) : pool === "wrong" ? (id) => wrong.has(id) : undefined,
  });
  const allPoolHref = (() => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) {
      if (typeof v === "string" && k !== "pool" && k !== "resume" && k !== "q") p.set(k, v);
    }
    return `/quiz/${params.subjectId}/run?${p}`;
  })();

  const scopeLabel = singleChapter
    ? `${subject.name} / ${singleChapter.chapter_no} ${singleChapter.title}`
    : `${subject.name} / ${chapterIds.length} 章・${questions.length} 題`;

  return (
    <main
      data-group={subjectGroup(subject)}
      className="mx-auto w-full max-w-3xl flex-1 px-4 py-8"
    >
      {questions.length === 0 ? (
        <div>
          <h1 className="mb-2 text-display font-bold text-subj-deep">沒有符合條件的題目</h1>
          <p className="mb-4 text-sm text-muted">
            {pool === "new"
              ? "這個範圍的題目你都做過了。"
              : pool === "wrong"
                ? "這個範圍裡沒有你答錯過的題目。"
                : "這個年份區間內，所選章節沒有題目。試著放寬年份或多選幾章。"}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/quiz/${params.subjectId}`} className={buttonClass({ variant: "gray", size: "lg" })}>
              回到刷題設定
            </Link>
            {pool !== "all" && (
              <Link href={allPoolHref} className={buttonClass({ variant: "subject", size: "lg" })}>
                改出全部題目
              </Link>
            )}
          </div>
        </div>
      ) : (
        <ChapterQuizRunner
          scopeLabel={scopeLabel}
          questions={questions}
          knowledgeByQuestion={knowledgeForQuestions(questions.map((q) => q.id))}
          isLoggedIn={!!user}
          userId={user.id}
          devMode={devMode}
          reviewHref={`/quiz/${params.subjectId}`}
          reviewLabel="回到刷題設定"
          resumeSession={resumeSession}
          priorMistakeIds={
            pool === "wrong"
              ? (() => {
                  const set = new Set(currentMistakeIds(history.states));
                  return questions.map((q) => q.id).filter((id) => set.has(id));
                })()
              : undefined
          }
        />
      )}
    </main>
  );
}
