"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Table2, X } from "lucide-react";
import type { ComparisonTable } from "@/lib/types";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { lockScroll, portalRoot } from "@/components/ui/overlays";
import { Button, FOCUS, IconButton, LinkButton, Notice, Spinner } from "@/components/ui/primitives";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";
import { ComparisonTableView } from "./ComparisonTableView";

interface TableModalLinkProps {
  tableId: string;
  title: string;
  /** 外觀：題目底下的細連結，或匯總區的卡片 */
  variant?: "inline" | "card";
}

/**
 * 點開比較表的 pop up（原生 <dialog>.showModal()，內建焦點鎖定與 Esc 關閉）。
 * 寬版表格需要 max-w-5xl，既有 Dialog(max-w-sm)／Sheet(26rem) 放不下，保留寬版彈窗並套 token 與鍵盤焦點還原。
 *
 * 內容是按需從 /api/tables/[tableId] 抓的（抓過就留在 state），
 * 避免把整章十幾張表的內容都塞進頁面 payload。
 */
type TableModalPayload = ComparisonTable & { favoriteId?: string | null };

export function TableModalLink({ tableId, title, variant = "inline" }: TableModalLinkProps) {
  const isClient = useIsClient();
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<string | null>(null);
  const [table, setTable] = useState<TableModalPayload | null>(null);
  const [error, setError] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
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

  // 原生 <dialog>.showModal()：焦點鎖定、Esc 關閉（不冒泡到知識面板）、計數鎖捲動與焦點還原（F-2）
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = triggerRef.current;
    const prevActive = document.activeElement;
    if (!dialog.open) dialog.showModal();
    const unlock = lockScroll();
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
      unlock();
      const target = trigger?.isConnected
        ? trigger
        : prevActive instanceof HTMLElement && prevActive.isConnected
          ? prevActive
          : null;
      target?.focus({ preventScroll: true });
    };
  }, [open]);

  const handleOpen = () => {
    const inheritedGroup =
      triggerRef.current?.closest<HTMLElement>("[data-group]")?.dataset.group ?? null;
    setGroup(inheritedGroup);
    if (error) setError(false);
    setOpen(true);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        className={cn(
          FOCUS,
          variant === "card"
            ? "flex w-full items-start gap-2 rounded-card border border-line bg-inset p-3.5 text-left text-ui font-medium text-subj-deep transition-colors duration-(--dur-fast) hover:bg-subj-light/60"
            : "relative mt-2 flex min-h-8 items-center gap-1.5 rounded-btn bg-fill px-3 py-1.5 text-meta font-medium text-subj-deep transition-colors duration-(--dur-fast) hover:bg-hover after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
        )}
      >
        <Table2 size={variant === "card" ? 16 : 14} aria-hidden className="shrink-0 text-subj-accent" />
        <span>{title}</span>
      </button>

      {isClient &&
        open &&
        createPortal(
          <dialog
            ref={dialogRef}
            aria-labelledby={headingId}
            data-group={group ?? undefined}
            className="ui-table-modal ui-pop on-white w-[calc(100%-2rem)] max-w-5xl rounded-card border border-line bg-card text-ink shadow-pop"
            onCancel={(e) => {
              e.preventDefault();
              setOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") e.stopPropagation();
            }}
            onMouseDown={(e) => {
              if (e.target !== e.currentTarget) return;
              const r = e.currentTarget.getBoundingClientRect();
              if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
                setOpen(false);
              }
            }}
          >
            <div className="flex max-h-[inherit] flex-col">
              <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line p-4">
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

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
                {error ? (
                  <Notice
                    tone="incorrect"
                    action={
                      <Button type="button" variant="plain" onClick={() => setError(false)}>
                        再試一次
                      </Button>
                    }
                  >
                    比較表載入失敗，請確認網路連線後再試一次
                  </Notice>
                ) : !table ? (
                  <div className="flex items-center gap-2 py-4 text-ui text-ink-muted">
                    <Spinner label="載入中" /> 載入中…
                  </div>
                ) : (
                  <ComparisonTableView table={table} />
                )}
              </div>

              <div className="shrink-0 border-t border-line p-4">
                <LinkButton href={`/tables/${encodeURIComponent(tableId)}`} variant="plain" iconEnd={ArrowUpRight}>
                  看完整頁面
                </LinkButton>
              </div>
            </div>
          </dialog>,
          portalRoot(),
        )}
    </>
  );
}
