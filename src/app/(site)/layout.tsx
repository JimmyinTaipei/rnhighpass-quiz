import { ChapterBoundary, PersonalBackground } from "@/components/reading/ChapterBoundary";
import { notFound } from "next/navigation";
import { isMockOnly } from "@/lib/site-mode";
import { NotesProvider } from "@/components/notes/NotesProvider";
import { FavoritesProvider } from "@/components/favorites/FavoritesProvider";
import { PlanLifecycle } from "@/components/plan/PlanLifecycle";
import { AnswerOutboxSync } from "@/components/shell/AnswerOutboxSync";
import { AppSidebar } from "@/components/shell/AppSidebar";
import { BackOverrideProvider } from "@/components/shell/BackOverride";
import { ChainReturnPill } from "@/components/chain/ChainReturnPill";
import { ChangelogBanner } from "@/components/shell/ChangelogBanner";
import { MobileTabBar } from "@/components/shell/MobileTabBar";
import { MobileTopBar } from "@/components/shell/MobileTopBar";
import { BackNavigationTracker, NavHistoryTracker } from "@/components/shell/NavHistoryTracker";
import { ScopeCookieSync } from "@/components/shell/ScopeCookieSync";
import { ScrollTopButton } from "@/components/shell/ScrollTopButton";
import { UserStatus } from "@/components/ui/UserStatus";
import { ToastProvider } from "@/components/ui/overlays";
import { ViewerProvider } from "@/components/viewer/ViewerProvider";

// 主站外框：md 以上是左側分區側邊欄(iPad 的 sidebar)，手機是頂部標題列＋底部頁籤(iPhone 的
// navigation bar + tab bar)。兩者讀同一份 lib/nav-items.ts，同一頁在兩種裝置上屬於同一個分區。
// 刻意不放在 root layout:/mock-exam 是模擬國考的全版介面，不應出現主站導覽。
export default function SiteLayout({
  children,
  panel,
}: {
  children: React.ReactNode;
  /** 知識面板(@panel slot，見 @panel/(.)k)：在目前頁面上疊一層，不換頁 */
  panel: React.ReactNode;
}) {
  // 模擬考站不該存在這些頁面。proxy 已經會導走，這裡是第二道防線
  // (預取、快取等情況下 proxy 不保證攔得到)。
  if (isMockOnly()) notFound();

  return (
    <ChapterBoundary>
    <ViewerProvider>
      <FavoritesProvider>
      <NotesProvider>
        {/* data-ui="apple":主站的 Apple 風格 token(globals.css)，模擬考與列印頁不受影響 */}
        <div data-ui="apple" className="flex flex-1 flex-col">
          {/* 提示訊息(useToast)：浮層掛在這個外框底下，才拿得到 Apple 風格的 token */}
          <ToastProvider>
            <BackOverrideProvider>
            {/* 外框不讀 cookie：登入狀態與 dev mode 由 ViewerProvider 在瀏覽器端讀 /api/me，
                知識頁才能預先產生成靜態頁(docs/網站/基本運作/部署與回復.md) */}
            <div data-panel-background="" className="flex flex-1">
              <AppSidebar account={<UserStatus />} />
              <div className="flex min-w-0 flex-1 flex-col">
                <MobileTopBar trailing={<UserStatus variant="mobile" />} />
                {/* iPad 狀態列與霧化帶實心底(globals.css .safe-top-strip)，高度是 --chrome-top，一般瀏覽器是 0 */}
                <div aria-hidden className="safe-top-strip sticky top-0 z-30 h-(--chrome-top) shrink-0 bg-page" />
                {/* 電腦版的返回在各頁標題左邊(TitleBack)，手機用上面 MobileTopBar 的返回鍵 */}
                {/* 版本更新通知橫條：有未讀 changelog 更新時顯示，點進 /changelog 或點關閉記進 localStorage */}
                <PersonalBackground><ChangelogBanner /></PersonalBackground>
                {/* 國考目標生命週期：清除舊版本機目標、考試日過後首次進站問一次「考完了嗎？」 */}
                <PersonalBackground><PlanLifecycle /></PersonalBackground>
                {/* 手機與直式平板(<1024px)底部頁籤 3.5rem + 安全底距 1rem + Home 指示條，內容不能被蓋住（Muse #11 / R6-06） */}
                <div className="flex flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
                  {children}
                </div>
              </div>
            </div>
            <div data-panel-background="" className="contents"><MobileTabBar /></div>
            <div data-panel-background="" id="site-floats" className="pointer-events-none fixed right-3 bottom-[calc(var(--chrome-bottom)+1rem)] z-30 flex [&>:not(.opacity-0)]:pointer-events-auto max-w-[calc(100vw-2rem)] flex-col items-end gap-2 lg:right-(--desktop-float-right,1.5rem) lg:bottom-[max(1.5rem,env(safe-area-inset-bottom))] lg:items-start">
              <PersonalBackground><AnswerOutboxSync /></PersonalBackground>
              <PersonalBackground><ChainReturnPill /></PersonalBackground>
              <ScrollTopButton />
            </div>
            <BackNavigationTracker />
            <PersonalBackground><NavHistoryTracker /></PersonalBackground>
            <PersonalBackground><ScopeCookieSync /></PersonalBackground>
            {panel}
            </BackOverrideProvider>
          </ToastProvider>
        </div>
      </NotesProvider>
      </FavoritesProvider>
    </ViewerProvider>
    </ChapterBoundary>
  );
}
