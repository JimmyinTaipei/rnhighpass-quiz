import Link from "next/link";
import { ListChecks } from "lucide-react";
import type { Chapter, Subject } from "@/lib/types";
import { subjectGroup } from "@/lib/subject-groups";
import { MAIN_COUNT_NOTE, questionCountText } from "@/lib/question-sets";
import { buttonClass } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page";
import { SchoolPlanChapterBadge } from "@/components/plan/SchoolPlanMarkers";
import { ContinueSubject } from "./ContinueSubject";
import { ProgressMeter } from "./ProgressMeter";

interface ChapterGridProps {
  subject: Subject;
  chapters: Chapter[];
  /** 章節 id → 主章題數(規格 A 的 S2) */
  questionCounts: Map<number, number>;
}

/**
 * 科目總覽 /subjects/[subjectId](2026-12-04 方案 A)：
 * 標題右側「繼續讀」(淺色)、「前往刷題」，下面整科進度與章節格(每格主章題數＋進度)。
 *
 * 整頁掛 data-group，所以底下的 subj-* class 會統一解析成該科顏色。
 */
export function ChapterGrid({ subject, chapters, questionCounts }: ChapterGridProps) {
  const group = subjectGroup(subject);
  const total = chapters.reduce((sum, c) => sum + (questionCounts.get(c.id) ?? 0), 0);

  return (
    <main data-group={group} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <PageHeader
        subtitle="科目"
        title={<span className="text-subj-deep">{subject.name}</span>}
        // 2026-12-04 使用者：總覽不寫「N 章・主章 N 題」；兩顆鈕放標題同一行右側，「前往刷題」用考科深色底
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
      <ProgressMeter subjectId={subject.id} total={total} label={subject.name} className="mb-6 max-w-md" />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {chapters.map((c) => {
          const count = questionCounts.get(c.id) ?? 0;
          return (
            <Link
              key={c.id}
              href={`/chapters/${c.id}`}
              className="flex flex-col gap-2 rounded-card border border-line bg-card p-4 transition-colors hover:bg-hover active:opacity-70"
            >
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-subj-accent">{c.chapter_no}</span>
                    <SchoolPlanChapterBadge chapterId={c.id} />
                  </span>
                  <span className="block font-medium text-subj-deep">{c.title}</span>
                </span>
                <span
                  className="shrink-0 rounded-full bg-subj-light px-2 py-0.5 text-xs font-medium text-subj-ink tabular-nums"
                  title={questionCountText("S2", count)}
                >
                  {count} 題
                </span>
              </span>
              <ProgressMeter chapterId={c.id} total={count} label={`${c.chapter_no} ${c.title}`} />
            </Link>
          );
        })}
      </div>
    </main>
  );
}
