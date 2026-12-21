"use client";

import { selectFocus } from "@/components/ui/select-focus";
import { useState } from "react";
import { NativeSelect } from "@/components/ui/NativeSelect";
import { sittingLabel } from "@/lib/sitting-filter";

// 梯次區間選單，題目瀏覽(SittingFilterBar)與刷題頁(PracticeSetup)共用。

/** 「114-2 到 115-2」(補考寫「106-2 補」)。起點選得比終點晚時，另一端自動跟上並顯示輕量提示（Muse #14） */
export function SittingRangeSelect({
  sittings,
  from: rawFrom,
  to: rawTo,
  onChange,
}: {
  /** 舊到新 */
  sittings: string[];
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}) {
  const [adjustHint, setAdjustHint] = useState<string | null>(null);
  // 網址上的梯次不一定存在(例如還沒考的 115-3)：起點對到之後最近的一梯、終點對到之前最近的一梯
  const from = sittings.find((s) => s >= rawFrom) ?? sittings[sittings.length - 1] ?? rawFrom;
  const to = [...sittings].reverse().find((s) => s <= rawTo) ?? sittings[0] ?? rawTo;
  const options = sittings.map((s) => (
    <option key={s} value={s}>
      {sittingLabel(s)}
    </option>
  ));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5 text-meta">
        <span className="shrink-0 font-medium text-ink-muted">範圍</span>
        <NativeSelect
          {...selectFocus}
          className="data-pointer-select:focus-visible:outline-none"
          aria-label="從哪一次"
          value={from}
          onChange={(e) => {
            const v = e.target.value;
            if (v > to) {
              setAdjustHint(`結束梯次早於起始梯次，已自動對齊為「${sittingLabel(v)}」`);
              onChange(v, v);
            } else {
              setAdjustHint(null);
              onChange(v, to);
            }
          }}
          density="compact"
        >
          {options}
        </NativeSelect>
        <span className="text-ink-muted">到</span>
        <NativeSelect
          {...selectFocus}
          className="data-pointer-select:focus-visible:outline-none"
          aria-label="到哪一次"
          value={to}
          onChange={(e) => {
            const v = e.target.value;
            if (v < from) {
              setAdjustHint(`起始梯次晚於結束梯次，已自動對齊為「${sittingLabel(v)}」`);
              onChange(v, v);
            } else {
              setAdjustHint(null);
              onChange(from, v);
            }
          }}
          density="compact"
        >
          {[...options].reverse()}
        </NativeSelect>
      </div>
      {adjustHint && (
        <p role="status" className="mt-1.5 text-meta text-warning-ink">
          {adjustHint}
        </p>
      )}
    </div>
  );
}
