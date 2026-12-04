import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { FOCUS } from "@/components/ui/primitives";
import { getLastVisit } from "@/lib/last-visit";
import { cn } from "@/lib/utils";

/**
 * 首頁的「繼續閱讀」:只有登入者、且有紀錄時才出現。
 * 只指向上次開啟的那一頁,不計算閱讀進度。
 */
export async function ContinueLastVisit() {
  const last = await getLastVisit();
  if (!last) return null;
  return (
    <Link
      href={`/learn/${last.slug}`}
      className={cn(
        "mb-6 flex items-center gap-3 rounded-card border border-line bg-sidebar px-4 py-3 transition-colors duration-(--dur-fast) hover:bg-hover motion-reduce:transition-none",
        FOCUS,
      )}
    >
      <BookOpen size={18} aria-hidden className="shrink-0 text-ink-muted" />
      <span className="min-w-0 flex-1">
        <span className="block text-meta text-ink-muted">繼續閱讀</span>
        <span className="block truncate text-ui font-medium text-ink-strong">{last.title}</span>
      </span>
      <ArrowRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
    </Link>
  );
}
