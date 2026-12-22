import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { ChapterCard } from "./ChapterAnswerProvider";
import { TopicSectionLinks } from "@/components/reading/SectionLinks";
import { hasContent, topicAnchorId, type TopicNode } from "@/lib/topic-tree";
import type { ViewMode } from "@/lib/view-mode";
import type { ComparisonTable } from "@/lib/types";
import type { KnowledgeRef } from "@/lib/knowledge/exam";
import type { TopicKnowledgeLinks } from "@/lib/knowledge/chapter-map";
import type { ChapterRef } from "@/lib/data";
import type { Question } from "@/lib/types";
import { chapterCountText, questionCountText } from "@/lib/question-sets";

interface TopicSectionProps {
  node: TopicNode;
  crossHref: string | null;
  depth: number;
  /** topic id → 編號(一、(一)…)，與左側目錄同一套(topic-number.ts) */
  numbers?: Map<number, string>;
  view: ViewMode;
  reveal: boolean;
  isLoggedIn: boolean;
  userId?: string | null;
  /** 題目 id -> 該題的比較表。整章查一次後往下傳，不在每個主題重查。 */
  tablesByQuestion: Map<string, ComparisonTable[]>;
  /** 題目 id -> 其他章節(已扣掉當前章節) */
  otherChaptersByQuestion: Map<string, ChapterRef[]>;
  /** 題目 id -> 疾病標籤 */
  diseaseTagsByQuestion: Map<string, string[]>;
  /** 題目 id -> 相關知識頁(詳解底下的「相關知識頁」) */
  knowledgeByQuestion?: Record<string, KnowledgeRef[]>;
  /** 小節 natural_key -> 本節重點知識頁段落（無段落時退回整篇） */
  topicKnowledge?: Map<string, TopicKnowledgeLinks>;
  readingLinks?: Map<string, { href: string; title: string }>;
  devMode: boolean;
}

/**
 * 內容區的一個主題。遞迴渲染子主題，所以 level 3 是真的包在 level 2 底下
 * (原本只是縮排的文字)。
 *
 * 主題層本身不畫卡片 —— 巢狀只靠縮排加一條左側導引線表達(Notion 式)，
 * 避免深層題目被「框中框中框」包住。只有題目卡自己有一層淡框。
 *
 * 用原生 <details> 而非 useState，這樣整棵樹可以留在 server component；
 * 「全部展開/收合」由左側目錄的 ⌃⌄(ReadingControls 的 setAllTopics)透過 details[data-topic] 批次切換。
 * 預設不加 open —— 使用者要的是進章節頁時全部收合。
 */
export function TopicSection({
  node,
  crossHref,
  depth,
  numbers,
  view,
  reveal,
  isLoggedIn,
  userId,
  tablesByQuestion,
  otherChaptersByQuestion,
  diseaseTagsByQuestion,
  knowledgeByQuestion,
  topicKnowledge,
  readingLinks,
  devMode,
}: TopicSectionProps) {
  const { topic, questions, crossQuestions, children, totalQuestions, totalCross } = node;
  const topicId = topicAnchorId(topic.id);
  const reading = readingLinks?.get(topic.natural_key);
  const sectionKnowledge = topicKnowledge?.get(topic.natural_key);

  return (
    <details
      data-topic
      id={topicId}
      className={`group scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-4 ${depth === 0 ? "mb-6" : "mb-2"}`}
    >
      <summary
        className={`-mx-2 flex cursor-pointer list-none items-center gap-2 rounded-btn px-2 py-2 transition-colors hover:bg-surface-hover/60 ${
          depth === 0 ? "border-b border-card-border pb-2" : ""
        }`}
      >
        <ChevronRight
          size={16}
          className="shrink-0 text-muted transition-transform group-open:rotate-90"
        />
        <span
          className={
            depth === 0
              ? "min-w-0 flex-1 text-title font-bold tracking-tight text-subj-deep"
              : "min-w-0 flex-1 text-base font-semibold text-subj-deep"
          }
        >
          {numbers?.get(topic.id) && <span className="mr-1.5 tabular-nums">{numbers.get(topic.id)}</span>}
          {topic.heading_text}
        </span>
        {/* 只放得下一個數字：主章題數；跨章收錄寫在滑過說明與下方區塊(規格 A 口徑規則 2) */}
        <span className="shrink-0 whitespace-nowrap text-meta text-ink-muted" title={totalQuestions + totalCross > 0 ? chapterCountText(totalQuestions, totalCross) : undefined}>
          {totalQuestions > 0 && `${totalQuestions} 題`}
          {totalQuestions === 0 && totalCross > 0 && questionCountText("S3", totalCross)}
          {/* 2026-12-04 使用者：小節標題只留題數，不寫筆記數 */}
        </span>
      </summary>

      <div className="mt-3 ml-1 border-l border-card-border pl-3 transition-colors hover:border-subj-mid sm:ml-2 sm:pl-4">
        {(reading || sectionKnowledge) && (
          <TopicSectionLinks
            detailsId={`${topicId}-knowledge`}
            reading={reading}
            sections={sectionKnowledge?.sections ?? []}
            articles={sectionKnowledge?.articles ?? []}
          />
        )}
        {questions.length > 0 && view === "quiz" &&
          questions.map((q) => (
            <ChapterCard
              key={q.id}
              question={q}
              mode="chapter"
              isLoggedIn={isLoggedIn}
              userId={userId}
              browseMode={reveal}
              tables={tablesByQuestion.get(q.id)}
              otherChapters={otherChaptersByQuestion.get(q.id)}
              diseaseTags={diseaseTagsByQuestion.get(q.id)}
              knowledge={knowledgeByQuestion?.[q.id]}
              devMode={devMode}
            />
          ))}

        {node.references.map(id => <a className="block py-2 text-ui text-subj-deep underline" key={id}
          href={"#question-" + id}>回看 {id}</a>)}
        {crossQuestions.length > 0 && view === "quiz" && (crossHref ?
          <Link id={topicId + "-cross"} className="block py-2 text-ui text-subj-deep hover:underline"
            prefetch={false} href={crossHref + "#" + topicId + "-cross"}>
            看跨章 {questionCountText("S9", crossQuestions.length)}
          </Link> :
          <CrossBlock
            detailsId={`${topicId}-cross`}
            questions={crossQuestions}
            isLoggedIn={isLoggedIn}
            userId={userId}
            reveal={reveal}
            tablesByQuestion={tablesByQuestion}
            otherChaptersByQuestion={otherChaptersByQuestion}
            diseaseTagsByQuestion={diseaseTagsByQuestion}
            knowledgeByQuestion={knowledgeByQuestion}
            devMode={devMode}
          />
        )}

        {children.filter(hasContent).map((child) => (
          <TopicSection
            key={child.topic.id}
            node={child}
            crossHref={crossHref}
            depth={depth + 1}
            numbers={numbers}
            view={view}
            reveal={reveal}
            isLoggedIn={isLoggedIn}
            userId={userId}
            tablesByQuestion={tablesByQuestion}
            otherChaptersByQuestion={otherChaptersByQuestion}
            diseaseTagsByQuestion={diseaseTagsByQuestion}
            knowledgeByQuestion={knowledgeByQuestion}
            readingLinks={readingLinks}
            topicKnowledge={topicKnowledge}
            devMode={devMode}
          />
        ))}
      </div>
    </details>
  );
}

