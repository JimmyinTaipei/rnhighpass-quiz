"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Target } from "lucide-react";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { Card, FOCUS, LinkButton, ProgressBar, SectionTitle } from "@/components/ui/primitives";
import { daysUntilExam } from "@/data/exam-calendar";
import { scopeRangeLabel } from "@/lib/global-scope";
import { useGuestPlan, useGuestSchoolPlans } from "@/lib/guest-plan";
import {
  MAX_HOME_SCHOOL_PLANS_VISIBLE,
  computeNationalPlanAnalytics,
  computeSchoolPlanAnalytics,
  countNationalPlanScope,
  fromCompactAnswerEntries,
  partitionSchoolPlans,
  pickContinuePaper,
  planContinueHref,
  sortActiveSchoolPlans,
  subjectIdToExamGroup,
  type CompactAnswerEntry,
  type NationalPlan,
  type SchoolPlan,
} from "@/lib/plans";
import { usePreferences } from "@/lib/preferences";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS, EXAM_GROUP_ORDER } from "@/lib/subject-groups";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";

/** 尚未建立任何進行中目標時：首頁顯示一行引導，連到 /plan/new */
export function HomePlanCardEmpty() {
  return (
    <Link
      href="/plan/new"
      className={cn("group block w-full max-w-md rounded-card text-left no-underline", FOCUS)}
    >
      <Card
        as="div"
        padding="sm"
        className="flex items-center gap-3 transition-colors duration-(--dur-fast) group-hover:bg-hover"
      >
        <Target size={20} aria-hidden className="shrink-0 text-blue-accent" />
        <span className="min-w-0 flex-1 text-ui font-medium text-ink-strong">
          設定考試目標，追蹤進度
        </span>
        <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
      </Card>
    </Link>
  );
}

interface HomePlanCardViewProps {
  /** 進行中國考目標；只有學校考試時為 null */
  plan: NationalPlan | null;
  /** 進行中學校考試清單（依日期由近到遠） */
  schoolPlans?: SchoolPlan[];
  /** 來自 getAnswerData().states 的精簡紀錄（server 端已先篩選） */
  answerEntries: CompactAnswerEntry[];
  /** 由 server 傳入台北今日 YYYY-MM-DD */
  todayIso: string;
  /** 未登入（存在 localStorage 的目標）：顯示倒數與範圍，進度處顯示「登入後開始記錄進度」 */
  isGuest?: boolean;
}

function formatSchoolCountdown(examDate: string | null, todayIso: string): string {
  const days = examDate ? daysUntilExam(examDate, todayIso) : null;
  if (days === null) return "未設日期";
  if (days > 0) return `還有 ${days} 天`;
  if (days === 0) return "就是今天";
  return `已過 ${Math.abs(days)} 天`;
}

/**
 * 首頁「我的目標」卡片（有任一進行中目標時，D-2～D-4／A-1）：
 * - 國考一列（如有）：倒數、進度條、下一卷、「繼續」
 * - 學校考試每場一列（如有）：「內外 期中考・還有 9 天・已完成 120／310 題」，依日期近到遠，最多 3 列，其餘收合
 * - 未登入時顯示倒數與題數範圍，底部單一登入引導
 */
