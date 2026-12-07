import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GuestPlanPageView } from "@/components/plan/GuestPlanPageView";
import { AnswersRefreshOnMount } from "@/components/plan/AnswersRefreshOnMount";
import { PlanHubView } from "@/components/plan/PlanHubView";
import { PageHeader } from "@/components/ui/page";
import { LinkButton, Notice } from "@/components/ui/primitives";
import { getNextNationalExam, todayTaipeiIso } from "@/data/exam-calendar";
import { getAllChapters, getAnswerData, getCurrentUser, getSubjects } from "@/lib/data";
import { getUserPlans } from "@/lib/plan-data";
import {
  DEFAULT_NATIONAL_PLAN_TITLE,
  allSittingsRange,
  defaultNationalScope,
  toCompactAnswerEntries,
  type CompactAnswerEntry,
  type NationalPlan,
  type PlanKind,
  type SchoolPlan,
} from "@/lib/plans";
import { getServerQuizIndex } from "@/lib/quiz-index-server";
import type { Chapter } from "@/lib/types";

export const metadata: Metadata = {
  title: "考試目標",
  description: "設定護理師國考與學校期中期末考目標，追蹤倒數天數、歷屆考卷進度與章節弱點",
};

function addDaysIso(baseIso: string, deltaDays: number): string {
  const ms = Date.parse(`${baseIso}T00:00:00Z`) + deltaDays * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

/** 僅限本機開發預覽（正式環境永遠無效）：建立假國考＋學校考試＋假作答紀錄供截圖與驗收 */
async function buildDevDemoPlans(
  todayIso: string,
  chapters: Chapter[],
  mode: "active" | "mixed" | "archived",
): Promise<{
  national: NationalPlan | null;
  archivedNational: NationalPlan[];
  activeSchool: SchoolPlan[];
  archivedSchool: SchoolPlan[];
  answerEntries: CompactAnswerEntry[];
}> {
  const national: NationalPlan | null =
    mode === "archived"
      ? null
      : {
          id: "demo-national-plan",
          kind: "national",
          title: DEFAULT_NATIONAL_PLAN_TITLE,
          examDate: getNextNationalExam(todayIso)?.date ?? "2027-02-20",
          scope: defaultNationalScope(),
          status: "active",
          createdAt: `${todayIso}T00:00:00Z`,
          updatedAt: `${todayIso}T00:00:00Z`,
        };
  const archivedNational: NationalPlan[] =
    mode === "active"
      ? []
      : [
          {
            id: "demo-national-archived-1",
            kind: "national",
            title: DEFAULT_NATIONAL_PLAN_TITLE,
            examDate: addDaysIso(todayIso, -120),
            scope: defaultNationalScope(),
            status: "archived",
            createdAt: `${todayIso}T00:00:00Z`,
            updatedAt: `${todayIso}T00:00:00Z`,
          },
        ];
  const answerEntries: CompactAnswerEntry[] = [];
  // 115-3 BM：全部完成 50/50（42 題答對 → 84%）
  for (let i = 1; i <= 50; i++) {
    answerEntries.push([`115-3_BM_${String(i).padStart(3, "0")}`, i % 6 === 0 ? 0 : 1, 20420]);
  }
  // 115-3 FA：部分完成 28/50（最近作答日 20425 → 「繼續」會指到這張）
  for (let i = 1; i <= 28; i++) {
    answerEntries.push([`115-3_FA_${String(i).padStart(3, "0")}`, i % 4 === 0 ? 0 : 1, 20425]);
  }
  // 115-3 MS：部分完成 15/50（較早作答日 20422）
  for (let i = 1; i <= 15; i++) {
    answerEntries.push([`115-3_MS_${String(i).padStart(3, "0")}`, i % 5 === 0 ? 0 : 1, 20422]);
  }
  // 115-2 BM：全部完成 50/50（39 題答對）
  for (let i = 1; i <= 50; i++) {
    answerEntries.push([`115-2_BM_${String(i).padStart(3, "0")}`, i % 5 === 0 ? 0 : 1, 20418]);
  }
  // 115-2 OP：部分完成 20/50
  for (let i = 1; i <= 20; i++) {
    answerEntries.push([`115-2_OP_${String(i).padStart(3, "0")}`, i % 3 === 0 ? 0 : 1, 20419]);
  }
  // 114-3 PC：部分完成 12/50
  for (let i = 1; i <= 12; i++) {
    answerEntries.push([`114-3_PC_${String(i).padStart(3, "0")}`, i % 4 === 0 ? 0 : 1, 20415]);
  }
  // 範圍外 110-2 BM：部分完成 18/80
  for (let i = 1; i <= 18; i++) {
    answerEntries.push([`110-2_BM_${String(i).padStart(3, "0")}`, i % 3 === 0 ? 0 : 1, 20410]);
  }

  if (mode === "active") {
    return { national, archivedNational, activeSchool: [], archivedSchool: [], answerEntries };
  }

  const pickChapters = (sid: string, count: number) =>
    chapters
      .filter((c) => c.subject_id === sid)
      .sort((a, b) => a.order_index - b.order_index)
      .slice(0, count)
      .map((c) => c.id);

  const msChs = pickChapters("07_內外", 3);
  const pharmChs = pickChapters("03_藥理", 2);
  const pedsChs = pickChapters("09_兒科", 2);
  const baseChs = pickChapters("05_基護", 2);
  const allRange = allSittingsRange();

  // 從 quiz-index 幫內外前三章與藥理前兩章補真實已作答題，讓本機截圖看得到真實完成率、正確率與章節弱點排序
  const quizIndex = await getServerQuizIndex();
  if (quizIndex) {
    const seen = new Set(answerEntries.map(([id]) => id));
    const addChapterAnswers = (
      sid: string,
      chId: number | undefined,
      ratio: number,
      wrongEvery: number,
    ) => {
      if (!chId) return;
      const rows = (quizIndex.subjects[sid] ?? []).filter(([, c]) => c === chId);
      const take = Math.round(rows.length * ratio);
      for (let i = 0; i < take; i++) {
        const qid = rows[i][0];
        if (seen.has(qid)) continue;
        seen.add(qid);
        answerEntries.push([qid, i % wrongEvery === 0 ? 0 : 1, 20426]);
      }
    };
    addChapterAnswers("07_內外", msChs[0], 0.55, 2); // ~50% 正確率（弱點）
    addChapterAnswers("07_內外", msChs[1], 1.0, 4);  // ~75% 正確率
    addChapterAnswers("07_內外", msChs[2], 0.4, 3);  // ~67% 正確率
    addChapterAnswers("03_藥理", pharmChs[0], 0.35, 2); // ~50% 正確率（弱點）
    addChapterAnswers("03_藥理", pharmChs[1], 0.3, 5);  // ~80% 正確率
  }

  const activeSchool: SchoolPlan[] = [
    {
      id: "demo-school-1",
      kind: "school",
      title: "內外 期中考",
      examDate: addDaysIso(todayIso, 9),
      scope: { subjectId: "07_內外", chapterIds: msChs, from: null, to: null },
      status: "active",
      createdAt: `${todayIso}T00:00:00Z`,
      updatedAt: `${todayIso}T00:00:00Z`,
    },
    {
      id: "demo-school-2",
      kind: "school",
      title: "藥理 期中考",
      examDate: addDaysIso(todayIso, 14),
      scope: {
        subjectId: "03_藥理",
        chapterIds: pharmChs,
        from: allRange.from,
        to: allRange.to,
      },
      status: "active",
      createdAt: `${todayIso}T00:01:00Z`,
      updatedAt: `${todayIso}T00:01:00Z`,
    },
    {
      id: "demo-school-3",
      kind: "school",
      title: "兒科 期末考",
      examDate: addDaysIso(todayIso, 28),
      scope: { subjectId: "09_兒科", chapterIds: pedsChs, from: null, to: null },
      status: "active",
      createdAt: `${todayIso}T00:02:00Z`,
      updatedAt: `${todayIso}T00:02:00Z`,
    },
  ];

  const archivedSchool: SchoolPlan[] = [
    {
      id: "demo-school-ended-1",
      kind: "school",
      title: "基護 第一次小考",
      examDate: addDaysIso(todayIso, -3),
      scope: { subjectId: "05_基護", chapterIds: baseChs, from: null, to: null },
      status: "archived",
      createdAt: `${todayIso}T00:00:00Z`,
      updatedAt: `${todayIso}T00:00:00Z`,
    },
  ];

  return {
    national,
    archivedNational,
    activeSchool: mode === "archived" ? [] : activeSchool,
    archivedSchool,
    answerEntries,
  };
}

/**
 * 考試目標頁 `/plan`（D-3／D-4／A-1）：
 * - 單次讀取 user_plans（getUserPlans cache）＋單次讀取作答狀態（getAnswerData cache），不逐卷／逐章查詢
 * - 以分頁並列「護理師國考」與「學校考試」（含進行中與已結束）
 * - 未登入：讀本機 localStorage 國考與學校考試目標
 */
export default async function PlanPage(props: PageProps<"/plan">) {
  const [searchParams, subjects, chapters] = await Promise.all([
    props.searchParams,
    getSubjects(),
    getAllChapters(),
  ]);
  const todayIso = todayTaipeiIso();
  const rawTab = typeof searchParams.tab === "string" ? searchParams.tab : "";
  const requestedTab: PlanKind | null =
    rawTab === "school" ? "school" : rawTab === "national" ? "national" : null;

  const demoParam =
    process.env.NODE_ENV === "development" && typeof searchParams["demo-plan"] === "string"
      ? searchParams["demo-plan"]
      : null;

  if (demoParam === "unavailable") {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <PageHeader title="考試目標" />
        <Notice
          tone="warning"
          action={
            <LinkButton href="/" variant="plain">
              回首頁
            </LinkButton>
          }
        >
          考試目標功能準備中，待資料庫完成更新後即可使用
        </Notice>
      </main>
    );
  }

  if (demoParam === "active" || demoParam === "mixed" || demoParam === "archived") {
    const demo = await buildDevDemoPlans(todayIso, chapters, demoParam);
    return (
      <PlanHubView
        initialTab={requestedTab ?? (demoParam === "mixed" ? "school" : "national")}
        nationalPlan={demo.national}
        archivedNationalPlans={demo.archivedNational}
        activeSchoolPlans={demo.activeSchool}
        archivedSchoolPlans={demo.archivedSchool}
        subjects={subjects}
        chapters={chapters}
        answerEntries={demo.answerEntries}
        todayIso={todayIso}
        isDemo
      />
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return (
      <GuestPlanPageView
        todayIso={todayIso}
        requestedTab={requestedTab}
        subjects={subjects}
        chapters={chapters}
      />
    );
  }

  const [plansResult, answerData] = await Promise.all([
    getUserPlans(),
    getAnswerData(),
  ]);

  if (plansResult.unavailable) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <PageHeader title="考試目標" />
        <Notice
          tone="warning"
          action={
            <LinkButton href="/" variant="plain">
              回首頁
            </LinkButton>
          }
        >
          考試目標功能準備中，待資料庫完成更新後即可使用
        </Notice>
      </main>
    );
  }

  const hasAny =
    plansResult.national !== null ||
    plansResult.archivedNational.length > 0 ||
    plansResult.activeSchool.length > 0 ||
    plansResult.archivedSchool.length > 0;
  if (!hasAny) {
    redirect("/plan/new");
  }

  const initialTab: PlanKind =
    requestedTab ??
    (plansResult.national || plansResult.archivedNational.length > 0 ? "national" : "school");

  return (
    <>
      <AnswersRefreshOnMount />
      <PlanHubView
        initialTab={initialTab}
        nationalPlan={plansResult.national}
        archivedNationalPlans={plansResult.archivedNational}
        activeSchoolPlans={plansResult.activeSchool}
        archivedSchoolPlans={plansResult.archivedSchool}
        subjects={subjects}
        chapters={chapters}
        answerEntries={toCompactAnswerEntries(answerData.states)}
        todayIso={todayIso}
      />
    </>
  );
}
