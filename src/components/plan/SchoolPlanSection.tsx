"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Calendar, GraduationCap, Pencil, Play, Trash2 } from "lucide-react";
import { PlanWeakChaptersList } from "@/components/plan/PlanWeakChaptersList";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { Dialog, useToast } from "@/components/ui/overlays";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LinkButton,
  Notice,
  ProgressBar,
} from "@/components/ui/primitives";
import { Skeleton } from "@/components/ui/Skeleton";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { daysUntilExam } from "@/data/exam-calendar";
import { scopeRangeLabel } from "@/lib/global-scope";
import { deleteGuestSchoolPlan } from "@/lib/guest-plan";
import { deleteSchoolPlan } from "@/lib/plan-actions";
import {
  MAX_ACTIVE_SCHOOL_PLANS,
  PLAN_WEAK_CHAPTER_MIN_ANSWERED,
  computeSchoolPlanAnalytics,
  computeSchoolWeakChapters,
  PLAN_WEAK_CHAPTER_EXPANDED_LIMIT,
  fromCompactAnswerEntries,
  isSchoolScopeFollowGlobal,
  schoolChapterQuizHref,
  type CompactAnswerEntry,
  type PlanAnswerRecord,
  type SchoolPlan,
} from "@/lib/plans";
import { usePreferences } from "@/lib/preferences";
import type { QuizIndex } from "@/lib/quiz-index";
import { subjectGroup } from "@/lib/subject-groups";
import type { Chapter, Subject } from "@/lib/types";

interface SchoolPlanSectionProps {
  activePlans: SchoolPlan[];
  archivedPlans: SchoolPlan[];
  subjects: Subject[];
  chapters: Chapter[];
  answerEntries: CompactAnswerEntry[];
  index: QuizIndex | null;
  indexError: boolean;
  onRetryIndex: () => void;
  todayIso: string;
  isGuest?: boolean;
  isDemo?: boolean;
}

/**
 * `/plan` 的「學校考試」分頁內容（A-1）：
 * - 進行中學校考試依日期由近到遠排列；每場顯示整體進度＋所選章節清單
 * - 每章顯示完成／題數、正確率與兩個入口：「讀重點」（考點地圖）、「做題」（未做題優先）
 * - 考試日過後自動歸類於下方「已結束」收合區（無進行中場次時自動展開）
 */
export function SchoolPlanSection({
  activePlans,
  archivedPlans,
  subjects,
  chapters,
  answerEntries,
  index,
  indexError,
  onRetryIndex,
  todayIso,
  isGuest = false,
  isDemo = false,
}: SchoolPlanSectionProps) {
  const router = useRouter();
  const viewer = useViewer();
  const toast = useToast();
  const prefs = usePreferences();

  const [deleteTarget, setDeleteTarget] = useState<SchoolPlan | null>(null);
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

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    if (isDemo) {
      setDeleteTarget(null);
      toast("本機預覽模式不會寫入資料庫");
      return;
    }
    if (isGuest) {
      deleteGuestSchoolPlan(deleteTarget.id);
      setDeleteTarget(null);
      toast("已刪除學校考試目標");
      return;
    }

    startDelete(async () => {
      try {
        const res = await deleteSchoolPlan(deleteTarget.id);
        if (!res.ok) {
          setDeleteError(
            res.code === "not_logged_in"
              ? "登入已過期，請重新登入後再試"
              : res.reason,
          );
          return;
        }
        setDeleteTarget(null);
        toast("已刪除學校考試目標，作答紀錄會保留");
        await viewer.refresh();
        router.refresh();
      } catch {
        setDeleteError("連線異常，無法刪除學校考試目標。請確認網路連線後再試一次");
      }
    });
  };

  if (activePlans.length === 0 && archivedPlans.length === 0) {
    return (
      <Card padding="none">
        <EmptyState
          icon={GraduationCap}
          title="還沒有學校考試目標"
          action={
            <LinkButton href="/plan/new?kind=school" variant="primary" size="lg">
              新增學校考試
            </LinkButton>
          }
        >
          設定期中考、期末考或小考的科目與章節範圍，首頁會顯示倒數與已完成題數，也能逐章讀重點、練還沒做的題
        </EmptyState>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {isGuest && (
        <Notice
          tone="blue"
          action={<GoogleLoginButton next="/plan?tab=school" compact />}
        >
          目前未登入，目標暫存在這台裝置；登入後可確認是否加入帳號並開始記錄各章完成數與正確率
        </Notice>
      )}

      {indexError && (
        <Notice
          tone="incorrect"
          action={
            <Button variant="plain" onClick={onRetryIndex}>
              重試
            </Button>
          }
        >
          讀不到題庫索引，無法計算各章題數與進度。請確認網路連線後再試一次
        </Notice>
      )}

      {activePlans.length > 0 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-meta text-ink-muted tabular-nums">
            <span>
              進行中 {activePlans.length}／{MAX_ACTIVE_SCHOOL_PLANS} 場（依考試日期由近到遠）
            </span>
          </div>

          {activePlans.map((plan) => (
            <SchoolPlanCard
              key={plan.id}
              plan={plan}
              subject={subjectById.get(plan.scope.subjectId) ?? null}
              subjectById={subjectById}
              chapterById={chapterById}
              index={index}
              globalScope={prefs.scope}
              records={records}
              todayIso={todayIso}
              isGuest={isGuest}
              archived={false}
              onRequestDelete={() => {
                setDeleteError(null);
                setDeleteTarget(plan);
              }}
            />
          ))}
        </div>
      ) : (
        <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-ui text-ink-muted">
            目前沒有進行中的學校考試，已過期的場次都收在下方「已結束」
          </p>
          <LinkButton href="/plan/new?kind=school" variant="gray">
            新增學校考試
          </LinkButton>
        </Card>
      )}

      <Dialog
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="刪除學校考試目標"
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
          會刪除「{deleteTarget?.title}」這筆考試目標。刪除後無法復原，作答紀錄、錯題與收藏都會保留。
        </p>
        {deleteError && (
          <Notice tone="incorrect" className="mt-3">
            {deleteError}
          </Notice>
        )}
      </Dialog>
    </div>
  );
}

