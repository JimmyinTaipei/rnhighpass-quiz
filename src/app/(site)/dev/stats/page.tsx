import { notFound } from "next/navigation";
import { ChapterAccuracyList } from "@/components/dashboard/ChapterAccuracyList";
import { Dashboard, STATS_ANCHOR_CLASS, STATS_SECTION_IDS } from "@/components/dashboard/Dashboard";
import { StatsToc, type StatsTocItem } from "@/components/dashboard/StatsToc";
import { MistakeReasonsCard } from "@/components/dashboard/MistakeReasonsCard";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { PageHeader } from "@/components/ui/page";
import { Card, SectionTitle } from "@/components/ui/primitives";
import {
  MARK_CONCEPT,
  MARK_FORGOT,
  MARK_MISREAD,
  MARK_SLIP,
  MARK_UNREAD,
} from "@/lib/answer-marks";
import type { QuestionState, UserActivity } from "@/lib/answer-state";
import { parsePeriod, type DashboardData } from "@/lib/dashboard";
import { computeAnswerSeconds, computeMistakeReasons } from "@/lib/stats-marks";
import { taipeiDay } from "@/lib/spaced-review";
import { getAllChapterQuestionCounts, getAllChapters, getSubjects } from "@/lib/data";
import { questionCountText } from "@/lib/question-sets";
import { groupSubjects, subjectGroup } from "@/lib/subject-groups";

/**
 * 開發用統計頁預覽：/dev/stats
 * 只在 next dev 存在，上線一律 404。正式 /stats 要登入，這裡用靜態科目章節搭配範例作答統計，
 * 供淺色／深色模式檢查與截圖用，不查個人資料表。
 */
