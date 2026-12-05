import Link from "next/link";
import { Suspense } from "react";
import { HomeDashboardCard } from "@/components/dashboard/HomeDashboardCard";
import { HomeReviewCard } from "@/components/dashboard/HomeReviewCard";
import { HomePlanCard } from "@/components/plan/HomePlanCard";
import { HomePlanCardEmpty, HomePlanCardView } from "@/components/plan/HomePlanCardView";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { Card, FOCUS, LinkButton, Notice } from "@/components/ui/primitives";
import { HomeBackdrop } from "@/components/home/HomeBackdrop";
import { ContinueReading } from "@/components/subjects/ContinueReading";
import { getNextNationalExam, todayTaipeiIso } from "@/data/exam-calendar";
import { getCurrentUser } from "@/lib/data";
import {
  DEFAULT_NATIONAL_PLAN_TITLE,
  defaultNationalScope,
  type CompactAnswerEntry,
  type UserPlan,
} from "@/lib/plans";
import { safeNextPath } from "@/lib/routes";
import { cn } from "@/lib/utils";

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
    demoPlanParam === "active"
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
  // 本機預覽用假已作答狀態（真實存在於 quiz-index.json 的 115-3 題目，供驗收進度與「繼續」去處）
  const demoAnswerEntries: CompactAnswerEntry[] =
    demoPlanParam === "active"
      ? Array.from(
          { length: 12 },
          (_, i): CompactAnswerEntry => [
            `115-3_BM_${String(i + 1).padStart(3, "0")}`,
            i % 4 === 0 ? 0 : 1,
            20425,
          ],
        )
      : [];

  return (
    // 背景要鋪滿整個寬度，所以外層不設 max-w；內容區再收回 max-w-3xl。
    // pb 留出海浪的高度，內容不會壓在波紋上。
    <main className="relative isolate flex w-full flex-1 flex-col overflow-hidden">
      <HomeBackdrop />
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-4 pt-16 pb-44 text-center md:pb-56">
        <h1 className="text-hero font-bold tracking-tight text-blue-deep">多保命 護理國考題庫</h1>
        <p className="max-w-md text-ui text-ink-muted">
          分章筆記 + 線上測驗，答錯自動收錄到我的題本，可依章節查看正確率。
        </p>

        {wasRedirected && (
          <Card as="div" padding="sm" className="w-full max-w-md text-ui text-ink">
            <p className="font-semibold text-blue-deep">這個功能需要登入</p>
            <p className="mt-1 text-meta text-ink-muted">
              測驗模式與錯題本需要記錄你的作答，登入後會直接回到剛才要去的頁面。
            </p>
          </Card>
        )}

        {authError && (
          <Notice tone="incorrect" className="w-full max-w-md text-left">
            登入沒有完成，請再試一次。
          </Notice>
        )}

        {/* 主次：一般情況「開始讀書」是主要動作、登入是次要；從需要登入的頁面被導回來時反過來。
            手機上下排、同寬，電腦版並排 */}
        <div className="flex w-full max-w-sm flex-col items-center gap-3 md:max-w-none md:flex-row md:justify-center">
          <LinkButton
            href="/subjects"
            variant={wasRedirected ? "plain" : "primary"}
            size="lg"
            className={cn(
              "h-12 w-full md:w-[220px]",
              wasRedirected && "border border-line bg-card",
            )}
          >
            {wasRedirected ? "先去閱讀模式" : "開始讀書"}
          </LinkButton>
          {!user && (
            <GoogleLoginButton
              next={wasRedirected ? nextPath : undefined}
              tone={wasRedirected ? "primary" : "secondary"}
            />
          )}
        </div>
        {!user && !wasRedirected && <p className="-mt-3 text-meta text-ink-muted">登入後才會記錄作答與錯題</p>}

        {/* 我的目標卡放現有首頁卡片最上面；未登入讀本機 localStorage（開發模式可用 ?demo-plan=active|empty 預覽） */}
        {!wasRedirected && demoPlanParam === "empty" && <HomePlanCardEmpty />}
        {!wasRedirected && demoPlan && (
          <HomePlanCardView
            plan={demoPlan}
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

        <Link
          href="/privacy"
          className={cn("-my-2 rounded-btn px-3 py-3 text-meta text-ink-muted hover:text-blue-deep", FOCUS)}
        >
          隱私說明
        </Link>
      </div>
    </main>
  );
}
