import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { DashCard, DashCardTitle } from "@/components/ui/dash-card";
import type { ExamGroupId } from "@/lib/subject-groups";
import { Badge, FOCUS } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface WeakRow {
  id: number;
  subjectName: string;
  group?: ExamGroupId;
  label: string;
  wrong: number;
}

/** 弱點章節（前 3）：點一列直接去練那一章；標題去 /stats 看完整清單 */
export function HomeWeakCard({ rows }: { rows: WeakRow[] }) {
  return (
    <DashCard className="h-full text-left">
      <DashCardTitle href="/stats?range=7">最需要加強的章節</DashCardTitle>
      <ul className="-mx-2 divide-y divide-line">
        {rows.map((w) => (
          <li key={w.id} data-group={w.group}>
            <Link
              href={`/chapters/${w.id}/quiz`}
              className={cn(
                "relative flex min-h-10 items-center gap-2 rounded-btn px-2 py-1.5 no-underline transition-colors duration-(--dur-fast) hover:bg-hover",
                FOCUS,
              )}
            >
              <Badge tone="subject">{w.subjectName}</Badge>
              <span className="min-w-0 flex-1 truncate text-ui text-ink-strong">{w.label}</span>
              <span className="shrink-0 text-meta text-incorrect-count tabular-nums">錯 {w.wrong} 題</span>
              <ChevronRight size={15} aria-hidden className="shrink-0 text-ink-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </DashCard>
  );
}
