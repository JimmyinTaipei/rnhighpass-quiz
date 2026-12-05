import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapters, getQuestionCountsByChapter, getSubject } from "@/lib/data";
import { ChapterGrid } from "@/components/subjects/ChapterGrid";

export async function generateMetadata(props: PageProps<"/subjects/[subjectId]">): Promise<Metadata> {
  const { subjectId } = await props.params;
  const subject = await getSubject(decodeURIComponent(subjectId));
  if (!subject) return { title: "科目" };
  return {
    title: subject.name,
    description: `${subject.name}各章節護理國考題目與考點整理`,
  };
}

/**
 * 科目總覽(2026-12-04 方案 A)。原本這裡轉址到第一章，現在是章節格＋進度；
 * 科目頁的卡片、章節頁麵包屑的科名都連到這裡。
 */
export default async function SubjectPage(props: PageProps<"/subjects/[subjectId]">) {
  const params = await props.params;
  // App Router 不會自動 decode 動態路由參數，科目 ID 含中文字，要手動解碼才能查資料庫
  const subjectId = decodeURIComponent(params.subjectId);
  const subject = await getSubject(subjectId);
  if (!subject) notFound();

  const chapters = await getChapters(subjectId);
  if (chapters.length === 0) notFound();
  const counts = await getQuestionCountsByChapter(chapters.map((c) => c.id));

  return <ChapterGrid subject={subject} chapters={chapters} questionCounts={counts} />;
}
