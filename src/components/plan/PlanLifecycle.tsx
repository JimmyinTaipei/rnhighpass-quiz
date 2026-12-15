"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarCheck, X } from "lucide-react";
import { Dialog, useToast } from "@/components/ui/overlays";
import { Button, IconButton } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { getNextNationalExam, todayTaipeiIso, type ExamCalendarEntry } from "@/data/exam-calendar";
import { removeLegacyGuestPlanKeys } from "@/lib/legacy-guest-plan";
import {
  archiveExpiredSchoolPlans,
  archiveNationalPlan,
  deleteNationalPlan,
  updateNationalPlanDate,
} from "@/lib/plan-actions";
import { hasEndedPromptBeenAsked, markEndedPromptAsked } from "@/lib/plan-ended-prompt";
import { endedPromptKey, isExamDatePast } from "@/lib/plans";
import { useIsClient } from "@/lib/use-is-client";

/** 記錄本次載入中已顯示過詢問的頁面，避免 React StrictMode 重複掛載立刻隱藏，同時換頁即收起 */
const shownInCurrentLoad = new Map<string, string>();

export interface ExamEndedBannerProps {
  title: string;
  examDate: string;
  nextExam: ExamCalendarEntry | null;
  pendingAction: "archive" | "reschedule" | "delete" | null;
  errorMessage?: string | null;
  onArchive: () => void;
  onReschedule: () => void;
  /** 「刪除這個目標」：由外層開確認對話框 */
  onDelete: () => void;
  onDismiss: () => void;
}

/**
 * 考試日過後的非阻擋詢問條（D-4）：
 * 考試日隔天起問一次「考完了嗎？」→ 封存（回到一般瀏覽）、改成下一次考試日或刪除這個目標；不回答就維持原狀，不擋畫面。
 */
export function ExamEndedBanner({
  title,
  examDate,
  nextExam,
  pendingAction,
  errorMessage,
  onArchive,
  onReschedule,
  onDelete,
  onDismiss,
}: ExamEndedBannerProps) {
  const busy = pendingAction !== null;

  return (
    <aside
      aria-label="考試結束確認"
      className="border-b border-line bg-card"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <CalendarCheck size={18} aria-hidden className="mt-0.5 shrink-0 text-blue-accent" />
          <div className="min-w-0">
            <p className="text-ui font-semibold text-ink-strong">考完了嗎？</p>
            <p className="text-meta text-ink-muted tabular-nums">
              「{title}」的目標日期（{examDate}）已過，要封存這次目標、改為下一次考試或刪除嗎？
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
            variant="gray"
            loading={pendingAction === "reschedule"}
            disabled={busy}
            onClick={onReschedule}
          >
            {nextExam ? `改成下一次考試（${nextExam.sitting}）` : "改成下一次考試"}
          </Button>
          <Button variant="plain" disabled={busy} onClick={onDelete}>
            刪除這個目標
          </Button>
          <Button
            variant="primary"
            loading={pendingAction === "archive"}
            disabled={busy}
            onClick={onArchive}
          >
            考完了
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
 * 掛在主站外框的國考目標生命週期元件（D-4、16b）：
 * 1. 未登入不能建立目標（批次 26）；舊版留在裝置上的本機目標載入時靜默刪除，不搬、不提示
 * 2. 學校考試考試日隔天起自動歸檔（status 改 archived），不詢問（歸到目標頁的「已結束」，隨時可在那裡刪除）
 * 3. 國考目標考試日隔天起第一次進站顯示一次非阻擋「考完了嗎？」詢問（封存／改期／刪除），同一個目標只問一次（記在 localStorage），換頁或重整不再打擾
 */
export function PlanLifecycle() {
  const viewer = useViewer();
  const isClient = useIsClient();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();

  const [dismissedKeys, setDismissedKeys] = useState<string[]>([]);
  const [pendingAction, setPendingAction] = useState<"archive" | "reschedule" | "delete" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmDeleteNational, setConfirmDeleteNational] = useState(false);
  const schoolArchiveAttemptedRef = useRef(false);

  // 0. 舊版未登入本機目標：靜默刪除（只在客戶端載入時跑一次）
  useEffect(() => {
    removeLegacyGuestPlanKeys();
  }, []);

  // 1. 學校考試日期過後自動移到「已結束」（status 改 archived），不詢問
  useEffect(() => {
    if (!isClient || viewer.loading) return;
    if (!viewer.loggedIn) {
      schoolArchiveAttemptedRef.current = false;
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
    !isClient || viewer.loading || pathname === "/plan/new" || !viewer.loggedIn
      ? null
      : viewer.activePlan;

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

  const nextExam = getNextNationalExam(todayIso);

  const dismiss = () => {
    if (!promptKey) return;
    shownInCurrentLoad.delete(promptKey);
    markEndedPromptAsked(promptKey);
    setDismissedKeys((prev) => (prev.includes(promptKey) ? prev : [...prev, promptKey]));
    setErrorMessage(null);
  };

  const handleArchive = async () => {
    if (!candidate) return;
    setErrorMessage(null);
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
    if (!candidate) return;
    setErrorMessage(null);
    if (!nextExam) {
      dismiss();
      router.push("/plan/new");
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

  const handleDeleteNational = async () => {
    if (!candidate) return;
    setErrorMessage(null);
    setPendingAction("delete");
    try {
      const res = await deleteNationalPlan(candidate.id);
      if (!res.ok) {
        setErrorMessage(res.reason);
        setConfirmDeleteNational(false);
        return;
      }
      setConfirmDeleteNational(false);
      dismiss();
      toast("已刪除國考目標，作答紀錄、錯題與收藏都會保留");
      await viewer.refresh();
      router.refresh();
    } finally {
      setPendingAction(null);
    }
  };

  const showNational = shouldShow && candidate && candidate.examDate && promptKey;

  return (
    <>
      {showNational && (
        <ExamEndedBanner
          title={candidate.title}
          examDate={candidate.examDate!}
          nextExam={nextExam}
          pendingAction={pendingAction}
          errorMessage={errorMessage}
          onArchive={() => void handleArchive()}
          onReschedule={() => void handleReschedule()}
          onDelete={() => setConfirmDeleteNational(true)}
          onDismiss={dismiss}
        />
      )}
      <Dialog
        open={confirmDeleteNational}
        onClose={() => {
          if (pendingAction !== "delete") setConfirmDeleteNational(false);
        }}
        title={`刪除國考目標（${candidate?.examDate ?? "未設日期"}）`}
        actions={
          <>
            <Button variant="plain" disabled={pendingAction === "delete"} onClick={() => setConfirmDeleteNational(false)}>
              取消
            </Button>
            <Button variant="danger" loading={pendingAction === "delete"} onClick={() => void handleDeleteNational()}>
              確定刪除
            </Button>
          </>
        }
      >
        <p className="text-ui text-ink">
          會刪除「{candidate?.title}」這個國考目標。刪除後無法復原，作答紀錄、錯題與收藏都會保留。
        </p>
      </Dialog>
    </>
  );
}
