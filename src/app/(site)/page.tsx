import Link from "next/link";
import { Suspense } from "react";
import { HomeDashboardCard } from "@/components/dashboard/HomeDashboardCard";
import { HomeReviewCard } from "@/components/dashboard/HomeReviewCard";
import { AnswersRefreshOnMount } from "@/components/plan/AnswersRefreshOnMount";
import { HomePlanCard } from "@/components/plan/HomePlanCard";
import { HomePlanCardEmpty, HomePlanCardView } from "@/components/plan/HomePlanCardView";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { Card, FOCUS, LinkButton, Notice } from "@/components/ui/primitives";
import { FirstVisitCardView } from "@/components/home/FirstVisitCard";
import { HomeBackdrop } from "@/components/home/HomeBackdrop";
import { HomeFirstVisit } from "@/components/home/HomeFirstVisit";
import { HomeHeroActions } from "@/components/home/HomeHeroActions";
import { HomeHeroActionsFallback, HomeHeroActionsView } from "@/components/home/HomeHeroActionsView";
import { ContinueReading } from "@/components/subjects/ContinueReading";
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
import type { Metadata } from "next";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "多保命 護理國考題庫",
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
  const demoPlan: UserPlan | null =
    demoPlanParam === "active" || demoPlanParam === "mixed"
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

  return (
    // 背景要鋪滿整個寬度，所以外層不設 max-w；內容區再收回 max-w-3xl。
    // pb 留出海浪的高度，內容不會壓在波紋上。
    <main className="relative isolate flex w-full flex-1 flex-col overflow-hidden">
      <AnswersRefreshOnMount />
      <HomeBackdrop />
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-4 pt-16 pb-44 text-center md:pb-56">
        {/* 首次進站三選一（A-2／N1）：這台裝置沒選過、且沒有任何進行中目標時才出現在首頁最上面 */}
        {!wasRedirected && demoPlanParam === "empty" && (
          <FirstVisitCardView hasServerPlan={false} todayIso={todayIso} />
        )}
        {!wasRedirected && !demoPlanParam && (
          <Suspense fallback={null}>
            <HomeFirstVisit isLoggedIn={Boolean(user)} todayIso={todayIso} />
          </Suspense>
        )}

        <h1 className="text-hero font-bold tracking-tight text-blue-deep">多保命 護理國考題庫</h1>
        <p className="max-w-md text-ui text-ink-muted">
          分章考題＋知識庫＋線上測驗，答錯自動收錄到錯題管理，可依章節查看正確率
        </p>

        {wasRedirected && (
          <Card as="div" padding="sm" className="w-full max-w-md text-ui text-ink">
            <p className="font-semibold text-blue-deep">這個功能需要登入</p>
            <p className="mt-1 text-meta text-ink-muted">
              測驗模式、錯題管理與收藏本需要登入，登入後會直接回到剛才要去的頁面。
            </p>
          </Card>
        )}

        {authError && (
          <Notice tone="incorrect" className="w-full max-w-md text-left">
            登入沒有完成，請再試一次。
          </Notice>
        )}

        {/* 主次：一般情況「開始讀書」或「繼續」是主要動作、登入是次要；從需要登入的頁面被導回來時反過來。
            手機上下排、同寬，電腦版並排 */}
        {wasRedirected ? (
          <div className="flex w-full max-w-sm flex-col items-center gap-3 md:max-w-none md:flex-row md:justify-center">
            <LinkButton
              href="/subjects"
              variant="plain"
              size="lg"
              className="h-12 w-full border border-line bg-card md:w-[220px]"
            >
              先去閱讀模式
            </LinkButton>
            {!user && <GoogleLoginButton next={nextPath} tone="primary" />}
          </div>
        ) : demoPlanParam ? (
          <HomeHeroActionsView
            isLoggedIn={Boolean(user)}
            plan={demoPlan}
            answerEntries={demoAnswerEntries}
          />
        ) : user ? (
          <Suspense fallback={<HomeHeroActionsFallback isLoggedIn={true} />}>
            <HomeHeroActions />
          </Suspense>
        ) : (
          <HomeHeroActionsView isLoggedIn={false} plan={null} answerEntries={[]} />
        )}
        {!user && !wasRedirected && <p className="-mt-3 text-meta text-ink-muted">登入後才會記錄作答與錯題</p>}

        {/* 我的目標卡放現有首頁卡片最上面；未登入讀本機 localStorage（開發模式可用 ?demo-plan=active|mixed|empty 預覽） */}
        {!wasRedirected && demoPlanParam === "empty" && <HomePlanCardEmpty />}
        {!wasRedirected && demoPlan && (
          <HomePlanCardView
            plan={demoPlan}
            schoolPlans={demoSchoolPlans}
            answerEntries={demoAnswerEntries}
            todayIso={todayIso}
          />
        )}
        {!wasRedirected && !demoPlanParam && (
          <Suspense fallback={null}>
            <HomePlanCard />
          </Suspense>
        )}

        {/* 閱讀位置存在這台裝置上，未登入也有；沒有紀錄時整列不出現 */}
        {!wasRedirected && (
          // 沒有閱讀紀錄時 ContinueReading 不渲染，empty:hidden 讓空的外框不再多佔一段間距
          <div className="w-full max-w-md text-left empty:hidden">
            <ContinueReading />
          </div>
        )}

        {user && !wasRedirected && (
          <>
            <Suspense fallback={null}>
              <HomeReviewCard />
            </Suspense>
            <Suspense fallback={null}>
              <HomeDashboardCard />
            </Suspense>
          </>
        )}

        <div className="-my-2 flex flex-wrap items-center justify-center gap-1">
          <Link
            href="/privacy"
            className={cn("rounded-btn px-3 py-3 text-meta text-ink-muted hover:text-blue-deep", FOCUS)}
          >
            隱私說明
          </Link>
          <span aria-hidden className="text-meta text-ink-muted">
            ·
          </span>
          <Link
            href="/changelog"
            className={cn("rounded-btn px-3 py-3 text-meta text-ink-muted hover:text-blue-deep", FOCUS)}
          >
            更新紀錄
          </Link>
        </div>
      </div>
    </main>
  );
}
