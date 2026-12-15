import { Suspense } from "react";
import { GuestHomePlanCard, HomePlanCardEmpty, HomePlanCardView } from "@/components/plan/HomePlanCardView";
import { Card, Notice } from "@/components/ui/primitives";
import { FirstVisitCardView } from "@/components/home/FirstVisitCard";
import { HomeBackdrop } from "@/components/home/HomeBackdrop";
import { HomeDashboardView, HomeFrame, HomeGuestView, HomeLoggedInSkeleton, homeDateLabel } from "@/components/home/HomeDashboardView";
import { HomeFirstVisit } from "@/components/home/HomeFirstVisit";
import { HomeLoggedIn } from "@/components/home/HomeLoggedIn";
import { HomeTodayCard } from "@/components/home/HomeTodayCard";
import { getNextNationalExam, todayTaipeiIso } from "@/data/exam-calendar";
import { getAllChapters, getCurrentUser } from "@/lib/data";
import {
  DEFAULT_NATIONAL_PLAN_TITLE,
  allSittingsRange,
  defaultNationalScope,
  type CompactAnswerEntry,
  type SchoolPlan,
  type UserPlan,
} from "@/lib/plans";
import { getServerQuizIndex } from "@/lib/quiz-index-server";
import { safeNextPath } from "@/lib/routes";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import type { Metadata } from "next";

export const metadata: Metadata = {
  // absolute：layout 的 title template 會再加「｜多保命護理測驗」，首頁不重複
  title: { absolute: "多保命護理測驗" },
  description: "護理師國考分章歷屆考題、知識庫重點整理、比較表與線上測驗，自動記錄錯題與各章正確率",
  alternates: { canonical: "/" },
};

