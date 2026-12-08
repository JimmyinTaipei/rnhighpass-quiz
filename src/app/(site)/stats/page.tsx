import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { getAllChapterQuestionCounts, getTopicChapterMap } from "@/lib/data";
import { computeChapterStats } from "@/lib/quiz-utils";
import { requireUser } from "@/lib/auth";
import { dayInputValue, parsePeriod, type DashboardRange } from "@/lib/dashboard";
import { loadDashboard } from "@/lib/dashboard-data";
import { busiestSubject, currentMistakeIds } from "@/lib/notebook";
import { questionCountText } from "@/lib/question-sets";
import { weakArticles } from "@/lib/knowledge/exam";
import { WeakArticles } from "@/components/learn/WeakArticles";
import { subjectGroup } from "@/lib/subject-groups";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, FOCUS, LinkButton, ProgressBar, SectionTitle } from "@/components/ui/primitives";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "做題統計",
  description: "檢視各期間作答題數、正確率趨勢、弱點章節與各科涵蓋率統計",
};

export default async function StatsPage(props: PageProps<"/stats">) {
  await requireUser("/stats");
  const searchParams = await props.searchParams;
  const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const period = parsePeriod({ range: str(searchParams.range), from: str(searchParams.from), to: str(searchParams.to) });
  const range = period.range;
  const requested = typeof searchParams.subject === "string" ? searchParams.subject : null;

  const [{ dashboard, states, questions, chapters, subjects }, totalByChapter] = await Promise.all([
    loadDashboard(period),
    getAllChapterQuestionCounts(),
  ]);
  const topicChapter = await getTopicChapterMap(
    questions.flatMap((q) => (q.topic_id != null ? [q.topic_id] : [])),
  );

  // 題目算在哪一章：走 topics(和涵蓋率分母一致)，沒有 topic 才退回 primary_chapter_id
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const chapterOf = (id: string) => {
    const q = questionById.get(id);
    if (!q) return null;
    return (q.topic_id != null ? topicChapter.get(q.topic_id) : undefined) ?? q.primary_chapter_id;
  };
  const stats = computeChapterStats([...questionById.keys()], states, chapterOf);
  const chapterById = new Map(chapters.map((c) => [c.id, c]));

  // 科目選擇器上的數字 = 該科已作答的題目數
  const answeredBySubject = new Map<string, number>();
  for (const s of stats) {
    const subjectId = chapterById.get(s.chapterId)?.subject_id;
    if (subjectId) answeredBySubject.set(subjectId, (answeredBySubject.get(subjectId) ?? 0) + s.answered);
  }
  const subjectId =
    requested && subjects.some((s) => s.id === requested)
      ? requested
      : busiestSubject(answeredBySubject, subjects);
  const subject = subjects.find((s) => s.id === subjectId);

  const weak = weakArticles(currentMistakeIds(states));

  const statByChapter = new Map(stats.map((s) => [s.chapterId, s]));
  const subjectChapters = chapters
    .filter((c) => c.subject_id === subjectId)
    .sort((a, b) => a.order_index - b.order_index);

  const href = (params: { range?: DashboardRange; subject?: string | null }) => {
    const q = new URLSearchParams();
    const r = params.range ?? range;
    if (r !== "30") q.set("range", r);
    // 自訂期間：換科目時保留起訖日；從其他期間切到「自訂」時預設帶目前期間
    if (r === "custom") {
      q.set("from", dayInputValue(period.from ?? period.to - 29));
      q.set("to", dayInputValue(period.to));
    }
    const s = params.subject === undefined ? subjectId : params.subject;
    if (s) q.set("subject", s);
    const qs = q.toString();
    return qs ? `/stats?${qs}` : "/stats";
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8">
      <Card>
        <PageHeader title="做題統計" className="max-md:sr-only mb-4" />
        {states.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="還沒有作答紀錄"
            action={
              <LinkButton href="/quiz" variant="primary">
                開始刷題
              </LinkButton>
            }
          >
            完成測驗後，這裡會整理你的正確率、弱點章節與每日進度
          </EmptyState>
        ) : (
          <Dashboard data={dashboard} rangeHref={(r) => href({ range: r })} subjectId={subjectId} />
        )}
      </Card>

      {states.length > 0 && weak.length > 0 && (
        <Card>
          <WeakArticles articles={weak} />
        </Card>
      )}

      {states.length > 0 && subjectId && (
        <Card>
          <SectionTitle className="mb-1">各章正確率與涵蓋率</SectionTitle>
          <p className="mb-4 text-meta text-ink-muted">
            正確率以每題最近一次作答為準；涵蓋率 = 已作答題數 / 該章總題數。
          </p>
          <div className="mb-6">
            <SubjectPicker
              subjects={subjects}
              counts={answeredBySubject}
              selected={subjectId}
              hrefFor={(id) => href({ subject: id })}
              pill
            />
          </div>
          <div data-group={subject ? subjectGroup(subject) : undefined} className="flex flex-col gap-1">
            {subjectChapters.map((c) => {
              const s = statByChapter.get(c.id);
              const total = totalByChapter.get(c.id) ?? 0;
              const answered = s?.answered ?? 0;
              const coverage = total === 0 ? 0 : Math.min(100, Math.round((answered / total) * 100));
              return (
                <Link
                  key={c.id}
                  href={`/chapters/${c.id}`}
                  className={cn(
                    "grid min-h-(--tap) grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-btn px-2 py-2 no-underline transition-colors duration-(--dur-fast) hover:bg-hover sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]",
                    FOCUS,
                  )}
                >
                  <span className="truncate text-ui text-ink-strong">
                    {c.chapter_no} {c.title}
                  </span>
                  <div className="col-span-2 row-start-2 flex items-center gap-2 sm:col-span-1 sm:row-start-auto">
                    <ProgressBar
                      value={answered}
                      max={total}
                      label={`${c.chapter_no} ${c.title} 涵蓋率 ${coverage}%`}
                      tone="subject"
                      className="flex-1"
                    />
                    <span className="w-36 shrink-0 text-right text-meta text-ink-muted tabular-nums">
                      已做 {answered.toLocaleString("zh-TW")}／{questionCountText("S2", total)}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "w-12 text-right text-ui font-semibold tabular-nums",
                      !s ? "text-ink-muted" : s.accuracy < 60 ? "text-incorrect-ink" : "text-subj-deep",
                    )}
                  >
                    {s ? `${s.accuracy}%` : "—"}
                  </span>
                </Link>
              );
            })}
          </div>
        </Card>
      )}
    </main>
  );
}
