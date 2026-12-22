"use client";

// 搜尋頁(2026-12-04 搜尋整合，docs/archive/specs-2026-12/search-comparison.md)：
// 本機索引＋Web Worker、邊打邊出(中文輸入法選字中不送出)、科目膠囊＋各科命中數、
// 分類標籤寫命中數(一頁多類)、結果列精簡且答案不露、再顯示更多、梯次收進「更多篩選」。

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, History, Search, SlidersHorizontal, X } from "lucide-react";
import { backToPreviousPage, shouldShowSearchBack } from "@/lib/nav-history";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { NativeSelect } from "@/components/ui/NativeSelect";
import { Tabs } from "@/components/ui/controls";
import { Badge, Chip, Button, Checkbox, ProgressBar, FOCUS, Notice, buttonClass } from "@/components/ui/primitives";
import { searchInputClass } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { scopeRangeLabel } from "@/lib/global-scope";
import { usePreferences } from "@/lib/preferences";
import { SOURCE_EXAMPLE } from "@/lib/question-ref";
import { isFiltering, sittingLabel } from "@/lib/sitting-filter";
import {
  clampSearchQuery,
  isAllKnowledgeFields,
  isAllQuestionFields,
  isAllTableFields,
  KNOWLEDGE_SEARCH_FIELDS,
  QUESTION_SEARCH_FIELDS,
  SEARCH_QUERY_MAX_CHARS,
  SEARCH_QUERY_TOO_LONG_COPY,
  TABLE_SEARCH_FIELDS,
  searchHref,
  withSearchReturn,
  type KnowledgeFieldKey,
  type QuestionFieldKey,
  type SearchScope,
  type SearchState,
  type TableFieldKey,
} from "@/lib/search";
import { parseSearchState } from "@/lib/search-state";
import { VIEWER_UID_CHANGED_EVENT } from "@/lib/auth-sync";
import { LOCAL_ACTIVITY_CLEARED_EVENT } from "@/lib/logout-cleanup";
import { fetchQuestionRow, useLocalSearch } from "@/lib/local-search/client";
import { searchMeta } from "@/lib/local-search/meta";
import { highlightSegments, queryTerms, type QuestionRow } from "@/lib/local-search/match";
import type { KnowledgeGroup, QuestionHit, SearchResults, TableHit } from "@/lib/local-search/protocol";
import type { Question } from "@/lib/types";

const STEP = 40;
const MANY = 200;
const PREVIEW = { knowledge: 3, questions: 5, tables: 3 } as const;
type Kind = Exclude<SearchScope, "all">;
const KINDS: { key: Kind; label: string }[] = [
  { key: "knowledge", label: "知識庫" },
  { key: "questions", label: "考古題" },
  { key: "tables", label: "表格" },
];
const QUESTION_FIELD_OPTIONS: { key: QuestionFieldKey; label: string }[] = [
  { key: "stem", label: "題幹" },
  { key: "options", label: "選項" },
  { key: "explain", label: "詳解" },
];
const KNOWLEDGE_FIELD_OPTIONS: { key: KnowledgeFieldKey; label: string }[] = [
  { key: "title", label: "篇名" },
  { key: "alias", label: "別名" },
  { key: "body", label: "內文" },
];
const TABLE_FIELD_OPTIONS: { key: TableFieldKey; label: string }[] = [
  { key: "title", label: "標題" },
  { key: "content", label: "內容" },
];
const RECENT_KEY = "search:recent:v1";
const RETURN_KEY = "search:return:v2";

const subjectName = new Map(searchMeta.subjects.map(([id, name]) => [id, name]));
function chapterLabel(chapterId: number) {
  const c = searchMeta.chapters[String(chapterId)];
  return c ? `${subjectName.get(c[0]) ?? ""} ${c[1]} ${c[2]}`.trim() : "";
}

