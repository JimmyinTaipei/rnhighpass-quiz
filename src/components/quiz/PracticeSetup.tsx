"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import type { Chapter, Subject } from "@/lib/types";
import { DEFAULT_PREFERENCES, setPreference, usePreferences } from "@/lib/preferences";
import { listAnswerStatus } from "@/lib/actions";
import { isFiltering, sittingLabel, type SittingFilter } from "@/lib/sitting-filter";
import { scopeCountText } from "@/lib/question-sets";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import { useIsClient } from "@/lib/use-is-client";
import { SittingRangeSelect } from "@/components/reading/SittingControls";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { subjectGroup } from "@/lib/subject-groups";
import { Button, Card, Checkbox, Disclosure, LinkButton, Notice, TextField } from "@/components/ui/primitives";
import { Skeleton } from "@/components/ui/Skeleton";
import { SlowHint } from "@/components/ui/SlowHint";
import { Segmented } from "@/components/ui/controls";

/**
 * 刷題頁(2026-12-03 仿後醫「刷題」)：一頁選科目與條件，改條件就即時算出「符合 N 題」。
 *
 * - 題數從靜態索引 /quiz-index.json 算(database/scripts/export_quiz_index.py 產生)，不查 Supabase
 * - 「沒做過／曾答錯」要作答紀錄，只有選到時才呼叫 listAnswerStatus
 * - 條件記在這台裝置(localStorage)，下次進來沿用；選項打亂、對答時機沿用 preferences
 * - 開始後照舊進 /quiz/[subjectId]/run，網址參數與原本的出題設定相同
 */

type Pool = "all" | "new" | "wrong";
type Order = "random" | "original";
type Count = "20" | "50" | "100" | "all" | "custom";

interface Saved {
  subject?: string;
  /** 每科各自記住勾了哪幾章；空陣列＝全部章節 */
  chapters?: Record<string, number[]>;
  from?: string;
  to?: string;
  count?: Count;
  /** 題數選「自訂」時的數字 */
  customCount?: number;
  order?: Order;
  pool?: Pool;
}

const SAVE_KEY = "practice:last:v1";
const DEFAULTS = { count: "50" as Count, order: "random" as Order, pool: "all" as Pool };
const DEFAULTS_CUSTOM_COUNT = 30;

const POOL_OPTIONS: { value: Pool; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "new", label: "沒做過" },
  { value: "wrong", label: "曾答錯" },
];

const VALID_COUNTS = new Set<Count>(["20", "50", "100", "all", "custom"]);
const VALID_ORDERS = new Set<Order>(["random", "original"]);
const VALID_POOLS = new Set<Pool>(["all", "new", "wrong"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readSaved(): Saved {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return {};

    const result: Saved = {};
    if (typeof parsed.subject === "string") result.subject = parsed.subject;
    if (isPlainObject(parsed.chapters)) {
      const chapters: Record<string, number[]> = {};
      for (const [k, v] of Object.entries(parsed.chapters)) {
        if (Array.isArray(v)) {
          chapters[k] = v.filter((n): n is number => typeof n === "number" && Number.isInteger(n));
        }
      }
      result.chapters = chapters;
    }
    if (typeof parsed.from === "string") result.from = parsed.from;
    if (typeof parsed.to === "string") result.to = parsed.to;
    if (typeof parsed.count === "string" && VALID_COUNTS.has(parsed.count as Count)) {
      result.count = parsed.count as Count;
    }
    if (typeof parsed.customCount === "number" && Number.isFinite(parsed.customCount)) {
      result.customCount = Math.max(0, Math.min(999, Math.floor(parsed.customCount)));
    }
    if (typeof parsed.order === "string" && VALID_ORDERS.has(parsed.order as Order)) {
      result.order = parsed.order as Order;
    }
    if (typeof parsed.pool === "string" && VALID_POOLS.has(parsed.pool as Pool)) {
      result.pool = parsed.pool as Pool;
    }
    return result;
  } catch {
    return {};
  }
}

function writeSaved(s: Saved) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    // 私密瀏覽或空間滿：不記也能用
  }
}

