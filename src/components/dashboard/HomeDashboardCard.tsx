import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card, FOCUS, SectionTitle, Stat } from "@/components/ui/primitives";
import { getCurrentUser } from "@/lib/data";
import { parsePeriod } from "@/lib/dashboard";
import { loadDashboard } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

/** 首頁的精簡儀表板：近 7 天概況 + 前 3 個弱點。未登入或沒有作答紀錄時不顯示。 */
export async function HomeDashboardCard() {
  const user = await getCurrentUser();
  if (!user) return null;
  const { dashboard, states } = await loadDashboard(parsePeriod({ range: "7" }));
  if (states.length === 0) return null;

  const { kpi } = dashboard;
  const weakSpots = [
    ...dashboard.weakChapters.map((c) => ({ key: `c${c.chapterId}`, label: `${c.subjectName} ${c.label}`, n: c.wrongQuestions })),
    ...dashboard.weakTags.map((t) => ({ key: `t${t.type}${t.value}`, label: `#${t.value}`, n: t.wrongQuestions })),
  ]
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);
  const wrong7 = dashboard.daily.slice(-7).reduce((n, d) => n + d.wrong, 0);

  return (
    <Link
      href="/stats?range=7"
      className={cn("group block w-full max-w-md rounded-card text-left no-underline", FOCUS)}
    >
      <Card as="div" padding="sm" className="transition-colors duration-(--dur-fast) group-hover:bg-hover">
        <SectionTitle className="mb-3" action={<ChevronRight size={16} aria-hidden className="text-ink-muted" />}>
          近 7 天學習概況
        </SectionTitle>
        <div className="mb-3 grid grid-cols-3 gap-2 text-center">
          <Stat value={kpi.answered} label="作答" />
          <Stat value={kpi.accuracy == null ? "—" : `${kpi.accuracy}%`} label="正確率" />
          <Stat value={<span className="text-incorrect-ink">{wrong7}</span>} label="答錯題次" />
        </div>
        {weakSpots.length > 0 && (
          <div className="border-t border-line pt-2">
            <p className="mb-1 text-meta text-ink-muted">最需要加強</p>
            <ul className="space-y-0.5">
              {weakSpots.map((w) => (
                <li key={w.key} className="flex justify-between gap-2 text-ui">
                  <span className="truncate text-ink-strong">{w.label}</span>
                  <span className="shrink-0 text-meta text-incorrect-ink tabular-nums">錯 {w.n} 題</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </Link>
  );
}
