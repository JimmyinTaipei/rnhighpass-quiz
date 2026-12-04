"use client";

import { ProgressBar } from "@/components/ui/primitives";
import { useAnswerProgress } from "@/lib/quiz-index";

/**
 * 科目卡與科目總覽的進度條：已做的主章題／主章題(規格 A：進度只算主章)。
 * 沒登入或還沒讀到作答紀錄時不畫，版面不留空位以外的東西。
 */
export function ProgressMeter({
  subjectId,
  chapterId,
  total,
  label,
  className,
}: {
  subjectId?: string;
  chapterId?: number;
  total: number;
  label: string;
  className?: string;
}) {
  const progress = useAnswerProgress();
  if (!progress || total === 0) return null;
  const done = Math.min(
    total,
    chapterId != null ? (progress.byChapter.get(chapterId) ?? 0) : (progress.bySubject.get(subjectId ?? "") ?? 0),
  );
  const pct = Math.round((done / total) * 100);
  return (
    <span className={`flex items-center gap-2 ${className ?? ""}`}>
      <ProgressBar value={done} max={total} label={`${label} 已做 ${pct}%`} tone="subject" className="flex-1" />
      <span className="shrink-0 text-meta tabular-nums text-ink-muted" title={`已做 ${done}／主章 ${total} 題`}>
        已做 {pct}%
      </span>
    </span>
  );
}
