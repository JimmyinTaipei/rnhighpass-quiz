"use client";

import { useMemo } from "react";
import { Target } from "lucide-react";
import { PlanHubView } from "@/components/plan/PlanHubView";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { PageHeader } from "@/components/ui/page";
import { Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import {
  useGuestArchivedNationalPlans,
  useGuestPlan,
  useGuestSchoolPlans,
} from "@/lib/guest-plan";
import { partitionSchoolPlans, type PlanKind } from "@/lib/plans";
import type { Chapter, Subject } from "@/lib/types";
import { useIsClient } from "@/lib/use-is-client";

interface GuestPlanPageViewProps {
  todayIso: string;
  requestedTab: PlanKind | null;
  subjects: Subject[];
  chapters: Chapter[];
}

/**
 * 未登入時的 `/plan` 目標頁檢視（D-4／A-1）：
 * - 讀取本機 localStorage 的國考目標與學校考試清單（含自動歸類已結束）
 * - 有任何目標時進入共用 PlanHubView（支援修改、刪除、讀重點、做題）
 * - 完全沒有目標時顯示設定與登入引導
 */
export function GuestPlanPageView({
  todayIso,
  requestedTab,
  subjects,
  chapters,
}: GuestPlanPageViewProps) {
  const isClient = useIsClient();
  const guestNational = useGuestPlan();
  const guestArchivedNational = useGuestArchivedNationalPlans();
  const guestSchools = useGuestSchoolPlans();

  const { active: activeSchool, archived: archivedSchool } = useMemo(
    () => partitionSchoolPlans(guestSchools, todayIso),
    [guestSchools, todayIso],
  );

  const hasAny =
    guestNational !== null ||
    guestArchivedNational.length > 0 ||
    activeSchool.length > 0 ||
    archivedSchool.length > 0;

  if (!isClient || !hasAny) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <PageHeader title="考試目標" />
        <Card padding="none">
          <EmptyState
            icon={Target}
            title="尚未設定考試目標"
            action={
              <>
                <LinkButton href="/plan/new?kind=national" variant="primary" size="lg">
                  設定國考目標
                </LinkButton>
                <LinkButton href="/plan/new?kind=school" variant="gray" size="lg">
                  新增學校考試
                </LinkButton>
                <GoogleLoginButton next="/plan" tone="secondary" />
              </>
            }
          >
            未登入也可以先設定國考或學校考試目標（暫存在這台裝置）；登入後可確認加入帳號並開始記錄進度與正確率
          </EmptyState>
        </Card>
      </main>
    );
  }

  const initialTab: PlanKind =
    requestedTab ??
    (guestNational || guestArchivedNational.length > 0 ? "national" : "school");

  return (
    <PlanHubView
      key={`guest-${initialTab}`}
      initialTab={initialTab}
      nationalPlan={guestNational}
      archivedNationalPlans={guestArchivedNational}
      activeSchoolPlans={activeSchool}
      archivedSchoolPlans={archivedSchool}
      subjects={subjects}
      chapters={chapters}
      answerEntries={[]}
      todayIso={todayIso}
      isGuest
    />
  );
}
