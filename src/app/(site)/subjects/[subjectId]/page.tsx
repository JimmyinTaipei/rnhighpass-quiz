import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getChapters,
  getChapterTrendsByIds,
  getQuestionCountsByChapter,
  getSubject,
} from "@/lib/data";
import { ChapterGrid } from "@/components/subjects/ChapterGrid";
import { getChapterReadingAccessMap } from "@/lib/chapter-reading/access";
import { safeDecodeURIComponent } from "@/lib/routes";

export async function generateMetadata(props: PageProps<"/subjects/[subjectId]">): Promise<Metadata> {
  const { subjectId } = await props.params;
  const decodedId = safeDecodeURIComponent(subjectId);
  if (decodedId === null) notFound();
  const [subject, chapters] = await Promise.all([
    getSubject(decodedId),
    getChapters(decodedId),
  ]);
  if (!subject || chapters.length === 0) notFound();
  return {
    title: subject.name,
    description: `${subject.name}各章節護理國考題目與考點整理`,
    alternates: { canonical: `/subjects/${encodeURIComponent(subject.id)}` },
  };
}

/**
 * 科目總覽(2026-12-04 方案 A；A-4 補各章節歷年／近 5 年題數與作答正確率)。
 * 科目頁的卡片、章節頁麵包屑的科名都連到這裡。
 */
export default async function SubjectPage(props: PageProps<"/subjects/[subjectId]">) {
  const params = await props.params;
  // App Router 不會自動 decode 動態路由參數，科目 ID 含中文字，要手動解碼才能查資料庫
  const subjectId = safeDecodeURIComponent(params.subjectId);
  if (subjectId === null) notFound();
  const subject = await getSubject(subjectId);
  if (!subject) notFound();

  const chapters = await getChapters(subjectId);
  if (chapters.length === 0) notFound();
  const chapterIds = chapters.map((c) => c.id);
  const [counts, chapterTrends, readingAccess] = await Promise.all([
    getQuestionCountsByChapter(chapterIds),
    getChapterTrendsByIds(chapterIds),
    getChapterReadingAccessMap(chapterIds),
  ]);

  return (
    <ChapterGrid
      subject={subject}
      chapters={chapters}
      questionCounts={counts}
      chapterTrends={chapterTrends}
      readingAccess={readingAccess}
    />
  );
}
