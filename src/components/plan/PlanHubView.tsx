"use client";

import { useEffect, useMemo, useState } from "react";
import { Archive, Calendar, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { ArchivedPlansSection } from "@/components/plan/ArchivedPlansSection";
import { GuestPlanAdoptCard } from "@/components/plan/GuestPlanAdoptCard";
import { PlanDashboardView } from "@/components/plan/PlanDashboardView";
import { SchoolPlanSection } from "@/components/plan/SchoolPlanSection";
import { Tabs } from "@/components/ui/controls";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { Dialog, useToast } from "@/components/ui/overlays";
import { PageHeader } from "@/components/ui/page";
import { Button, Card, EmptyState, LinkButton, Notice } from "@/components/ui/primitives";
import { daysUntilExam } from "@/data/exam-calendar";
import { scopeRangeLabel } from "@/lib/global-scope";
import { archiveGuestPlan, deleteGuestNationalPlan } from "@/lib/guest-plan";
import {
  countNationalPlanScope,
  type CompactAnswerEntry,
  type NationalPlan,
  type PlanKind,
  type SchoolPlan,
} from "@/lib/plans";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import { EXAM_GROUP_ORDER } from "@/lib/subject-groups";
import type { Chapter, Subject } from "@/lib/types";

interface PlanHubViewProps {
  initialTab: PlanKind;
  nationalPlan: NationalPlan | null;
  archivedNationalPlans: NationalPlan[];
  activeSchoolPlans: SchoolPlan[];
  archivedSchoolPlans: SchoolPlan[];
  subjects: Subject[];
  chapters: Chapter[];
  answerEntries: CompactAnswerEntry[];
  todayIso: string;
  isGuest?: boolean;
  isDemo?: boolean;
}

/**
 * `/plan` 統一容器（A-1／A-6）：
 * - 以分頁（Tabs）並列「護理師國考」與「學校考試」，避免 1,700px 高的國考方格與多場學校考試上下互相擠壓
 * - 網址支援 ?tab=national|school 與 #school-plan-<id> 直達對應學校考試卡片
 * - 下方「已結束」統一列出已封存的國考目標與已結束的學校考試（依考試日期新到舊）
 * - 登入與未登入（localStorage）共用同一套版面與操作
 */
export function PlanHubView({
  initialTab,
  nationalPlan,
  archivedNationalPlans,
  activeSchoolPlans,
  archivedSchoolPlans,
  subjects,
  chapters,
  answerEntries,
  todayIso,
  isGuest = false,
  isDemo = false,
}: PlanHubViewProps) {
  const [activeTab, setActiveTab] = useState<PlanKind>(initialTab);
  const [index, setIndex] = useState<QuizIndex | null>(null);
  const [indexError, setIndexError] = useState(false);
  const [attempt, setAttempt] = useState(0);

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

  // 從首頁點單場學校考試進來（/plan?tab=school#school-plan-<id>）時自動捲到對應卡片
  useEffect(() => {
    if (activeTab !== "school" || typeof window === "undefined") return;
    const hash = window.location.hash;
    if (!hash || !hash.startsWith("#school-plan-")) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [activeTab]);

  const handleTabChange = (next: PlanKind) => {
    setActiveTab(next);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.set("tab", next);
      window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
    }
  };

  const hasAnySchool = activeSchoolPlans.length > 0 || archivedSchoolPlans.length > 0;
  const schoolTabLabel =
    activeSchoolPlans.length > 0 ? `學校考試（${activeSchoolPlans.length}）` : "學校考試";

  // 一個畫面最多一顆 primary 按鈕：
  // - 學校分頁有目標時，頁首「新增學校考試」為主按鈕；無目標時空狀態內為主按鈕
  // - 國考分頁內已有「繼續」或「設定國考目標」主按鈕，頁首改放次要按鈕
  const headerAction =
    activeTab === "school" && hasAnySchool ? (
      <LinkButton href="/plan/new?kind=school" variant="primary" size="lg" icon={Plus}>
        新增學校考試
      </LinkButton>
    ) : activeTab === "national" ? (
      <LinkButton href="/plan/new?kind=school" variant="gray" size="lg" icon={Plus}>
        新增學校考試
      </LinkButton>
    ) : null;

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8">
      {isDemo && (
        <Notice tone="warning">
          本機開發預覽（使用假目標與假作答紀錄，不會寫入資料庫）
        </Notice>
      )}

      <PageHeader className="mb-0" title="考試目標" actions={headerAction} />

      {!isGuest && !isDemo && <GuestPlanAdoptCard />}

      <Tabs<PlanKind>
        label="目標類型"
        idPrefix="plan-tab"
        value={activeTab}
        onChange={handleTabChange}
        className="overflow-y-hidden"
        tabs={[
          { value: "national", label: "護理師國考" },
          { value: "school", label: schoolTabLabel },
        ]}
      />

      {activeTab === "national" ? (
        <section role="tabpanel" aria-labelledby="plan-tab-national">
          {nationalPlan ? (
            isGuest ? (
              <GuestNationalTabContent
                plan={nationalPlan}
                index={index}
                todayIso={todayIso}
              />
            ) : (
              <PlanDashboardView
                plan={nationalPlan}
                subjects={subjects}
                chapters={chapters}
                answerEntries={answerEntries}
                todayIso={todayIso}
                isDemo={isDemo}
                embedded
              />
            )
          ) : (
            <Card padding="none">
              <EmptyState
                icon={Target}
                title="尚未設定國考目標"
                action={
                  <LinkButton href="/plan/new?kind=national" variant="primary" size="lg">
                    設定國考目標
                  </LinkButton>
                }
              >
                設定下一次護理師國考日期與練習梯次範圍，追蹤五考科完成進度與各卷狀態
              </EmptyState>
            </Card>
          )}
        </section>
      ) : (
        <section role="tabpanel" aria-labelledby="plan-tab-school">
          <SchoolPlanSection
            activePlans={activeSchoolPlans}
            archivedPlans={archivedSchoolPlans}
            subjects={subjects}
            chapters={chapters}
            answerEntries={answerEntries}
            index={index}
            indexError={indexError}
            onRetryIndex={() => setAttempt((n) => n + 1)}
            todayIso={todayIso}
            isGuest={isGuest}
            isDemo={isDemo}
          />
        </section>
      )}
      <ArchivedPlansSection
        key={
          (!nationalPlan && archivedNationalPlans.length > 0) ||
          (activeSchoolPlans.length === 0 && archivedSchoolPlans.length > 0)
            ? "archived-open"
            : "archived-closed"
        }
        archivedNationalPlans={archivedNationalPlans}
        archivedSchoolPlans={archivedSchoolPlans}
        hasActiveNational={nationalPlan !== null}
        subjects={subjects}
        chapters={chapters}
        answerEntries={answerEntries}
        index={index}
        todayIso={todayIso}
        defaultOpen={
          (!nationalPlan && archivedNationalPlans.length > 0) ||
          (activeSchoolPlans.length === 0 && archivedSchoolPlans.length > 0)
        }
        isGuest={isGuest}
        isDemo={isDemo}
      />
    </main>
  );
}

