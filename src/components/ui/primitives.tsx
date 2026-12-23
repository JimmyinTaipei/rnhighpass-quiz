// UI system 基礎元件(docs/網站/UI/設計規範.md)。這個檔案沒有 "use client"：
// 裡面的元件都沒有自己的狀態，章節頁、知識頁這類 server 元件可以直接用；
// 在 client 元件裡用也可以(給 onClick 等事件)。需要自己管狀態的放 controls.tsx、overlays.tsx。
//
// 數值只用 token(globals.css 的 @theme)：顏色 bg-card／text-ink…、字級 text-meta／text-ui…、
// 圓角 rounded-card／btn／chip／full。每個元件的每種狀態都在 /dev/ui 展示。

import Link from "next/link";
import { useId, type ButtonHTMLAttributes, type ComponentProps, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { AlertCircle, AlertTriangle, Check, CheckCircle2, ChevronRight, Filter, Info, X, type LucideIcon } from "lucide-react";
import { LinkPending } from "./LinkPending";
import { NativeSelect } from "./NativeSelect";
import { cn } from "@/lib/utils";

/** 鍵盤焦點：所有可點元件共用 */
export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-deep";

// ---------- 按鈕 ----------

export type ButtonVariant = "primary" | "strong" | "subject" | "soft" | "gray" | "danger" | "plain";
export type ButtonSize = "md" | "lg";

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  /** 主要動作：深藍底白字(2026-12-03 元件對照決定，仿後醫)。一個畫面只有一顆 primary 或 subject */
  primary: "bg-blue-deep font-semibold text-on-deep hover:opacity-90",
  /** 和 primary 相同(刷題頁「開始」先用了這個名字，保留) */
  strong: "bg-blue-deep font-semibold text-on-deep hover:opacity-90",
  /** 主要動作：深考科色底＋白字(放在 [data-group] 底下，2026-12-03 決定) */
  subject: "bg-subj-deep font-semibold text-on-deep hover:opacity-90",
  /** 淡色強調(科目淺色底)。字用 subj-ink：subj-deep 在 BM／FA／MS 的淺色底上只有 4.2–4.5:1(/dev/ui 量測) */
  soft: "bg-subj-light font-medium text-subj-ink hover:bg-subj-mid",
  /** 次要動作(灰底) */
  gray: "bg-fill font-medium text-ink hover:bg-fill-strong",
  /** 刪除、清除這類不能復原的動作 */
  danger: "bg-incorrect-bg font-semibold text-incorrect-ink hover:bg-incorrect-strong",
  /** 文字按鈕：取消、對話框與提示訊息裡的次要動作 */
  plain: "font-medium text-blue-deep hover:bg-hover",
};

// md：外觀約 32px 高的膠囊，::after 上下各外擴 6px，可點範圍到 44px，外觀不變
// lg：首頁、空狀態的大顆按鈕，本身就有 44px
const BUTTON_SIZE: Record<ButtonSize, string> = {
  md: "min-h-8 gap-1.5 px-3.5 py-1.5 text-meta after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
  lg: "min-h-(--tap) gap-2 px-6 py-2.5 text-ui",
};

export function buttonClass({ variant = "gray", size = "md", block, className }: { variant?: ButtonVariant; size?: ButtonSize; block?: boolean; className?: string } = {}) {
  return cn(
    "relative inline-flex items-center justify-center rounded-full whitespace-nowrap no-underline transition-colors duration-(--dur-fast)",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
    FOCUS,
    BUTTON_SIZE[size],
    BUTTON_VARIANT[variant],
    block && "w-full",
    className,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconEnd?: LucideIcon;
  block?: boolean;
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** 動作用 Button，跳頁用 LinkButton */
export function Button({ variant, size = "md", icon: IconStart, iconEnd: IconEnd, block, loading, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  const iconSize = size === "lg" ? 18 : 15;
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass({ variant, size, block, className })} {...rest}>
      {loading ? <Spinner size={iconSize} /> : IconStart && <IconStart size={iconSize} aria-hidden />}
      {children}
      {IconEnd && <IconEnd size={iconSize} aria-hidden />}
    </button>
  );
}

interface LinkButtonProps extends Omit<ComponentProps<typeof Link>, "className"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconEnd?: LucideIcon;
  block?: boolean;
  className?: string;
}

