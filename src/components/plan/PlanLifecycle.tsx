"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { CalendarCheck, X } from "lucide-react";
import { Dialog, useToast } from "@/components/ui/overlays";
import { Button, IconButton, buttonClass } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { getNextNationalExam, todayTaipeiIso, type ExamCalendarEntry } from "@/data/exam-calendar";
import { removeLegacyGuestPlanKeys } from "@/lib/legacy-guest-plan";
import {
  archiveExpiredSchoolPlans,
  archiveNationalPlan,
  deleteNationalPlan,
  deleteSchoolPlan,
  updateNationalPlanDate,
  type ArchivedSchoolPlanBrief,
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
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-3">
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

export interface SchoolEndedBannerProps {
  plans: Pick<ArchivedSchoolPlanBrief, "id" | "title">[];
  pending?: boolean;
  errorMessage?: string | null;
  /** 只有一場時的「刪除」：由外層開確認對話框 */
  onDelete: () => void;
  onKeep: () => void;
}

/**
 * 學校考試考完後的詢問條：封存本身是自動的（考試日隔天起），這裡另外問一次要不要刪除。
 * 一場：「〈名稱〉已經考完，要刪除嗎？」＋刪除／保留在已結束；多場合成一條，連到目標頁的已結束區逐一查看。
 * 不回答等於保留。
 */
export function SchoolEndedBanner({ plans, pending, errorMessage, onDelete, onKeep }: SchoolEndedBannerProps) {
  if (plans.length === 0) return null;
  const single = plans.length === 1 ? plans[0] : null;
  return (
    <aside aria-label="學校考試結束確認" className="border-b border-line bg-card">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <CalendarCheck size={18} aria-hidden className="mt-0.5 shrink-0 text-blue-accent" />
          <div className="min-w-0">
            <p className="text-ui font-semibold text-ink-strong">
              {single ? `「${single.title}」已經考完，要刪除嗎？` : `有 ${plans.length} 場學校考試已經考完`}
            </p>
            <p className="text-meta text-ink-muted">
              {single
                ? "已移到「已結束」；刪除後作答紀錄、錯題與收藏仍會保留"
                : "都已移到「已結束」，可以逐一查看再決定要不要刪除；不處理就會保留"}
            </p>
            {errorMessage && (
              <p role="alert" className="mt-1 text-meta text-incorrect-ink">
                {errorMessage}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* 順序同國考橫條：左邊是刪除，右邊（主按鈕）是留著 */}
          {single ? (
            <>
              <Button variant="plain" disabled={pending} onClick={onDelete}>
                刪除
              </Button>
              <Button variant="primary" disabled={pending} onClick={onKeep}>
                保留在已結束
              </Button>
            </>
          ) : (
            <>
              <Link href="/plan#archived-plans" onClick={onKeep} className={buttonClass({ variant: "gray" })}>
                逐一查看
              </Link>
              <Button variant="primary" disabled={pending} onClick={onKeep}>
                先保留
              </Button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}

/**
 * 掛在主站外框的國考目標生命週期元件（D-4、16b）：
 * 1. 未登入不能建立目標（批次 26）；舊版留在裝置上的本機目標載入時靜默刪除，不搬、不提示
 * 2. 學校考試考試日隔天起自動歸檔（status 改 archived）；歸檔當下另外問一次「已經考完，要刪除嗎？」（多場合成一條），不回答等於保留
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
  // 剛歸檔的學校考試（詢問「要刪除嗎？」）；null＝沒有要問的
  const [schoolEnded, setSchoolEnded] = useState<ArchivedSchoolPlanBrief[]>([]);
  const [confirmDeleteSchool, setConfirmDeleteSchool] = useState(false);
  const [schoolPending, setSchoolPending] = useState(false);
  const [schoolError, setSchoolError] = useState<string | null>(null);
  const schoolArchiveAttemptedRef = useRef(false);

  // 0. 舊版未登入本機目標：靜默刪除（只在客戶端載入時跑一次）
  useEffect(() => {
    removeLegacyGuestPlanKeys();
  }, []);

  // 1. 學校考試考試日隔天起自動移到「已結束」（status 改 archived）；歸檔後另外問一次要不要刪除
  useEffect(() => {
    if (!isClient || viewer.loading) return;
    if (!viewer.loggedIn) {
      schoolArchiveAttemptedRef.current = false;
      return;
    }
    if (!viewer.hasExpiredSchoolPlans || schoolArchiveAttemptedRef.current) return;

    schoolArchiveAttemptedRef.current = true;
    void archiveExpiredSchoolPlans().then((res) => {
      if (!res.ok || res.archivedCount === 0) return;
      // 同一場只問一次（記在這台裝置，同國考的「已顯示過」）；不回答等於保留
      const toAsk = res.archived.filter((plan) => !hasEndedPromptBeenAsked(endedPromptKey(plan.id, plan.examDate)));
      for (const plan of toAsk) markEndedPromptAsked(endedPromptKey(plan.id, plan.examDate));
      if (toAsk.length > 0) setSchoolEnded(toAsk);
      void viewer.refresh();
      router.refresh();
    });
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

  const keepSchool = () => {
    setSchoolEnded([]);
    setSchoolError(null);
  };

  const handleDeleteSchool = async () => {
    const target = schoolEnded[0];
    if (!target || schoolEnded.length !== 1) return;
    setSchoolError(null);
    setSchoolPending(true);
    try {
      const res = await deleteSchoolPlan(target.id);
      setConfirmDeleteSchool(false);
      if (!res.ok) {
        setSchoolError(res.reason);
        return;
      }
      setSchoolEnded([]);
      toast("已刪除學校考試目標，作答紀錄、錯題與收藏都會保留");
      await viewer.refresh();
      router.refresh();
    } finally {
      setSchoolPending(false);
    }
  };

  const showNational = shouldShow && candidate && candidate.examDate && promptKey;
  const schoolTarget = schoolEnded.length === 1 ? schoolEnded[0] : null;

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
      {schoolEnded.length > 0 && pathname !== "/plan/new" && (
        <SchoolEndedBanner
          plans={schoolEnded}
          pending={schoolPending}
          errorMessage={schoolError}
          onDelete={() => setConfirmDeleteSchool(true)}
          onKeep={keepSchool}
        />
      )}
      <Dialog
        open={confirmDeleteNational}
        onClose={() => {
          if (pendingAction !== "delete") setConfirmDeleteNational(false);
        }}
        title="刪除國考目標"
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
      <Dialog
        open={confirmDeleteSchool}
        onClose={() => {
          if (!schoolPending) setConfirmDeleteSchool(false);
        }}
        title="刪除學校考試目標"
        actions={
          <>
            <Button variant="plain" disabled={schoolPending} onClick={() => setConfirmDeleteSchool(false)}>
              取消
            </Button>
            <Button variant="danger" loading={schoolPending} onClick={() => void handleDeleteSchool()}>
              確定刪除
            </Button>
          </>
        }
      >
        <p className="text-ui text-ink">
          會刪除「{schoolTarget?.title}」這筆考試目標。刪除後無法復原，作答紀錄、錯題與收藏都會保留。
        </p>
      </Dialog>
    </>
  );
}
