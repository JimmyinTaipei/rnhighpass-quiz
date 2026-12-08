"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Table2 } from "lucide-react";
import type { KnowledgeCategory } from "@/lib/knowledge/types";
import { CATEGORY_LABELS } from "@/lib/knowledge/types";
import { SystemDropdown } from "@/components/tables/SystemDropdown";
import { Button, Chip, EmptyState, FOCUS, SearchField, SectionTitle } from "@/components/ui/primitives";
import { containsAll, norm, queryTerms } from "@/lib/local-search/match";
import { clampSearchQuery, SEARCH_QUERY_TOO_LONG_COPY } from "@/lib/search";
import { canonicalTableHref } from "@/lib/table-pairs";
import { cn } from "@/lib/utils";

/** 一篇知識頁和它的表格（20c：整份清單一次交給畫面，在瀏覽器裡篩選） */
export interface KnowledgeTableArticle {
  slug: string;
  title: string;
  category: KnowledgeCategory;
  /** 所屬系統代號（主系統＋也見於；小兒頁另有 peds），一篇屬於多個系統時每個都算 */
  systems: string[];
  /** 表格標題已去掉「文章名｜」前綴 */
  tables: { id: string; title: string }[];
}

export interface KnowledgeTableFilters {
  q: string;
  sys: string;
  cat: string;
}

const ALL = "";
/** 一次顯示幾篇知識頁（「全部＋全部」有 1,800 多張表，一次畫完太重） */
const PAGE = 40;

/**
 * 比較表頁的「知識庫表格」分頁（20c）：搜尋框＋兩排篩選（系統、類型，可同時用，取交集）。
 * 已和比較表合併的不在這裡列（在「考題比較表」分頁標示出處），一對只出現一次。
 * 篩選與搜尋寫進網址（q、sys、cat），重新整理、返回時保留。
 */
