import type { ChapterTrend } from "@/lib/content";

interface ChapterTrendBarProps {
  trend: ChapterTrend;
}

/**
 * 考點地圖頁首的國考出題趨勢摘要（A-4）：
 * - 資料來自靜態 meta.json（export_all_static.sh 匯出時預先算好，不查資料庫）
 * - 呈現「近 5 年 N 題，前 5 年 M 題」＋兩條對照小長條＋近 10 年逐年小長條
 */
export function ChapterTrendBar({ trend }: ChapterTrendBarProps) {
  if (trend.total <= 0) return null;

  const { total, recent5, prev5, recentYears, prevYears, yearly } = trend;
  const maxFive = Math.max(recent5, prev5, 1);
  const recentPct = recent5 > 0 ? Math.max(4, Math.round((recent5 / maxFive) * 100)) : 0;
  const prevPct = prev5 > 0 ? Math.max(4, Math.round((prev5 / maxFive) * 100)) : 0;

  // 近 10 年逐年小長條（涵蓋前 5 年與近 5 年）
  const tenYears = yearly.filter(
    (item) => item.year >= prevYears[0] && item.year <= recentYears[1],
  );
  const maxYearCount = Math.max(1, ...tenYears.map((item) => item.count));

  return (
    <section
      aria-label="國考出題趨勢"
      className="mb-4 rounded-card border border-line bg-card px-4 py-3.5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="rounded-chip bg-subj-light px-2 py-0.5 text-meta font-semibold text-subj-ink">
              國考趨勢
            </span>
            <p className="text-ui font-semibold text-ink-strong tabular-nums">
              近 5 年 {recent5.toLocaleString("zh-TW")} 題，前 5 年{" "}
              {prev5.toLocaleString("zh-TW")} 題
            </p>
          </div>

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
            以本章主章題統計（歷年共 {total.toLocaleString("zh-TW")} 題）
          </p>
        </div>

        {tenYears.length > 0 && (
          <div className="shrink-0 sm:w-52">
            <div
              className="flex h-16 items-end gap-1"
              role="img"
              aria-label={`${prevYears[0]} 至 ${recentYears[1]} 年各年出題數：${tenYears
                .map((y) => `${y.year}年${y.count}題`)
                .join("、")}`}
            >
              {tenYears.map((item) => {
                const isRecent = item.year >= recentYears[0];
                const pct =
                  item.count > 0
                    ? Math.max(12, Math.round((item.count / maxYearCount) * 100))
                    : 4;
                return (
                  <div
                    key={item.year}
                    title={`${item.year} 年　${item.count} 題`}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                  >
                    <span className="text-meta leading-none tabular-nums text-ink-muted">{item.count}</span>
                    <div
                      className={`mt-0.5 w-full rounded-chip ${
                        item.count === 0
                          ? "bg-line"
                          : isRecent
                            ? "bg-subj-accent"
                            : "bg-fill-strong"
                      }`}
                      style={{ height: `calc((100% - 1rem) * ${pct} / 100)` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-1 flex items-center justify-between text-meta text-ink-muted tabular-nums">
              <span>{tenYears[0].year} 年</span>
              <span>{tenYears[tenYears.length - 1].year} 年</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