export default async function DevStatsPreviewPage(props: PageProps<"/dev/stats">) {
  if (process.env.NODE_ENV !== "development") notFound();
  // ?case=no-seconds 期間內沒有計時；?case=unmarked 錯題都沒標；?case=empty 沒有錯題
  const sp = await props.searchParams;
  const demoCase = typeof sp.case === "string" ? sp.case : "";

  const [subjects, chapters, totalByChapter] = await Promise.all([
    getSubjects(),
    getAllChapters(),
    getAllChapterQuestionCounts(),
  ]);

  const subjectId = subjects.find((s) => s.id === "07_內外")?.id ?? subjects[0]?.id ?? "";
  const subject = subjects.find((s) => s.id === subjectId);
  const subjectChapters = chapters
    .filter((c) => c.subject_id === subjectId)
    .sort((a, b) => a.order_index - b.order_index);
  // 各考科各取一科，方便預覽跨科清單
  const previewSubjects = groupSubjects(subjects).map((g) => g.subjects[0]);

  const period = parsePeriod({ range: "30" });
  const baseDaily = [
    { day: "2026-11-23", label: "11/23", correct: 14, wrong: 4 },
    { day: "2026-11-24", label: "11/24", correct: 18, wrong: 6 },
    { day: "2026-11-25", label: "11/25", correct: 9, wrong: 3 },
    { day: "2026-11-26", label: "11/26", correct: 22, wrong: 5 },
    { day: "2026-11-27", label: "11/27", correct: 15, wrong: 7 },
    { day: "2026-11-28", label: "11/28", correct: 26, wrong: 4 },
    { day: "2026-11-29", label: "11/29", correct: 11, wrong: 2 },
    { day: "2026-11-30", label: "11/30", correct: 20, wrong: 6 },
    { day: "2026-12-01", label: "12/1", correct: 17, wrong: 5 },
    { day: "2026-12-02", label: "12/2", correct: 25, wrong: 3 },
    { day: "2026-12-03", label: "12/3", correct: 19, wrong: 4 },
    { day: "2026-12-04", label: "12/4", correct: 28, wrong: 6 },
    { day: "2026-12-05", label: "12/5", correct: 21, wrong: 3 },
    { day: "2026-12-06", label: "12/6", correct: 16, wrong: 2 },
  ];
  // ?days=30：往前補到 30 天（驗證手機長條圖的左右捲動；平常預覽維持 14 天）
  const extraDays = sp.days === "30" ? 16 : 0;
  const daily = [
    ...Array.from({ length: extraDays }, (_, i) => {
      const d = new Date(Date.UTC(2026, 10, 23 - extraDays + i));
      return {
        day: d.toISOString().slice(0, 10),
        label: `${d.getUTCMonth() + 1}/${d.getUTCDate()}`,
        correct: (i * 7) % 19 + 2,
        wrong: (i * 5) % 6,
      };
    }),
    ...baseDaily,
  ];

  // 假的作答狀態與每日彙總，走真的 computeMistakeReasons／computeAnswerSeconds
  const today = taipeiDay(new Date());
  const states: QuestionState[] = [];
  const addStates = (n: number, marks: number, opts: { correct?: boolean; seconds?: number; daysAgo?: number } = {}) => {
    for (let i = 0; i < n; i++) {
      states.push({
        questionId: `demo_${states.length}`,
        lastCorrect: opts.correct ?? false,
        streak: 0,
        wrongCount: opts.correct ? 1 : 2,
        lastDay: today - (opts.daysAgo ?? i % 12),
        lastOption: "A",
        lastSeconds: opts.seconds ?? 0,
        marks,
      });
    }
  };
  if (demoCase === "unmarked") {
    addStates(26, 0, { seconds: 48 });
  } else if (demoCase !== "empty") {
    addStates(10, MARK_CONCEPT, { seconds: 71 });
    addStates(8, MARK_CONCEPT | MARK_FORGOT, { seconds: 64 });
    addStates(5, MARK_CONCEPT | MARK_UNREAD, { seconds: 80 });
    addStates(7, MARK_FORGOT, { seconds: 55 });
    addStates(3, MARK_UNREAD, { seconds: 90 });
    addStates(4, MARK_MISREAD, { seconds: 30 });
    addStates(26, 0, { seconds: 0 });
    addStates(2, MARK_SLIP, { seconds: 12 });
    addStates(40, 0, { correct: true, seconds: 38 });
    addStates(12, 0, { correct: true, seconds: 0, daysAgo: 20 });
  }
  const noSeconds = demoCase === "no-seconds";
  const activity: UserActivity = {
    firstDay: today - 40,
    lastDay: today,
    activeDays: 20,
    totalCorrect: 0,
    totalWrong: 0,
    days: new Map(
      Array.from({ length: 30 }, (_, i) => {
        const timed = !noSeconds && i >= 20; // 前 20 天沒有秒數（12/9 以前）
        return [today - 29 + i, { correct: 12, wrong: 4, seconds: timed ? 16 * 52 : 0, timedCount: timed ? 16 : 0 }] as const;
      }),
    ),
  };
  // 假資料的科目：依題號輪流分到前 3 科（看「最多：某科 N」小字）
  const subjectOrder = [...subjects].sort((a, b) => a.order_index - b.order_index).map((s) => s.id);
  const reasons = computeMistakeReasons(
    states,
    (id) => subjectOrder[Number(id.split("_")[1]) % 3] ?? null,
    subjectOrder,
  );
  const subjectNames = new Map(subjects.map((s) => [s.id, s.name]));
  const seconds = computeAnswerSeconds(states, activity, period);

  const dashboard: DashboardData = {
    range: "30",
    period,
    periodLabel: "近 30 天",
    kpi: {
      answered: 321,
      accuracy: 81,
      accuracyDelta: 4,
      currentMistakes: 27,
      streakDays: 9,
    },
    seconds,
    daily,
    dailyUnit: "day",
    weakChapters: previewSubjects.slice(0, 3).flatMap((s, i) => {
      const c = chapters.find((chapter) => chapter.subject_id === s.id);
      if (!c) return [];
      return [{
        chapterId: c.id,
        label: `${c.chapter_no} ${c.title}`,
        subjectName: s.name,
        group: subjectGroup(s),
        wrongQuestions: 7 - i * 2,
        accuracy: 52 + i * 7,
      }];
    }),
    weakTags: [
      { type: "dz", value: "心衰竭", wrongQuestions: 5 },
      { type: "dz", value: "糖尿病酮酸中毒", wrongQuestions: 4 },
      { type: "block", value: "給藥護理", wrongQuestions: 3 },
    ],
    stubbornCount: 5,
    stubbornTop: subjects[0] ? { subjectId: subjects[0].id, name: subjects[0].name, count: 3 } : null,
    mistakesBySubject: previewSubjects.map((s, i) => ({
      group: subjectGroup(s),
      subjectId: s.id,
      name: s.name,
      count: 11 - i * 2,
    })),
  };

  const answeredBySubject = new Map<string, number>(
    subjects.map((s, i) => [s.id, Math.max(0, 84 - i * 7)]),
  );

  const tocItems: StatsTocItem[] = [
    { id: STATS_SECTION_IDS.overview, label: "統計總覽" },
    { id: STATS_SECTION_IDS.seconds, label: "作答秒數" },
    { id: STATS_SECTION_IDS.daily, label: "近 30 天每日作答" },
    { id: STATS_SECTION_IDS.weakChapters, label: "弱點章節" },
    { id: STATS_SECTION_IDS.weakTags, label: "弱點標籤" },
    { id: STATS_SECTION_IDS.subjectMistakes, label: "各科目前錯題" },
    ...(reasons.total > 0 ? [{ id: STATS_SECTION_IDS.reasons, label: "錯在哪" }] : []),
    ...(subjectId ? [{ id: STATS_SECTION_IDS.chapters, label: "各章正確率" }] : []),
  ];

  return (
    <div className="@container flex w-full flex-1 flex-col">
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 pt-6 pb-24 md:pt-8 lg:pb-8 lg:@3xl:grid-cols-[240px_minmax(0,1fr)] lg:@6xl:max-w-none lg:@6xl:grid-cols-[minmax(240px,1fr)_minmax(0,54rem)_minmax(0,1fr)]">
        <StatsToc items={tocItems} />
        <main className="flex min-w-0 flex-col gap-6 lg:@3xl:col-start-2">
        <Dashboard
          data={dashboard}
          rangeHref={() => "/dev/stats"}
          subjectId={subjectId}
          header={<PageHeader hideBack title="做題統計" className="max-md:sr-only mb-4" />}
        />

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
                hrefFor={() => "/dev/stats"}
                responsive
              />
            </div>
            <div data-group={subject ? subjectGroup(subject) : undefined}>
              <ChapterAccuracyList
                rows={subjectChapters.map((c, idx) => {
                  const total = totalByChapter.get(c.id) ?? 60;
                  const noData = idx % 8 === 7;
                  const answered = noData ? 0 : Math.min(total, Math.round(total * Math.max(0.1, 0.85 - (idx % 8) * 0.1)));
                  return {
                    id: c.id,
                    label: `${c.chapter_no} ${c.title}`,
                    href: `/chapters/${c.id}`,
                    answered,
                    total,
                    accuracy: noData ? null : idx % 8 === 1 ? 54 : 88 - (idx % 8) * 5,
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