export interface SchoolPlanCardProps {
  plan: SchoolPlan;
  subject: Subject | null;
  subjectById?: Map<string, Subject>;
  chapterById: Map<number, Chapter>;
  index: QuizIndex | null;
  globalScope: { from: string | null; to: string | null } | null;
  records: readonly PlanAnswerRecord[];
  todayIso: string;
  isGuest: boolean;
  archived: boolean;
  onRequestDelete: () => void;
}

export function SchoolPlanCard({
  plan,
  subject,
  subjectById,
  chapterById,
  index,
  globalScope,
  records,
  todayIso,
  isGuest,
  archived,
  onRequestDelete,
}: SchoolPlanCardProps) {
  const group = subject ? subjectGroup(subject) : undefined;
  const fallbackSubjectMap = useMemo(
    () => subjectById ?? new Map(subject ? [[subject.id, subject]] : []),
    [subjectById, subject],
  );
  const orderedChapters = useMemo(() => {
    return plan.scope.chapterIds
      .map((id) => chapterById.get(id))
      .filter((c): c is Chapter => Boolean(c))
      .sort((a, b) => a.order_index - b.order_index);
  }, [plan.scope.chapterIds, chapterById]);

  const analytics = useMemo(
    () =>
      index
        ? computeSchoolPlanAnalytics(index, plan.scope, globalScope, isGuest ? [] : records)
        : null,
    [index, plan.scope, globalScope, isGuest, records],
  );

  const weakChapters = useMemo(
    () => (!isGuest && !archived && analytics ? computeSchoolWeakChapters(analytics, PLAN_WEAK_CHAPTER_EXPANDED_LIMIT) : []),
    [isGuest, archived, analytics],
  );

  const days = plan.examDate ? daysUntilExam(plan.examDate, todayIso) : null;
  const countdownText = archived
    ? "已結束"
    : days === null
      ? "未設日期"
      : days > 0
        ? `還有 ${days} 天`
        : days === 0
          ? "就是今天"
          : `已過 ${Math.abs(days)} 天`;

  const followGlobal = isSchoolScopeFollowGlobal(plan.scope);
  const rangeText = scopeRangeLabel(
    followGlobal ? globalScope : { from: plan.scope.from, to: plan.scope.to },
    index?.sittings,
  );
  const scopeLabel = followGlobal ? `跟隨全域（${rangeText}）` : `全部歷年（${rangeText}）`;
  const overallPct =
    analytics && analytics.total > 0
      ? Math.round((analytics.answered / analytics.total) * 100)
      : 0;

  return (
    <div id={`school-plan-${plan.id}`} data-group={group} className="scroll-mt-6">
      <Card padding="md" className="space-y-4">
        {/* 卡片頁首 */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-title font-bold text-ink-strong">{plan.title}</h2>
              {subject && <Badge tone="subject">{subject.name}</Badge>}
              {archived && <Badge tone="neutral">已結束</Badge>}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-meta text-ink-muted tabular-nums">
              <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-ink-strong">
                <Calendar size={14} aria-hidden className="shrink-0 text-subj-accent" />
                {plan.examDate ? `${plan.examDate}・${countdownText}` : countdownText}
              </span>
              <span aria-hidden className="hidden sm:inline">・</span>
              <span>梯次：{scopeLabel}</span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <LinkButton
              href={`/plan/new?kind=school&edit=${encodeURIComponent(plan.id)}`}
              variant="gray"
              icon={Pencil}
            >
              修改
            </LinkButton>
            <Button variant="danger" icon={Trash2} onClick={onRequestDelete}>
              刪除
            </Button>
          </div>
        </div>

        {/* 整體進度 */}
        {!analytics ? (
          <div className="space-y-2" aria-busy="true">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-1.5 w-full" />
          </div>
        ) : isGuest ? (
          <p className="rounded-btn bg-inset px-3 py-2 text-meta text-ink-muted tabular-nums">
            範圍內共{" "}
            <strong className="font-semibold text-ink-strong">
              {analytics.total.toLocaleString("zh-TW")}
            </strong>{" "}
            題・{orderedChapters.length} 章（登入後開始記錄各章進度與正確率）
          </p>
        ) : (
          <div className="space-y-2 rounded-btn bg-inset px-3.5 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-meta tabular-nums">
              <span className="font-semibold text-ink-strong">
                已完成 {analytics.answered.toLocaleString("zh-TW")}／
                {analytics.total.toLocaleString("zh-TW")} 題（{overallPct}%）
              </span>
              <span className="text-ink-muted">
                {analytics.accuracy !== null
                  ? `已作答正確率 ${analytics.accuracy}%（${analytics.correct.toLocaleString("zh-TW")}／${analytics.answered.toLocaleString("zh-TW")} 題）`
                  : "尚未作答"}
              </span>
            </div>
            <ProgressBar
              value={analytics.answered}
              max={analytics.total || 1}
              label={`${plan.title}整體完成進度`}
              tone={analytics.total > 0 && analytics.answered >= analytics.total ? "correct" : "subject"}
            />
          </div>
        )}

        {/* 章節弱點（A-3：進行中學校考試且已登入時顯示） */}
        {!isGuest && !archived && analytics && (weakChapters.length > 0 || analytics.answered > 0) && (
          <div className="space-y-2.5 rounded-btn bg-inset px-3.5 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-ui font-semibold text-ink-strong">章節弱點</h3>
              <span className="text-meta text-ink-muted tabular-nums">
                作答 ≥ {PLAN_WEAK_CHAPTER_MIN_ANSWERED} 題・正確率由低到高
              </span>
            </div>
            <PlanWeakChaptersList
              items={weakChapters}
              chapterById={chapterById}
              subjectById={fallbackSubjectMap}
              planKind="school"
              scopeFrom={plan.scope.from}
              scopeTo={plan.scope.to}
              sittings={index?.sittings}
              emptyMessage={`目前這場考試沒有作答滿 ${PLAN_WEAK_CHAPTER_MIN_ANSWERED} 題且有錯題的章節`}
            />
          </div>
        )}

        {/* 所選章節各一列 */}
        <ul className="divide-y divide-line">
          {orderedChapters.map((ch) => {
            const prog = analytics?.byChapter[ch.id] ?? null;
            const allDone = !isGuest && prog !== null && prog.total > 0 && prog.unanswered === 0;
            const quizHref = schoolChapterQuizHref(ch.id, plan.scope, {
              unansweredOnly: isGuest || !allDone,
              returnToPlan: true,
            });
            return (
              <li
                key={ch.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 py-3 first:pt-1 last:pb-0"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-meta font-medium text-subj-ink tabular-nums">
                      {ch.chapter_no}
                    </span>
                    <span className="text-ui font-medium text-ink-strong">{ch.title}</span>
                    {allDone && <Badge tone="correct">已完成</Badge>}
                  </div>

                  {!prog ? (
                    <Skeleton className="h-3.5 w-36" />
                  ) : isGuest ? (
                    <p className="text-meta text-ink-muted tabular-nums">
                      範圍內主章 {prog.total.toLocaleString("zh-TW")} 題
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-meta tabular-nums">
                        <span className="font-medium text-ink-strong">
                          已完成 {prog.answered.toLocaleString("zh-TW")}／
                          {prog.total.toLocaleString("zh-TW")} 題
                        </span>
                        <span className="text-ink-muted">
                          {prog.accuracy !== null ? `正確率 ${prog.accuracy}%` : "正確率 —"}
                        </span>
                      </div>
                      <ProgressBar
                        value={prog.answered}
                        max={prog.total || 1}
                        label={`${ch.chapter_no} ${ch.title}完成進度`}
                        tone={allDone ? "correct" : "subject"}
                        className="max-w-sm"
                      />
                    </>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <LinkButton
                    href={`/chapters/${ch.id}?view=map`}
                    variant="gray"
                    icon={BookOpen}
                  >
                    讀重點
                  </LinkButton>
                  <LinkButton href={quizHref} variant="soft" icon={Play}>
                    {allDone ? "重做" : "做題"}
                  </LinkButton>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
