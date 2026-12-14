import { NextResponse } from "next/server";
import { getCurrentUserStatus } from "@/lib/data";
import { isAdmin } from "@/lib/auth";
import { getDevMode } from "@/lib/dev-mode";
import { getUserPlans } from "@/lib/plan-data";
import type { Viewer } from "@/components/viewer/ViewerProvider";

// 目前使用者(登入、名稱、admin、dev mode、進行中目標摘要)。外框與考題卡在瀏覽器端讀這支,
// 讓知識頁可以預先產生成靜態頁,不必每次請求都讀 cookie(docs/網站/基本運作/部署與回復.md)。
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

export async function GET() {
  const auth = await getCurrentUserStatus();
  if (auth.status === "unavailable") {
    // A08：暫時無法向 Auth 服務驗證身分時回 503 與 unavailable，讓前端保留本機金鑰不誤清
    const body: Viewer = {
      authStatus: "unavailable",
      loggedIn: false,
      userId: null,
      displayName: null,
      admin: false,
      devMode: false,
      activePlan: null,
      activeSchoolPlans: [],
      hasExpiredSchoolPlans: false,
      hasAnyPlan: false,
    };
    return NextResponse.json(body, { status: 503, headers: noStore });
  }
  if (auth.status === "unauthenticated") {
    const body: Viewer = {
      authStatus: "unauthenticated",
      loggedIn: false,
      userId: null,
      displayName: null,
      admin: false,
      devMode: false,
      activePlan: null,
      activeSchoolPlans: [],
      hasExpiredSchoolPlans: false,
      hasAnyPlan: false,
    };
    return NextResponse.json(body, { headers: noStore });
  }
  const user = auth.user;
  const [admin, devMode, plansResult] = await Promise.all([
    isAdmin(),
    getDevMode(),
    getUserPlans(),
  ]);
  // 顯示 Google 名稱而不是 email：截圖分享時不會把 email 露出去
  const meta = user.user_metadata as { full_name?: string; name?: string } | undefined;
  const body: Viewer = {
    authStatus: "authenticated",
    loggedIn: true,
    userId: user.id,
    displayName: meta?.full_name ?? meta?.name ?? "已登入",
    admin,
    devMode,
    activePlan: plansResult.national
      ? {
          id: plansResult.national.id,
          title: plansResult.national.title,
          examDate: plansResult.national.examDate,
        }
      : null,
    activeSchoolPlans: plansResult.activeSchool.map((p) => ({
      id: p.id,
      title: p.title,
      examDate: p.examDate,
      subjectId: p.scope.subjectId,
      chapterIds: p.scope.chapterIds,
    })),
    hasExpiredSchoolPlans: plansResult.expiredActiveSchoolIds.length > 0,
    hasAnyPlan: Boolean(
      plansResult.national ||
        plansResult.archivedNational.length > 0 ||
        plansResult.activeSchool.length > 0 ||
        plansResult.archivedSchool.length > 0,
    ),
  };
  return NextResponse.json(body, { headers: noStore });
}
