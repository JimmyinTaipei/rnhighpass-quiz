import { CalendarCheck } from "lucide-react";
import { Card, LinkButton } from "@/components/ui/primitives";
import { getCurrentUser } from "@/lib/data";
import { loadReviewSchedule } from "@/lib/notebook-data";

/** 首頁「今天該複習 N 題」(間隔複習，只算錯題)。未登入、沒有錯題排程時不顯示 */
export async function HomeReviewCard() {
  const user = await getCurrentUser();
  if (!user) return null;
  const { due, upcoming, graduated } = await loadReviewSchedule();
  const tomorrow = upcoming[0] ?? 0;
  if (due.length === 0 && tomorrow === 0 && graduated === 0) return null;

  return (
    <Card padding="sm" className="w-full max-w-md text-left">
      <div className="flex items-center gap-3">
        <CalendarCheck size={22} aria-hidden className="shrink-0 text-blue-accent" />
        <div className="min-w-0 flex-1">
          <h2 className="text-ui font-semibold text-ink-strong">
            {due.length > 0 ? `今天該複習 ${due.length} 題` : "今天的複習都做完了"}
          </h2>
          <p className="text-meta text-ink-muted">
            錯題依記憶間隔排程{tomorrow > 0 && `・明天 ${tomorrow} 題`}
            {graduated > 0 && `・已熟記 ${graduated} 題`}
          </p>
        </div>
        {due.length > 0 && (
          <LinkButton href="/quiz/review?source=due" variant="primary">
            開始
          </LinkButton>
        )}
      </div>
    </Card>
  );
}
