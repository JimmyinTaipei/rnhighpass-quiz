"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ExternalLink } from "lucide-react";
import { SittingScopePicker } from "@/components/reading/SittingScopePicker";
import {
  Button,
  Card,
  Checkbox,
  Chip,
  LinkButton,
  Notice,
  TextField,
} from "@/components/ui/primitives";
import {
  getNextNationalExam,
  getUpcomingNationalExams,
  type ExamCalendarEntry,
} from "@/data/exam-calendar";
import { ALL_SITTINGS } from "@/lib/global-scope";
import { saveGuestPlan, useGuestPlan } from "@/lib/guest-plan";
import { saveNationalPlan } from "@/lib/plan-actions";
import {
  countNationalPlanScope,
  defaultNationalScope,
  isValidIsoDate,
  type NationalPlanScope,
  type UserPlan,
} from "@/lib/plans";
import { setPreference } from "@/lib/preferences";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import type { SittingFilter } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS, EXAM_GROUP_ORDER, type ExamGroupId } from "@/lib/subject-groups";
import { useViewer } from "@/components/viewer/ViewerProvider";

interface NationalPlanFormProps {
  /** 若使用者已有進行中的國考目標，帶入後為修改模式 */
  existingPlan: UserPlan | null;
  /** 由 server 傳入台北今日 YYYY-MM-DD，避免 SSR／CSR 跨日不一致 */
  todayIso: string;
  isLoggedIn: boolean;
  /** 正式庫尚未套用 0018_user_plans.sql 時顯示提示，不讓整頁壞掉 */
  tableUnavailable?: boolean;
}

function initialSittingFilter(plan: UserPlan | null): SittingFilter | null {
  if (!plan) {
    const def = defaultNationalScope(ALL_SITTINGS);
    return def.from || def.to ? { from: def.from, to: def.to } : null;
  }
  return plan.scope.from || plan.scope.to
    ? { from: plan.scope.from, to: plan.scope.to }
    : null;
}

/**
 * 建立／修改國考目標表單（D-2／D-4，/plan/new 共用）。
 * - 預設下一次考選部公告日期（沒有則空白必填）、最近 5 年、5 科全選
 * - 未登入時目標存在本機 localStorage，登入後自動同步到帳號
 * - 即時從 public/quiz-index.json 計算「共 N 題、M 卷」，不查 Supabase
 * - 全程不需打字就能建立
 */
export function NationalPlanForm(props: NationalPlanFormProps) {
  const guestPlan = useGuestPlan();
  const effectivePlan = props.isLoggedIn ? props.existingPlan : guestPlan;
  const formKey = props.isLoggedIn
    ? (props.existingPlan?.id ?? "authed-new")
    : (guestPlan?.id ?? "guest-new");

  return <NationalPlanFormInner key={formKey} {...props} existingPlan={effectivePlan} />;
}

