"use client";

import { useEffect, useMemo, useState } from "react";
import {
  computeNationalPlanAnalytics,
  fromCompactAnswerEntries,
  pickContinuePaper,
  planContinueHref,
  type CompactAnswerEntry,
  type NationalPlan,
} from "@/lib/plans";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import { chapterHref, lastPosition, useReadingStore } from "@/lib/reading-position";
import { resumeTarget, useRecentChapterQuiz, useRecentPaperQuiz } from "@/lib/recent-quiz";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS } from "@/lib/subject-groups";

export interface ContinueCandidate {
  label: string;
  href: string;
  updatedAt: number;
  /** 按鈕文字；沒給就用「繼續」（章節作答全部答完時是「再練一次」） */
  cta?: string;
}

/**
 * 首頁「繼續上次」要去哪（H-5，批次 24b 從 HomeHeroActionsView 搬出來）：
 * 依最近一次活動時間挑選：知識頁閱讀、做到一半的考卷（國考目標繼續算法）、章節測驗；三者皆無回 null。
 * 資料都在瀏覽器（localStorage）或首頁已經讀到的作答紀錄，不新增查詢。
 */
export function useContinueCandidate(
  plan: NationalPlan | null,
  answerEntries: CompactAnswerEntry[],
): ContinueCandidate | null {
  const readingStore = useReadingStore();
  const recentChapterQuiz = useRecentChapterQuiz();
  const recentPaperQuiz = useRecentPaperQuiz();
  const [index, setIndex] = useState<QuizIndex | null>(null);

  useEffect(() => {
    if (!plan || answerEntries.length === 0) return;
    let alive = true;
    loadIndex().then(
      (data) => {
        if (alive) setIndex(data);
      },
      () => {
        // 題庫索引失敗時靜默退回本機紀錄，不影響首頁
      },
    );
    return () => {
      alive = false;
    };
  }, [plan, answerEntries.length]);

  const records = useMemo(() => fromCompactAnswerEntries(answerEntries), [answerEntries]);

  const paperCandidate = useMemo<ContinueCandidate | null>(() => {
    if (!plan || !index || records.length === 0) return null;
    const analytics = computeNationalPlanAnalytics(index, plan.scope, records);
    const target = pickContinuePaper(analytics);
    if (!target || target.reason !== "recent_incomplete") return null;

    const stats = analytics.papers[target.paper];
    const serverDayMs = stats && stats.lastDay > 0 ? stats.lastDay * 86_400_000 : 0;
    const localMs =
      recentPaperQuiz && recentPaperQuiz.paper === target.paper ? recentPaperQuiz.updatedAt : 0;
    return {
      label: `${sittingLabel(target.sitting)} ${EXAM_GROUP_LABELS[target.group]}`,
      href: planContinueHref(target),
      updatedAt: Math.max(serverDayMs, localMs),
    };
  }, [plan, index, records, recentPaperQuiz]);

  const readingPos = lastPosition(readingStore);
  const readingCandidate: ContinueCandidate | null = readingPos
    ? { label: readingPos.label, href: chapterHref(readingPos), updatedAt: readingPos.updatedAt ?? 1 }
    : null;

  const chapterQuizCandidate: ContinueCandidate | null = recentChapterQuiz
    ? (() => {
        // 批次 32b #4：還有未答的題就跳到第一題未答；全部答完改成「再練一次」
        const target = resumeTarget(recentChapterQuiz);
        return {
          label: recentChapterQuiz.label,
          href: target.href,
          updatedAt: recentChapterQuiz.updatedAt,
          cta: target.complete ? "再練一次" : undefined,
        };
      })()
    : null;

  const candidates = [readingCandidate, paperCandidate, chapterQuizCandidate].filter(
    (c): c is ContinueCandidate => c !== null,
  );
  candidates.sort((a, b) => b.updatedAt - a.updatedAt);
  return candidates[0] ?? null;
}
