import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page";
import { NationalPlanForm } from "@/components/plan/NationalPlanForm";
import { todayTaipeiIso } from "@/data/exam-calendar";
import { getCurrentUser } from "@/lib/data";
import { getActiveNationalPlan } from "@/lib/plan-data";

export const metadata: Metadata = {
  title: "設定國考目標",
};

/**
 * 建立／修改國考目標（D-2，修改共用同一個表單）。
 * 未登入也可先瀏覽表單與即時題數，登入後即可儲存（D-4 再補未登入 localStorage 暫存）。
 */
export default async function NewPlanPage() {
  const [user, activeResult] = await Promise.all([
    getCurrentUser(),
    getActiveNationalPlan(),
  ]);
  const existingPlan = user ? activeResult.plan : null;
  const isEdit = existingPlan !== null;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <PageHeader
        crumbs={
          isEdit
            ? [
                { label: "首頁", href: "/" },
                { label: "國考目標", href: "/plan" },
                { label: "修改國考目標" },
              ]
            : [{ label: "首頁", href: "/" }, { label: "設定國考目標" }]
        }
        title={isEdit ? "修改國考目標" : "設定國考目標"}
        description="選好考試日期與題目範圍，首頁會顯示倒數天數與已完成題數"
      />
      <NationalPlanForm
        existingPlan={existingPlan}
        todayIso={todayTaipeiIso()}
        isLoggedIn={!!user}
        tableUnavailable={!!user && activeResult.unavailable}
      />
    </main>
  );
}
