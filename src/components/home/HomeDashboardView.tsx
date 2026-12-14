import Link from "next/link";
import { AnswersRefreshOnMount } from "@/components/plan/AnswersRefreshOnMount";
import { HomeQuickLinks } from "@/components/home/HomeQuickLinks";
import { HomeWeekCard, hasWeekData } from "@/components/home/HomeStats";
import { HomeWeakCard, type WeakRow } from "@/components/home/HomeWeakCard";
import { FOCUS } from "@/components/ui/primitives";
import type { WeekCompare } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

const WEEKDAYS = "日一二三四五六";

/** 「12月9日 週三」：由台北今日 YYYY-MM-DD 算出（不吃執行環境的時區） */
export function homeDateLabel(todayIso: string): string {
  const [y, m, d] = todayIso.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${m}月${d}日 週${WEEKDAYS[dow]}`;
}

/**
 * 首頁標題列（批次 24b，Apple「摘要」頁的寫法）：左邊網站名、右邊今天日期，縮小靠左，不再是置中的大 Hero。
 * 手機（批次 27a）：頂欄已經寫了「多保命護理測驗」，大標題只留給螢幕閱讀器（sr-only 的 h1）；日期移到「今天做這些」卡的標題右邊。
 * 字色用 --hb-ink（globals.css .home-stage）：夜晚天空是深藍，字要改淺色才過 WCAG AA。
 */
export function HomeHeader({ todayIso }: { todayIso: string }) {
  return (
    <header className="flex items-baseline justify-between gap-3">
      <h1 className="sr-only text-display font-bold tracking-tight text-(color:--hb-ink) md:not-sr-only">
        多保命護理測驗
      </h1>
      <p className="hidden shrink-0 text-ui font-medium text-(color:--hb-ink-muted) tabular-nums md:ml-auto md:block">
        {homeDateLabel(todayIso)}
      </p>
    </header>
  );
}

/** 頁尾的隱私說明、更新紀錄：疊在山與海浪上，用實心底（不另加模糊）確保看得清楚 */
export function HomeFooterLinks() {
  const link = cn("rounded-full px-3 py-2 text-meta text-ink-muted no-underline hover:text-blue-deep", FOCUS);
  return (
    <nav aria-label="網站資訊" className="flex justify-center">
      <div className="flex items-center gap-1 rounded-full border border-line bg-card px-2 shadow-(--shadow-dash)">
        <Link href="/privacy" className={link}>
          隱私說明
        </Link>
        <span aria-hidden className="text-meta text-ink-muted">
          ·
        </span>
        <Link href="/changelog" className={link}>
          更新紀錄
        </Link>
      </div>
    </nav>
  );
}

/** 首頁外層：標題列、內容、頁尾。內容底部留海浪的高度，最後一張卡能捲到海浪上方 */
export function HomeFrame({
  todayIso,
  notices,
  children,
}: {
  todayIso: string;
  /** 標題列下方的提示（被導回登入、登入失敗） */
  notices?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      data-content-frame
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 pt-3 pb-[calc(var(--hb-wave-h)+4rem+env(safe-area-inset-bottom))] md:px-6 md:pt-6 md:pb-[calc(var(--hb-wave-h)+0.5rem)]"
    >
      <HomeHeader todayIso={todayIso} />
      {notices}
      <AnswersRefreshOnMount fallback={<HomeLoggedInSkeleton />}>{children}</AnswersRefreshOnMount>
      <HomeFooterLinks />
    </div>
  );
}

/**
 * 已登入的 Dashboard 版面（md 以上是格子，手機單欄）：
 * - lg（電腦、iPad 橫向）：目標（5）｜今天做這些（7）／「這週」卡（整列，批次 27b）／弱點章節（整列）；快速前往只在手機（<md）顯示
 * - md（iPad 直向）：同上，第一列目標與今天做這些各佔一半；手機（<md）單欄，順序：今天做這些 → 目標 → 快速前往（批次 27a：手機不放數字卡與弱點章節，快速前往不用捲就看得到）
 * 沒有作答紀錄時沒有「這週」卡與弱點章節，快速前往佔滿一列。
 * 各格的內容（goal、today）由呼叫端傳進來，這裡只管排版。
 */
export function HomeDashboardView({
  goal,
  today,
  stats,
  weak,
}: {
  goal: React.ReactNode;
  today: React.ReactNode;
  stats: WeekCompare | null;
  weak: WeakRow[];
}) {
  const hasWeek = stats !== null && hasWeekData(stats);
  const hasWeak = weak.length > 0;
  return (
    <div className="grid grid-cols-12 gap-3 md:gap-4">
      <div className="order-2 col-span-12 flex flex-col gap-3 md:order-1 md:col-span-6 lg:col-span-5">{goal}</div>
      <div className="order-1 col-span-12 md:order-2 md:col-span-6 lg:col-span-7">{today}</div>

      {stats && hasWeek && (
        <div className="order-3 col-span-12 hidden md:block">
          <HomeWeekCard week={stats} />
        </div>
      )}

      {hasWeak && (
        <div className="order-4 hidden md:col-span-12 md:block">
          <HomeWeakCard rows={weak} />
        </div>
      )}
      <div className="order-5 col-span-12 md:hidden">
        <HomeQuickLinks isLoggedIn />
      </div>
    </div>
  );
}

/**
 * 未登入的版面：左「開始讀書」大卡（登入在卡片裡）、右「我的目標」（登入後設定考試目標的說明卡；首次進站先出三選一）、下方快速前往。
 * 手機單欄：開始讀書 → 目標 → 快速前往。
 */
export function HomeGuestView({ start, goal }: { start: React.ReactNode; goal: React.ReactNode }) {
  // 被導回登入時沒有目標卡，開始讀書的大卡就佔滿一列
  const hasGoal = goal !== null && goal !== undefined && goal !== false;
  return (
    <div className="grid grid-cols-12 gap-3 md:gap-4">
      <div className={cn("col-span-12", hasGoal && "lg:col-span-7")}>{start}</div>
      {hasGoal && <div className="col-span-12 flex flex-col gap-3 lg:col-span-5">{goal}</div>}
      <div className="col-span-12 md:hidden">
        <HomeQuickLinks isLoggedIn={false} />
      </div>
    </div>
  );
}

/** 載入中的骨架：和 Dashboard 同樣的格子，避免資料進來時版面跳動 */
export function HomeLoggedInSkeleton() {
  const box = "rounded-card border border-line bg-card shadow-(--shadow-dash) motion-safe:animate-pulse";
  return (
    <div aria-hidden className="grid grid-cols-12 gap-3 md:gap-4">
      <div className={`${box} order-2 col-span-12 h-40 md:order-1 md:col-span-6 md:h-56 lg:col-span-5`} />
      <div className={`${box} order-1 col-span-12 h-48 md:order-2 md:col-span-6 md:h-56 lg:col-span-7`} />
      <div className={`${box} order-3 col-span-12 hidden h-24 md:block`} />
      <div className={`${box} order-5 col-span-12 h-28`} />
    </div>
  );
}
