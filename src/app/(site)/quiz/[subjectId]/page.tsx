import { notFound, redirect } from "next/navigation";
import { safeDecodeURIComponent } from "@/lib/routes";

/**
 * 舊的「各科出題設定」網址。2026-12-03 起刷題改成一頁(/quiz)選科目，
 * 這裡只負責轉過去並帶上科目，舊書籤、科目頁的「練習」、作答頁的「回到刷題設定」都照常能用。
 */
export default async function QuizSubjectPage(props: PageProps<"/quiz/[subjectId]">) {
  const params = await props.params;
  const subjectId = safeDecodeURIComponent(params.subjectId);
  if (subjectId === null) notFound();
  redirect(`/quiz?subject=${encodeURIComponent(subjectId)}`);
}
