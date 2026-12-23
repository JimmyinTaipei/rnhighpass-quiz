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
import { withResumeParam } from "@/lib/quiz-resume";
import { useResumableQuiz } from "@/lib/use-quiz-resume";
import { chapterHref, lastPosition, useReadingStore } from "@/lib/reading-position";
import { useAbandonedPapers, useRecentPaperQuiz } from "@/lib/recent-quiz";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS } from "@/lib/subject-groups";

export interface ContinueCandidate {
  kind?: "reading" | "firstPaper" | "paper" | "quiz";
  label: string;
  /** 續答目前位置，例：「第 4／20 題」 */
  progressLabel?: string;
  href: string;
  updatedAt: number;
  /** 按鈕文字：閱讀「繼續讀」、有效練習「繼續刷題」、已完成「再練一次」 */
  cta?: string;
  complete?: boolean;
}

/**
 * 首頁「繼續上次」要去哪（H-5，D2 / UT-0 更新）：
 * 依最近一次活動時間挑選：知識頁閱讀、做到一半的考卷（國考目標繼續算法）、同帳號最近一輪章節／自選刷題；三者皆無則 resume 為 null。另列零作答的國考入口，避免蓋掉本機續答。
 * 有未完成的刷題時另外列出閱讀與刷題（alongside）：看過考題分頁或往下捲都會更新閱讀時間，不能因此找不到還沒做完的那一輪。
 * 資料都在瀏覽器（localStorage）或首頁已經讀到的作答紀錄，不新增 Supabase 查詢。
 */
export function useContinueCandidate(
  plan: NationalPlan | null,
  answerEntries: CompactAnswerEntry[],
  userId?: string | null,
) {
  const readingStore = useReadingStore(userId ?? "guest");
  const resumableQuiz = useResumableQuiz(userId ?? null);
  const recentPaperQuiz = useRecentPaperQuiz();
  const abandonedPapers = useAbandonedPapers();
  const [index, setIndex] = useState<QuizIndex | null>(null);

  useEffect(() => {
    if (!plan) return;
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
  }, [plan]);

  const records = useMemo(() => fromCompactAnswerEntries(answerEntries), [answerEntries]);

  const paperCandidate = useMemo<ContinueCandidate | null>(() => {
    if (!plan || !index) return null;
    const analytics = computeNationalPlanAnalytics(index, plan.scope, records);
    const target = pickContinuePaper(analytics, { excludePapers: abandonedPapers });
    if (!target) return null;
    const first = records.length === 0;
    if (!first && target.reason !== "recent_incomplete") return null;

    const stats = analytics.papers[target.paper];
    const serverDayMs = stats && stats.lastDay > 0 ? stats.lastDay * 86_400_000 : 0;
    const localMs =
      recentPaperQuiz && recentPaperQuiz.paper === target.paper ? recentPaperQuiz.updatedAt : 0;
    return {
      kind: first ? "firstPaper" : "paper",
      label: `${sittingLabel(target.sitting)} ${EXAM_GROUP_LABELS[target.group]}`,
      href: planContinueHref(target),
      updatedAt: Math.max(serverDayMs, localMs),
      cta: first ? "開始" : "繼續",
    };
  }, [plan, index, records, recentPaperQuiz, abandonedPapers]);

  const readingPos = lastPosition(readingStore);
  const readingCandidate: ContinueCandidate | null = readingPos
    ? {
        kind: "reading",
        label: readingPos.label,
        href: chapterHref(readingPos),
        updatedAt: readingPos.updatedAt ?? 1,
        cta: "繼續讀",
      }
    : null;

  const chapterQuizCandidate: ContinueCandidate | null = resumableQuiz
    ? resumableQuiz.complete
      ? {
          kind: "quiz",
          label: resumableQuiz.label,
          href: resumableQuiz.baseHref,
          updatedAt: resumableQuiz.updatedAt,
          cta: "再練一次",
          complete: true,
        }
      : {
          kind: "quiz",
          label: resumableQuiz.label,
          progressLabel: `第 ${resumableQuiz.currentIndex + 1}／${resumableQuiz.questionIds.length} 題`,
          href: withResumeParam(resumableQuiz.baseHref, resumableQuiz.roundId),
          updatedAt: resumableQuiz.updatedAt,
          cta: "繼續刷題",
          complete: false,
        }
    : null;

  const firstPaper = paperCandidate?.kind === "firstPaper" ? paperCandidate : null;
  const candidates = [readingCandidate, firstPaper ? null : paperCandidate, chapterQuizCandidate].filter(
    (c): c is ContinueCandidate => c !== null,
  );
  candidates.sort((a, b) => b.updatedAt - a.updatedAt);
  const resume = candidates[0] ?? null;
  const alongside =
    chapterQuizCandidate && !chapterQuizCandidate.complete
      ? candidates.filter((c) => c !== resume && (c === readingCandidate || c === chapterQuizCandidate))
      : [];
  return { resume, alongside, firstPaper };
}
