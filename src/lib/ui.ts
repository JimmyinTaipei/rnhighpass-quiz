// 主站共用的按鈕樣式(Apple 風格：膠囊形、無外框，用填色區分層級)。
/**
 * 題目詳解底下三種連結膠囊（表格、相關知識頁、也出現在其他章節）共用的大小與外觀（批次 33a-5）。
 * 高 32px、圖示 14、字 text-meta；::after 上下各擴 6px，可點範圍到 44px。
 * 顏色各自分類，呼叫端另外加（表格＝考科色、知識頁＝藍、其他章節＝ink）。
 */
export const LINK_PILL =
  "relative inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-meta font-medium transition-colors duration-(--dur-fast) after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-deep";

/** 使用者選定的原生白底選單，與 UI 對照庫共用。 */
export const nativeSelectClass = "min-h-(--tap) w-full min-w-0 appearance-none rounded-btn border border-line-strong bg-card py-2 pr-9 pl-3 text-base text-ink-strong focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-deep disabled:cursor-not-allowed disabled:bg-hover disabled:text-ink-muted";

/** 送出型搜尋入口與結果頁共用。 */
export const searchInputClass = "min-h-(--tap) w-full rounded-btn border border-line-strong bg-card py-2 pr-10 pl-10 text-base text-ink-strong placeholder:text-ink-muted focus:border-blue-accent focus:outline-none focus:ring-2 focus:ring-blue-accent/30 [&::-webkit-search-cancel-button]:hidden";
