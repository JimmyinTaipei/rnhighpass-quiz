"use client";

import { ProgressBar } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Skeleton } from "@/components/ui/Skeleton";
import { answeredCountText } from "@/lib/question-sets";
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

/**
 * 科目頁章節卡第二行右側「已答 N 題」（R4）：
 * 沿用 useAnswerProgress（不新增 Supabase 查詢），未登入、關閉進度、載入中或尚無作答（0 題）時不顯示。
 */
export function ChapterAnsweredCount({
  chapterId,
  total,
}: {
  chapterId: number;
  total: number;
}) {
  const { loggedIn } = useViewer();
  const showOverallProgress = useShowOverallProgress() && loggedIn;
  const progress = useAnswerProgress(showOverallProgress);
  if (total === 0 || !showOverallProgress || !progress) return null;

  const done = Math.min(total, progress.byChapter.get(chapterId) ?? 0);
  if (done <= 0) return null;

  const correct = Math.min(done, progress.correctByChapter.get(chapterId) ?? 0);
  const accuracy = Math.round((correct / done) * 100);
  const title = `已答 ${done.toLocaleString("zh-TW")}／${total.toLocaleString("zh-TW")} 題，正確率 ${accuracy}%`;

  return (
    <span
      className="shrink-0 whitespace-nowrap text-meta font-medium text-subj-ink tabular-nums"
      title={title}
    >
      {answeredCountText(done)}
    </span>
  );
}
