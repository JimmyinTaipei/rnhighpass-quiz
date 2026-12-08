"use client";

import { useState } from "react";
import { GuestPlanAdoptCard } from "@/components/plan/GuestPlanAdoptCard";
import { NationalPlanForm } from "@/components/plan/NationalPlanForm";
import { SchoolPlanForm } from "@/components/plan/SchoolPlanForm";
import { Segmented } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import { useGuestPlan } from "@/lib/guest-plan";
import type { NationalPlan, PlanKind, SchoolPlan } from "@/lib/plans";
import type { Chapter, Subject } from "@/lib/types";

interface PlanNewViewProps {
  initialKind: PlanKind;
  editSchoolPlanId: string | null;
  existingNationalPlan: NationalPlan | null;
  existingSchoolPlan: SchoolPlan | null;
  activeSchoolCount: number;
  subjects: Subject[];
  chapters: Chapter[];
  todayIso: string;
  isLoggedIn: boolean;
  tableUnavailable: boolean;
}

/**
 * `/plan/new` 頁首與表單切換器（國考／學校考試）。
 * - 帶 ?edit=<id> 時鎖定為修改該場學校考試，不顯示切換
 * - 帶 ?kind=national|school 時直接切到對應模式（供 A-2 首次進站三選一與目標頁連結使用）
 */
export function PlanNewView({
  initialKind,
  editSchoolPlanId,
  existingNationalPlan,
  existingSchoolPlan,
  activeSchoolCount,
  subjects,
  chapters,
  todayIso,
  isLoggedIn,
  tableUnavailable,
}: PlanNewViewProps) {
  const isEditingSchool = Boolean(editSchoolPlanId);
  const [kind, setKind] = useState<PlanKind>(isEditingSchool ? "school" : initialKind);
  const guestNational = useGuestPlan();
  const hasExistingNational = isLoggedIn ? existingNationalPlan !== null : guestNational !== null;

  const handleKindChange = (next: PlanKind) => {
    setKind(next);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.set("kind", next);
      params.delete("edit");
      window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
    }
  };

  const title = isEditingSchool
    ? "修改學校考試"
    : kind === "school"
      ? "新增學校考試"
      : hasExistingNational
        ? "修改國考目標"
        : "設定國考目標";

  const description =
    kind === "school"
      ? "選好科目、章節與考試日期，首頁會顯示倒數與已完成題數，目標頁可逐章複習"
      : "選好考試日期與題目範圍，首頁會顯示倒數天數與已完成題數";

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8">
      <PageHeader
        className="mb-0"
        subtitle="考試目標"
        title={title}
        description={description}
      />

      {isLoggedIn && <GuestPlanAdoptCard />}

      {!isEditingSchool && (
        <div>
          <Segmented<PlanKind>
            label="目標類型"
            value={kind}
            onChange={handleKindChange}
            options={[
              { value: "national", label: "護理師國考" },
              { value: "school", label: "學校考試" },
            ]}
          />
        </div>
      )}

      {kind === "national" ? (
        <NationalPlanForm
          existingPlan={existingNationalPlan}
          todayIso={todayIso}
          isLoggedIn={isLoggedIn}
          tableUnavailable={tableUnavailable}
        />
      ) : (
        <SchoolPlanForm
          subjects={subjects}
          chapters={chapters}
          existingPlan={existingSchoolPlan}
          editPlanId={editSchoolPlanId}
          activeSchoolCount={activeSchoolCount}
          todayIso={todayIso}
          isLoggedIn={isLoggedIn}
          tableUnavailable={tableUnavailable}
        />
      )}
    </main>
  );
}
