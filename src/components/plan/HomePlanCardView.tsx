"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Target } from "lucide-react";
import { Card, FOCUS, LinkButton, ProgressBar, SectionTitle } from "@/components/ui/primitives";
import { daysUntilExam } from "@/data/exam-calendar";
import { scopeRangeLabel } from "@/lib/global-scope";
import {
  computeNationalPlanAnalytics,
  fromCompactAnswerEntries,
  pickContinuePaper,
  planContinueHref,
  type CompactAnswerEntry,
  type UserPlan,
} from "@/lib/plans";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS, EXAM_GROUP_ORDER } from "@/lib/subject-groups";
import { cn } from "@/lib/utils";

/** 已登入、尚未建立目標時：首頁只顯示一行引導，連到 /plan/new */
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
          設定國考日期，追蹤進度
        </span>
        <ChevronRight size={16} aria-hidden className="shrink-0 text-ink-muted" />
      </Card>
    </Link>
  );
}

interface HomePlanCardViewProps {
  plan: UserPlan;
  /** 來自 getAnswerData().states 的精簡紀錄（server 端已先依目標範圍過濾） */
  answerEntries: CompactAnswerEntry[];
  /** 由 server 傳入台北今日 YYYY-MM-DD */
  todayIso: string;
}

/**
 * 首頁「我的目標」卡片（有進行中目標時）。
 * - 標題「我的目標」連到 /plan 查看考科進度與考卷方格
 * - 進度與「繼續」去處皆以 public/quiz-index.json × answer-state.ts 計算，與 /plan 共用同一函式
 */
export function HomePlanCardView({ plan, answerEntries, todayIso }: HomePlanCardViewProps) {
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

  const analytics = useMemo(
    () => (index ? computeNationalPlanAnalytics(index, plan.scope, records) : null),
    [index, plan.scope, records],
  );

  const continueTarget = useMemo(
    () => (analytics ? pickContinuePaper(analytics) : null),
    [analytics],
  );

  const progress = analytics?.overall ?? null;

  const days = plan.examDate ? daysUntilExam(plan.examDate, todayIso) : null;
  const countdownText =
    days === null
      ? plan.title
      : days > 0
        ? `${plan.title}・還有 ${days} 天`
        : days === 0
          ? `${plan.title}・就是今天`
          : `${plan.title}・已過 ${Math.abs(days)} 天`;

  const rangeText = scopeRangeLabel({ from: plan.scope.from, to: plan.scope.to });
  const groupText =
    plan.scope.groups.length === EXAM_GROUP_ORDER.length
      ? "5 考科"
      : `${plan.scope.groups.length} 考科`;
  const continueHref = planContinueHref(continueTarget);

  return (
    <Card padding="sm" className="w-full max-w-md space-y-3 text-left">
      <SectionTitle
        className="mb-0"
        action={
          <LinkButton href="/plan/new" variant="plain">
            修改
          </LinkButton>
        }
      >
        <Link
          href="/plan"
          className={cn(
            "inline-flex items-center gap-1 rounded-btn text-ink-muted no-underline transition-colors duration-(--dur-fast) hover:text-blue-deep",
            FOCUS,
          )}
        >
          <span>我的目標</span>
          <ChevronRight size={15} aria-hidden />
        </Link>
      </SectionTitle>

      <div>
        <Link
          href="/plan"
          className={cn(
            "inline-block rounded-btn text-ui font-semibold text-ink-strong tabular-nums no-underline transition-colors duration-(--dur-fast) hover:text-blue-deep",
            FOCUS,
          )}
        >
          {countdownText}
        </Link>
        <p className="mt-0.5 text-meta text-ink-muted tabular-nums">
          {plan.examDate ? `${plan.examDate}・` : ""}
          {rangeText}・{groupText}
        </p>
      </div>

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
    </Card>
  );
}
