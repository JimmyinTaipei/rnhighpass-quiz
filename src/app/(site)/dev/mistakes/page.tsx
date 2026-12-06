import Link from "next/link";
import { notFound } from "next/navigation";
import { Flag } from "lucide-react";
import { WeakArticles } from "@/components/learn/WeakArticles";
import { NotebookList, type NotebookGroup } from "@/components/notebook/NotebookList";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { Tabs } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import { Card, FOCUS, LinkButton } from "@/components/ui/primitives";
import { getAllChapters, getQuestionsByTopicIds, getSubjects, getTopics } from "@/lib/data";
import { subjectGroup } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

/**
 * 開發用我的題本預覽：/dev/mistakes
 * 只在 next dev 存在，上線一律 404。正式 /mistakes 要登入，這裡用靜態考題組出範例錯題本，
 * 供淺色／深色模式檢查與截圖用，不查個人資料表。
 */
export default async function DevMistakesPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  const [subjects, chapters] = await Promise.all([getSubjects(), getAllChapters()]);
  const subject = subjects.find((s) => s.id === "07_內外") ?? subjects[0];
  const msChapters = chapters
    .filter((c) => c.subject_id === subject.id)
    .sort((a, b) => a.order_index - b.order_index)
    .slice(0, 2);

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
          wrongCount: idx === 0 ? 3 : idx === 1 ? 2 : 1,
          date: `2026-12-0${6 - idx}T08:00:00Z`,
        })),
      });
    }
  }

  const countsBySubject = new Map<string, number>(
    subjects.map((s, i) => [s.id, s.id === subject.id ? 6 : Math.max(0, 5 - i)]),
  );

  const demoWeakArticles = [
    { slug: "arrhythmias", title: "心律不整", wrong: 4, total: 24 },
    { slug: "heart-failure", title: "心衰竭", wrong: 3, total: 31 },
  ];

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader
          title="我的題本"
          className="mb-4 [&_h1]:max-md:sr-only"
          actions={
            <LinkButton href="/report" variant="plain" icon={Flag} className="ml-auto">
              我的回報進度
            </LinkButton>
          }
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
            <span className="ml-2 text-meta text-ink">錯題與收藏依記憶間隔排程</span>
          </span>
          <span className="shrink-0 font-semibold">開始 →</span>
        </Link>

        <Tabs
          label="題本分頁"
          idPrefix="dev-notebook-tab"
          value="mistakes"
          className="mb-4"
          tabs={[
            { value: "mistakes", href: "/dev/mistakes", label: <>錯題 <span className="ml-1 text-meta font-normal tabular-nums">18</span></> },
            { value: "favorites", href: "/dev/mistakes", label: <>收藏 <span className="ml-1 text-meta font-normal tabular-nums">12</span></> },
            { value: "knowledge", href: "/dev/mistakes", label: <>知識頁 <span className="ml-1 text-meta font-normal tabular-nums">5</span></> },
            { value: "tables", href: "/dev/mistakes", label: <>表格 <span className="ml-1 text-meta font-normal tabular-nums">4</span></> },
          ]}
        />

        <div role="tabpanel" aria-labelledby="dev-notebook-tab-mistakes">
          <p className="mb-4 text-meta text-ink-muted">答錯自動收錄，答對後自動移出。</p>
          <WeakArticles articles={demoWeakArticles} />
          <div className="mb-6">
            <SubjectPicker
              subjects={subjects}
              counts={countsBySubject}
              selected={subject.id}
              hrefFor={() => "/dev/mistakes"}
            />
          </div>
          <div data-group={subjectGroup(subject)}>
            <NotebookList
              source="mistakes"
              subjectName={subject.name}
              groups={groups}
              reviewHref="/dev/quiz?chapter=412"
              exportHref="/print/questions?source=chapter&chapter=412"
              devMode={false}
            />
          </div>
        </div>
      </Card>
    </main>
  );
}
