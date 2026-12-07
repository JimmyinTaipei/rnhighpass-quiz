import type { Metadata } from "next";
import { getAllChapterQuestionCounts, getAllChapters, getSubjects } from "@/lib/data";
import { SubjectGrid } from "@/components/subjects/SubjectGrid";
import { ContinueReading } from "@/components/subjects/ContinueReading";

export const metadata: Metadata = {
  title: "科目",
  description: "依護理國考科目與章節瀏覽歷屆考題與考點整理",
  alternates: { canonical: "/subjects" },
};

/**
 * 科目頁。2026-12-04(規格 A＋科目頁改善，方案 A)：點卡片進科目總覽 /subjects/[id]，
 * 不再直接跳上次讀的章；接著讀用最上方的「繼續上次」或總覽頁的「繼續讀」。
 */
export default async function SubjectsPage() {
  const [subjects, chapters, counts] = await Promise.all([getSubjects(), getAllChapters(), getAllChapterQuestionCounts()]);
  const stats: Record<string, { chapters: number; questions: number }> = {};
  for (const c of chapters) {
    const s = (stats[c.subject_id] ??= { chapters: 0, questions: 0 });
    s.chapters++;
    s.questions += counts.get(c.id) ?? 0;
  }
  return (
    <SubjectGrid
      subjects={subjects}
      title="科目"
      hrefFor={(s) => `/subjects/${encodeURIComponent(s.id)}`}
      practiceHrefFor={(s) => `/quiz?subject=${encodeURIComponent(s.id)}`}
      intro={<ContinueReading />}
      stats={stats}
    />
  );
}
