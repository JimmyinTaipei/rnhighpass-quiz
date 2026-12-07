import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Flag } from "lucide-react";
import { getQuestionsByIds } from "@/lib/data";
import { weakArticles } from "@/lib/knowledge/exam";
import { WeakArticles } from "@/components/learn/WeakArticles";
import { requireUser } from "@/lib/auth";
import { getDevMode } from "@/lib/dev-mode";
import { busiestSubject, groupByChapter, UNCATEGORIZED } from "@/lib/notebook";
import { idsForSubject, loadNotebookIndex, loadReviewSchedule } from "@/lib/notebook-data";
import { legacyMistakesRedirect } from "@/lib/routes";
import { subjectGroup } from "@/lib/subject-groups";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, FOCUS, LinkButton } from "@/components/ui/primitives";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { NotebookList, type NotebookItem } from "@/components/notebook/NotebookList";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "錯題管理",
  description: "依間隔複習與科目章節整理答錯題目，集中重做並追蹤訂正進度",
};

export default async function MistakesPage(props: PageProps<"/mistakes">) {
  const searchParams = await props.searchParams;
  const legacyTarget = legacyMistakesRedirect("/mistakes", searchParams);
  if (legacyTarget) redirect(legacyTarget);

  const requested = typeof searchParams.subject === "string" ? searchParams.subject : null;
  const user = await requireUser(requested ? `/mistakes?subject=${encodeURIComponent(requested)}` : "/mistakes");

  const [index, devMode, schedule] = await Promise.all([
    loadNotebookIndex("mistakes"),
    getDevMode(),
    loadReviewSchedule(),
  ]);
  const { subjects, countsBySubject } = index;

  // 指定的科目沒有題目時(例如剛答對最後一題)，退回題數最多的科目
  const subjectId =
    requested && (countsBySubject.get(requested) ?? 0) > 0
      ? requested
      : busiestSubject(countsBySubject, subjects);

  const ids = subjectId ? idsForSubject(index, subjectId) : [];
  const questions = await getQuestionsByIds(ids);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const items: NotebookItem[] = ids.flatMap((id) => {
    const question = byId.get(id);
    if (!question) return [];
    return [
      {
        question,
        wrongCount: index.history.get(id)?.wrongCount ?? 0,
        date: index.dateById.get(id) ?? null,
      },
    ];
  });
  const groups = groupByChapter(items, index.chapterById).map((g) => ({
    chapterId: g.chapterId,
    label: g.label,
    items: g.items,
  }));

  const subject = subjects.find((s) => s.id === subjectId);
  const subjectName = subjectId === UNCATEGORIZED ? "未分類" : (subject?.name ?? "");
  const subjectHref = (id: string) => `/mistakes?subject=${encodeURIComponent(id)}`;
  const scopeQuery = subjectId ? `source=mistakes&subject=${encodeURIComponent(subjectId)}` : "";

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8">
      <Card as="div" className="flex-1">
        <PageHeader
          title="錯題管理"
          className="mb-4 [&_h1]:max-md:sr-only"
          actions={
            <LinkButton href="/report" variant="plain" icon={Flag} className="ml-auto">
              我的回報進度
            </LinkButton>
          }
        />

        {schedule.due.length > 0 && (
          <Link
            href="/quiz/review?source=due"
            className={cn(
              "mb-4 flex items-center justify-between gap-3 rounded-card bg-blue-light px-4 py-3 text-ui text-blue-ink transition-colors duration-(--dur-fast) hover:bg-blue-mid",
              FOCUS,
            )}
          >
            <span>
              <span className="font-semibold">今天該複習 {schedule.due.length} 題</span>
              <span className="ml-2 text-meta text-ink">錯題依記憶間隔排程</span>
            </span>
            <span className="shrink-0 font-semibold">開始 →</span>
          </Link>
        )}

        <p className="mb-4 text-meta text-ink-muted">答錯自動收錄，答對後自動移出。</p>

        {!subjectId ? (
          <EmptyState
            icon={CheckCircle2}
            title="目前沒有錯題，繼續保持"
            action={
              <LinkButton href="/quiz" variant="primary">
                去做題
              </LinkButton>
            }
          >
            答錯的題目會自動收錄到這裡，答對後自動移出
          </EmptyState>
        ) : (
          <>
            <WeakArticles articles={weakArticles([...index.dateById.keys()])} />
            <div className="mb-6">
              <SubjectPicker
                subjects={subjects}
                counts={countsBySubject}
                selected={subjectId}
                hrefFor={subjectHref}
              />
            </div>
            <div data-group={subject ? subjectGroup(subject) : undefined}>
              <NotebookList
                key={`mistakes-${subjectId}`}
                source="mistakes"
                subjectName={subjectName}
                groups={groups}
                reviewHref={`/quiz/review?${scopeQuery}`}
                exportHref={`/print/questions?${scopeQuery}`}
                userId={user.id}
                devMode={devMode}
              />
            </div>
          </>
        )}
      </Card>
    </main>
  );
}
