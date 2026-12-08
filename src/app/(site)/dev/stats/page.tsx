import Link from "next/link";
import { notFound } from "next/navigation";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { WeakArticles } from "@/components/learn/WeakArticles";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import { PageHeader } from "@/components/ui/page";
import { Card, FOCUS, ProgressBar, SectionTitle } from "@/components/ui/primitives";
import { parsePeriod, type DashboardData } from "@/lib/dashboard";
import { getAllChapterQuestionCounts, getAllChapters, getSubjects } from "@/lib/data";
import { questionCountText } from "@/lib/question-sets";
import { subjectGroup } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

/**
 * 開發用統計頁預覽：/dev/stats
 * 只在 next dev 存在，上線一律 404。正式 /stats 要登入，這裡用靜態科目章節搭配範例作答統計，
 * 供淺色／深色模式檢查與截圖用，不查個人資料表。
 */
export default async function DevStatsPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  const [subjects, chapters, totalByChapter] = await Promise.all([
    getSubjects(),
    getAllChapters(),
    getAllChapterQuestionCounts(),
  ]);

  const subjectId = subjects.find((s) => s.id === "07_內外")?.id ?? subjects[0]?.id ?? "";
  const subject = subjects.find((s) => s.id === subjectId);
  const subjectChapters = chapters
    .filter((c) => c.subject_id === subjectId)
    .sort((a, b) => a.order_index - b.order_index)
    .slice(0, 8);

  const period = parsePeriod({ range: "30" });
  const daily = [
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
    daily,
    dailyUnit: "day",
    weakChapters: subjectChapters.slice(0, 3).map((c, i) => ({
      chapterId: c.id,
      label: `${c.chapter_no} ${c.title}`,
      subjectName: subject?.name ?? "內外科護理學",
      wrongQuestions: 7 - i * 2,
      accuracy: 52 + i * 7,
    })),
    weakTags: [
      { type: "dz", value: "心衰竭", wrongQuestions: 5 },
      { type: "dz", value: "糖尿病酮酸中毒", wrongQuestions: 4 },
      { type: "block", value: "給藥護理", wrongQuestions: 3 },
    ],
    stubborn: [
      {
        id: "demo-1",
        chapterId: subjectChapters[0]?.id ?? null,
        source: "114-2 內外 #18",
        stem: "有關左心室衰竭病人常見的臨床表徵，下列何者正確？",
        wrongCount: 3,
      },
      {
        id: "demo-2",
        chapterId: subjectChapters[1]?.id ?? null,
        source: "113-3 內外 #42",
        stem: "接受抗凝血劑治療病人之護理指導，下列敘述何者錯誤？",
        wrongCount: 2,
      },
    ],
    mistakesBySubject: subjects.slice(0, 5).map((s, i) => ({
      subjectId: s.id,
      name: s.name,
      count: 11 - i * 2,
    })),
  };

  const answeredBySubject = new Map<string, number>(
    subjects.map((s, i) => [s.id, Math.max(0, 84 - i * 7)]),
  );

  const demoWeakArticles = [
    { slug: "arrhythmias", title: "心律不整", wrong: 5, total: 24 },
    { slug: "heart-failure", title: "心衰竭", wrong: 4, total: 31 },
    { slug: "potassium", title: "鉀離子不平衡", wrong: 3, total: 18 },
  ];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8">
      <Card>
        <PageHeader title="做題統計" className="max-md:sr-only mb-4" />
        <Dashboard data={dashboard} rangeHref={() => "/dev/stats"} subjectId={subjectId} />
      </Card>

      <Card>
        <WeakArticles articles={demoWeakArticles} />
      </Card>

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
            hrefFor={() => "/dev/stats"}
            pill
          />
        </div>
        <div data-group={subject ? subjectGroup(subject) : undefined} className="flex flex-col gap-1">
          {subjectChapters.map((c, idx) => {
            const total = totalByChapter.get(c.id) ?? 60;
            const answered = idx === 7 ? 0 : Math.min(total, Math.round(total * (0.85 - idx * 0.1)));
            const accuracy = idx === 7 ? null : idx === 1 ? 54 : 88 - idx * 5;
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
                    accuracy == null ? "text-ink-muted" : accuracy < 60 ? "text-incorrect-ink" : "text-subj-deep",
                  )}
                >
                  {accuracy != null ? `${accuracy}%` : "—"}
                </span>
              </Link>
            );
          })}
        </div>
      </Card>
    </main>
  );
}
