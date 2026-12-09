"use client";

import { useViewer } from "@/components/viewer/ViewerProvider";
import { resolveShowOverallProgress } from "@/lib/overall-progress";
import { usePreferences } from "@/lib/preferences";

/**
 * 判斷目前使用者在全站各處是否顯示整體作答進度。
 * 複用既有的 ViewerProvider（/api/me），不新增任何 Supabase 查詢。
 */
export function useShowOverallProgress(): boolean {
  const { overallProgress } = usePreferences();
  const viewer = useViewer();

  if (overallProgress === "show") return true;
  if (overallProgress === "hide") return false;
  if (viewer.loading) return false;

  // 未登入不能建立目標，一律視為沒有目標
  const hasAnyPlan = viewer.loggedIn && viewer.hasAnyPlan;

  return resolveShowOverallProgress(overallProgress, hasAnyPlan);
}
