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
 *   例外：章節頁登記了固定去處（BackOverride），一律回該科的科目頁，按鈕寫去處的名稱
 *   （網址帶 returnTo 的比較表，改回搜尋結果）
 */
export function BackButton({
  className,
  show = "hidden md:block",
  float = false,
}: {
  /** 外層的間距等樣式 */
  className?: string;
  /** 顯示範圍：預設 md 以上；目錄欄出現時改用容器查詢 */
  show?: string;
  /** 標題捲出畫面後浮出一顆按鈕（只給沒有目錄的頁面） */
  float?: boolean;
}) {
  const { parent, onClick, fixed } = useBackLink();
  const slot = useRef<HTMLDivElement>(null);
  const [out, setOut] = useState(false);
  const [left, setLeft] = useState(12);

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

  useLayoutEffect(() => {
    if (!float || !out) return;
    const measure = () => {
      const r = slot.current?.getBoundingClientRect();
      if (r) setLeft(Math.max(12, r.left));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [float, out]);

  if (!parent) return null;

  const button = (
    <Link href={parent.href} onClick={onClick} title={fixed ? `回到${parent.label}` : "回到上一頁"} className={cn(BTN, FOCUS)}>
      <ArrowLeft size={18} aria-hidden />
      {fixed ? parent.label : "返回"}
    </Link>
  );

  return (
    <div ref={slot} data-title-back className={cn("-ml-2 shrink-0 print:hidden", show, className)}>
      {button}
      {float && out && (
        <div
          className="ui-pop fixed z-40 rounded-full border border-line bg-card px-1 py-0.5 shadow-pop"
          style={{ top: "calc(var(--chrome-top) + 8px)", left }}
        >
          {button}
        </div>
      )}
    </div>
  );
}

/** 標題上方的返回（PageHeader 與沒有目錄的頁面），標題捲出畫面後浮出 */
export function TitleBack({ className }: { className?: string }) {
  return <BackButton float className={className} />;
}
