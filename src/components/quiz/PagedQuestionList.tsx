"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useMediaQuery } from "@/lib/use-media-query";
import { Tabs } from "@/components/ui/controls";
import { Button, FOCUS, Select } from "@/components/ui/primitives";
import { QuestionCard, type QuestionCardProps } from "@/components/quiz/QuestionCard";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PAGED_PAGE_SIZE,
  PAGED_PAGE_SIZE_KEY,
  PAGED_PAGE_SIZES,
  groupAfterPageSizeChange,
  groupForQuestionIndex,
  type PagedPageSize,
} from "@/lib/paged-questions";
import { noteChainKnownStatuses, registerChainAdapter, scrollToCard } from "@/lib/chain-store";

/** 題號方格的狀態：答對、答錯、還沒作答（登入後才有） */
export type QuestionStatus = "correct" | "wrong" | "none";

export interface PagedQuestionItem {
  id: string;
  /** 伺服器端組好的題卡（TrackedQuestionCard） */
  node: ReactNode;
}

const PagedQuestionContext = createContext<{
  report: (id: string, correct: boolean) => void;
  listNumbers: ReadonlyMap<string, number>;
} | null>(null);

/** 在題目清單裡作答後，回報給題號方格即時上色；清單外沒有 context，就和一般 QuestionCard 一樣 */
export function TrackedQuestionCard(props: Omit<QuestionCardProps, "onAnswered">) {
  const list = useContext(PagedQuestionContext);
  return (
    <QuestionCard
      {...props}
      listNumber={list?.listNumbers.get(props.question.id)}
      onAnswered={(_selected, correct) => {
        if (!props.browseMode) list?.report(props.question.id, correct);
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

type Pagination = {
  group: number;
  pageSize: PagedPageSize;
  mountedIds: ReadonlySet<string>;
};

function clampGroup(group: number, total: number, pageSize: PagedPageSize) {
  return Math.min(Math.max(1, Math.floor(group) || 1), Math.max(1, Math.ceil(total / pageSize)));
}

function showGroup(
  items: PagedQuestionItem[],
  group: number,
  pageSize: PagedPageSize,
  mountedIds?: ReadonlySet<string>,
): Pagination {
  const next = new Set(mountedIds);
  for (const { id } of items.slice((group - 1) * pageSize, group * pageSize)) next.add(id);
  return { group, pageSize, mountedIds: next };
}

function preferredPageSize(): PagedPageSize {
  try {
    const saved = Number(window.localStorage.getItem(PAGED_PAGE_SIZE_KEY));
    const size = PAGED_PAGE_SIZES.find((option) => option === saved);
    if (size) return size;
  } catch {
    // 無法讀取瀏覽器儲存時使用視窗預設值。
  }
  return window.matchMedia("(width < 40rem)").matches ? 10 : DEFAULT_PAGED_PAGE_SIZE;
}

function writeGroupToUrl(paramName: string, group: number, keepHash = false) {
  const url = new URL(window.location.href);
  if (group === 1) url.searchParams.delete(paramName);
  else url.searchParams.set(paramName, String(group));
  if (!keepHash && url.hash.startsWith("#q-")) url.hash = "";
  if (url.href !== window.location.href) window.history.replaceState(null, "", url);
}

/** 疾病頁與歷年單卷的題目分頁。曾顯示的題卡保留掛載，切組和換題數都沿用題號對應的作答狀態。 */
export function PagedQuestionList({
  items,
  initialGroup = 1,
  initialStatuses,
  showStatusLegend,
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
  paramName?: string;
  label?: string;
}) {
  const [{ group, pageSize, mountedIds }, setPagination] = useState(() =>
    showGroup(items, clampGroup(initialGroup, items.length, DEFAULT_PAGED_PAGE_SIZE), DEFAULT_PAGED_PAGE_SIZE),
  );
  const wide = useMediaQuery("(min-width: 40rem)");
  const groupCount = Math.max(1, Math.ceil(items.length / pageSize));
  const [gridOpen, setGridOpen] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, QuestionStatus>>(initialStatuses ?? {});
  const top = useRef<HTMLDivElement>(null);
  const pendingScroll = useRef<{ id: string | null; flash?: boolean } | null>(null);

  useLayoutEffect(() => {
    const { searchParams, hash } = new URL(window.location.href);
    const size = preferredPageSize();
    const fromUrl = Number.parseInt(searchParams.get(paramName) ?? "1", 10);
    const index = hash.startsWith("#q-")
      ? items.findIndex(({ id }) => encodeURIComponent(id) === hash.slice(3))
      : -1;
    const next = index >= 0
      ? groupForQuestionIndex(index, size)
      : clampGroup(fromUrl, items.length, size);
    // 真實網址的 g 已按裝置題數計算，SSR 的 20 題分組只供 hydration 使用。
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 首次讀取裝置偏好需在瀏覽器繪製前完成
    setPagination((prev) => (
      prev.pageSize === size && prev.group === next
        ? prev
        : showGroup(items, next, size, prev.mountedIds)
    ));
    if (index >= 0) {
      const frame = requestAnimationFrame(() => scrollToCard(items[index].id));
      return () => cancelAnimationFrame(frame);
    }
  }, [items, paramName]);

  const report = useCallback((id: string, correct: boolean) => {
    setStatuses((prev) => ({ ...prev, [id]: correct ? "correct" : "wrong" }));
    noteChainKnownStatuses({ [id]: correct ? "correct" : "wrong" });
  }, []);

  const select = useCallback(
    (next: number, scrollToId: string | null, flash = false) => {
      writeGroupToUrl(paramName, next, flash);
      if (next === group) {
        if (flash && scrollToId) {
          scrollToCard(scrollToId);
        } else {
          const el = scrollToId ? document.getElementById(`q-${scrollToId}`) : top.current;
          el?.scrollIntoView({ block: "start" });
        }
        return;
      }
      pendingScroll.current = { id: scrollToId, flash };
      setPagination((prev) => showGroup(items, next, prev.pageSize, prev.mountedIds));
    },
    [group, items, paramName],
  );

  const changePageSize = (value: string) => {
    const nextSize = PAGED_PAGE_SIZES.find((size) => String(size) === value);
    if (!nextSize || nextSize === pageSize) return;
    const nextGroup = groupAfterPageSizeChange(group, pageSize, nextSize);
    try {
      window.localStorage.setItem(PAGED_PAGE_SIZE_KEY, value);
    } catch {
      // 無法儲存時，仍套用這次選擇。
    }
    writeGroupToUrl(paramName, nextGroup);
    setPagination((prev) => showGroup(items, nextGroup, nextSize, prev.mountedIds));
  };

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

  const listNumbers = useMemo(
    () => new Map(items.map(({ id }, index) => [id, index + 1])),
    [items],
  );

  const context = useMemo(() => ({ report, listNumbers }), [report, listNumbers]);

  // 讓承上題跳轉使用目前題數，包含先前尚未掛載的題卡。
  useEffect(() => {
    noteChainKnownStatuses(initialStatuses);
  }, [initialStatuses]);
  useEffect(() => registerChainAdapter({
    kind: "browse",
    has: (id) => listNumbers.has(id),
    go: (id) => {
      const number = listNumbers.get(id);
      if (number !== undefined) select(groupForQuestionIndex(number - 1, pageSize), id, true);
    },
    numberOf: (id) => listNumbers.get(id) ?? null,
  }), [listNumbers, pageSize, select]);

  const tabs = useMemo(
    () =>
      Array.from({ length: groupCount }, (_, i) => ({
        value: String(i + 1),
        label: groupLabel(i + 1, items.length, pageSize),
      })),
    [groupCount, items.length, pageSize],
  );

  return (
    <PagedQuestionContext.Provider value={context}>
      <div ref={top} className="scroll-mt-[calc(4rem+var(--chrome-top))]">
        <div className="mb-3 flex min-w-0 items-center justify-end gap-2">
          {groupCount > 1 && (
            <>
              <Tabs
                label={label}
                idPrefix="qgroup"
                panelId="qgroup-panel"
                className="hidden min-w-0 flex-1 sm:block"
                tabs={tabs}
                value={String(group)}
                onChange={(v) => select(Number(v), null)}
              />
              <div className="flex min-w-0 flex-1 items-center gap-1 sm:hidden">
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
                  className="min-w-0 flex-1 [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-ui [&_svg]:right-1.5"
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
            </>
          )}
          <Select
            label="每頁題數"
            hideLabel
            value={String(pageSize)}
            className="shrink-0 [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-ui sm:[&_select]:min-h-8 [&_svg]:right-1.5"
            onChange={(e) => changePageSize(e.currentTarget.value)}
          >
            {PAGED_PAGE_SIZES.map((size) => (
              <option key={size} value={size}>每頁 {size} 題</option>
            ))}
          </Select>
        </div>
        {groupCount > 1 && (
          <>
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
                  const inGroup = groupForQuestionIndex(i, pageSize) === group;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`第 ${i + 1} 題，${STATUS_LABELS[status]}`}
                      aria-current={inGroup ? "true" : undefined}
                      onClick={() => select(groupForQuestionIndex(i, pageSize), item.id)}
                      className={cn(
                        "flex h-8 items-center justify-center rounded-chip border text-meta tabular-nums transition-colors hover:brightness-95",
                        FOCUS,
                        STATUS_STYLES[status],
                        inGroup && "font-semibold",
                        inGroup && status !== "none" ? "border-subj-accent" : "border-line",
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
          </>
        )}
      </div>

      <div
        role={groupCount > 1 ? wide ? "tabpanel" : "region" : undefined}
        aria-label={!wide && groupCount > 1 ? `第 ${group} 組，第 ${groupLabel(group, items.length, pageSize)} 題` : undefined}
        id={groupCount > 1 ? "qgroup-panel" : undefined}
        aria-labelledby={wide && groupCount > 1 ? `qgroup-${group}` : undefined}
      >
        {items.map((item, index) => (
          mountedIds.has(item.id) && (
            <div
              key={item.id}
              id={`q-${item.id}`}
              hidden={groupForQuestionIndex(index, pageSize) !== group}
              className="scroll-mt-[calc(4rem+var(--chrome-top))]"
            >
              {item.node}
            </div>
          )
        ))}
      </div>
      {groupCount > 1 && (
        // 手機頁尾留出回到頂端浮鈕的空間，避免它遮住右側換組按鈕。
        <div className="mt-2 flex justify-between gap-2 pb-16 md:pb-0">
          {group > 1 && (
            <Button size="lg" icon={ChevronLeft} className="px-3 sm:px-6" onClick={() => select(group - 1, null)}>
              上一組<span className="sr-only sm:not-sr-only">（{groupLabel(group - 1, items.length, pageSize)}）</span>
            </Button>
          )}
          {group < groupCount ? (
            <Button size="lg" iconEnd={ChevronRight} className="ml-auto px-3 sm:px-6" onClick={() => select(group + 1, null)}>
              下一組<span className="sr-only sm:not-sr-only">（{groupLabel(group + 1, items.length, pageSize)}）</span>
            </Button>
          ) : (
            <Button variant="plain" size="lg" className="px-3 sm:px-6" onClick={() => select(1, null)}>
              回到第一組
            </Button>
          )}
        </div>
      )}
    </PagedQuestionContext.Provider>
  );
}
