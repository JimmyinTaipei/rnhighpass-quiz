"use client";

import Form from "next/form";
import { Search, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { FOCUS } from "@/components/ui/primitives";
import { SOURCE_EXAMPLE } from "@/lib/question-ref";
import {
  clampSearchQuery,
  SEARCH_QUERY_MAX_CHARS,
  SEARCH_QUERY_TOO_LONG_COPY,
  searchParameters,
  type SearchScope,
} from "@/lib/search";
import { cn } from "@/lib/utils";

export type { SearchScope } from "@/lib/search";

/** 送出型搜尋框（21b）：放大鏡＋框＋「搜尋」按鈕＋框上方「搜尋範圍：XX」。送出後到 /search 帶著目前範圍 */
export function SearchBox({
  scope = "all",
  className = "",
  subject,
  type,
  label,
}: {
  scope?: SearchScope;
  className?: string;
  subject?: string;
  type?: string;
  label?: string;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [truncated, setTruncated] = useState(false);
  const composing = useRef(false);
  const filters = searchParameters({ q: "", scope, subject, type });

  const defaultLabel =
    scope === "knowledge"
      ? "搜尋範圍：知識庫文字與表格"
      : scope === "tables"
        ? "搜尋範圍：比較表"
        : "搜尋範圍：全站";

  const handleChange = (raw: string) => {
    if (composing.current) {
      setValue(raw);
      return;
    }
    const clamped = clampSearchQuery(raw);
    setValue(clamped.value);
    setTruncated(clamped.truncated);
  };

  return (
    <Form action="/search" role="search" className={className}>
      {Array.from(filters, ([name, val]) => <input key={name} type="hidden" name={name} value={val} />)}
      <label htmlFor={inputId} className="mb-1.5 block text-meta font-medium text-ink-muted">
        {label ?? defaultLabel}
      </label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            name="q"
            required
            enterKeyHint="search"
            data-max-chars={SEARCH_QUERY_MAX_CHARS}
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={(e) => { composing.current = false; handleChange(e.currentTarget.value); }}
            placeholder={
              subject ? "搜尋本科題目、解答與表格…" : scope === "tables" ? "搜尋表格名稱、表頭與內容…" : scope === "knowledge"
                ? "搜尋知識庫：疾病、藥物、檢驗…"
                : `搜尋知識庫、考古題，或輸入題號（例：${SOURCE_EXAMPLE}）`
            }
            className="min-h-(--tap) w-full rounded-btn border border-line-strong bg-card py-2 pr-10 pl-10 text-base text-ink-strong placeholder:text-ink-muted focus:border-blue-accent focus:outline-none focus:ring-2 focus:ring-blue-accent/30 [&::-webkit-search-cancel-button]:hidden"
          />
          {value && (
            <button
              type="button"
              aria-label="清除關鍵字"
              onClick={() => {
                setValue("");
                setTruncated(false);
                inputRef.current?.focus();
              }}
              className={cn(
                "absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors duration-(--dur-fast) hover:bg-hover hover:text-ink-strong",
                FOCUS,
              )}
            >
              <X size={16} aria-hidden />
            </button>
          )}
        </div>
        <button
          type="submit"
          aria-label="搜尋"
          className={cn(
            "inline-flex min-h-(--tap) shrink-0 items-center justify-center gap-1.5 rounded-btn bg-subj-deep px-4 py-2 text-ui font-semibold text-on-deep transition-opacity hover:opacity-90 max-[359px]:px-3",
            FOCUS,
          )}
        >
          <Search size={18} aria-hidden className="hidden max-[359px]:block" />
          <span className="max-[359px]:hidden">搜尋</span>
        </button>
      </div>
      {truncated && (
        <p role="status" className="mt-1.5 text-meta text-warning-ink">
          {SEARCH_QUERY_TOO_LONG_COPY}
        </p>
      )}
    </Form>
  );
}
