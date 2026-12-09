"use client";

import { BookOpen, CalendarCheck, TrendingDown, type LucideIcon } from "lucide-react";
import { useContinueCandidate, type ContinueCandidate } from "@/components/home/use-continue-candidate";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { DashCard, DashCardTitle } from "@/components/ui/dash-card";
import { LinkButton } from "@/components/ui/primitives";
import type { CompactAnswerEntry, NationalPlan } from "@/lib/plans";

export interface WeakChapterPick {
  id: number;
  label: string;
  wrong: number;
}

interface HomeTodayCardProps {
  isLoggedIn: boolean;
  /** 今天該複習幾題（間隔複習，只算錯題）；未登入為 0 */
  dueCount: number;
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
  meta,
  action,
}: {
  icon: LucideIcon;
  title: string;
  meta?: string;
  action: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-btn bg-blue-light text-blue-ink">
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-ui font-semibold text-ink-strong">{title}</p>
        {meta && <p className="truncate text-meta text-ink-muted">{meta}</p>}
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
  dueCount,
  weak,
  plan,
  answerEntries,
  loginNext,
  loginFirst = false,
  demoContinue,
  dateLabel,
}: HomeTodayCardProps) {
  const detected = useContinueCandidate(plan, answerEntries);
  const resume = demoContinue === undefined ? detected : demoContinue;

  type Row = { key: string; icon: LucideIcon; title: string; meta?: string; href: string; cta: string };
  const rows: Row[] = [];
  if (isLoggedIn && dueCount > 0) {
    rows.push({
      key: "review",
      icon: CalendarCheck,
      title: `今天該複習 ${dueCount} 題`,
      meta: "錯題依記憶間隔排程",
      href: "/quiz/review?source=due",
      cta: "開始複習",
    });
  }
  if (resume) {
    rows.push({
      key: "resume",
      icon: BookOpen,
      title: `繼續上次：${resume.label}`,
      href: resume.href,
      cta: "繼續",
    });
  }
  if (isLoggedIn && weak) {
    rows.push({
      key: "weak",
      icon: TrendingDown,
      title: `弱點加強：${weak.label}`,
      meta: `近 7 天錯 ${weak.wrong} 題`,
      href: `/chapters/${weak.id}/quiz`,
      cta: "去練習",
    });
  }

  // 已登入：第一列是主要動作；未登入：登入／開始讀書在底部，列裡的按鈕都是次要
  const primaryIndex = isLoggedIn ? 0 : -1;

  return (
    <DashCard className="flex h-full flex-col">
      <DashCardTitle
        action={
          dateLabel && <span className="text-meta font-medium text-ink-muted tabular-nums md:hidden">{dateLabel}</span>
        }
      >
        {isLoggedIn ? "今天做這些" : "開始讀書"}
      </DashCardTitle>

      {isLoggedIn && rows.length === 0 ? (
        <div className="flex flex-1 flex-col justify-center gap-3">
          <p className="text-ui text-ink">今天沒有待辦，挑一個科目開始吧</p>
          <div className="flex justify-end">
            <LinkButton href="/subjects" variant="primary" size="lg" className="h-12 min-w-[160px]">
              開始讀書
            </LinkButton>
          </div>
        </div>
      ) : (
        <>
          {rows.length > 0 && (
            <ul className="flex flex-col justify-center divide-y divide-line md:flex-1">
              {rows.map((r, i) => (
                <TodayRow
                  key={r.key}
                  icon={r.icon}
                  title={r.title}
                  meta={r.meta}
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
            <div className="mt-auto flex flex-col gap-3 pt-3">
              {rows.length === 0 && (
                // 手機隱藏（批次 27 後續）：未登入手機首頁要讓「快速前往」不用捲就看到；電腦版保留
                <p className="hidden text-ui text-ink md:block">護理師國考分章歷屆考題、知識庫重點整理、比較表與線上測驗</p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="min-w-0 text-meta text-ink-muted">登入後才會記錄作答與錯題</p>
                <div className="flex w-full flex-col items-stretch gap-2 md:w-auto md:flex-row md:items-center md:justify-end">
                  <GoogleLoginButton next={loginNext} tone={loginFirst ? "primary" : "secondary"} />
                  <LinkButton
                    href="/subjects"
                    variant={loginFirst ? "gray" : "primary"}
                    size="lg"
                    className="h-12 min-w-[140px]"
                  >
                    開始讀書
                  </LinkButton>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </DashCard>
  );
}
