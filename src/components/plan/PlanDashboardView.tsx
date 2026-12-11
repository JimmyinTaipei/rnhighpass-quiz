"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, Calendar, Pencil, Play, Trash2 } from "lucide-react";
import { PaperGrid } from "@/components/plan/PaperGrid";
import { PlanWeakChaptersList } from "@/components/plan/PlanWeakChaptersList";
import { Dialog, useToast } from "@/components/ui/overlays";
import { PageHeader } from "@/components/ui/page";
import {
  Badge,
  Button,
  Card,
  LinkButton,
  Notice,
  ProgressBar,
  SectionTitle,
} from "@/components/ui/primitives";
import { Skeleton } from "@/components/ui/Skeleton";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { daysUntilExam } from "@/data/exam-calendar";
import { scopeRangeLabel } from "@/lib/global-scope";
import { archiveNationalPlan, deleteNationalPlan } from "@/lib/plan-actions";
import {
  PLAN_WEAK_CHAPTER_MIN_ANSWERED,
  computeNationalPlanAnalytics,
  computeNationalWeakChapters,
  PLAN_WEAK_CHAPTER_EXPANDED_LIMIT,
  fromCompactAnswerEntries,
  mockExamPaperHref,
  paperUnansweredQuizHref,
  pickContinuePaper,
  planContinueHref,
  type CompactAnswerEntry,
  type UserPlan,
} from "@/lib/plans";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS, EXAM_GROUP_ORDER, type ExamGroupId } from "@/lib/subject-groups";
import type { Chapter, Subject } from "@/lib/types";

interface PlanDashboardViewProps {
  plan: UserPlan;
  subjects: Subject[];
  chapters: Chapter[];
  /** 來自 getAnswerData().states 的精簡紀錄（server 一次讀完，不逐卷查詢） */
  answerEntries: CompactAnswerEntry[];
  /** 由 server 傳入台北今日 YYYY-MM-DD */
  todayIso: string;
  /** 僅限本機開發預覽時顯示提示條 */
  isDemo?: boolean;
  /** 嵌在 PlanHubView 分頁內時，改用 h2 避免一頁出現兩個 h1 */
  embedded?: boolean;
}

/**
 * 國考目標頁 `/plan` 主內容（D-3）：
 * - 瀏覽器端讀取快取的 public/quiz-index.json，搭配 server 一次傳入的作答狀態計算：
 *   1. 頁首（考試日期、倒數天數、範圍、「繼續」「修改」）
 *   2. 5 考科進度與正確率（最近一次答對比例，只算有作答的題）
 *   3. 共用考卷方格 <PaperGrid />
 */
