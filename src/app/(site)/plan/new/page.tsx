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
  if (!user) {
    const nextPath =
      rawKindForNext === "school" || rawKindForNext === "national"
        ? `/plan/new?kind=${rawKindForNext}`
        : "/plan/new";
    return <PlanLoginRequired next={nextPath} title="設定考試目標" />;
  }

  const [plansResult, subjects, chapters] = await Promise.all([
    getUserPlans(),
    getSubjects(),
    getAllChapters(),
  ]);

  const rawEdit = typeof searchParams.edit === "string" ? searchParams.edit.trim() : "";
  const editSchoolPlanId = rawEdit || null;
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
