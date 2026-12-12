"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Tabs } from "@/components/ui/controls";
import { Button, FOCUS, Select } from "@/components/ui/primitives";
import { QuestionCard, type QuestionCardProps } from "@/components/quiz/QuestionCard";
import { cn } from "@/lib/utils";
import { noteChainKnownStatuses, registerChainAdapter, scrollToCard } from "@/lib/chain-store";

/** 題號方格的狀態：答對、答錯、還沒作答（登入後才有） */
export type QuestionStatus = "correct" | "wrong" | "none";

export interface PagedQuestionItem {
  id: string;
  /** 伺服器端組好的題卡（TrackedQuestionCard） */
  node: ReactNode;
}

export const PAGED_QUESTION_PAGE_SIZE = 20;

const StatusContext = createContext<((id: string, correct: boolean) => void) | null>(null);

/** 在題目清單裡作答後，回報給題號方格即時上色；清單外沒有 context，就和一般 QuestionCard 一樣 */
export function TrackedQuestionCard(props: Omit<QuestionCardProps, "onAnswered">) {
  const report = useContext(StatusContext);
  return (
    <QuestionCard
      {...props}
      onAnswered={(_selected, correct) => {
        if (!props.browseMode) report?.(props.question.id, correct);
      }}
    />
  );
}

const STATUS_STYLES: Record<QuestionStatus, string> = {
  correct: "bg-correct-bg text-correct-text",
  wrong: "bg-incorrect-bg text-incorrect-text",
  none: "bg-card text-ink-muted",
};

const STATUS_LABELS: Record<QuestionStatus, string> = {
  correct: "答對",
  wrong: "答錯",
  none: "還沒作答",
};

function groupLabel(group: number, total: number, size: number): string {
  const from = (group - 1) * size + 1;
  const to = Math.min(group * size, total);
  return from === to ? `${from}` : `${from}–${to}`;
}

/**
 * 長題目清單（疾病頁、歷年單卷）：超過一組（20 題）時，每 20 題一個分頁籤＋上方題號方格。
 * - 點題號：自動切到那一組並捲到該題
 * - 看過的組不會卸載（只是隱藏），所以切來切去，已經作答的題卡不會被重置
 * - 目前分組記在網址 `?g=`；用 replaceState 寫入，所以離開頁面再按返回會回到同一組
 * 規則見 docs/網站/UI/設計規範.md「長清單」
 */
