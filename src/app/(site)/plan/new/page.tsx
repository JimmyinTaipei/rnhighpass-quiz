import { PlanReadError } from "@/components/plan/PlanReadError";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/routes";
import type { Metadata } from "next";
import { PlanLoginRequired } from "@/components/plan/PlanLoginRequired";
import { PlanNewView } from "@/components/plan/PlanNewView";
import { todayTaipeiIso } from "@/data/exam-calendar";
import { getAllChapters, getCurrentUser, getSubjects } from "@/lib/data";
import { getUserPlans } from "@/lib/plan-data";
import type { PlanKind } from "@/lib/plans";

export const metadata: Metadata = {
  title: "設定考試目標",
  description: "建立或修改護理師國考與學校考試目標，自訂考試日期、考科與章節範圍",
};

/**
 * 建立／修改考試目標（國考＋學校考試，D-2／D-4／A-1）。
 * - 網址支援 ?kind=national|school、?kind=school&edit=<id>
 * - 未登入：說明＋登入按鈕（批次 26：目標需登入才能建立）
 */
export default async function NewPlanPage(props: PageProps<"/plan/new">) {
  const [searchParams, user] = await Promise.all([props.searchParams, getCurrentUser()]);

  const rawKindForNext = typeof searchParams.kind === "string" ? searchParams.kind : "";
  const rawEdit = typeof searchParams.edit === "string" ? searchParams.edit.trim() : "";
  const validEdit = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(rawEdit);
  if (searchParams.edit !== undefined && !validEdit) {
    redirect("/plan?tab=school");
  }
  const editSchoolPlanId = validEdit ? rawEdit.toLowerCase() : null;
  if (!user) {
    const nextPath =
      rawKindForNext === "school" || rawKindForNext === "national"
        ? `/plan/new?kind=${rawKindForNext}`
        : "/plan/new";
    return <PlanLoginRequired next={safeNextPath(editSchoolPlanId ? `/plan/new?kind=school&edit=${editSchoolPlanId}` : nextPath)} title="設定考試目標" />;
  }

  const [plansResult, subjects, chapters] = await Promise.all([
    getUserPlans(),
    getSubjects(),
    getAllChapters(),
  ]);

  if (plansResult.unavailable) return <PlanReadError failed={plansResult.readFailed} />;
  const rawKind = typeof searchParams.kind === "string" ? searchParams.kind : "";
  const initialKind: PlanKind =
    editSchoolPlanId || rawKind === "school" ? "school" : "national";

  const existingNationalPlan = plansResult.national;
  const allUserSchools = [...plansResult.activeSchool, ...plansResult.archivedSchool];
  const existingSchoolPlan = editSchoolPlanId
    ? (allUserSchools.find((p) => p.id === editSchoolPlanId) ?? null)
    : null;

  return (
    <PlanNewView
      userId={user.id}
      empty={!existingNationalPlan && !plansResult.archivedNational.length && !allUserSchools.length}
      initialKind={initialKind}
      editSchoolPlanId={editSchoolPlanId}
      existingNationalPlan={existingNationalPlan}
      existingSchoolPlan={existingSchoolPlan}
      activeSchoolCount={plansResult.activeSchool.length}
      subjects={subjects}
      chapters={chapters}
      todayIso={todayTaipeiIso()}
      tableUnavailable={plansResult.unavailable}
    />
  );
}
