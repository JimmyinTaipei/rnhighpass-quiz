import { AnswersRefreshOnMount } from "@/components/plan/AnswersRefreshOnMount";
import { BarChart3 } from "lucide-react";
import { getCurrentUser, getAllChapterQuestionCounts, getTopicChapterMap } from "@/lib/data";
import { computeChapterStats } from "@/lib/quiz-utils";
import { LoginRequired } from "@/components/auth/LoginRequired";
import { dayInputValue, parsePeriod, type DashboardRange } from "@/lib/dashboard";
import { loadDashboard } from "@/lib/dashboard-data";
import { busiestSubject, subjectIdOf } from "@/lib/notebook";
import { questionCountText } from "@/lib/question-sets";
import { subjectGroup } from "@/lib/subject-groups";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton, SectionTitle } from "@/components/ui/primitives";
import { ChapterAccuracyList } from "@/components/dashboard/ChapterAccuracyList";
import { Dashboard, STATS_ANCHOR_CLASS, STATS_SECTION_IDS } from "@/components/dashboard/Dashboard";
import { StatsToc, type StatsTocItem } from "@/components/dashboard/StatsToc";
import { MistakeReasonsCard } from "@/components/dashboard/MistakeReasonsCard";
import { computeMistakeReasons } from "@/lib/stats-marks";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";

export const metadata = {
  title: "做題統計",
  description: "檢視各期間作答題數、正確率趨勢、弱點章節與各科涵蓋率統計",
};

export default async function StatsPage(props: PageProps<"/stats">) {
  const user = await getCurrentUser();
  if (!user) return <LoginRequired title="做題統計" />;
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

  const subjectOrder = [...subjects].sort((a, b) => a.order_index - b.order_index).map((s) => s.id);
  const reasons = computeMistakeReasons(
    states,
    (id) => {
      const q = questionById.get(id);
      return q ? subjectIdOf(q, chapterById) : null;
    },
    subjectOrder,
  );
  const subjectNames = new Map(subjects.map((s) => [s.id, s.name]));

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

  // 目錄只列這次實際有出現的區塊（無資料時不渲染目錄）
  const dailyLabel =
    dashboard.range === "all"
      ? `${dashboard.dailyUnit === "week" ? "每週" : "每日"}作答`
      : `${dashboard.range === "custom" ? `${dashboard.periodLabel} ` : dashboard.periodLabel}每日作答`;
  const tocItems: StatsTocItem[] =
    states.length === 0
      ? []
      : [
          { id: STATS_SECTION_IDS.overview, label: "統計總覽" },
          { id: STATS_SECTION_IDS.seconds, label: "作答秒數" },
          { id: STATS_SECTION_IDS.daily, label: dailyLabel },
          { id: STATS_SECTION_IDS.weakChapters, label: "弱點章節" },
          { id: STATS_SECTION_IDS.weakTags, label: "弱點標籤" },
          { id: STATS_SECTION_IDS.subjectMistakes, label: "各科目前錯題" },
          ...(reasons.total > 0 ? [{ id: STATS_SECTION_IDS.reasons, label: "錯在哪" }] : []),
          ...(subjectId ? [{ id: STATS_SECTION_IDS.chapters, label: "各章正確率" }] : []),
        ];

  if (states.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8">
        {/* 批次 32b #5：從做題頁離開回來時，作答寫入完成後重抓最新數字 */}
        <AnswersRefreshOnMount />
        <Card>
          <PageHeader title="做題統計" className="mb-4" />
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
        </Card>
      </main>
    );
  }

  return (
    <div className="@container flex w-full flex-1 flex-col">
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 pt-6 pb-24 md:pt-8 lg:pb-8 lg:@3xl:grid-cols-[240px_minmax(0,1fr)] lg:@6xl:max-w-none lg:@6xl:grid-cols-[minmax(240px,1fr)_minmax(0,54rem)_minmax(0,1fr)]">
        <StatsToc items={tocItems} />
        <main className="flex min-w-0 flex-col gap-6 lg:@3xl:col-start-2">
        {/* 批次 32b #5：從做題頁離開回來時，作答寫入完成後重抓最新數字 */}
        <AnswersRefreshOnMount>
          <Dashboard
            data={dashboard}
            rangeHref={(r) => href({ range: r })}
            subjectId={subjectId}
            header={<PageHeader hideBack title="做題統計" className="mb-4" />}
          />
        </AnswersRefreshOnMount>

        {reasons.total > 0 && (
          <Card id={STATS_SECTION_IDS.reasons} className={STATS_ANCHOR_CLASS}>
            <MistakeReasonsCard data={reasons} subjectNames={subjectNames} />
          </Card>
        )}

        {subjectId && (
          <Card id={STATS_SECTION_IDS.chapters} className={STATS_ANCHOR_CLASS}>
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
                responsive
              />
            </div>
            <div data-group={subject ? subjectGroup(subject) : undefined}>
              <ChapterAccuracyList
                rows={subjectChapters.map((c) => {
                  const s = statByChapter.get(c.id);
                  const total = totalByChapter.get(c.id) ?? 0;
                  const answered = s?.answered ?? 0;
                  return {
                    id: c.id,
                    label: `${c.chapter_no} ${c.title}`,
                    href: `/chapters/${c.id}`,
                    answered,
                    total,
                    accuracy: s ? s.accuracy : null,
                    progressText: `已做 ${answered.toLocaleString("zh-TW")}／${questionCountText("S2", total)}`,
                  };
                })}
              />
            </div>
          </Card>
        )}
      </main>
      </div>
    </div>
  );
}