export default async function Home(props: PageProps<"/">) {
  const [user, searchParams] = await Promise.all([
    getCurrentUser(),
    props.searchParams,
  ]);

  const rawNext = searchParams.next;
  const nextPath = safeNextPath(typeof rawNext === "string" ? rawNext : null);
  // 有 next 代表使用者是被 proxy/requireUser 從受保護頁面導回來的
  const wasRedirected = nextPath !== "/" && !user;
  const authError = searchParams.error === "auth";
  // 僅限本機開發預覽（正式環境永遠無效）：方便免登入截圖與檢查有／沒目標兩種卡片外觀
  const demoPlanParam =
    process.env.NODE_ENV === "development" && typeof searchParams["demo-plan"] === "string"
      ? searchParams["demo-plan"]
      : null;
  const todayIso = todayTaipeiIso();
  const demoFirst = demoPlanParam === "first";
  const demoPlan: UserPlan | null =
    demoFirst || demoPlanParam === "active" || demoPlanParam === "mixed"
      ? {
          id: "demo-national-plan",
          kind: "national",
          title: DEFAULT_NATIONAL_PLAN_TITLE,
          examDate: getNextNationalExam(todayIso)?.date ?? "2027-02-20",
          scope: defaultNationalScope(),
          status: "active",
          createdAt: `${todayIso}T00:00:00Z`,
          updatedAt: `${todayIso}T00:00:00Z`,
        }
      : null;
  let demoSchoolPlans: SchoolPlan[] = [];
  // 本機預覽用假已作答狀態（真實存在於 quiz-index.json 的 115-3 題目，供驗收進度與「繼續」去處）
  const demoAnswerEntries: CompactAnswerEntry[] =
    demoPlanParam === "active" || demoPlanParam === "mixed"
      ? Array.from(
          { length: 12 },
          (_, i): CompactAnswerEntry => [
            `115-3_BM_${String(i + 1).padStart(3, "0")}`,
            i % 4 === 0 ? 0 : 1,
            20425,
          ],
        )
      : [];

  if (demoPlanParam === "mixed") {
    const [chapters, quizIndex] = await Promise.all([getAllChapters(), getServerQuizIndex()]);
    const addDays = (delta: number) =>
      new Date(Date.parse(`${todayIso}T00:00:00Z`) + delta * 86_400_000).toISOString().slice(0, 10);
    const pick = (sid: string, n: number) =>
      chapters
        .filter((c) => c.subject_id === sid)
        .sort((a, b) => a.order_index - b.order_index)
        .slice(0, n)
        .map((c) => c.id);
    const msChs = pick("07_內外", 3);
    const pharmChs = pick("03_藥理", 2);
    const pedsChs = pick("09_兒科", 2);
    const obChs = pick("08_產科", 2);
    const allRange = allSittingsRange();

    demoSchoolPlans = [
      {
        id: "demo-school-1",
        kind: "school",
        title: "內外 期中考",
        examDate: addDays(9),
        scope: { subjectId: "07_內外", chapterIds: msChs, from: null, to: null },
        status: "active",
        createdAt: `${todayIso}T00:00:00Z`,
        updatedAt: `${todayIso}T00:00:00Z`,
      },
      {
        id: "demo-school-2",
        kind: "school",
        title: "藥理 期中考",
        examDate: addDays(14),
        scope: { subjectId: "03_藥理", chapterIds: pharmChs, from: allRange.from, to: allRange.to },
        status: "active",
        createdAt: `${todayIso}T00:01:00Z`,
        updatedAt: `${todayIso}T00:01:00Z`,
      },
      {
        id: "demo-school-3",
        kind: "school",
        title: "兒科 期末考",
        examDate: addDays(25),
        scope: { subjectId: "09_兒科", chapterIds: pedsChs, from: null, to: null },
        status: "active",
        createdAt: `${todayIso}T00:02:00Z`,
        updatedAt: `${todayIso}T00:02:00Z`,
      },
      {
        id: "demo-school-4",
        kind: "school",
        title: "產科 期末考",
        examDate: addDays(31),
        scope: { subjectId: "08_產科", chapterIds: obChs, from: null, to: null },
        status: "active",
        createdAt: `${todayIso}T00:03:00Z`,
        updatedAt: `${todayIso}T00:03:00Z`,
      },
    ];

    if (quizIndex) {
      const seen = new Set(demoAnswerEntries.map(([id]) => id));
      const addFor = (sid: string, chId: number | undefined, count: number) => {
        if (!chId) return;
        const rows = (quizIndex.subjects[sid] ?? []).filter(([, c]) => c === chId).slice(0, count);
        for (const [id] of rows) {
          if (seen.has(id)) continue;
          seen.add(id);
          demoAnswerEntries.push([id, 1, 20426]);
        }
      };
      addFor("07_內外", msChs[0], 60);
      addFor("07_內外", msChs[1], 60);
      addFor("03_藥理", pharmChs[0], 18);
    }
  }

  // ?demo-dashboard=1（僅本機開發）：不登入也用假資料填滿「今天做這些」與數字卡，截圖用
  const demoDashboard =
    process.env.NODE_ENV === "development" && searchParams["demo-dashboard"] === "1";
  const showMember = Boolean(user) || demoDashboard;

  const notices = (
    <>
      {wasRedirected && !authError && (
        <Card as="div" padding="sm" className="w-full text-ui text-ink">
          <p className="font-semibold text-blue-deep">這個功能需要登入</p>
          <p className="mt-1 text-meta text-ink-muted">
            測驗模式、錯題管理與收藏本需要登入，登入後會直接回到剛才要去的頁面。
          </p>
        </Card>
      )}
      {authError && (
        <Notice tone="incorrect" className="w-full text-left" action={<GoogleLoginButton compact next={nextPath} />}>
          登入沒有完成，請再試一次。
        </Notice>
      )}
    </>
  );

  // 我的目標：已登入由 HomeLoggedIn 處理；未登入顯示登入說明卡（開發模式可用 ?demo-plan=active|mixed|empty 預覽）
  const guestGoal = wasRedirected ? null : (
    <>
      {demoPlanParam === "empty" && (
        <>
          <FirstVisitCardView hasServerPlan={false} todayIso={todayIso} />
          <HomePlanCardEmpty />
        </>
      )}
      {demoPlan && (
        <HomePlanCardView
          plan={demoPlan}
          schoolPlans={demoSchoolPlans}
          answerEntries={demoAnswerEntries}
          todayIso={todayIso}
        />
      )}
      {!demoPlanParam && (
        <>
          {/* 首次進站三選一（A-2／N1）：這台裝置沒選過、且沒有任何進行中目標時才出現 */}
          <Suspense fallback={null}>
            <HomeFirstVisit isLoggedIn={false} todayIso={todayIso} />
          </Suspense>
          <GuestHomePlanCard />
        </>
      )}
    </>
  );

  return (
    // 外層是 .home-stage（globals.css）：把固定背景剪回內容欄。背景 fixed，捲動時不動，海浪貼在畫面底
    <main className="home-stage flex w-full flex-1 flex-col">
      <HomeBackdrop />
      <HomeFrame todayIso={todayIso} notices={notices}>
        {demoDashboard ? (
          <HomeDashboardView
            goal={
              demoPlan ? (
                <HomePlanCardView
                  plan={demoPlan}
                  schoolPlans={demoSchoolPlans}
                  answerEntries={demoAnswerEntries}
                  todayIso={todayIso}
                />
              ) : (
                <HomePlanCardEmpty />
              )
            }
            today={
              <HomeTodayCard
                isLoggedIn
                userId="dev-demo"
                dueCount={demoFirst ? 0 : 12}
                weak={demoFirst ? null : { id: 1, label: "藥理 Ch03 自主神經藥物", wrong: 8 }}
                plan={demoPlan}
                answerEntries={demoAnswerEntries}
                demoContinue={
                  demoFirst || searchParams["demo-resume"] === "local"
                    ? undefined
                    : {
                        kind: "quiz",
                        label: "兒科 Ch09 兒童循環系統之解剖生理與評估",
                        progressLabel: "第 4／20 題",
                        href: "/dev/quiz?chapter=411&demo-login=1",
                        cta: "繼續刷題",
                        updatedAt: 1,
                      }
                }
                dateLabel={homeDateLabel(todayIso)}
              />
            }
            stats={demoFirst ? null : {
              answered: 128,
              accuracy: 72,
              prev: { answered: 94, accuracy: 78 },
              daily: [
                ["12/3", 14],
                ["12/4", 28],
                ["12/5", 9],
                ["12/6", 0],
                ["12/7", 33],
                ["12/8", 17],
                ["12/9", 27],
              ].map(([label, total]) => ({ label: String(label), total: Number(total) })),
            }}
            weak={demoFirst ? [] : [
              { id: 1, subjectName: "藥理", group: "BM", label: "Ch03 自主神經藥物", wrong: 8 },
              { id: 2, subjectName: "內外", group: "MS", label: "Ch05 呼吸系統", wrong: 6 },
              { id: 3, subjectName: "基護", group: "FA", label: "Ch02 生命徵象", wrong: 4 },
            ]}
          />
        ) : showMember && !wasRedirected ? (
          <Suspense fallback={<HomeLoggedInSkeleton />}>
            <HomeLoggedIn todayIso={todayIso} userId={user?.id ?? null} />
          </Suspense>
        ) : (
          <HomeGuestView
            start={
              <HomeTodayCard
                isLoggedIn={false}
                dueCount={0}
                weak={null}
                plan={demoPlan}
                answerEntries={demoAnswerEntries}
                loginNext={wasRedirected ? nextPath : undefined}
                loginFirst={wasRedirected}
                dateLabel={homeDateLabel(todayIso)}
              />
            }
            goal={guestGoal}
          />
        )}
      </HomeFrame>
    </main>
  );
}
