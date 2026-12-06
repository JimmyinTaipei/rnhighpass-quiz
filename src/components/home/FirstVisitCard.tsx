"use client";

import { useId, useMemo, useSyncExternalStore } from "react";
import { GraduationCap, Target, X } from "lucide-react";
import { Button, Card, IconButton, LinkButton } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { useGuestPlan, useGuestSchoolPlans } from "@/lib/guest-plan";
import { partitionSchoolPlans } from "@/lib/plans";
import { useIsClient } from "@/lib/use-is-client";

export const FIRST_VISIT_STORAGE_KEY = "home:first-visit-dismissed:v1";

export type FirstVisitChoice = "national" | "school" | "browse" | "close";

const listeners = new Set<() => void>();
let inMemoryDismissed = false;

function notify() {
  listeners.forEach((l) => l());
}

/** 讀取本機是否已選過或關閉首次進站引導（SSR 與無痕無法讀寫時安全退回） */
export function readFirstVisitDismissed(): boolean {
  if (typeof window === "undefined") return true;
  if (inMemoryDismissed) return true;
  try {
    return window.localStorage.getItem(FIRST_VISIT_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/** 記錄已選過或關閉首次進站引導，不再顯示 */
export function markFirstVisitDismissed(choice: FirstVisitChoice): void {
  inMemoryDismissed = true;
  try {
    window.localStorage.setItem(FIRST_VISIT_STORAGE_KEY, choice);
  } catch {
    // 無痕或儲存空間受限時仍維持本次瀏覽不重複顯示
  }
  notify();
}

function subscribeFirstVisit(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== FIRST_VISIT_STORAGE_KEY) return;
    inMemoryDismissed = false;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function useFirstVisitDismissed(): boolean {
  return useSyncExternalStore(
    subscribeFirstVisit,
    readFirstVisitDismissed,
    () => true,
  );
}

interface FirstVisitCardViewProps {
  /** 伺服器端已確認有進行中目標（或開發預覽有目標）時不顯示 */
  hasServerPlan: boolean;
  /** 台北今日 YYYY-MM-DD，用於排除已過期的未登入本機學校考試 */
  todayIso: string;
}

/**
 * 首次進站三選一卡片（A-2／N1）：
 * - 第一次進首頁（本機未選過、未關閉，且無任何進行中目標）於首頁最上方顯示
 * - 準備國考 → /plan/new?kind=national；準備學校考試 → /plan/new?kind=school；先逛逛／關閉 → 卡片消失
 * - 採一般卡片而非彈窗，不擋住首頁其他內容；不使用 primary 按鈕（首頁主按鈕保留給「開始讀書」）
 */
export function FirstVisitCardView({
  hasServerPlan,
  todayIso,
}: FirstVisitCardViewProps) {
  const headingId = useId();
  const isClient = useIsClient();
  const dismissed = useFirstVisitDismissed();
  const guestPlan = useGuestPlan();
  const guestSchools = useGuestSchoolPlans();
  const viewer = useViewer();

  const hasActiveGuestSchool = useMemo(
    () => partitionSchoolPlans(guestSchools, todayIso).active.length > 0,
    [guestSchools, todayIso],
  );

  if (!isClient) return null;
  if (dismissed) return null;
  if (hasServerPlan) return null;
  if (guestPlan || hasActiveGuestSchool) return null;
  if (viewer.activePlan || viewer.activeSchoolPlans.length > 0) return null;

  return (
    <Card
      as="section"
      padding="sm"
      aria-labelledby={headingId}
      className="w-full max-w-md space-y-3 text-left"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id={headingId} className="text-ui font-semibold text-ink-strong">
            你正在準備哪種考試？
          </h2>
          <p className="mt-0.5 text-meta text-ink-muted">
            選一個幫你設好目標與進度，之後隨時可以改
          </p>
        </div>
        <IconButton
          label="關閉首次進站提示"
          onClick={() => markFirstVisitDismissed("close")}
          className="-mt-1 -mr-1 text-ink-muted"
        >
          <X size={16} aria-hidden />
        </IconButton>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5">
        <LinkButton
          href="/plan/new?kind=national"
          variant="soft"
          size="md"
          icon={Target}
          onClick={() => markFirstVisitDismissed("national")}
        >
          準備國考
        </LinkButton>
        <LinkButton
          href="/plan/new?kind=school"
          variant="soft"
          size="md"
          icon={GraduationCap}
          onClick={() => markFirstVisitDismissed("school")}
        >
          準備學校考試
        </LinkButton>
        <Button
          variant="gray"
          size="md"
          onClick={() => markFirstVisitDismissed("browse")}
        >
          先逛逛
        </Button>
      </div>
    </Card>
  );
}
