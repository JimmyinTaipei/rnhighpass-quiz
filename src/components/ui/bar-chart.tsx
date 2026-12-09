import { BAR_LABEL_PAD_PX, BAR_PLOT_MIN_PX, barHeightPx, barLabelPlacement } from "@/lib/bar-chart";
import { cn } from "@/lib/utils";

// 長條圖欄（批次 27c）：數字放在長條裡面（靠上）；長條太矮放不下時才放在長條上方。
// 這個檔案沒有 "use client"：server 元件可以直接用。
// 規則與對比：docs/ui-system.md「圖表」。數字一律 text-ink-strong——它在淺色是深字、深色模式是淺字，
// 對上灰色長條（bg-fill-strong）、各考科 accent 與品牌 accent 長條都 ≥ 4.5:1（2026-12-09 逐色量過）。

/**
 * 一根長條。放在「固定高度（plotPx）、items-end」的容器裡，一排用 flex-1 平分。
 * `fill` 是長條底色的 token class；`label` 預設是 value。
 */
export function BarColumn({
  value,
  max,
  plotPx,
  fill,
  label,
  title,
  className,
}: {
  value: number;
  max: number;
  /** 繪圖區高度（px），不小於 BAR_PLOT_MIN_PX */
  plotPx: number;
  fill: string;
  label?: React.ReactNode;
  title?: string;
  className?: string;
}) {
  const plot = Math.max(plotPx, BAR_PLOT_MIN_PX);
  const barPx = barHeightPx(value, max, plot);
  const inside = barLabelPlacement(barPx) === "inside";
  const text = label ?? value;
  const labelClass = "pointer-events-none absolute inset-x-0 text-center text-meta leading-none font-medium tabular-nums text-ink-strong";
  return (
    <div title={title} className={cn("relative h-full min-w-0 flex-1", className)}>
      <div className={cn("absolute inset-x-0 bottom-0 rounded-t-chip", fill)} style={{ height: barPx }}>
        {inside && (
          <span className={labelClass} style={{ top: BAR_LABEL_PAD_PX }}>
            {text}
          </span>
        )}
      </div>
      {!inside && (
        <span className={labelClass} style={{ bottom: barPx + BAR_LABEL_PAD_PX }}>
          {text}
        </span>
      )}
    </div>
  );
}
