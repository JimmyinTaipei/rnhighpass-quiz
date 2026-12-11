"use client";

import { useMemo } from "react";
import { ListChecks } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/primitives";
import { useArticle } from "@/components/learn/ArticleShell";
import { isScopeNarrowerThan } from "@/lib/global-scope";
import { usePreferences } from "@/lib/preferences";
import { ARTICLE_SLOT_NOTE, scopeCountText } from "@/lib/question-sets";
import { isFiltering, matchesSittingKey, type SittingFilter } from "@/lib/sitting-filter";

const EMPTY_FILTER: SittingFilter = { from: null, to: null };

interface ExamPresenceHeaderProps {
  slug: string;
  total: number;
  /** 每個梯次鍵（如 113-1、106-2m）在本篇的相關題數（已去重） */
  sittingCounts: Record<string, number>;
}

/**
 * 知識頁頂端「考題」區塊的題數與範圍控制（瀏覽器端依題目 ID 的梯次篩選，維持靜態頁不用查資料庫）。
 */
export function ExamPresenceHeader({ slug, total, sittingCounts }: ExamPresenceHeaderProps) {
  const article = useArticle();
  const prefs = usePreferences();
  const filter = article?.examFilter ?? EMPTY_FILTER;

  const allKeys = useMemo(() => Object.keys(sittingCounts).sort(), [sittingCounts]);
  const shown = useMemo(() => {
    if (!isFiltering(filter)) return total;
    let n = 0;
    for (const [k, count] of Object.entries(sittingCounts)) {
      if (matchesSittingKey(k, filter)) n += count;
    }
    return n;
  }, [filter, sittingCounts, total]);

  const isNarrowed =
    total > 0 && (isScopeNarrowerThan(filter, allKeys) || (isFiltering(filter) && shown < total));
  const globalWouldNarrow =
    total > 0 && Boolean(prefs.scope && isScopeNarrowerThan(prefs.scope, allKeys));

  const quizQs = new URLSearchParams();
  if (isFiltering(filter)) {
    if (filter.from) quizQs.set("from", filter.from);
    if (filter.to) quizQs.set("to", filter.to);
  } else if (article?.hasGlobalScope && allKeys.length > 0) {
    // 使用者在知識頁點了「看全部」覆蓋全域範圍：把本篇完整區間帶進網址，避免測驗頁又退回全域範圍
    quizQs.set("from", allKeys[0]);
    quizQs.set("to", allKeys[allKeys.length - 1]);
  }
  const quizHref = `/learn/${slug}/quiz${quizQs.size ? `?${quizQs}` : ""}`;

  return (
    <>
      {/* 批次 B 35-9：手機第一行「相關考題 N 題」，第二行左「（依章節對照）」、右「練相關考題」；sm 以上維持一行 */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
        {/* 規格 A 第五節第 1 段：頁首是 S6(依章節對照)，跟段落的「本段練習」是兩套 */}
        <p className="col-span-2 flex items-baseline gap-1.5 sm:col-span-1">
          <span className="text-ui text-ink">相關考題</span>
          <span className="text-display font-bold tabular-nums text-blue-deep">{shown}</span>
          <span className="text-ui text-ink">題</span>
          <span className="hidden text-meta text-ink-muted sm:inline">（依章節對照）</span>
        </p>
        <span className="text-meta text-ink-muted sm:hidden">（依章節對照）</span>
        {total > 0 && (
          <LinkButton
            href={quizHref}
            variant="primary"
            icon={ListChecks}
            aria-label="練本篇相關考題"
            className="col-start-2 row-start-2 sm:row-start-1"
          >
            <span className="sm:hidden">練相關考題</span>
            <span className="max-sm:hidden">練本篇相關考題</span>
          </LinkButton>
        )}
      </div>

      {isNarrowed && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-meta text-ink-muted tabular-nums">
            {scopeCountText(shown, total)}
          </span>
          <LinkButton href="/settings#scope" variant="plain">
            改範圍
          </LinkButton>
          <Button variant="plain" onClick={article?.showAllExams}>
            看全部
          </Button>
        </div>
      )}

      {!isNarrowed && article?.hasGlobalScope && globalWouldNarrow && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          <LinkButton href="/settings#scope" variant="plain">
            改範圍
          </LinkButton>
          <Button variant="plain" onClick={article.restoreExamScope}>
            套用我的範圍
          </Button>
        </div>
      )}

      {total > 0 && <p className="mt-1 text-meta text-ink-muted">{ARTICLE_SLOT_NOTE}</p>}
      {total === 0 && (
        <p className="mt-1 text-meta text-ink-muted">分章題本裡還沒有直接考這個主題的題目</p>
      )}
    </>
  );
}