function readStorage<T>(storage: "local" | "session", key: string): T | null {
  try {
    const raw = (storage === "local" ? window.localStorage : window.sessionStorage).getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function writeStorage(storage: "local" | "session", key: string, value: unknown) {
  try {
    const s = storage === "local" ? window.localStorage : window.sessionStorage;
    if (value === null) s.removeItem(key);
    else s.setItem(key, JSON.stringify(value));
  } catch { /* 無痕模式等存不了就算了 */ }
}

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  return highlightSegments(text, terms).map((part, i) => part.match
    ? <mark key={i} className="rounded bg-blue-light px-0.5 text-blue-ink">{part.text}</mark>
    : part.text);
}

export function SearchApp({
  domains,
  categories,
}: {
  domains: Record<string, string>;
  categories: Record<string, string>;
}) {
  const prefs = usePreferences();
  const globalScope = prefs.scope && isFiltering(prefs.scope) ? prefs.scope : null;
  // 關鍵字是輸入後才寫進網址的，返回時 Next 會重用第一次進來(還沒有關鍵字)的伺服器結果，
  // 所以條件一律以目前網址為準，不從伺服器傳進來
  const params = useSearchParams();
  const [{ state: initial, truncated }] = useState(() => parseSearchState(params, categories));
  const [text, setText] = useState(initial.q);
  const [q, setQ] = useState(initial.q);
  const [queryTruncated, setQueryTruncated] = useState(truncated);
  const composing = useRef(false);
  const [scope, setScope] = useState<SearchScope>(initial.scope);
  const [subject, setSubject] = useState(initial.subject ?? "");
  const [chapter, setChapter] = useState(initial.chapter ?? "");
  const [from, setFrom] = useState(initial.from ?? "");
  const [to, setTo] = useState(initial.to ?? "");
  const [type, setType] = useState(initial.type ?? "");
  const [qFields, setQFields] = useState<QuestionFieldKey[]>(() =>
    initial.qf && initial.qf.length > 0 ? [...initial.qf] : [...QUESTION_SEARCH_FIELDS],
  );
  const [kFields, setKFields] = useState<KnowledgeFieldKey[]>(() =>
    initial.kf && initial.kf.length > 0 ? [...initial.kf] : [...KNOWLEDGE_SEARCH_FIELDS],
  );
  const [tFields, setTFields] = useState<TableFieldKey[]>(() =>
    initial.tf && initial.tf.length > 0 ? [...initial.tf] : [...TABLE_SEARCH_FIELDS],
  );
  const [fieldHint, setFieldHint] = useState<string | null>(null);
  const [limits, setLimits] = useState<Record<Kind, number>>({ knowledge: STEP, questions: STEP, tables: STEP });
  const [recent, setRecent] = useState<string[]>([]);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const restoreY = useRef<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const pills = useRef<HTMLElement>(null);
  const [pillsFadeLeft, setPillsFadeLeft] = useState(false);
  const [pillsFadeRight, setPillsFadeRight] = useState(false);

  // 選中的科目膠囊捲進畫面(手機一排放不下)＋更新左右捲動漸層提示（Muse #10）
  useEffect(() => {
    const nav = pills.current;
    if (!nav) return;
    const updateFade = () => {
      setPillsFadeRight(nav.scrollWidth - nav.clientWidth - nav.scrollLeft > 4);
      setPillsFadeLeft(nav.scrollLeft > 4);
    };
    const on = nav.querySelector<HTMLElement>("[aria-pressed=true]");
    if (on) nav.scrollTo({ left: on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2, behavior: "instant" });
    updateFade();
    nav.addEventListener("scroll", updateFade, { passive: true });
    const ro = new ResizeObserver(updateFade);
    ro.observe(nav);
    return () => {
      nav.removeEventListener("scroll", updateFade);
      ro.disconnect();
    };
  }, [subject]);

  const state: SearchState = { q: q.trim(), scope, subject, chapter, from, to, type, qf: qFields, kf: kFields, tf: tFields };
  const href = searchHref(state);

  // 從結果頁按上一頁回來：還原顯示筆數、展開的題目與捲動位置
  useEffect(() => {
    const saved = readStorage<{ href: string; y: number; limits: Record<Kind, number>; open: string[] }>("session", RETURN_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 只在載入時讀一次瀏覽器儲存
    setRecent(readStorage<string[]>("local", RECENT_KEY) ?? []);
    if (saved && saved.href === href) {
      setLimits(saved.limits);
      setOpen(new Set(saved.open));
      restoreY.current = saved.y;
    }
    writeStorage("session", RETURN_KEY, null);
    if (!initial.q) input.current?.focus();
    const onCleared = () => {
      setRecent([]);
      restoreY.current = null;
      writeStorage("session", RETURN_KEY, null);
    };
    window.addEventListener(LOCAL_ACTIVITY_CLEARED_EVENT, onCleared);
    window.addEventListener(VIEWER_UID_CHANGED_EVENT, onCleared);
    return () => {
      window.removeEventListener(LOCAL_ACTIVITY_CLEARED_EVENT, onCleared);
      window.removeEventListener(VIEWER_UID_CHANGED_EVENT, onCleared);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 網址跟著狀態走(可分享、上一頁回得來)，不重新產生頁面
  useEffect(() => {
    if (`${window.location.pathname}${window.location.search}` !== href) window.history.replaceState(null, "", href);
  }, [href]);

  const sittingIndex = (key: string) => (key ? searchMeta.sittings.indexOf(key) : -1);
  const fromIndex = sittingIndex(from);
  const toIndex = sittingIndex(to);
  const activeLimits = scope === "all" ? PREVIEW : { knowledge: 0, questions: 0, tables: 0, [scope]: limits[scope] };
  const search = useLocalSearch({
    q,
    subject,
    chapter: subject && chapter ? Number(chapter) : null,
    from: fromIndex >= 0 ? fromIndex : null,
    to: toIndex >= 0 ? toIndex : null,
    knowledgeType: type || null,
    questionFields: qFields,
    knowledgeFields: kFields,
    tableFields: tFields,
    limits: activeLimits,
  });
  const results = search.results;
  const terms = useMemo(() => queryTerms(search.q), [search.q]);

  // 結果出來後才捲回原位
  useEffect(() => {
    if (restoreY.current == null || !search.complete) return;
    const y = restoreY.current;
    restoreY.current = null;
    requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "instant" }));
  }, [search.complete]);

  // 最近搜尋：停下來 1.5 秒且有結果才記
  useEffect(() => {
    const k = search.q.trim();
    if (!k || !search.complete || !results) return;
    const total = results.knowledge.total + results.questions.total + results.tables.total;
    if (!total) return;
    const timer = setTimeout(() => {
      setRecent((list) => {
        const next = [k, ...list.filter((x) => x !== k)].slice(0, 6);
        writeStorage("local", RECENT_KEY, next);
        return next;
      });
    }, 1500);
    return () => clearTimeout(timer);
  }, [search.q, search.complete, results]);

  const rememberPosition = () => writeStorage("session", RETURN_KEY, { href, y: window.scrollY, limits, open: [...open] });
  const resetLimits = () => setLimits({ knowledge: STEP, questions: STEP, tables: STEP });
  const changeScope = (next: SearchScope) => { setScope(next); resetLimits(); window.scrollTo({ top: 0, behavior: "instant" }); };
  const changeSubject = (next: string) => { setSubject(next); setChapter(""); resetLimits(); if (next && scope === "knowledge") setScope("all"); };
  const typed = (value: string) => {
    if (composing.current) {
      setText(value);
      return;
    }
    const clamped = clampSearchQuery(value);
    setText(clamped.value);
    setQueryTruncated(clamped.truncated);
    setQ(clamped.value);
    resetLimits();
  };
  const toggleQField = (field: QuestionFieldKey) => {
    setQFields((prev) => {
      if (prev.includes(field)) {
        if (prev.length <= 1) {
          setFieldHint("考古題至少需保留一項搜尋欄位");
          return prev;
        }
        setFieldHint(null);
        return prev.filter((f) => f !== field);
      }
      setFieldHint(null);
      return QUESTION_SEARCH_FIELDS.filter((f) => f === field || prev.includes(f));
    });
    resetLimits();
  };
  const toggleKField = (field: KnowledgeFieldKey) => {
    setKFields((prev) => {
      if (prev.includes(field)) {
        if (prev.length <= 1) {
          setFieldHint("知識庫至少需保留一項搜尋欄位");
          return prev;
        }
        setFieldHint(null);
        return prev.filter((f) => f !== field);
      }
      setFieldHint(null);
      return KNOWLEDGE_SEARCH_FIELDS.filter((f) => f === field || prev.includes(f));
    });
    resetLimits();
  };
  const toggleTField = (field: TableFieldKey) => {
    setTFields((prev) => {
      if (prev.includes(field)) {
        if (prev.length <= 1) {
          setFieldHint("表格至少需保留一項搜尋欄位");
          return prev;
        }
        setFieldHint(null);
        return prev.filter((f) => f !== field);
      }
      setFieldHint(null);
      return TABLE_SEARCH_FIELDS.filter((f) => f === field || prev.includes(f));
    });
    resetLimits();
  };
  const clearFilters = () => {
    setSubject("");
    setChapter("");
    setFrom("");
    setTo("");
    setType("");
    setQFields([...QUESTION_SEARCH_FIELDS]);
    setKFields([...KNOWLEDGE_SEARCH_FIELDS]);
    setTFields([...TABLE_SEARCH_FIELDS]);
    setFieldHint(null);
  };
  const clearAllConditions = () => {
    setText("");
    setQ("");
    setQueryTruncated(false);
    setScope("all");
    clearFilters();
    resetLimits();
    input.current?.focus();
  };

  const count = (kind: Kind) => results?.[kind].total ?? 0;
  const knowledgeShown = !subject;
  const kinds = KINDS.filter((k) => k.key !== "knowledge" || knowledgeShown);
  const grandTotal = kinds.reduce((n, k) => n + count(k.key), 0);
  const loading = search.loading && search.loading.total > 0 ? search.loading : null;
  const fieldFiltersActive =
    !isAllQuestionFields(qFields) || !isAllTableFields(tFields) || (!subject && !isAllKnowledgeFields(kFields));
  const filtersActive = !!(from || to || chapter || type || fieldFiltersActive);
  const hasQuery = !!q.trim();
  const expectedPackTotal = subject ? 2 : searchMeta.subjects.length + 2;
  const isInitialLoading = hasQuery && !search.complete;

  const router = useRouter();
  const [showBack, setShowBack] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setShowBack(shouldShowSearchBack());
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const scopeLabel = subject
    ? `搜尋範圍：${subjectName.get(subject) ?? "該科"}的題目與表格`
    : scope === "knowledge"
      ? "搜尋範圍：知識庫文字與表格"
      : scope === "questions"
        ? "搜尋範圍：考古題"
        : scope === "tables"
          ? "搜尋範圍：比較表"
          : "搜尋範圍：全站";

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-6 sm:py-8" onClickCapture={(e) => {
      if ((e.target as Element).closest?.("a[href]")) rememberPosition();
    }}>
      {showBack && (
        <div className="-ml-2 mb-1">
          <button
            type="button"
            onClick={() => backToPreviousPage(() => router.push("/"))}
            title="回到上一頁"
            className={cn(
              "relative inline-flex h-9 shrink-0 items-center gap-1 rounded-btn pl-2 pr-3 text-ui font-medium text-ink transition-colors duration-(--dur-fast) after:absolute after:-inset-1 after:content-[''] hover:bg-hover",
              FOCUS,
            )}
          >
            <ArrowLeft size={18} aria-hidden />
            返回
          </button>
        </div>
      )}
      {/* 手機：頂欄已經寫了「搜尋」，大標題只留給螢幕閱讀器（批次 27a） */}
      <h1 className="mb-4 text-display font-bold text-ink-strong max-md:sr-only">搜尋</h1>

      {/* 送出型搜尋框（21b）：保留邊打邊出，按「搜尋」或 Enter 立刻送出並收起鍵盤 */}
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const clamped = clampSearchQuery(text);
          setText(clamped.value);
          setQ(clamped.value);
          if (clamped.truncated) setQueryTruncated(true);
          input.current?.blur();
        }}
      >
        <label htmlFor="search-input" className="mb-1.5 block text-meta font-medium text-ink-muted">
          {scopeLabel}
        </label>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
            <input
              ref={input}
              id="search-input"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              data-max-chars={SEARCH_QUERY_MAX_CHARS}
              value={text}
              onChange={(e) => typed(e.target.value)}
              onCompositionStart={() => { composing.current = true; }}
              onCompositionEnd={(e) => { composing.current = false; typed(e.currentTarget.value); }}
              placeholder={subject ? `搜尋${subjectName.get(subject)}的題目與表格…` : "輸入關鍵字或題號"}
              className={searchInputClass}
            />
            {text && (
              <button
                type="button"
                aria-label="清除關鍵字"
                onClick={() => { setText(""); setQ(""); setQueryTruncated(false); input.current?.focus(); }}
                className={cn("absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-btn text-ink-muted hover:bg-hover", FOCUS)}
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </div>
          <button
            type="submit"
            aria-label="搜尋"
            className={cn(
              "inline-flex min-h-(--tap) shrink-0 items-center justify-center gap-1.5 rounded-btn bg-blue-deep px-4 py-2 text-ui font-semibold text-on-deep transition-opacity hover:opacity-90 max-[359px]:px-3",
              FOCUS,
            )}
          >
            <Search size={18} aria-hidden className="hidden max-[359px]:block" />
            <span className="max-[359px]:hidden">搜尋</span>
          </button>
        </div>
      </form>
      {queryTruncated && (
        <p role="status" className="mt-1.5 px-3 text-meta text-warning-ink">
          {SEARCH_QUERY_TOO_LONG_COPY}
        </p>
      )}

      {/* 科目膠囊＋各科命中數（手機橫捲列左右緣漸層提示，避免誤以為後面切斷沒科目） */}
      <div className="relative -mx-4 mt-4">
        <nav ref={pills} aria-label="科目範圍" className="no-scrollbar overflow-x-auto overflow-y-hidden px-4 py-1.5">
          <div className="flex w-max gap-2">
            <Chip selected={!subject} onToggle={() => changeSubject("")} count={hasQuery && results && search.complete && !subject ? grandTotal : undefined}>全部科目</Chip>
            {searchMeta.subjects.map(([id, name]) => (
              <Chip key={id} selected={subject === id} onToggle={() => changeSubject(id)} count={hasQuery && search.complete && results ? results.bySubject[id] : undefined}>{name}</Chip>
            ))}
          </div>
        </nav>
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-linear-to-r from-page via-page/80 to-transparent transition-opacity duration-(--dur-fast)",
            pillsFadeLeft ? "opacity-100" : "opacity-0",
          )}
        />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-linear-to-l from-page via-page/80 to-transparent transition-opacity duration-(--dur-fast)",
            pillsFadeRight ? "opacity-100" : "opacity-0",
          )}
        />
      </div>

      {/* 分類標籤＋命中數(維持一頁多類) */}
      <Tabs<SearchScope>
        className="mt-3"
        label="內容種類"
        idPrefix="search-kind"
        value={scope}
        onChange={changeScope}
        tabs={[{ key: "all" as const, label: "全部" }, ...kinds].map((k) => ({
          value: k.key,
          label: <>
            {k.label}
            {hasQuery && search.complete && results && (
              <span className="ml-1.5 text-meta tabular-nums">
                {(k.key === "all" ? grandTotal : count(k.key)).toLocaleString()}
              </span>
            )}
          </>,
        }))}
      />

      {/* 更多篩選：三欄（知識庫、考古題、表格），順序和上方分頁一致，每欄放自己的條件 */}
      <details className="group/filters mt-3" open={filtersActive || undefined}>
        <summary className={cn("inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-full px-2 text-meta font-medium text-ink-muted hover:bg-hover [&::-webkit-details-marker]:hidden", FOCUS)}>
          <SlidersHorizontal size={14} aria-hidden />更多篩選
          {filtersActive && <Badge tone="blue">已設定</Badge>}
          <ChevronRight size={14} aria-hidden className="transition-transform group-open/filters:rotate-90 motion-reduce:transition-none" />
        </summary>
        <div className="mt-2 rounded-card border border-line bg-card p-3">
          <div className="grid gap-4 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
            <section aria-labelledby="filter-knowledge" className="flex flex-col gap-3 md:pr-4">
              <h3 id="filter-knowledge" className="text-ui font-semibold text-ink-strong">知識庫</h3>
              <FieldCheckboxes legend="搜尋欄位" disabled={!!subject}>
                {KNOWLEDGE_FIELD_OPTIONS.map((opt) => (
                  <Checkbox key={opt.key} label={opt.label} checked={kFields.includes(opt.key)} onChange={() => toggleKField(opt.key)} disabled={!!subject} className="gap-2 pr-3 text-meta" />
                ))}
              </FieldCheckboxes>
              <FilterSelect label="類型" value={type} onChange={setType} disabled={!!subject}>
                <option value="">全部類型</option>
                {Object.entries(categories).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </FilterSelect>
              <p className="text-meta text-ink-muted">選了科目時不搜知識庫</p>
            </section>

            <section aria-labelledby="filter-questions" className="flex flex-col gap-3 md:px-4">
              <h3 id="filter-questions" className="text-ui font-semibold text-ink-strong">考古題</h3>
              <FieldCheckboxes legend="搜尋欄位">
                {QUESTION_FIELD_OPTIONS.map((opt) => (
                  <Checkbox key={opt.key} label={opt.label} checked={qFields.includes(opt.key)} onChange={() => toggleQField(opt.key)} className="gap-2 pr-3 text-meta" />
                ))}
              </FieldCheckboxes>
              <div className="flex items-end gap-2">
                <FilterSelect label="梯次：從" value={from} className="min-w-0 flex-1"
                  onChange={(value) => {
                    setFrom(value);
                    if (value && to && value > to) {
                      setTo(value);
                      setFieldHint(`結束梯次早於起始梯次，已自動對齊為「${sittingLabel(value)}」`);
                    } else {
                      setFieldHint(null);
                    }
                  }}
                >
                  <option value="">不限</option>
                  {searchMeta.sittings.map((k) => <option key={k} value={k}>{sittingLabel(k)}</option>)}
                </FilterSelect>
                <FilterSelect label="到" value={to} className="min-w-0 flex-1"
                  onChange={(value) => {
                    setTo(value);
                    if (value && from && value < from) {
                      setFrom(value);
                      setFieldHint(`起始梯次晚於結束梯次，已自動對齊為「${sittingLabel(value)}」`);
                    } else {
                      setFieldHint(null);
                    }
                  }}
                >
                  <option value="">不限</option>
                  {[...searchMeta.sittings].reverse().map((k) => <option key={k} value={k}>{sittingLabel(k)}</option>)}
                </FilterSelect>
              </div>
              {globalScope && (
                <Button
                  variant="gray"
                  onClick={() => {
                    setFrom(globalScope.from ?? "");
                    setTo(globalScope.to ?? "");
                  }}
                  title={`套用全域範圍（${scopeRangeLabel(globalScope)}）`}
                  className="self-start"
                >
                  用我的範圍
                </Button>
              )}
              {subject && <FilterSelect label="章節" value={chapter} onChange={setChapter}>
                <option value="">本科全部章節</option>
                {Object.entries(searchMeta.chapters).filter(([, c]) => c[0] === subject).map(([id, c]) => <option key={id} value={id}>{c[1]} {c[2]}</option>)}
              </FilterSelect>}
            </section>

            <section aria-labelledby="filter-tables" className="flex flex-col gap-3 md:pl-4">
              <h3 id="filter-tables" className="text-ui font-semibold text-ink-strong">表格</h3>
              <FieldCheckboxes legend="搜尋欄位">
                {TABLE_FIELD_OPTIONS.map((opt) => (
                  <Checkbox key={opt.key} label={opt.label} checked={tFields.includes(opt.key)} onChange={() => toggleTField(opt.key)} className="gap-2 pr-3 text-meta" />
                ))}
              </FieldCheckboxes>
            </section>
          </div>
          {(filtersActive || fieldHint) && (
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-2.5">
              {filtersActive && (
                <button
                  type="button"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                    setChapter("");
                    setType("");
                    setQFields([...QUESTION_SEARCH_FIELDS]);
                    setKFields([...KNOWLEDGE_SEARCH_FIELDS]);
                    setTFields([...TABLE_SEARCH_FIELDS]);
                    setFieldHint(null);
                    resetLimits();
                  }}
                  className={buttonClass({ variant: "plain" })}
                >
                  清除篩選
                </button>
              )}
              {fieldHint && <p role="status" className="text-meta text-warning-ink">{fieldHint}</p>}
            </div>
          )}
        </div>
      </details>

      {search.error && <Notice tone="incorrect" className="mt-4" action={<button type="button" className={buttonClass({ variant: "plain" })} onClick={() => { setQ(""); setTimeout(() => setQ(text), 0); }}>重試</button>}>部分搜尋資料下載失敗（{search.error}），結果可能不完整</Notice>}

      <div role="tabpanel" aria-labelledby={`search-kind-${scope}`} className="mt-5 flex-1">
        {!hasQuery && <EmptyHelp recent={recent} onPick={(k) => { const c = clampSearchQuery(k); setText(c.value); setQ(c.value); setQueryTruncated(c.truncated); }} onClear={() => { setRecent([]); writeStorage("local", RECENT_KEY, null); }} />}
        {/* 首次下載搜尋包期間以單一載入區塊取代分批插入結果區，避免進度條消失與知識庫插在考古題上方造成大幅 CLS（H-1） */}
        {isInitialLoading && (
          <SearchLoadingPanel
            done={loading?.done ?? 0}
            total={loading?.total ?? expectedPackTotal}
          />
        )}
        {hasQuery && search.complete && results && grandTotal > 0 && (
          <ResultsView
            results={results}
            scope={scope}
            kinds={kinds}
            terms={terms}
            href={href}
            domains={domains}
            categories={categories}
            open={open}
            setOpen={setOpen}
            onMore={(k) => setLimits((l) => ({ ...l, [k]: l[k] + STEP }))}
            onScope={changeScope}
            onClearAll={clearAllConditions}
          />
        )}
        {hasQuery && results && search.complete && grandTotal === 0 && (
          <NoResults q={search.q} filtered={!!(subject || filtersActive)} onClear={clearFilters} onClearAll={clearAllConditions} />
        )}
      </div>
    </main>
  );
}

