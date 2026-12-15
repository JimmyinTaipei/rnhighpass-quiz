"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ChevronRight, FileDown, ListChecks, RotateCcw, Star } from "lucide-react";
import { useAdjustUnsureCount } from "./UnsureCounts";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { ErrorMarkBar } from "@/components/quiz/ErrorMarkBar";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { stripQuestionLinks } from "@/components/mock-exam/RichText";
import { useToast } from "@/components/ui/overlays";
import {
  Badge,
  Button,
  Checkbox,
  EmptyState,
  FOCUS,
  LinkButton,
  SearchField,
  SectionTitle,
  Select,
} from "@/components/ui/primitives";
import { setAnswerMarks } from "@/lib/actions";
import {
  DONT_KNOW_OPTION,
  ERROR_REASON_OPTIONS,
  getReasonLabels,
  hasAnyReasonMark,
  hasSlipMark,
  matchesMistakeReasonFilter,
  mistakeReasonParam,
  parseMistakeReasonFilter,
  type MistakeReasonFilter,
} from "@/lib/answer-marks";
import { enqueueMarkOutbox, readOutbox } from "@/lib/answer-outbox";
import { markAnswersDirty } from "@/lib/answer-refresh";
import { createDebouncedMarkSender, type DebouncedMarkSender } from "@/lib/mark-queue";
import { questionCountText } from "@/lib/question-sets";
import type { Question } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface NotebookItem {
  question: Question;
  wrongCount: number;
  /** 錯題：最後答錯時間；不確定：最後作答時間；收藏：收藏時間 */
  date: string | null;
  /** W1：標記位元旗標（錯題本／不確定分頁用） */
  marks?: number;
  /** W1：最後一次作答選項（"" 表示不會，看答案） */
  lastOption?: string;
}

export interface NotebookGroup {
  chapterId: number | null;
  label: string;
  items: NotebookItem[];
}

interface NotebookListProps {
  source: "mistakes" | "favorites" | "unsure";
  subjectName: string;
  groups: NotebookGroup[];
  /** 本科重做與匯出的連結(server 端依使用者身分算題目，不帶 id) */
  reviewHref: string;
  exportHref: string;
  userId?: string | null;
  devMode: boolean;
  /** 收藏本清單是否跟著 useFavorites() 即時過濾（預設 true；開發預覽頁可關） */
  syncWithFavorites?: boolean;
  /** 開發預覽頁：只更新本機 UI 狀態、不呼叫 setAnswerMarks RPC */
  readOnlyMarks?: boolean;
  /** 錯題分頁一進來的原因篩選（網址 `reason` 參數；預設全部） */
  initialReason?: MistakeReasonFilter;
  /** 錯題分頁一進來的「錯 N 次以上」篩選（網址 `min` 參數；0 代表不篩，目前只有 2） */
  initialMinWrong?: number;
}

/** 勾選匯出的上限，與 /print/questions 的限制一致 */
const MAX_SELECTED = 100;

async function persistMarks(uid: string, questionId: string, marks: number) {
  const at = Date.now();
  const pending = readOutbox(uid, undefined, at).some(e => e.questionId === questionId);
  if (!pending && navigator.onLine !== false) {
    try {
      const result = await setAnswerMarks(questionId, marks, uid);
      if (result.ok) {
        markAnswersDirty();
        return "saved";
      }
      if (!result.retryable) return "rejected";
    } catch {
      // 網路中斷時仍需確認本機確實寫入。
    }
  }
  const { written, entries } = enqueueMarkOutbox(uid, [{ questionId, marks, at }]);
  return written && entries.some(e => e.questionId === questionId && e.marks === marks && e.at === at)
    ? "queued" : "full";
}

// 同一張今日複習卡也可從「不確定」進入。只帶清單條件，不複製私人搜尋文字。
export function DueReviewLink({ subject, children, className }: {
  subject?: string | null;
  children: ReactNode;
  className: string;
}) {
  const params = useSearchParams();
  const query = new URLSearchParams({ source: "due", from: "mistakes" });
  if (subject) query.set("subject", subject);
  if (params.get("tab") === "unsure") query.set("tab", "unsure");
  const reason = mistakeReasonParam(parseMistakeReasonFilter(params.get("reason")));
  if (reason) query.set("reason", reason);
  if (params.get("min") === "2") query.set("min", "2");
  return <Link href={"/quiz/review?" + query} className={className}>{children}</Link>;
}

