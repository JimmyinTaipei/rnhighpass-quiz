"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Target } from "lucide-react";
import { ProgressRing } from "@/components/home/ProgressRing";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { DashCard, DashCardTitle } from "@/components/ui/dash-card";
import { FOCUS, LinkButton, ProgressBar } from "@/components/ui/primitives";
import { daysUntilExam } from "@/data/exam-calendar";
import { scopeRangeLabel } from "@/lib/global-scope";
import { useGuestPlan, useGuestSchoolPlans } from "@/lib/guest-plan";
import {
  computeNationalPlanAnalytics,
  computeSchoolPlanAnalytics,
  MAX_HOME_SCHOOL_PLANS_VISIBLE,
  countNationalPlanScope,
  fromCompactAnswerEntries,
  partitionSchoolPlans,
  sortActiveSchoolPlans,
  subjectIdToExamGroup,
  type CompactAnswerEntry,
  type NationalPlan,
  type SchoolPlan,
} from "@/lib/plans";
import { usePreferences } from "@/lib/preferences";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import { EXAM_GROUP_ORDER } from "@/lib/subject-groups";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";

/** 尚未建立任何進行中目標時：首頁顯示一張引導卡（整張可點），連到 /plan/new */
export function HomePlanCardEmpty() {
  return (
    <DashCard padding="sm" className="flex flex-1 flex-col text-left">
      <DashCardTitle href="/plan/new">我的目標</DashCardTitle>
      <div className="flex flex-1 items-center gap-3">
        <Target size={22} aria-hidden className="shrink-0 text-blue-accent" />
        <p className="min-w-0 flex-1 text-ui font-medium text-ink-strong">設定考試目標，追蹤進度</p>
      </div>
    </DashCard>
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
 * 首頁「我的目標」卡片（批次 24b 濃縮版，D-2～D-4／A-1）：
 * - 國考一列：進度環＋「還有 N 天」＋已完成題數
 * - 學校考試每場一列，最多 2 場，其餘寫「還有 N 個」；細節去 /plan（整張卡可點）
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

  const progress = analytics?.overall ?? null;

  const nationalDays = plan?.examDate ? daysUntilExam(plan.examDate, todayIso) : null;
  const nationalCountdown =
    nationalDays === null
      ? "未設日期"
      : nationalDays > 0
        ? `還有 ${nationalDays} 天`
        : nationalDays === 0
          ? "就是今天"
          : `已過 ${Math.abs(nationalDays)} 天`;

  const nationalRangeText = plan
    ? scopeRangeLabel({ from: plan.scope.from, to: plan.scope.to })
    : "";
  const nationalGroupText = plan
    ? plan.scope.groups.length === EXAM_GROUP_ORDER.length
      ? "5 考科"
      : `${plan.scope.groups.length} 考科`
    : "";

  const planHubHref = plan ? "/plan" : "/plan?tab=school";
  const hiddenSchoolCount = Math.max(0, sortedSchools.length - MAX_HOME_SCHOOL_PLANS_VISIBLE);
  const visibleSchools = sortedSchools.slice(0, MAX_HOME_SCHOOL_PLANS_VISIBLE);

  return (
    <DashCard padding="sm" className="flex flex-1 flex-col gap-3 text-left lg:p-5">
      <DashCardTitle
        className="mb-0"
        href={planHubHref}
        action={
          <LinkButton href={plan ? "/plan/new?kind=school" : "/plan/new"} variant="plain">
            新增
          </LinkButton>
        }
      >
        我的目標
      </DashCardTitle>

      {/* 國考列 */}
      {plan && (
        <div className="flex items-center gap-4">
          {!isGuest && (
            <ProgressRing
              value={progress?.answeredCount ?? 0}
              max={progress?.questionCount ?? 1}
              label="國考目標完成進度"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-meta text-ink-muted">{plan.title}</p>
            <p className="text-display font-bold text-ink-strong tabular-nums">{nationalCountdown}</p>
            <p className="truncate text-meta text-ink-muted tabular-nums">
              {isGuest
                ? indexError
                  ? "讀不到題庫索引，請重新整理再試"
                  : guestNationalCounts
                    ? `範圍內共 ${guestNationalCounts.questionCount.toLocaleString("zh-TW")} 題・${guestNationalCounts.paperCount.toLocaleString("zh-TW")} 卷`
                    : "計算題數中…"
                : indexError
                  ? "讀不到題庫索引，請重新整理再試"
                  : progress
                    ? `已練 ${progress.answeredCount.toLocaleString("zh-TW")}／${progress.questionCount.toLocaleString("zh-TW")} 題`
                    : "計算進度中…"}
              {isGuest && ` ・${nationalRangeText}・${nationalGroupText}`}
            </p>
          </div>
        </div>
      )}

      {/* 學校考試：最多 2 場，其餘「還有 N 個」 */}
      {sortedSchools.length > 0 && (
        <ul aria-label="進行中的學校考試" className="space-y-1.5">
          {visibleSchools.map((sp) => {
            const stat = schoolStats?.get(sp.id) ?? null;
            const countdown = formatSchoolCountdown(sp.examDate, todayIso);
            const group = subjectIdToExamGroup(sp.scope.subjectId) ?? undefined;
            const pct = !isGuest && stat && stat.total > 0 ? Math.round((100 * stat.answered) / stat.total) : null;
            return (
              <li key={sp.id} data-group={group}>
                <Link
                  href={`/plan?tab=school#school-plan-${encodeURIComponent(sp.id)}`}
                  className={cn(
                    "group relative -mx-2 block rounded-btn px-2 py-1 no-underline transition-colors duration-(--dur-fast) hover:bg-hover",
                    FOCUS,
                  )}
                >
                  <p className="flex items-baseline justify-between gap-2 text-meta">
                    <span className="min-w-0 truncate font-medium text-ink-strong group-hover:text-blue-deep">{sp.title}</span>
                    <span className="shrink-0 text-ink-muted tabular-nums">
                      {countdown}
                      {pct !== null && `・${pct}%`}
                    </span>
                  </p>
                  {!isGuest && stat && (
                    <ProgressBar
                      value={stat.answered}
                      max={stat.total || 1}
                      label={`${sp.title}完成進度`}
                      tone={stat.total > 0 && stat.answered >= stat.total ? "correct" : "subject"}
                      className="mt-1"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {hiddenSchoolCount > 0 && (
        <Link
          href="/plan?tab=school"
          className={cn(
            "relative inline-flex items-center gap-0.5 self-start rounded-btn text-meta font-medium text-blue-deep no-underline hover:underline",
            FOCUS,
          )}
        >
          還有 {hiddenSchoolCount} 個學校考試
          <ChevronRight size={14} aria-hidden />
        </Link>
      )}

      {/* 未登入底部統一顯示一次登入引導 */}
      {isGuest && (
        <div className="relative mt-auto flex items-center justify-between gap-3 rounded-btn bg-inset px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-meta font-medium text-ink-strong">登入後開始記錄進度</p>
            <p className="mt-0.5 text-meta text-ink-muted">登入後可確認是否將目標加入帳號</p>
          </div>
          <GoogleLoginButton next="/" compact />
        </div>
      )}
    </DashCard>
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