interface Props {
  subjects: Subject[];
  /** 所有科目的章節 */
  chapters: Chapter[];
  /** 網址 ?subject= 或舊網址 /quiz/[subjectId] 轉過來的科目 */
  initialSubject?: string;
  /** 網址 ?from=&to= 指定的範圍（優先於全域範圍） */
  initialFilter?: SittingFilter;
}

function PracticeSetupSkeleton() {
  return (
    <div aria-hidden className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Card padding="sm">
        <div className="space-y-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-4/5" />
          <Skeleton className="h-10 w-3/4" />
        </div>
      </Card>
      <Card padding="sm" className="space-y-4 p-4 sm:p-5">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-11 w-full" />
      </Card>
    </div>
  );
}

/** 上次的條件存在 localStorage，伺服器端讀不到：等到瀏覽器端才畫，初始值直接用記住的條件 */
export function PracticeSetup(props: Props) {
  const isClient = useIsClient();
  if (!isClient) return <PracticeSetupSkeleton />;
  return <PracticeSetupForm {...props} />;
}

function PracticeSetupForm({ subjects, chapters, initialSubject, initialFilter }: Props) {
  const router = useRouter();
  const prefs = usePreferences();
  const [index, setIndex] = useState<QuizIndex | null>(null);
  const [indexError, setIndexError] = useState(false);
  // 第一次進來：沿用上次的條件(網址指定的科目優先)；梯次範圍則依「網址 > 上次自選 > 全域範圍 > 全部」
  const [saved] = useState(readSaved);
  const [subject, setSubject] = useState(
    initialSubject ?? (saved.subject && subjects.some((x) => x.id === saved.subject) ? saved.subject : (subjects[0]?.id ?? "")),
  );
  const [picked, setPicked] = useState<Record<string, number[]>>(saved.chapters ?? {});
  // 帶範圍的連結只覆蓋本次顯示，保留上次自選，直到手動改動或重設。
  const [localRange, setLocalRange] = useState<{ from: string; to: string } | null | undefined>(() =>
    initialFilter && isFiltering(initialFilter) ? undefined : saved.from && saved.to ? { from: saved.from, to: saved.to } : null,
  );
  const [count, setCount] = useState<Count>(saved.count ?? DEFAULTS.count);
  const [customCount, setCustomCount] = useState<number>(saved.customCount ?? DEFAULTS_CUSTOM_COUNT);
  const [customCountHint, setCustomCountHint] = useState<string | null>(null);
  const [resetSeq, setResetSeq] = useState(0);
  const [order, setOrder] = useState<Order>(saved.order ?? DEFAULTS.order);
  const [pool, setPoolState] = useState<Pool>(saved.pool ?? DEFAULTS.pool);
  const [status, setStatus] = useState<{ loggedIn: boolean; answered: Set<string>; wrong: Set<string> } | null>(null);
  const [statusError, setStatusError] = useState(false);
  // 換頁完成、失敗或返回時會自己變回 false，按鈕不會卡在等待
  const [starting, startNavigation] = useTransition();
  const [offline, setOffline] = useState(false);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    loadIndex().then(setIndex, () => setIndexError(true));
  }, [attempt]);
  const retryIndex = () => {
    setIndexError(false);
    setAttempt((n) => n + 1);
  };

  const setPool = (p: Pool) => {
    setStatusError(false);
    setPoolState(p);
  };

  // 只保存手動選擇的範圍，不把全域預設寫死
  useEffect(() => {
    const range = localRange === undefined ? { from: saved.from, to: saved.to } : localRange;
    writeSaved({ subject, chapters: picked, count, customCount, order, pool, ...range });
  }, [subject, picked, count, customCount, order, pool, localRange, saved]);

  // 網址跟著科目走(重新整理、分享連結都停在同一科)，保留網址上的 from/to，不重新載入頁面
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("subject") === subject) return;
    params.set("subject", subject);
    window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
  }, [subject]);

  // 選了「沒做過／曾答錯」才抓作答紀錄
  useEffect(() => {
    if (pool === "all" || status) return;
    let alive = true;
    listAnswerStatus().then(
      (r) =>
        alive &&
        setStatus({
          loggedIn: r.loggedIn,
          answered: new Set(r.answered),
          wrong: new Set(r.wrong),
        }),
      () => alive && setStatusError(true),
    );
    return () => {
      alive = false;
    };
  }, [pool, status]);

  const sittings = index?.sittings ?? [];
  const firstSitting = sittings[0] ?? "";
  const lastSitting = sittings[sittings.length - 1] ?? "";
  const urlFilter = initialFilter && isFiltering(initialFilter) ? initialFilter : null;
  const globalScope = prefs.scope && isFiltering(prefs.scope) ? prefs.scope : null;
  const activeFilter: SittingFilter = localRange ?? urlFilter ?? globalScope ?? { from: null, to: null };

  // 對齊實際存在的梯次（起點對到之後最近、終點對到之前最近）
  const fromKey = activeFilter.from
    ? (sittings.find((s) => s >= activeFilter.from!) ?? lastSitting)
    : firstSitting;
  const toKey = activeFilter.to
    ? ([...sittings].reverse().find((s) => s <= activeFilter.to!) ?? firstSitting)
    : lastSitting;
  const fromIdx = sittings.indexOf(fromKey);
  const toIdx = sittings.indexOf(toKey);
  const isNarrowed = sittings.length > 0 && (fromIdx > 0 || toIdx < sittings.length - 1);

  const currentSubject = subjects.find((s) => s.id === subject);
  const subjectChapters = useMemo(() => chapters.filter((c) => c.subject_id === subject), [chapters, subject]);
  const chosen = (picked[subject] ?? []).filter((id) => subjectChapters.some((c) => c.id === id));
  const poolReady = pool === "all" || status !== null;

  /** 梯次與題目來源都符合的題目（以及不限梯次的歷年題數） */
  const inRange = useMemo(() => {
    if (!index) return null;
    const keep = (id: string) =>
      pool === "all" || !status ? true : pool === "new" ? !status.answered.has(id) : status.wrong.has(id);
    const bySubject = new Map<string, number>();
    const byChapter = new Map<number, number>();
    const allBySubject = new Map<string, number>();
    const allByChapter = new Map<number, number>();
    const rows: Record<string, [string, number, number][]> = {};
    for (const [sid, list] of Object.entries(index.subjects)) {
      const poolKept = list.filter(([id]) => keep(id));
      allBySubject.set(sid, poolKept.length);
      for (const [, ch] of poolKept) allByChapter.set(ch, (allByChapter.get(ch) ?? 0) + 1);
      const kept = poolKept.filter(([, , s]) => s >= fromIdx && s <= toIdx);
      rows[sid] = kept;
      bySubject.set(sid, kept.length);
      for (const [, ch] of kept) byChapter.set(ch, (byChapter.get(ch) ?? 0) + 1);
    }
    return { bySubject, byChapter, allBySubject, allByChapter, rows };
  }, [index, fromIdx, toIdx, pool, status]);

  const total = inRange
    ? chosen.length === 0
      ? (inRange.bySubject.get(subject) ?? 0)
      : chosen.reduce((sum, id) => sum + (inRange.byChapter.get(id) ?? 0), 0)
    : null;
  const allTimeTotal = inRange
    ? chosen.length === 0
      ? (inRange.allBySubject.get(subject) ?? 0)
      : chosen.reduce((sum, id) => sum + (inRange.allByChapter.get(id) ?? 0), 0)
    : null;
  const limit = count === "all" ? null : count === "custom" ? customCount : Number(count);
  const isCalculating = !indexError && !statusError && (total == null || !poolReady);
  const willPick = total == null || !poolReady ? 0 : limit == null ? total : Math.min(limit, total);

  const toggleChapter = (id: number) =>
    setPicked((prev) => {
      const cur = prev[subject] ?? [];
      return { ...prev, [subject]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
    });

  const showAll = () => {
    if (firstSitting && lastSitting) setLocalRange({ from: firstSitting, to: lastSitting });
  };

  const applyGlobalScope = () => {
    if (!globalScope) return;
    setLocalRange({ from: globalScope.from ?? firstSitting, to: globalScope.to ?? lastSitting });
  };

  // 全部還原：章節（所有科目）、考試範圍（回到網址／全域範圍）、題數（含自訂題數）、題目順序、
  // 做題狀態，以及存在偏好設定的「答案顯示」；還原後收合次要折疊區並保持捲動位置（Muse #14）
  const reset = () => {
    const scrollY = window.scrollY;
    setPicked({});
    setLocalRange(null);
    setCount(DEFAULTS.count);
    setCustomCount(DEFAULTS_CUSTOM_COUNT);
    setCustomCountHint(null);
    setOrder(DEFAULTS.order);
    setPool(DEFAULTS.pool);
    setResetSeq((n) => n + 1);
    setPreference("feedback", DEFAULT_PREFERENCES.feedback);
    requestAnimationFrame(() => {
      window.scrollTo({ top: scrollY, behavior: "instant" });
    });
  };

  const start = () => {
    if (!willPick || starting) return;
    setOffline(!navigator.onLine);
    if (!navigator.onLine) return;
    const params = new URLSearchParams();
    // 沒勾章節＝整科
    params.set("chapters", (chosen.length ? chosen : subjectChapters.map((c) => c.id)).join(","));
    params.set("from", fromKey);
    params.set("to", toKey);
    if (limit != null) params.set("count", String(limit));
    params.set("order", order);
    if (pool !== "all") params.set("pool", pool);
    startNavigation(() => router.push(`/quiz/${encodeURIComponent(subject)}/run?${params}`));
  };

  const rangeSummary = fromKey && toKey ? `${sittingLabel(fromKey)} – ${sittingLabel(toKey)}` : "";
  const chapterSummary = chosen.length ? `已選 ${chosen.length} 章` : "全部章節";
  const poolSummary = POOL_OPTIONS.find((o) => o.value === pool)?.label ?? "";

  const extras = (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 text-ui font-medium text-ink-strong">題數</div>
        <Segmented
          label="題數"
          className="w-full"
          value={count}
          onChange={setCount}
          options={[
            { value: "20", label: "20" },
            { value: "50", label: "50" },
            { value: "100", label: "100" },
            { value: "all", label: "全部" },
            { value: "custom", label: "自訂" },
          ]}
        />
        {count === "custom" && (
          <div className="mt-2">
            <div className="flex items-start gap-2">
              <TextField
                label="自訂題數"
                hideLabel
                type="number"
                inputMode="numeric"
                min={1}
                max={999}
                value={customCount || ""}
                onChange={(e) => {
                  const raw = Math.floor(Number(e.target.value) || 0);
                  if (raw > 999) {
                    setCustomCount(999);
                    setCustomCountHint("單次自訂題數上限為 999 題，已自動調整為 999");
                  } else {
                    setCustomCount(Math.max(0, raw));
                    setCustomCountHint(null);
                  }
                }}
                error={customCount < 1 ? "請輸入 1 以上的題數" : undefined}
                className="min-w-0 max-w-44 flex-1"
              />
              <span className="flex min-h-(--tap) items-center text-ui text-ink">題</span>
            </div>
            {customCountHint && (
              <p role="status" className="mt-1 text-meta text-warning-ink">
                {customCountHint}
              </p>
            )}
          </div>
        )}
      </div>
      <div>
        <div className="mb-1.5 text-ui font-medium text-ink-strong">題目順序</div>
        <Segmented
          label="題目順序"
          className="w-full"
          value={order}
          onChange={setOrder}
          options={[
            { value: "random", label: "隨機" },
            { value: "original", label: "依原始順序" },
          ]}
        />
      </div>
      <div>
        <div className="mb-1.5 text-ui font-medium text-ink-strong">選項打亂 <span className="text-meta text-ink-muted">變更在下一輪生效</span></div>
        <Segmented
          label="選項打亂"
          className="w-full"
          value={prefs.shuffleOptions ? "on" : "off"}
          onChange={(v) => setPreference("shuffleOptions", v === "on")}
          options={[
            { value: "off", label: "原始順序" },
            { value: "on", label: "打亂" },
          ]}
        />
      </div>
      <div>
        <div className="mb-1.5 text-ui font-medium text-ink-strong">答案顯示</div>
        <Segmented
          label="答案顯示"
          className="w-full"
          value={prefs.feedback}
          onChange={(v) => setPreference("feedback", v)}
          options={[
            { value: "immediate", label: "立即顯示" },
            { value: "end", label: "交卷後顯示" },
          ]}
        />
      </div>
    </div>
  );

  const startButton = (className?: string) => (
    <Button
      variant="primary"
      size="lg"
      block={!className}
      className={className}
      icon={isCalculating ? undefined : Play}
      disabled={isCalculating || !willPick}
      loading={starting || isCalculating}
      onClick={start}
    >
      {starting ? "正在出題…" : isCalculating ? "計算中…" : `開始刷題（${willPick} 題）`}
    </Button>
  );
  const startStatus = offline ? (
    <Notice tone="incorrect">目前沒有網路，連上後再按一次「開始刷題」</Notice>
  ) : starting ? (
    <SlowHint className="text-meta text-ink-muted empty:hidden" />
  ) : null;

  if (indexError)
    return (
      <Notice tone="incorrect" action={<Button size="lg" onClick={retryIndex}>再試一次</Button>}>
        讀不到題目索引，請確認網路後再試一次
      </Notice>
    );

  // 索引載入完成前整頁同步顯示骨架，避免左欄骨架與右／下欄內容不同步跳動（Muse #13）
  if (!index || !inRange) return <PracticeSetupSkeleton />;

  return (
    <div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <Card padding="sm" className="divide-y divide-line [&>details]:py-1">
              <div className="pb-3">
                <h2 className="mb-2 text-ui font-semibold text-ink-strong">科目</h2>
                <SubjectPicker responsive subjects={subjects} counts={inRange.bySubject} selected={subject} onChange={setSubject} />
              </div>
              <Disclosure title="章節" meta={chapterSummary} defaultOpen key={`ch-${subject}-${resetSeq}`}>
                <div className="mb-1 flex flex-wrap gap-2">
                  <Button size="lg" onClick={() => setPicked((p) => ({ ...p, [subject]: subjectChapters.map((c) => c.id) }))}>整科全選</Button>
                  <Button variant="plain" size="lg" disabled={chosen.length === 0} onClick={() => setPicked((p) => ({ ...p, [subject]: [] }))}>
                    清除
                  </Button>
                </div>
                <p className="mb-1 text-meta text-ink-muted">沒有勾選時，出整科的題目</p>
                <div data-group={currentSubject && subjectGroup(currentSubject)} className="grid gap-x-4 md:grid-cols-2">
                  {subjectChapters.map((c) => (
                    <Checkbox
                      key={c.id}
                      checked={chosen.includes(c.id)}
                      onChange={() => toggleChapter(c.id)}
                      label={
                        <>
                          <span className="mr-1.5 text-meta text-subj-ink">{c.chapter_no}</span>
                          {c.title}
                        </>
                      }
                      count={inRange.byChapter.get(c.id) ?? 0}
                    />
                  ))}
                </div>
              </Disclosure>
              <Disclosure key={`range-${resetSeq}`} title="考試範圍" meta={rangeSummary} defaultOpen={resetSeq === 0 && isNarrowed}>
                <div className="space-y-2">
                  <SittingRangeSelect
                    sittings={sittings}
                    from={fromKey}
                    to={toKey}
                    onChange={(f, t) => setLocalRange({ from: f, to: t })}
                  />
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {isNarrowed && poolReady && total != null && allTimeTotal != null && (
                      <span className="text-meta text-ink-muted tabular-nums">
                        {scopeCountText(total, allTimeTotal)}
                      </span>
                    )}
                    {(isNarrowed || globalScope) && (
                      <LinkButton href="/settings#scope" variant="plain">
                        改範圍
                      </LinkButton>
                    )}
                    {isNarrowed && (
                      <Button variant="plain" onClick={showAll}>
                        看全部
                      </Button>
                    )}
                    {!isNarrowed && globalScope && (
                      <Button variant="plain" onClick={applyGlobalScope}>
                        套用我的範圍
                      </Button>
                    )}
                  </div>
                </div>
              </Disclosure>
              <Disclosure key={`pool-${resetSeq}`} title="做題狀態" meta={poolSummary} defaultOpen={resetSeq === 0 && pool !== "all"}>
                <Segmented label="做題狀態" value={pool} onChange={setPool} options={POOL_OPTIONS} />
                <p className="mt-1.5 text-meta text-ink-muted">「曾答錯」包含後來答對的題目</p>
                {pool !== "all" && status && !status.loggedIn && (
                  <Notice
                    tone="blue"
                    className="mt-2"
                    action={
                      <LinkButton href="/?next=/quiz" variant="plain">
                        前往登入
                      </LinkButton>
                    }
                  >
                    登入後才能依作答紀錄篩選「沒做過」或「曾答錯」題目
                  </Notice>
                )}
                {statusError && <p className="mt-1.5 text-meta text-incorrect-ink">讀不到作答紀錄，請重新整理頁面再試一次</p>}
              </Disclosure>
          </Card>
        </div>

        {/* 寬螢幕：摘要與開始固定在右邊 */}
        <aside className="hidden lg:sticky lg:top-[calc(var(--desk-bar)+1rem)] lg:block">
          <Card padding="sm" className="space-y-4 p-5">
            <Summary
              total={poolReady ? total : null}
              allTimeTotal={poolReady && isNarrowed ? allTimeTotal : null}
            />
            {extras}
            {startButton()}
            {startStatus}
            <Button variant="plain" size="lg" block onClick={reset}>
              還原預設條件
            </Button>
          </Card>
        </aside>
      </div>

      {/* 窄螢幕：「符合 N 題＋開始刷題」黏在畫面最下方，捲到題目設定下面它原本的位置就停住（12-23）。
          是 sticky 不是 fixed，頁尾仍佔自己的高度，最後幾章與設定都捲得到列的上方；
          sticky 只在父層範圍內有效，所以要和上面的章節卡放在同一層 */}
      <Card padding="sm" className="mt-4 space-y-4 p-4 sm:p-5 lg:hidden">
        {total === 0 && poolReady && <NoMatch />}
        {extras}
        <Button variant="plain" size="lg" block onClick={reset}>
          還原預設條件
        </Button>
      </Card>
      {/* -mb-8 抵掉頁尾留白：停住時列的上緣仍低於浮動按鈕(#site-floats)，兩者不重疊 */}
      <div className="practice-start-bar -mx-4 mt-4 -mb-8 border-y border-line bg-card px-4 py-2 lg:hidden">
        {startStatus}
        <div className="flex items-center justify-between gap-3">
          <Summary
            compact
            total={poolReady ? total : null}
            allTimeTotal={poolReady && isNarrowed ? allTimeTotal : null}
          />
          {startButton("shrink-0")}
        </div>
      </div>
    </div>
  );
}

function Summary({
  total,
  allTimeTotal,
  compact,
}: {
  total: number | null;
  allTimeTotal?: number | null;
  compact?: boolean;
}) {
  if (total == null) return <Skeleton className="h-6 w-32" />;
  return (
    <div aria-live="polite">
      <p className={compact ? "text-ui text-ink-strong" : "text-ui text-ink-muted"}>
        符合{" "}
        <strong className={compact ? "text-title tabular-nums text-ink-strong" : "text-display font-semibold tabular-nums text-ink-strong"}>
          {total.toLocaleString()}
        </strong>{" "}
        題
      </p>
      {allTimeTotal != null && (
        <p className="mt-0.5 text-meta text-ink-muted tabular-nums">
          {scopeCountText(total, allTimeTotal)}
        </p>
      )}
      {!compact && total === 0 && <NoMatch className="mt-2" />}
    </div>
  );
}

function NoMatch({ className }: { className?: string }) {
  return (
    <Notice tone="warning" className={className}>
      沒有符合的題目，請放寬範圍或多選幾章
    </Notice>
  );
}
