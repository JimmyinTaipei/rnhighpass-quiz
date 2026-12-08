"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Trash2 } from "lucide-react";
import { Segmented } from "@/components/ui/controls";
import { Dialog, useToast } from "@/components/ui/overlays";
import {
  Button,
  Card,
  Checkbox,
  Chip,
  LinkButton,
  Notice,
  TextField,
} from "@/components/ui/primitives";
import { Skeleton } from "@/components/ui/Skeleton";
import { useViewer } from "@/components/viewer/ViewerProvider";
import {
  ALL_SITTINGS,
  countSittingsInScope,
  scopeRangeLabel,
} from "@/lib/global-scope";
import {
  deleteGuestSchoolPlan,
  saveGuestSchoolPlan,
  useGuestSchoolPlans,
} from "@/lib/guest-plan";
import { deleteSchoolPlan, saveSchoolPlan } from "@/lib/plan-actions";
import {
  MAX_ACTIVE_SCHOOL_PLANS,
  MAX_SCHOOL_PLAN_TITLE_LEN,
  allSittingsRange,
  countChaptersInFilter,
  defaultSchoolPlanTitle,
  isExamDatePast,
  isSchoolScopeFollowGlobal,
  isValidIsoDate,
  SCHOOL_PLAN_QUICK_NAMES,
  partitionSchoolPlans,
  type SchoolPlan,
  type SchoolPlanScope,
} from "@/lib/plans";
import { usePreferences } from "@/lib/preferences";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import type { SittingFilter } from "@/lib/sitting-filter";
import type { Chapter, Subject } from "@/lib/types";

type SittingMode = "follow_global" | "all";

interface SchoolPlanFormProps {
  subjects: Subject[];
  chapters: Chapter[];
  /** 已登入修改模式時由 server 傳入既有學校考試 */
  existingPlan: SchoolPlan | null;
  /** 網址 ?edit=<id>（未登入時從 localStorage 找到對應目標） */
  editPlanId?: string | null;
  /** 已登入時目前進行中的學校考試筆數 */
  activeSchoolCount: number;
  /** 由 server 傳入台北今日 YYYY-MM-DD */
  todayIso: string;
  isLoggedIn: boolean;
  tableUnavailable?: boolean;
}

/**
 * 建立／修改學校考試目標表單（A-1，/plan/new）：
 * - 欄位：科目（11 科）、名稱（預設「科目名＋期中考」）、章節多選（主章題數）、考試日期（必填）、梯次範圍（跟隨全域／全部）
 * - 未登入存在 localStorage，登入後自動同步；支援修改與刪除
 * - 即時從 public/quiz-index.json 計算各章主章題數與總題數，不查 Supabase
 */
export function SchoolPlanForm(props: SchoolPlanFormProps) {
  const guestPlans = useGuestSchoolPlans();
  const guestTarget = useMemo(() => {
    if (props.isLoggedIn || !props.editPlanId) return null;
    return guestPlans.find((p) => p.id === props.editPlanId) ?? null;
  }, [props.isLoggedIn, props.editPlanId, guestPlans]);

  const effectivePlan = props.isLoggedIn ? props.existingPlan : guestTarget;
  const effectiveActiveCount = props.isLoggedIn
    ? props.activeSchoolCount
    : partitionSchoolPlans(guestPlans, props.todayIso).active.length;

  const formKey = props.isLoggedIn
    ? (props.existingPlan?.id ?? "authed-school-new")
    : (guestTarget?.id ?? (props.editPlanId ? `guest-missing-${props.editPlanId}` : "guest-school-new"));

  if (props.editPlanId && !effectivePlan) {
    return (
      <Notice
        tone="warning"
        action={
          <LinkButton href="/plan?tab=school" variant="plain">
            回目標頁
          </LinkButton>
        }
      >
        找不到這場學校考試，可能已被刪除或尚未建立
      </Notice>
    );
  }

  return (
    <SchoolPlanFormInner
      key={formKey}
      {...props}
      existingPlan={effectivePlan}
      activeSchoolCount={effectiveActiveCount}
    />
  );
}

