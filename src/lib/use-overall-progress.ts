"use client";

import { useViewer } from "@/components/viewer/ViewerProvider";
import {
  useGuestArchivedNationalPlans,
  useGuestPlan,
  useGuestSchoolPlans,
} from "@/lib/guest-plan";
import { resolveShowOverallProgress } from "@/lib/overall-progress";
import { usePreferences } from "@/lib/preferences";

/**
 * 判斷目前使用者在全站各處是否顯示整體作答進度。
 * 複用既有的 ViewerProvider（/api/me）與 guest-plan（localStorage），不新增任何 Supabase 查詢。
 */
export function useShowOverallProgress(): boolean {
  const { overallProgress } = usePreferences();
  const viewer = useViewer();
  const guestPlan = useGuestPlan();
  const guestArchivedNational = useGuestArchivedNationalPlans();
  const guestSchoolPlans = useGuestSchoolPlans();

  if (overallProgress === "show") return true;
  if (overallProgress === "hide") return false;
  if (viewer.loading) return false;

  const hasAnyPlan = viewer.loggedIn
    ? viewer.hasAnyPlan
    : Boolean(
        guestPlan ||
          guestArchivedNational.length > 0 ||
          guestSchoolPlans.length > 0,
      );

  return resolveShowOverallProgress(overallProgress, hasAnyPlan);
}
