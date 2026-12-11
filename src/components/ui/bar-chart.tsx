import { barHeightPx, niceTicks } from "@/lib/bar-chart";
import { cn } from "@/lib/utils";

// 長條圖（原 33b-3）：長條裡不寫數字；右側放淺灰刻度數字，每個刻度一條橫向虛線貫穿繪圖區，0 那條用實線當底線。
// 每根長條的實際題數放在 title 與 aria-label。這個檔案沒有 "use client"：server 元件可以直接用。
// 規則：docs/網站/UI/設計規範.md「圖表」。

export interface BarItem {
  key: string | number;
  value: number;
  /** 長條底色的 token class */
  fill: string;
  /** hover 與螢幕閱讀器讀的文字，例「112 年 1 題」 */
  label: string;
}

/** 刻度數字欄寬（右側） */
const TICK_COL = "w-6";
/** 刻度數字高度的一半（13px 字級）：上下各留，最上與最下的數字才不會被切掉 */
const TICK_PAD_PX = 7;

/**
 * 一整張長條圖：繪圖區（虛線刻度＋長條）＋右側刻度數字＋下方起訖標籤。
 * 長條高度以最上面一條刻度為 100%，所以長條頂端會對齊刻度線。
 */
export function BarPlot({
  items,
  plotPx,
  gapClass = "gap-1",
  summary,
  startLabel,
  endLabel,
}: {
  items: BarItem[];
  /** 繪圖區高度（px） */
  plotPx: number;
  gapClass?: string;
  /** 整張圖的文字摘要（螢幕閱讀器） */
  summary: string;
  startLabel?: string;
  endLabel?: string;
}) {
  const max = Math.max(0, ...items.map((i) => i.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  return (
    <div role="group" aria-label={summary}>
      <div className="flex gap-1.5" style={{ paddingBlock: TICK_PAD_PX }}>
        <div className="relative min-w-0 flex-1" style={{ height: plotPx }}>
          {ticks.map((t) => (
            <div
              key={t}
              aria-hidden
              className={cn("absolute inset-x-0 border-t border-line", t > 0 && "border-dashed")}
              style={{ bottom: `${(t / top) * 100}%` }}
            />
          ))}
          <div className={cn("absolute inset-0 flex items-end", gapClass)}>
            {items.map((item) => (
              <div
                key={item.key}
                role="img"
                aria-label={item.label}
                title={item.label}
                className="relative h-full min-w-0 flex-1"
              >
                <div
                  className={cn("absolute inset-x-0 bottom-0 rounded-t-chip", item.fill)}
                  style={{ height: barHeightPx(item.value, top, plotPx) }}
                />
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden className={cn("relative shrink-0", TICK_COL)} style={{ height: plotPx }}>
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 translate-y-1/2 text-meta leading-none text-ink-muted tabular-nums"
              style={{ bottom: `${(t / top) * 100}%` }}
            >
              {t}
            </span>
          ))}
        </div>
      </div>
      {(startLabel || endLabel) && (
        <div aria-hidden className="mt-0.5 flex gap-1.5 text-meta text-ink-muted tabular-nums">
          <div className="flex min-w-0 flex-1 justify-between">
            <span>{startLabel}</span>
            <span>{endLabel}</span>
          </div>
          <div className={cn("shrink-0", TICK_COL)} />
        </div>
      )}
    </div>
  );
}
