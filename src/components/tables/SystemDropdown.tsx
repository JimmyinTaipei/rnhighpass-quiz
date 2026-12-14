"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { FOCUS } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface SystemDropdownOption {
  key: string;
  name: string;
  count: number;
}

interface SystemDropdownProps {
  /** 目前選中的系統 key（空字串代表「全部」） */
  value: string;
  onChange: (key: string) => void;
  /** 「全部」對應的總筆數 */
  totalCount: number;
  options: readonly SystemDropdownOption[];
  /** 數字後的單位，例：「張」或「篇」 */
  unit?: string;
  /** 前綴標籤（預設「系統」） */
  prefix?: string;
  className?: string;
}

/**
 * 系統篩選下拉選單（21b #8、#10 共用）：
 * - 按鈕顯示「系統：全部 ▾」或「系統：心血管 ▾」
 * - 展開清單每個系統後面顯示即時數量；0 筆的灰掉但仍可點選（原生 <select> 做不到灰掉但可選，故用自訂 listbox）
 */
export function SystemDropdown({
  value,
  onChange,
  totalCount,
  options,
  unit = "張",
  prefix = "系統",
  className,
}: SystemDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const activeOption = value ? options.find((o) => o.key === value) : null;
  const activeLabel = activeOption ? activeOption.name : "全部";

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    rootRef.current?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]')?.focus();
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const choose = (key: string) => {
    setOpen(false);
    trigger.current?.focus();
    onChange(key);
  };

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}
      onKeyDown={(e) => {
        if (open && (e.key === "Escape" || e.key === "Tab")) {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
          }
          setOpen(false);
          trigger.current?.focus();
          return;
        }
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        if (!open) return setOpen(true);
        const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')];
        const i = items.indexOf(document.activeElement as HTMLElement);
        const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1
          : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items[next]?.focus();
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex min-h-(--tap) w-full items-center justify-between gap-2 rounded-btn border border-line-strong bg-card px-3 text-ui text-ink-strong transition-colors duration-(--dur-fast) hover:bg-hover sm:w-auto sm:min-w-44",
          FOCUS,
        )}
      >
        <span className="truncate">
          <span className="text-ink-muted">{prefix}：</span>
          <span className="font-medium">{activeLabel}</span>
        </span>
        <ChevronDown
          size={16}
          aria-hidden
          className={cn(
            "shrink-0 text-ink-muted transition-transform duration-(--dur-fast)",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={`${prefix}篩選`}
          className="ui-pop absolute left-0 z-30 mt-1 max-h-80 w-full min-w-56 max-w-[calc(100vw-2rem)] origin-top-left overflow-y-auto rounded-card border border-line bg-card p-1.5 shadow-pop sm:w-64"
        >
          {[{ key: "", name: "全部", count: totalCount }, ...options].map((opt) => {
            const selected = value === opt.key;
            const empty = opt.count === 0;
            return (
              <li key={opt.key} role="none">
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  tabIndex={-1}
                  onClick={() => choose(opt.key)}
                  className={cn(
                    "flex min-h-10 w-full items-center gap-2 rounded-btn px-2.5 py-1.5 text-left text-ui transition-colors duration-(--dur-fast) hover:bg-hover",
                    FOCUS,
                    "focus-visible:-outline-offset-2",
                    selected
                      ? "bg-blue-light font-semibold text-blue-ink"
                      : empty
                        ? "text-ink-muted opacity-55"
                        : "text-ink-strong",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{opt.name}</span>
                  <span className="shrink-0 text-meta font-normal text-ink-muted tabular-nums">
                    {opt.count.toLocaleString("zh-TW")} {unit}
                  </span>
                  {selected && <Check size={15} aria-hidden className="shrink-0 text-blue-deep" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
