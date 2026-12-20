import { DemoNotes } from "@/components/notes/DemoNotes";
import { notFound } from "next/navigation";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { ResumableQuizLoader } from "@/components/quiz/ResumableQuizLoader";
import {
  getChapter,
  getQuestionsByTopicIds,
  getSubject,
  getTopics,
} from "@/lib/data";
import { knowledgeForQuestions } from "@/lib/knowledge/exam";
import { buildChapterResumeScopeKey } from "@/lib/quiz-resume";

/**
 * 開發用作答頁預覽：/dev/quiz?chapter=411(&topic=<id>)
 *
 * 只在 next dev 存在，上線版本一律 404。用真實題目載入同一個 ChapterQuizRunner，
 * 但固定 isLoggedIn={false}：runner 未登入時不寫作答狀態，所以不用登入、
 * 也不會動到任何人的作答紀錄。給截圖與改 UI 時檢查作答頁用(docs/網站/UI/設計規範.md)。
 */
export default async function DevQuizPreviewPage(props: PageProps<"/dev/quiz">) {
  if (process.env.NODE_ENV !== "development") notFound();

  const searchParams = await props.searchParams;
  const chapterIdNum = Number(typeof searchParams.chapter === "string" ? searchParams.chapter : 411);
  const topicParam = typeof searchParams.topic === "string" ? Number(searchParams.topic) : null;
  const previewParam = searchParams.preview === "1";
  // ?demo-login=1：假裝已登入（只為了在預覽頁看「不確定」按鈕與小標；沒有真的 session，離開時的寫入會被伺服器拒絕）
  const demoLogin = searchParams["demo-login"] === "1";
  // ?q=N：從第 N 題開始；?resume=<roundId>：同組續答開發預覽（搭配 ?demo-login=1）
  const startQ = typeof searchParams.q === "string" ? Number(searchParams.q) : NaN;
  const initialIndex = Number.isInteger(startQ) && startQ >= 1 ? startQ - 1 : 0;
  const resumeParam = typeof searchParams.resume === "string" ? searchParams.resume.trim() : "";
  if (!Number.isInteger(chapterIdNum)) notFound();

  const chapter = await getChapter(chapterIdNum);
  if (!chapter) notFound();

  const [subject, topics] = await Promise.all([
    getSubject(chapter.subject_id),
    getTopics(chapterIdNum),
  ]);

  // 題目範圍與排序比照 chapters/[chapterId]/quiz
  const scopeTopic = topicParam ? topics.find((t) => t.id === topicParam) : undefined;
  const scopeTopics = scopeTopic
    ? topics.filter((t) => t.id === scopeTopic.id || t.parent_topic_id === scopeTopic.id)
    : topics;
  const questions = await getQuestionsByTopicIds(scopeTopics.map((t) => t.id));
  const byTopic = new Map<number, typeof questions>();
  for (const q of questions) {
    if (q.topic_id == null) continue;
    const list = byTopic.get(q.topic_id) ?? [];
    list.push(q);
    byTopic.set(q.topic_id, list);
  }
  const orderedQuestions = scopeTopics.flatMap((t) => byTopic.get(t.id) ?? []);

  if (orderedQuestions.length === 0) notFound();

  const devBaseHref = `/dev/quiz?chapter=${chapterIdNum}${topicParam ? `&topic=${topicParam}` : ""}${demoLogin ? "&demo-login=1" : ""}`;
  const devLabel = `${subject?.name ?? ""} ${chapter.chapter_no} ${
    scopeTopic ? scopeTopic.heading_text : chapter.title
  }`.trim();
  const devResumeSession = demoLogin
    ? {
        kind: "chapter" as const,
        label: devLabel,
        baseHref: devBaseHref,
        scopeKey: buildChapterResumeScopeKey({
          chapterId: chapter.id,
          topicId: scopeTopic?.id ?? null,
          withCross: false,
          unansweredOnly: false,
          wrongOnly: false,
          from: null,
          to: null,
        }),
      }
    : undefined;

  const content = (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <p className="mb-3 rounded-btn bg-warning-bg px-3 py-2 text-meta text-warning-ink">
        開發用預覽：不登入、不記錄作答
      </p>
      {resumeParam && devResumeSession ? (
        <ResumableQuizLoader
          resumeId={resumeParam}
          userId="dev-demo"
          resumeSession={devResumeSession}
          resumePool={orderedQuestions}
          resumeKnowledge={knowledgeForQuestions(orderedQuestions.map((q) => q.id))}
          scopeLabel={`${subject?.name ?? ""} / ${chapter.chapter_no} ${chapter.title}${
            scopeTopic ? ` / ${scopeTopic.heading_text}` : ""
          }`}
          reviewHref={`/chapters/${chapter.id}${scopeTopic ? `?view=quiz#topic-${scopeTopic.id}` : ""}`}
          reviewLabel="回到本章"
        />
      ) : (
        <ChapterQuizRunner
          scopeLabel={`${subject?.name ?? ""} / ${chapter.chapter_no} ${chapter.title}${
            scopeTopic ? ` / ${scopeTopic.heading_text}` : ""
          }`}
          questions={orderedQuestions}
          knowledgeByQuestion={knowledgeForQuestions(orderedQuestions.map((q) => q.id))}
          isLoggedIn={demoLogin}
          userId={demoLogin ? "dev-demo" : undefined}
          previewMode={previewParam}
          reviewHref={`/chapters/${chapter.id}${scopeTopic ? `?view=quiz#topic-${scopeTopic.id}` : ""}`}
          reviewLabel="回到本章"
          initialIndex={initialIndex}
          resumeSession={devResumeSession}
        />
      )}
    </main>
  );
  return searchParams.notes === "1" ? <DemoNotes state="quiz">{content}</DemoNotes> : content;
}
