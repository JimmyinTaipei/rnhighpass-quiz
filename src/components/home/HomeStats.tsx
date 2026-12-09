import Link from "next/link";
import { DashCard, DashCardTitle } from "@/components/ui/dash-card";
import { FOCUS } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface HomeStatsData {
  answered: number;
  /** 0–100；沒有作答時 null */
  accuracy: number | null;
  /** 答錯題次 */
  wrong: number;
  /** 近 7 天每日作答（舊到新） */
  daily: { label: string; total: number }[];
}

const STATS_HREF = "/stats?range=7";

/** 數字小卡：一個數字＋說明，整張可點去 /stats（細節在那裡） */
export function HomeStatTile({
  label,
  value,
  tone,
  className,
}: {
  label: string;
  value: React.ReactNode;
  tone?: "incorrect";
  className?: string;
}) {
  return (
    <Link href={STATS_HREF} className={cn("group block rounded-card no-underline", FOCUS, className)}>
      <DashCard
        as="div"
        padding="sm"
        className="flex h-full flex-col justify-center text-left group-hover:bg-hover/90 lg:p-3.5"
      >
        <p className="text-meta text-ink-muted">{label}</p>
        <p className={cn("mt-0.5 text-display font-semibold tabular-nums", tone === "incorrect" ? "text-incorrect-ink" : "text-ink-strong")}>
          {value}
        </p>
      </DashCard>
    </Link>
  );
}

/** 近 7 天每日作答的迷你長條圖；一天都沒有作答時由呼叫端不放 */
export function HomeMiniBars({ daily }: { daily: HomeStatsData["daily"] }) {
  const max = Math.max(1, ...daily.map((d) => d.total));
  const summary = daily.map((d) => `${d.label} ${d.total} 題`).join("、");
  return (
    <DashCard padding="sm" className="h-full text-left lg:p-3.5">
      <DashCardTitle href={STATS_HREF} className="mb-1">
        近 7 天每日作答
      </DashCardTitle>
      <div role="img" aria-label={`近 7 天每日作答：${summary}`} className="flex h-10 items-end gap-1.5">
        {daily.map((d) => (
          <div
            key={d.label}
            title={`${d.label}：${d.total} 題`}
            className={cn("min-h-0.5 flex-1 rounded-t-chip", d.total > 0 ? "bg-blue-accent" : "bg-fill-strong")}
            style={{ height: `${Math.max(4, Math.round((d.total / max) * 100))}%` }}
          />
        ))}
      </div>
      <div aria-hidden className="mt-1 flex justify-between text-caption text-ink-muted tabular-nums">
        <span>{daily[0]?.label}</span>
        <span>{daily[daily.length - 1]?.label}</span>
      </div>
    </DashCard>
  );
}
