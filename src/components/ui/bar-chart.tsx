"use client";

import { useEffect, useRef, useState } from "react";
import { FOCUS } from "@/components/ui/primitives";
import { barHeightPx, niceTicks } from "@/lib/bar-chart";
import { cn } from "@/lib/utils";

// 長條圖（原 33b-3）：長條裡不寫數字；右側放淺灰刻度數字，每個刻度一條橫向虛線貫穿繪圖區，0 那條用實線當底線。
// 每根長條是一個按鈕：點（滑鼠、手指、鍵盤）會在長條上方冒出實際數值，再點一次、點圖外或按 Esc 收起。
// 規則：docs/網站/UI/設計規範.md「圖表」。

export interface BarItem {
  key: string | number;
  value: number;
  /** 長條底色的 token class */
  fill: string;
  /** hover、點擊氣泡與螢幕閱讀器讀的文字，例「112 年 1 題」 */
  label: string;
}

/** 刻度數字高度的一半（13px 字級）：上下各留，最上與最下的數字才不會被切掉 */
const TICK_PAD_PX = 7;
/** 氣泡與長條頂端的距離 */
const BUBBLE_GAP_PX = 4;
/** 氣泡高度（13px 字級＋上下各 4px 內距）；最高的長條氣泡不超出繪圖區上方的內距，會蓋住長條上緣一小段 */
const BUBBLE_H_PX = 22;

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
  // 刻度欄寬貼著最長的刻度數字（左對齊），長條與數字之間只留一小段空隙
  const tickColWidth = `${String(top).length}ch`;

  const [selected, setSelected] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selected === null) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setSelected(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [selected]);

  const last = items.length - 1;

  return (
    <div ref={rootRef} role="group" aria-label={summary}>
      <div className="flex gap-1" style={{ paddingBlock: TICK_PAD_PX }}>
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
            {items.map((item, i) => {
              const barPx = barHeightPx(item.value, top, plotPx);
              const isSelected = selected === i;
              // 兩端的長條氣泡靠邊對齊，避免超出圖外
              const align = i <= 1 ? "left-0" : i >= last - 1 ? "right-0" : "left-1/2 -translate-x-1/2";
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-label={item.label}
                  aria-pressed={isSelected}
                  title={item.label}
                  onClick={() => setSelected(isSelected ? null : i)}
                  className={cn(
                    "relative h-full min-w-0 flex-1 cursor-pointer rounded-chip transition-opacity duration-(--dur-fast)",
                    selected !== null && !isSelected && "opacity-45",
                    FOCUS,
                  )}
                >
                  <span
                    aria-hidden
                    className={cn("absolute inset-x-0 bottom-0 rounded-t-chip", item.fill)}
                    style={{ height: barPx }}
                  />
                  {isSelected && (
                    <span
                      aria-hidden
                      className={cn(
                        "pointer-events-none absolute z-10 rounded-chip bg-ink-strong px-2 py-1 text-meta leading-none font-medium whitespace-nowrap text-card tabular-nums shadow-pop",
                        align,
                      )}
                      style={{ bottom: Math.min(barPx + BUBBLE_GAP_PX, plotPx + TICK_PAD_PX - BUBBLE_H_PX) }}
                    >
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <div aria-hidden className="relative shrink-0" style={{ height: plotPx, width: tickColWidth }}>
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute left-0 translate-y-1/2 text-meta leading-none text-ink-muted tabular-nums"
              style={{ bottom: `${(t / top) * 100}%` }}
            >
              {t}
            </span>
          ))}
        </div>
      </div>
      {(startLabel || endLabel) && (
        <div aria-hidden className="mt-0.5 flex gap-1 text-meta text-ink-muted tabular-nums">
          <div className="flex min-w-0 flex-1 justify-between">
            <span>{startLabel}</span>
            <span>{endLabel}</span>
          </div>
          <div className="shrink-0" style={{ width: tickColWidth }} />
        </div>
      )}
    </div>
  );
}
