"use client";

// 需要鍵盤操作的切換元件(docs/ui-system.md)。沒有狀態的元件在 primitives.tsx。

import Link from "next/link";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { FOCUS } from "./primitives";

export interface Choice<T extends string> {
  value: T;
  label: ReactNode;
  /** 用網址切換時給連結(server 頁面)；不給就呼叫 onChange */
  href?: string;
}

/** 左右方向鍵在同一組按鈕之間移動並選取(WAI-ARIA radiogroup／tablist 的慣例) */
function useArrowKeys<T extends string>(items: Choice<T>[], value: T, onChange?: (v: T) => void) {
  const group = useRef<HTMLDivElement>(null);
  return {
    group,
    onKeyDown(e: KeyboardEvent) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const i = Math.max(0, items.findIndex((x) => x.value === value));
      const j = (i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
      const next = group.current?.children[j] as HTMLElement | undefined;
      if (items[j].href) next?.click();
      else onChange?.(items[j].value);
      next?.focus();
    },
  };
}

/**
 * iOS 分段控制：2–5 個互斥選項(檢視切換、題本分頁)。
 * 外觀在 globals.css 的 [data-ui="apple"] .segmented。
 */
export function Segmented<T extends string>({ label, options, value, onChange, className }: { label: string; options: Choice<T>[]; value: T; onChange?: (v: T) => void; className?: string }) {
  const { group, onKeyDown } = useArrowKeys(options, value, onChange);
  return (
    <div ref={group} role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={cn("segmented max-w-full", className)}>
      {options.map((o) => {
        const on = o.value === value;
        const cls = cn("whitespace-nowrap no-underline", FOCUS);
        return o.href ? (
          <Link key={o.value} href={o.href} role="radio" aria-checked={on} tabIndex={on ? 0 : -1} scroll={false} className={cls}>
            {o.label}
          </Link>
        ) : (
          <button key={o.value} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} onClick={() => onChange?.(o.value)} className={cls}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * 同一頁並列的幾個檢視(搜尋種類、題本分頁)。底線用科目色，沒有 [data-group] 時是品牌藍。
 * 內容區請加 role="tabpanel" 與 aria-labelledby={`${idPrefix}-${value}`}。
 */
export function Tabs<T extends string>({ label, tabs, value, onChange, idPrefix = "tab", className }: { label: string; tabs: Choice<T>[]; value: T; onChange?: (v: T) => void; idPrefix?: string; className?: string }) {
  const { group, onKeyDown } = useArrowKeys(tabs, value, onChange);
  return (
    <div ref={group} role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cn("flex gap-1 overflow-x-auto border-b border-line", className)}>
      {tabs.map((t) => {
        const on = t.value === value;
        const props = {
          id: `${idPrefix}-${t.value}`,
          role: "tab",
          "aria-selected": on,
          tabIndex: on ? 0 : -1,
          className: cn(
            "-mb-px inline-flex min-h-(--tap) items-center border-b-2 px-3 text-ui whitespace-nowrap no-underline transition-colors duration-(--dur-fast)",
            FOCUS,
            "focus-visible:-outline-offset-2",
            on ? "border-subj-accent font-semibold text-subj-deep" : "border-transparent text-ink-muted hover:text-ink-strong",
          ),
        } as const;
        return t.href ? (
          <Link key={t.value} href={t.href} scroll={false} {...props}>
            {t.label}
          </Link>
        ) : (
          <button key={t.value} type="button" onClick={() => onChange?.(t.value)} {...props}>
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
