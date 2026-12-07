"use client";

import { BarChart3 } from "lucide-react";
import { Segmented, type Choice } from "@/components/ui/controls";
import type { OverallProgressPreference } from "@/lib/overall-progress";
import { setPreference, usePreferences } from "@/lib/preferences";

const OPTIONS: Choice<OverallProgressPreference>[] = [
  { value: "auto", label: "跟隨預設" },
  { value: "show", label: "永遠顯示" },
  { value: "hide", label: "永遠隱藏" },
];

/** /settings 設定頁：整體作答進度顯示開關（存在 prefs:v1，不進資料庫） */
export function OverallProgressSetting() {
  const { overallProgress } = usePreferences();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-btn bg-blue-deep text-on-deep">
          <BarChart3 size={16} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-ui font-medium text-ink-strong">整體作答進度顯示</p>
          <p className="text-meta text-ink-muted">
            控制科目頁、科目總覽、章節與歷年考題的進度條
          </p>
        </div>
      </div>
      <Segmented
        label="整體作答進度顯示"
        options={OPTIONS}
        value={overallProgress}
        onChange={(next) => setPreference("overallProgress", next)}
      />
    </div>
  );
}
