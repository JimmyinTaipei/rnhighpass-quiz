import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MockExamSession } from "@/components/mock-exam/MockExamSession";
import { getExamPapers, getMockExamPaper } from "@/lib/mock-exam/data";
import { getCurrentUser } from "@/lib/data";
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
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const rawPaper = safeDecodeURIComponent(params.paper);
  const groupId = safeDecodeURIComponent(params.group);
  const paper = rawPaper !== null ? parsePaperSlug(rawPaper) : null;
  if (!paper || !groupId || !isMockGroupId(groupId)) notFound();
  // 主站開放未登入直接作答（存於本機 guest scope，交卷後引導登入儲存）；
  // 已登入者以 userId 區隔本機存檔並於交卷直接記進帳號
  const mockSite = isMockOnly();
  const user = !mockSite ? await getCurrentUser() : null;
  const rawAdopt = searchParams.adopt;
  const adoptNonce =
    typeof rawAdopt === "string" ? rawAdopt : Array.isArray(rawAdopt) ? rawAdopt[0] : undefined;
  const devPreviewParam =
    process.env.NODE_ENV === "development" && searchParams.preview === "1";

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
      adoptNonce={adoptNonce}
      previewMode={devPreviewParam}
    />
  );
}
