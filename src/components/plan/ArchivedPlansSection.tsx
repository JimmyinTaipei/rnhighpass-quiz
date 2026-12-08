"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calendar, RotateCcw, Trash2 } from "lucide-react";
import { SchoolPlanCard } from "@/components/plan/SchoolPlanSection";
import { Dialog, useToast } from "@/components/ui/overlays";
import {
  Badge,
  Button,
  Card,
  Disclosure,
  Notice,
  ProgressBar,
} from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { scopeRangeLabel } from "@/lib/global-scope";
import {
  deleteGuestNationalPlan,
  deleteGuestSchoolPlan,
  reactivateGuestNationalPlan,
} from "@/lib/guest-plan";
import {
  deleteNationalPlan,
  deleteSchoolPlan,
  reactivateNationalPlan,
} from "@/lib/plan-actions";
import {
  computeNationalPlanAnalytics,
  fromCompactAnswerEntries,
  sortArchivedPlans,
  type AnyUserPlan,
  type CompactAnswerEntry,
  type NationalPlan,
  type PlanAnswerRecord,
  type SchoolPlan,
} from "@/lib/plans";
import { usePreferences } from "@/lib/preferences";
import type { QuizIndex } from "@/lib/quiz-index";
import { EXAM_GROUP_ORDER } from "@/lib/subject-groups";
import type { Chapter, Subject } from "@/lib/types";

interface ArchivedPlansSectionProps {
  archivedNationalPlans: NationalPlan[];
  archivedSchoolPlans: SchoolPlan[];
  hasActiveNational: boolean;
  subjects: Subject[];
  chapters: Chapter[];
  answerEntries: CompactAnswerEntry[];
  index: QuizIndex | null;
  todayIso: string;
  defaultOpen?: boolean;
  isGuest?: boolean;
  isDemo?: boolean;
}

/**
 * `/plan` 統一「已結束」區塊（A-6）：
 * - 將已封存的國考目標與已結束的學校考試合併列出，依考試日期新到舊排序
 * - 已封存國考：顯示名稱、考試日期、範圍，可計算時一併顯示完成數與正確率；
 *   無進行中國考時可「重新啟用」，已有進行中國考時提示先封存目前的目標；隨時可「刪除」
 * - 已結束學校考試：沿用 SchoolPlanCard，支援修改與刪除
 */
