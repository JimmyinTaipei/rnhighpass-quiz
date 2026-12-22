"use client";

// 浮層(docs/網站/UI/設計規範.md)：Dialog、Sheet、Menu、Toast。
// Dialog 與 Sheet 用原生 <dialog>.showModal()：Esc、焦點移進去、焦點鎖在裡面、背景不能點，都由瀏覽器處理；
// 這裡補上背景不捲動、點背景關閉、關閉後焦點回到觸發的按鈕、進出場動畫(globals.css 的 .ui-dialog、.ui-sheet)。

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, X, type LucideIcon } from "lucide-react";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";
import { Button, FOCUS, IconButton } from "./primitives";

/** 浮層要掛在主站外框底下，才拿得到 [data-ui="apple"] 的 token 值(掛 body 會變回全域預設值) */
export function portalRoot() {
  return document.querySelector<HTMLElement>('[data-ui="apple"]') ?? document.body;
}

// 鎖背景捲動用計數：兩個浮層同時關掉時，後還原的不會把「鎖住」寫回去(後醫 2026-11-11 的教訓)
let scrollLocks = 0;
export function lockScroll() {
  scrollLocks++;
  document.documentElement.style.overflow = "hidden";
  let done = false;
  return () => {
    if (done) return;
    done = true;
    scrollLocks = Math.max(0, scrollLocks - 1);
    if (!scrollLocks) document.documentElement.style.overflow = "";
  };
}

const EXIT_MS = 200;
/** 連點兩下開啟鈕時，第二下會落在剛出現的背景上；這段時間內點背景不算關閉 */
const DOUBLE_TAP_MS = 400;

/**
 * open 變 false 時先播出場動畫再卸載。回傳的 close 給元件內部(Esc、點背景、關閉鈕)用，
 * 實際關閉交給呼叫端的 onClose(呼叫端把 open 設成 false)。
 */
function useNativeDialog(open: boolean, onClose: () => void, restoreTarget?: () => HTMLElement | null, onUnlocked?: () => boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  const openedAt = useRef(0);
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);

  // 依 open 調整卸載時機(React 文件「依 props 調整 state」的寫法，不用 effect)
  if (open && (!mounted || closing)) {
    setMounted(true);
    setClosing(false);
  } else if (!open && mounted && !closing) {
    setClosing(true);
  }

  useEffect(() => {
    if (!closing) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setMounted(false), reduce ? 0 : EXIT_MS);
    return () => window.clearTimeout(t);
  }, [closing]);

  useEffect(() => {
    const dialog = ref.current;
    if (!mounted || !dialog) return;
    const trigger = document.activeElement;
    // 記錄視窗與面板內捲動容器的位置（如知識面板 [data-panel-scroll]），
    // 避免關閉原生 <dialog> 或還原焦點時捲動跳回頁首（R1-08 / UT-2 #4）
    const savedWindowX = window.scrollX;
    const savedWindowY = window.scrollY;
    const scrollers = new Map<HTMLElement, { top: number; left: number }>();
    for (const el of document.querySelectorAll<HTMLElement>("[data-panel-scroll]")) {
      scrollers.set(el, { top: el.scrollTop, left: el.scrollLeft });
    }
    if (trigger instanceof HTMLElement) {
      let parent = trigger.parentElement;
      while (parent && parent !== document.body && parent !== document.documentElement) {
        if (parent.scrollHeight > parent.clientHeight || parent.scrollWidth > parent.clientWidth) {
          if (!scrollers.has(parent)) {
            scrollers.set(parent, { top: parent.scrollTop, left: parent.scrollLeft });
          }
        }
        parent = parent.parentElement;
      }
    }
    const restoreScroll = () => {
      for (const [el, pos] of scrollers) {
        if (el.isConnected) {
          if (el.scrollTop !== pos.top) el.scrollTop = pos.top;
          if (el.scrollLeft !== pos.left) el.scrollLeft = pos.left;
        }
      }
      if (window.scrollX !== savedWindowX || window.scrollY !== savedWindowY) {
        window.scrollTo(savedWindowX, savedWindowY);
      }
    };
    dialog.showModal();
    openedAt.current = performance.now();
    const unlock = lockScroll();
    return () => {
      dialog.close();
      unlock();
      if (onUnlocked?.()) return;
      // 跳題已改變頁面內容，舊座標和開啟者只適用於取消。
      const target = restoreTarget?.();
      if (target?.isConnected) {
        target.focus({ preventScroll: true });
        return;
      }
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        trigger !== document.body &&
        trigger !== document.documentElement
      ) {
        trigger.focus({ preventScroll: true });
      }
      restoreScroll();
      requestAnimationFrame(restoreScroll);
    };
  }, [mounted, restoreTarget, onUnlocked]);

  const handlers = {
    onCancel(e: React.SyntheticEvent) {
      e.stopPropagation(); // 巢狀對話框只關閉最上層
      e.preventDefault(); // 不讓瀏覽器直接關掉，先播出場動畫
      onClose();
    },
    onKeyDown(e: React.KeyboardEvent) {
      // 知識面板在 window 上也聽 Esc；這裡只關自己
      if (e.key === "Escape") e.stopPropagation();
      // 原生 dialog 的 Tab 到邊界會先離開文件、移到瀏覽器工具列。
      if (e.key !== "Tab" || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
      const dialog = ref.current;
      if (!dialog || (e.target as Element).closest("dialog") !== dialog) return;
      const stops = Array.from(dialog.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]',
      )).filter(el =>
        el.tabIndex >= 0 && !el.matches(":disabled") && !el.closest("[inert]") &&
        el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible",
      );
      const first = stops[0];
      const last = stops.at(-1);
      if (!first || !last || document.activeElement !== (e.shiftKey ? first : last)) return;
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    },
    onMouseDown(e: React.MouseEvent<HTMLDialogElement>) {
      // 點在 dialog 方框外 = 點背景
      if (e.target !== e.currentTarget || performance.now() - openedAt.current < DOUBLE_TAP_MS) return;
      const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose();
    },
  };

  return { ref, mounted, closing, handlers };
}

