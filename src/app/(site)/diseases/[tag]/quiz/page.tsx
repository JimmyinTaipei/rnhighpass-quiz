import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { LoginRequired } from "@/components/auth/LoginRequired";
import { getDevMode } from "@/lib/dev-mode";
import { answerStatusMap } from "@/lib/answer-state";
import { diseaseEmptyText, diseaseQuestionSets, diseaseShow } from "@/lib/disease-filter";
import { getCurrentUser, getAnswerData, getQuestionsByDiseaseTag } from "@/lib/data";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import { resolveSittingFilter, scopeRangeLabel } from "@/lib/global-scope";
import { getGlobalScope } from "@/lib/global-scope-server";
import { parseSittingFilter, sittingsOf } from "@/lib/sitting-filter";
import { safeDecodeURIComponent } from "@/lib/routes";
import { shuffled } from "@/lib/quiz-utils";

export async function generateMetadata(props: PageProps<"/diseases/[tag]/quiz">): Promise<Metadata> {
  const { tag: rawTag } = await props.params;
  const tag = safeDecodeURIComponent(rawTag);
  return {
    title: tag ? `練習：${tag}` : "疾病練習",
    description: tag ? `練習「${tag}」相關的護理師國考歷屆試題與詳解` : "練習護理師國考疾病相關歷屆試題",
  };
}

/**
 * 疾病頁的「前往刷題」（批次 21c）：用這個疾病標籤的題目開一輪練習，作答流程沿用 ChapterQuizRunner。
 * 範圍：網址 from/to ＞ 全域範圍 ＞ 全部歷年（同章節測驗、知識頁練習）。
 */
export default async function DiseaseQuizPage(props: PageProps<"/diseases/[tag]/quiz">) {
  const [{ tag: rawTag }, sp] = await Promise.all([props.params, props.searchParams]);
  const tag = safeDecodeURIComponent(rawTag);
  if (tag === null) notFound();
  const urlFilter = parseSittingFilter(sp);
  const selfQuery = new URLSearchParams();
  if (urlFilter.from) selfQuery.set("from", urlFilter.from);
  if (urlFilter.to) selfQuery.set("to", urlFilter.to);
  const show = diseaseShow(sp.show);
  if (show !== "all") selfQuery.set("show", show);
  const selfHref = `/diseases/${encodeURIComponent(tag)}/quiz${selfQuery.size ? `?${selfQuery}` : ""}`;
  const user = await getCurrentUser();
  if (!user && show !== "all") return <LoginRequired />;

  const [all, globalScope, devMode] = await Promise.all([
    getQuestionsByDiseaseTag(tag),
    getGlobalScope(),
    getDevMode(),
  ]);
  if (all.length === 0) notFound();
  const { filter: sittingFilter } = resolveSittingFilter(sp, globalScope);
  const statuses = show === "all" ? {} : answerStatusMap((await getAnswerData()).states, all.map((q) => q.id));
  const sets = diseaseQuestionSets(all, sittingFilter, statuses);
  const scoped = sets[show];
  const path = `/diseases/${encodeURIComponent(tag)}`;
  const backHref = selfQuery.size ? `${path}?${selfQuery}` : path;

  if (scoped.length === 0) {
    const sittings = sittingsOf(all);
    const showAll = new URLSearchParams(selfQuery);
    showAll.delete("show");
    if (!sets.all.length) {
      showAll.set("from", sittings[0]);
      showAll.set("to", sittings[sittings.length - 1]);
    }
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Card padding="none">
          <EmptyState
            title={show === "all" ? "這個範圍沒有題目" : diseaseEmptyText[show]}
            action={
              <>
                <LinkButton href={backHref} variant="gray" size="lg">
                  回到疾病頁
                </LinkButton>
                <LinkButton href={`${path}/quiz${showAll.size ? `?${showAll}` : ""}`} variant="primary" size="lg">
                  看全部
                </LinkButton>
              </>
            }
          >
            {sets.all.length
              ? `可以改看「${tag}」在目前範圍的全部 ${sets.all.length} 題`
              : `「${tag}」在目前範圍（${scopeRangeLabel(sittingFilter)}）沒有題目，可以改看全部歷年共 ${all.length} 題`}
          </EmptyState>
        </Card>
      </main>
    );
  }

  // 打亂順序，避免照著題號順序背答案（同知識頁練習）
  const questions = shuffled(scoped);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <ChapterQuizRunner
        scopeLabel={`疾病 / ${tag}・${questions.length} 題`}
        questions={questions}
        knowledgeByQuestion={knowledgeForQuestions(questions.map((q) => q.id))}
        isLoggedIn={!!user}
        userId={user?.id ?? null}
        devMode={devMode}
        reviewHref={backHref}
        reviewLabel="回到疾病頁"
        recentActivity={{ kind: "chapter", label: `疾病 ${tag}`, href: selfHref }}
      />
    </main>
  );
}
