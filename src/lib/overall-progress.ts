// 整體作答進度顯示偏好與預設規則（純函式，可供單元測試與瀏覽器共用）。

export type OverallProgressPreference = "auto" | "show" | "hide";

export const DEFAULT_OVERALL_PROGRESS: OverallProgressPreference = "auto";

export function normalizeOverallProgress(value: unknown): OverallProgressPreference {
  return value === "show" || value === "hide" || value === "auto"
    ? value
    : DEFAULT_OVERALL_PROGRESS;
}

/**
 * 決定是否顯示全站整體作答進度（科目頁、科目總覽、章節進度條、歷年考題完成度）。
 * - show：永遠顯示
 * - hide：永遠隱藏
 * - auto（預設）：已有國考或學校期中期末目標（包含進行中或已結束／已封存）才顯示；
 *   從未建立過任何目標時不顯示
 */
export function resolveShowOverallProgress(
  preference: OverallProgressPreference,
  hasAnyPlan: boolean,
): boolean {
  if (preference === "show") return true;
  if (preference === "hide") return false;
  return hasAnyPlan;
}
