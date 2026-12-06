"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, Table2, X } from "lucide-react";
import type { ComparisonTable } from "@/lib/types";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { ComparisonTableView } from "./ComparisonTableView";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { overlayMotion } from "@/lib/motion";
import { FOCUS, IconButton, LinkButton, Notice, Spinner } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface TableModalLinkProps {
  tableId: string;
  title: string;
  /** 外觀：題目底下的細連結，或匯總區的卡片 */
  variant?: "inline" | "card";
}

/**
 * 點開比較表的 pop up。
 * 寬版表格需要 max-w-5xl，既有 Dialog(max-w-sm)／Sheet(26rem) 放不下，保留寬版彈窗並套 token 與鍵盤焦點還原。
 *
 * 內容是按需從 /api/tables/[tableId] 抓的（抓過就留在 state），
 * 避免把整章十幾張表的內容都塞進頁面 payload。
 */
type TableModalPayload = ComparisonTable & { favoriteId?: string | null };

export function TableModalLink({ tableId, title, variant = "inline" }: TableModalLinkProps) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const [table, setTable] = useState<TableModalPayload | null>(null);
  const [error, setError] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const headingId = useId();

  useEffect(() => {
    if (!open || table || error) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/tables/${encodeURIComponent(tableId)}`);
        if (!res.ok) throw new Error("fetch failed");
        const data = (await res.json()) as TableModalPayload;
        if (!cancelled) setTable(data);
      } catch {
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, table, error, tableId]);

  // Esc 關閉（不冒泡到知識面板）+ 鎖住背景捲動 + 關閉時焦點回到觸發按鈕
  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerRef.current?.focus({ preventScroll: true });
      }
      return;
    }
    wasOpenRef.current = true;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          FOCUS,
          variant === "card"
            ? "flex w-full items-start gap-2 rounded-card bg-inset p-3.5 text-left text-ui font-medium text-subj-deep transition-colors duration-(--dur-fast) hover:bg-subj-light/60"
            : "relative mt-2 flex min-h-8 items-center gap-1.5 rounded-btn bg-fill px-3 py-1.5 text-meta font-medium text-subj-deep transition-colors duration-(--dur-fast) hover:bg-hover after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
        )}
      >
        <Table2 size={variant === "card" ? 16 : 14} aria-hidden className="shrink-0 text-subj-accent" />
        <span>{title}</span>
      </button>

      {/* 暗幕淡入、內容從 96% 縮放淡入；關閉時反過來 */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="table"
            {...overlayMotion("scrim", reduce)}
            className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-(--scrim) p-4 pt-[calc(1rem+var(--chrome-top))] sm:p-8 sm:pt-[calc(2rem+var(--chrome-top))]"
            // 點背景關閉；用 e.target === e.currentTarget 避免點到內容也被關掉
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
          >
            <motion.div
              {...overlayMotion("dialog", reduce)}
              className="on-white w-full max-w-5xl rounded-card border border-line bg-card shadow-pop"
            >
              <div className="flex items-start justify-between gap-3 border-b border-line p-4">
                <h2 id={headingId} className="min-w-0 flex-1 text-title font-bold text-subj-deep">
                  {title}
                </h2>
                <div className="flex shrink-0 items-center gap-1">
                  {table?.favoriteId && (
                    <FavoriteButton
                      questionId={table.favoriteId}
                      kind="table"
                      label="這張表格"
                      className="kb-table-favorite shrink-0"
                    />
                  )}
                  <IconButton ref={closeRef} label="關閉" onClick={() => setOpen(false)}>
                    <X size={20} aria-hidden />
                  </IconButton>
                </div>
              </div>

              <div className="p-4">
                {error ? (
                  <Notice tone="incorrect">比較表載入失敗，請確認網路連線後再試一次</Notice>
                ) : !table ? (
                  <div className="flex items-center gap-2 py-4 text-ui text-ink-muted">
                    <Spinner label="載入中" /> 載入中…
                  </div>
                ) : (
                  <ComparisonTableView table={table} />
                )}
              </div>

              <div className="border-t border-line p-4">
                <LinkButton href={`/tables/${encodeURIComponent(tableId)}`} variant="plain" iconEnd={ArrowUpRight}>
                  看完整頁面
                </LinkButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