export function LinkButton({ variant, size = "md", icon: IconStart, iconEnd: IconEnd, block, className, children, ...rest }: LinkButtonProps) {
  const iconSize = size === "lg" ? 18 : 15;
  return (
    <Link className={buttonClass({ variant, size, block, className })} {...rest}>
      {IconStart && <IconStart size={iconSize} aria-hidden />}
      {children}
      {IconEnd && <IconEnd size={iconSize} aria-hidden />}
      <LinkPending size={iconSize} />
    </Link>
  );
}

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  /** 必填：螢幕報讀與滑過提示 */
  label: string;
  /** 切換型按鈕(例如反白、展開) */
  pressed?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** 只有圖示的按鈕。點擊熱區直接滿足 --tap（44px，觸控 48px） */
export function IconButton({ label, pressed, className, children, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={cn(
        "relative inline-flex size-(--tap) shrink-0 items-center justify-center rounded-btn text-ink transition-colors duration-(--dur-fast)",
        "hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40",
        FOCUS,
        pressed && "bg-blue-light text-blue-ink hover:bg-blue-light",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

// ---------- 標籤、卡片 ----------

export type Tone = "neutral" | "blue" | "subject" | "correct" | "incorrect" | "warning" | "outline";

const TONE: Record<Tone, string> = {
  neutral: "bg-fill text-ink",
  blue: "bg-blue-light text-blue-ink",
  subject: "bg-subj-light text-subj-ink",
  correct: "bg-correct-bg text-correct-ink",
  incorrect: "bg-incorrect-bg text-incorrect-ink",
  warning: "bg-warning-bg text-warning-ink",
  outline: "border border-line text-ink-muted",
};

/** 短詞標示：小兒、類型、草稿、來源 */
export function Badge({ tone = "neutral", icon: IconStart, children, className }: { tone?: Tone; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-meta font-medium whitespace-nowrap", TONE[tone], className)}>
      {IconStart && <IconStart size={12} aria-hidden />}
      {children}
    </span>
  );
}

type CardTag = "section" | "div" | "article" | "aside" | "form";

/**
 * 白底卡片。不加陰影、不卡片套卡片。
 * 一律白底＋細框線(2026-12-03 頁面底改成後醫的淺色後加上)。
 * 卡片內部的內嵌區塊請用 bg-inset、列用 bg-row，會自動和卡片反差。
 */
export function Card({ as: Tag = "section", padding = "md", className, children, ...rest }: { as?: CardTag; padding?: "none" | "sm" | "md"; className?: string; children: ReactNode; id?: string; "aria-label"?: string; "aria-labelledby"?: string }) {
  return (
    <Tag className={cn("on-white rounded-card border border-line bg-card", padding === "md" && "p-4 sm:p-6", padding === "sm" && "p-4", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** 區塊小標，右側可放動作 */
export function SectionTitle({ children, action, id, className }: { children: ReactNode; action?: ReactNode; id?: string; className?: string }) {
  return (
    <div className={cn("mb-2 flex min-h-8 items-center justify-between gap-3", className)}>
      <h2 id={id} className="text-ui font-semibold text-ink-muted">
        {children}
      </h2>
      {action}
    </div>
  );
}

// ---------- 清單 ----------

interface ListRowProps {
  title: ReactNode;
  /** 第二行輔助資訊 */
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** 預設：可點的列才顯示箭頭 */
  chevron?: boolean;
  /** 目前所在的項目(側欄樹、章節列) */
  current?: boolean;
  className?: string;
}

/** 清單的一列：給 href 是連結、給 onClick 是按鈕、都不給是純顯示。放在 ListCard 裡 */
export function ListRow({ title, meta, leading, trailing, href, onClick, chevron, current, className }: ListRowProps) {
  const interactive = !!(href || onClick);
  const body = (
    <>
      {leading && <span className="flex shrink-0 items-center text-ink-muted">{leading}</span>}
      <span className="min-w-0 flex-1 py-2.5">
        <span className={cn("block text-ui text-ink-strong [overflow-wrap:anywhere]", current && "font-semibold text-subj-deep")}>{title}</span>
        {meta && <span className="mt-0.5 block text-meta text-ink-muted">{meta}</span>}
      </span>
      {trailing && <span className="flex shrink-0 items-center gap-2 text-meta text-ink-muted tabular-nums">{trailing}</span>}
      {(chevron ?? interactive) && <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />}
    </>
  );
  const cls = cn(
    "flex min-h-(--option-h) w-full items-center gap-3 px-4 text-left no-underline",
    interactive && cn("transition-colors duration-(--dur-fast) hover:bg-hover", FOCUS, "focus-visible:-outline-offset-2"),
    current && "bg-subj-light hover:bg-subj-light",
    className,
  );
  const row = href ? (
    <Link href={href} aria-current={current ? "page" : undefined} className={cls}>
      {body}
    </Link>
  ) : onClick ? (
    <button type="button" onClick={onClick} aria-current={current || undefined} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
  return <li>{row}</li>;
}

/** 把多列 ListRow 包成一張卡，列與列之間有分隔線 */
export function ListCard({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <ul aria-label={label} className={cn("divide-y divide-line overflow-hidden rounded-card border border-line bg-card", className)}>
      {children}
    </ul>
  );
}

// ---------- 收合區 ----------

/** 原生 details＋summary。server 元件可用，不需要 JS 就能開合 */
export function Disclosure({ title, meta, defaultOpen, children, className, id, onToggle }: { onToggle?: ComponentProps<"details">["onToggle"]; title: ReactNode; meta?: ReactNode; defaultOpen?: boolean; children: ReactNode; className?: string; id?: string }) {
  return (
    <details id={id} onToggle={onToggle} open={defaultOpen} className={cn("group", className)}>
      <summary className={cn("flex min-h-(--tap) cursor-pointer list-none items-center gap-2 rounded-btn px-1 [&::-webkit-details-marker]:hidden", FOCUS)}>
        <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted transition-transform duration-(--dur-fast) group-open:rotate-90" />
        <span className="min-w-0 flex-1 text-ui font-semibold text-ink-strong">{title}</span>
        {meta && <span className="shrink-0 text-meta text-ink-muted tabular-nums">{meta}</span>}
      </summary>
      <div className="fade-in pt-1 pb-2 pl-7">{children}</div>
    </details>
  );
}

// ---------- 選項列 ----------

export type OptionState = "idle" | "selected" | "correct" | "incorrect" | "missed" | "dimmed";

// 2026-12-03 改成後醫題庫的樣子：白底＋細框線，狀態用框線色＋淡底＋字母圈表示
const OPTION: Record<OptionState, string> = {
  idle: "border-line bg-card hover:bg-hover",
  selected: "border-blue-deep bg-blue-light",
  correct: "border-correct bg-correct-bg",
  incorrect: "border-incorrect bg-incorrect-bg",
  // 正解但沒選到：底色和答對一樣，字母圈維持空心，和「選了、答對」區分
  missed: "border-correct bg-correct-bg",
  // R6-04：改用文字色淡化而非整列 opacity-60，確保內文與「原卷 X」在淺／深色皆達 WCAG AA ≥ 4.5:1
  dimmed: "border-line bg-card text-ink-muted",
};
/** 字母圈：未選空心灰框；選了的實心；沒選到的正解空心綠框 */
const OPTION_LETTER: Record<OptionState, string> = {
  idle: "border-line-strong text-ink",
  selected: "border-blue-deep bg-blue-deep text-on-deep",
  correct: "border-correct-ink bg-correct-ink text-correct-bg",
  incorrect: "border-incorrect-ink bg-incorrect-ink text-incorrect-bg",
  missed: "border-correct-ink text-correct-ink",
  dimmed: "border-line-strong text-ink-muted",
};
/** 右邊看得到的文字：狀態不只靠顏色 */
const OPTION_NOTE: Partial<Record<OptionState, string>> = { correct: "正解", incorrect: "你的答案", missed: "正解" };

interface OptionRowProps {
  letter: string;
  state: OptionState;
  /** 複選題：字母框改方形 */
  multi?: boolean;
  /** 作答後鎖住 */
  locked?: boolean;
  onSelect?: () => void;
  /** 選項打亂揭曉後維持畫面字母，這裡補原卷字母對照，例如「原卷 C」 */
  hint?: string;
  /** C01：放在選項按鈕外同列的輔助動作（例如行內圖片載入失敗時的「重試圖片」，避免巢狀按鈕） */
  aside?: ReactNode;
  children: ReactNode;
}

/** 題目選項。整列可點，高度 ≥ --option-h；答對、答錯除了顏色還有圖示與文字(不只靠紅綠) */
export function OptionRow({ letter, state, multi, locked, onSelect, hint, aside, children }: OptionRowProps) {
  const chosen = state === "selected" || state === "correct" || state === "incorrect";
  const note = OPTION_NOTE[state];
  const optionButton = (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={chosen}
      aria-disabled={locked || undefined}
      data-state={state}
      onClick={locked ? undefined : onSelect}
      className={cn(
        "flex min-h-(--option-h) items-start gap-3 rounded-btn border px-3 py-3 text-left text-ui text-ink-strong",
        aside ? "min-w-0 flex-1" : "w-full",
        "transition-[background-color,border-color,opacity] duration-(--dur-fast) ease-out",
        FOCUS,
        OPTION[state],
        locked ? "cursor-default" : "active:bg-hover",
        locked && state === "idle" && "hover:bg-card",
      )}
    >
      <span
        aria-hidden
        className={cn("flex size-7 shrink-0 items-center justify-center border text-ui font-semibold", multi ? "rounded-chip" : "rounded-full", OPTION_LETTER[state])}
      >
        {letter}
      </span>
      <span className="sr-only">選項 {letter}：</span>
      <span className="min-w-0 flex-1 self-center leading-relaxed [overflow-wrap:anywhere]">{children}</span>
      {(note || hint) && (
        <span className="mt-1 flex shrink-0 flex-col items-end gap-0.5 sm:flex-row-reverse sm:items-center sm:gap-2">
          {note && (
            <span className={cn("icon-pop flex items-center gap-1 text-meta font-medium", state === "incorrect" ? "text-incorrect-ink" : "text-correct-ink")}>
              {state === "incorrect" ? <X size={16} aria-hidden /> : <Check size={16} aria-hidden />}
              {note}
            </span>
          )}
          {hint && (
            <span
              className={cn(
                "text-meta font-normal",
                state === "correct" || state === "missed"
                  ? "text-correct-ink"
                  : state === "incorrect"
                    ? "text-incorrect-ink"
                    : "text-ink",
              )}
            >
              （{hint}）
            </span>
          )}
        </span>
      )}
    </button>
  );
  if (!aside) return optionButton;
  return (
    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
      {optionButton}
      <div className="shrink-0">{aside}</div>
    </div>
  );
}

// ---------- 篩選膠囊 ----------

/**
 * 篩選條件的膠囊。給 href 是連結(用網址參數篩選，server 頁面)，給 onToggle 是切換按鈕。
 * 選中是深藍底白字(白字只放 blue-deep 上)。
 */
export function Chip({ selected, href, onToggle, count, children, className }: { selected: boolean; href?: string; onToggle?: () => void; count?: number; children: ReactNode; className?: string }) {
  const cls = cn(
    "relative inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-meta whitespace-nowrap no-underline transition-colors duration-(--dur-fast)",
    "after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
    FOCUS,
    selected ? "bg-blue-deep font-medium text-on-deep" : "border border-line bg-card text-ink hover:bg-hover",
    className,
  );
  const body = (
    <>
      {children}
      {count != null && <span className={cn("tabular-nums", selected ? "text-on-deep" : "text-ink-muted")}>{count.toLocaleString()}</span>}
    </>
  );
  if (href)
    return (
      <Link href={href} aria-current={selected ? "true" : undefined} className={cls} scroll={false}>
        {body}
      </Link>
    );
  return (
    <button type="button" aria-pressed={selected} onClick={onToggle} className={cls}>
      {body}
    </button>
  );
}

// ---------- 勾選、開關(原生 input：表單送出、server action 都能用) ----------

interface CheckProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
  hint?: ReactNode;
  count?: number;
  ref?: Ref<HTMLInputElement>;
}

export function Checkbox({ label, hint, count, className, disabled, ...rest }: CheckProps) {
  return (
    <label className={cn("flex min-h-(--tap) cursor-pointer items-center gap-3 rounded-btn px-2 text-ui text-ink-strong hover:bg-hover", disabled && "cursor-not-allowed opacity-50 hover:bg-transparent", className)}>
      <input type="checkbox" disabled={disabled} className="peer sr-only" {...rest} />
      <span
        aria-hidden
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-chip border-[1.5px] border-line-strong bg-card text-on-deep",
          "peer-checked:border-blue-deep peer-checked:bg-blue-deep [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100",
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-deep",
        )}
      >
        <Check size={14} strokeWidth={3} />
      </span>
      <span className="min-w-0 flex-1 py-2">
        <span className="block">{label}</span>
        {hint && <span className="mt-0.5 block text-meta text-ink-muted">{hint}</span>}
      </span>
      {count != null && <span className="shrink-0 text-meta text-ink-muted tabular-nums">{count.toLocaleString()}</span>}
    </label>
  );
}

export function Switch({ label, hint, className, disabled, ...rest }: Omit<CheckProps, "count">) {
  return (
    <label className={cn("flex min-h-(--option-h) cursor-pointer items-center gap-3 rounded-btn px-2 hover:bg-hover", disabled && "cursor-not-allowed opacity-50 hover:bg-transparent", className)}>
      <span className="min-w-0 flex-1 py-2">
        <span className="block text-ui text-ink-strong">{label}</span>
        {hint && <span className="mt-0.5 block text-meta text-ink-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" disabled={disabled} className="peer sr-only" {...rest} />
      <span
        aria-hidden
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full bg-fill-strong transition-colors duration-(--dur-fast)",
          "peer-checked:bg-blue-deep peer-checked:[&>span]:translate-x-5",
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-deep",
        )}
      >
        <span className="absolute top-0.5 left-0.5 size-6 rounded-full bg-card shadow-pop transition-transform duration-(--dur-fast) ease-(--ease-out)" />
      </span>
    </label>
  );
}

// ---------- 表單欄位(字級一律 16px：低於 16px iOS 會放大頁面) ----------

const FIELD = cn(
  "min-h-(--tap) w-full min-w-0 rounded-btn border border-line-strong bg-card px-3 text-base text-ink-strong placeholder:text-ink-muted",
  "disabled:cursor-not-allowed disabled:bg-hover disabled:text-ink-muted",
  FOCUS,
  "focus-visible:outline-offset-0",
);

function FieldFrame({ id, label, hideLabel, hint, error, className, children }: { id: string; label: string; hideLabel?: boolean; hint?: ReactNode; error?: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-ui font-medium text-ink-strong"}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} role="alert" className="mt-1.5 flex items-center gap-1 text-meta text-incorrect-ink">
          <AlertCircle size={14} aria-hidden />
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-msg`} className="mt-1.5 text-meta text-ink-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  /** 必填；版面放不下時用 hideLabel 只給螢幕報讀 */
  label: string;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

export function TextField({ label, hideLabel, hint, error, leading, trailing, className, id: givenId, ...rest }: TextFieldProps) {
  const auto = useId();
  const id = givenId ?? auto;
  return (
    <FieldFrame id={id} label={label} hideLabel={hideLabel} hint={hint} error={error} className={className}>
      <div className="relative">
        {leading && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted">{leading}</span>}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className={cn(FIELD, !!leading && "pl-10", !!trailing && "pr-10 [&::-webkit-search-cancel-button]:hidden", error && "border-incorrect")}
          {...rest}
        />
        {trailing && <span className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</span>}
      </div>
    </FieldFrame>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** 必填；版面放不下時用 hideLabel 只給螢幕報讀 */
  label: string;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({ label, hideLabel, hint, error, rows = 4, className, id: givenId, ...rest }: TextareaProps) {
  const auto = useId();
  const id = givenId ?? auto;
  return (
    <FieldFrame id={id} label={label} hideLabel={hideLabel} hint={hint} error={error} className={className}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={cn(FIELD, "py-2 leading-relaxed", error && "border-incorrect")}
        {...rest}
      />
    </FieldFrame>
  );
}

/** 篩選型搜尋框（21b）：漏斗圖示＋沒有送出鈕＋placeholder「篩選…」＋有字顯示 ×＋框下可顯示筆數 */
export function SearchField({
  label = "篩選",
  placeholder = "篩選…",
  onClear,
  countText,
  value,
  className,
  ...rest
}: Omit<TextFieldProps, "label" | "leading" | "trailing" | "type"> & {
  label?: string;
  /** 傳入時且有文字會在右側顯示 × 清除鈕 */
  onClear?: () => void;
  /** 顯示在框下方的即時筆數（例：「共 12 筆」） */
  countText?: ReactNode;
}) {
  const hasValue = typeof value === "string" && value.length > 0;
  return (
    <div className={className}>
      <TextField
        type="search"
        label={label}
        hideLabel
        placeholder={placeholder}
        leading={<Filter size={18} aria-hidden />}
        trailing={
          onClear && hasValue ? (
            <button
              type="button"
              aria-label="清除篩選"
              onClick={onClear}
              className={cn("flex size-9 items-center justify-center rounded-btn text-ink-muted transition-colors duration-(--dur-fast) hover:bg-hover hover:text-ink-strong", FOCUS)}
            >
              <X size={16} aria-hidden />
            </button>
          ) : undefined
        }
        value={value}
        enterKeyHint="search"
        {...rest}
      />
      {countText && (
        <p role="status" className="mt-1.5 text-meta text-ink-muted tabular-nums">
          {countText}
        </p>
      )}
    </div>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hideLabel?: boolean;
  hint?: ReactNode;
  options?: { value: string; label: string }[];
  ref?: Ref<HTMLSelectElement>;
}

/** 原生白底下拉選單(2026-11-02 使用者在 UI 對照庫選定)。選項多、不適合 Segmented 時用 */
export function Select({ label, hideLabel, hint, options, children, className, id: givenId, ...rest }: SelectProps) {
  const auto = useId();
  const id = givenId ?? auto;
  return (
    <FieldFrame id={id} label={label} hideLabel={hideLabel} hint={hint} className={className}>
      <NativeSelect id={id} aria-describedby={hint ? `${id}-msg` : undefined} {...rest}>
        {options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        {children}
      </NativeSelect>
    </FieldFrame>
  );
}

// ---------- 進度、數字 ----------

export function ProgressBar({ value, max, label, tone = "blue", className }: { value: number; max: number; label: string; tone?: "blue" | "subject" | "correct" | "warning" | "incorrect"; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className={cn("h-1.5 overflow-hidden rounded-full bg-fill", className)}>
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-(--dur) ease-(--ease-out)",
          tone === "blue" && "bg-blue-accent",
          tone === "subject" && "bg-subj-accent",
          tone === "correct" && "bg-correct",
          tone === "warning" && "bg-warning",
          tone === "incorrect" && "bg-incorrect",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** 大數字＋說明(統計、首頁卡) */
export function Stat({ value, label, hint, className }: { value: ReactNode; label: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="text-display font-semibold text-ink-strong tabular-nums">{value}</div>
      <div className="mt-0.5 text-meta text-ink-muted">{label}</div>
      {hint && <div className="mt-0.5 text-meta text-ink-muted">{hint}</div>}
    </div>
  );
}

export function Spinner({ size = 18, label }: { size?: number; label?: string }) {
  return (
    <span role={label ? "status" : undefined} aria-label={label} className="inline-flex">
      <svg viewBox="0 0 24 24" width={size} height={size} className="animate-spin" aria-hidden>
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
        <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

// ---------- 空狀態、提示條 ----------

/** 空白、錯誤、尚未開放：說明發生什麼事，並給下一步(action) */
export function EmptyState({ icon: IconMain = Info, title, children, action, tone = "neutral", className }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode; tone?: "neutral" | "error"; className?: string }) {
  const Shown = tone === "error" ? AlertTriangle : IconMain;
  return (
    <div role={tone === "error" ? "alert" : undefined} className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      <span className={cn("flex size-12 items-center justify-center rounded-full", tone === "error" ? "bg-incorrect-bg text-incorrect-ink" : "bg-fill text-ink-muted")}>
        <Shown size={22} aria-hidden />
      </span>
      <h3 className="mt-3 text-ui font-semibold text-ink-strong">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-ui text-ink-muted">{children}</p>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

const NOTICE_ICON = { blue: Info, warning: AlertTriangle, incorrect: AlertCircle, correct: CheckCircle2 } as const;

/** 頁面內的提示條(說明、警示、錯誤)。短暫的結果回報用 Toast */
export function Notice({ tone = "blue", icon, children, action, className }: { tone?: "blue" | "warning" | "incorrect" | "correct"; icon?: LucideIcon; children: ReactNode; action?: ReactNode; className?: string }) {
  const Shown = icon ?? NOTICE_ICON[tone];
  return (
    <div role={tone === "incorrect" ? "alert" : undefined} className={cn("flex items-start gap-2.5 rounded-btn px-3 py-2.5 text-ui", TONE[tone], className)}>
      <Shown size={18} aria-hidden className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
