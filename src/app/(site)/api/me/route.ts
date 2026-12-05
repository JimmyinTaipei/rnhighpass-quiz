import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { getDevMode } from "@/lib/dev-mode";
import { getActiveNationalPlan } from "@/lib/plan-data";
import type { Viewer } from "@/components/viewer/ViewerProvider";

// 目前使用者(登入、名稱、admin、dev mode、進行中目標摘要)。外框與考題卡在瀏覽器端讀這支,
// 讓知識頁可以預先產生成靜態頁,不必每次請求都讀 cookie(docs/deploy-size-plan.md)。
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    const body: Viewer = {
      loggedIn: false,
      displayName: null,
      admin: false,
      devMode: false,
      activePlan: null,
    };
    return NextResponse.json(body, { headers: noStore });
  }
  const [admin, devMode, activePlanResult] = await Promise.all([
    isAdmin(),
    getDevMode(),
    getActiveNationalPlan(),
  ]);
  // 顯示 Google 名稱而不是 email：截圖分享時不會把 email 露出去
  const meta = user.user_metadata as { full_name?: string; name?: string } | undefined;
  const body: Viewer = {
    loggedIn: true,
    displayName: meta?.full_name ?? meta?.name ?? "已登入",
    admin,
    devMode,
    activePlan: activePlanResult.plan
      ? {
          id: activePlanResult.plan.id,
          title: activePlanResult.plan.title,
          examDate: activePlanResult.plan.examDate,
        }
      : null,
  };
  return NextResponse.json(body, { headers: noStore });
}