/**
 * 本節的跨章收錄題(規格 A 第六節第 1 點)：預設收合，依主章分組，組標題寫主章。
 * 不掛 data-topic，「全部展開」只展開主章題。
 */
function CrossBlock({
  detailsId,
  questions,
  isLoggedIn,
  userId,
  reveal,
  tablesByQuestion,
  otherChaptersByQuestion,
  diseaseTagsByQuestion,
  knowledgeByQuestion,
  devMode,
}: {
  detailsId: string;
  questions: Question[];
  isLoggedIn: boolean;
  userId?: string | null;
  reveal: boolean;
  tablesByQuestion: Map<string, ComparisonTable[]>;
  otherChaptersByQuestion: Map<string, ChapterRef[]>;
  diseaseTagsByQuestion: Map<string, string[]>;
  knowledgeByQuestion?: Record<string, KnowledgeRef[]>;
  devMode: boolean;
}) {
  const groups = new Map<string, { label: string; items: Question[] }>();
  for (const q of questions) {
    const home = otherChaptersByQuestion.get(q.id)?.find((c) => c.id === q.primary_chapter_id);
    const key = home ? String(home.id) : "?";
    const label = home ? `${home.subjectName} ${home.chapter_no} ${home.title}` : "其他章節";
    const g = groups.get(key) ?? { label, items: [] };
    g.items.push(q);
    groups.set(key, g);
  }

  return (
    <details id={detailsId} className="group/cross mt-1 mb-3">
      <summary className="-mx-2 flex cursor-pointer list-none items-center gap-2 rounded-btn px-2 py-1.5 text-ui font-medium text-ink transition-colors hover:bg-surface-hover/60">
        <ChevronRight size={14} className="shrink-0 text-muted transition-transform group-open/cross:rotate-90" />
        <span className="shrink-0 whitespace-nowrap">{questionCountText("S3", questions.length)}</span>
        <span className="min-w-0 text-meta font-normal text-ink-muted">主章在其他章節、這一節也收錄的題目</span>
      </summary>
      <div className="mt-2">
        {[...groups.values()].map((g) => (
          <div key={g.label} className="mb-3">
            <p className="mb-1.5 text-meta font-medium text-muted">主章：{g.label}</p>
            {g.items.map((q) => (
              <ChapterCard
                key={q.id}
                question={q}
                mode="chapter"
                isLoggedIn={isLoggedIn}
                userId={userId}
                browseMode={reveal}
                tables={tablesByQuestion.get(q.id)}
                otherChapters={otherChaptersByQuestion.get(q.id)}
                diseaseTags={diseaseTagsByQuestion.get(q.id)}
                knowledge={knowledgeByQuestion?.[q.id]}
                devMode={devMode}
              />
            ))}
          </div>
        ))}
      </div>
    </details>
  );
}
