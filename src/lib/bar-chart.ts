// 長條圖刻度與高度（原 33b-3，規則見 docs/網站/UI/設計規範.md「圖表」一節）。
// 純函式，不碰畫面。長條裡不寫數字：右側放刻度數字，每個刻度一條橫向虛線。

/** 有數值的長條最矮不低於這個高度，才看得到 */
export const BAR_MIN_PX = 4;
/** 數值 0 的長條畫成一條細線 */
export const BAR_ZERO_PX = 2;

/** 長條實際高度（px）：依 value/top 的比例，0 畫成細線、有值的不低於 BAR_MIN_PX */
export function barHeightPx(value: number, top: number, plotPx: number): number {
  if (!(value > 0) || !(top > 0)) return BAR_ZERO_PX;
  return Math.min(plotPx, Math.max(BAR_MIN_PX, Math.round((value / top) * plotPx)));
}

/**
 * 刻度（由小到大，含 0，最多 3 條）。最上面一條是「≥ 最大值的最小整齊數」：
 * - 最大值 ≤ 2 → 0、1、2
 * - ≤ 5 → 0、5
 * - ≤ 10 → 0、5、10
 * - 之後步距取 1／2／5×10ⁿ，上緣 = 2 × 步距，中間一條是步距（例：15 → 0、10、20；25 → 0、20、40）
 */
export function niceTicks(max: number): number[] {
  if (!(max > 2)) return [0, 1, 2];
  if (max <= 5) return [0, 5];
  if (max <= 10) return [0, 5, 10];
  for (let exp = 0; ; exp++) {
    const unit = 10 ** exp;
    for (const mult of [1, 2, 5]) {
      const step = mult * unit;
      if (step * 2 >= max) return [0, step, step * 2];
    }
  }
}