function SchoolPlanFormInner({
  subjects,
  chapters,
  existingPlan,
  activeSchoolCount,
  todayIso,
  isLoggedIn,
  tableUnavailable = false,
}: SchoolPlanFormProps) {
  const router = useRouter();
  const viewer = useViewer();
  const toast = useToast();
  const prefs = usePreferences();
  const [pending, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();

  const isEdit = existingPlan !== null;
  const initialSubjectId = existingPlan?.scope.subjectId ?? "";
  const initialSubject = subjects.find((s) => s.id === initialSubjectId) ?? null;

  const [subjectId, setSubjectId] = useState<string>(initialSubjectId);
  const [title, setTitle] = useState<string>(
    existingPlan?.title ?? (initialSubject ? defaultSchoolPlanTitle(initialSubject.name) : ""),
  );
  // 追蹤上次自動帶入的預設名稱：只有使用者沒手動改過時，換科目才自動跟著更新
  const lastAutoTitleRef = useRef<string>(
    existingPlan ? "" : initialSubject ? defaultSchoolPlanTitle(initialSubject.name) : "",
  );
  // 快速選項選的考別（期中考／期末考／小考）；換科目自動更新名稱時沿用，不會被換回期中考
  const autoSuffixRef = useRef<string>("期中考");
  const [pickedBySubject, setPickedBySubject] = useState<Record<string, number[]>>(() =>
    existingPlan ? { [existingPlan.scope.subjectId]: existingPlan.scope.chapterIds } : {},
  );
  const [examDate, setExamDate] = useState<string>(existingPlan?.examDate ?? "");
  const [sittingMode, setSittingMode] = useState<SittingMode>(() =>
    existingPlan && !isSchoolScopeFollowGlobal(existingPlan.scope) ? "all" : "follow_global",
  );

  const [index, setIndex] = useState<QuizIndex | null>(null);
  const [indexError, setIndexError] = useState(false);
  const [subjectError, setSubjectError] = useState<string | undefined>(undefined);
  const [titleError, setTitleError] = useState<string | undefined>(undefined);
  const [chapterError, setChapterError] = useState<string | undefined>(undefined);
  const [dateError, setDateError] = useState<string | undefined>(undefined);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const sittings = index?.sittings ?? ALL_SITTINGS;
  const allRange = useMemo(() => allSittingsRange(sittings), [sittings]);

  const effectiveFilter: SittingFilter = useMemo(
    () => (sittingMode === "follow_global" ? (prefs.scope ?? { from: null, to: null }) : allRange),
    [sittingMode, prefs.scope, allRange],
  );

  const counts = useMemo(
    () => (index ? countChaptersInFilter(index, effectiveFilter) : null),
    [index, effectiveFilter],
  );

  const subjectChapters = useMemo(
    () =>
      chapters
        .filter((c) => c.subject_id === subjectId)
        .sort((a, b) => a.order_index - b.order_index),
    [chapters, subjectId],
  );

  const selectedChapterIds = useMemo(() => {
    const raw = pickedBySubject[subjectId] ?? [];
    const valid = new Set(subjectChapters.map((c) => c.id));
    return raw.filter((id) => valid.has(id));
  }, [pickedBySubject, subjectId, subjectChapters]);

  const selectedQuestionCount = useMemo(() => {
    if (!counts) return null;
    return selectedChapterIds.reduce((sum, id) => sum + (counts.byChapter.get(id) ?? 0), 0);
  }, [counts, selectedChapterIds]);

  const isDatePast = Boolean(examDate && isValidIsoDate(examDate) && isExamDatePast(examDate, todayIso));
  const atActiveLimit = !isEdit && activeSchoolCount >= MAX_ACTIVE_SCHOOL_PLANS;

  const autoTitleFor = (subjectName: string, suffix: string) =>
    suffix === "期中考" ? defaultSchoolPlanTitle(subjectName) : `${subjectName.trim()} ${suffix}`.trim();

  // 快速選項：填入「科目名 考別」（還沒選科目就只填考別），之後仍可自己改
  const handleQuickName = (suffix: string) => {
    const subjectName = subjects.find((s) => s.id === subjectId)?.name ?? "";
    const next = autoTitleFor(subjectName, suffix);
    autoSuffixRef.current = suffix;
    lastAutoTitleRef.current = next;
    setTitle(next.slice(0, MAX_SCHOOL_PLAN_TITLE_LEN));
    setTitleError(undefined);
  };

  const handleSelectSubject = (s: Subject) => {
    setSubjectId(s.id);
    setSubjectError(undefined);
    setChapterError(undefined);
    const trimmed = title.trim();
    if (!trimmed || trimmed === lastAutoTitleRef.current) {
      const nextDefault = autoTitleFor(s.name, autoSuffixRef.current);
      setTitle(nextDefault);
      lastAutoTitleRef.current = nextDefault;
      setTitleError(undefined);
    }
  };

  const toggleChapter = (id: number) => {
    setChapterError(undefined);
    setPickedBySubject((prev) => {
      const cur = prev[subjectId] ?? [];
      return {
        ...prev,
        [subjectId]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
      };
    });
  };

  const selectAllChapters = () => {
    setChapterError(undefined);
    setPickedBySubject((prev) => ({
      ...prev,
      [subjectId]: subjectChapters.map((c) => c.id),
    }));
  };

  const clearChapters = () => {
    setPickedBySubject((prev) => ({ ...prev, [subjectId]: [] }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setSubjectError(undefined);
    setTitleError(undefined);
    setChapterError(undefined);
    setDateError(undefined);

    let hasError = false;
    if (!subjectId) {
      setSubjectError("請選擇科目");
      hasError = true;
    }
    const cleanTitle = title.trim().slice(0, MAX_SCHOOL_PLAN_TITLE_LEN);
    if (!cleanTitle) {
      setTitleError("請填寫考試名稱");
      hasError = true;
    }
    if (subjectId && selectedChapterIds.length === 0) {
      setChapterError("請至少選擇一個章節");
      hasError = true;
    }
    if (!examDate || !isValidIsoDate(examDate)) {
      setDateError("請選擇考試日期");
      hasError = true;
    }
    if (hasError) return;

    const scope: SchoolPlanScope = {
      subjectId,
      chapterIds: [...selectedChapterIds].sort((a, b) => a - b),
      from: sittingMode === "follow_global" ? null : allRange.from,
      to: sittingMode === "follow_global" ? null : allRange.to,
    };

    if (!isLoggedIn) {
      const res = saveGuestSchoolPlan(
        {
          planId: existingPlan?.id ?? null,
          title: cleanTitle,
          examDate,
          scope,
        },
        todayIso,
      );
      if (!res.ok) {
        setSubmitError(res.reason);
        return;
      }
      toast(
        res.plan.status === "archived"
          ? "考試日已過，已移到「已結束」"
          : isEdit
            ? "已更新學校考試目標"
            : "已建立學校考試目標",
      );
      router.push("/plan?tab=school");
      return;
    }

    startTransition(async () => {
      const res = await saveSchoolPlan({
        planId: existingPlan?.id ?? null,
        title: cleanTitle,
        examDate,
        scope,
      });
      if (!res.ok) {
        setSubmitError(res.reason);
        return;
      }
      toast(
        res.plan.status === "archived"
          ? "考試日已過，已移到「已結束」"
          : isEdit
            ? "已更新學校考試目標"
            : "已建立學校考試目標",
      );
      await viewer.refresh();
      router.push("/plan?tab=school");
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!existingPlan) return;
    setDeleteError(null);
    if (!isLoggedIn) {
      deleteGuestSchoolPlan(existingPlan.id);
      setDeleteOpen(false);
      toast("已刪除學校考試目標");
      router.push("/plan?tab=school");
      return;
    }

    startDelete(async () => {
      const res = await deleteSchoolPlan(existingPlan.id);
      if (!res.ok) {
        setDeleteError(res.reason);
        return;
      }
      setDeleteOpen(false);
      toast("已刪除學校考試目標，作答紀錄會保留");
      await viewer.refresh();
      router.push("/plan?tab=school");
      router.refresh();
    });
  };

  const globalSummary = `${scopeRangeLabel(prefs.scope, sittings)}（共 ${countSittingsInScope(prefs.scope, sittings)} 梯次）`;
  const allSummary = `${scopeRangeLabel(allRange, sittings)}（共 ${sittings.length} 梯次）`;

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {!isLoggedIn && (
          <Notice
            tone="blue"
            action={
              <LinkButton href="/?next=/plan/new?kind=school" variant="plain">
                前往登入
              </LinkButton>
            }
          >
            目前未登入，學校考試目標會先存在這台裝置；登入後可確認是否加入帳號並開始記錄各章進度
          </Notice>
        )}

        {tableUnavailable && (
          <Notice tone="warning">
            目前資料庫尚未啟用考試目標資料表，請稍後再試
          </Notice>
        )}

        {atActiveLimit && (
          <Notice tone="warning">
            進行中的學校考試已達上限（{MAX_ACTIVE_SCHOOL_PLANS} 場）。請先在目標頁刪除不需要的場次再新增
          </Notice>
        )}

        {submitError && <Notice tone="incorrect">{submitError}</Notice>}

        <Card className="space-y-6">
          {/* 1. 科目（11 個分章科目） */}
          <section className="space-y-3" aria-labelledby="school-subject-heading">
            <div>
              <h2 id="school-subject-heading" className="text-title font-semibold text-ink-strong">
                科目
              </h2>
              <p className="mt-0.5 text-meta text-ink-muted">
                從 11 個分章科目選一科；選好後會自動填入預設名稱並列出章節
              </p>
            </div>

            <div role="group" aria-label="選擇科目" className="flex flex-wrap gap-2">
              {subjects.map((s) => (
                <Chip
                  key={s.id}
                  selected={s.id === subjectId}
                  onToggle={() => handleSelectSubject(s)}
                  count={counts?.bySubject.get(s.id)}
                >
                  {s.name}
                </Chip>
              ))}
            </div>

            {subjectError && (
              <p role="alert" className="text-meta text-incorrect-ink">
                {subjectError}
              </p>
            )}
          </section>

          <hr className="border-line" />

          {/* 2. 名稱 */}
          <section className="space-y-2" aria-labelledby="school-title-heading">
            <h2 id="school-title-heading" className="text-title font-semibold text-ink-strong">
              名稱
            </h2>
            <TextField
              label="考試名稱"
              hideLabel
              required
              maxLength={MAX_SCHOOL_PLAN_TITLE_LEN}
              placeholder="例：內外 期中考"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setTitleError(undefined);
              }}
              error={titleError}
              hint="預設為「科目名＋期中考」，可點下方快速選項或自己輸入；章節標記只顯示考試名稱（最多 6 字）"
            />
            <div role="group" aria-label="快速選項" className="flex flex-wrap gap-2">
              {SCHOOL_PLAN_QUICK_NAMES.map((name) => (
                <Chip
                  key={name}
                  selected={title.trim().endsWith(name)}
                  onToggle={() => handleQuickName(name)}
                >
                  {name}
                </Chip>
              ))}
            </div>
          </section>

          <hr className="border-line" />

          {/* 3. 章節多選（沿用出題設定的章節勾選清單，顯示主章題數） */}
          <section className="space-y-3" aria-labelledby="school-chapters-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 id="school-chapters-heading" className="text-title font-semibold text-ink-strong">
                  章節
                </h2>
                <p className="mt-0.5 text-meta text-ink-muted">
                  勾選本次考試範圍，右側數字為目前梯次範圍內的主章題數
                </p>
              </div>
              {subjectId && (
                <span className="text-meta font-medium text-ink-muted tabular-nums">
                  已選 {selectedChapterIds.length}／{subjectChapters.length} 章
                </span>
              )}
            </div>

            {!subjectId ? (
              <p className="rounded-btn bg-inset px-4 py-3 text-ui text-ink-muted">
                先選擇上方的科目，就會列出該科各章節
              </p>
            ) : !index && !indexError ? (
              <div className="space-y-2" aria-busy="true">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-4/5" />
              </div>
            ) : (
              <div>
                <div className="mb-2 flex flex-wrap gap-2">
                  <Button variant="gray" onClick={selectAllChapters}>
                    整科全選
                  </Button>
                  <Button
                    variant="plain"
                    disabled={selectedChapterIds.length === 0}
                    onClick={clearChapters}
                  >
                    清除
                  </Button>
                </div>
                <div className="grid gap-x-4 md:grid-cols-2">
                  {subjectChapters.map((c) => (
                    <Checkbox
                      key={c.id}
                      checked={selectedChapterIds.includes(c.id)}
                      onChange={() => toggleChapter(c.id)}
                      label={
                        <>
                          <span className="mr-1.5 text-meta text-ink-muted">{c.chapter_no}</span>
                          {c.title}
                        </>
                      }
                      count={counts?.byChapter.get(c.id)}
                    />
                  ))}
                </div>
              </div>
            )}

            {chapterError && (
              <p role="alert" className="text-meta text-incorrect-ink">
                {chapterError}
              </p>
            )}
          </section>

          <hr className="border-line" />

          {/* 4. 考試日期（必填） */}
          <section className="space-y-3" aria-labelledby="school-date-heading">
            <div className="flex items-center gap-2">
              <CalendarDays size={18} aria-hidden className="text-blue-accent" />
              <h2 id="school-date-heading" className="text-title font-semibold text-ink-strong">
                考試日期
              </h2>
            </div>

            <TextField
              type="date"
              label="考試日期"
              hideLabel
              required
              value={examDate}
              onChange={(e) => {
                setExamDate(e.target.value);
                setDateError(undefined);
              }}
              error={dateError}
              hint={
                isDatePast
                  ? "這個日期已經過去，儲存後會自動歸類到「已結束」"
                  : "考試日過後會自動移到「已結束」，不打擾作答；作答紀錄都會保留"
              }
            />
          </section>

          <hr className="border-line" />

          {/* 5. 梯次範圍（跟隨全域／全部） */}
          <section className="space-y-3" aria-labelledby="school-sitting-heading">
            <div>
              <h2 id="school-sitting-heading" className="text-title font-semibold text-ink-strong">
                梯次範圍
              </h2>
              <p className="mt-0.5 text-meta text-ink-muted">
                決定這場考試計算進度與點「做題」時納入哪些梯次的考題
              </p>
            </div>

            <Segmented<SittingMode>
              label="梯次範圍"
              value={sittingMode}
              onChange={setSittingMode}
              options={[
                { value: "follow_global", label: "跟隨全域範圍" },
                { value: "all", label: "全部歷年" },
              ]}
            />

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-ink-muted tabular-nums">
              {sittingMode === "follow_global" ? (
                <>
                  <span>目前全域範圍：{globalSummary}</span>
                  <LinkButton href="/settings#scope" variant="plain">
                    改全域範圍
                  </LinkButton>
                </>
              ) : (
                <span>固定涵蓋全部歷年：{allSummary}，不受全域範圍影響</span>
              )}
            </div>
          </section>

          {/* 6. 即時題數摘要（quiz-index.json，不查 Supabase） */}
          <div
            aria-live="polite"
            className="flex flex-wrap items-baseline justify-between gap-2 rounded-btn bg-inset px-4 py-3"
          >
            <span className="text-ui font-medium text-ink">目標範圍題數</span>
            <span className="text-title font-bold text-blue-deep tabular-nums">
              {indexError
                ? "讀不到題庫索引，請重新整理再試"
                : selectedChapterIds.length === 0
                  ? "共 0 題・0 章"
                  : selectedQuestionCount !== null
                    ? `共 ${selectedQuestionCount.toLocaleString("zh-TW")} 題・${selectedChapterIds.length} 章`
                    : "計算中…"}
            </span>
          </div>

          {selectedChapterIds.length > 0 && selectedQuestionCount === 0 && (
            <Notice tone="warning">
              目前梯次範圍內所選章節沒有題目，可以改選「全部歷年」或多勾選其他章節
            </Notice>
          )}

          {/* 7. 送出與刪除動作 */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            {isEdit && (
              <Button
                variant="danger"
                size="lg"
                icon={Trash2}
                disabled={pending}
                className="mr-auto"
                onClick={() => {
                  setDeleteError(null);
                  setDeleteOpen(true);
                }}
              >
                刪除目標
              </Button>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3">
              <LinkButton href="/plan?tab=school" variant="plain" size="lg">
                {isEdit ? "返回目標頁" : "取消"}
              </LinkButton>
              <Button type="submit" variant="primary" size="lg" loading={pending}>
                {isEdit ? "儲存修改" : "建立目標"}
              </Button>
            </div>
          </div>
        </Card>
      </form>

      <Dialog
        open={deleteOpen}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        title="刪除學校考試目標"
        actions={
          <>
            <Button variant="plain" disabled={deleting} onClick={() => setDeleteOpen(false)}>
              取消
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              確定刪除
            </Button>
          </>
        }
      >
        <p className="text-ui text-ink">
          會刪除「{existingPlan?.title}」這筆考試目標，你的所有作答紀錄、錯題本與收藏都會保留。
        </p>
        {deleteError && (
          <Notice tone="incorrect" className="mt-3">
            {deleteError}
          </Notice>
        )}
      </Dialog>
    </>
  );
}