// ---------- 對話框 ----------

interface DialogProps {
  restoreTarget?: () => HTMLElement | null;
  open: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  /** 按鈕列；主要動作放最後(右邊) */
  actions: ReactNode;
  /** 彈窗寬度：sm（預設，確認框）、lg（須知與長文說明，md 以上放寬至 max-w-xl） */
  size?: "sm" | "lg";
}

/** 需要使用者決定才能繼續的事(交卷、清除、刪除)。一般訊息不要用它 */
export function Dialog({ open, onClose, restoreTarget, title, children, actions, size = "sm" }: DialogProps) {
  const { ref, mounted, closing, handlers } = useNativeDialog(open, onClose, restoreTarget);
  const id = useId();
  if (!mounted) return null;
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={id}
      data-closing={closing || undefined}
      className={cn(
        "ui-dialog on-white w-[calc(100%-2rem)] rounded-card bg-card p-5 text-ink shadow-pop",
        size === "lg" ? "max-w-sm md:max-w-xl" : "max-w-sm",
      )}
      {...handlers}
    >
      <h2 id={id} className="text-title font-semibold text-ink-strong">
        {title}
      </h2>
      {children && <div className="mt-2 text-ui">{children}</div>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">{actions}</div>
    </dialog>,
    portalRoot(),
  );
}

// ---------- 面板 ----------

interface SheetProps {
  /** 選取目錄後才接管定位。取消時回傳 false，保留原有捲動及焦點。 */
  onUnlocked?: () => boolean;
  restoreTarget?: () => HTMLElement | null;
  /** 在原生對話框內開第二層時，保留父層的樣式與 DOM 範圍 */
  container?: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** 固定在標題列下方、不跟內容捲動的一列（例如章節選單）；下拉選單從這裡展開時不會撐大內容的捲動範圍 */
  subheader?: ReactNode;
}

/** 手機從底部升起、md(768px)以上從右側滑入。內容自己捲動，不帶動背後的頁面 */
export function Sheet({ onUnlocked, open, onClose, restoreTarget, title, children, footer, subheader, container }: SheetProps) {
  const { ref, mounted, closing, handlers } = useNativeDialog(open, onClose, restoreTarget, onUnlocked);
  const id = useId();

  // iPad／手機虛擬鍵盤彈出時，以 visualViewport 縮放面板高度，避免抽屜底部的儲存／取消鈕被鍵盤遮住
  useEffect(() => {
    if (!mounted) return;
    const dialog = ref.current;
    const vv = window.visualViewport;
    if (!dialog || !vv) return;
    const clear = () => {
      dialog.style.top = "";
      dialog.style.bottom = "";
      dialog.style.height = "";
      dialog.style.maxHeight = "";
    };
    const sync = () => {
      const keyboardInset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      const keyboardOpen = keyboardInset > 80 || window.innerHeight - vv.height > 80;
      if (!keyboardOpen) {
        clear();
        return;
      }
      const isSide = window.matchMedia("(min-width: 48rem)").matches;
      const height = Math.max(200, Math.round(vv.height));
      if (isSide) {
        dialog.style.top = `${Math.max(0, Math.round(vv.offsetTop))}px`;
        dialog.style.bottom = "";
        dialog.style.height = `${height}px`;
        dialog.style.maxHeight = `${height}px`;
      } else {
        dialog.style.top = "";
        dialog.style.bottom = `${keyboardInset}px`;
        dialog.style.height = "";
        dialog.style.maxHeight = `${Math.max(200, height - 16)}px`;
      }
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      clear();
    };
  }, [mounted, ref]);

  if (!mounted) return null;
  return createPortal(
    <dialog ref={ref} aria-labelledby={id} data-closing={closing || undefined} className="ui-sheet on-white bg-card text-ink shadow-pop" {...handlers}>
      <div className="flex h-full max-h-[inherit] flex-col">
        <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-line pr-2 pl-4">
          <h2 id={id} className="min-w-0 flex-1 truncate text-ui font-semibold text-ink-strong">
            {title}
          </h2>
          <IconButton label="關閉" onClick={onClose}>
            <X size={20} aria-hidden />
          </IconButton>
        </header>
        {subheader && <div className="relative z-10 shrink-0">{subheader}</div>}
        <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", !footer && "pb-[max(0px,calc(env(safe-area-inset-bottom)-1rem))]")}>{children}</div>
        {footer && <footer className="flex shrink-0 justify-end gap-2 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</footer>}
      </div>
    </dialog>,
    container ?? portalRoot(),
  );
}

// ---------- 選單 ----------

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  onSelect?: () => void;
  /** 還不能用的項目：顯示但不能按，並說明原因 */
  disabledReason?: string;
  checked?: boolean;
  danger?: boolean;
}

