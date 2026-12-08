"use client";

import { useEffect, useMemo, useState } from "react";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { LinkButton } from "@/components/ui/primitives";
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
import { useRecentChapterQuiz, useRecentPaperQuiz } from "@/lib/recent-quiz";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS } from "@/lib/subject-groups";

interface ContinueCandidate {
  label: string;
  href: string;
  updatedAt: number;
}

interface HomeHeroActionsViewProps {
  isLoggedIn: boolean;
  plan: NationalPlan | null;
  answerEntries: CompactAnswerEntry[];
}

/**
 * 未登入的兩列按鈕（19a）：
 * 第一列「開始讀書」＋「使用 Google 登入」並排；第二列「繼續：XXX」單獨一列、寬度等於上一列合計
 * 電腦版固定 220＋12＋220＝452px；手機上下排、同寬（390 寬並排會太擠）
 */
function LoggedOutHeroActions({ winner }: { winner: ContinueCandidate | null }) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 md:w-[452px] md:max-w-none">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <LinkButton
          href="/subjects"
          variant={winner ? "gray" : "primary"}
          size="lg"
          className="h-12 w-full"
        >
          開始讀書
        </LinkButton>
        <GoogleLoginButton tone="secondary" fill />
      </div>
      {winner && (
        <LinkButton
          href={winner.href}
          variant="primary"
          size="lg"
          title={`繼續：${winner.label}`}
          className="h-12 w-full max-w-full"
        >
          <span className="truncate">繼續：{winner.label}</span>
        </LinkButton>
      )}
    </div>
  );
}

export function HomeHeroActionsFallback({ isLoggedIn }: { isLoggedIn: boolean }) {
  if (!isLoggedIn) return <LoggedOutHeroActions winner={null} />;
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3 md:max-w-none md:flex-row md:flex-wrap md:justify-center">
      <LinkButton href="/subjects" variant="primary" size="lg" className="h-12 w-full md:w-[220px]">
        開始讀書
      </LinkButton>
    </div>
  );
}

/**
 * 首頁 hero 按鈕列（H-5）：
 * - 依最近一次活動時間挑選：知識頁閱讀（ContinueReading）、做到一半的考卷（國考目標繼續算法）、章節測驗
 * - 有「繼續：〈名稱〉」時為唯一 primary 按鈕，「開始讀書」改為 gray；三者皆無時維持「開始讀書」為 primary
 */
export function HomeHeroActionsView({
  isLoggedIn,
  plan,
  answerEntries,
}: HomeHeroActionsViewProps) {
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
        // 題庫索引失敗時靜默退回本機紀錄，不影響首頁主按鈕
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
    const updatedAt = Math.max(serverDayMs, localMs);

    return {
      label: `${sittingLabel(target.sitting)} ${EXAM_GROUP_LABELS[target.group]}`,
      href: planContinueHref(target),
      updatedAt,
    };
  }, [plan, index, records, recentPaperQuiz]);

  const readingPos = lastPosition(readingStore);
  const readingCandidate: ContinueCandidate | null = readingPos
    ? {
        label: readingPos.label,
        href: chapterHref(readingPos),
        updatedAt: readingPos.updatedAt ?? 1,
      }
    : null;

  const chapterQuizCandidate: ContinueCandidate | null = recentChapterQuiz
    ? {
        label: recentChapterQuiz.label,
        href: recentChapterQuiz.href,
        updatedAt: recentChapterQuiz.updatedAt,
      }
    : null;

  const candidates = [readingCandidate, paperCandidate, chapterQuizCandidate].filter(
    (c): c is ContinueCandidate => c !== null,
  );
  candidates.sort((a, b) => b.updatedAt - a.updatedAt);
  const winner = candidates[0] ?? null;

  if (!isLoggedIn) return <LoggedOutHeroActions winner={winner} />;

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3 md:max-w-none md:flex-row md:flex-wrap md:justify-center">
      {winner ? (
        <>
          <LinkButton
            href={winner.href}
            variant="primary"
            size="lg"
            title={`繼續：${winner.label}`}
            className="h-12 w-full max-w-full md:w-auto md:min-w-[220px] md:max-w-md"
          >
            <span className="truncate">繼續：{winner.label}</span>
          </LinkButton>
          <LinkButton
            href="/subjects"
            variant="gray"
            size="lg"
            className="h-12 w-full md:w-auto md:min-w-[140px]"
          >
            開始讀書
          </LinkButton>
        </>
      ) : (
        <LinkButton href="/subjects" variant="primary" size="lg" className="h-12 w-full md:w-[220px]">
          開始讀書
        </LinkButton>
      )}
    </div>
  );
}
