import Link from "next/link";
import { BarColumn } from "@/components/ui/bar-chart";
import { DashCard, DashCardTitle } from "@/components/ui/dash-card";
import { FOCUS } from "@/components/ui/primitives";
import type { WeekCompare } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

const STATS_HREF = "/stats?range=7";
/** 近 7 天長條的繪圖區高度（px） */
const WEEK_PLOT_PX = 40;

/** 這週卡要不要出現：完全沒作答過（這週與上週都 0）時不放空卡 */
export function hasWeekData(w: WeekCompare): boolean {
  return w.answered > 0 || w.prev !== null;
}

/** 和上週的差：▲ 增加（correct 色）、▼ 減少（incorrect 色）、持平不上色。顏色一定搭配符號與數字 */
function Delta({ diff, unit }: { diff: number; unit: string }) {
  if (diff === 0) return <span className="text-ink-muted">持平</span>;
  const up = diff > 0;
  return (
    <span className={cn("font-semibold tabular-nums", up ? "text-correct-ink" : "text-incorrect-ink")}>
      {up ? "▲" : "▼"} {Math.abs(diff).toLocaleString("zh-TW")}
      {unit}
    </span>
  );
}

function WeekStat({
  label,
  value,
  compare,
}: {
  label: string;
  value: string;
  /** 沒有上週資料時不給，只顯示這週 */
  compare?: { prev: string; diff: number; unit: string };
}) {
  return (
    <div className="min-w-0">
      <p className="text-meta text-ink-muted">{label}</p>
      {/* 數字與上週對照同一行（空間不夠時才換行）：「這週」卡矮一點，1440×900 的首頁才不用捲 */}
      <p className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <span className="text-display font-semibold leading-tight text-ink-strong tabular-nums">{value}</span>
        {compare && (
          <span className="flex flex-wrap items-baseline gap-x-2 text-meta text-ink-muted tabular-nums">
            <span>上週 {compare.prev}</span>
            <Delta diff={compare.diff} unit={compare.unit} />
          </span>
        )}
      </p>
    </div>
  );
}

/**
 * 首頁「這週」卡（批次 27b，電腦、iPad 才有；手機不放數字卡）：
 * 左邊近 7 天每日作答長條（數字放長條裡），右邊作答題數與正確率，各附上週對照。
 * 上週的數字來自 user_activity.days 的每日資料（computeWeekCompare），沒有上週資料時只顯示這週。
 */
export function HomeWeekCard({ week }: { week: WeekCompare }) {
  const { daily, answered, accuracy, prev } = week;
  const max = Math.max(1, ...daily.map((d) => d.total));
  const summary = daily.map((d) => `${d.label} ${d.total} 題`).join("、");
  const answeredCompare = prev
    ? { prev: `${prev.answered.toLocaleString("zh-TW")} 題`, diff: answered - prev.answered, unit: " 題" }
    : undefined;
  // 正確率的差用「個百分點」；任一週沒有正確率（沒作答）時不比
  const accuracyCompare =
    prev && prev.accuracy != null && accuracy != null
      ? { prev: `${prev.accuracy}%`, diff: accuracy - prev.accuracy, unit: " 個百分點" }
      : undefined;

  return (
    <DashCard padding="sm" className="h-full text-left lg:p-3.5">
      <DashCardTitle
        className="mb-2"
        action={
          <Link
            href={STATS_HREF}
            className={cn(
              "relative inline-flex items-center rounded-btn text-meta font-medium text-ink-muted no-underline transition-colors duration-(--dur-fast) after:absolute after:-inset-2.5 hover:text-blue-deep",
              FOCUS,
            )}
          >
            看統計 ›
          </Link>
        }
      >
        這週
      </DashCardTitle>
      <div className="flex items-end gap-6 lg:gap-10">
        <div className="w-56 shrink-0 lg:w-72">
          <div
            role="img"
            aria-label={`近 7 天每日作答：${summary}`}
            className="flex items-end gap-1.5"
            style={{ height: WEEK_PLOT_PX }}
          >
            {daily.map((d) => (
              <BarColumn
                key={d.label}
                value={d.total}
                max={max}
                plotPx={WEEK_PLOT_PX}
                fill={d.total > 0 ? "bg-blue-accent" : "bg-fill-strong"}
                title={`${d.label}：${d.total} 題`}
              />
            ))}
          </div>
          <div aria-hidden className="mt-1 flex justify-between text-meta text-ink-muted tabular-nums">
            <span>{daily[0]?.label}</span>
            <span>{daily[daily.length - 1]?.label}</span>
          </div>
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-4 pb-0.5">
          <WeekStat label="作答" value={`${answered.toLocaleString("zh-TW")} 題`} compare={answeredCompare} />
          <WeekStat label="正確率" value={accuracy == null ? "—" : `${accuracy}%`} compare={accuracyCompare} />
        </div>
      </div>
    </DashCard>
  );
}
