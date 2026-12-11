"use client";

import { useState } from "react";
import { SittingRangeSelect } from "@/components/reading/SittingControls";
import { Chip } from "@/components/ui/primitives";
import {
  ALL_SITTINGS,
  countSittingsInScope,
  detectScopePreset,
  recentYearsRange,
  scopeRangeLabel,
  type ScopePreset,
} from "@/lib/global-scope";
import { sittingLabel, type SittingFilter } from "@/lib/sitting-filter";

const PRESETS: { id: ScopePreset; label: string; years?: number }[] = [
  { id: "all", label: "全部" },
  { id: "3y", label: "最近 3 年", years: 3 },
  { id: "5y", label: "最近 5 年", years: 5 },
  { id: "10y", label: "最近 10 年", years: 10 },
  { id: "custom", label: "自訂" },
];

interface SittingScopePickerProps {
  /** 可選梯次（舊到新），預設全題庫 */
  sittings?: readonly string[];
  /** null＝全部 */
  value: SittingFilter | null;
  onChange: (next: SittingFilter | null) => void;
  /** 群組無障礙標籤 */
  label?: string;
}

/**
 * 梯次範圍選擇器：全部／最近 3 年／5 年／10 年／自訂起訖梯次。
 * 「最近 N 年」會換算並存成固定的起訖梯次；設定頁與國考目標表單共用。
 */
export function SittingScopePicker({
  sittings = ALL_SITTINGS,
  value,
  onChange,
  label = "題目範圍",
}: SittingScopePickerProps) {
  const detected = detectScopePreset(value, sittings);
  const [customOpen, setCustomOpen] = useState(false);
  const active: ScopePreset = customOpen ? "custom" : detected;

  const first = sittings[0] ?? "";
  const last = sittings[sittings.length - 1] ?? "";
  const currentFrom = value?.from ?? first;
  const currentTo = value?.to ?? last;

  const selectPreset = (preset: ScopePreset, years?: number) => {
    if (preset === "custom") {
      setCustomOpen(true);
      return;
    }
    setCustomOpen(false);
    if (preset === "all") {
      onChange(null);
      return;
    }
    if (years) {
      const range = recentYearsRange(sittings, years);
      if (range && (range.from !== first || range.to !== last)) {
        onChange(range);
      } else {
        onChange(null);
      }
    }
  };

  const count = countSittingsInScope(value, sittings);
  const summary = value
    ? `${scopeRangeLabel(value, sittings)}（共 ${count} 梯次）`
    : first && last
      ? `全部歷年（${sittingLabel(first)} 至 ${sittingLabel(last)}，共 ${count} 梯次）`
      : "全部歷年";

  return (
    <div className="space-y-3">
      {/* 批次 D 42-5：手機放不下一行時排成整齊兩行（3＋2），平板以上一行放完 */}
      <div role="group" aria-label={label} className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
        {PRESETS.map((p) => (
          <Chip
            key={p.id}
            selected={active === p.id}
            onToggle={() => selectPreset(p.id, p.years)}
            className="max-sm:justify-center max-sm:px-1"
          >
            {p.label}
          </Chip>
        ))}
      </div>

      {active === "custom" && sittings.length > 0 && (
        <div className="rounded-btn bg-inset px-3 py-2.5">
          <SittingRangeSelect
            sittings={[...sittings]}
            from={currentFrom}
            to={currentTo}
            onChange={(from, to) => {
              if (from === first && to === last) onChange(null);
              else onChange({ from, to });
            }}
          />
        </div>
      )}

      <p className="text-meta text-ink-muted tabular-nums">目前範圍：{summary}</p>
    </div>
  );
}