export function KnowledgeTablesBrowser({
  articles,
  systems,
  initial,
}: {
  articles: KnowledgeTableArticle[];
  systems: { key: string; name: string }[];
  initial: KnowledgeTableFilters;
}) {
  const [q, setQ] = useState(initial.q);
  const [truncated, setTruncated] = useState(false);
  const [sys, setSys] = useState(initial.sys);
  const [cat, setCat] = useState(initial.cat);
  const [shown, setShown] = useState(PAGE);

  // 網址跟著狀態走（不重新產生頁面）
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("source", "kb");
    for (const [key, value] of [["q", q.trim()], ["sys", sys], ["cat", cat]] as const) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const next = `${window.location.pathname}?${params}`;
    if (`${window.location.pathname}${window.location.search}` !== next) window.history.replaceState(null, "", next);
  }, [q, sys, cat]);

  const terms = useMemo(() => queryTerms(q), [q]);
  const prepared = useMemo(
    () => articles.map((a) => ({ a, articleText: norm(a.title), tableTexts: a.tables.map((t) => norm(t.title)) })),
    [articles],
  );

  // 符合搜尋（表格標題或出自的文章名）的表格，先不套系統與類型，供兩排膠囊算張數
  const matched = useMemo(
    () =>
      prepared.map(({ a, articleText, tableTexts }) =>
        a.tables.filter((_, i) => terms.length === 0 || containsAll(`${articleText} ${tableTexts[i]}`, terms)),
      ),
    [prepared, terms],
  );

  const countWhere = (okSys: (a: KnowledgeTableArticle) => boolean, okCat: (a: KnowledgeTableArticle) => boolean) =>
    prepared.reduce((n, { a }, i) => (okSys(a) && okCat(a) ? n + matched[i].length : n), 0);
  const inSys = (a: KnowledgeTableArticle) => !sys || a.systems.includes(sys);
  const inCat = (a: KnowledgeTableArticle) => !cat || a.category === cat;

  const categoryKeys = (Object.keys(CATEGORY_LABELS) as KnowledgeCategory[]).filter((c) =>
    articles.some((a) => a.category === c),
  );

  const groups = prepared
    .map(({ a }, i) => ({ a, tables: inSys(a) && inCat(a) ? matched[i] : [] }))
    .filter((g) => g.tables.length > 0)
    .sort((x, y) => x.a.title.localeCompare(y.a.title, "zh-Hant"));
  const total = groups.reduce((n, g) => n + g.tables.length, 0);

  const chip = (label: string, selected: boolean, count: number, onClick: () => void) => (
    <Chip key={label} selected={selected} onToggle={onClick} count={count} className={cn(count === 0 && !selected && "opacity-50")}>
      {label}
    </Chip>
  );

  const systemTotal = countWhere(() => true, inCat);
  const systemOptions = systems.map((s) => ({
    key: s.key,
    name: s.name,
    count: countWhere((a) => a.systems.includes(s.key), inCat),
  }));

  return (
    <div>
      <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-start">
        <SearchField
          label="篩選知識庫表格"
          placeholder="篩選知識庫表格…"
          value={q}
          data-max-chars={100}
          className="min-w-0 flex-1"
          onClear={() => {
            setQ("");
            setTruncated(false);
            setShown(PAGE);
          }}
          onChange={(e) => {
            const clamped = clampSearchQuery(e.target.value);
            setQ(clamped.value);
            setTruncated(clamped.truncated);
            setShown(PAGE);
          }}
        />
        <SystemDropdown
          value={sys}
          onChange={(next) => {
            setSys(next);
            setShown(PAGE);
          }}
          totalCount={systemTotal}
          options={systemOptions}
          unit="張"
          className="shrink-0"
        />
      </div>
      {truncated && (
        <p role="status" className="mb-2 px-1 text-meta text-warning-ink">
          {SEARCH_QUERY_TOO_LONG_COPY}
        </p>
      )}
      <p role="status" className="mb-3 text-meta text-ink-muted tabular-nums">
        共 {total.toLocaleString("zh-TW")} 筆（{groups.length.toLocaleString("zh-TW")} 篇知識頁）
      </p>

      <div role="group" aria-label="類型" className="mb-6 flex flex-wrap items-center gap-1.5">
        {chip("全部", cat === ALL, countWhere(inSys, () => true), () => { setCat(ALL); setShown(PAGE); })}
        {categoryKeys.map((c) => chip(CATEGORY_LABELS[c], cat === c, countWhere(inSys, (a) => a.category === c), () => { setCat(c); setShown(PAGE); }))}
      </div>

      {groups.length === 0 ? (
        <EmptyState icon={Table2} title={terms.length > 0 ? `沒有符合「${q.trim()}」的表格` : "這個組合沒有表格"}>
          {terms.length > 0 ? "試試較短的關鍵字，或把系統、類型改回「全部」" : "換一個系統或類型看看"}
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-6">
          {groups.slice(0, shown).map(({ a, tables }) => (
            <section key={a.slug} className="[contain-intrinsic-size:auto_120px] [content-visibility:auto]">
              <SectionTitle className="mb-2">
                <Link href={`/learn/${a.slug}`} className={cn("rounded-chip text-blue-deep hover:underline", FOCUS)}>
                  {a.title}
                </Link>
                <span className="ml-2 text-meta font-normal text-ink-muted tabular-nums">{tables.length} 張</span>
              </SectionTitle>
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {tables.map((t) => (
                  <Link
                    key={t.id}
                    href={canonicalTableHref(t.id)}
                    className={cn(
                      "flex items-start gap-2 rounded-card border border-line bg-card p-3 text-ui text-ink-strong transition-colors duration-(--dur-fast) hover:bg-hover",
                      FOCUS,
                    )}
                  >
                    <Table2 size={16} aria-hidden className="mt-0.5 shrink-0 text-blue-deep" />
                    <span className="min-w-0 flex-1">{t.title}</span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
          {groups.length > shown && (
            <Button variant="gray" size="lg" onClick={() => setShown((n) => n + PAGE)} className="self-center">
              顯示更多（還有 {(groups.length - shown).toLocaleString("zh-TW")} 篇知識頁）
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
