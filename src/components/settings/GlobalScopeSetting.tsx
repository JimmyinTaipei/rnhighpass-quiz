"use client";

import { useRouter } from "next/navigation";
import { CalendarRange } from "lucide-react";
import { SittingScopePicker } from "@/components/reading/SittingScopePicker";
import { setPreference, usePreferences } from "@/lib/preferences";
import type { SittingFilter } from "@/lib/sitting-filter";

/** /settings 設定頁：全域題目範圍（存在 prefs:v1 與同步 cookie，不進資料庫） */
export function GlobalScopeSetting() {
  const router = useRouter();
  const prefs = usePreferences();

  const handleChange = (next: SittingFilter | null) => {
    setPreference("scope", next);
    // 讓 server component 頁面的 router cache 立即反映新 cookie
    router.refresh();
  };

  return (
    <div className="space-y-3 px-4 py-3.5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-btn bg-blue-accent text-on-deep">
          <CalendarRange size={16} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-ui font-medium text-ink-strong">全域題目範圍</p>
          <p className="text-meta text-ink-muted">
            章節瀏覽、疾病索引、刷題與知識頁考題預設顯示這個區間
          </p>
        </div>
      </div>
      <SittingScopePicker
        value={prefs.scope}
        onChange={handleChange}
        label="全域題目範圍"
      />
    </div>
  );
}
