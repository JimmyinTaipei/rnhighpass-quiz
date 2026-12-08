"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, FileDown, ListChecks, RotateCcw, Star } from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { stripQuestionLinks } from "@/components/mock-exam/RichText";
import { Badge, Button, Checkbox, EmptyState, FOCUS, LinkButton, SectionTitle } from "@/components/ui/primitives";
import { questionCountText } from "@/lib/question-sets";
import type { Question } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface NotebookItem {
  question: Question;
  wrongCount: number;
  /** 錯題：最後答錯時間；收藏：收藏時間 */
  date: string | null;
}

export interface NotebookGroup {
  chapterId: number | null;
  label: string;
  items: NotebookItem[];
}

interface NotebookListProps {
  source: "mistakes" | "favorites";
  subjectName: string;
  groups: NotebookGroup[];
  /** 本科重做與匯出的連結(server 端依使用者身分算題目，不帶 id) */
  reviewHref: string;
  exportHref: string;
  userId?: string | null;
  devMode: boolean;
  /** 收藏本清單是否跟著 useFavorites() 即時過濾（預設 true；開發預覽頁可關） */
  syncWithFavorites?: boolean;
}

/** 勾選匯出的上限，與 /print/questions 的限制一致 */
const MAX_SELECTED = 100;

/**
 * 題本清單：章節分組 → 每題一行摘要，點開才渲染完整 QuestionCard。
 * 收合狀態不掛 QuestionCard，幾百題的錯題本也不會一次渲染幾百張卡。
 */
export function NotebookList({
  source,
  subjectName,
  groups,
  reviewHref,
  exportHref,
  userId,
  devMode,
  syncWithFavorites = true,
}: NotebookListProps) {
  const favorites = useFavorites();
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const visibleGroups = useMemo(() => {
    if (source !== "favorites" || !syncWithFavorites || favorites?.loggedIn !== true) {
      return groups;
    }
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
  }, [source, syncWithFavorites, favorites, groups]);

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

  const activeSelectedIds = [...selected].filter((id) => visibleIdSet.has(id));
  const selectedIds = activeSelectedIds.slice(0, MAX_SELECTED);
  const encodedIds = encodeURIComponent(selectedIds.join(","));
  const exportSelectedHref = `/print/questions?source=ids&ids=${encodedIds}`;
  const reviewSelectedHref = `${reviewHref}${reviewHref.includes("?") ? "&" : "?"}ids=${encodedIds}`;

  if (source === "favorites" && total === 0) {
    return (
      <EmptyState
        icon={Star}
        title={`${subjectName}目前沒有收藏的題目`}
        action={
          <LinkButton href="/quiz" variant="primary">
            去做題
          </LinkButton>
        }
      >
        可以切換其他有收藏的科目，或在任何題目右上角按星號收藏
      </EmptyState>
    );
  }

  return (
    <div>
      <SectionTitle
        className="mb-4 flex-wrap"
        action={
          <div className="flex flex-wrap gap-2">
            <LinkButton href={reviewHref} variant="gray" icon={RotateCcw}>
              重做本科{source === "mistakes" ? "錯題" : "收藏題"}
            </LinkButton>
            <LinkButton href={exportHref} target="_blank" variant="gray" icon={FileDown}>
              匯出本科 PDF
            </LinkButton>
            <Button
              variant={selecting ? "soft" : "gray"}
              icon={ListChecks}
              aria-pressed={selecting}
              onClick={() => {
                setSelecting((v) => !v);
                setSelected(new Set());
              }}
            >
              {selecting ? "取消選取" : "選取題目"}
            </Button>
          </div>
        }
      >
        <span className="text-title font-bold text-subj-deep">
          {subjectName}・{questionCountText(setCode, total)}
        </span>
      </SectionTitle>

      {selecting && (
        <div className="sticky top-[calc(3rem+var(--chrome-top))] z-10 mb-3 flex flex-wrap items-center gap-3 rounded-btn border border-subj-accent bg-subj-light px-3 py-2 text-ui md:top-(--desk-bar)">
          <span className="text-subj-ink tabular-nums">
            已選 {activeSelectedIds.length} 題{activeSelectedIds.length > MAX_SELECTED && `（一次最多 ${MAX_SELECTED} 題）`}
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

      <div className="space-y-3">
        {visibleGroups.map((g, gi) => (
          <details
            key={g.chapterId ?? "none"}
            open={gi < 2}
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
              <span className="min-w-0 flex-1">{g.label}</span>
              <span className="text-meta font-normal text-ink-muted tabular-nums" title={questionCountText(setCode, g.items.length)}>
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
              {g.items.map(({ question, wrongCount, date }) => {
                const isOpen = expanded.has(question.id);
                const isSelected = selected.has(question.id);
                return (
                  <li key={question.id} className="px-2 py-1">
                    <div className="flex items-start gap-2">
                      {selecting && (
                        <Checkbox
                          label={<span className="sr-only">選取這一題</span>}
                          checked={isSelected}
                          onChange={() => setSelected((s) => toggleIn(s, question.id))}
                          className="shrink-0 px-1"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setExpanded((s) => toggleIn(s, question.id))}
                        aria-expanded={isOpen}
                        className={cn(
                          "flex min-h-(--tap) min-w-0 flex-1 items-center gap-2 rounded-btn px-2 py-2 text-left text-ui transition-colors duration-(--dur-fast) hover:bg-hover",
                          FOCUS,
                        )}
                      >
                        <span className="shrink-0 font-mono text-meta text-ink-muted">
                          {question.source_text}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-ink-strong">{stripQuestionLinks(question.stem)}</span>
                        {wrongCount > 0 && (
                          <Badge tone={wrongCount >= 2 ? "incorrect" : "outline"} className="shrink-0 tabular-nums">
                            錯 {wrongCount} 次
                          </Badge>
                        )}
                        {date && (
                          <span className="hidden shrink-0 text-meta text-ink-muted tabular-nums sm:inline">
                            {new Date(date).toLocaleDateString("zh-TW", { month: "numeric", day: "numeric" })}
                          </span>
                        )}
                      </button>
                    </div>
                    {isOpen && (
                      <div className="px-1 pt-2">
                        <QuestionCard
                          question={question}
                          mode={source === "mistakes" ? "mistakes" : "practice"}
                          isLoggedIn
                          userId={userId}
                          devMode={devMode}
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
    </div>
  );
}
