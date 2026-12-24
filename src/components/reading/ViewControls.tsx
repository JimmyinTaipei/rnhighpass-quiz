"use client";

import { markNextVisitReplace, pageKey } from "@/lib/nav-history";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Eye, LayoutGrid, List } from "lucide-react";
import { VIEW_MODES, type ViewMode } from "@/lib/view-mode";
import { Segmented } from "@/components/ui/controls";
import { buttonClass } from "@/components/ui/primitives";

const VIEW_LABELS: Record<ViewMode, { label: string; shortLabel: string; Icon: typeof List }> = {
  // 2026-12-20 統一用語：章節頁模式為「讀本章／看考題」，原考點檢視稱「考點總覽」
  map: { label: "考點總覽", shortLabel: "考點", Icon: LayoutGrid },
  quiz: { label: "看考題", shortLabel: "看考題", Icon: List },
};

/**
 * 顯示模式切換。
 *
 * 狀態放在 URL searchParams 而不是 localStorage：頁面是 Server Component，
 * searchParams 可以直接讀、可分享連結，也不會有 SSR/client 不一致的問題。
 *
 * 批次 B 35-2：手機用短字（考點、題目、展開、收合、答案、匯出），完整名稱放 aria-label／title；sm 以上維持全名、靠左一排。
 * 12-11 使用者：手機也要保留圖示；加了圖示一排放不下，手機改成兩排（第一排「考點｜題目」、第二排「展開→匯出」）
 */
export function ViewControls({
  view,
  reveal,
  entry,
  defaultView = "quiz",
  modes = VIEW_MODES,
  mobileAction,
  chapterQuiz,
  children,
  trailing,
}: {
  view: ViewMode;
  reveal: boolean;
  /** 可切換的模式。疾病頁只有題目，只剩一種時不顯示切換 */
  modes?: readonly ViewMode[];
  entry?: { href: string; readable: boolean };
  /** 這一章沒帶 ?view= 時的模式；切回它時把參數拿掉，網址保持乾淨 */
  defaultView?: ViewMode;
  chapterQuiz?: boolean;
  mobileAction?: React.ReactNode;
  /** 模式相關控制 */
  children?: React.ReactNode;
  /** 右側小按鈕組的後段（章節頁放「匯出」） */
  trailing?: React.ReactNode;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) params.delete(k);
      else params.set(k, v);
    }
    const query = params.toString();
    const hash = "reveal" in patch ? window.location.hash : "";
    // 換檢視是取代目前這頁：站內紀錄也只換最後一筆
    if (pageKey({ pathname: location.pathname, search: query }) !== pageKey(location)) markNextVisitReplace();
    router.replace((query ? `?${query}` : "?") + hash, { scroll: false });
  };

  return (
    <div className="@container/controls flex w-full flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
      <div className={mobileAction ? "flex flex-wrap items-center justify-between gap-2 max-md:w-full" : "contents"}>
        {modes.length > 1 && (
          <Segmented<ViewMode>
            label="章節檢視"
            tone="subject"
            value={view}
            onChange={mode => update({ view: mode === defaultView && !location.pathname.startsWith("/chapters/") ? null : mode, previewReading: null, focus: null, legacy: mode === "map" ? "1" : null, reveal: null })}
            options={modes.map(mode => {
              const target = mode === "map" ? entry : undefined;
              const { label, shortLabel, Icon } = target?.readable
                ? { label: "讀本章", shortLabel: "讀本章", Icon: BookOpen }
                : VIEW_LABELS[mode];
              return { value: mode, href: target?.href, label: <span className="flex items-center gap-1">
                <Icon size={14} aria-hidden />
                {shortLabel === label ? label : <>
                  <span aria-hidden className="@lg/controls:hidden">{shortLabel}</span>
                  <span className="sr-only @lg/controls:not-sr-only">{label}</span>
                </>}
              </span> };
            })}
          />
        )}
        {mobileAction && <div className="md:hidden">{mobileAction}</div>}
      </div>
      <div className={chapterQuiz
        ? "flex w-full flex-wrap items-center gap-2 max-sm:[&>:is(button,a)]:gap-1 max-sm:[&>:is(button,a)]:px-2"
        : mobileAction
        ? "flex max-w-full flex-wrap items-center gap-2 max-md:gap-1 max-md:[&>:is(button,a)]:gap-1 max-md:[&>:is(button,a)]:px-2"
        : "flex max-w-full flex-wrap items-center gap-2"}>
        {children}

        {/* 考點總覽不直接顯示題目，這個開關沒有作用 */}
        {view !== "map" && (
          <button
            onClick={() => update({ reveal: reveal ? null : "1" })}
            aria-pressed={reveal}
            aria-label="直接顯示答案"
            className={buttonClass({ variant: reveal ? "soft" : "gray" })}
            // 講清楚為什麼這個開關不會影響錯題本
            title="開啟後直接顯示答案與詳解，且不會記錄作答、不收錄錯題本"
          >
            <Eye size={14} aria-hidden />
            {chapterQuiz ? "答案" : <>
              <span className="@lg/controls:hidden">答案</span>
              <span className="hidden @lg/controls:inline">直接顯示答案</span>
            </>}
          </button>
        )}

        {trailing}
      </div>
    </div>
  );
}