export function PlanDashboardView({
  plan,
  subjects,
  chapters,
  answerEntries,
  todayIso,
  isDemo = false,
  embedded = false,
}: PlanDashboardViewProps) {
  const router = useRouter();
  const viewer = useViewer();
  const toast = useToast();
  const [index, setIndex] = useState<QuizIndex | null>(null);
  const [indexError, setIndexError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [archiving, startArchive] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  useEffect(() => {
    let alive = true;
    loadIndex().then(
      (data) => {
        if (alive) {
          setIndex(data);
          setIndexError(false);
        }
      },
      () => {
        if (alive) setIndexError(true);
      },
    );
    return () => {
      alive = false;
    };
  }, [attempt]);

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects],
  );
  const chapterById = useMemo(
    () => new Map(chapters.map((c) => [c.id, c])),
    [chapters],
  );

  const records = useMemo(() => fromCompactAnswerEntries(answerEntries), [answerEntries]);

  const analytics = useMemo(
    () => (index ? computeNationalPlanAnalytics(index, plan.scope, records) : null),
    [index, plan.scope, records],
  );

  const weakChapters = useMemo(
    () => (index ? computeNationalWeakChapters(index, plan.scope, records, PLAN_WEAK_CHAPTER_EXPANDED_LIMIT) : []),
    [index, plan.scope, records],
  );

  const continueTarget = useMemo(
    () => (analytics ? pickContinuePaper(analytics) : null),
    [analytics],
  );

  const getCellLinks = useCallback(
    (sitting: string, group: ExamGroupId) => ({
      mockExamHref: mockExamPaperHref(sitting, group),
      unansweredHref: paperUnansweredQuizHref(sitting, group),
    }),
    [],
  );

  const days = plan.examDate ? daysUntilExam(plan.examDate, todayIso) : null;
  const countdownText =
    days === null
      ? "尚未設定日期"
      : days > 0
        ? `還有 ${days} 天`
        : days === 0
          ? "就是今天"
          : `已過 ${Math.abs(days)} 天`;

  const rangeText = scopeRangeLabel({ from: plan.scope.from, to: plan.scope.to });
  const groupCountText =
    plan.scope.groups.length === EXAM_GROUP_ORDER.length
      ? "5 考科全選"
      : `${plan.scope.groups.length} 考科`;

  const overallPct =
    analytics && analytics.overall.questionCount > 0
      ? Math.round((analytics.overall.answeredCount / analytics.overall.questionCount) * 100)
      : 0;

  const headerMeta = (
    <div className="mt-1 flex flex-col gap-y-1 text-ui text-ink-muted tabular-nums sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
      <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap text-ink-strong">
        <Calendar size={15} aria-hidden className="text-blue-accent" />
        {plan.examDate ? `${plan.examDate}・${countdownText}` : countdownText}
      </span>
      <span aria-hidden className="max-sm:hidden">｜</span>
      <span className="whitespace-nowrap">範圍：{rangeText}（{groupCountText}）</span>
    </div>
  );

  const headerActions = (
    <>
      <LinkButton href="/plan/new?kind=national" variant="gray" size="lg" icon={Pencil}>
        修改
      </LinkButton>
      {continueTarget ? (
        <LinkButton
          href={planContinueHref(continueTarget)}
          variant="primary"
          size="lg"
          icon={Play}
        >
          繼續
        </LinkButton>
      ) : analytics ? (
        <Badge tone="correct">範圍內全部完成</Badge>
      ) : null}
    </>
  );

  return (
    <div className="space-y-6">
      {isDemo && !embedded && (
        <Notice tone="warning">
          本機開發預覽（使用假目標與假作答紀錄，不會寫入資料庫）
        </Notice>
      )}

      {embedded ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-title font-bold text-ink-strong">{plan.title}</h2>
            {headerMeta}
          </div>
          {/* 手機：資訊維持一行一項，按鈕放到下一排（批次 B 35-13） */}
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{headerActions}</div>
        </div>
      ) : (
        <PageHeader
          className="mb-0"
          subtitle="國考目標"
          title={plan.title}
          meta={headerMeta}
          actions={headerActions}
        />
      )}

      {indexError ? (
        <Notice
          tone="incorrect"
          action={
            <Button variant="plain" onClick={() => setAttempt((n) => n + 1)}>
              重試
            </Button>
          }
        >
          讀不到題庫索引，無法計算各考科與考卷進度。請確認網路連線後再試一次
        </Notice>
      ) : !analytics ? (
        <div className="space-y-6" aria-busy="true" aria-label="計算進度中">
          <Card padding="md" className="space-y-3">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-4 w-56" />
          </Card>
          <Card padding="md" className="space-y-4">
            <Skeleton className="h-5 w-28" />
            {EXAM_GROUP_ORDER.map((g) => (
              <Skeleton key={g} className="h-10 w-full" />
            ))}
          </Card>
          <Card padding="md" className="space-y-3">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-64 w-full" />
          </Card>
        </div>
      ) : (
        <>
          {/* 整體進度摘要 */}
          <Card padding="md" className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-ui font-semibold text-ink-strong tabular-nums">
                整體進度：已完成{" "}
                {analytics.overall.answeredCount.toLocaleString("zh-TW")}／
                {analytics.overall.questionCount.toLocaleString("zh-TW")} 題（{overallPct}%）
              </p>
              <p className="text-meta text-ink-muted tabular-nums">
                {analytics.overall.accuracy !== null
                  ? `已作答正確率 ${analytics.overall.accuracy}%（${analytics.overall.correctCount.toLocaleString("zh-TW")}／${analytics.overall.answeredCount.toLocaleString("zh-TW")} 題）`
                  : "尚未作答"}
              </p>
            </div>
            <ProgressBar
              value={analytics.overall.answeredCount}
              max={analytics.overall.questionCount || 1}
              label="國考目標整體完成進度"
              tone={
                analytics.overall.questionCount > 0 &&
                analytics.overall.answeredCount >= analytics.overall.questionCount
                  ? "correct"
                  : "blue"
              }
            />
            {continueTarget && (
              <p className="text-meta text-ink-muted tabular-nums">
                按「繼續」將從{" "}
                <span className="font-medium text-ink-strong">
                  {sittingLabel(continueTarget.sitting)} {EXAM_GROUP_LABELS[continueTarget.group]}
                </span>{" "}
                開始（
                {continueTarget.reason === "recent_incomplete"
                  ? `上次做到 ${continueTarget.answered}/${continueTarget.total} 題，剩 ${continueTarget.unanswered} 題`
                  : `範圍內最新未完成，共 ${continueTarget.unanswered} 題`}
                ）
              </p>
            )}
          </Card>

          {/* 5 考科各一條進度與正確率 */}
          <section aria-labelledby="plan-groups-title">
            <SectionTitle id="plan-groups-title">各考科進度</SectionTitle>
            <Card padding="md">
              <ul className="divide-y divide-line">
                {analytics.groups.map((item) => (
                  <li
                    key={item.group}
                    data-group={item.group}
                    className="py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className="inline-block size-2.5 shrink-0 rounded-full bg-subj-accent"
                        />
                        <span className="text-ui font-semibold text-ink-strong">
                          {EXAM_GROUP_LABELS[item.group]}
                        </span>
                        {!item.inScope && <Badge tone="outline">未納入目標</Badge>}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-meta tabular-nums">
                        <span className="font-medium text-ink-strong">
                          已完成 {item.answered.toLocaleString("zh-TW")}／
                          {item.total.toLocaleString("zh-TW")} 題
                        </span>
                        <span className="text-ink-muted">
                          {item.accuracy !== null
                            ? `正確率 ${item.accuracy}%`
                            : "正確率 —"}
                        </span>
                      </div>
                    </div>

                    <ProgressBar
                      value={item.answered}
                      max={item.total || 1}
                      label={`${EXAM_GROUP_LABELS[item.group]}完成進度`}
                      tone={item.total > 0 && item.answered >= item.total ? "correct" : "subject"}
                      className="mt-2"
                    />
                  </li>
                ))}
              </ul>
            </Card>
          </section>

          {/* 章節弱點（A-3） */}
          <section aria-labelledby="plan-weak-chapters-title">
            <SectionTitle
              id="plan-weak-chapters-title"
              action={
                <span className="text-meta text-ink-muted tabular-nums">
                  作答 ≥ {PLAN_WEAK_CHAPTER_MIN_ANSWERED} 題・正確率由低到高
                </span>
              }
            >
              章節弱點
            </SectionTitle>
            <Card padding="md">
              <PlanWeakChaptersList
                items={weakChapters}
                chapterById={chapterById}
                subjectById={subjectById}
                planKind="national"
                scopeFrom={plan.scope.from}
                scopeTo={plan.scope.to}
                sittings={index?.sittings}
                showSubject
              />
            </Card>
          </section>

          {/* 考卷方格 */}
          <section aria-labelledby="plan-papers-title">
            <SectionTitle
              id="plan-papers-title"
              action={
                <span className="text-meta text-ink-muted tabular-nums">
                  範圍內 {analytics.inScopeSittings.length} 梯次・共{" "}
                  {analytics.overall.paperCount} 卷
                </span>
              }
            >
              考卷方格
            </SectionTitle>
            <Card padding="md">
              <PaperGrid
                sittings={analytics.sittingsDesc}
                groups={EXAM_GROUP_ORDER}
                cells={analytics.papers}
                inScopeSittings={analytics.inScopeSittings}
                inScopeGroups={plan.scope.groups}
                getCellLinks={getCellLinks}
                highlightedPaper={continueTarget?.paper ?? null}
              />
            </Card>
          </section>
        </>
      )}

      {/* 封存或刪除目標 */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <p className="text-meta text-ink-muted">
          考完或暫時不需要追蹤這個目標時可以封存或刪除，所有作答紀錄、錯題與收藏都會保留
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="plain"
            icon={Archive}
            onClick={() => {
              setArchiveError(null);
              setArchiveOpen(true);
            }}
          >
            封存目標
          </Button>
          <Button
            variant="danger"
            icon={Trash2}
            onClick={() => {
              setDeleteError(null);
              setDeleteOpen(true);
            }}
          >
            刪除目標
          </Button>
        </div>
      </div>

      <Dialog
        open={archiveOpen}
        onClose={() => {
          if (!archiving) setArchiveOpen(false);
        }}
        title="封存國考目標"
        actions={
          <>
            <Button
              variant="plain"
              disabled={archiving}
              onClick={() => setArchiveOpen(false)}
            >
              取消
            </Button>
            <Button
              variant="primary"
              loading={archiving}
              onClick={() => {
                if (isDemo) {
                  setArchiveOpen(false);
                  toast("本機預覽模式不會寫入資料庫");
                  return;
                }
                startArchive(async () => {
                  const res = await archiveNationalPlan(plan.id);
                  if (!res.ok) {
                    setArchiveError(res.reason);
                    return;
                  }
                  setArchiveOpen(false);
                  toast("已封存這次國考目標，作答紀錄會保留");
                  await viewer.refresh();
                  router.refresh();
                });
              }}
            >
              確定封存
            </Button>
          </>
        }
      >
        <p className="text-ui text-ink">
          封存後會移到下方「已結束」，作答紀錄、錯題與收藏都會保留，之後可重新啟用或建立新的目標。
        </p>
        {archiveError && (
          <Notice tone="incorrect" className="mt-3">
            {archiveError}
          </Notice>
        )}
      </Dialog>

      <Dialog
        open={deleteOpen}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        title="刪除國考目標"
        actions={
          <>
            <Button
              variant="plain"
              disabled={deleting}
              onClick={() => setDeleteOpen(false)}
            >
              取消
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              onClick={() => {
                if (isDemo) {
                  setDeleteOpen(false);
                  toast("本機預覽模式不會寫入資料庫");
                  return;
                }
                startDelete(async () => {
                  const res = await deleteNationalPlan(plan.id);
                  if (!res.ok) {
                    setDeleteError(res.reason);
                    return;
                  }
                  setDeleteOpen(false);
                  toast("已刪除國考目標，作答紀錄、錯題與收藏都會保留");
                  await viewer.refresh();
                  router.refresh();
                });
              }}
            >
              確定刪除
            </Button>
          </>
        }
      >
        <p className="text-ui text-ink">
          刪除後無法復原，作答紀錄、錯題與收藏都會保留。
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