export function PagedQuestionList({
  items,
  initialGroup = 1,
  initialStatuses,
  showStatusLegend,
  pageSize = PAGED_QUESTION_PAGE_SIZE,
  paramName = "g",
  label = "題目分組",
}: {
  items: PagedQuestionItem[];
  /** 網址 `?g=` 帶進來的組別（1 起算） */
  initialGroup?: number;
  /** 登入者的作答狀態（沒有紀錄的題目不用列） */
  initialStatuses?: Record<string, QuestionStatus>;
  /** 有作答狀態時才顯示色塊說明 */
  showStatusLegend?: boolean;
  pageSize?: number;
  paramName?: string;
  label?: string;
}) {
  const groupCount = Math.max(1, Math.ceil(items.length / pageSize));
  const clamp = useCallback((g: number) => Math.min(Math.max(1, Math.floor(g) || 1), groupCount), [groupCount]);
  const [group, setGroup] = useState(() => clamp(initialGroup));
  const [mounted, setMounted] = useState<ReadonlySet<number>>(() => new Set([clamp(initialGroup)]));
  const [gridOpen, setGridOpen] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, QuestionStatus>>(initialStatuses ?? {});
  const top = useRef<HTMLDivElement>(null);
  const pendingScroll = useRef<{ id: string | null; flash?: boolean } | null>(null);
  const groupRef = useRef(group);
  useLayoutEffect(() => {
    groupRef.current = group;
  }, [group]);
  const firstRun = useRef(true);

  const report = useCallback((id: string, correct: boolean) => {
    setStatuses((prev) => ({ ...prev, [id]: correct ? "correct" : "wrong" }));
    noteChainKnownStatuses({ [id]: correct ? "correct" : "wrong" });
  }, []);

  const select = useCallback(
    (g: number, scrollToId: string | null) => {
      const next = clamp(g);
      if (next === groupRef.current) {
        const el = scrollToId ? document.getElementById(`q-${scrollToId}`) : top.current;
        el?.scrollIntoView({ block: "start" });
        return;
      }
      pendingScroll.current = { id: scrollToId };
      setMounted((prev) => (prev.has(next) ? prev : new Set(prev).add(next)));
      setGroup(next);
    },
    [clamp],
  );

  // 切組之後才捲動：此時新的一組已經顯示出來了
  useEffect(() => {
    const job = pendingScroll.current;
    if (!job) return;
    pendingScroll.current = null;
    if (job.flash && job.id) {
      scrollToCard(job.id); // 承上題跳過來：捲過去並亮框
      return;
    }
    const el = job.id ? document.getElementById(`q-${job.id}`) : top.current;
    el?.scrollIntoView({ block: "start" });
  }, [group]);

  // 承上題（批次 25）：告訴共用的跳轉模組「哪些題在這個清單裡、怎麼跳過去」
  const itemsRef = useRef(items);
  useLayoutEffect(() => {
    itemsRef.current = items;
  }, [items]);
  const goToItem = useCallback(
    (id: string) => {
      const idx = itemsRef.current.findIndex((item) => item.id === id);
      if (idx < 0) return;
      const g = clamp(Math.floor(idx / pageSize) + 1);
      if (g === groupRef.current) {
        scrollToCard(id);
        return;
      }
      pendingScroll.current = { id, flash: true };
      setMounted((prev) => (prev.has(g) ? prev : new Set(prev).add(g)));
      setGroup(g);
    },
    [clamp, pageSize],
  );
  useEffect(() => {
    noteChainKnownStatuses(initialStatuses);
    return registerChainAdapter({
      kind: "browse",
      has: (id) => itemsRef.current.some((item) => item.id === id),
      go: goToItem,
      numberOf: (id) => {
        const idx = itemsRef.current.findIndex((item) => item.id === id);
        return idx >= 0 ? idx + 1 : null;
      },
    });
  }, [goToItem, initialStatuses]);

  // 從別頁跳過來（網址帶 #q-題號）：切到那一組、捲到那題並亮框；不靠 ?g= 猜組別
  useEffect(() => {
    const m = /^#q-(.+)$/.exec(window.location.hash);
    if (!m) return;
    const id = decodeURIComponent(m[1]);
    if (itemsRef.current.some((item) => item.id === id)) goToItem(id);
  }, [goToItem]);

  // 網址記住目前分組（第一次載入不動網址）
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const url = new URL(window.location.href);
    if (group === 1) url.searchParams.delete(paramName);
    else url.searchParams.set(paramName, String(group));
    window.history.replaceState(window.history.state, "", url);
  }, [group, paramName]);

  const tabs = useMemo(
    () =>
      Array.from({ length: groupCount }, (_, i) => ({
        value: String(i + 1),
        label: groupLabel(i + 1, items.length, pageSize),
      })),
    [groupCount, items.length, pageSize],
  );

  if (groupCount === 1) {
    return (
      <div>
        {items.map((item) => (
          <div key={item.id} id={`q-${item.id}`}>
            {item.node}
          </div>
        ))}
      </div>
    );
  }

  return (
    <StatusContext.Provider value={report}>
      <div ref={top} className="scroll-mt-[calc(4rem+var(--chrome-top))]">
        <div className="mb-3">
          <Tabs
            label={label}
            idPrefix="qgroup"
            className="hidden sm:block"
            tabs={tabs}
            value={String(group)}
            onChange={(v) => select(Number(v), null)}
          />
          <div className="flex min-w-0 items-center gap-1 sm:hidden">
            <Button
              size="lg"
              icon={ChevronLeft}
              aria-label="上一組"
              disabled={group === 1}
              className="size-(--tap) shrink-0 p-0"
              onClick={() => select(group - 1, null)}
            />
            <Select
              label="選擇題目分組"
              aria-label="選擇題目分組"
              hideLabel
              value={String(group)}
              options={tabs.map((tab) => ({ ...tab, label: `第 ${tab.label} 題` }))}
              className="min-w-0 flex-1"
              onChange={(e) => select(Number(e.currentTarget.value), null)}
            />
            <Button
              size="lg"
              icon={ChevronRight}
              aria-label="下一組"
              disabled={group === groupCount}
              className="size-(--tap) shrink-0 p-0"
              onClick={() => select(group + 1, null)}
            />
          </div>
        </div>
        <button
          type="button"
          aria-expanded={gridOpen}
          aria-controls="qgroup-grid"
          onClick={() => setGridOpen((open) => !open)}
          className={cn("mb-2 flex min-h-(--tap) w-full items-center justify-between gap-2 rounded-btn border border-line bg-card px-3 text-ui font-medium text-subj-deep sm:hidden", FOCUS)}
        >
          題號方格（{items.length} 題）
          <ChevronDown size={16} aria-hidden className={cn(gridOpen && "rotate-180")} />
        </button>
        <div id="qgroup-grid" className={cn(!gridOpen && "hidden", "sm:block")}>
          <div
            role="group"
            aria-label="題號"
            className="mb-3 grid grid-cols-[repeat(auto-fill,minmax(2rem,1fr))] gap-1"
          >
            {items.map((item, i) => {
              const status = statuses[item.id] ?? "none";
              const inGroup = Math.floor(i / pageSize) + 1 === group;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`第 ${i + 1} 題，${STATUS_LABELS[status]}`}
                  aria-current={inGroup ? "true" : undefined}
                  onClick={() => select(Math.floor(i / pageSize) + 1, item.id)}
                  className={cn(
                    "flex h-8 items-center justify-center rounded-chip border text-meta tabular-nums transition-colors hover:brightness-95",
                    FOCUS,
                    STATUS_STYLES[status],
                    inGroup ? "border-subj-accent font-semibold" : "border-line",
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          {showStatusLegend && (
            <p className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-ink-muted">
              {(["correct", "wrong", "none"] as const).map((s) => (
                <span key={s} className="inline-flex items-center gap-1.5">
                  <span aria-hidden className={cn("inline-block size-3 rounded-chip border border-line", STATUS_STYLES[s])} />
                  {STATUS_LABELS[s]}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      {Array.from({ length: groupCount }, (_, i) => i + 1).map((g) => {
        if (!mounted.has(g)) return null;
        const slice = items.slice((g - 1) * pageSize, g * pageSize);
        return (
          <div key={g} role="tabpanel" id={`qgroup-panel-${g}`} aria-labelledby={`qgroup-${g}`} hidden={g !== group}>
            {slice.map((item) => (
              <div key={item.id} id={`q-${item.id}`} className="scroll-mt-[calc(4rem+var(--chrome-top))]">
                {item.node}
              </div>
            ))}
            <div className="mt-2 flex justify-between gap-2">
              {g > 1 && (
                <Button size="lg" icon={ChevronLeft} className="px-3 sm:px-6" onClick={() => select(g - 1, null)}>
                  上一組（{groupLabel(g - 1, items.length, pageSize)}）
                </Button>
              )}
              {g < groupCount ? (
                <Button size="lg" iconEnd={ChevronRight} className="ml-auto px-3 sm:px-6" onClick={() => select(g + 1, null)}>
                  下一組（{groupLabel(g + 1, items.length, pageSize)}）
                </Button>
              ) : (
                <Button variant="plain" size="lg" className="px-3 sm:px-6" onClick={() => select(1, null)}>
                  回到第一組
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </StatusContext.Provider>
  );
}
