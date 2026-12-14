"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/shell/TitleBack";
import { TocDrawer } from "@/components/shell/TocDrawer";
import { FOCUS } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface StatsTocItem {
  id: string;
  label: string;
}

/**
 * 做題統計頁目錄（與知識頁／章節頁一致）：
 * - 電腦版（lg 以上）：左側常駐 sticky 目錄，隨捲動高亮目前閱讀區塊。
 * - 手機／iPad（< lg）：右下角浮動「目錄」按鈕＋共用 TocDrawer 抽屜，點選平滑捲動並自動關閉。
 * 用 scrollIntoView 而非 #錨點連結：不新增瀏覽紀錄，返回鍵行為不變。
 */
export function StatsToc({ items }: { items: StatsTocItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(items[0]?.id ?? null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const timerRef = useRef<number | null>(null);
  const itemsKey = items.map((i) => i.id).join("|");

  // 捲動追蹤：最後一個捲過視窗上緣 140px 的區塊即為目前閱讀區塊；捲到底時高亮最後一區
  useEffect(() => {
    if (items.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const els = items
        .map((item) => document.getElementById(item.id))
        .filter((el): el is HTMLElement => el !== null && el.offsetParent !== null);
      if (els.length === 0) {
        setActiveId(null);
        return;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (atBottom) {
        setActiveId(els[els.length - 1].id);
        return;
      }
      let current: string | null = null;
      for (const el of els) {
        if (el.getBoundingClientRect().top > 140) break;
        current = el.id;
      }
      setActiveId(current ?? els[0].id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const scrollToId = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, []);

  const handleSelect = useCallback(
    (id: string, fromDrawer: boolean) => {
      setActiveId(id);
      if (fromDrawer) {
        setDrawerOpen(false);
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        // 等 Sheet 關閉動畫（200ms）、解除捲動鎖定與 restoreScroll 完成後再捲動，避免被拉回原位
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          requestAnimationFrame(() => scrollToId(id));
        }, reduce ? 40 : 250);
      } else {
        scrollToId(id);
      }
    },
    [scrollToId],
  );

  if (items.length === 0) return null;

  const renderList = (fromDrawer: boolean) => (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = activeId === item.id;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => handleSelect(item.id, fromDrawer)}
              aria-current={active ? "location" : undefined}
              className={cn(
                "relative flex w-full items-center rounded-chip px-2.5 text-left text-ui leading-snug transition-colors duration-(--dur-fast) hover:bg-hover motion-reduce:transition-none",
                fromDrawer
                  ? "min-h-(--tap) py-2"
                  : "min-h-9 py-1.5 after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
                active ? "bg-blue-light font-semibold text-blue-ink" : "text-ink",
                FOCUS,
              )}
            >
              {item.label}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {/* 目錄欄放不下、改成抽屜時：返回鍵放在內容外面的左上角（lg 以上它在目錄上方）；手機用頂部列的返回鍵 */}
      <BackButton show="hidden md:block lg:hidden" className="-mb-2" />
      <aside className="hidden lg:block">
        <div className="sticky top-[calc(var(--desk-bar)+1rem)] flex max-h-[calc(100dvh-2rem-var(--desk-bar))] flex-col">
          <BackButton show="block" className="mb-2" />
          <nav aria-label="本頁目錄" className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-10 pr-1">
            <p className="mb-2 px-2.5 text-ui font-semibold text-blue-deep">做題統計</p>
            {renderList(false)}
          </nav>
        </div>
      </aside>

      <TocDrawer
        open={drawerOpen}
        onOpen={() => setDrawerOpen(true)}
        onClose={() => setDrawerOpen(false)}
        hideAt="lg"
        title="本頁目錄"
      >
        <nav aria-label="本頁目錄">{renderList(true)}</nav>
      </TocDrawer>
    </>
  );
}
