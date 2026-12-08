"use client";

import Form from "next/form";
import { Search } from "lucide-react";
import { useId, useRef, useState } from "react";
import { SOURCE_EXAMPLE } from "@/lib/question-ref";
import {
  clampSearchQuery,
  SEARCH_QUERY_MAX_CHARS,
  SEARCH_QUERY_TOO_LONG_COPY,
  searchParameters,
  type SearchScope,
} from "@/lib/search";

export type { SearchScope } from "@/lib/search";

/** 其他頁(知識庫、比較表)的搜尋入口：送出後到 /search，帶著目前的範圍；結果頁本身用 SearchApp 的即時搜尋框 */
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
  const [value, setValue] = useState("");
  const [truncated, setTruncated] = useState(false);
  const composing = useRef(false);
  const filters = searchParameters({ q: "", scope, subject, type });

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
      <label htmlFor={inputId} className="mb-2 block text-ui font-medium text-ink">{label ?? (scope === "knowledge" ? "搜尋範圍：知識庫文字與表格" : "搜尋範圍：全站")}</label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search size={16} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
          <input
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
            className="min-h-11 w-full rounded-btn border border-line bg-card py-2 pr-3 pl-9 text-base text-ink-strong placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-subj-accent/40"
          />
        </div>
        <button type="submit" className="shrink-0 rounded-btn bg-subj-deep px-4 py-2 text-ui font-semibold text-on-deep transition-opacity hover:opacity-90">搜尋</button>
      </div>
      {truncated && (
        <p role="status" className="mt-1.5 text-meta text-warning-ink">
          {SEARCH_QUERY_TOO_LONG_COPY}
        </p>
      )}
    </Form>
  );
}
