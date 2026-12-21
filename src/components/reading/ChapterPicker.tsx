"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { markNextVisitReplace } from "@/lib/nav-history";
import { Check, ChevronDown, LayoutGrid, X } from "lucide-react";
import type { SidebarChapter } from "@/lib/reading-nav";
import { SchoolPlanChapterBadge } from "@/components/plan/SchoolPlanMarkers";

const PICKER_HINT_KEY = "hint:chapter-picker:v1";

function readHintDismissed(): boolean {
  try {
    return window.localStorage.getItem(PICKER_HINT_KEY) === "1";
  } catch {
    return true;
  }
}

function writeHintDismissed(): void {
  try {
    window.localStorage.setItem(PICKER_HINT_KEY, "1");
  } catch {
    // 無痕或容量不足時略過
  }
}

/**
 * 章節頁目錄標題：目前的章名＋下拉選單(本科所有章，每章附主章題數)，選了就換章。
 * 21b #9：改有邊框下拉鈕樣式、首次進入顯示一次小提示「點章名可以切換章節」（localStorage 記住關閉）。
 */
export function ChapterPicker({
  subjectId,
  subjectName,
  chapters,
  currentId,
  preview = false,
}: {
  subjectId: string;
  subjectName: string;
  chapters: SidebarChapter[];
  currentId: number;
  /** DEV 預覽停寫模式：不讀寫提示與歷史標記，改用原頁導航（DATA-2） */
  preview?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // 寬螢幕側邊欄與窄螢幕抽屜會同時掛載兩份，id 必須各自唯一
  const menuId = useId();
  const params = useSearchParams();
  function chapterHref(id: number) {
    const query = new URLSearchParams();
    for (const key of ["from", "to", "xchap"]) {
      const value = params.get(key);
      if (value) query.set(key, value);
    }
    // 讀本與考點共用 map，目的章由伺服器逐章判定，不沿用 legacy 或私稿參數。
    if (params.get("view") === "map") query.set("view", "map");
    if (params.get("view") === "quiz" || (!params.has("view") && params.get("reveal") === "1")) {
      query.set("view", "quiz");
      if (params.get("reveal") === "1") query.set("reveal", "1");
    }
    return `/chapters/${id}${query.size ? "?" + query : ""}`;
  }
  const current = chapters.find((c) => c.id === currentId);

  useEffect(() => {
    if (preview) return;
    const frame = requestAnimationFrame(() => {
      if (!readHintDismissed()) setShowHint(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [preview]);

  const dismissHint = () => {
    setShowHint(false);
    writeHintDismissed();
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const itemClass =
    "flex min-h-(--tap) items-center gap-2 rounded-chip px-2 py-1.5 text-ui transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-subj-accent motion-reduce:transition-none";

  return (
    <div
      ref={rootRef}
      className="relative min-w-0 flex-1"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (!open || e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }}
    >
      <button
        ref={trigger}
        title={current && `${current.chapterNo} ${current.title}`}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`換章節，目前是 ${current?.chapterNo ?? ""} ${current?.title ?? ""}`}
        className="flex min-h-(--tap) w-full items-center gap-1.5 rounded-btn border border-line-strong bg-card px-2.5 py-1.5 text-left text-ui font-semibold text-subj-deep transition-colors duration-(--dur-fast) hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-subj-accent motion-reduce:transition-none"
      >
        <span className="reader-toc-name min-w-0 flex-1">
          {/* 學校考試標記不放在這裡（批次 27d）：改放右邊內容區章標題右側；下拉選單的選項仍保留 ◎ 圖示 */}
          {current?.chapterNo} {current?.title}
        </span>
        <ChevronDown
          size={16}
          aria-hidden
          className={`mt-0.5 shrink-0 text-ink-muted transition-transform duration-(--dur-fast) motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>

      {showHint && !open && (
        <div
          role="status"
          className="reader-toc-hint mt-1.5 flex items-center justify-between gap-1.5 rounded-btn border border-subj-accent/40 bg-subj-light px-2.5 py-1 text-meta text-subj-ink"
        >
          <span>點章名可以切換章節</span>
          <button
            type="button"
            aria-label="關閉提示"
            onClick={dismissHint}
            className="-my-2.5 -mr-2 flex min-h-(--tap) min-w-(--tap) shrink-0 items-center justify-center rounded-btn text-subj-ink/80 hover:bg-subj-mid hover:text-subj-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-subj-accent"
          >
            <X size={13} aria-hidden />
          </button>
        </div>
      )}

      {open && (
        <div
          id={menuId}
          className="reader-toc-menu ui-pop absolute right-0 z-20 mt-1 max-h-[min(60vh,calc(100dvh-var(--desk-bar)-8rem))] w-[calc(100%+var(--tap)+0.25rem)] origin-top overflow-y-auto overscroll-contain rounded-card bg-card p-1.5 shadow-pop ring-1 ring-card-border"
        >
          {preview ? (
            <a href={`/subjects/${encodeURIComponent(subjectId)}`} onClick={() => setOpen(false)} className={`${itemClass} text-ink`}>
              <LayoutGrid size={14} className="shrink-0 self-center text-muted" />
              <span className="min-w-0 flex-1">{subjectName} 總覽</span>
            </a>
          ) : (
            <Link href={`/subjects/${encodeURIComponent(subjectId)}`} onClick={() => setOpen(false)} className={`${itemClass} text-ink`}>
              <LayoutGrid size={14} className="shrink-0 self-center text-muted" />
              <span className="min-w-0 flex-1">{subjectName} 總覽</span>
            </Link>
          )}
          <div className="my-1 border-t border-card-border" />
          {chapters.map((c) => {
            const isCurrent = c.id === currentId;
            const rowClass = `${itemClass} ${isCurrent ? "bg-subj-light font-medium text-subj-ink" : "text-ink"}`;
            const rowContent = (
              <>
                <span className="w-10 shrink-0 tabular-nums">{c.chapterNo}</span>
                <span className="min-w-0 flex-1">{c.title}</span>
                <SchoolPlanChapterBadge chapterId={c.id} iconOnly />
                {isCurrent ? (
                  <Check size={14} className="shrink-0 self-center text-subj-accent" />
                ) : (
                  c.questionCount > 0 && <span className="shrink-0 whitespace-nowrap text-meta text-muted tabular-nums">{c.questionCount} 題</span>
                )}
              </>
            );
            if (preview) {
              return (
                <a
                  key={c.id}
                  href={chapterHref(c.id)}
                  onClick={() => setOpen(false)}
                  aria-current={isCurrent ? "page" : undefined}
                  className={rowClass}
                >
                  {rowContent}
                </a>
              );
            }
            return (
              <Link
                key={c.id}
                href={chapterHref(c.id)}
                // 換章用取代：換幾章都不會累積瀏覽紀錄，返回直接回到進章節之前那一頁（12-10）
                replace
                onClick={() => {
                  if (!isCurrent) markNextVisitReplace();
                  setOpen(false);
                }}
                aria-current={isCurrent ? "page" : undefined}
                className={rowClass}
              >
                {rowContent}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
