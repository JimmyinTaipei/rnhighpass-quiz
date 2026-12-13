import type { Metadata } from "next";
import { TrendingUp } from "lucide-react";
import { getAllChapterQuestionCounts, getAllChapters, getSubjects } from "@/lib/data";
import { SubjectGrid } from "@/components/subjects/SubjectGrid";
import { ContinueReading } from "@/components/subjects/ContinueReading";
import { LinkButton } from "@/components/ui/primitives";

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
  const questionTotals: Record<string, number> = {};
  for (const c of chapters) {
    questionTotals[c.subject_id] = (questionTotals[c.subject_id] ?? 0) + (counts.get(c.id) ?? 0);
  }
  return (
    <SubjectGrid
      subjects={subjects}
      title="科目"
      hrefFor={(s) => `/subjects/${encodeURIComponent(s.id)}`}
      practiceHrefFor={(s) => `/quiz?subject=${encodeURIComponent(s.id)}`}
      headerAction={
        <LinkButton href="/exams/trends" variant="soft" icon={TrendingUp}>
          看全部章節趨勢
        </LinkButton>
      }
      intro={<ContinueReading />}
      questionTotals={questionTotals}
    />
  );
}
