"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { questionCountText } from "@/lib/question-sets";
import { usePathname } from "next/navigation";
import { ChevronDown, Filter, Stethoscope, X } from "lucide-react";
import { filterDiseaseTags, loadDiseaseTags, type DiseaseTagRow } from "@/lib/disease-tag-index";
import { clampSearchQuery, SEARCH_QUERY_MAX_CHARS, SEARCH_QUERY_TOO_LONG_COPY } from "@/lib/search";
import { Button } from "@/components/ui/primitives";
import { BackButton } from "@/components/shell/TitleBack";
import type { DiseaseTagSummary } from "@/lib/data";

interface DiseaseSidebarProps {
  tags: DiseaseTagSummary[];
}

/**
 * 疾病軸的側邊欄。
 *
 * 結構刻意與 ReadingSidebar 一致：放在 diseases/layout.tsx 這個沒有動態參數的
 * 共用段，所以切標籤時左側清單不重繪，只有右側題目換掉。
 *
 * 常見疾病列出題數最多的標籤。
 */
export function DiseaseSidebar({ tags }: DiseaseSidebarProps) {
  const pathname = usePathname();
  const current = decodeURIComponent(pathname.replace(/^\/diseases\/?/, ""));

  return (
    <>
      {/* 欄位與章節頁、知識頁同一套（ReadingFrame）：返回鍵在目錄最上面、跟目錄一起 sticky */}
      <aside className="hidden @3xl:block @6xl:w-[240px] @6xl:justify-self-end">
        <div className="sticky top-[calc(var(--desk-bar)+1rem)] flex max-h-[calc(100dvh-2rem-var(--desk-bar))] flex-col">
          <BackButton show="block" className="mb-2" />
          <nav aria-label="疾病標籤" className="min-h-0 flex-1 overflow-y-auto pb-10 pr-1">
            <DiseaseListBody tags={tags} current={current} />
          </nav>
        </div>
      </aside>

      {current !== "" && (
        <details className="group rounded-card border border-line bg-card px-4 py-1.5 @3xl:hidden">
          <summary
            aria-label={`切換疾病，目前為 ${current}`}
            className="flex min-h-(--tap) cursor-pointer list-none items-center justify-between gap-2 text-ui font-medium text-subj-deep [&::-webkit-details-marker]:hidden"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate">{current}</span>
              <span className="shrink-0 whitespace-nowrap text-meta font-normal text-ink-muted">切換疾病</span>
            </span>
            <ChevronDown
              size={18}
              aria-hidden
              className="shrink-0 text-subj-deep transition-transform duration-(--dur-fast) group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <div className="max-h-[50dvh] overflow-y-auto overscroll-contain border-t border-line pb-2 pt-2"><DiseaseListBody tags={tags} current={current} /></div>
        </details>
      )}
    </>
  );
}

const ROW =
  "flex items-center gap-2 rounded-chip px-2 py-1.5 text-ui transition-colors duration-(--dur-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-subj-accent motion-reduce:transition-none";

function TagLink({ tag, count, current, showCurrent, prefetch }: {
  tag: string;
  count?: number;
  current: string;
  showCurrent?: boolean;
  prefetch?: false;
}) {
  const isCurrent = tag === current;
  return (
    <li>
      <Link
        href={`/diseases/${encodeURIComponent(tag)}`}
        aria-current={isCurrent ? "page" : undefined}
        prefetch={prefetch}
        className={`${ROW} ${isCurrent ? "bg-subj-light font-medium text-subj-ink" : "text-ink hover:bg-surface-hover"}`}
      >
        <span className="min-w-0 flex-1 truncate">{tag}</span>
        {showCurrent && <span className="shrink-0 text-meta text-subj-deep">目前</span>}
        {count !== undefined && (
          <span className="shrink-0 text-meta font-normal text-ink-muted" title={questionCountText("S5", count)}>
            {count} 題
          </span>
        )}
      </Link>
    </li>
  );
}

const COUNT_SECTIONS = [
  { label: "20 題以上", min: 20, max: Infinity },
  { label: "10–19 題", min: 10, max: 19 },
  { label: "5–9 題", min: 5, max: 9 },
  { label: "2–4 題", min: 2, max: 4 },
  { label: "1 題", min: 1, max: 1 },
];