function SearchLoadingPanel({ done, total }: { done: number; total: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 300);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return null;

  return (
    <div className="space-y-6">
      <div role="status" aria-live="polite" className="rounded-card border border-line bg-card p-3">
        <p className="mb-2 text-meta text-ink tabular-nums">
          正在準備搜尋資料（{done} / {total} 包）
        </p>
        <ProgressBar value={done} max={total} label="搜尋資料準備進度" />
      </div>
      <div aria-hidden className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-card border border-line bg-card p-4">
            <Skeleton className="mb-2.5 h-5 w-44" />
            <Skeleton className="mb-2 h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

function FieldCheckboxes({ legend, disabled, children }: { legend: string; disabled?: boolean; children: ReactNode }) {
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-1">
      <legend className="mb-1 text-meta font-medium text-ink">{legend}</legend>
      <div className="flex flex-wrap items-center gap-1">{children}</div>
    </fieldset>
  );
}

function FilterSelect({ label, value, onChange, children, className, disabled }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode; className?: string; disabled?: boolean }) {
  return (
    <label className={cn("flex flex-col gap-1 text-meta text-ink", disabled && "opacity-50", className)}>
      {label}
      <NativeSelect value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>{children}</NativeSelect>
    </label>
  );
}

function EmptyHelp({ recent, onPick, onClear }: { recent: string[]; onPick: (k: string) => void; onClear: () => void }) {
  return (
    <div className="text-ui text-ink">
      {recent.length > 0 && (
        <section aria-labelledby="recent-title" className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="recent-title" className="flex items-center gap-1.5 text-meta font-medium text-ink-muted"><History size={14} aria-hidden />最近搜尋</h2>
            <button type="button" onClick={onClear} className={buttonClass({ variant: "plain" })}>清除</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recent.map((k) => <button key={k} type="button" onClick={() => onPick(k)} className={cn("min-h-9 rounded-full border border-line bg-card px-3.5 text-meta text-ink hover:bg-hover", FOCUS)}>{k}</button>)}
          </div>
        </section>
      )}
      <ul className="space-y-1.5 text-meta leading-relaxed text-ink-muted">
        <li>一邊打字一邊出結果，同時搜知識庫、考古題與表格</li>
        <li>多個關鍵字用空白分開，會找同時含有的結果（例：胰島素 低血糖）</li>
        <li>輸入題號直接找題目（例：{SOURCE_EXAMPLE}）；只寫到科目（113-1-基醫）可查整卷</li>
      </ul>
    </div>
  );
}