function GuestNationalTabContent({
  plan,
  index,
  todayIso,
}: {
  plan: NationalPlan;
  index: QuizIndex | null;
  todayIso: string;
}) {
  const toast = useToast();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const counts = useMemo(
    () => (index ? countNationalPlanScope(index, plan.scope) : null),
    [index, plan.scope],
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-title font-bold text-ink-strong">{plan.title}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-ui text-ink-muted tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-strong">
              <Calendar size={15} aria-hidden className="text-blue-accent" />
              {plan.examDate ? `${plan.examDate}・${countdownText}` : countdownText}
            </span>
            <span aria-hidden>｜</span>
            <span>
              範圍：{rangeText}（{groupCountText}）
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <LinkButton href="/plan/new?kind=national" variant="gray" size="lg" icon={Pencil}>
            修改
          </LinkButton>
          <Button
            variant="plain"
            size="lg"
            icon={Archive}
            onClick={() => setArchiveOpen(true)}
          >
            封存目標
          </Button>
          <Button
            variant="danger"
            size="lg"
            icon={Trash2}
            onClick={() => setDeleteOpen(true)}
          >
            刪除目標
          </Button>
        </div>
      </div>

      <Card padding="none">
        <EmptyState
          icon={Target}
          title="登入後開始記錄進度"
          action={<GoogleLoginButton next="/plan" tone="primary" />}
        >
          {counts
            ? `這個目標涵蓋 ${counts.questionCount.toLocaleString("zh-TW")} 題、${counts.paperCount.toLocaleString("zh-TW")} 卷。登入後可確認是否把目標加入帳號（若帳號內已有進行中目標則不會覆蓋），並開始追蹤五科進度與考卷方格`
            : "這個目標目前暫存在這台裝置。登入後可確認是否把目標加入帳號（若帳號內已有進行中目標則不會覆蓋），並開始追蹤五科進度與考卷方格"}
        </EmptyState>
      </Card>

      <Dialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        title="封存國考目標"
        actions={
          <>
            <Button variant="plain" onClick={() => setArchiveOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                archiveGuestPlan();
                setArchiveOpen(false);
                toast("已封存這次國考目標");
              }}
            >
              確定封存
            </Button>
          </>
        }
      >
        <p className="text-ui text-ink">
          封存後會移到下方「已結束」，之後可以重新啟用或刪除。
        </p>
      </Dialog>

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="刪除國考目標"
        actions={
          <>
            <Button variant="plain" onClick={() => setDeleteOpen(false)}>
              取消
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteGuestNationalPlan(plan.id);
                setDeleteOpen(false);
                toast("已刪除國考目標");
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
      </Dialog>
    </div>
  );
}
