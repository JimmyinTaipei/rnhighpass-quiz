"use client";

import { SunMoon } from "lucide-react";
import { Segmented, type Choice } from "@/components/ui/controls";
import { setPreference, usePreferences } from "@/lib/preferences";
import type { ThemePreference } from "@/lib/theme";

const OPTIONS: Choice<ThemePreference>[] = [
  { value: "system", label: "跟隨系統" },
  { value: "light", label: "淺色" },
  { value: "dark", label: "深色" },
];

/** /settings 設定頁：外觀深淺模式（存在 prefs:v1 與同步 cookie，不進資料庫） */
export function ThemeSetting() {
  const { theme } = usePreferences();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-btn bg-blue-deep text-on-deep">
          <SunMoon size={16} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-ui font-medium text-ink-strong">深淺模式</p>
          <p className="text-meta text-ink-muted">依裝置自動切換，或固定淺色與深色</p>
        </div>
      </div>
      <Segmented
        label="深淺模式"
        options={OPTIONS}
        value={theme}
        onChange={(next) => setPreference("theme", next)}
      />
    </div>
  );
}
