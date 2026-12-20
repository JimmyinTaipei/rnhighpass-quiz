import Link from "next/link";
import { BookOpen, LayoutGrid, ListChecks } from "lucide-react";
import type { Chapter, Subject } from "@/lib/types";
import {
  chapterPreviewHref,
  type ChapterReadingAccess,
} from "@/lib/chapter-reading/policy";
import { subjectGroup } from "@/lib/subject-groups";
import {
  MAIN_COUNT_NOTE,
  chapterCardCountText,
  questionCountText,
} from "@/lib/question-sets";
import { buttonClass } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page";
import { SchoolPlanChapterBadge } from "@/components/plan/SchoolPlanMarkers";
import { ContinueSubject } from "./ContinueSubject";
import { ChapterAnsweredCount, ProgressMeter } from "./ProgressMeter";

interface ChapterGridProps {
  subject: Subject;
  chapters: Chapter[];
  /** 章節 id → 主章題數（規格 A 的 S2） */
  questionCounts: Map<number, number>;
  /** 章節 id → 伺服器端章節閱讀存取判定（已放行或管理者 DEV 有預覽稿時啟用「讀本章」） */
  readingAccess?: Map<number, ChapterReadingAccess>;
}

/**
 * 科目總覽 /subjects/[subjectId]（R4 版型）：
 * - 第一行：章號＋章名（左）、學校考試標記（右，有目標時）
 * - 第二行：本章題數（左）、已答題數（右，有資料時）
 * - 第三行：左「讀本章」（未放行顯示「看考點」）、右「看考題」，手機與電腦維持相同左右順序
 * - 整張卡以左鈕作為延伸連結（stretched link，點空白處與章名皆＝讀本章／看考點），右鈕以 relative z-10 獨立可點，
 *   不巢狀 <a>，鍵盤 Tab 順序為「讀本章（或看考點）→ 看考題」，讀屏只念一次章名。
 *
 * 整頁掛 data-group，底下的 subj-* class 會統一解析成該科顏色。
 */
export function ChapterGrid({
  subject,
  chapters,
  questionCounts,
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
          const access = readingAccess?.get(c.id);
          const isPublicReading = access?.publicAvailable ?? false;
          const isDevPreviewReading = !isPublicReading && (access?.hasPreviewArtifact ?? false);
          const hasReading = isPublicReading || isDevPreviewReading;

          const readLabel = hasReading ? "讀本章" : "看考點";
          const readHref = isDevPreviewReading ? chapterPreviewHref(c.id) : `/chapters/${c.id}`;
          const quizHref = `/chapters/${c.id}?view=quiz`;
          const headingId = `chapter-card-title-${c.id}`;
          const ReadIcon = hasReading ? BookOpen : LayoutGrid;
          const primaryLinkClass = buttonClass({
            variant: hasReading ? "soft" : "gray",
            size: "md",
            className: "static after:inset-0 after:rounded-card",
          });

          return (
            <article
              key={c.id}
              aria-labelledby={headingId}
              data-chapter-card={c.id}
              data-reading-ready={hasReading ? "true" : "false"}
              className="relative isolate flex flex-col gap-2.5 rounded-card border border-line bg-card p-4 transition-colors duration-(--dur-fast) hover:bg-hover"
            >
              {/* 第一行：章號＋章名（左）、考試標記（右，有學校目標時） */}
              <div className="flex items-start justify-between gap-2">
                <h2 id={headingId} className="flex min-w-0 flex-1 items-baseline gap-2">
                  <span className="shrink-0 text-meta font-semibold text-subj-accent tabular-nums">
                    {c.chapter_no}
                  </span>
                  <span className="min-w-0 text-ui font-semibold text-ink-strong">
                    {c.title}
                  </span>
                </h2>
                <SchoolPlanChapterBadge chapterId={c.id} />
              </div>

              {/* 第二行：本章題數（左）、已答題數（右，有資料時） */}
              <div className="flex items-baseline justify-between gap-2 text-meta text-ink-muted tabular-nums">
                <span title={questionCountText("S2", count)}>
                  {chapterCardCountText(count)}
                </span>
                <ChapterAnsweredCount chapterId={c.id} total={count} />
              </div>

              {/* 第三行：左「讀本章」（未放行改「看考點」）、右「看考題」，手機與電腦固定左右順序 */}
              <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
                {isDevPreviewReading ? (
                  <a
                    href={readHref}
                    aria-describedby={headingId}
                    className={primaryLinkClass}
                  >
                    <ReadIcon size={14} aria-hidden />
                    {readLabel}
                  </a>
                ) : (
                  <Link
                    href={readHref}
                    aria-describedby={headingId}
                    className={primaryLinkClass}
                  >
                    <ReadIcon size={14} aria-hidden />
                    {readLabel}
                  </Link>
                )}

                <Link
                  href={quizHref}
                  aria-describedby={headingId}
                  className={buttonClass({
                    variant: "gray",
                    size: "md",
                    className: "z-10",
                  })}
                >
                  <ListChecks size={14} aria-hidden />
                  看考題
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