/** ⋯ 選單：貼著按鈕展開；靠近視窗底部時自動往上展開。Esc、點外面關閉；上下鍵移動；關閉後焦點回到按鈕 */
export function Menu({ label, items, children, disabled, align = "end" }: { disabled?: boolean; label: string; items: MenuItem[]; children: ReactNode; align?: "start" | "end" }) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const btn = trigger.current;
    const menu = list.current;
    if (!btn || !menu) return;
    const place = () => {
      const rect = btn.getBoundingClientRect();
      const menuHeight = menu.offsetHeight;
      const mobileShell = window.innerWidth < 1024;
      const bottomInset = mobileShell ? 68 : 12;
      const topInset = mobileShell ? 56 : 12;
      const spaceBelow = window.innerHeight - rect.bottom - bottomInset;
      const spaceAbove = rect.top - topInset;
      setDropUp(spaceBelow < menuHeight + 8 && spaceAbove > spaceBelow);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])')?.focus();
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, close]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(true);
      return;
    }
    if (e.key === "Tab") {
      close(true);
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const nodes = [...(list.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])') ?? [])];
    if (!nodes.length) return;
    const i = nodes.indexOf(document.activeElement as HTMLElement);
    const j = e.key === "Home" ? 0 : e.key === "End" ? nodes.length - 1 : (i + (e.key === "ArrowDown" ? 1 : nodes.length - 1)) % nodes.length;
    nodes[j].focus();
  };

  return (
    <div ref={wrap} className="relative inline-flex" onKeyDown={onKeyDown}>
      <IconButton ref={trigger} label={label} aria-disabled={disabled} aria-haspopup="menu" aria-expanded={open && !disabled} onClick={() => !disabled && setOpen((v) => !v)}>
        {children}
      </IconButton>
      {open && !disabled && (
        <div
          ref={list}
          role="menu"
          aria-label={label}
          className={cn(
            "ui-pop absolute z-50 w-64 max-w-[calc(100vw-2rem)] rounded-card bg-card py-1.5 shadow-pop",
            dropUp ? "bottom-full mb-1" : "top-full mt-1",
            align === "end"
              ? dropUp ? "right-0 origin-bottom-right" : "right-0 origin-top-right"
              : dropUp ? "left-0 origin-bottom-left" : "left-0 origin-top-left",
          )}
        >
          {items.map((it) => {
            const disabled = !!it.disabledReason;
            const ItemIcon = it.icon;
            return (
              <button
                key={it.label}
                type="button"
                role={it.checked == null ? "menuitem" : "menuitemcheckbox"}
                aria-checked={it.checked}
                aria-disabled={disabled || undefined}
                tabIndex={-1}
                onClick={() => {
                  if (disabled) return;
                  close(true);
                  it.onSelect?.();
                }}
                className={cn(
                  "flex min-h-(--tap) w-full items-center gap-3 px-4 py-2 text-left text-ui",
                  FOCUS,
                  "focus-visible:-outline-offset-2",
                  disabled ? "cursor-default text-ink-muted" : it.danger ? "text-incorrect-ink hover:bg-hover" : "text-ink-strong hover:bg-hover",
                )}
              >
                {ItemIcon && <ItemIcon size={18} aria-hidden className="shrink-0" />}
                <span className="min-w-0 flex-1">
                  {it.label}
                  {disabled && <span className="block text-meta">{it.disabledReason}</span>}
                </span>
                {it.checked && <Check size={18} aria-hidden className="shrink-0 text-blue-deep" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------- 小卡片 ----------

const ClosePopoverContext = createContext(() => {});
export const useClosePopover = () => useContext(ClosePopoverContext);

export function Popover({ label, trigger, triggerClassName, children }: {
  label: string;
  trigger: ReactNode;
  triggerClassName: string;
  children: ReactNode;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const native = useIsClient() && typeof HTMLElement.prototype.showPopover === "function"
    && CSS.supports("position-area", "block-end span-all");

  const cancelHover = useCallback(() => window.clearTimeout(hoverTimer.current), []);
  const close = useCallback(() => {
    cancelHover();
    if (native && panel.current?.matches(":popover-open")) panel.current.hidePopover();
    setOpen(false);
  }, [cancelHover, native]);

  function show() {
    if (native) panel.current?.showPopover();
    setOpen(true);
  }

  useEffect(() => cancelHover, [cancelHover]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      if (panel.current?.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
      close();
    };
    document.addEventListener("keydown", escape);
    if (!native) document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
    };
  }, [close, native, open]);

  useLayoutEffect(() => {
    if (native || !open) return;
    const element = panel.current;
    const trigger = button.current;
    if (!element || !trigger) return;
    const place = () => {
      const rect = trigger.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const left = Math.max(12, Math.min(rect.left, width - element.offsetWidth - 12));
      element.style.left = `${left - rect.left}px`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [native, open]);

  return (
    <div className="relative inline-flex min-w-0" style={{ "--popover-anchor": `--popover-${id.replace(/[^a-zA-Z0-9_-]/g, "")}` } as CSSProperties}>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={id}
        className={cn("ui-popover-trigger", FOCUS, triggerClassName)}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse" && !open) hoverTimer.current = window.setTimeout(show, 300);
        }}
        onPointerLeave={cancelHover}
        onClick={() => {
          cancelHover();
          if (!open) show();
        }}
      >
        {trigger}
      </button>
      <div
        ref={panel}
        id={id}
        role="dialog"
        aria-label={label}
        popover={native ? "auto" : undefined}
        hidden={!native && !open}
        onToggle={(event) => setOpen(event.currentTarget.matches(":popover-open"))}
        className={cn(
          "ui-pop on-white max-h-[min(24rem,60dvh)] w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-card border border-line bg-card p-4 text-ink shadow-pop",
          native ? "ui-anchor-popover" : "absolute top-full z-50 mt-1",
        )}
      >
        {open && <ClosePopoverContext.Provider value={close}>{children}</ClosePopoverContext.Provider>}
      </div>
    </div>
  );
}

// ---------- 提示訊息 ----------

interface ToastItem {
  id: number;
  text: string;
  tone: "neutral" | "error";
  action?: { label: string; run: () => void };
}
type PushToast = (text: string, opts?: { durationMs?: number; tone?: ToastItem["tone"]; action?: ToastItem["action"] }) => void;

const ToastContext = createContext<PushToast>(() => {});

/** 短暫的結果回報(「已收藏」＋復原)。需要使用者處理的錯誤不要用它，用 Notice 或 EmptyState */
export const useToast = () => useContext(ToastContext);

/** 掛在外框一次(B2 第 1 組掛進 (site)/layout)。沒有 Provider 時 useToast 什麼都不做 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<ToastItem[]>([]);
  const isClient = useIsClient();
  const seq = useRef(0);

  const push = useCallback<PushToast>((text, opts) => {
    const id = ++seq.current;
    setList((l) => [...l.slice(-2), { id, text, tone: opts?.tone ?? "neutral", action: opts?.action }]);
    window.setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), opts?.durationMs ?? (opts?.action ? 6000 : 3200));
  }, []);
  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {isClient &&
        createPortal(
          // 手機與直式平板(<1024px)在底部頁籤上方，電腦(≥1024px)在右下
          <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-60 flex flex-col items-center gap-2 px-4 pb-[calc(env(safe-area-inset-bottom)+4.5rem)] lg:items-end lg:pb-6">
            {list.map((t) => (
              <div
                key={t.id}
                className={cn(
                  "ui-pop pointer-events-auto flex max-w-md items-center gap-3 rounded-card px-4 py-2.5 text-ui shadow-pop",
                  t.tone === "error" ? "bg-incorrect-bg text-incorrect-ink" : "bg-card text-ink-strong",
                )}
              >
                <span className="min-w-0 flex-1">{t.text}</span>
                {t.action && (
                  <Button
                    variant="plain"
                    className="-my-1 -mr-2"
                    onClick={() => {
                      t.action!.run();
                      setList((l) => l.filter((x) => x.id !== t.id));
                    }}
                  >
                    {t.action.label}
                  </Button>
                )}
              </div>
            ))}
          </div>,
          portalRoot(),
        )}
    </ToastContext.Provider>
  );
}
