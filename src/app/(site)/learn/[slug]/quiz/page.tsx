import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { getAnswerData, getQuestionsByIds } from "@/lib/data";
import { currentMistakeIds } from "@/lib/notebook";
import { getDevMode } from "@/lib/dev-mode";
import { knowledgeIndex } from "@/lib/knowledge";
import { examStatsFor, knowledgeForQuestions } from "@/lib/knowledge/exam";
import { shuffled } from "@/lib/quiz-utils";
import { resolveSittingFilter, scopeRangeLabel } from "@/lib/global-scope";
import { getGlobalScope } from "@/lib/global-scope-server";
import { isFiltering, matchesSittingId, parseSittingFilter, sittingKeyFromId } from "@/lib/sitting-filter";

export async function generateMetadata(props: PageProps<"/learn/[slug]/quiz">): Promise<Metadata> {
  const { slug } = await props.params;
  const a = knowledgeIndex.articles[slug];
  return {
    title: a ? `練習：${a.title}` : "知識庫",
    description: a
      ? `練習與知識頁〈${a.title}〉相關的護理師國考歷屆試題與詳解`
      : "練習護理師國考知識庫相關歷屆試題",
  };
}

/**
 * 知識頁的「練相關題」。題目範圍是建置時算好的相關題號(article-questions.json)，
 * ?pool=wrong 只出這篇裡目前還在錯題本的題目(錯題本不套用全域範圍)；其餘依「網址 from/to ＞ 全域範圍 ＞ 全部」篩題。
 */
export default async function KnowledgeQuizPage(props: PageProps<"/learn/[slug]/quiz">) {
  const [{ slug }, sp] = await Promise.all([props.params, props.searchParams]);
  const article = knowledgeIndex.articles[slug];
  if (!article) notFound();
  const wrongOnly = sp.pool === "wrong";
  const urlFilter = parseSittingFilter(sp);
  const selfQuery = new URLSearchParams();
  if (wrongOnly) selfQuery.set("pool", "wrong");
  if (!wrongOnly && urlFilter.from) selfQuery.set("from", urlFilter.from);
  if (!wrongOnly && urlFilter.to) selfQuery.set("to", urlFilter.to);
  const user = await requireUser(`/learn/${slug}/quiz${selfQuery.size ? `?${selfQuery}` : ""}`);

  const stats = examStatsFor(slug);
  const allIds = stats?.ids ?? [];
  const globalScope = wrongOnly ? null : await getGlobalScope();
  const { filter: sittingFilter } = wrongOnly
    ? { filter: { from: null, to: null } }
    : resolveSittingFilter(sp, globalScope);

  let ids = allIds;
  if (wrongOnly) {
    const mistakes = new Set(currentMistakeIds((await getAnswerData()).states));
    ids = ids.filter((id) => mistakes.has(id));
  } else if (isFiltering(sittingFilter)) {
    ids = ids.filter((id) => matchesSittingId(id, sittingFilter));
  }

  const [devMode, list] = await Promise.all([getDevMode(), getQuestionsByIds(ids)]);
  // 打亂順序，避免照著題號順序背答案
  const questions = shuffled(list);
  const backHref = `/learn/${slug}`;

  const emptyByScope = !wrongOnly && allIds.length > 0 && isFiltering(sittingFilter);
  let showAllHref = `/learn/${slug}/quiz`;
  if (emptyByScope && globalScope) {
    const allKeys = [...new Set(allIds.map(sittingKeyFromId).filter((k): k is string => !!k))].sort();
    if (allKeys.length > 0) {
      const qs = new URLSearchParams({ from: allKeys[0], to: allKeys[allKeys.length - 1] });
      showAllHref = `/learn/${slug}/quiz?${qs}`;
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      {questions.length === 0 ? (
        <Card padding="none">
          <EmptyState
            title={
              emptyByScope
                ? "這個範圍沒有題目"
                : wrongOnly
                  ? "這篇已經沒有錯題了"
                  : "這個主題還沒有相關考題"
            }
            action={
              emptyByScope ? (
                <>
                  <LinkButton href={showAllHref} variant="primary" size="lg">
                    看全部
                  </LinkButton>
                  <LinkButton href={backHref} variant="gray" size="lg">
                    回到知識頁
                  </LinkButton>
                </>
              ) : (
                <LinkButton href={backHref} variant="primary" size="lg">
                  回到知識頁
                </LinkButton>
              )
            }
          >
            {emptyByScope
              ? `「${article.title}」在目前範圍（${scopeRangeLabel(sittingFilter)}）沒有相關考題，可以改看全部歷年共 ${allIds.length} 題`
              : wrongOnly
                ? `「${article.title}」的相關題目你都已經答對，可以練全部相關題複習`
                : `分章題本裡還沒有直接考「${article.title}」的題目`}
          </EmptyState>
        </Card>
      ) : (
        <ChapterQuizRunner
          scopeLabel={`${article.title}${wrongOnly ? "・錯題" : ""}・${questions.length} 題`}
          questions={questions}
          knowledgeByQuestion={knowledgeForQuestions(
            questions.map((q) => q.id),
            slug,
          )}
          isLoggedIn={!!user}
          userId={user.id}
          devMode={devMode}
          reviewHref={backHref}
          reviewLabel="回到知識頁"
          mode="knowledge"
        />
      )}
    </main>
  );
}
