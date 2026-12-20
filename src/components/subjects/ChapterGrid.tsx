import Link from "next/link";
import { BookOpen, ListChecks } from "lucide-react";
import type { ChapterTrend } from "@/lib/content";
import type { Chapter, Subject } from "@/lib/types";
import {
  chapterPreviewHref,
  type ChapterReadingAccess,
} from "@/lib/chapter-reading/policy";
import { subjectGroup } from "@/lib/subject-groups";
import { MAIN_COUNT_NOTE, questionCountText } from "@/lib/question-sets";
import { FOCUS, buttonClass } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page";
import { SchoolPlanChapterBadge } from "@/components/plan/SchoolPlanMarkers";
import { ContinueSubject } from "./ContinueSubject";
import { ProgressMeter } from "./ProgressMeter";

interface ChapterGridProps {
  subject: Subject;
  chapters: Chapter[];
  /** 章節 id → 主章題數(規格 A 的 S2) */
  questionCounts: Map<number, number>;
  /** 章節 id → 國考趨勢（A-4：歷年／近 5 年主章題數，來自靜態 meta.json） */
  chapterTrends?: Map<number, ChapterTrend>;
  /** 章節 id → 伺服器端章節閱讀存取判定（F2：僅管理者 DEV 顯示「預看本章」入口） */
  readingAccess?: Map<number, ChapterReadingAccess>;
}

/**
 * 科目總覽 /subjects/[subjectId](2026-12-04 方案 A；A-4 加上各章歷年題數、近 5 年題數、我的作答數與正確率)：
 * 標題右側「繼續讀」(淺色)、「前往刷題」，下面整科進度與章節格。
 *
 * 整頁掛 data-group，所以底下的 subj-* class 會統一解析成該科顏色。
 */
export function ChapterGrid({
  subject,
  chapters,
  questionCounts,
  chapterTrends,
  readingAccess,
}: ChapterGridProps) {
  const group = subjectGroup(subject);
  const total = chapters.reduce((sum, c) => sum + (questionCounts.get(c.id) ?? 0), 0);

  return (
    <main data-group={group} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <PageHeader
        title={<span className="text-subj-deep">{subject.name}</span>}
        // 2026-12-04 使用者：總覽不寫「N 章・主章 N 題」；兩顆鈕放標題同一行右側，「前往刷題」用考科深色底
        splitMobileActions
        actions={
          <>
            {chapters[0] && (
              <ContinueSubject subjectId={subject.id} firstChapter={{ id: chapters[0].id, chapterNo: chapters[0].chapter_no }} />
            )}
            <Link href={`/quiz?subject=${encodeURIComponent(subject.id)}`} className={buttonClass({ variant: "subject", size: "lg" })}>
              <ListChecks size={18} /> 前往刷題
            </Link>
          </>
        }
        meta={MAIN_COUNT_NOTE}
        className="mb-4"
      />
      <ProgressMeter
        subjectId={subject.id}
        total={total}
        label={subject.name}
        showStats
        className="mb-6 max-w-md"
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {chapters.map((c) => {
          const count = questionCounts.get(c.id) ?? 0;
          const trend = chapterTrends?.get(c.id);
          const recent5 = trend?.recent5 ?? null;
          const recentRangeTitle = trend
            ? `${trend.recentYears[0]}–${trend.recentYears[1]} 年本章題目`
            : undefined;
          const canPreview = readingAccess?.get(c.id)?.canShowPreviewEntry ?? false;
          const cardBody = (
            <>
              {/* 左：章號＋學校考試標記＋章名；右上：歷年／近 5 年題數（上下兩行，靠右） */}
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-meta font-medium text-subj-accent tabular-nums">
                      {c.chapter_no}
                    </span>
                    <SchoolPlanChapterBadge chapterId={c.id} />
                  </span>
                  <span className="mt-0.5 block text-ui font-medium text-subj-deep">{c.title}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1 text-meta tabular-nums">
                  <span
                    className="rounded-full bg-subj-light px-2 py-0.5 font-medium whitespace-nowrap text-subj-ink"
                    title={questionCountText("S2", count)}
                  >
                    歷年 {count.toLocaleString("zh-TW")} 題
                  </span>
                  {recent5 !== null && (
                    <span className="whitespace-nowrap text-ink-muted" title={recentRangeTitle}>
                      近 5 年 {recent5.toLocaleString("zh-TW")} 題
                    </span>
                  )}
                </span>
              </span>

              <ProgressMeter
                chapterId={c.id}
                total={count}
                label={`${c.chapter_no} ${c.title}`}
                showStats
              />
            </>
          );

          if (canPreview) {
            return (
              <div
                key={c.id}
                className="relative flex flex-col gap-2.5 rounded-card border border-line bg-card p-4 transition-colors hover:bg-hover"
              >
                <Link
                  href={`/chapters/${c.id}`}
                  className={cn(
                    "flex flex-col gap-2.5 rounded-card no-underline after:absolute after:inset-0 after:rounded-card after:content-['']",
                    FOCUS,
                  )}
                >
                  {cardBody}
                </Link>
                <div className="relative z-10 flex items-center justify-end border-t border-line pt-2">
                  <Link
                    href={chapterPreviewHref(c.id)}
                    className={buttonClass({ variant: "soft", size: "md" })}
                    title="管理者 DEV 預看本章閱讀稿（不記錄任何操作）"
                  >
                    <BookOpen size={14} aria-hidden /> 預看本章
                  </Link>
                </div>
              </div>
            );
          }

          return (
            <Link
              key={c.id}
              href={`/chapters/${c.id}`}
              className="flex flex-col gap-2.5 rounded-card border border-line bg-card p-4 transition-colors hover:bg-hover active:opacity-70"
            >
              {cardBody}
            </Link>
          );
        })}
      </div>
    </main>
  );
}
