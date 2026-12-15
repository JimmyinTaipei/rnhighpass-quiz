import { UnsureCounts, UnsureLabel, UnsureSubjects } from "@/components/notebook/UnsureCounts";
import { ChapterQuizRunner } from "@/components/quiz/ChapterQuizRunner";
import { reviewFilter } from "@/lib/notebook";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WeakArticles } from "@/components/learn/WeakArticles";
import { NotebookList, type NotebookGroup } from "@/components/notebook/NotebookList";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { Tabs } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import { Card, FOCUS } from "@/components/ui/primitives";
import {
  MARK_CONCEPT,
  MARK_FORGOT,
  MARK_MISREAD,
  MARK_UNSURE,
  parseMistakeReasonFilter,
} from "@/lib/answer-marks";
import { getAllChapters, getQuestionsByTopicIds, getSubjects, getTopics } from "@/lib/data";
import { subjectGroup } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "錯題管理" };

/**
 * 開發用錯題管理預覽：/dev/mistakes（支援 ?tab=unsure）
 * 只在 next dev 存在，上線一律 404。正式 /mistakes 要登入，這裡用靜態考題組出範例錯題管理頁，
 * 供淺色／深色模式檢查與截圖用，不查個人資料表。
 */
export default async function DevMistakesPreviewPage(props: {
  searchParams: Promise<{ tab?: string; reason?: string; min?: string; redo?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();

  const sp = await props.searchParams;
  const activeTab = sp.tab === "unsure" ? "unsure" : "mistakes";

  const [subjects, chapters] = await Promise.all([getSubjects(), getAllChapters()]);
  const subject = subjects.find((s) => s.id === "07_內外") ?? subjects[0];
  const msChapters = chapters
    .filter((c) => c.subject_id === subject.id)
    .sort((a, b) => a.order_index - b.order_index)
    .slice(0, 2);

  const sampleMarks = [MARK_CONCEPT, MARK_FORGOT | MARK_MISREAD, 0];
  const groups: NotebookGroup[] = [];
  for (const ch of msChapters) {
    const topics = await getTopics(ch.id);
    const qs = (await getQuestionsByTopicIds(topics.slice(0, 2).map((t) => t.id))).slice(0, 3);
    if (qs.length > 0) {
      groups.push({
        chapterId: ch.id,
        label: `${ch.chapter_no} ${ch.title}`,
        items: qs.map((q, idx) => ({
          question: q,
          wrongCount: activeTab === "unsure" ? 0 : idx === 0 ? 3 : idx === 1 ? 2 : 1,
          date: `2026-12-0${6 - idx}T08:00:00Z`,
          marks: activeTab === "unsure" ? MARK_UNSURE : sampleMarks[idx % sampleMarks.length],
          lastOption: idx === 2 ? "" : "B",
        })),
      });
    }
  }

  if (activeTab === "mistakes" && sp.redo === "1") {
    const matches = reviewFilter(sp);
    const questions = groups.flatMap(group => group.items)
      .filter(item => matches(item.marks ?? 0, item.wrongCount))
      .map(item => item.question);
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <ChapterQuizRunner
          scopeLabel={`重做錯題 / ${subject.name}・${questions.length} 題`}
          questions={questions}
          isLoggedIn={false}
          mode="mistakes"
          reviewHref="/dev/mistakes"
        />
      </main>
    );
  }

  const sampleCount = groups.reduce((sum, group) => sum + group.items.length, 0);
  const countsBySubject = new Map<string, number>(
    subjects.map((s) => [s.id, s.id === subject.id ? sampleCount : 0]),
  );

  const demoWeakArticles = [
    { slug: "arrhythmias", title: "心律不整", wrong: 4, total: 24 },
    { slug: "heart-failure", title: "心衰竭", wrong: 3, total: 31 },
  ];

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader
          title="錯題管理"
          className="mb-4 [&_h1]:max-md:sr-only"
        />

        <Link
          href="/dev/quiz?chapter=412"
          className={cn(
            "mb-4 flex items-center justify-between gap-3 rounded-card bg-blue-light px-4 py-3 text-ui text-blue-ink transition-colors duration-(--dur-fast) hover:bg-blue-mid",
            FOCUS,
          )}
        >
          <span>
            <span className="font-semibold">今天該複習 8 題</span>
            <span className="ml-2 text-meta text-ink">錯題與不確定題依記憶間隔排程</span>
          </span>
          <span className="shrink-0 font-semibold">開始 →</span>
        </Link>

        <UnsureCounts key={activeTab}>
          <Tabs
            label="錯題管理分類"
            idPrefix="dev-mistakes-tab"
            value={activeTab}
            className="mb-5"
            tabs={[
              { value: "mistakes", href: "/dev/mistakes", label: `錯題（${sampleCount}）` },
              { value: "unsure", href: "/dev/mistakes?tab=unsure", label: <UnsureLabel total={sampleCount} /> },
            ]}
          />

          <div role="tabpanel" aria-labelledby={`dev-mistakes-tab-${activeTab}`}>
            {activeTab === "mistakes" && <WeakArticles articles={demoWeakArticles} />}
            <div className="mb-6">
              {activeTab === "unsure" ? (
                <UnsureSubjects subjects={subjects} counts={countsBySubject} selected={subject.id} preview />
              ) : (
                <SubjectPicker
                  subjects={subjects}
                  counts={countsBySubject}
                  selected={subject.id}
                  hrefFor={() => "/dev/mistakes"}
                  responsive
                />
              )}
            </div>
            <div data-group={subjectGroup(subject)}>
              <NotebookList
                key={`dev-${activeTab}`}
                source={activeTab}
                subjectName={subject.name}
                groups={groups}
                reviewHref="/dev/mistakes?redo=1"
                exportHref="/print/questions?source=chapter&chapter=412"
                devMode={false}
                readOnlyMarks
                initialReason={activeTab === "mistakes" ? parseMistakeReasonFilter(sp.reason) : "all"}
                initialMinWrong={activeTab === "mistakes" && sp.min === "2" ? 2 : 0}
              />
            </div>
          </div>
        </UnsureCounts>
      </Card>
    </main>
  );
}
