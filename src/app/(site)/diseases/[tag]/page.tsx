import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Library, ListChecks, Stethoscope } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import {
  PagedQuestionList,
  TrackedQuestionCard,
  type QuestionStatus,
} from "@/components/quiz/PagedQuestionList";
import { ViewControls } from "@/components/reading/ViewControls";
import { RestoreOnBack } from "@/components/reading/RestoreOnBack";
import { SittingFilterBar } from "@/components/reading/SittingFilterBar";
import { isFiltering, matchesSitting, sittingsOf } from "@/lib/sitting-filter";
import { isScopeNarrowerThan, resolveSittingFilter } from "@/lib/global-scope";
import { getGlobalScope } from "@/lib/global-scope-server";
import { questionCountText, scopeCountText } from "@/lib/question-sets";
import { answerStatusMap } from "@/lib/answer-state";
import {
  getAnswerData,
  getCurrentUser,
  getDiseaseTagsForQuestions,
  getOtherChaptersForQuestions,
  getQuestionsByDiseaseTag,
  getTablesForQuestions,
} from "@/lib/data";
import { getDevMode } from "@/lib/dev-mode";
import { articlesForDiseaseTag } from "@/lib/knowledge";
import { safeDecodeURIComponent } from "@/lib/routes";
import { searchHref } from "@/lib/search";

export async function generateMetadata(props: PageProps<"/diseases/[tag]">): Promise<Metadata> {
  const { tag: rawTag } = await props.params;
  const tag = safeDecodeURIComponent(rawTag);
  if (tag === null) notFound();
  const questions = await getQuestionsByDiseaseTag(tag);
  if (questions.length === 0) notFound();
  return {
    title: tag,
    description: `${tag}相關護理國考歷屆考題與知識庫整理`,
    alternates: { canonical: `/diseases/${encodeURIComponent(tag)}` },
  };
}

/**
 * 單一疾病標籤的題目(demo)。
 *
 * 與章節頁的差別只在「題目從哪裡來」：這裡沒有 topic 樹，同一個標籤的題目
 * 本來就散在不同科不同章，所以直接平鋪，靠每張卡自己的「也出現在」帶回章節。
 */
