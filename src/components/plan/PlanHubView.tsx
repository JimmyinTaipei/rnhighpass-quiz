"use client";

import { useEffect, useState } from "react";
import { Plus, Target } from "lucide-react";
import { ArchivedPlansSection } from "@/components/plan/ArchivedPlansSection";
import { PlanDashboardView } from "@/components/plan/PlanDashboardView";
import { SchoolPlanSection } from "@/components/plan/SchoolPlanSection";
import { Tabs } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton, Notice } from "@/components/ui/primitives";
import {
  type CompactAnswerEntry,
  type NationalPlan,
  type PlanKind,
  type SchoolPlan,
} from "@/lib/plans";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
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
  isDemo?: boolean;
}

/**
 * `/plan` 統一容器（A-1／A-6）：
 * - 以分頁（Tabs）並列「護理師國考」與「學校考試」，避免 1,700px 高的國考方格與多場學校考試上下互相擠壓
 * - 網址支援 ?tab=national|school 與 #school-plan-<id> 直達對應學校考試卡片
 * - 下方「已結束」統一列出已封存的國考目標與已結束的學校考試（依考試日期新到舊）
 * - 只給登入者（未登入的 /plan 在 page.tsx 顯示登入說明）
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
        新增考試
      </LinkButton>
    ) : activeTab === "national" ? (
      <LinkButton href="/plan/new?kind=school" variant="gray" size="lg" icon={Plus}>
        新增考試
      </LinkButton>
    ) : null;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8">
      {isDemo && (
        <Notice tone="warning">
          本機開發預覽（使用假目標與假作答紀錄，不會寫入資料庫）
        </Notice>
      )}

      <PageHeader className="mb-0" title="考試目標" actions={headerAction} />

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
            <PlanDashboardView
              plan={nationalPlan}
              subjects={subjects}
              chapters={chapters}
              answerEntries={answerEntries}
              todayIso={todayIso}
              isDemo={isDemo}
              embedded
            />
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
        isDemo={isDemo}
      />
    </main>
  );
}
