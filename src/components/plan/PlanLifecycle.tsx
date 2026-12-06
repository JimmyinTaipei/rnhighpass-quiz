"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarCheck, X } from "lucide-react";
import { useToast } from "@/components/ui/overlays";
import { Button, IconButton } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { getNextNationalExam, todayTaipeiIso, type ExamCalendarEntry } from "@/data/exam-calendar";
import {
  archiveExpiredGuestSchoolPlans,
  archiveGuestPlan,
  clearGuestPlan,
  clearGuestSchoolPlans,
  hasEndedPromptBeenAsked,
  markEndedPromptAsked,
  readGuestPlan,
  readGuestSchoolPlans,
  saveGuestPlan,
  useGuestPlan,
} from "@/lib/guest-plan";
import {
  archiveExpiredSchoolPlans,
  archiveNationalPlan,
  syncGuestNationalPlan,
  syncGuestSchoolPlans,
  updateNationalPlanDate,
} from "@/lib/plan-actions";
import { endedPromptKey, isExamDatePast } from "@/lib/plans";
import { useIsClient } from "@/lib/use-is-client";

/** 記錄本次載入中已顯示過詢問的頁面，避免 React StrictMode 重複掛載立刻隱藏，同時換頁即收起 */
const shownInCurrentLoad = new Map<string, string>();

export interface ExamEndedBannerProps {
  title: string;
  examDate: string;
  nextExam: ExamCalendarEntry | null;
  pendingAction: "archive" | "reschedule" | null;
  errorMessage?: string | null;
  onArchive: () => void;
  onReschedule: () => void;
  onDismiss: () => void;
}

/**
 * 考試日過後的非阻擋詢問條（D-4）：
 * 問一次「考完了嗎？」→ 封存（回到一般瀏覽）或改成下一次考試日；不回答就維持原狀，不擋畫面。
 */
