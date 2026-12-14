"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProgressRing } from "@/components/home/ProgressRing";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { DashCard, DashCardTitle } from "@/components/ui/dash-card";
import { FOCUS, LinkButton, ProgressBar } from "@/components/ui/primitives";
import { daysUntilExam } from "@/data/exam-calendar";
import {
  computeNationalPlanAnalytics,
  computeSchoolPlanAnalytics,
  MAX_HOME_SCHOOL_PLANS_VISIBLE,
  fromCompactAnswerEntries,
  sortActiveSchoolPlans,
  subjectIdToExamGroup,
  type CompactAnswerEntry,
  type NationalPlan,
  type SchoolPlan,
} from "@/lib/plans";
import { usePreferences } from "@/lib/preferences";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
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
 */
export function HomePlanCardView({
  plan,
  schoolPlans = [],
  answerEntries,
  todayIso,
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
      plan && index ? computeNationalPlanAnalytics(index, plan.scope, records) : null,
    [plan, index, records],
  );

  const schoolStats = useMemo(() => {
    if (!index || sortedSchools.length === 0) return null;
    const map = new Map<string, { answered: number; total: number }>();
    for (const sp of sortedSchools) {
      const a = computeSchoolPlanAnalytics(index, sp.scope, prefs.scope, records);
      map.set(sp.id, { answered: a.answered, total: a.total });
    }
    return map;
  }, [index, sortedSchools, prefs.scope, records]);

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
          {progress ? (
            <ProgressRing
              value={progress.answeredCount}
              max={progress.questionCount}
              label="國考目標完成進度"
            />
          ) : !indexError && <Skeleton className="size-16 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1">
            <p className="truncate text-meta text-ink-muted">{plan.title}</p>
            <p className="text-display font-bold text-ink-strong tabular-nums">{nationalCountdown}</p>
            {indexError ? (
              <p className="text-meta text-ink-muted">讀不到題庫索引，請重新整理再試</p>
            ) : progress ? (
              <p className="text-meta text-ink-muted tabular-nums">
                已練 {progress.answeredCount.toLocaleString("zh-TW")}／{progress.questionCount.toLocaleString("zh-TW")} 題
                <span className="block">目標範圍內，同題只算一次</span>
              </p>
            ) : <Skeleton className="mt-1 h-8 w-36" />}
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
            const pct = stat && stat.total > 0 ? Math.round((100 * stat.answered) / stat.total) : null;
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
                  {!stat && !indexError && <Skeleton className="mt-1 h-2 w-full" />}
                  {stat && (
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
    </DashCard>
  );
}

/**
 * 未登入首頁目標卡（批次 26）：
 * 考試目標需登入才能建立，這裡只放說明與登入按鈕；不讀、不存任何本機目標
 */
export function GuestHomePlanCard() {
  return (
    <DashCard padding="sm" className="flex flex-1 flex-col gap-3 text-left">
      <DashCardTitle className="mb-0" href="/plan">
        我的目標
      </DashCardTitle>
      <div className="flex flex-1 items-center gap-3">
        <Target size={22} aria-hidden className="shrink-0 text-blue-accent" />
        <div className="min-w-0 flex-1">
          <p className="text-ui font-medium text-ink-strong">登入後設定考試目標</p>
          <p className="mt-0.5 text-meta text-ink-muted">倒數天數、進度與弱點章節都會存在你的帳號</p>
        </div>
      </div>
      <div className="relative flex justify-end">
        <GoogleLoginButton next="/plan/new" compact />
      </div>
    </DashCard>
  );
}