function NationalPlanFormInner({
  existingPlan,
  todayIso,
  isLoggedIn,
  tableUnavailable = false,
}: NationalPlanFormProps) {
  const router = useRouter();
  const viewer = useViewer();
  const [pending, startTransition] = useTransition();

  const upcomingExams = useMemo(() => getUpcomingNationalExams(todayIso), [todayIso]);
  const nextExam = useMemo(() => getNextNationalExam(todayIso), [todayIso]);
  const isEdit = existingPlan !== null;

  const [examDate, setExamDate] = useState<string>(
    existingPlan?.examDate ?? nextExam?.date ?? "",
  );
  const [sittingScope, setSittingScope] = useState<SittingFilter | null>(() =>
    initialSittingFilter(existingPlan),
  );
  const [groups, setGroups] = useState<ExamGroupId[]>(() =>
    existingPlan && existingPlan.scope.groups.length > 0
      ? existingPlan.scope.groups
      : [...EXAM_GROUP_ORDER],
  );
  const [syncGlobal, setSyncGlobal] = useState(false);

  const [index, setIndex] = useState<QuizIndex | null>(null);
  const [indexError, setIndexError] = useState(false);
  const [dateError, setDateError] = useState<string | undefined>(undefined);
  const [groupError, setGroupError] = useState<string | undefined>(undefined);
  const [submitError, setSubmitError] = useState<string | null>(null);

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

  const currentScope: NationalPlanScope = useMemo(
    () => ({
      from: sittingScope?.from ?? null,
      to: sittingScope?.to ?? null,
      groups,
    }),
    [sittingScope, groups],
  );

  const counts = useMemo(
    () => (index ? countNationalPlanScope(index, currentScope) : null),
    [index, currentScope],
  );

  const matchedCalendar: ExamCalendarEntry | undefined = useMemo(
    () => upcomingExams.find((e) => e.date === examDate),
    [upcomingExams, examDate],
  );

  const toggleGroup = (id: ExamGroupId) => {
    setGroupError(undefined);
    setGroups((prev) => {
      const next = prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id];
      return EXAM_GROUP_ORDER.filter((g) => next.includes(g));
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setDateError(undefined);
    setGroupError(undefined);

    if (!examDate || !isValidIsoDate(examDate)) {
      setDateError("請選擇考試日期");
      return;
    }
    if (groups.length === 0) {
      setGroupError("請至少選擇一個考科");
      return;
    }
    if (!isLoggedIn) {
      saveGuestPlan({
        examDate,
        scope: currentScope,
      });
      if (syncGlobal) {
        setPreference("scope", sittingScope);
      }
      router.push("/");
      return;
    }

    startTransition(async () => {
      try {
        const result = await saveNationalPlan({
          planId: existingPlan?.id ?? null,
          examDate,
          scope: currentScope,
        });
        if (!result.ok) {
          setSubmitError(
            result.code === "not_logged_in"
              ? "登入已過期，請重新登入後再試"
              : result.reason,
          );
          return;
        }
        if (syncGlobal) {
          setPreference("scope", sittingScope);
        }
        await viewer.refresh();
        // 修改：回國考目標頁看結果；第一次建立：回首頁看新的目標卡
        router.push(isEdit ? "/plan" : "/");
        router.refresh();
      } catch {
        setSubmitError("連線異常，無法儲存國考目標。請確認網路連線後再試一次");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {!isLoggedIn && (
        <Notice
          tone="blue"
          action={
            <LinkButton href="/?next=/plan/new" variant="plain">
              前往登入
            </LinkButton>
          }
        >
          目前未登入，目標會先存在這台裝置；登入後會自動同步到帳號並開始記錄進度
        </Notice>
      )}

      {tableUnavailable && (
        <Notice tone="warning">
          目前資料庫尚未套用國考目標資料表（0018），你可以先試選日期與範圍看即時題數，儲存功能待資料庫更新後開放
        </Notice>
      )}

      {submitError && <Notice tone="incorrect">{submitError}</Notice>}

      <Card className="space-y-6">
        {/* 1. 考試日期 */}
        <section className="space-y-3" aria-labelledby="plan-date-heading">
          <div className="flex items-center gap-2">
            <CalendarDays size={18} aria-hidden className="text-blue-accent" />
            <h2 id="plan-date-heading" className="text-title font-semibold text-ink-strong">
              考試日期
            </h2>
          </div>

          <TextField
            type="date"
            label="國考日期"
            hideLabel
            required
            value={examDate}
            onChange={(e) => {
              setExamDate(e.target.value);
              setDateError(undefined);
            }}
            error={dateError}
            hint={
              upcomingExams.length > 0
                ? "預設為考選部已公告的下一次護理師國考日期，可點下方梯次快選或自行挑選日期"
                : "目前查無尚未舉行的考選部公告日期，請手動挑選目標日期"
            }
          />

          {upcomingExams.length > 0 && (
            <div role="group" aria-label="考選部已公告國考梯次" className="flex flex-wrap gap-2">
              {upcomingExams.map((entry) => (
                <Chip
                  key={entry.sitting}
                  selected={examDate === entry.date}
                  onToggle={() => {
                    setExamDate(entry.date);
                    setDateError(undefined);
                  }}
                >
                  {entry.sitting}（{entry.date.replaceAll("-", "/")}）
                </Chip>
              ))}
            </div>
          )}

          {matchedCalendar && (
            <p className="text-meta text-ink-muted">
              {matchedCalendar.note ?? matchedCalendar.label}・
              <a
                href={matchedCalendar.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 text-blue-deep underline-offset-2 hover:underline"
              >
                考選部公告
                <ExternalLink size={12} aria-hidden />
              </a>
            </p>
          )}
        </section>

        <hr className="border-line" />

        {/* 2. 題目範圍 */}
        <section className="space-y-3" aria-labelledby="plan-scope-heading">
          <div>
            <h2 id="plan-scope-heading" className="text-title font-semibold text-ink-strong">
              題目範圍
            </h2>
            <p className="mt-0.5 text-meta text-ink-muted">
              目標只管進度分母，範圍外的年度與考科照常可以瀏覽與作答
            </p>
          </div>
          <SittingScopePicker
            sittings={index?.sittings ?? ALL_SITTINGS}
            value={sittingScope}
            onChange={setSittingScope}
            label="國考目標題目範圍"
          />
        </section>

        <hr className="border-line" />

        {/* 3. 考科 */}
        <section className="space-y-3" aria-labelledby="plan-groups-heading">
          <div>
            <h2 id="plan-groups-heading" className="text-title font-semibold text-ink-strong">
              考科
            </h2>
            <p className="mt-0.5 text-meta text-ink-muted">
              預設 5 科全選，可點選取消不需要納入進度的考科
            </p>
          </div>

          <div role="group" aria-label="納入目標的考科" className="flex flex-wrap gap-2">
            {EXAM_GROUP_ORDER.map((id) => (
              <Chip
                key={id}
                selected={groups.includes(id)}
                onToggle={() => toggleGroup(id)}
              >
                {EXAM_GROUP_LABELS[id]}
              </Chip>
            ))}
          </div>

          {groupError && (
            <p role="alert" className="text-meta text-incorrect-ink">
              {groupError}
            </p>
          )}
        </section>

        {/* 4. 即時題數摘要（quiz-index.json，不查 Supabase） */}
        <div
          aria-live="polite"
          className="flex flex-wrap items-baseline justify-between gap-2 rounded-btn bg-inset px-4 py-3"
        >
          <span className="text-ui font-medium text-ink">目標範圍題數</span>
          <span className="text-title font-bold text-blue-deep tabular-nums">
            {indexError
              ? "讀不到題庫索引，請重新整理再試"
              : groups.length === 0
                ? "共 0 題、0 卷"
                : counts
                  ? `共 ${counts.questionCount.toLocaleString("zh-TW")} 題、${counts.paperCount.toLocaleString("zh-TW")} 卷`
                  : "計算中…"}
          </span>
        </div>

        {/* 5. 同步全站題目範圍（預設不勾） */}
        <Checkbox
          label="同時把全站題目範圍設成一樣"
          hint="勾選後會同步套用到章節頁、疾病索引、刷題與知識頁的預設範圍"
          checked={syncGlobal}
          onChange={(e) => setSyncGlobal(e.target.checked)}
        />

        {/* 6. 送出動作 */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit" variant="primary" size="lg" loading={pending}>
            {isEdit ? "儲存修改" : "建立目標"}
          </Button>
          <LinkButton href={isEdit ? "/plan" : "/"} variant="plain" size="lg">
            {isEdit ? "返回國考目標" : "返回首頁"}
          </LinkButton>
        </div>
      </Card>
    </form>
  );
}
