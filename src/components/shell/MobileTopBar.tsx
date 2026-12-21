"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Settings } from "lucide-react";
import { useMobileBarHidden } from "@/components/shell/BackOverride";
import { Spinner } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { segmentHomeOf, segmentsFor, titleOf } from "@/lib/nav-items";
import { useBackLink } from "@/lib/use-back-link";
import { cn } from "@/lib/utils";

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
  const { devMode, loading } = useViewer();
  const segments = segmentsFor(pathname);
  // 作答中（章節練習、刷題、今日複習、錯題重做）：作答列自己有「‹ 離開」，這條不顯示
  if (useMobileBarHidden()) return null;

  return (
    <header data-mobile-top-bar="" className="sticky top-0 z-30 overflow-x-clip border-b border-line bg-card pt-(--chrome-top) lg:hidden">
      <div className="flex h-12 items-center gap-1 px-2">
        {parent ? (
          <Link
            href={parent.href}
            onClick={goBack}
            title="回到上一頁"
            className="flex min-w-0 items-center rounded-btn py-1.5 pr-2 text-blue-deep active:opacity-60"
          >
            <ChevronLeft size={26} strokeWidth={2.2} className="shrink-0" />
            {/* 回上一頁(不一定是上一層)，所以不寫上一層的名稱；固定去處（章節頁）才寫去處 */}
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
              title="DEV mode：修改要拉回題庫並部署後才生效（前往我的頁面）"
              aria-label="DEV mode，前往我的頁面"
              className="relative rounded-full border border-warning bg-warning-bg px-2 py-0.5 text-meta font-bold text-warning-ink transition-opacity active:opacity-70 after:absolute after:-inset-y-2.5 after:-left-2.5 after:-right-2"
            >
              DEV
            </Link>
          )}
          {/* 「我的」頁右上角放文字按鈕「設定」（批次 30，只放圖示不夠明顯；清單裡不再放設定列） */}
          {pathname === "/me" && (
            <Link href="/settings" className="inline-flex items-center gap-1 rounded-btn px-2 py-1.5 text-ui font-medium text-blue-deep active:opacity-60">
              <Settings size={16} aria-hidden />
              設定
            </Link>
          )}
          <div id="reader-toc-slot" className="peer empty:hidden" />
          {loading && <span aria-hidden className="w-16 peer-empty:hidden" />}
          {pathname !== "/me" && pathname !== "/" && trailing}
        </div>
      </div>

      {segments && <MobileSegmentBar segments={segments} pathname={pathname} />}
    </header>
  );
}

type SegmentList = NonNullable<ReturnType<typeof segmentsFor>>;

function MobileSegmentBar({ segments, pathname }: { segments: SegmentList; pathname: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [fadeRight, setFadeRight] = useState(false);
  const [fadeLeft, setFadeLeft] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setPendingHref(null);
  }
  useEffect(() => {
    if (!pendingHref) return;
    const t = setTimeout(() => setPendingHref(null), 5000);
    return () => clearTimeout(t);
  }, [pendingHref]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const updateFade = () => {
      setFadeRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
      setFadeLeft(el.scrollLeft > 4);
    };

    // 將目前所在的分頁捲進可視區
    const active = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (active) {
      active.scrollIntoView({ inline: "center", block: "nearest", behavior: "instant" });
    }
    updateFade();

    el.addEventListener("scroll", updateFade, { passive: true });
    const ro = new ResizeObserver(updateFade);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateFade);
      ro.disconnect();
    };
  }, [pathname, segments]);

  return (
    <nav aria-label="分區切換" className="px-3 pb-2">
      <div className="relative">
        <div
          ref={scrollRef}
          className="segmented no-scrollbar flex w-full overflow-x-auto overflow-y-hidden"
        >
          {segments.map((s) => {
            const active = pendingHref ? s.href === pendingHref : s.href === segmentHomeOf(pathname);
            const showLoading = pendingHref === s.href && s.href === "/mock-exam";
            return (
              <Link
                key={s.href}
                href={s.href}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  if (s.href !== pathname) setPendingHref(s.href);
                }}
                aria-current={active ? "page" : undefined}
                aria-busy={showLoading || undefined}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap text-center"
              >
                {showLoading && <Spinner size={14} label={`正在前往${s.label}`} />}
                {showLoading ? "載入中…" : s.label}
              </Link>
            );
          })}
        </div>
        {/* 兩端的淡出：右邊還有沒看到的分頁、左邊已經捲過去時各顯示一邊，不加文字提示 */}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 z-10 w-8 rounded-l-btn bg-gradient-to-r from-hover to-transparent transition-opacity duration-(--dur-fast)",
            fadeLeft ? "opacity-100" : "opacity-0",
          )}
        />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 z-10 w-8 rounded-r-btn bg-gradient-to-l from-hover to-transparent transition-opacity duration-(--dur-fast)",
            fadeRight ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
    </nav>
  );
}
