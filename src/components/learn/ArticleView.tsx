import Link from "next/link";
import { visit } from "unist-util-visit";
import type { Root } from "hast";
import { FilePenLine } from "lucide-react";
import { HighlightLayer } from "@/components/notes/HighlightLayer";
import { isMockOnly } from "@/lib/site-mode";
import { ArticleNoteButton } from "@/components/notes/TargetNotesDrawer";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { ExamPresence } from "@/components/learn/ExamPresence";
import { ReportButton } from "@/components/report/ReportButton";
import { KNOWLEDGE_REPORT_CATEGORIES } from "@/lib/report-fields";
import { renderHast, SectionView, type RenderContext } from "@/components/learn/ArticleRenderer";
import { ArticleMetaEditor } from "@/components/learn/KnowledgeEditors";
import { RelatedCards } from "@/components/learn/RelatedCards";
import { SeeAlso, type CitingArticle, type CitingGroup } from "@/components/learn/SeeAlso";
import {
  getCurrentUser,
  getDiseaseTagsForQuestions,
  getOtherChaptersForQuestions,
  getQuestionsByIds,
  getTablesForQuestions,
  getTopicLinks,
} from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { getDevMode } from "@/lib/dev-mode";
import {
  getDomain,
  getGroup,
  knowledgeIndex,
  previewFor,
  questionIdsFor,
  relatedGroupsFor,
  siblingArticles,
  usedByFor,
} from "@/lib/knowledge";
import { examCountFor, examStatsFor } from "@/lib/knowledge/exam";
import { isSummaryReference } from "@/lib/knowledge/references";
import { groupByPrimarySystem } from "@/lib/knowledge/grouping";
import {
  CATEGORY_LABELS,
  chipKeyOf,
  type KnowledgeArticle,
  type KnowledgePreview,
  type KnowledgeSection,
  type TaxonomyDomain,
} from "@/lib/knowledge/types";

function walk(sections: KnowledgeSection[], fn: (s: KnowledgeSection, ancestors: KnowledgeSection[]) => void, ancestors: KnowledgeSection[] = []) {
  for (const s of sections) {
    fn(s, ancestors);
    walk(s.children, fn, [...ancestors, s]);
  }
}

function questionKeys(root: Root): string[] {
  const keys: string[] = [];
  visit(root, "element", (n) => {
    if (n.tagName === "k-questions") keys.push(String(n.properties.qkey));
  });
  return keys;
}

/**
 * 別頁引用本頁的地方(連結到整頁或任一段落、或嵌入任一段落),依來源頁分組。
 * 同一頁內的互相連結不算——那是本頁自己的結構。
 */
function citingArticles(slug: string, sections: KnowledgeSection[]): CitingArticle[] {
  const places = new Map<string, KnowledgePreview & { embedded: boolean }>();
  const add = (sources: string[] | undefined, embedded: boolean) => {
    for (const src of sources ?? []) {
      if (src === slug || src.startsWith(`${slug}#`)) continue;
      if (isSummaryReference(src, knowledgeIndex.sections)) continue;
      const prev = places.get(src);
      if (prev) {
        prev.embedded ||= embedded;
        continue;
      }
      const p = previewFor(src);
      if (p) places.set(src, { ...p, embedded });
    }
  };
  add(knowledgeIndex.backlinks[slug], false);
  walk(sections, (s) => {
    add(knowledgeIndex.backlinks[`${slug}#${s.id}`], false);
    add(knowledgeIndex.embeds[`${slug}#${s.id}`], true);
  });

  const bySource = new Map<string, CitingArticle>();
  for (const p of places.values()) {
    const src = p.key.split("#")[0];
    const entry = bySource.get(src) ?? {
      slug: src,
      title: p.articleTitle,
      subtitle: knowledgeIndex.articles[src]?.subtitle ?? null,
      field: knowledgeIndex.articles[src]?.field,
      peds: knowledgeIndex.articles[src]?.peds,
      pedsSections: knowledgeIndex.articles[src]?.pedsSections,
      reviewed: knowledgeIndex.articles[src]?.reviewed ?? false,
      system: knowledgeIndex.articles[src]?.system ?? "",
      examCount: examCountFor(src),
      places: [],
    };
    entry.places.push(p);
    bySource.set(src, entry);
  }
  return [...bySource.values()];
}

/**
 * 引用本頁的頁面依主系統分組(系統順序同 taxonomy)，組內依相關題數由高到低。
 * 讀者想知道的是「哪些疾病、哪個系統用到這頁」，所以先分系統，再把常考的放前面。
 */