function NoResults({ q, filtered, onClear, onClearAll }: { q: string; filtered: boolean; onClear: () => void; onClearAll: () => void }) {
  return (
    <div className="rounded-card border border-line bg-card p-5 text-ui text-ink">
      <p className="font-medium text-ink-strong">找不到「{q}」</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-meta text-ink-muted">
        <li>試試較短的關鍵字、英文或縮寫</li>
        <li>多個關鍵字要全部出現才算符合，少打一個試試</li>
        <li>題號要有連字號，例如 {SOURCE_EXAMPLE}、113-1-基醫</li>
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {filtered && <button type="button" onClick={onClear} className={buttonClass({ variant: "gray" })}>清除科目與篩選，搜全部</button>}
        <button type="button" onClick={onClearAll} className={buttonClass({ variant: filtered ? "plain" : "gray" })}>清除條件</button>
      </div>
    </div>
  );
}

function ResultsView({ results, scope, kinds, terms, href, domains, categories, open, setOpen, onMore, onScope, onClearAll }: {
  results: SearchResults;
  scope: SearchScope;
  kinds: { key: Kind; label: string }[];
  terms: string[];
  href: string;
  domains: Record<string, string>;
  categories: Record<string, string>;
  open: Set<string>;
  setOpen: (fn: (s: Set<string>) => Set<string>) => void;
  onMore: (k: Kind) => void;
  onScope: (s: SearchScope) => void;
  onClearAll: () => void;
}) {
  const shown = scope === "all" ? kinds : kinds.filter((k) => k.key === scope);
  return (
    <div className="space-y-8">
      {shown.map(({ key, label }) => {
        const total = results[key].total;
        if (!total) {
          if (scope === "all") return null;
          return (
            <div key={key} className="rounded-card border border-line bg-card p-5 text-ui text-ink">
              <p className="text-ink-muted">這個分類沒有符合的結果</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => onScope("all")} className={buttonClass({ variant: "gray" })}>看全部結果</button>
                <button type="button" onClick={onClearAll} className={buttonClass({ variant: "plain" })}>清除條件</button>
              </div>
            </div>
          );
        }
        const items = results[key].items;
        return (
          <section key={key} aria-labelledby={`results-${key}`}>
            <h2 id={`results-${key}`} className="mb-2 flex items-baseline gap-2 text-title font-bold text-ink-strong">
              {results.isRef && key === "questions" ? "題號查詢" : label}
              <span className="text-meta font-normal text-ink-muted tabular-nums">{key === "knowledge" ? `${total} 篇 · ${results.knowledge.sections} 處符合` : `${total.toLocaleString()} 筆`}</span>
            </h2>
            {scope !== "all" && total > MANY && <p className="mb-2 text-meta text-ink-muted">結果很多，加一個關鍵字（空白分開）可以縮小範圍</p>}
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
              {key === "knowledge" && (items as KnowledgeGroup[]).map((g) => <KnowledgeRow key={g.slug} group={g} terms={terms} domains={domains} categories={categories} />)}
              {key === "questions" && (items as QuestionHit[]).map((h) => <QuestionRowItem key={h.id} hit={h} terms={terms} open={open.has(h.id) || (results.isRef && total === 1 && !open.has(`closed:${h.id}`))} onToggle={(on) => setOpen((s) => { const n = new Set(s); if (on) { n.add(h.id); n.delete(`closed:${h.id}`); } else { n.delete(h.id); n.add(`closed:${h.id}`); } return n; })} />)}
              {key === "tables" && (items as TableHit[]).map((h) => (
                <TextRow
                  key={`${h.kind}:${h.id}`}
                  href={withSearchReturn(h.kind === "knowledge" ? `/tables/knowledge/${encodeURIComponent(h.id)}` : `/tables/${encodeURIComponent(h.id)}`, href)}
                  title={h.title}
                  location={
                    h.kind === "knowledge"
                      ? `${h.article} · 知識庫表格`
                      : `${h.subject ? (subjectName.get(h.subject) ?? "跨科共用") : (h.article ?? "跨科共用")} · 比較表`
                  }
                  where={h.where}
                  snippet={h.snippet}
                  terms={terms}
                />
              ))}
            </ul>
            {scope === "all" && total > items.length && (
              <button type="button" onClick={() => onScope(key)} className={cn(buttonClass({ variant: "plain" }), "mt-2")}>看全部 {total.toLocaleString()} 筆{key === "knowledge" ? "（篇）" : ""} →</button>
            )}
            {scope !== "all" && total > items.length && (
              <div className="mt-3 flex flex-col items-center gap-1">
                <button type="button" onClick={() => onMore(key)} className={buttonClass({ variant: "gray", size: "lg" })}>再顯示 {Math.min(STEP, total - items.length)} 筆</button>
                <p className="text-meta text-ink-muted tabular-nums">已顯示 {items.length.toLocaleString()} / {total.toLocaleString()}</p>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

const WHERE_TONE = "shrink-0";

function TextRow({ href, title, location, where, snippet, terms }: { href: string; title: string; location: string; where: string; snippet: string | null; terms: string[] }) {
  return (
    <li>
      <Link href={href} className={cn("block px-4 py-3 hover:bg-hover", FOCUS, "focus-visible:-outline-offset-2")}>
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0 font-medium break-words text-ink-strong"><Highlight text={title} terms={terms} /></span>
          <Badge tone="outline" className={WHERE_TONE}>{where}</Badge>
        </span>
        <span className="mt-0.5 block text-meta text-ink-muted">{location}</span>
        {snippet && <span className="mt-1 block line-clamp-2 text-meta leading-relaxed break-words text-ink"><Highlight text={snippet} terms={terms} /></span>}
      </Link>
    </li>
  );
}

/** 一篇一列：篇名＋命中最好的段落路徑與片段；其餘段落收合，點段落直接跳到錨點 */
function KnowledgeRow({ group, terms, domains, categories }: { group: KnowledgeGroup; terms: string[]; domains: Record<string, string>; categories: Record<string, string> }) {
  const [best, ...rest] = group.sections;
  const sectionHref = (key: string) => `/learn/${group.slug}#${key.split("#")[1]}`;
  const path = (s: KnowledgeGroup["sections"][number]) => [...s.path, s.title].join(" › ");
  const lead = group.articleHit && (!best || best.rank > 2) ? null : best;
  return (
    <li className="px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/learn/${group.slug}`} className={cn("font-semibold break-words text-blue-deep hover:underline", FOCUS)}><Highlight text={group.title} terms={terms} /></Link>
          <p className="mt-0.5 text-meta text-ink-muted">{domains[group.domain] ?? group.domain} › {categories[group.category] ?? group.category}</p>
        </div>
        <Badge tone="outline" className={WHERE_TONE}>{group.articleHit ? group.articleHit.where : best?.where ?? "內文"}</Badge>
      </div>
      {group.articleHit?.snippet && !lead && <p className="mt-1 line-clamp-2 text-meta leading-relaxed text-ink"><Highlight text={group.articleHit.snippet} terms={terms} /></p>}
      {(lead ?? (group.articleHit ? best : null)) && (() => {
        const s = (lead ?? best)!;
        return (
          <Link href={sectionHref(s.key)} className={cn("mt-1.5 block rounded-btn bg-inset px-3 py-2 hover:bg-hover", FOCUS)}>
            <span className="block text-meta font-medium text-ink-strong"><Highlight text={path(s)} terms={terms} /></span>
            {s.snippet && <span className="mt-0.5 block line-clamp-2 text-meta leading-relaxed text-ink"><Highlight text={s.snippet} terms={terms} /></span>}
          </Link>
        );
      })()}
      {rest.length > 0 && (
        <details className="group/more mt-1">
          <summary className={cn("inline-flex min-h-9 cursor-pointer list-none items-center gap-1 rounded-full px-2 text-meta font-medium text-blue-deep hover:bg-hover [&::-webkit-details-marker]:hidden", FOCUS)}>
            <ChevronRight size={14} aria-hidden className="transition-transform group-open/more:rotate-90 motion-reduce:transition-none" />其他 {rest.length} 個段落
          </summary>
          <ul className="mt-1 space-y-0.5 border-l border-line pl-3">
            {rest.slice(0, 30).map((s) => (
              <li key={s.key}>
                <Link href={sectionHref(s.key)} className={cn("block rounded-btn px-2 py-1.5 hover:bg-hover", FOCUS)}>
                  <span className="block text-meta text-ink-strong"><Highlight text={path(s)} terms={terms} /></span>
                  {s.snippet && <span className="block line-clamp-1 text-meta text-ink-muted"><Highlight text={s.snippet} terms={terms} /></span>}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

/** 搜尋資料包不含 images 欄，補上全庫 10 題題幹掃描圖對照 */
const SCANNED_STEM_IMAGES: Record<string, string[]> = {
  "105-2_BM_024": ["105-2_BM_024.png"],
  "105-2_BM_025": ["105-2_BM_025.png"],
  "106-2_makeup_MS_030": ["106-2_makeup_MS_030.png"],
  "108-2_OP_031": ["108-2_OP_031.png"],
  "111-1_OP_014": ["111-1_OP_014.png"],
  "112-1_BM_034": ["112-1_BM_034.png"],
  "112-2_PC_063": ["112-2_PC_063.png"],
  "113-1_OP_012": ["113-1_OP_012.png"],
  "113-3_BM_017": ["113-3_BM_017.png"],
  "115-1_OP_013": ["115-1_OP_013.png"],
};

function rowToQuestion(row: QuestionRow): Question {
  const [id, source, chapterId, , stem, a, b, c, d, answer, keyPoint, correct, wrong, extra, explanation] = row;
  const [, sitting, makeup] = /^(\d{3}-\d)(_makeup)?/.exec(id) ?? [];
  const images = SCANNED_STEM_IMAGES[id];
  return {
    id, source_text: source, exam_sitting: sitting ?? "", is_makeup: !!makeup, exam_group_id: "", question_no: Number(id.slice(-3)),
    primary_chapter_id: chapterId, topic_id: null, stem, option_a: a, option_b: b, option_c: c, option_d: d, answer,
    explanation_text: explanation || [keyPoint && `考點：${keyPoint}`, correct && `正解為何對：${correct}`, wrong && `其餘選項為何錯：${wrong}`, extra && `延伸提醒：${extra}`].filter(Boolean).join("\n"),
    key_point: keyPoint || null, correct_reason: correct || null, wrong_options_reason: wrong || null, extra_notes: extra || null, ref: null,
    ...(images ? { images } : {}),
  };
}

/** 題目一列：題號・章節＋命中片段，答案不露；點了展開整題(可作答或看答案) */
function QuestionRowItem({ hit, terms, open, onToggle }: { hit: QuestionHit; terms: string[]; open: boolean; onToggle: (open: boolean) => void }) {
  const [question, setQuestion] = useState<Question | null>(null);
  useEffect(() => {
    if (!open || question) return;
    let live = true;
    void fetchQuestionRow(hit.id).then((row) => { if (live && row) setQuestion(rowToQuestion(row)); });
    return () => { live = false; };
  }, [open, question, hit.id]);
  return (
    <li>
      <details open={open} onToggle={(e) => { if (e.currentTarget.open !== open) onToggle(e.currentTarget.open); }} className="group/q">
        <summary className={cn("flex cursor-pointer list-none items-start gap-2 px-4 py-3 hover:bg-hover [&::-webkit-details-marker]:hidden", FOCUS, "focus-visible:-outline-offset-2")}>
          <ChevronRight size={16} aria-hidden className="mt-0.5 shrink-0 text-ink-muted transition-transform group-open/q:rotate-90 motion-reduce:transition-none" />
          <span className="min-w-0 flex-1">
            <span className="flex items-start justify-between gap-3">
              <span className="min-w-0 text-meta text-ink-muted">
                <span className="font-medium text-ink-strong"><Highlight text={hit.source} terms={terms} /></span>
                {" · "}{chapterLabel(hit.chapterId)}
              </span>
              <Badge tone={hit.where === "題號" || hit.where === "題幹" ? "blue" : "outline"} className={WHERE_TONE}>{hit.where === "選項" && hit.option ? `選項 ${hit.option}` : hit.where}</Badge>
            </span>
            <span className="mt-1 block line-clamp-2 text-ui leading-relaxed break-words text-ink group-open/q:hidden"><Highlight text={hit.snippet} terms={terms} /></span>
          </span>
        </summary>
        {open && (
          <div className="px-4 pb-4">
            {question
              ? <QuestionCard question={question} mode="chapter" shuffleOptions={false} isLoggedIn={false} />
              : <p className="py-4 text-meta text-ink-muted">載入題目中…</p>}
            <Link href={`/chapters/${hit.chapterId}?view=quiz#question-${hit.id}`} className={buttonClass({ variant: "gray" })}>前往此題所在章節</Link>
          </div>
        )}
      </details>
    </li>
  );
}
