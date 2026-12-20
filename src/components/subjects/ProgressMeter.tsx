"use client";

import { ProgressBar } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAnswerProgress } from "@/lib/quiz-index";
import { useShowOverallProgress } from "@/lib/use-overall-progress";
import { cn } from "@/lib/utils";

/**
 * 科目卡與科目總覽的進度條：已做的主章題／主章題(規格 A：進度只算主章)。
 * 沒登入或還沒讀到作答紀錄時不畫，版面不留空位以外的東西。
 * showStats=true（A-4 科目頁章節列）：顯示「已做 N／M 題」與「正確率 XX%」。
 */
export function ProgressMeter({
  subjectId,
  chapterId,
  total,
  label,
  showStats = false,
  reserveSpace = false,
  className,
}: {
  subjectId?: string;
  chapterId?: number;
  total: number;
  label: string;
  showStats?: boolean;
  /** 科目卡片預留進度條固定高度，避免資料載入後突然撐開造成 CLS（Muse #13） */
  reserveSpace?: boolean;
  className?: string;
}) {
  const { loggedIn } = useViewer();
  const showOverallProgress = useShowOverallProgress() && loggedIn;
  const progress = useAnswerProgress(showOverallProgress);
  if (total === 0) return null;
  if (!showOverallProgress || !progress) {
    if (!reserveSpace || showStats) return null;
    return (
      <span aria-hidden className={cn("flex h-5 items-center gap-2", className)}>
        {showOverallProgress && !progress && (
          <>
            <Skeleton className="h-1.5 flex-1 rounded-full" />
            <Skeleton className="h-3.5 w-10 shrink-0 rounded-full" />
          </>
        )}
      </span>
    );
  }
  const done = Math.min(
    total,
    chapterId != null
      ? (progress.byChapter.get(chapterId) ?? 0)
      : (progress.bySubject.get(subjectId ?? "") ?? 0),
  );
  const correct = Math.min(
    done,
    chapterId != null
      ? (progress.correctByChapter.get(chapterId) ?? 0)
      : (progress.correctBySubject.get(subjectId ?? "") ?? 0),
  );
  const pct = Math.round((done / total) * 100);
  // 做過但不到 1% 寫「<1%」，只有沒做過才是 0%（批次 32b #6）
  const pctText = done > 0 && pct < 1 ? "<1%" : `${pct}%`;
  const accuracy = done > 0 ? Math.round((correct / done) * 100) : null;

  if (showStats) {
    return (
      <span className={cn("flex flex-col gap-1.5", className)}>
        <ProgressBar
          value={done}
          max={total}
          label={`${label} 已做 ${done}／${total} 題（${pctText}）`}
          tone="subject"
        />
        <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-meta tabular-nums">
          <span className="text-ink-muted">
            已做 {done.toLocaleString("zh-TW")}／{total.toLocaleString("zh-TW")} 題
          </span>
          <span
            className={cn(
              // 已做少於 5 題樣本太少，正確率用灰字不用紅字（批次 32b #8）
              accuracy === null || done < 5
                ? "text-ink-muted"
                : accuracy < 60
                  ? "font-semibold text-incorrect-ink"
                  : "font-medium text-ink-strong",
            )}
          >
            {accuracy !== null ? `正確率 ${accuracy}%` : "尚未作答"}
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className={cn("flex h-5 items-center gap-2", className)}>
      <ProgressBar value={done} max={total} label={`${label} 已做 ${pctText}`} tone="subject" className="flex-1" />
      <span className="shrink-0 text-meta tabular-nums text-ink-muted" title={`已做 ${done}／主章 ${total} 題`}>
        已做 {pctText}
      </span>
    </span>
  );
}

const RING_SIZE = 64;
const RING_STROKE = 5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2 - 1; // 28.5px → 52px 內徑，三位數 /159 放大後仍寬裕
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * 科目頁章節卡右側 64px 進度圈（12-20 R7）：
 * - 垂直跨整張卡的內容高度（章名＋按鈕列），圈內數字放大至 text-ui／text-meta
 * - 已登入有作答：科目色進度弧＋圈內「8 /62」，title 顯示正確率
 * - 已登入未作答：灰色空圈＋圈內「0 /62」
 * - 未登入或關閉整體進度：灰色空圈＋圈內「62 題」（唯一顯示總題數的位置）
 * - 沿用 useAnswerProgress（0 新增 Supabase 查詢）
 */
export function ChapterProgressRing({
  chapterId,
  total,
}: {
  chapterId: number;
  total: number;
}) {
  const { loggedIn } = useViewer();
  const showOverallProgress = useShowOverallProgress() && loggedIn;
  const progress = useAnswerProgress(showOverallProgress);

  const showAnswered = showOverallProgress && progress !== null;
  const done = showAnswered ? Math.min(total, progress.byChapter.get(chapterId) ?? 0) : 0;
  const correct = showAnswered ? Math.min(done, progress.correctByChapter.get(chapterId) ?? 0) : 0;
  const accuracy = done > 0 ? Math.round((correct / done) * 100) : null;

  const state: "answered" | "unanswered" | "guest" = !showAnswered
    ? "guest"
    : done > 0
      ? "answered"
      : "unanswered";

  const ratio = showAnswered && total > 0 && done > 0 ? Math.min(1, Math.max(0.04, done / total)) : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - ratio);

  const totalFmt = total.toLocaleString("zh-TW");
  const doneFmt = done.toLocaleString("zh-TW");
  const ariaLabel = showAnswered
    ? `已答 ${doneFmt} 題，共 ${totalFmt} 題`
    : `本章 ${totalFmt} 題`;
  const title = !showAnswered
    ? `本章題目 ${totalFmt} 題`
    : done > 0 && accuracy !== null
      ? `已答 ${doneFmt}／${totalFmt} 題，正確率 ${accuracy}%`
      : `尚未作答（共 ${totalFmt} 題）`;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      title={title}
      data-chapter-progress-ring={state}
      className="relative z-10 inline-flex size-16 shrink-0 items-center justify-center self-center"
    >
      <svg
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        className="size-16 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          strokeWidth={RING_STROKE}
          className="stroke-line"
        />
        {ratio > 0 && (
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            fill="none"
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="stroke-subj-accent transition-[stroke-dashoffset] duration-(--dur) ease-(--ease-out)"
          />
        )}
      </svg>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center leading-none tabular-nums"
      >
        {showAnswered ? (
          <>
            <span
              className={cn(
                "text-ui font-bold leading-none",
                done > 0 ? "text-subj-deep" : "text-ink-muted",
              )}
            >
              {done}
            </span>
            <span className="mt-0.5 text-meta leading-none text-ink-muted">
              /{total}
            </span>
          </>
        ) : (
          <>
            <span className="text-ui font-bold leading-none text-ink-strong">
              {total}
            </span>
            <span className="mt-0.5 text-meta leading-none text-ink-muted">
              題
            </span>
          </>
        )}
      </span>
    </div>
  );
}