export function HomePlanCardView({
  plan,
  schoolPlans = [],
  answerEntries,
  todayIso,
  isGuest = false,
}: HomePlanCardViewProps) {
  const prefs = usePreferences();
  const [index, setIndex] = useState<QuizIndex | null>(null);
  const [indexError, setIndexError] = useState(false);
  const [schoolsExpanded, setSchoolsExpanded] = useState(false);

  useEffect(() => {
    let alive = true;
    loadIndex().then(
      (data) => {
        if (alive) setIndex(data);
      },
      () => {
        if (alive) setIndexError(true);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  const records = useMemo(() => fromCompactAnswerEntries(answerEntries), [answerEntries]);

  const sortedSchools = useMemo(() => sortActiveSchoolPlans(schoolPlans), [schoolPlans]);

  const analytics = useMemo(
    () =>
      plan && !isGuest && index
        ? computeNationalPlanAnalytics(index, plan.scope, records)
        : null,
    [plan, isGuest, index, records],
  );

  const guestNationalCounts = useMemo(
    () => (plan && isGuest && index ? countNationalPlanScope(index, plan.scope) : null),
    [plan, isGuest, index],
  );

  const schoolStats = useMemo(() => {
    if (!index || sortedSchools.length === 0) return null;
    const map = new Map<string, { answered: number; total: number }>();
    for (const sp of sortedSchools) {
      const a = computeSchoolPlanAnalytics(index, sp.scope, prefs.scope, isGuest ? [] : records);
      map.set(sp.id, { answered: a.answered, total: a.total });
    }
    return map;
  }, [index, sortedSchools, prefs.scope, isGuest, records]);

  const continueTarget = useMemo(
    () => (analytics ? pickContinuePaper(analytics) : null),
    [analytics],
  );

  const progress = analytics?.overall ?? null;

  const nationalDays = plan?.examDate ? daysUntilExam(plan.examDate, todayIso) : null;
  const nationalCountdownText = plan
    ? nationalDays === null
      ? plan.title
      : nationalDays > 0
        ? `${plan.title}・還有 ${nationalDays} 天`
        : nationalDays === 0
          ? `${plan.title}・就是今天`
          : `${plan.title}・已過 ${Math.abs(nationalDays)} 天`
    : "";

  const nationalRangeText = plan
    ? scopeRangeLabel({ from: plan.scope.from, to: plan.scope.to })
    : "";
  const nationalGroupText = plan
    ? plan.scope.groups.length === EXAM_GROUP_ORDER.length
      ? "5 考科"
      : `${plan.scope.groups.length} 考科`
    : "";
  const continueHref = planContinueHref(continueTarget);

  const planHubHref = plan ? "/plan" : "/plan?tab=school";
  const hiddenSchoolCount = Math.max(0, sortedSchools.length - MAX_HOME_SCHOOL_PLANS_VISIBLE);
  const visibleSchools = schoolsExpanded
    ? sortedSchools
    : sortedSchools.slice(0, MAX_HOME_SCHOOL_PLANS_VISIBLE);

  return (
    <Card padding="sm" className="w-full max-w-md space-y-3 text-left">
      <SectionTitle
        className="mb-0"
        action={
          <LinkButton
            href={plan ? "/plan/new?kind=school" : "/plan/new"}
            variant="plain"
          >
            新增
          </LinkButton>
        }
      >
        <Link
          href={planHubHref}
          className={cn(
            "inline-flex items-center gap-1 rounded-btn text-ink-muted no-underline transition-colors duration-(--dur-fast) hover:text-blue-deep",
            FOCUS,
          )}
        >
          <span>我的目標</span>
          <ChevronRight size={15} aria-hidden />
        </Link>
      </SectionTitle>

      {/* 國考列 */}
      {plan && (
        <div className="space-y-2.5">
          <div>
            <Link
              href="/plan?tab=national"
              className={cn(
                "inline-block rounded-btn text-ui font-semibold text-ink-strong tabular-nums no-underline transition-colors duration-(--dur-fast) hover:text-blue-deep",
                FOCUS,
              )}
            >
              {nationalCountdownText}
            </Link>
            <p className="mt-0.5 text-meta text-ink-muted tabular-nums">
              {plan.examDate ? `${plan.examDate}・` : ""}
              {nationalRangeText}・{nationalGroupText}
            </p>
          </div>

          {isGuest ? (
            <p className="text-meta text-ink-muted tabular-nums">
              {indexError
                ? "讀不到題庫索引，請重新整理再試"
                : guestNationalCounts
                  ? `範圍內共 ${guestNationalCounts.questionCount.toLocaleString("zh-TW")} 題・${guestNationalCounts.paperCount.toLocaleString("zh-TW")} 卷`
                  : "計算題數中…"}
            </p>
          ) : (
            <div className="space-y-2">
              <ProgressBar
                value={progress?.answeredCount ?? 0}
                max={progress?.questionCount ?? 1}
                label="國考目標完成進度"
                tone="blue"
              />
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-meta text-ink-muted tabular-nums">
                    {indexError
                      ? "讀不到題庫索引，請重新整理再試"
                      : progress
                        ? `已完成 ${progress.answeredCount.toLocaleString("zh-TW")}／${progress.questionCount.toLocaleString("zh-TW")} 題`
                        : "計算進度中…"}
                  </p>
                  {continueTarget && (
                    <p className="truncate text-meta text-ink-muted tabular-nums">
                      下一卷：{sittingLabel(continueTarget.sitting)}{" "}
                      {EXAM_GROUP_LABELS[continueTarget.group]}
                    </p>
                  )}
                </div>
                <LinkButton href={continueHref} variant="primary">
                  {analytics && !continueTarget ? "看目標" : "繼續"}
                </LinkButton>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 國考與學校考試之間的分隔線 */}
      {plan && sortedSchools.length > 0 && <hr className="border-line" />}

      {/* 學校考試每場一列（依日期近到遠，最多 3 列，其餘收合） */}
      {sortedSchools.length > 0 && (
        <div className="space-y-1">
          <ul aria-label="進行中的學校考試" className="divide-y divide-line">
            {visibleSchools.map((sp) => {
              const stat = schoolStats?.get(sp.id) ?? null;
              const countdown = formatSchoolCountdown(sp.examDate, todayIso);
              const group = subjectIdToExamGroup(sp.scope.subjectId) ?? undefined;
              const statusSuffix = indexError
                ? "讀不到題庫索引"
                : !stat
                  ? "計算中…"
                  : isGuest
                    ? `共 ${stat.total.toLocaleString("zh-TW")} 題`
                    : `已完成 ${stat.answered.toLocaleString("zh-TW")}／${stat.total.toLocaleString("zh-TW")} 題`;

              return (
                <li key={sp.id} data-group={group} className="py-1 first:pt-0 last:pb-0">
                  <Link
                    href={`/plan?tab=school#school-plan-${encodeURIComponent(sp.id)}`}
                    className={cn(
                      "group -mx-2 flex items-center gap-2 rounded-btn px-2 py-2 no-underline transition-colors duration-(--dur-fast) hover:bg-hover",
                      FOCUS,
                    )}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="text-meta font-medium text-ink-strong tabular-nums group-hover:text-blue-deep">
                        {sp.title}・{countdown}・
                        <span className="font-normal text-ink-muted">{statusSuffix}</span>
                      </p>
                      {!isGuest && stat && (
                        <ProgressBar
                          value={stat.answered}
                          max={stat.total || 1}
                          label={`${sp.title}完成進度`}
                          tone={stat.total > 0 && stat.answered >= stat.total ? "correct" : "subject"}
                        />
                      )}
                    </div>
                    <ChevronRight size={15} aria-hidden className="shrink-0 text-ink-muted" />
                  </Link>
                </li>
              );
            })}
          </ul>

          {hiddenSchoolCount > 0 && (
            <button
              type="button"
              aria-expanded={schoolsExpanded}
              onClick={() => setSchoolsExpanded((v) => !v)}
              className={cn(
                "flex min-h-(--tap) w-full items-center justify-center gap-1 rounded-btn text-meta font-medium text-blue-deep transition-colors duration-(--dur-fast) hover:bg-hover",
                FOCUS,
              )}
            >
              <span>
                {schoolsExpanded ? "收合" : `顯示其餘 ${hiddenSchoolCount} 場學校考試`}
              </span>
              <ChevronDown
                size={14}
                aria-hidden
                className={cn(
                  "transition-transform duration-(--dur-fast)",
                  schoolsExpanded && "rotate-180",
                )}
              />
            </button>
          )}
        </div>
      )}

      {/* 未登入底部統一顯示一次登入引導 */}
      {isGuest && (
        <div className="flex items-center justify-between gap-3 rounded-btn bg-inset px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-meta font-medium text-ink-strong">登入後開始記錄進度</p>
            <p className="mt-0.5 text-meta text-ink-muted">
              登入後可確認是否將目標加入帳號
            </p>
          </div>
          <GoogleLoginButton next="/" compact />
        </div>
      )}
    </Card>
  );
}

/**
 * 未登入首頁目標卡（D-4／A-1）：
 * - 讀取本機 localStorage 的國考與進行中學校考試目標（過期學校考試自動排除）
 * - 有任一目標即顯示倒數、範圍與「登入後開始記錄進度」；都沒有則顯示單行設定引導
 */
export function GuestHomePlanCard({ todayIso }: { todayIso: string }) {
  const isClient = useIsClient();
  const guestPlan = useGuestPlan();
  const guestSchools = useGuestSchoolPlans();

  const activeSchools = useMemo(
    () => partitionSchoolPlans(guestSchools, todayIso).active,
    [guestSchools, todayIso],
  );

  if (!isClient) return null;
  if (!guestPlan && activeSchools.length === 0) return <HomePlanCardEmpty />;
  return (
    <HomePlanCardView
      plan={guestPlan}
      schoolPlans={activeSchools}
      answerEntries={[]}
      todayIso={todayIso}
      isGuest
    />
  );
}
