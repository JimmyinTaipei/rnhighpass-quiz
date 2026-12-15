"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { FOCUS } from "@/components/ui/primitives";
import { useBackLink } from "@/lib/use-back-link";
import { cn } from "@/lib/utils";

const BTN =
  "relative inline-flex h-9 shrink-0 items-center gap-1 rounded-btn pl-2 pr-3 text-ui font-medium text-ink transition-colors duration-(--dur-fast) after:absolute after:-inset-1 after:content-[''] hover:bg-hover";

/**
 * 全站唯一的電腦版返回鍵：「← 返回」（19b，2026-12-08）。
 * - 位置只有兩種：有左側目錄的頁面放在目錄上方（跟目錄一起 sticky，不浮出）；
 *   其餘頁面放在標題左邊或內容卡外面的左上角（float：標題捲出畫面後左上角浮出一顆圓角按鈕）
 * - 手機（md 以下）用 MobileTopBar 的返回鍵，這顆預設 md 以上才出現，要換顯示範圍用 show 覆蓋
 * - 分區首頁（parentOf 是 null）不出現
 * - 行為同 useBackLink：站內有上一頁就回上一頁（保留捲動位置），否則到上一層；
 *   沒有站內上一頁時才去上一層（章節頁登記的去處是該科科目頁），用取代、不新增紀錄（12-10）
 */
export function BackButton({
  className,
  show = "hidden lg:block",
  float = false,
}: {
  /** 外層的間距等樣式 */
  className?: string;
  /** 顯示範圍：預設 md 以上；目錄欄出現時改用容器查詢 */
  show?: string;
  /** 標題捲出畫面後浮出一顆按鈕（只給沒有目錄的頁面） */
  float?: boolean;
}) {
  const { parent, onClick } = useBackLink();
  const slot = useRef<HTMLDivElement>(null);
  const [out, setOut] = useState(false);
  const [floatLeft, setFloatLeft] = useState<number | null>(null);

  useEffect(() => {
    const el = slot.current;
    if (!float || !el) return;
    const io = new IntersectionObserver(
      ([e]) => setOut(!e.isIntersecting && e.boundingClientRect.top < 0),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [float, parent]);

  // 浮動返回鈕只放在內容欄左側的空白留白區，不蓋住正文或卡片（R3 P3 / UT-2 #6）；
  // 左側留白不足 108px（例如 1024px 寬或 max-w-5xl 滿寬頁）時不浮出，避免壓字
  useLayoutEffect(() => {
    if (!float || !out) return;
    const measure = () => {
      const el = slot.current;
      if (!el) return;
      const mainEl = el.closest("main");
      const slotRect = el.getBoundingClientRect();
      const contentLeft = mainEl
        ? mainEl.getBoundingClientRect().left + parseFloat(getComputedStyle(mainEl).paddingLeft || "0")
        : slotRect.left;
      const railLeft = mainEl?.parentElement ? mainEl.parentElement.getBoundingClientRect().left : 0;
      const gutter = contentLeft - railLeft;
      if (gutter >= 108) {
        setFloatLeft(Math.max(railLeft + 8, contentLeft - 96));
      } else {
        setFloatLeft(null);
      }
    };
    measure();
    window.addEventListener("resize", measure);
    const mainEl = slot.current?.closest("main");
    const ro =
      typeof ResizeObserver !== "undefined" && mainEl
        ? new ResizeObserver(measure)
        : null;
    if (ro && mainEl) {
      ro.observe(mainEl);
      if (mainEl.parentElement) ro.observe(mainEl.parentElement);
    }
    return () => {
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [float, out]);

  if (!parent) return null;

  const floating = float && out && floatLeft !== null;
  return (
    <div ref={slot} data-title-back className={cn("-ml-2 shrink-0 print:hidden", floating && "h-9", show, className)}>
      <div
        className={floating ? "ui-pop fixed z-40 rounded-full border border-line bg-card px-1 py-0.5 shadow-pop" : undefined}
        style={floating ? { top: "calc(var(--chrome-top) + 8px)", left: floatLeft } : undefined}
      >
        <Link href={parent.href} onClick={onClick} title="回到上一頁" className={cn(BTN, FOCUS)}>
          <ArrowLeft size={18} aria-hidden />
          返回
        </Link>
      </div>
    </div>
  );
}

/** 標題上方的返回（PageHeader 與沒有目錄的頁面），標題捲出畫面後浮出 */
export function TitleBack({ className }: { className?: string }) {
  return <BackButton float className={className} />;
}
