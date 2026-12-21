"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import { BackButton } from "@/components/shell/TitleBack";

interface ReadingFrameProps {
  sidebar: React.ReactNode;
  children: React.ReactNode;
  /** 內容不包白色面板（疾病頁：題目卡直接放在背景上） */
  bare?: boolean;
}

/**
 * 閱讀頁的兩欄外框。
 *
 * 之所以是 client component：chapters/layout.tsx 同時罩住閱讀頁與
 * /chapters/<id>/quiz，而測驗頁是全版的單欄介面，不要側邊欄、也不要外框的
 * 內距(它自己的 <main> 已經有了)。疾病頁同理。
 */
export function ReadingFrame({ sidebar, children, bare = false }: ReadingFrameProps) {
  // 只看 children 的 [chapterId]/quiz 或 [tag]/quiz。平行的 @panel 開啟時
  // pathname 會改成 /k/...，切換外框會重掛作答元件，還會在面板上再推一次 quizGuard。
  const segments = useSelectedLayoutSegments();
  if (segments[1] === "quiz") return <>{children}</>;

  // 2026-12-04 跟知識頁(ArticleShell)同一套欄位：目錄＋內容兩欄；夠寬時內容欄固定寬度放在正中央，
  // 目錄靠在內容左邊(第三欄留白與第一欄對稱)。
  // 欄數看「內容區」的寬度(容器查詢)而不是視窗寬度：右側知識面板打開、左側導覽展開時內容區會變窄，
  // 用視窗寬度判斷會在窄的內容區硬排三欄(2026-12-04 使用者回報擠成一條)。
  // lg（≥1024px）且內容區 ≥@3xl（48rem）起兩欄；<1024px（含 768px 直式 iPad）跟手機統一收合常駐目錄、用頂欄「目錄」抽屜；
  // lg:@6xl（72rem = 240 目錄＋54rem 內容＋間距）起三欄對稱置中
  return (
    <div className="@container flex w-full flex-1 flex-col max-md:has-[[data-chapter-reading]]:bg-card">
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 px-4 py-4 md:gap-6 md:py-8 lg:@3xl:grid-cols-[240px_minmax(0,1fr)] lg:@6xl:max-w-none lg:@6xl:grid-cols-[minmax(240px,1fr)_minmax(0,54rem)_minmax(0,1fr)]">
        {/* 電腦版（≥lg）但內容區變窄（<@3xl，目錄欄收進抽屜）時：返回鍵放在內容外面的左上角；
            手機與直式平板（<lg）統一用 MobileTopBar 的返回鍵，避免重複返回 */}
        <BackButton show="hidden lg:block lg:@3xl:hidden" className="-mb-2" />
        {sidebar}
        {/* 內容固定放第二欄：就算目錄沒畫出來也不會掉進窄的第一欄
            md 以上是白色面板；手機上不包面板，省下兩層內距讓題目與選項有足夠寬度
            (iOS 的內容就是直接貼著 16px 頁邊) */}
        <main
          className={
            bare
              ? "min-w-0 lg:@3xl:col-start-2"
              : "md-on-white min-w-0 lg:@3xl:col-start-2 md:rounded-card md:border md:border-line md:bg-card md:p-6"
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