function groupCitingBySystem(citing: CitingArticle[]): CitingGroup[] {
  const groups = groupByPrimarySystem(citing);
  for (const g of groups) {
    g.articles.sort((a, b) => b.examCount - a.examCount || a.title.localeCompare(b.title, "zh-Hant"));
  }
  return groups;
}

interface ArticleViewProps {
  slug: string;
  article: KnowledgeArticle;
  /**
   * page:知識頁本身。panel:章節頁等處打開的知識面板——內容完全相同，
   * 讓使用者在哪裡看到的都是同一個版型；只有外層(目錄、關閉鈕)由呼叫端決定。
   */
  variant?: "page" | "panel";
}

/**
 * 一篇知識頁的本體(麵包屑、標題、考題區塊、內文、參見、參考資料)。
 * 必須放在 ArticleShell 裡(段落收合與連結預覽靠它的 context)。
 */
export async function ArticleView({ slug, article, variant = "page" }: ArticleViewProps) {
  // ---- 考題:整篇一次查完,再依欄位分配 ----
  const qkeys = [...questionKeys(article.intro)];
  walk(article.sections, (s) => qkeys.push(...questionKeys(s.content)));
  const idsByKey = new Map(qkeys.map((k) => [k, questionIdsFor(k)]));
  const allIds = [...new Set([...idsByKey.values()].flat())];
  const examStats = examStatsFor(slug);

  const [
    user,
    admin,
    devMode,
    questionList,
    tablesByQuestion,
    otherChaptersByQuestion,
    diseaseTagsByQuestion,
    topicLinks,
  ] = await Promise.all([
      getCurrentUser(),
      isAdmin(),
      getDevMode(),
      getQuestionsByIds(allIds),
      getTablesForQuestions(allIds),
      getOtherChaptersForQuestions(allIds, null),
      getDiseaseTagsForQuestions(allIds),
      getTopicLinks(examStats?.chapters.map((c) => c.key) ?? []),
    ]);
  const byId = new Map(questionList.map((q) => [q.id, q]));
  const questions = new Map(
    [...idsByKey].map(([k, ids]) => [k, ids.map((id) => byId.get(id)).filter((q) => q !== undefined)]),
  );

  const ctx: RenderContext = {
    article,
    questions,
    tablesByQuestion,
    otherChaptersByQuestion,
    diseaseTagsByQuestion,
    isLoggedIn: !!user,
    userId: user?.id ?? null,
    devMode,
    // 知識庫來源是 repo 的 .md，只有本機 next dev 能改(見 knowledge-edit-actions.ts)
    editSlug: devMode && process.env.NODE_ENV === "development" ? slug : null,
    embedDepth: 0,
  };

  // ---- 分類與參見 ----
  const domain = getDomain(article.system);
  const group = getGroup(article.group);
  const alsoIn = article.alsoIn.map(getDomain).filter((d): d is TaxonomyDomain => d !== undefined);
  const citing = citingArticles(slug, article.sections);
  const siblings = siblingArticles(article);
  const relatedGroups = relatedGroupsFor(slug);
  const relatedDiseases = usedByFor(slug);
  const hasExtendedLearning = relatedGroups.length > 0 || relatedDiseases.length > 0 || citing.length > 0 || (!!group && siblings.length > 0) || alsoIn.length > 0;
  const summaryBits = [
    citing.length > 0 && `被 ${citing.length} 頁引用`,
    group && siblings.length > 0 && `其他${group.name} ${siblings.length} 頁`,
    alsoIn.length > 0 && `也見於 ${alsoIn.map((d) => d.name).join("、")}`,
  ].filter((x): x is string => !!x);

  // 基礎頁:哪些頁面以 |basics 引用了這頁或它的段落
  const basicsUsers = (knowledgeIndex.basicsUsedBy[slug] ?? [])
    .map((s) => knowledgeIndex.articles[s])
    .filter((a) => a !== undefined);

  const isPanel = variant === "panel";

  return (
    <article
      className={
        // 手機與桌機皆使用白色閱讀底；手機不額外增加卡片 padding
        isPanel ? "px-4 pb-8 sm:px-6" : "on-white bg-card md:rounded-card md:border md:border-line md:p-8"
      }
    >
      <header className="mb-6 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h1 className={`${isPanel ? "text-display" : "text-hero"} min-w-0 font-bold text-deep`}>{article.title}</h1>
          {/* 位置（原本的路徑列，2026-12-05 改成標題下一行的小字） */}
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1 text-ui text-muted">
            <Link href="/learn" className="hover:text-deep">
              知識庫
            </Link>
            {domain && (
              <>
                <span aria-hidden>・</span>
                <Link href={`/learn/system/${domain.id}`} className="hover:text-deep">
                  {domain.name}
                </Link>
              </>
            )}
            <span aria-hidden>・</span>
            <span>{CATEGORY_LABELS[article.category]}</span>
            {group && domain && (
              <>
                <span aria-hidden>・</span>
                <Link
                  href={
                    domain.kind === "system" && chipKeyOf(article.category)
                      ? `/learn/system/${domain.id}?type=${chipKeyOf(article.category)}`
                      : `/learn/system/${domain.id}`
                  }
                  className="hover:text-deep"
                >
                  {group.name}
                </Link>
              </>
            )}
          </p>
          {article.subtitle && <p className="mt-1 text-body text-ink">{article.subtitle}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-x-3">
            {!isPanel && !isMockOnly() && <HighlightLayer slug={slug} />}
            <div className="flex items-center gap-1 [&_button]:m-0 [&_button>svg]:size-(--kb-content-favorite-icon-size)">
              <ReportButton
                title="建議改進"
                targetLabel={`知識頁「${article.title}」`}
                defaultCategory="suggestion"
                categories={KNOWLEDGE_REPORT_CATEGORIES}
                pagePath={`/learn/${slug}`}
              />
              <ArticleNoteButton />
              <FavoriteButton questionId={slug} kind="knowledge" label="這一頁" />
            </div>
          </div>
          {ctx.editSlug && (
            <div className="mt-2">
              <ArticleMetaEditor key={`${article.title}|${article.subtitle ?? ""}`} slug={ctx.editSlug} />
            </div>
          )}
          {summaryBits.length > 0 && (
            <p className="mt-2 text-meta text-muted">
              {summaryBits.join("・")}・
              <a href={`#extended-learning-${variant}-${slug}`} className="font-medium text-blue-deep hover:text-blue-ink hover:underline">
                延伸學習 ↓
              </a>
            </p>
          )}
          {/* 草稿標記只給管理者看,學生端不出現這個字樣 */}
          {admin && !article.reviewed && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-meta">
              <span
                className="inline-flex items-center gap-1 rounded-full bg-warning-bg px-2.5 py-1 font-medium text-warning-ink"
                title="內容由 AI 協助整理，尚待人工審閱"
              >
                <FilePenLine size={13} /> 草稿・待審閱
              </span>
            </div>
          )}
          {examStats && <ExamPresence slug={slug} stats={examStats} links={topicLinks} />}
          {basicsUsers.length > 0 && (
            <p className="mt-3 text-meta text-muted">
              這頁是以下頁面的「想打好基礎」：
              {basicsUsers.map((a, i) => (
                <span key={a.slug}>
                  {i > 0 && "、"}
                  <Link href={`/learn/${a.slug}`} className="font-medium text-blue-deep hover:text-blue-ink hover:underline">
                    {a.title}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </div>
      </header>

      <div className="kb-prose" data-hl-section="_intro">{renderHast(article.intro, ctx)}</div>

      <div className="mt-6">
        {article.sections.map((s) => (
          <SectionView key={s.id} section={s} ctx={ctx} />
        ))}
      </div>

      {hasExtendedLearning && (
        <section
          aria-labelledby={`extended-learning-${variant}-${slug}`}
          className="mt-8 border-t-2 border-card-border pt-5"
        >
          <h2 id={`extended-learning-${variant}-${slug}`} className="mb-4 text-title font-bold text-deep">延伸學習</h2>
          <div className="space-y-4">
            <RelatedCards groups={relatedGroups} usedBy={relatedDiseases} showDraft={admin} />
            <SeeAlso citing={groupCitingBySystem(citing)} group={group} siblings={siblings} alsoIn={alsoIn} showDraft={admin} />
          </div>
        </section>
      )}

      {article.references.length > 0 && (
        <footer className="mt-10 border-t border-card-border pt-5 text-ui text-ink">
          <h2 className="mb-2 font-semibold text-deep">參考資料</h2>
          <ol className="list-decimal space-y-1 pl-5">
            {article.references.map((r) => (
              <li key={r.title}>
                {r.url ? (
                  <a href={r.url} target="_blank" rel="noreferrer" className="underline hover:text-deep">
                    {r.title}
                  </a>
                ) : (
                  r.title
                )}
                {r.note && <span className="text-muted">({r.note})</span>}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-meta text-muted">
            本頁內容依上列指引與教科書重新整理撰寫，僅供國考複習，不可取代臨床判斷與最新指引。
            {article.updated && ` 最後更新:${article.updated}。`}
          </p>
        </footer>
      )}
    </article>
  );
}