export function ArchivedPlansSection({
  archivedNationalPlans,
  archivedSchoolPlans,
  hasActiveNational,
  subjects,
  chapters,
  answerEntries,
  index,
  todayIso,
  defaultOpen = false,
  isGuest = false,
  isDemo = false,
}: ArchivedPlansSectionProps) {
  const router = useRouter();
  const viewer = useViewer();
  const toast = useToast();
  const prefs = usePreferences();

  const [reactivatingId, setReactivatingId] = useState<string | null>(null);
  const [reactivateError, setReactivateError] = useState<string | null>(null);
  const [reactivating, startReactivate] = useTransition();

  const [deleteTarget, setDeleteTarget] = useState<AnyUserPlan | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects],
  );
  const chapterById = useMemo(
    () => new Map(chapters.map((c) => [c.id, c])),
    [chapters],
  );
  const records = useMemo(() => fromCompactAnswerEntries(answerEntries), [answerEntries]);

  const combined = useMemo<AnyUserPlan[]>(
    () => sortArchivedPlans<AnyUserPlan>([...archivedNationalPlans, ...archivedSchoolPlans]),
    [archivedNationalPlans, archivedSchoolPlans],
  );

  if (combined.length === 0) return null;

  const handleReactivate = (plan: NationalPlan) => {
    setReactivateError(null);
    if (isDemo) {
      toast("本機預覽模式不會寫入資料庫");
      return;
    }
    if (isGuest) {
      const res = reactivateGuestNationalPlan(plan.id);
      if (!res.ok) {
        setReactivateError(res.reason);
        return;
      }
      toast("已重新啟用國考目標");
      return;
    }

    setReactivatingId(plan.id);
    startReactivate(async () => {
      try {
        const res = await reactivateNationalPlan(plan.id);
        if (!res.ok) {
          setReactivateError(res.reason);
          return;
        }
        toast("已重新啟用國考目標");
        await viewer.refresh();
        router.refresh();
      } finally {
        setReactivatingId(null);
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    if (isDemo) {
      setDeleteTarget(null);
      toast("本機預覽模式不會寫入資料庫");
      return;
    }
    if (isGuest) {
      if (deleteTarget.kind === "national") {
        deleteGuestNationalPlan(deleteTarget.id);
        toast("已刪除國考目標");
      } else {
        deleteGuestSchoolPlan(deleteTarget.id);
        toast("已刪除學校考試目標");
      }
      setDeleteTarget(null);
      return;
    }

    startDelete(async () => {
      const res =
        deleteTarget.kind === "national"
          ? await deleteNationalPlan(deleteTarget.id)
          : await deleteSchoolPlan(deleteTarget.id);
      if (!res.ok) {
        setDeleteError(res.reason);
        return;
      }
      const deletedKind = deleteTarget.kind;
      setDeleteTarget(null);
      toast(
        deletedKind === "national"
          ? "已刪除國考目標，作答紀錄、錯題與收藏都會保留"
          : "已刪除學校考試目標，作答紀錄、錯題與收藏都會保留",
      );
      await viewer.refresh();
      router.refresh();
    });
  };

  return (
    <section aria-label="已結束的考試目標" className="border-t border-line pt-6">
      <Disclosure
        title="已結束"
        meta={`${combined.length} 筆`}
        defaultOpen={defaultOpen}
      >
        <p className="mb-3 text-meta text-ink-muted">
          封存的國考目標與已過期的學校考試會收在這裡，依考試日期由新到舊排列，作答紀錄、錯題與收藏都會保留
        </p>

        {reactivateError && (
          <Notice tone="incorrect" className="mb-3">
            {reactivateError}
          </Notice>
        )}

        <div className="space-y-4">
          {combined.map((plan) =>
            plan.kind === "national" ? (
              <ArchivedNationalPlanCard
                key={plan.id}
                plan={plan}
                index={index}
                records={records}
                isGuest={isGuest}
                hasActiveNational={hasActiveNational}
                reactivating={reactivating && reactivatingId === plan.id}
                busy={reactivating}
                onReactivate={() => handleReactivate(plan)}
                onRequestDelete={() => {
                  setDeleteError(null);
                  setDeleteTarget(plan);
                }}
              />
            ) : (
              <SchoolPlanCard
                key={plan.id}
                plan={plan}
                subject={subjectById.get(plan.scope.subjectId) ?? null}
                chapterById={chapterById}
                index={index}
                globalScope={prefs.scope}
                records={records}
                todayIso={todayIso}
                isGuest={isGuest}
                archived
                onRequestDelete={() => {
                  setDeleteError(null);
                  setDeleteTarget(plan);
                }}
              />
            ),
          )}
        </div>
      </Disclosure>

      <Dialog
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title={deleteTarget?.kind === "national" ? "刪除國考目標" : "刪除學校考試目標"}
        actions={
          <>
            <Button variant="plain" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
              確定刪除
            </Button>
          </>
        }
      >
        <p className="text-ui text-ink">
          {deleteTarget?.kind === "national"
            ? "刪除後無法復原，作答紀錄、錯題與收藏都會保留。"
            : `會刪除「${deleteTarget?.title}」這筆考試目標。刪除後無法復原，作答紀錄、錯題與收藏都會保留。`}
        </p>
        {deleteError && (
          <Notice tone="incorrect" className="mt-3">
            {deleteError}
          </Notice>
        )}
      </Dialog>
    </section>
  );
}

interface ArchivedNationalPlanCardProps {
  plan: NationalPlan;
  index: QuizIndex | null;
  records: readonly PlanAnswerRecord[];
  isGuest: boolean;
  hasActiveNational: boolean;
  reactivating: boolean;
  busy: boolean;
  onReactivate: () => void;
  onRequestDelete: () => void;
}

function ArchivedNationalPlanCard({
  plan,
  index,
  records,
  isGuest,
  hasActiveNational,
  reactivating,
  busy,
  onReactivate,
  onRequestDelete,
}: ArchivedNationalPlanCardProps) {
  const analytics = useMemo(
    () => (!isGuest && index ? computeNationalPlanAnalytics(index, plan.scope, records) : null),
    [isGuest, index, plan.scope, records],
  );

  const rangeText = scopeRangeLabel({ from: plan.scope.from, to: plan.scope.to });
  const groupCountText =
    plan.scope.groups.length === EXAM_GROUP_ORDER.length
      ? "5 考科全選"
      : `${plan.scope.groups.length} 考科`;
  const overallPct =
    analytics && analytics.overall.questionCount > 0
      ? Math.round((analytics.overall.answeredCount / analytics.overall.questionCount) * 100)
      : 0;

  return (
    <Card padding="md" className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-title font-bold text-ink-strong">{plan.title}</h3>
            <Badge tone="blue">國考</Badge>
            <Badge tone="neutral">已封存</Badge>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-meta text-ink-muted tabular-nums">
            <span className="inline-flex items-center gap-1 font-medium text-ink-strong">
              <Calendar size={14} aria-hidden className="text-blue-accent" />
              {plan.examDate ? `${plan.examDate}・已封存` : "未設日期・已封存"}
            </span>
            <span aria-hidden>｜</span>
            <span>
              範圍：{rangeText}（{groupCountText}）
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {!hasActiveNational && (
            <Button
              variant="gray"
              icon={RotateCcw}
              loading={reactivating}
              disabled={busy}
              onClick={onReactivate}
            >
              重新啟用
            </Button>
          )}
          <Button variant="danger" icon={Trash2} disabled={busy} onClick={onRequestDelete}>
            刪除
          </Button>
        </div>
      </div>

      {analytics && (
        <div className="space-y-2 rounded-btn bg-inset px-3.5 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-meta tabular-nums">
            <span className="font-semibold text-ink-strong">
              已完成 {analytics.overall.answeredCount.toLocaleString("zh-TW")}／
              {analytics.overall.questionCount.toLocaleString("zh-TW")} 題（{overallPct}%）
            </span>
            <span className="text-ink-muted">
              {analytics.overall.accuracy !== null
                ? `已作答正確率 ${analytics.overall.accuracy}%（${analytics.overall.correctCount.toLocaleString("zh-TW")}／${analytics.overall.answeredCount.toLocaleString("zh-TW")} 題）`
                : "尚未作答"}
            </span>
          </div>
          <ProgressBar
            value={analytics.overall.answeredCount}
            max={analytics.overall.questionCount || 1}
            label={`${plan.title}完成進度`}
            tone={
              analytics.overall.questionCount > 0 &&
              analytics.overall.answeredCount >= analytics.overall.questionCount
                ? "correct"
                : "blue"
            }
          />
        </div>
      )}

      {hasActiveNational && (
        <p className="text-meta text-ink-muted">
          已有進行中的國考目標，請先封存目前的目標才能重新啟用
        </p>
      )}
    </Card>
  );
}
