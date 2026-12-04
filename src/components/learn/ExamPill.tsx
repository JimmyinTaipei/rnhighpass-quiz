import { questionCountText } from "@/lib/question-sets";

/** 相關國考題數膠囊(與 chip 選中狀態同色同形、略小);0 題不顯示 */
export function ExamPill({ count }: { count?: number }) {
  if (!count) return null;
  return (
    <span title={questionCountText("S6", count)} className="shrink-0 whitespace-nowrap rounded-full bg-blue-deep px-2 py-0.5 text-meta font-medium tabular-nums text-on-deep">
      {count} 題
    </span>
  );
}
