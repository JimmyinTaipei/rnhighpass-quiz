"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { GraduationCap, Target, X } from "lucide-react";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { Button, Card, IconButton, LinkButton } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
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

/** 選了目標又先去看說明：不算選過，返回首頁時小卡還在 */
function undoFirstVisitDismissed(): void {
  inMemoryDismissed = false;
  try {
    window.localStorage.removeItem(FIRST_VISIT_STORAGE_KEY);
  } catch {
    // 無法讀寫時本來就沒存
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
  /** 台北今日 YYYY-MM-DD（保留給呼叫端，目前不使用） */
  todayIso?: string;
}

/**
 * 首次進站三選一卡片（A-2／N1）：
 * - 第一次進首頁（本機未選過、未關閉，且無任何進行中目標）於首頁最上方顯示
 * - 已登入：準備國考 → /plan/new?kind=national；準備學校考試 → /plan/new?kind=school；先逛逛／關閉 → 卡片消失
 * - 未登入（批次 26）：目標需登入才能建立，選完同一張卡改成「登入後設定」提示，登入後直接回到建立頁；不在本機建目標
 * - 採一般卡片而非彈窗，不擋住首頁其他內容；不使用 primary 按鈕（首頁主按鈕保留給「開始讀書」）
 */
export function FirstVisitCardView({ hasServerPlan }: FirstVisitCardViewProps) {
  const headingId = useId();
  const isClient = useIsClient();
  const dismissed = useFirstVisitDismissed();
  const viewer = useViewer();
  // 未登入選了國考／學校後，同一張卡改顯示登入提示（即使已寫入「已選過」也要留到使用者離開）
  const [guestChoice, setGuestChoice] = useState<"national" | "school" | null>(null);

  if (!isClient || viewer.loading) return null;

  if (!viewer.loggedIn && guestChoice) {
    const label = guestChoice === "national" ? "國考" : "學校考試";
    return (
      <Card
        as="section"
        padding="sm"
        aria-labelledby={headingId}
        className="w-full space-y-3 text-left"
      >
        <div className="min-w-0">
          <h2 id={headingId} className="text-ui font-semibold text-ink-strong">
            登入後就能設定{label}目標
          </h2>
          <p className="mt-0.5 text-meta text-ink-muted">
            {guestChoice === "national"
              ? "登入後選考試日期、題目範圍和考科，首頁就會顯示倒數和進度"
              : "登入後換裝置也能接著用"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5">
          <GoogleLoginButton next={`/plan/new?kind=${guestChoice}`} compact />
          <Button variant="gray" size="md" onClick={() => setGuestChoice(null)}>
            先逛逛
          </Button>
          {guestChoice === "national" && (
            <LinkButton href="/guide/start" variant="plain" size="md" onClick={undoFirstVisitDismissed}>
              先看怎麼開始
            </LinkButton>
          )}
        </div>
      </Card>
    );
  }

  if (dismissed) return null;
  if (hasServerPlan) return null;
  if (viewer.activePlan || viewer.activeSchoolPlans.length > 0) return null;

  return (
    <Card
      as="section"
      padding="sm"
      aria-labelledby={headingId}
      className="w-full space-y-3 text-left"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id={headingId} className="text-ui font-semibold text-ink-strong">
            你正在準備哪種考試？
          </h2>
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
        {viewer.loggedIn ? (
          <>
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
          </>
        ) : (
          <>
            <Button
              variant="soft"
              size="md"
              icon={Target}
              onClick={() => {
                setGuestChoice("national");
                markFirstVisitDismissed("national");
              }}
            >
              準備國考
            </Button>
            <Button
              variant="soft"
              size="md"
              icon={GraduationCap}
              onClick={() => {
                setGuestChoice("school");
                markFirstVisitDismissed("school");
              }}
            >
              準備學校考試
            </Button>
          </>
        )}
        <Button
          variant="gray"
          size="md"
          onClick={() => markFirstVisitDismissed("browse")}
        >
          先逛逛
        </Button>
        {/* 只是去看說明，不算選過：返回首頁時小卡還在。未登入手機不顯示：上方「第一次來？」已有同一個連結，折行會把「快速前往」擠出首屏 */}
        <LinkButton
          href="/guide/start"
          variant="plain"
          size="md"
          className={viewer.loggedIn ? "max-sm:-ml-3.5" : "max-sm:hidden"}
        >
          看怎麼開始
        </LinkButton>
      </div>
    </Card>
  );
}