/** 電腦與手機共用側欄內容，各自保有搜尋和展開狀態；也供 `/diseases` 索引頁使用。 */
export function DiseaseListBody({ tags, current }: { tags: DiseaseTagSummary[]; current: string }) {
  const inputId = useId();
  const composing = useRef(false);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const [text, setText] = useState("");
  const [truncated, setTruncated] = useState(false);
  const [all, setAll] = useState<DiseaseTagRow[] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const ensureLoaded = () => {
    if (all || loading) return;
    setLoading(true);
    setFailed(false);
    void loadDiseaseTags()
      .then(setAll, () => setFailed(true))
      .finally(() => setLoading(false));
  };
  const expand = () => {
    setExpanded(true);
    ensureLoaded();
    listHeading.current?.focus();
  };
  const collapse = () => {
    setExpanded(false);
    listHeading.current?.focus();
  };
  const typed = (raw: string) => {
    ensureLoaded();
    // 注音／拼音選字中不截斷（組字中的字元數不準），選完字再算
    if (composing.current) return setText(raw);
    const clamped = clampSearchQuery(raw);
    setText(clamped.value);
    setTruncated(clamped.truncated);
  };
  const searching = text.trim() !== "";
  const result = searching && all ? filterDiseaseTags(all, text) : null;
  const total = all?.length.toLocaleString("zh-TW");
  const showCurrent = current !== "" && !tags.some((t) => t.tag === current);

  return (
    <>
      <div className="flex items-center gap-1.5 px-2 py-1.5 text-base font-semibold text-subj-deep">
        <Stethoscope size={16} className="shrink-0 text-subj-accent" />
        <span className="min-w-0 flex-1 truncate">依疾病瀏覽</span>
      </div>

      <div className="relative mb-1.5">
        <label htmlFor={inputId} className="sr-only">篩選疾病</label>
        <Filter size={14} aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-muted" />
        <input
          id={inputId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          data-max-chars={SEARCH_QUERY_MAX_CHARS}
          value={text}
          placeholder="篩選疾病"
          onFocus={ensureLoaded}
          onChange={(e) => typed(e.target.value)}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={(e) => { composing.current = false; typed(e.currentTarget.value); }}
          className="min-h-9 w-full rounded-btn border border-line-strong bg-card py-1.5 pr-8 pl-8 text-base text-ink-strong placeholder:text-ink-muted focus:border-blue-accent focus:outline-none focus:ring-2 focus:ring-blue-accent/30 md:text-ui [&::-webkit-search-cancel-button]:hidden"
        />
        {text && (
          <button
            type="button"
            aria-label="清除篩選"
            onClick={() => { setText(""); setTruncated(false); }}
            className="absolute top-1/2 right-1 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-hover"
          >
            <X size={14} aria-hidden />
          </button>
        )}
      </div>
      {searching && result && (
        <p role="status" className="mb-1.5 px-2 text-meta text-ink-muted tabular-nums">
          共 {(result.shown.length + result.more).toLocaleString("zh-TW")} 筆
        </p>
      )}
      {truncated && (
        <p role="status" className="px-2 pb-1 text-meta text-warning-ink">
          {SEARCH_QUERY_TOO_LONG_COPY}
        </p>
      )}

      {searching ? (
        <div aria-live="polite">
          {failed ? (
            <p className="px-2 py-1 text-meta text-ink-muted">疾病清單載入失敗，請重新整理後再試</p>
          ) : !result ? (
            <p className="px-2 py-1 text-meta text-ink-muted">載入中…</p>
          ) : result.shown.length === 0 ? (
            <p className="px-2 py-1 text-meta text-ink-muted">找不到符合的疾病</p>
          ) : (
            <>
              <ul>
                {result.shown.map(([tag, count]) => (
                  <TagLink key={tag} tag={tag} count={count} current={current} />
                ))}
              </ul>
              {result.more > 0 && (
                <p className="px-2 py-1.5 text-meta text-ink-muted">還有 {result.more} 筆，請輸入更多字</p>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 px-2">
            <h2 ref={listHeading} tabIndex={-1} className="py-1 text-meta text-ink-muted">
              {expanded ? (total ? `全部疾病（${total}）` : "全部疾病") : "常見疾病"}
            </h2>
            {expanded && <Button variant="plain" onClick={collapse}>收起</Button>}
          </div>
          {expanded ? (
            all ? (
              <div>
                {COUNT_SECTIONS.map(({ label, min, max }) => {
                  const rows = all.filter(([, count]) => count >= min && count <= max);
                  if (rows.length === 0) return null;
                  return (
                    <section key={label}>
                      <h3 className="mt-2 px-2 py-1 text-meta font-semibold text-ink-muted">{label}</h3>
                      <ul>
                        {rows.map(([tag, count]) => (
                          <TagLink key={tag} tag={tag} count={count} current={current} prefetch={false} />
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            ) : (
              <div className="px-2 py-1 text-meta text-ink-muted" role="status">
                {failed ? (
                  <>
                    疾病清單載入失敗
                    <Button variant="plain" onClick={ensureLoaded}>重試</Button>
                  </>
                ) : "載入中…"}
              </div>
            )
          ) : (
            <>
              <ul>
                {showCurrent && (
                  <TagLink
                    tag={current}
                    count={all?.find(([tag]) => tag === current)?.[1]}
                    current={current}
                    showCurrent
                  />
                )}
                {tags.map((t) => (
                  <TagLink key={t.tag} tag={t.tag} count={t.questionCount} current={current} />
                ))}
              </ul>
              <Button variant="gray" size="lg" className="mt-2 w-full px-2" onClick={expand}>
                {total ? `看全部 ${total} 個疾病` : "看全部疾病"}
              </Button>
            </>
          )}
        </>
      )}
    </>
  );
}
