// 長條圖數字標籤的放置規則（批次 27c，規則見 docs/網站/UI/設計規範.md「圖表」一節）。
// 純函式，不碰畫面：判斷用「長條實際高度（依數值比例算出的 px）」，不靠數值大小猜。

/** 長條上的數字高度：13px 字級（text-meta）、leading-none */
export const BAR_LABEL_PX = 13;
/** 數字上下各留 2px */
export const BAR_LABEL_PAD_PX = 2;
/** 長條至少要這麼高，數字才放得進去 */
export const BAR_LABEL_MIN_PX = BAR_LABEL_PX + BAR_LABEL_PAD_PX * 2;
/** 有數值的長條最矮不低於這個高度，才看得到 */
export const BAR_MIN_PX = 4;
/** 數值 0 的長條畫成一條細線 */
export const BAR_ZERO_PX = 2;

/** 長條實際高度（px）：依 value/max 的比例，0 畫成細線、有值的不低於 BAR_MIN_PX */
export function barHeightPx(value: number, max: number, plotPx: number): number {
  if (!(value > 0) || !(max > 0)) return BAR_ZERO_PX;
  return Math.min(plotPx, Math.max(BAR_MIN_PX, Math.round((value / max) * plotPx)));
}

/** 數字放長條裡（靠上）還是上方：長條高度 < 數字高度＋上下各 2px 才放上方 */
export function barLabelPlacement(barPx: number): "inside" | "above" {
  return barPx >= BAR_LABEL_MIN_PX ? "inside" : "above";
}

/** 繪圖區至少要這麼高：數字放在最高的「放不下」長條上方時也不會超出 */
export const BAR_PLOT_MIN_PX = BAR_LABEL_MIN_PX + BAR_LABEL_PX + BAR_LABEL_PAD_PX;
