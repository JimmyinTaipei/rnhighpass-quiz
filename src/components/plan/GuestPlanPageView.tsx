"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Calendar, Pencil, Target } from "lucide-react";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { Dialog, useToast } from "@/components/ui/overlays";
import { PageHeader } from "@/components/ui/page";
import { Button, Card, EmptyState, LinkButton } from "@/components/ui/primitives";
import { daysUntilExam } from "@/data/exam-calendar";
import { scopeRangeLabel } from "@/lib/global-scope";
import { clearGuestPlan, useGuestPlan } from "@/lib/guest-plan";
import { countNationalPlanScope } from "@/lib/plans";
import { loadIndex, type QuizIndex } from "@/lib/quiz-index";
import { EXAM_GROUP_ORDER } from "@/lib/subject-groups";
import { useIsClient } from "@/lib/use-is-client";

/**
 * 未登入時的 `/plan` 目標頁檢視（D-4）：
 * - 若本機 localStorage 已有目標：顯示倒數與範圍、「修改」「封存目標」，進度區顯示「登入後開始記錄進度」
 * - 若無目標：顯示登入與先在本機設定目標的引導
 */
export function GuestPlanPageView({ todayIso }: { todayIso: string }) {
  const isClient = useIsClient();
  const guestPlan = useGuestPlan();
  const router = useRouter();
  const toast = useToast();

  const [index, setIndex] = useState<QuizIndex | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  useEffect(() => {
    if (!guestPlan) return;
    let alive = true;
    loadIndex().then(
      (data) => {
        if (alive) setIndex(data);
      },
      () => {
        // 靜態索引讀取失敗時仍可顯示日期與範圍
      },
    );
    return () => {
      alive = false;
    };
  }, [guestPlan]);

  const counts = useMemo(
    () => (guestPlan && index ? countNationalPlanScope(index, guestPlan.scope) : null),
    [guestPlan, index],
  );

  if (!isClient || !guestPlan) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <PageHeader
          crumbs={[{ label: "首頁", href: "/" }, { label: "國考目標" }]}
          title="國考目標"
        />
        <Card padding="none">
          <EmptyState
            icon={Target}
            title="尚未設定國考目標"
            action={
              <>
                <LinkButton href="/plan/new" variant="primary" size="lg">
                  設定國考目標
                </LinkButton>
                <GoogleLoginButton next="/plan" tone="secondary" />
              </>
            }
          >
            未登入也可以先設定考試日期與範圍（暫存在這台裝置）；登入後會同步到帳號並追蹤五科進度與考卷方格
          </EmptyState>
        </Card>
      </main>
    );
  }

  const days = guestPlan.examDate ? daysUntilExam(guestPlan.examDate, todayIso) : null;
  const countdownText =
    days === null
      ? "尚未設定日期"
      : days > 0
        ? `還有 ${days} 天`
        : days === 0
          ? "就是今天"
          : `已過 ${Math.abs(days)} 天`;
  const rangeText = scopeRangeLabel({ from: guestPlan.scope.from, to: guestPlan.scope.to });
  const groupCountText =
    guestPlan.scope.groups.length === EXAM_GROUP_ORDER.length
      ? "5 考科全選"
      : `${guestPlan.scope.groups.length} 考科`;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8">
      <PageHeader
        className="mb-0"
        crumbs={[{ label: "首頁", href: "/" }, { label: "國考目標" }]}
        title={guestPlan.title}
        meta={
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-ui text-ink-muted tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-strong">
              <Calendar size={15} aria-hidden className="text-blue-accent" />
              {guestPlan.examDate ? `${guestPlan.examDate}・${countdownText}` : countdownText}
            </span>
            <span aria-hidden>｜</span>
            <span>
              範圍：{rangeText}（{groupCountText}）
            </span>
          </div>
        }
        actions={
          <>
            <LinkButton href="/plan/new" variant="gray" size="lg" icon={Pencil}>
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
          </>
        }
      />

      <Card padding="none">
        <EmptyState
          icon={Target}
          title="登入後開始記錄進度"
          action={<GoogleLoginButton next="/plan" tone="primary" />}
        >
          {counts
            ? `這個目標涵蓋 ${counts.questionCount.toLocaleString("zh-TW")} 題、${counts.paperCount.toLocaleString("zh-TW")} 卷。登入後會自動把目標同步到帳號（若帳號內已有進行中目標則以帳號為準），並開始追蹤五科進度與考卷方格。`
            : "這個目標目前暫存在這台裝置。登入後會自動把目標同步到帳號（若帳號內已有進行中目標則以帳號為準），並開始追蹤五科進度與考卷方格。"}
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
                clearGuestPlan();
                setArchiveOpen(false);
                toast("已封存這次國考目標");
                router.push("/");
              }}
            >
              確定封存
            </Button>
          </>
        }
      >
        <p className="text-ui text-ink">
          會移除暫存在這台裝置的國考目標，首頁會回到沒有目標的狀態，隨時可以重新建立。
        </p>
      </Dialog>
    </main>
  );
}