export function ExamEndedBanner({
  title,
  examDate,
  nextExam,
  pendingAction,
  errorMessage,
  onArchive,
  onReschedule,
  onDismiss,
}: ExamEndedBannerProps) {
  const busy = pendingAction !== null;

  return (
    <aside
      aria-label="考試結束確認"
      className="border-b border-line bg-card"
    >
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <CalendarCheck size={18} aria-hidden className="mt-0.5 shrink-0 text-blue-accent" />
          <div className="min-w-0">
            <p className="text-ui font-semibold text-ink-strong">考完了嗎？</p>
            <p className="text-meta text-ink-muted tabular-nums">
              「{title}」的目標日期（{examDate}）已過，要封存這次目標或改為下一次考試嗎？
            </p>
            {errorMessage && (
              <p role="alert" className="mt-1 text-meta text-incorrect-ink">
                {errorMessage}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            loading={pendingAction === "archive"}
            disabled={busy}
            onClick={onArchive}
          >
            考完了
          </Button>
          <Button
            variant="gray"
            loading={pendingAction === "reschedule"}
            disabled={busy}
            onClick={onReschedule}
          >
            {nextExam ? `改成下一次考試（${nextExam.sitting}）` : "改成下一次考試"}
          </Button>
          <IconButton label="先維持原狀" disabled={busy} onClick={onDismiss}>
            <X size={18} aria-hidden />
          </IconButton>
        </div>
      </div>
    </aside>
  );
}

/**
 * 掛在主站外框的國考目標生命週期元件（D-4）：
 * 1. 登入時自動把未登入階段存在 localStorage 的目標寫進資料庫（資料庫已有進行中目標時以資料庫為準、不覆蓋，本機那份清掉）
 * 2. 考試日過後第一次進站顯示一次非阻擋「考完了嗎？」詢問，同一個目標只問一次（記在 localStorage），換頁或重整不再打擾
 */
export function PlanLifecycle() {
  const viewer = useViewer();
  const guestPlan = useGuestPlan();
  const isClient = useIsClient();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();

  const [dismissedKeys, setDismissedKeys] = useState<string[]>([]);
  const [pendingAction, setPendingAction] = useState<"archive" | "reschedule" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const syncAttemptedRef = useRef(false);
  const schoolSyncAttemptedRef = useRef(false);
  const schoolArchiveAttemptedRef = useRef(false);

  // 1a. 登入後同步未登入階段存在 localStorage 的國考目標
  useEffect(() => {
    if (!viewer.loggedIn) {
      syncAttemptedRef.current = false;
      return;
    }
    if (viewer.loading || syncAttemptedRef.current) return;

    const pendingGuestPlan = readGuestPlan();
    if (!pendingGuestPlan || !pendingGuestPlan.examDate) return;

    syncAttemptedRef.current = true;
    let alive = true;

    void syncGuestNationalPlan({
      examDate: pendingGuestPlan.examDate,
      scope: pendingGuestPlan.scope,
    }).then((res) => {
      if (!alive) return;
      if (res.ok) {
        clearGuestPlan();
        if (res.outcome === "imported") {
          toast("已將這台裝置的國考目標同步到帳號");
        }
        void viewer.refresh();
        router.refresh();
      } else if (res.code === "invalid") {
        clearGuestPlan();
      }
      // table_unavailable 或暫時 db_error：先保留本機資料，不強制丟棄也不重試迴圈
    });

    return () => {
      alive = false;
    };
  }, [viewer, router, toast]);

  // 1b. 登入後同步未登入階段存在 localStorage 的學校考試目標
  useEffect(() => {
    if (!viewer.loggedIn) {
      schoolSyncAttemptedRef.current = false;
      return;
    }
    if (viewer.loading || schoolSyncAttemptedRef.current) return;

    const pendingGuestSchools = readGuestSchoolPlans();
    if (pendingGuestSchools.length === 0) return;

    schoolSyncAttemptedRef.current = true;
    let alive = true;

    void syncGuestSchoolPlans(
      pendingGuestSchools.map((p) => ({
        title: p.title,
        examDate: p.examDate,
        scope: p.scope,
        status: p.status,
      })),
    ).then((res) => {
      if (!alive) return;
      if (res.ok) {
        clearGuestSchoolPlans();
        if (res.importedCount > 0) {
          toast(`已將這台裝置的 ${res.importedCount} 場學校考試同步到帳號`);
        }
        void viewer.refresh();
        router.refresh();
      }
    });

    return () => {
      alive = false;
    };
  }, [viewer, router, toast]);

  // 1c. 學校考試日期過後自動移到「已結束」（status 改 archived），不詢問
  useEffect(() => {
    if (!isClient || viewer.loading) return;
    if (!viewer.loggedIn) {
      schoolArchiveAttemptedRef.current = false;
      archiveExpiredGuestSchoolPlans(todayTaipeiIso());
      return;
    }
    if (!viewer.hasExpiredSchoolPlans || schoolArchiveAttemptedRef.current) return;

    schoolArchiveAttemptedRef.current = true;
    let alive = true;
    void archiveExpiredSchoolPlans().then((res) => {
      if (!alive || !res.ok) return;
      if (res.archivedCount > 0) {
        void viewer.refresh();
        router.refresh();
      }
    });

    return () => {
      alive = false;
    };
  }, [isClient, viewer, router]);

  // 2. 判斷是否有考試日已過的進行中目標
  const todayIso = isClient ? todayTaipeiIso() : "";
  const candidate =
    !isClient || viewer.loading || pathname === "/plan/new"
      ? null
      : viewer.loggedIn
        ? viewer.activePlan
        : guestPlan;

  const isPast = Boolean(candidate?.examDate && isExamDatePast(candidate.examDate, todayIso));
  const promptKey =
    isPast && candidate && candidate.examDate
      ? endedPromptKey(candidate.id, candidate.examDate)
      : null;

  const alreadyAsked = promptKey ? hasEndedPromptBeenAsked(promptKey) : false;
  const shownPath = promptKey ? shownInCurrentLoad.get(promptKey) : undefined;
  const shouldShow = Boolean(
    promptKey &&
      !dismissedKeys.includes(promptKey) &&
      (!alreadyAsked || shownPath === pathname),
  );

  // 首次顯示時立刻記進 localStorage（同一個目標只問一次）；換頁後從本次載入表移除
  useEffect(() => {
    if (!promptKey) return;
    if (shouldShow) {
      if (!shownInCurrentLoad.has(promptKey)) {
        shownInCurrentLoad.set(promptKey, pathname);
      }
      markEndedPromptAsked(promptKey);
      return;
    }
    const prevPath = shownInCurrentLoad.get(promptKey);
    if (prevPath && prevPath !== pathname) {
      shownInCurrentLoad.delete(promptKey);
    }
  }, [promptKey, shouldShow, pathname]);

  if (!shouldShow || !candidate || !candidate.examDate || !promptKey) {
    return null;
  }

  const nextExam = getNextNationalExam(todayIso);

  const dismiss = () => {
    shownInCurrentLoad.delete(promptKey);
    markEndedPromptAsked(promptKey);
    setDismissedKeys((prev) => (prev.includes(promptKey) ? prev : [...prev, promptKey]));
    setErrorMessage(null);
  };

  const handleArchive = async () => {
    setErrorMessage(null);
    if (!viewer.loggedIn) {
      archiveGuestPlan();
      dismiss();
      toast("已封存這次國考目標");
      return;
    }

    setPendingAction("archive");
    try {
      const res = await archiveNationalPlan(candidate.id);
      if (!res.ok) {
        setErrorMessage(res.reason);
        return;
      }
      dismiss();
      toast("已封存這次國考目標，作答紀錄會保留");
      await viewer.refresh();
      router.refresh();
    } finally {
      setPendingAction(null);
    }
  };

  const handleReschedule = async () => {
    setErrorMessage(null);
    if (!nextExam) {
      dismiss();
      router.push("/plan/new");
      return;
    }

    if (!viewer.loggedIn) {
      if (!guestPlan) {
        dismiss();
        router.push("/plan/new");
        return;
      }
      saveGuestPlan({ examDate: nextExam.date, scope: guestPlan.scope });
      dismiss();
      toast(`已將考試日期改為 ${nextExam.sitting}（${nextExam.date}）`);
      return;
    }

    setPendingAction("reschedule");
    try {
      const res = await updateNationalPlanDate(candidate.id, nextExam.date);
      if (!res.ok) {
        setErrorMessage(res.reason);
        return;
      }
      dismiss();
      toast(`已將考試日期改為 ${nextExam.sitting}（${nextExam.date}）`);
      await viewer.refresh();
      router.refresh();
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <ExamEndedBanner
      title={candidate.title}
      examDate={candidate.examDate}
      nextExam={nextExam}
      pendingAction={pendingAction}
      errorMessage={errorMessage}
      onArchive={() => void handleArchive()}
      onReschedule={() => void handleReschedule()}
      onDismiss={dismiss}
    />
  );
}
