import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight } from "lucide-react";
import { renderHast, type RenderContext } from "@/components/learn/ArticleRenderer";
import { getDevMode } from "@/lib/dev-mode";
import type { KnowledgeArticle, KnowledgeSection } from "@/lib/knowledge/types";
import { chapterCountText, questionCountText } from "@/lib/question-sets";
import { isMockOnly } from "@/lib/site-mode";
import { topicNumber } from "@/lib/topic-number";
import { loadSample, theoryRows, type QuizEntry } from "../sample";

export const metadata = { title: "樣章預覽", robots: { index: false, follow: false } };

function readingContext(article: KnowledgeArticle): RenderContext {
  return {
    article,
    questions: new Map(),
    tablesByQuestion: new Map(),
    otherChaptersByQuestion: new Map(),
    diseaseTagsByQuestion: new Map(),
    isLoggedIn: false,
    devMode: false,
    editSlug: null,
    embedDepth: 0,
    hoistQuestions: true,
    tableStandalone: true, // 不掛表格工具列及放大視窗
  };
}

function Passage({ section, ctx, nested = false }: {
  section: KnowledgeSection;
  ctx: RenderContext;
  nested?: boolean;
}) {
  return (
    <details open id={`${ctx.article.slug}--${section.id}`} className="scroll-mt-5 [&[open]>summary>svg]:rotate-90">
      <summary className="flex cursor-pointer list-none items-center gap-2 py-2 font-semibold text-strong hover:text-subj-deep">
        <ChevronRight size={16} aria-hidden className="shrink-0 text-subj-deep" />
        <span className={nested ? "text-body" : "text-body font-bold"}>{section.title}</span>
      </summary>
      <div className="pl-2 sm:pl-6">
        <div className="kb-prose [&_.kb-table-block]:my-3">{renderHast(section.content, ctx)}</div>
        {section.children.map(child => <Passage key={child.id} section={child} ctx={ctx} nested />)}
      </div>
    </details>
  );
}

function QuizRow({ quiz }: { quiz: QuizEntry }) {
  return (
    <a
      href={quiz.href}
      className="mt-4 flex items-center justify-end gap-2 rounded-btn bg-subj-light/60 px-4 py-3 text-ui text-subj-ink hover:bg-subj-light">
      <span className="font-semibold">本節 {questionCountText("S9", quiz.main)}</span>
      {quiz.cross > 0 && <span>另有跨章 {questionCountText("S9", quiz.cross)}</span>}
      <ArrowRight size={16} aria-hidden />
    </a>
  );
}

// 不套 (site) 的個人工具、導覽紀錄與背景同步，亦避免 loading.tsx 在驗權前先送出 200。
export default async function ChapterSamplePage(props: PageProps<"/dev/chapter-sample/[chapterId]">) {
  const { chapterId } = await props.params;
  if (isMockOnly() || (chapterId !== "390" && chapterId !== "403")) notFound();
  if (!(await getDevMode("read-only").catch(() => false))) notFound();

  const { chapter, sections, highlights, mainCount, crossCount } = await loadSample(chapterId);
  return (
    <div data-ui="apple" className="min-w-0 flex-1 bg-card text-ink">
      <div data-group="FA" className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12 lg:py-12">
        <nav aria-label="本章目錄" className="sticky top-10 hidden self-start lg:block">
          <p className="mb-4 text-meta font-semibold text-ink-muted">DEV 樣章預覽</p>
          <ol className="space-y-3 border-l border-line pl-4 text-ui">
            <li><a href="#highlights" className="font-semibold text-subj-deep hover:underline">本章重點</a></li>
            {sections.map(({ topic }, i) => (
              <li key={topic.id}>
                <a className="hover:text-subj-deep" href={`#section-${topic.id}`}>{topicNumber(0, i)}{topic.heading_text}</a>
              </li>
            ))}
          </ol>
        </nav>
        <main className="min-w-0">
          <header className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-title font-bold text-strong sm:text-hero">
              <span className="mr-3 text-subj-deep">{chapterId === "390" ? "基護" : "行政"} {chapter.chapter_no}</span>
              {chapter.title}
            </h1>
            <span className="text-ui text-ink-muted">{chapterCountText(mainCount, crossCount)}</span>
          </header>
          <section id="highlights" className="mt-6 scroll-mt-6 rounded-card bg-subj-light/50 px-5 py-4 sm:px-6">
            <h2 className="text-body font-bold text-subj-ink">本章重點</h2>
            <div className="kb-prose">
              {highlights.map(({ article, content }) => (
                <div key={article.slug}>{renderHast(content, readingContext(article))}</div>
              ))}
            </div>
          </section>
          {sections.map(({ topic, items, quiz }, i) => (
            <section key={topic.id} id={`section-${topic.id}`} className="mt-9 scroll-mt-6">
              <h2 className="mb-3 border-b border-line pb-3 text-title font-bold text-subj-deep">
                {topicNumber(0, i)}{topic.heading_text}
              </h2>
              {topic.id === 6062 && (
                <div className="mb-2 flex flex-wrap gap-4 text-ui text-deep">
                  {theoryRows.map(row => <a key={row.id} className="hover:underline" href={`#${row.id}`}>{row.label}</a>)}
                </div>
              )}
              <div className="space-y-3">
                {items.map(({ article, section }) => (
                  <Passage key={`${article.slug}#${section.id}`} section={section} ctx={readingContext(article)} />
                ))}
              </div>
              <QuizRow quiz={quiz} />
            </section>
          ))}
        </main>
      </div>
    </div>
  );
}
