"use client";

import { useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { ListChecks } from "lucide-react";
import { Button, FOCUS, LinkButton, Spinner } from "@/components/ui/primitives";
import { useArticle } from "@/components/learn/ArticleShell";
import { isScopeNarrowerThan } from "@/lib/global-scope";

const QuestionList = dynamic(
  () => import("@/components/learn/QuestionList").then((m) => m.QuestionList),
  {
    loading: () => (
      <div className="flex items-center gap-2 py-4 text-ui text-ink-muted">
        <Spinner label="載入考題中" /> 載入考題中…
      </div>
    ),
  },
);
import type { ChapterRef } from "@/lib/data";
import { scopeCountText } from "@/lib/question-sets";
import { isFiltering, matchesSittingId, sittingsOf, type SittingFilter } from "@/lib/sitting-filter";
import type { ComparisonTable, Question } from "@/lib/types";

const EMPTY_FILTER: SittingFilter = { from: null, to: null };

interface QuestionBlockFrameProps {
  label: string;
  anchor?: string;
  /** 傳入布林值時由外部受控展開狀態（供章節頁返回還原）；省略時走原生 details */
  open?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  tone?: "blue" | "subject";
  summaryDataPractice?: string;
  className?: string;
  children: ReactNode;
}

/** 知識頁與章節頁共用的嵌入考題折疊外框 */
export function QuestionBlockFrame({
  label,
  anchor,
  open,
  onToggle,
  tone = "blue",
  summaryDataPractice,
  className = "my-4",
  children,
}: QuestionBlockFrameProps) {
  const controlled = open !== undefined;
  const headingClass = tone === "subject" ? "text-subj-deep" : "text-blue-deep";
  const iconClass = tone === "subject" ? "text-subj-accent" : "text-blue-accent";

  return (
    <details
      id={anchor}
      open={controlled ? open : undefined}
      onToggle={
        controlled
          ? undefined
          : (e) => {
              onToggle?.(e.currentTarget.open);
            }
      }
      className={`kb-questions surface-white group scroll-mt-[calc(4rem+var(--chrome-top))] lg:scroll-mt-4 rounded-card ${className}`}
    >
      <summary
        data-practice={summaryDataPractice}
        aria-expanded={controlled ? open : undefined}
        onClick={
          controlled
            ? (e) => {
                e.preventDefault();
                onToggle?.(!open);
              }
            : undefined
        }
        className={`flex cursor-pointer list-none items-center gap-2 py-2.5 text-ui font-semibold select-none hover:bg-hover md:px-4 [&::-webkit-details-marker]:hidden ${headingClass} ${FOCUS}`}
      >
        <ListChecks size={16} aria-hidden className={`shrink-0 ${iconClass}`} />
        <span className="min-w-0 tabular-nums">{label}</span>
        <span className="ml-auto shrink-0 text-meta font-normal text-ink-muted group-open:hidden">
          展開練習
        </span>
        <span className="ml-auto hidden shrink-0 text-meta font-normal text-ink-muted group-open:inline">
          收起
        </span>
      </summary>
      <div className="border-t border-line pt-3 md:p-4">{children}</div>
    </details>
  );
}

interface ScopedQuestionBlockProps {
  questions: Question[];
  /** 區塊前綴：「本段練習」或「綜合考題」 */
  titlePrefix: string;
  anchor?: string;
  isLoggedIn: boolean;
  userId?: string | null;
  devMode: boolean;
  tables: Record<string, Pick<ComparisonTable, "id" | "title">[]>;
  otherChapters: Record<string, ChapterRef[]>;
  diseaseTags: Record<string, string[]>;
}

/**
 * 知識頁段落與頁尾的考題折疊區塊：依 ArticleShell 的梯次範圍（網址 ＞ 全域 ＞ 全部）直接用題目 ID 篩選。
 */
export function ScopedQuestionBlock({
  questions,
  titlePrefix,
  anchor,
  isLoggedIn,
  userId,
  devMode,
  tables,
  otherChapters,
  diseaseTags,
}: ScopedQuestionBlockProps) {
  const article = useArticle();
  const [opened, setOpened] = useState(false);
  const filter = article?.examFilter ?? EMPTY_FILTER;

  const allSittings = useMemo(() => sittingsOf(questions), [questions]);
  const shown = useMemo(
    () => (isFiltering(filter) ? questions.filter((q) => matchesSittingId(q.id, filter)) : questions),
    [questions, filter],
  );
  const isNarrowed =
    isScopeNarrowerThan(filter, allSittings) ||
    (isFiltering(filter) && shown.length < questions.length);

  const label = isNarrowed
    ? `${titlePrefix}・${scopeCountText(shown.length, questions.length)}`
    : `${titlePrefix}・${questions.length} 題`;

  return (
    <QuestionBlockFrame
      label={label}
      anchor={anchor}
      onToggle={(nextOpen) => {
        if (nextOpen && !opened) setOpened(true);
      }}
    >
      {isNarrowed && (
        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-meta text-ink-muted tabular-nums">
            {scopeCountText(shown.length, questions.length)}
          </span>
          <LinkButton href="/settings#scope" variant="plain">
            改範圍
          </LinkButton>
          <Button variant="plain" onClick={article?.showAllExams}>
            看全部
          </Button>
        </div>
      )}
      {shown.length === 0 ? (
        <p className="rounded-card bg-inset px-4 py-3 text-ui text-ink">
          目前範圍內沒有這一段的題目
        </p>
      ) : opened ? (
        <QuestionList
          questions={shown}
          isLoggedIn={isLoggedIn}
          userId={userId}
          devMode={devMode}
          tables={tables}
          otherChapters={otherChapters}
          diseaseTags={diseaseTags}
        />
      ) : null}
    </QuestionBlockFrame>
  );
}