export default async function DiseaseTagPage(props: PageProps<"/diseases/[tag]">) {
  const [{ tag: rawTag }, searchParams] = await Promise.all([
    props.params,
    props.searchParams,
  ]);
  // 疾病名是中文，網址列會是 encode 過的字串，要手動解碼才查得到
  const tag = safeDecodeURIComponent(rawTag);
  if (tag === null) notFound();

  const questions = await getQuestionsByDiseaseTag(tag);
  if (questions.length === 0) notFound();
  // getQuestionsByIds 沒有排序，這裡排一次讓每次進來的順序穩定
  questions.sort((a, b) => a.id.localeCompare(b.id));

  const questionIds = questions.map((q) => q.id);
  const [user, devMode, globalScope, tablesByQuestion, otherChaptersByQuestion, diseaseTagsByQuestion] =
    await Promise.all([
      getCurrentUser(),
      getDevMode(),
      getGlobalScope(),
      getTablesForQuestions(questionIds),
      // 沒有「當前章節」可扣，所以這裡列出該題所有相關章節
      getOtherChaptersForQuestions(questionIds, null),
      getDiseaseTagsForQuestions(questionIds),
    ]);

  // 同一個 dz 標籤常被疾病頁與多篇藥物/檢驗頁共同宣告;按鈕只給疾病頁,其餘收成一行
  const kbArticles = articlesForDiseaseTag(tag);
  const kbMain = kbArticles.filter((a) => a.category === "disease");
  const kbOther = kbArticles.filter((a) => a.category !== "disease");

  const reveal = searchParams.reveal === "1";
  // 登入者：題號方格依作答紀錄上色（答對／答錯）
  const statuses: Record<string, QuestionStatus> = user
    ? answerStatusMap((await getAnswerData()).states, questionIds)
    : {};
  const rawGroup = Array.isArray(searchParams.g) ? searchParams.g[0] : searchParams.g;
  const initialGroup = Number.parseInt(rawGroup ?? "1", 10) || 1;
  const { filter: sittingFilter } = resolveSittingFilter(searchParams, globalScope);
  const tagSittings = sittingsOf(questions);
  const isNarrowed = isScopeNarrowerThan(sittingFilter, tagSittings);
  const shown = isFiltering(sittingFilter)
    ? questions.filter((q) => matchesSitting(q, sittingFilter))
    : questions;
  const sittingQuery = new URLSearchParams();
  if (sittingFilter.from) sittingQuery.set("from", sittingFilter.from);
  if (sittingFilter.to) sittingQuery.set("to", sittingFilter.to);
  const countLabel = isNarrowed
    ? scopeCountText(shown.length, questions.length)
    : questionCountText("S5", questions.length);

  return (
    <RestoreOnBack key={`${tag}|${sittingQuery}|${reveal}`} path={`/diseases/${encodeURIComponent(tag)}`} className="min-w-0">
      <div className="mb-4 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {/* 刷題一律在標題同一行右上角（同科目總覽、章節頁） */}
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <h1 className="flex min-w-0 items-center gap-2 text-hero font-bold text-subj-deep">
              <Stethoscope className="shrink-0 text-subj-accent" />
              {tag}
            </h1>
            <Link
              href={`/diseases/${encodeURIComponent(tag)}/quiz${isFiltering(sittingFilter) ? `?${sittingQuery}` : ""}`}
              className={buttonClass({ variant: "subject", size: "lg" })}
            >
              <ListChecks size={18} /> 前往刷題
            </Link>
          </div>
          <p className="mt-0.5 text-ui text-ink-muted">
            <Link href="/diseases" className="hover:text-subj-deep">
              疾病索引
            </Link>
          </p>
        </div>
      </div>

      {kbMain.length + kbOther.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {kbMain.map((a) => (
            <Link
              key={a.slug}
              href={`/learn/${a.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-light px-3 py-1 text-ui font-medium text-blue-ink hover:bg-blue-mid"
            >
              <Library size={14} /> 知識庫:{a.title}
            </Link>
          ))}
          {kbOther.length > 0 && (
            <p className="text-ui text-ink-muted">
              相關知識頁：
              {kbOther.slice(0, 3).map((a, i) => (
                <span key={a.slug}>
                  {i > 0 && "、"}
                  <Link href={`/learn/${a.slug}`} className="text-blue-deep hover:underline">
                    {a.title}
                  </Link>
                </span>
              ))}
              {kbOther.length > 3 && (
                <>
                  {" "}
                  <Link
                    href={searchHref({ q: tag, scope: "knowledge" })}
                    className="hover:text-blue-deep hover:underline"
                  >
                    等 {kbOther.length} 篇
                  </Link>
                </>
              )}
            </p>
          )}
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        {/* 疾病頁只有題目瀏覽：只剩「直接顯示答案」開關 */}
        <ViewControls view="quiz" reveal={reveal} modes={["quiz"]} />
      </div>
      <SittingFilterBar
        sittings={tagSittings}
        shown={shown.length}
        label={countLabel}
        effectiveFrom={sittingFilter.from}
        effectiveTo={sittingFilter.to}
        hasGlobalScope={globalScope !== null}
        isNarrowed={isNarrowed}
      />

      {/* 超過 20 題：每 20 題一組分頁籤＋題號方格；網址 ?g= 記住目前組別 */}
      <PagedQuestionList
        key={`${sittingQuery}|${reveal}`}
        initialGroup={initialGroup}
        initialStatuses={statuses}
        showStatusLegend={!!user}
        label="疾病題目分組"
        items={shown.map((q) => ({
          id: q.id,
          node: (
            <TrackedQuestionCard
              question={q}
              mode="tag"
              isLoggedIn={!!user}
              userId={user?.id ?? null}
              browseMode={reveal}
              tables={tablesByQuestion.get(q.id)}
              otherChapters={otherChaptersByQuestion.get(q.id)}
              diseaseTags={diseaseTagsByQuestion.get(q.id)}
              devMode={devMode}
            />
          ),
        }))}
      />
    </RestoreOnBack>
  );
}
