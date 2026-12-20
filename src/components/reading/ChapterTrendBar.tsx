import { ChevronRight } from "lucide-react";
import { BarPlot } from "@/components/ui/bar-chart";
import { FOCUS } from "@/components/ui/primitives";
import type { ChapterTrend } from "@/lib/content";

/** 逐年小長條的繪圖區高度（px）= h-16；長條裡不寫數字，右側放刻度（設計規範「圖表」） */
const TREND_PLOT_PX = 64;

interface ChapterTrendBarProps {
  trend: ChapterTrend;
  /** 章節頁「讀本章」上方預設收合；舊考點頁首維持直接展開 */
  collapsible?: boolean;
}

/**
 * 國考出題趨勢摘要（A-4）：
 * - 資料來自靜態 meta.json（export_all_static.sh 匯出時預先算好，不查資料庫）
 * - 呈現「近 5 年 N 題，前 5 年 M 題」＋兩條對照小長條＋近 10 年逐年小長條
 */
export function ChapterTrendBar({ trend, collapsible = false }: ChapterTrendBarProps) {
  if (trend.total <= 0) return null;

  const { total, recent5, prev5, recentYears, prevYears, yearly } = trend;
  const maxFive = Math.max(recent5, prev5, 1);
  const recentPct = recent5 > 0 ? Math.max(4, Math.round((recent5 / maxFive) * 100)) : 0;
  const prevPct = prev5 > 0 ? Math.max(4, Math.round((prev5 / maxFive) * 100)) : 0;

  // 近 10 年逐年小長條（涵蓋前 5 年與近 5 年）
  const tenYears = yearly.filter(
    (item) => item.year >= prevYears[0] && item.year <= recentYears[1],
  );

  const summaryText = `近 5 年 ${recent5.toLocaleString("zh-TW")} 題，前 5 年 ${prev5.toLocaleString("zh-TW")} 題`;

  const body = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0 flex-1 space-y-2">
        {!collapsible ? (
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="rounded-chip bg-subj-light px-2 py-0.5 text-meta font-semibold text-subj-ink">
              國考章節趨勢
            </span>
            <p className="text-ui font-semibold text-ink-strong tabular-nums">
              {summaryText}
            </p>
            <span className="text-meta text-ink-muted">只算本章題目，不含跨章收錄</span>
          </div>
        ) : (
          <p className="text-meta text-ink-muted">只算本章題目，不含跨章收錄</p>
        )}

        <div className="space-y-1.5" aria-hidden>
          <div className="flex items-center gap-2 text-meta tabular-nums">
            <span className="w-32 shrink-0 whitespace-nowrap text-ink-muted">
              近 5 年（{recentYears[0]}–{recentYears[1]}）
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-inset">
              <div
                className="h-full rounded-full bg-subj-accent"
                style={{ width: `${recentPct}%` }}
              />
            </div>
            <span className="w-12 shrink-0 text-right font-medium text-ink-strong">
              {recent5} 題
            </span>
          </div>
          <div className="flex items-center gap-2 text-meta tabular-nums">
            <span className="w-32 shrink-0 whitespace-nowrap text-ink-muted">
              前 5 年（{prevYears[0]}–{prevYears[1]}）
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-inset">
              <div
                className="h-full rounded-full bg-fill-strong"
                style={{ width: `${prevPct}%` }}
              />
            </div>
            <span className="w-12 shrink-0 text-right text-ink-muted">
              {prev5} 題
            </span>
          </div>
        </div>

        <p className="text-meta text-ink-muted tabular-nums">
          以本章題目統計（歷年共 {total.toLocaleString("zh-TW")} 題）
        </p>
      </div>

      {tenYears.length > 0 && (
        <div className="shrink-0 sm:w-60">
          <BarPlot
            plotPx={TREND_PLOT_PX}
            summary={`${prevYears[0]} 至 ${recentYears[1]} 年各年出題數：${tenYears
              .map((y) => `${y.year}年${y.count}題`)
              .join("、")}`}
            items={tenYears.map((item) => ({
              key: item.year,
              value: item.count,
              fill: item.count === 0 ? "bg-line" : item.year >= recentYears[0] ? "bg-subj-accent" : "bg-fill-strong",
              label: `${item.year} 年 ${item.count} 題`,
            }))}
            startLabel={`${tenYears[0].year} 年`}
            endLabel={`${tenYears[tenYears.length - 1].year} 年`}
          />
        </div>
      )}
    </div>
  );

  if (collapsible) {
    return (
      <details
        data-chapter-trend=""
        className="group mb-4 rounded-card border border-line bg-card"
      >
        <summary
          className={`flex min-h-(--tap) cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1 rounded-card px-4 py-2.5 select-none hover:bg-hover [&::-webkit-details-marker]:hidden ${FOCUS}`}
        >
          <ChevronRight
            size={16}
            aria-hidden
            className="shrink-0 text-ink-muted transition-transform duration-(--dur-fast) group-open:rotate-90 motion-reduce:transition-none"
          />
          <span className="rounded-chip bg-subj-light px-2 py-0.5 text-meta font-semibold text-subj-ink">
            國考章節趨勢
          </span>
          <span className="min-w-0 text-ui font-semibold text-ink-strong tabular-nums">
            {summaryText}
          </span>
          <span className="ml-auto shrink-0 text-meta text-ink-muted group-open:hidden">
            展開趨勢
          </span>
          <span className="ml-auto hidden shrink-0 text-meta text-ink-muted group-open:inline">
            收起
          </span>
        </summary>
        <div className="border-t border-line px-4 py-3.5">{body}</div>
      </details>
    );
  }

  return (
    <section
      aria-label="國考章節趨勢"
      className="mb-4 rounded-card border border-line bg-card px-4 py-3.5"
    >
      {body}
    </section>
  );
}
