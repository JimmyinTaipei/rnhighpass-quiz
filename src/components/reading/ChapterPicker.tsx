"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, LayoutGrid } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { overlayMotion } from "@/lib/motion";
import type { SidebarChapter } from "@/lib/reading-nav";
import { SchoolPlanChapterBadge } from "@/components/plan/SchoolPlanMarkers";

/**
 * 章節頁目錄標題：目前的章名＋下拉選單(本科所有章，每章附主章題數)，選了就換章。
 * 2026-12-04 取代原本的科目切換器與 Ch 列表；換科走「返回」或麵包屑，最上面一列到科目總覽。
 */
export function ChapterPicker({
  subjectId,
  subjectName,
  chapters,
  currentId,
}: {
  subjectId: string;
  subjectName: string;
  chapters: SidebarChapter[];
  currentId: number;
}) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  // 寬螢幕側邊欄與窄螢幕抽屜會同時掛載兩份，id 必須各自唯一
  const menuId = useId();
  const current = chapters.find((c) => c.id === currentId);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const itemClass =
    "flex items-baseline gap-2 rounded-chip px-2 py-1.5 text-ui transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-subj-accent motion-reduce:transition-none";

  return (
    <div ref={rootRef} className="relative min-w-0 flex-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`換章節，目前是 ${current?.chapterNo ?? ""} ${current?.title ?? ""}`}
        className="flex w-full items-start gap-1 rounded-chip px-2 py-1 text-left text-ui font-semibold text-subj-deep transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-subj-accent motion-reduce:transition-none"
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span>
              {current?.chapterNo} {current?.title}
            </span>
            <SchoolPlanChapterBadge chapterId={currentId} compact />
          </span>
        </span>
        <ChevronDown
          size={16}
          className={`mt-0.5 shrink-0 text-muted transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="menu"
            {...overlayMotion("popover", reduce)}
            id={menuId}
            className="absolute left-0 z-20 mt-1 max-h-[60vh] w-[calc(100%+5.25rem)] origin-top overflow-y-auto rounded-card bg-card p-1.5 shadow-pop ring-1 ring-card-border"
          >
            <Link href={`/subjects/${encodeURIComponent(subjectId)}`} onClick={() => setOpen(false)} className={`${itemClass} text-ink`}>
              <LayoutGrid size={14} className="shrink-0 self-center text-muted" />
              <span className="min-w-0 flex-1">{subjectName} 總覽</span>
            </Link>
            <div className="my-1 border-t border-card-border" />
            {chapters.map((c) => {
              const isCurrent = c.id === currentId;
              return (
                <Link
                  key={c.id}
                  href={`/chapters/${c.id}`}
                  onClick={() => setOpen(false)}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`${itemClass} ${isCurrent ? "bg-subj-light font-medium text-subj-deep" : "text-ink"}`}
                >
                  <span className="w-10 shrink-0 tabular-nums text-muted">{c.chapterNo}</span>
                  <span className="min-w-0 flex-1">{c.title}</span>
                  <SchoolPlanChapterBadge chapterId={c.id} iconOnly />
                  {isCurrent ? (
                    <Check size={14} className="shrink-0 self-center text-subj-accent" />
                  ) : (
                    c.questionCount > 0 && <span className="shrink-0 text-meta text-muted tabular-nums">{c.questionCount} 題</span>
                  )}
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
