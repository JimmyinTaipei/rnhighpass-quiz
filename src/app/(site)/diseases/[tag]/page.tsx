import { LINK_PILL } from "@/lib/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Library, ListChecks, Stethoscope } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import {
  PagedQuestionList,
  TrackedQuestionCard,
} from "@/components/quiz/PagedQuestionList";
import { ViewControls } from "@/components/reading/ViewControls";
import { RestoreOnBack } from "@/components/reading/RestoreOnBack";
import { SittingFilterBar } from "@/components/reading/SittingFilterBar";
import { Segmented } from "@/components/ui/controls";
import { diseaseEmptyText, diseaseQuestionSets, diseaseShow, diseaseShowLabels, sortDiseaseQuestions } from "@/lib/disease-filter";
import { sittingsOf } from "@/lib/sitting-filter";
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
import { DiseaseSort } from "./DiseaseSort";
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
  const statuses = user
    ? answerStatusMap((await getAnswerData()).states, questionIds)
    : {};
  const rawGroup = Array.isArray(searchParams.g) ? searchParams.g[0] : searchParams.g;
  const initialGroup = Number.parseInt(rawGroup ?? "1", 10) || 1;
  const { filter: sittingFilter } = resolveSittingFilter(searchParams, globalScope);
  const tagSittings = sittingsOf(questions);
  const isNarrowed = isScopeNarrowerThan(sittingFilter, tagSittings);
  const show = user ? diseaseShow(searchParams.show) : "all";
  const sets = diseaseQuestionSets(questions, sittingFilter, statuses);
  const newest = searchParams.sort === "new";
  const shown = sortDiseaseQuestions(sets[show], newest);
  const path = `/diseases/${encodeURIComponent(tag)}`;
  const quizQuery = new URLSearchParams();
  if (sittingFilter.from) quizQuery.set("from", sittingFilter.from);
  if (sittingFilter.to) quizQuery.set("to", sittingFilter.to);
  if (show !== "all") quizQuery.set("show", show);
  const viewQuery = new URLSearchParams(quizQuery);
  if (reveal) viewQuery.set("reveal", "1");
  if (newest) viewQuery.set("sort", "new");
  const viewHref = (value: typeof show, newestFirst = newest) => {
    const params = new URLSearchParams(viewQuery);
    if (value === "all") params.delete("show");
    else params.set("show", value);
    if (!newestFirst) params.delete("sort");
    else params.set("sort", "new");
    return params.size ? `${path}?${params}` : path;
  };
  const countLabel = isNarrowed || show !== "all"
    ? scopeCountText(shown.length, questions.length)
    : questionCountText("S5", questions.length);

  return (
    <RestoreOnBack key={`${tag}|${viewQuery}`} path={path} className="min-w-0">
      <div className="mb-4 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {/* 刷題一律在標題同一行右上角（同科目總覽、章節頁） */}
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <h1 className="flex min-w-0 items-center gap-2 text-hero font-bold text-subj-deep">
              <Stethoscope className="shrink-0 text-subj-accent" />
              {tag}
            </h1>
            <Link
              href={`${path}/quiz${quizQuery.size ? `?${quizQuery}` : ""}`}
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
              className={`${LINK_PILL} bg-blue-light text-blue-ink hover:bg-blue-mid`}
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
                  <Link href={`/learn/${a.slug}`} className="inline-flex min-h-(--tap) items-center text-blue-deep hover:underline">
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
        resetGroup
        sittings={tagSittings}
        shown={shown.length}
        label={countLabel}
        effectiveFrom={sittingFilter.from}
        effectiveTo={sittingFilter.to}
        hasGlobalScope={globalScope !== null}
        isNarrowed={isNarrowed}
        emptyState={show === "all" ? undefined : (
          <p className="rounded-card bg-inset px-4 py-3 text-ui text-ink">
            {diseaseEmptyText[show]}{" "}
            <Link href={viewHref("all")} scroll={false} className="text-blue-deep underline">
              看全部
            </Link>
          </p>
        )}
      >
        <div className="flex max-w-full flex-wrap items-center gap-2 max-sm:justify-between max-sm:grow">
          {user && (
            <Segmented
              label="作答狀態"
              className="max-sm:[&>a]:px-1.5!"
              value={show}
              options={(["all", "new", "wrong"] as const).map((value) => ({
                value,
                label: `${diseaseShowLabels[value]} ${sets[value].length}`,
                href: viewHref(value),
              }))}
            />
          )}
          <DiseaseSort newest={newest} oldestHref={viewHref(show, false)} newestHref={viewHref(show, true)} />
        </div>
      </SittingFilterBar>

      {/* 題目依裝置偏好分組，網址 ?g= 記住目前組別 */}
      {shown.length > 0 && (
        <PagedQuestionList
          key={viewQuery.toString()}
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
      )}
    </RestoreOnBack>
  );
}
