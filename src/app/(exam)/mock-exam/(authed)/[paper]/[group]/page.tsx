import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MockExamSession } from "@/components/mock-exam/MockExamSession";
import { getExamPapers, getMockExamPaper } from "@/lib/mock-exam/data";
import { requireUser } from "@/lib/auth";
import { safeDecodeURIComponent } from "@/lib/routes";
import { isMockOnly } from "@/lib/site-mode";
import {
  GROUP_FULL_NAMES,
  examTitle,
  formatSitting,
  isMockGroupId,
  paperSlug,
  parsePaperSlug,
} from "@/lib/mock-exam/labels";

export async function generateMetadata(
  props: PageProps<"/mock-exam/[paper]/[group]">,
): Promise<Metadata> {
  const params = await props.params;
  const rawPaper = safeDecodeURIComponent(params.paper);
  const groupId = safeDecodeURIComponent(params.group);
  const paper = rawPaper !== null ? parsePaperSlug(rawPaper) : null;
  if (!paper || !groupId || !isMockGroupId(groupId)) notFound();

  const papers = await getExamPapers();
  const exists = papers.some(
    (p) =>
      p.sitting === paper.sitting &&
      p.isMakeup === paper.isMakeup &&
      p.groupId === groupId &&
      p.questionCount > 0,
  );
  if (!exists) notFound();

  const label = `${formatSitting(paper.sitting, paper.isMakeup)} ${GROUP_FULL_NAMES[groupId]}`;
  return {
    title: `${label}｜國考模擬`,
    description: `${label}護理師國考電腦模擬測驗`,
  };
}

export default async function MockExamPaperPage(props: PageProps<"/mock-exam/[paper]/[group]">) {
  const params = await props.params;
  const rawPaper = safeDecodeURIComponent(params.paper);
  const groupId = safeDecodeURIComponent(params.group);
  const paper = rawPaper !== null ? parsePaperSlug(rawPaper) : null;
  if (!paper || !groupId || !isMockGroupId(groupId)) notFound();
  // 主站(歷年考題模擬)要用網站帳號登入，交卷時才能記錄；同時用 userId 區隔本機存檔，避免共用電腦互相交卷
  const mockSite = isMockOnly();
  const user = !mockSite ? await requireUser(`/mock-exam/${params.paper}/${params.group}`) : null;

  const questions = await getMockExamPaper(paper, groupId);
  if (questions.length === 0) notFound();

  return (
    <MockExamSession
      paperSlug={paperSlug(paper)}
      groupId={groupId}
      title={examTitle(paper.sitting, paper.isMakeup)}
      subjectName={GROUP_FULL_NAMES[groupId]}
      questions={questions}
      simplified={!mockSite}
      userId={user?.id}
    />
  );
}
