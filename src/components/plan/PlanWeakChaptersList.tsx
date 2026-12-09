"use client";

import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/primitives";
import {
  PLAN_WEAK_CHAPTER_LIMIT,
  PLAN_WEAK_CHAPTER_MIN_ANSWERED,
  planChapterWrongQuizHref,
  type PlanKind,
  type PlanWeakChapter,
} from "@/lib/plans";
import { subjectGroup } from "@/lib/subject-groups";
import type { Chapter, Subject } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PlanWeakChaptersListProps {
  items: readonly PlanWeakChapter[];
  chapterById: ReadonlyMap<number, Chapter>;
  subjectById: ReadonlyMap<string, Subject>;
  planKind: PlanKind;
  scopeFrom: string | null;
  scopeTo: string | null;
  sittings?: readonly string[];
  /** 國考目標跨多科時顯示科目名；單科學校考試可關閉避免重複 */
  showSubject?: boolean;
  /** 空狀態說明（未給時使用預設文案） */
  emptyMessage?: string;
}

/**
 * 目標頁「章節弱點」清單（A-3）：
 * - 範圍內至少作答 5 題且有錯題的章節，依正確率由低到高；先列前 5 章，其餘按「顯示更多」
 * - 每列提供「讀重點」（考點地圖）與「做錯題」（只出本章範圍內最近一次答錯的題）
 */
export function PlanWeakChaptersList({
  items,
  chapterById,
  subjectById,
  planKind,
  scopeFrom,
  scopeTo,
  sittings,
  showSubject = false,
  emptyMessage = `目前沒有作答滿 ${PLAN_WEAK_CHAPTER_MIN_ANSWERED} 題且有錯題的章節，繼續練習後會自動整理出正確率最低的章節`,
}: PlanWeakChaptersListProps) {
  const [expanded, setExpanded] = useState(false);
  const resolved = items
    .map((item) => {
      const chapter = chapterById.get(item.chapterId);
      if (!chapter) return null;
      const subject = subjectById.get(chapter.subject_id) ?? null;
      return { item, chapter, subject };
    })
    .filter((x): x is { item: PlanWeakChapter; chapter: Chapter; subject: Subject | null } => x !== null);

  if (resolved.length === 0) {
    return <p className="text-meta text-ink-muted">{emptyMessage}</p>;
  }

  const collapsible = resolved.length > PLAN_WEAK_CHAPTER_LIMIT;
  const visible = collapsible && !expanded ? resolved.slice(0, PLAN_WEAK_CHAPTER_LIMIT) : resolved;

  return (
    <>
    <ul className="divide-y divide-line">
      {visible.map(({ item, chapter, subject }) => {
        const group = subject ? subjectGroup(subject) : undefined;
        const wrongQuizHref = planChapterWrongQuizHref(item.chapterId, {
          planKind,
          from: scopeFrom,
          to: scopeTo,
          sittings,
        });
        const mapHref = `/chapters/${item.chapterId}?view=map`;

        return (
          <li
            key={item.chapterId}
            data-group={group}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 py-3 first:pt-0 last:pb-0"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                {showSubject && subject && (
                  <span className="text-meta font-medium text-subj-ink">{subject.name}</span>
                )}
                <span className="text-meta font-medium text-ink-muted tabular-nums">
                  {chapter.chapter_no}
                </span>
                <span className="text-ui font-medium text-ink-strong">{chapter.title}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-meta tabular-nums">
                <span
                  className={cn(
                    "font-semibold",
                    item.accuracy < 60 ? "text-incorrect-ink" : "text-ink-strong",
                  )}
                >
                  正確率 {item.accuracy}%
                </span>
                <span className="text-incorrect-ink">
                  錯 {item.wrongCount.toLocaleString("zh-TW")} 題
                </span>
                <span className="text-ink-muted">
                  已答 {item.answered.toLocaleString("zh-TW")} 題
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <LinkButton href={mapHref} variant="gray" icon={BookOpen}>
                讀重點
              </LinkButton>
              <LinkButton href={wrongQuizHref} variant="soft" icon={RotateCcw}>
                做錯題
              </LinkButton>
            </div>
          </li>
        );
      })}
    </ul>
    {collapsible && (
      <div className="mt-3 flex justify-center">
        <Button
          variant="plain"
          icon={expanded ? ChevronUp : ChevronDown}
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "收合" : `顯示更多（還有 ${resolved.length - PLAN_WEAK_CHAPTER_LIMIT} 章）`}
        </Button>
      </div>
    )}
    </>
  );
}
