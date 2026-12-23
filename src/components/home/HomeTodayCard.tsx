"use client";

import Link from "next/link";
import { BookOpen, CalendarCheck, ChevronRight, TrendingDown, type LucideIcon } from "lucide-react";
import { useContinueCandidate, type ContinueCandidate } from "@/components/home/use-continue-candidate";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { DashCard, DashCardTitle } from "@/components/ui/dash-card";
import { FOCUS, LinkButton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { CompactAnswerEntry, NationalPlan } from "@/lib/plans";

export interface WeakChapterPick {
  id: number;
  label: string;
  wrong: number;
}

interface HomeTodayCardProps {
  isLoggedIn: boolean;
  /** 目前登入帳號 id（用於分帳號讀取同組續答暫存；未傳時退回 useViewer().userId） */
  userId?: string | null;
  /** 今天該複習幾題（間隔複習，只算錯題）；未登入為 0 */
  dueCount: number;
  /** 今天該複習的組成說明（錯題＋不確定但答對＋到期複習）；null 或沒給就用預設副標 */
  dueNote?: string | null;
  /** 近 7 天最弱的一章；沒有時 null */
  weak: WeakChapterPick | null;
  plan: NationalPlan | null;
  answerEntries: CompactAnswerEntry[];
  /** 未登入：登入後回到哪（被導回登入時是原本要去的頁面） */
  loginNext?: string;
  /** 被需要登入的頁面導回來時，登入是主要動作、開始讀書退成次要 */
  loginFirst?: boolean;
  /** 只給本機開發預覽（?demo-dashboard=1）：直接指定「繼續上次」，不讀 localStorage */
  demoContinue?: ContinueCandidate | null;
  /** 「12月9日 週三」：手機的首頁標題列不再放日期，改顯示在卡片標題右邊（md 以上標題列仍有日期，這裡隱藏） */
  dateLabel?: string;
}

function TodayRow({
  icon: Icon,
  title,
  titleSuffix,
  meta,
  mobileMeta,
  action,
}: {
  icon: LucideIcon;
  title: string;
  titleSuffix?: string;
  meta?: string;
  mobileMeta?: string;
  action: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-btn bg-blue-light text-blue-ink">
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-ui leading-snug font-semibold break-words text-ink-strong">
          <span>{title}</span>
          {titleSuffix && <span className="hidden tabular-nums sm:inline">{titleSuffix}</span>}
        </p>
        {meta && <p className="mt-0.5 text-meta leading-snug break-words text-ink-muted">{meta}</p>}
        {!meta && mobileMeta && (
          <p className="mt-0.5 break-words text-meta text-ink-muted tabular-nums sm:hidden">{mobileMeta}</p>
        )}
      </div>
      {action}
    </li>
  );
}

/**
 * 首頁「今天做這些」（批次 24b 的主角）：把原本分散的「今天該複習」「繼續上次」「弱點加強」合成一張待辦卡，
 * 每列一個動作、按鈕靠右；沒有的項目不顯示。三列都沒有時只留一顆「開始讀書」主要按鈕。
 * 一個畫面只有一顆 primary：第一列的按鈕是 primary，其餘是 soft。
 * 未登入：標題改「開始讀書」，列出「繼續上次」（讀本機紀錄），底部是登入引導與「開始讀書」。
 */
export function HomeTodayCard({
  isLoggedIn,
  userId: userIdProp,
  dueCount,
  dueNote,
  weak,
  plan,
  answerEntries,
  loginNext,
  loginFirst = false,
  demoContinue,
  dateLabel,
}: HomeTodayCardProps) {
  const viewer = useViewer();
  const activeUserId = isLoggedIn ? (userIdProp ?? viewer.userId) : null;
  const detected = useContinueCandidate(plan, answerEntries, activeUserId);
  const resume = demoContinue === undefined ? detected.resume : demoContinue;
  const alongside = demoContinue === undefined ? detected.alongside : [];
  const firstPaper = demoContinue === undefined ? detected.firstPaper : null;

  type Row = {
    key: string;
    icon: LucideIcon;
    title: string;
    titleSuffix?: string;
    meta?: string;
    mobileMeta?: string;
    href: string;
    cta: string;
  };
  const rows: Row[] = [];
  const needsFirstPaper = Boolean(plan) && answerEntries.length === 0;
  if (isLoggedIn && dueCount > 0) {
    rows.push({
      key: "review",
      icon: CalendarCheck,
      title: `今天該複習 ${dueCount} 題`,
      meta: dueNote ?? undefined,
      href: "/quiz/review?source=due",
      cta: "開始複習",
    });
  }
  for (const candidate of [firstPaper, resume, ...alongside]) {
    if (!candidate) continue;
    const resumePrefix =
      candidate.kind === "quiz"
        ? candidate.complete
          ? "再練一次｜"
          : "繼續刷題｜"
        : candidate.kind === "reading"
          ? "繼續讀｜"
          : candidate.kind === "firstPaper" ? "開始第一份：" : "繼續上次：";
    rows.push({
      key: candidate === resume || !resume ? "resume" : (candidate.kind ?? "resume"),
      icon: BookOpen,
      title: `${resumePrefix}${candidate.label}`,
      titleSuffix: candidate.progressLabel ? `・${candidate.progressLabel}` : undefined,
      mobileMeta: candidate.progressLabel,
      href: candidate.href,
      cta: candidate.cta ?? (candidate.kind === "reading" ? "繼續讀" : "繼續"),
    });
  }
  if (isLoggedIn && weak) {
    rows.push({
      key: "weak",
      icon: TrendingDown,
      title: `弱點加強：${weak.label}`,
      meta: `近 7 天錯 ${weak.wrong} 題`,
      href: `/chapters/${weak.id}/quiz`,
      cta: "刷本章",
    });
  }

  // 只有「繼續上次」一列時（批次 30）：縮成「上次讀到＋科目名｜繼續讀 ›」，不再把整張卡撐高留空白
  const compactResume = rows.length === 1 && rows[0].key === "resume" ? firstPaper ?? resume : null;

  // 已登入：第一列是主要動作；未登入：登入／開始讀書在底部，列裡的按鈕都是次要
  const primaryIndex = isLoggedIn ? 0 : -1;

  return (
    <DashCard className={cn("flex flex-col", !compactResume && "h-full")}>
      <DashCardTitle
        action={
          dateLabel && <span className="text-meta font-medium text-ink-muted tabular-nums lg:hidden">{dateLabel}</span>
        }
      >
        {isLoggedIn ? "今天做這些" : "開始讀書"}
      </DashCardTitle>

      {isLoggedIn && rows.length === 0 ? (
        <div className="flex flex-1 flex-col justify-center gap-3">
          <p className="text-ui text-ink">{needsFirstPaper ? "從國考目標選一份考卷開始吧" : "今天沒有待辦，挑一個科目開始吧"}</p>
          <div className="flex justify-end">
            <LinkButton href={needsFirstPaper ? "/plan" : "/subjects"} variant="primary" size="lg" className="h-12 min-w-[160px]">
              {needsFirstPaper ? "查看目標" : "開始讀書"}
            </LinkButton>
          </div>
        </div>
      ) : (
        <>
          {compactResume && (
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-meta text-ink-muted">
                  {compactResume.kind === "quiz"
                    ? compactResume.complete
                      ? "上次刷題已完成"
                      : "繼續刷題"
                    : compactResume.kind === "firstPaper" ? "開始第一份" : "上次讀到"}
                </p>
                <p className="flex min-w-0 flex-wrap items-baseline text-title font-bold text-ink-strong">
                  <span className="min-w-0 break-words">{compactResume.label}</span>
                  {compactResume.progressLabel && (
                    <span className="shrink-0 tabular-nums">・{compactResume.progressLabel}</span>
                  )}
                </p>
              </div>
              <LinkButton href={compactResume.href} variant="primary" size="lg" iconEnd={ChevronRight} className="shrink-0">
                {compactResume.cta ?? "繼續讀"}
              </LinkButton>
            </div>
          )}
          {rows.length > 0 && !compactResume && (
            <ul className="flex flex-col justify-center divide-y divide-line md:flex-1">
              {rows.map((r, i) => (
                <TodayRow
                  key={r.key}
                  icon={r.icon}
                  title={r.title}
                  titleSuffix={r.titleSuffix}
                  meta={r.meta}
                  mobileMeta={r.mobileMeta}
                  action={
                    <LinkButton href={r.href} variant={i === primaryIndex ? "primary" : "soft"}>
                      {r.cta}
                    </LinkButton>
                  }
                />
              ))}
            </ul>
          )}
          {!isLoggedIn && (
            <div className={cn("flex flex-col gap-3 pt-3", !compactResume && "mt-auto")}>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 text-meta text-ink-muted">登入後才會記錄作答與錯題</p>
                <div className="flex w-full flex-col items-stretch gap-2 md:w-auto md:flex-row md:items-center md:justify-end">
                  <GoogleLoginButton next={loginNext} tone={loginFirst ? "primary" : "secondary"} />
                  {!compactResume && (
                    <LinkButton
                      href="/subjects"
                      variant={loginFirst ? "gray" : "primary"}
                      size="lg"
                      className="h-12 min-w-[140px]"
                    >
                      開始讀書
                    </LinkButton>
                  )}
                </div>
              </div>
              {/* 放在按鈕下方，手機首屏的「開始讀書」位置不變；有「繼續上次」的人不是第一次來，不顯示 */}
              {!compactResume && (
                <Link
                  href="/guide/start"
                  className={cn(
                    "-my-2 inline-flex min-h-(--tap) items-center self-center rounded-btn px-2 text-ui text-blue-deep underline underline-offset-2 md:self-end",
                    FOCUS,
                  )}
                >
                  第一次來？看怎麼開始
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </DashCard>
  );
}
