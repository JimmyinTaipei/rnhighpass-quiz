// 批次 26：未登入不再能建立考試目標。舊版留在裝置上的本機目標不搬、不提示，載入時靜默刪除。

export const LEGACY_GUEST_PLAN_KEYS = [
  "guest-plan:v1",
  "guest-archived-national-plans:v1",
  "guest-school-plans:v1",
] as const;

export interface RemovableStorageLike {
  removeItem(key: string): void;
}

export function removeLegacyGuestPlanKeys(storage?: RemovableStorageLike | null): void {
  const target = storage ?? (typeof window === "undefined" ? null : window.localStorage);
  if (!target) return;
  for (const key of LEGACY_GUEST_PLAN_KEYS) {
    try {
      target.removeItem(key);
    } catch {
      // 無痕視窗或停用 storage 時略過
    }
  }
}
