"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { segmentsFor, titleOf } from "@/lib/nav-items";
import { useBackLink } from "@/lib/use-back-link";

interface MobileTopBarProps {
  /** 右上角(未登入時的登入鈕) */
  trailing?: React.ReactNode;
}

/**
 * 手機頂部的標題列，對應 iOS 的 navigation bar：
 * 深層頁左上角有返回鍵，分區首頁則在標題下方放分段切換(取代電腦版側邊欄的第二層)。
 *
 * 返回鍵的行為見 useBackLink(電腦版標題左邊的 TitleBack 共用)。
 */
export function MobileTopBar({ trailing }: MobileTopBarProps) {
  const { pathname, parent, onClick: goBack } = useBackLink();
  const { devMode } = useViewer();
  const segments = segmentsFor(pathname);

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-card/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150 md:hidden">
      <div className="flex h-12 items-center gap-1 px-2">
        {parent ? (
          <Link
            href={parent.href}
            onClick={goBack}
            className="flex min-w-0 items-center rounded-btn py-1.5 pr-2 text-blue-deep active:opacity-60"
          >
            <ChevronLeft size={26} strokeWidth={2.2} className="shrink-0" />
            {/* 回上一頁(不一定是上一層)，所以不寫上一層的名稱 */}
            <span className="truncate text-ui">返回</span>
          </Link>
        ) : (
          <span className="w-2" />
        )}
        {/* 分區首頁：標題在這裡(頁面內的大標題在手機上隱藏)。
            深層頁只有返回鍵：頁面本身就有章節名、文章名等標題，這裡再寫一次只是重複 */}
        <p className="min-w-0 flex-1 truncate text-body font-semibold text-ink-strong">
          {parent ? "" : titleOf(pathname)}
        </p>
        {/* 「我的」頁的帳號卡片、首頁的大按鈕已經有登入鈕，右上角不再重複 */}
        <div className="flex min-w-[2.5rem] shrink-0 items-center justify-end gap-2">
          {devMode && (
            <Link
              href="/me"
              title="DEV mode：編輯會直接寫入正式資料庫（前往我的頁面）"
              aria-label="DEV mode，前往我的頁面"
              className="relative rounded-full border border-warning bg-warning-bg px-2 py-0.5 text-meta font-bold text-warning-ink transition-opacity active:opacity-70 after:absolute after:-inset-2.5"
            >
              DEV
            </Link>
          )}
          {pathname !== "/me" && pathname !== "/" && trailing}
        </div>
      </div>

      {segments && (
        <nav aria-label="分區切換" className="px-3 pb-2">
          <div className="segmented flex w-full">
            {segments.map((s) => {
              const active = s.href === pathname;
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  aria-current={active ? "page" : undefined}
                  className="flex-1 text-center"
                >
                  {s.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