type MarkFailure = { marks: number; reason: "rejected" | "full" };

/**
 * 題本清單：章節分組 → 每題一行摘要，點開才渲染完整 QuestionCard。
 * 收合狀態不掛 QuestionCard，幾百題的錯題本也不會一次渲染幾百張卡。
 *
 * W1 擴充：
 * - mistakes 分頁：依原因篩選（全部、4 個錯因、未標記）、每題「補標原因／改原因」原地切換錯因與手滑
 * - unsure 分頁：不確定但答對清單，每題提供「取消不確定」
 */
export function NotebookList({
  source,
  subjectName,
  groups,
  reviewHref: baseReviewHref,
  exportHref,
  userId,
  devMode,
  syncWithFavorites = true,
  readOnlyMarks = false,
  initialReason = "all",
  initialMinWrong = 0,
}: NotebookListProps) {
  const favorites = useFavorites();
  const toast = useToast();
  const [openChapters, setOpenChapters] = useState<Set<number | null> | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  // W1 錯題標記本機樂觀狀態（依 groups 初始值，改完後透過 500 ms 防抖動送出）
  const [marksById, setMarksById] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const g of groups) {
      for (const item of g.items) {
        if (item.marks) init[item.question.id] = item.marks;
      }
    }
    return init;
  });
  const [editingMarkIds, setEditingMarkIds] = useState<Set<string>>(() => new Set());
  const [reasonFilter, setReasonFilterState] = useState<MistakeReasonFilter>(initialReason);
  // 切換篩選時網址跟著變（`?reason=8`），用 replaceState：不新增瀏覽紀錄、不重跑伺服器頁面
  const setReasonFilter = (next: MistakeReasonFilter) => {
    setOpenChapters(null);
    setReasonFilterState(next);
    if (source !== "mistakes") return;
    const url = new URL(window.location.href);
    const param = mistakeReasonParam(next);
    if (param) url.searchParams.set("reason", param);
    else url.searchParams.delete("reason");
    window.history.replaceState(null, "", url);
  };
  const [minWrong, setMinWrongState] = useState(initialMinWrong);
  // 「錯 2 次以上」和原因篩選並用；網址 `?min=2`，同樣用 replaceState
  const setMinWrong = (next: number) => {
    setOpenChapters(null);
    setMinWrongState(next);
    if (source !== "mistakes") return;
    const url = new URL(window.location.href);
    if (next > 0) url.searchParams.set("min", String(next));
    else url.searchParams.delete("min");
    window.history.replaceState(null, "", url);
  };
  const [cancelledUnsureIds, setCancelledUnsureIds] = useState<Set<string>>(() => new Set());
  const [cancellingUnsureId, setCancellingUnsureId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();

  const confirmed = useRef(marksById);
  const removed = useRef(new Set<string>());
  const latestMarks = useRef(new Map<string, number>());
  const [failed, setFailed] = useState<Record<string, MarkFailure | undefined>>({});
  const markSenderRef = useRef<DebouncedMarkSender | null>(null);
  const userIdRef = useRef(userId);
  const readOnlyRef = useRef(readOnlyMarks);

  useEffect(() => {
    userIdRef.current = userId;
    readOnlyRef.current = readOnlyMarks;
  }, [userId, readOnlyMarks]);

  useEffect(() => {
    if (source !== "mistakes") return;
    const sender = createDebouncedMarkSender((questionId, marks) => {
      const uid = userIdRef.current;
      if (readOnlyRef.current || !uid) return;
      void persistMarks(uid, questionId, marks).then(status => {
        if (userIdRef.current !== uid) return;
        if (status === "saved" || status === "queued") {
          confirmed.current = { ...confirmed.current, [questionId]: marks };
          return;
        }
        if (latestMarks.current.get(questionId) !== marks) return;
        const previous = confirmed.current[questionId] ?? 0;
        setMarksById(prev => ({ ...prev, [questionId]: previous }));
        setFailed(prev => ({ ...prev, [questionId]: { marks, reason: status } }));
      });
    });
    markSenderRef.current = sender;
    const flushNow = () => sender.flushAll();
    const onVis = () => {
      if (document.visibilityState === "hidden") sender.flushAll();
    };
    window.addEventListener("pagehide", flushNow);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      sender.flushAll();
      markSenderRef.current = null;
      window.removeEventListener("pagehide", flushNow);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [source]);

  const handleChangeMarks = (questionId: string, nextMarks: number) => {
    latestMarks.current.set(questionId, nextMarks);
    setFailed(prev => ({ ...prev, [questionId]: undefined }));
    setMarksById((prev) => ({ ...prev, [questionId]: nextMarks }));
    if (!readOnlyMarks && userId) {
      markSenderRef.current?.schedule(questionId, nextMarks);
    }
  };

  const handleToggleMarkEditor = (questionId: string) => {
    setEditingMarkIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
        markSenderRef.current?.flushQuestion(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  const handleToggleExpanded = (questionId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
        markSenderRef.current?.flushQuestion(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  const adjustUnsure = useAdjustUnsureCount();
  const handleCancelUnsure = async (questionId: string) => {
    if (cancellingUnsureId || cancelledUnsureIds.has(questionId)) return;
    setCancelledUnsureIds(prev => new Set(prev).add(questionId));
    adjustUnsure(1);
    if (readOnlyMarks || !userId) {
      toast("已取消不確定標記");
      return;
    }
    setCancellingUnsureId(questionId);
    setFailed(prev => ({ ...prev, [questionId]: undefined }));
    try {
      const status = await persistMarks(userId, questionId, 0);
      if (userIdRef.current !== userId) return;
      if (status === "full" || status === "rejected") {
        adjustUnsure(-1);
        setCancelledUnsureIds(prev => {
          const next = new Set(prev);
          next.delete(questionId);
          return next;
        });
        setFailed(prev => ({ ...prev, [questionId]: { marks: 0, reason: status } }));
        return;
      }
      toast(status === "saved" ? "已取消不確定標記" : "已先取消，稍後會自動同步");
    } finally {
      setCancellingUnsureId(null);
    }
  };

  // 各原因篩選計數（依目前科目的所有錯題計算）
  const reasonCounts = useMemo(() => {
    if (source !== "mistakes") return null;
    const allItems = groups.flatMap((g) => g.items);
    const byBit: Record<number, number> = {};
    for (const opt of ERROR_REASON_OPTIONS) byBit[opt.bit] = 0;
    let unmarked = 0;
    for (const item of allItems) {
      const m = marksById[item.question.id] ?? 0;
      if (!hasAnyReasonMark(m)) unmarked += 1;
      for (const opt of ERROR_REASON_OPTIONS) {
        if ((m & opt.bit) !== 0) byBit[opt.bit] += 1;
      }
    }
    return { all: allItems.length, unmarked, byBit, repeated: allItems.filter((i) => i.wrongCount >= 2).length };
  }, [source, groups, marksById]);

  const visibleGroups = useMemo(() => {
    const matchesQuery = (groupLabel: string, item: NotebookItem) => {
      if (!normalizedQuery) return true;
      const q = item.question;
      return (
        groupLabel.toLowerCase().includes(normalizedQuery) ||
        q.source_text.toLowerCase().includes(normalizedQuery) ||
        stripQuestionLinks(q.stem).toLowerCase().includes(normalizedQuery) ||
        q.option_a.toLowerCase().includes(normalizedQuery) ||
        q.option_b.toLowerCase().includes(normalizedQuery) ||
        q.option_c.toLowerCase().includes(normalizedQuery) ||
        q.option_d.toLowerCase().includes(normalizedQuery) ||
        (q.key_point?.toLowerCase().includes(normalizedQuery) ?? false)
      );
    };

    if (source === "favorites") {
      if (!syncWithFavorites || favorites?.loggedIn !== true) return groups;
      return groups
        .map((g) => ({
          ...g,
          items: g.items.filter(
            (item) =>
              favorites.isFavorite(item.question.id, "question") ||
              favorites.isPending(item.question.id, "question"),
          ),
        }))
        .filter((g) => g.items.length > 0);
    }
    if (source === "unsure") {
      return groups
        .map((g) => ({
          ...g,
          items: g.items.filter(
            (item) => !cancelledUnsureIds.has(item.question.id) && matchesQuery(g.label, item),
          ),
        }))
        .filter((g) => g.items.length > 0);
    }
    // mistakes：依選擇的錯因、錯幾次以上與關鍵字篩選（三個條件並用）
    if (reasonFilter === "all" && minWrong === 0 && !normalizedQuery) return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (item) =>
            item.wrongCount >= minWrong &&
            matchesMistakeReasonFilter(marksById[item.question.id] ?? 0, reasonFilter) &&
            matchesQuery(g.label, item),
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [source, syncWithFavorites, favorites, groups, cancelledUnsureIds, reasonFilter, minWrong, marksById, normalizedQuery]);

  const visibleIdSet = useMemo(
    () => new Set(visibleGroups.flatMap((g) => g.items.map((i) => i.question.id))),
    [visibleGroups],
  );
  const total = visibleGroups.reduce((n, g) => n + g.items.length, 0);
  const setCode = source === "mistakes" ? "P1" : "P2";

  const toggleIn = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };

  const openKeys =
    openChapters ??
    new Set(
      (normalizedQuery ? visibleGroups : visibleGroups.slice(0, 1)).map((g) => g.chapterId),
    );
  const activeSelectedIds = [...selected].filter((id) => visibleIdSet.has(id));
  const selectedIds = activeSelectedIds.slice(0, MAX_SELECTED);
  const encodedIds = encodeURIComponent(selectedIds.join(","));
  const exportSelectedHref = `/print/questions?source=ids&ids=${encodedIds}`;
  const filters = new URLSearchParams();
  const reason = mistakeReasonParam(reasonFilter);
  if (source === "mistakes" && reason) filters.set("reason", reason);
  if (source === "mistakes" && minWrong === 2) filters.set("min", "2");
  const reviewHref = filters.size ? baseReviewHref + (baseReviewHref.includes("?") ? "&" : "?") + filters : baseReviewHref;
  const reviewSelectedHref = `${reviewHref}${reviewHref.includes("?") ? "&" : "?"}ids=${encodedIds}`;

  if (source === "favorites" && total === 0) {
    return (
      <EmptyState
        icon={Star}
        title={`${subjectName}目前沒有收藏的題目`}
        action={
          <LinkButton href="/quiz" variant="primary">
            去刷題
          </LinkButton>
        }
      >
        可以切換其他有收藏的科目，或在任何題目右上角按星號收藏
      </EmptyState>
    );
  }

  if (source === "unsure" && total === 0 && !normalizedQuery) {
    return (
      <EmptyState
        icon={CheckCircle2}
        title={`${subjectName}目前沒有標記不確定的題目`}
        action={
          <LinkButton href="/quiz" variant="primary">
            去刷題
          </LinkButton>
        }
      >
        這一科的不確定標記都已處理完成
      </EmptyState>
    );
  }

  return (
    <div>
      <SectionTitle
        className="mb-4 flex-wrap"
        action={
          source !== "unsure" ? (
            // 順序：選取 → 匯出 → 重做（批次 B 35-16／C 40-3，錯題本與收藏本共用）；手機用短字，完整名稱放 aria-label
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selecting ? "soft" : "gray"}
                icon={ListChecks}
                aria-pressed={selecting}
                aria-label={selecting ? "取消選取" : "選取題目"}
                onClick={() => {
                  setSelecting((v) => !v);
                  setSelected(new Set());
                }}
              >
                <span className="sm:hidden">{selecting ? "取消" : "選取"}</span>
                <span className="max-sm:hidden">{selecting ? "取消選取" : "選取題目"}</span>
              </Button>
              <LinkButton
                href={exportHref}
                target="_blank"
                variant="gray"
                icon={FileDown}
                aria-label="匯出本科 PDF"
                title="匯出本科 PDF"
              >
                <span className="sm:hidden">匯出</span>
                <span className="max-sm:hidden">匯出本科 PDF</span>
              </LinkButton>
              <LinkButton
                href={reviewHref}
                variant="subject"
                icon={RotateCcw}
                aria-label={`重做本科${source === "mistakes" ? "錯題" : "收藏題"}`}
                title={`重做本科${source === "mistakes" ? "錯題" : "收藏題"}`}
              >
                <span className="sm:hidden">重做</span>
                <span className="max-sm:hidden">重做本科{source === "mistakes" ? "錯題" : "收藏題"}</span>
              </LinkButton>
            </div>
          ) : undefined
        }
      >
        <span className="text-title font-bold text-subj-deep">
          {source === "unsure"
            ? `${subjectName}・${total} 題`
            : `${subjectName}・${questionCountText(setCode, total)}`}
        </span>
      </SectionTitle>

      {/* W1＋Muse #5：錯題管理依原因篩選與關鍵字即時篩選（共用 SearchField） */}
      {(source === "mistakes" || source === "unsure") && (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <SearchField
              label="篩選本科題目"
              hideLabel
              placeholder="篩選題目、關鍵字或來源…"
              value={query}
              onChange={(e) => {
                setOpenChapters(null);
                setQuery(e.currentTarget.value);
              }}
              onClear={() => {
                setOpenChapters(null);
                setQuery("");
              }}
              hint={normalizedQuery ? `共 ${total} 筆符合` : undefined}
            />
          </div>
          {source === "mistakes" && reasonCounts && (
            <div className="sm:w-56 sm:shrink-0">
              <Select
                label="依錯題原因篩選"
                hideLabel
                value={minWrong >= 2 ? "repeated" : String(reasonFilter)}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "repeated") {
                    setReasonFilter("all");
                    setMinWrong(2);
                  } else {
                    setMinWrong(0);
                    setReasonFilter(parseMistakeReasonFilter(v));
                  }
                }}
              >
                <option value="all">全部（{reasonCounts.all}）</option>
                {ERROR_REASON_OPTIONS.map((opt) => (
                  <option key={opt.bit} value={String(opt.bit)}>
                    {opt.label}（{reasonCounts.byBit[opt.bit]}）
                  </option>
                ))}
                <option value="unmarked">未標記（{reasonCounts.unmarked}）</option>
                <option value="repeated">錯 2 次以上（{reasonCounts.repeated}）</option>
              </Select>
            </div>
          )}
        </div>
      )}

      {selecting && source !== "unsure" && (
        <div className="sticky top-[calc(3rem+var(--chrome-top))] z-10 mb-3 flex flex-wrap items-center gap-3 rounded-btn border border-subj-accent bg-subj-light px-3 py-2 text-ui lg:top-(--desk-bar)">
          <span className="text-subj-ink tabular-nums">
            已選 {activeSelectedIds.length} 題
            {activeSelectedIds.length > MAX_SELECTED && `（一次最多 ${MAX_SELECTED} 題）`}
          </span>
          <Button
            variant="plain"
            onClick={() =>
              setSelected(new Set(visibleGroups.flatMap((g) => g.items.map((i) => i.question.id))))
            }
          >
            全選
          </Button>
          {activeSelectedIds.length > 0 && (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <LinkButton
                href={exportSelectedHref}
                target="_blank"
                variant="gray"
                icon={FileDown}
              >
                匯出選取的題目
              </LinkButton>
              <LinkButton
                href={reviewSelectedHref}
                variant="subject"
                icon={RotateCcw}
              >
                重做這幾題
              </LinkButton>
            </div>
          )}
        </div>
      )}

      {(source === "mistakes" || source === "unsure") && visibleGroups.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={normalizedQuery ? "找不到符合關鍵字的題目" : "這個分類目前沒有題目"}
          action={
            <Button
              variant="gray"
              onClick={() => {
                setQuery("");
                if (source === "mistakes") {
                  setReasonFilter("all");
                  setMinWrong(0);
                }
              }}
            >
              {normalizedQuery ? "清除篩選條件" : "顯示全部錯題"}
            </Button>
          }
        >
          {normalizedQuery
            ? "可以試著縮短關鍵字，或切換其他科目查看"
            : "可以切換其他錯因或取消「錯 2 次以上」，或先在錯題列表按「補標原因」分類"}
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {visibleGroups.length > 1 && (
            <div className="flex justify-end gap-1">
              <Button variant="plain" disabled={visibleGroups.every((g) => openKeys.has(g.chapterId))}
                onClick={() => setOpenChapters(new Set(visibleGroups.map((g) => g.chapterId)))}>
                全部展開
              </Button>
              <Button variant="plain" disabled={!visibleGroups.some((g) => openKeys.has(g.chapterId))}
                onClick={() => setOpenChapters(new Set())}>
                全部收合
              </Button>
            </div>
          )}
          {visibleGroups.map((g) => (
            <details
              key={g.chapterId ?? "none"}
              open={openKeys.has(g.chapterId)}
              onToggle={(event) => {
                const open = event.currentTarget.open;
                if (open === openKeys.has(g.chapterId)) return;
                setOpenChapters((prev) => {
                  const next = new Set(prev ?? openKeys);
                  if (open) next.add(g.chapterId);
                  else next.delete(g.chapterId);
                  return next;
                });
              }}
              className="group rounded-card border border-line bg-inset"
            >
              <summary
                className={cn(
                  "flex min-h-(--tap) cursor-pointer list-none items-center gap-2 rounded-card px-4 py-3 text-ui font-semibold text-ink-strong [&::-webkit-details-marker]:hidden",
                  FOCUS,
                )}
              >
                <ChevronRight
                  size={16}
                  aria-hidden
                  className="shrink-0 text-ink-muted transition-transform duration-(--dur-fast) group-open:rotate-90"
                />
                <span className="min-w-0 flex-1 border-l-2 border-subj-accent pl-2">{g.label}</span>
                <span
                  className="text-meta font-normal text-ink-muted tabular-nums"
                  title={source === "unsure" ? `${g.items.length} 題` : questionCountText(setCode, g.items.length)}
                >
                  {g.items.length} 題
                </span>
                {g.chapterId != null && (
                  <Link
                    href={`/chapters/${g.chapterId}`}
                    onClick={(e) => e.stopPropagation()}
                    className={cn("rounded-chip text-meta font-normal text-subj-deep hover:underline", FOCUS)}
                  >
                    看章節
                  </Link>
                )}
              </summary>
              <ul className="divide-y divide-line border-t border-line">
                {g.items.map(({ question, wrongCount, date, lastOption }) => {
                  const isOpen = expanded.has(question.id);
                  const isSelected = selected.has(question.id);
                  const itemMarks = marksById[question.id] ?? 0;
                  const isEditingMark = editingMarkIds.has(question.id);
                  const failure = failed[question.id];
                  const isMarked = hasAnyReasonMark(itemMarks);
                  const isSlipped = hasSlipMark(itemMarks);
                  const reasonLabels = getReasonLabels(itemMarks);

                  return (
                    <li key={question.id} className="px-2 py-1">
                      {/* 手機（<sm）兩行：第 1 行題號＋錯 N 次、右上角「改原因」，第 2 行題目一行；sm 以上維持一行（批次 30） */}
                      <div className="relative flex flex-wrap items-center gap-2">
                        {selecting && source !== "unsure" && (
                          <Checkbox
                            label={<span className="sr-only">選取這一題</span>}
                            checked={isSelected}
                            onChange={() => setSelected((s) => toggleIn(s, question.id))}
                            className="shrink-0 px-1"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleExpanded(question.id)}
                          aria-expanded={isOpen}
                          className={cn(
                            "flex min-h-(--tap) min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-btn px-2 py-2 text-left text-ui transition-colors duration-(--dur-fast) hover:bg-hover sm:flex-nowrap",
                            FOCUS,
                          )}
                        >
                          {/* 批次 D 37-5：展開箭頭放最左（和章節頁一樣 ChevronRight，展開時轉 90 度） */}
                          <ChevronRight
                            size={16}
                            aria-hidden
                            className={cn(
                              "shrink-0 text-ink-muted transition-transform duration-(--dur-fast) max-sm:min-h-8",
                              isOpen && "rotate-90",
                            )}
                          />
                          <span className="shrink-0 font-mono text-meta text-ink-muted max-sm:order-1 max-sm:flex max-sm:min-h-8 max-sm:items-center">
                            {question.source_text}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-ink-strong max-sm:order-3 max-sm:basis-full">
                            {stripQuestionLinks(question.stem)}
                          </span>
                          {source === "mistakes" && isSlipped && (
                            <Badge tone="outline" className="hidden shrink-0 sm:inline-flex">
                              已移出錯題本
                            </Badge>
                          )}
                          {source === "mistakes" && !isSlipped && reasonLabels.length > 0 && (
                            <Badge tone="blue" className="hidden shrink-0 sm:inline-flex">
                              {reasonLabels.length === 1
                                ? reasonLabels[0]
                                : `${reasonLabels[0]} +${reasonLabels.length - 1}`}
                            </Badge>
                          )}
                          {source !== "unsure" && wrongCount > 0 && (
                            <Badge tone={wrongCount >= 2 ? "incorrect" : "outline"} className="shrink-0 tabular-nums max-sm:order-2">
                              錯 {wrongCount} 次
                            </Badge>
                          )}
                          {date && (
                            <span className="hidden shrink-0 text-meta text-ink-muted tabular-nums sm:inline">
                              {new Date(date).toLocaleDateString("zh-TW", { month: "numeric", day: "numeric" })}
                              {/* 批次 D 37-4：收藏本的日期寫「12/8 收藏」，看得出是收藏日 */}
                              {source === "favorites" && " 收藏"}
                            </span>
                          )}
                        </button>

                        {source === "mistakes" && (
                          <Button
                            variant={isEditingMark ? "soft" : "gray"}
                            size="md"
                            aria-expanded={isEditingMark}
                            onClick={() => handleToggleMarkEditor(question.id)}
                            className="shrink-0 max-sm:absolute max-sm:top-3 max-sm:right-1"
                          >
                            {isMarked || isSlipped ? "改原因" : "補標原因"}
                          </Button>
                        )}

                        {source === "unsure" && (
                          <Button
                            variant="gray"
                            size="md"
                            disabled={cancellingUnsureId === question.id}
                            loading={cancellingUnsureId === question.id}
                            onClick={() => void handleCancelUnsure(question.id)}
                            className="shrink-0 max-sm:absolute max-sm:top-3 max-sm:right-1"
                          >
                            取消不確定
                          </Button>
                        )}
                      </div>

                      {failure && (
                        <div role="alert" className="px-2 text-ui text-incorrect-ink">
                          {failure.reason === "full" ? "無法暫存，請確認網路與裝置空間" : "伺服器未接受變更，請確認登入狀態"}，已保留原標記
                          <Button variant="plain" onClick={() => {
                            if (source === "unsure") void handleCancelUnsure(question.id);
                            else handleChangeMarks(question.id, failure.marks);
                          }}>重試</Button>
                        </div>
                      )}
                      {source === "mistakes" && isEditingMark && !isOpen && (
                        <div className="px-2 pt-1 pb-2">
                          <ErrorMarkBar
                            marks={itemMarks}
                            onChange={(nextMarks) => handleChangeMarks(question.id, nextMarks)}
                            allowSlip={lastOption !== DONT_KNOW_OPTION}
                            isOldMistake={wrongCount >= 2}
                          />
                        </div>
                      )}

                      {isOpen && (
                        <div className="px-1 pt-2">
                          <QuestionCard
                            question={question}
                            mode={source === "mistakes" ? "mistakes" : "practice"}
                            isLoggedIn
                            userId={userId}
                            devMode={devMode}
                            unsureBadge={source === "unsure"}
                            onAnswered={() => {
                              markSenderRef.current?.cancelQuestion(question.id);
                              latestMarks.current.delete(question.id);
                              setFailed(prev => ({ ...prev, [question.id]: undefined }));
                            }}
                            onAnswerPersistResult={(outcome, correct) => {
                              if (source !== "mistakes") return;
                              if (!correct && outcome === "saved") removed.current.delete(question.id);
                              if (!correct || hasSlipMark(itemMarks) || removed.current.has(question.id)) return;
                              if (outcome === "saved") {
                                removed.current.add(question.id);
                                toast("答對了，這題已移出錯題");
                              } else if (outcome === "queued") {
                                toast("答對了，紀錄待同步");
                              } else if (outcome === "saved_late") {
                                toast("答對了（這題已有較新的作答紀錄，錯題狀態以最新為準）");
                              } else {
                                toast("答對了，但紀錄尚未寫入，這題仍留在錯題管理", { tone: "error" });
                              }
                            }}
                            belowOptions={
                              source === "mistakes" ? (
                                <ErrorMarkBar
                                  marks={itemMarks}
                                  onChange={(nextMarks) => handleChangeMarks(question.id, nextMarks)}
                                  allowSlip={lastOption !== DONT_KNOW_OPTION}
                                  isOldMistake={wrongCount >= 2}
                                  className="mb-3"
                                />
                              ) : undefined
                            }
                          />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
