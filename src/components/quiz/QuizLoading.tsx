import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/primitives";
import { SlowHint } from "@/components/ui/SlowHint";

/** 各作答頁共用的載入畫面：外框和作答頁相同(頂列、題卡、選項)，題目出來時不跳動 */
export default function QuizLoading() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <div role="status" className="mb-4 flex items-center gap-2 text-ui text-ink">
        <Spinner /> 正在出題…
      </div>
      <SlowHint className="mb-4 text-meta text-ink-muted empty:hidden" />
      <div aria-hidden className="rounded-card border border-line bg-card p-4 sm:p-5">
        <Skeleton className="mb-4 h-5 w-32" />
        <Skeleton className="mb-2 h-5 w-full" />
        <Skeleton className="mb-6 h-5 w-3/4" />
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      </div>
    </main>
  );
}
