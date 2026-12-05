import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Target } from "lucide-react";
import { PlanDashboardView } from "@/components/plan/PlanDashboardView";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton, Notice } from "@/components/ui/primitives";
import { getNextNationalExam, todayTaipeiIso } from "@/data/exam-calendar";
import { getAnswerData, getCurrentUser } from "@/lib/data";
import { getActiveNationalPlan } from "@/lib/plan-data";
import {
  DEFAULT_NATIONAL_PLAN_TITLE,
  defaultNationalScope,
  toCompactAnswerEntries,
  type CompactAnswerEntry,
  type UserPlan,
} from "@/lib/plans";

export const metadata: Metadata = {
  title: "國考目標｜多保命護理國考題庫",
};

/** 僅限本機開發預覽（正式環境永遠無效）：建立含空白／部分／完成三種狀態的假作答紀錄供截圖與驗收 */
function buildDevDemoPlan(todayIso: string): {
  plan: UserPlan;
  answerEntries: CompactAnswerEntry[];
} {
  const plan: UserPlan = {
    id: "demo-national-plan",
    kind: "national",
    title: DEFAULT_NATIONAL_PLAN_TITLE,
    examDate: getNextNationalExam(todayIso)?.date ?? "2027-02-20",
    scope: defaultNationalScope(),
    status: "active",
    createdAt: `${todayIso}T00:00:00Z`,
    updatedAt: `${todayIso}T00:00:00Z`,
  };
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
  // 範圍外 110-2 BM：部分完成 18/80（展開範圍外梯次時看得到進度，但不計入目標總進度）
  for (let i = 1; i <= 18; i++) {
    answerEntries.push([`110-2_BM_${String(i).padStart(3, "0")}`, i % 3 === 0 ? 0 : 1, 20410]);
  }
  return { plan, answerEntries };
}

/**
 * 國考目標頁 `/plan`（D-3）：
 * - 單次讀取 user_plans（cache）＋單次讀取作答狀態（getAnswerData cache），不逐卷查詢
 * - 未登入：友善顯示登入引導，不報錯（D-4 再補 localStorage 目標）
 * - user_plans 尚未建表（正式庫現況）：整頁顯示一行說明，不壞掉
 * - 已登入但沒有目標：導向 /plan/new
 */
export default async function PlanPage(props: PageProps<"/plan">) {
  const searchParams = await props.searchParams;
  const todayIso = todayTaipeiIso();
  const demoParam =
    process.env.NODE_ENV === "development" && typeof searchParams["demo-plan"] === "string"
      ? searchParams["demo-plan"]
      : null;

  if (demoParam === "unavailable") {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <PageHeader
          crumbs={[{ label: "首頁", href: "/" }, { label: "國考目標" }]}
          title="國考目標"
        />
        <Notice
          tone="warning"
          action={
            <LinkButton href="/" variant="plain">
              回首頁
            </LinkButton>
          }
        >
          國考目標功能準備中，待資料庫完成更新後即可使用
        </Notice>
      </main>
    );
  }

  if (demoParam === "active") {
    const demo = buildDevDemoPlan(todayIso);
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <PlanDashboardView
          plan={demo.plan}
          answerEntries={demo.answerEntries}
          todayIso={todayIso}
          isDemo
        />
      </main>
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <PageHeader
          crumbs={[{ label: "首頁", href: "/" }, { label: "國考目標" }]}
          title="國考目標"
        />
        <Card padding="none">
          <EmptyState
            icon={Target}
            title="登入後即可追蹤國考目標與進度"
            action={
              <>
                <GoogleLoginButton next="/plan" tone="primary" />
                <LinkButton href="/plan/new" variant="gray" size="lg">
                  先看目標設定
                </LinkButton>
              </>
            }
          >
            設定考試日期與題目範圍後，這裡會整理五科進度、正確率與每一張考卷的完成情形
          </EmptyState>
        </Card>
      </main>
    );
  }

  const [activeResult, answerData] = await Promise.all([
    getActiveNationalPlan(),
    getAnswerData(),
  ]);

  if (activeResult.unavailable) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <PageHeader
          crumbs={[{ label: "首頁", href: "/" }, { label: "國考目標" }]}
          title="國考目標"
        />
        <Notice
          tone="warning"
          action={
            <LinkButton href="/" variant="plain">
              回首頁
            </LinkButton>
          }
        >
          國考目標功能準備中，待資料庫完成更新後即可使用
        </Notice>
      </main>
    );
  }

  if (!activeResult.plan) {
    redirect("/plan/new");
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <PlanDashboardView
        plan={activeResult.plan}
        answerEntries={toCompactAnswerEntries(answerData.states)}
        todayIso={todayIso}
      />
    </main>
  );
}
