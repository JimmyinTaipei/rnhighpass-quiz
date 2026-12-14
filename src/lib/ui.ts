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

// 寫成字串常數而不是元件：呼叫端可能是 <Link>、<button> 或 <a>，直接接 className 最簡單。

// 字重不放在 pillBase：同一個元素上 font-medium 和 font-semibold 誰贏取決於 CSS 產生順序，不可靠。
// 外觀高約 30px；::after 上下各擴 7px，可點範圍到 44px(HIG)，外觀不變
const pillBase =
  "relative inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.8125rem] whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:-inset-y-[7px] after:content-['']";

/** 次要動作：灰底 */
export const pillGray = `${pillBase} bg-fill font-medium text-ink hover:bg-fill-strong`;

/**
 * 主要動作：深藍底白字(2026-12-03 元件對照決定，仿後醫；原本是粉彩 mid 底＋深色字)。
 * 白字在 deep 底 7:1；hover 稍微變淡。
 */
export const pillTint = `${pillBase} bg-deep font-semibold text-on-accent hover:opacity-90`;

/** 主要動作：深考科色底＋白字(在 [data-group] 底下，2026-12-03 決定)。白字在五科 subj-deep 底 4.8–7:1 */
export const pillSubject = `${pillBase} bg-subj-deep font-semibold text-on-accent hover:opacity-90`;

/** 淡色強調：科目淺色底 */
export const pillSubjectSoft = `${pillBase} bg-subj-light font-medium text-subj-ink hover:bg-subj-mid`;

/** 大顆主要按鈕(首頁、空狀態) */
export const buttonLarge =
  "inline-flex items-center justify-center gap-2 rounded-full bg-deep px-6 py-3 text-[0.9375rem] font-semibold text-on-accent transition-opacity hover:opacity-90";

/** 送出型搜尋入口與結果頁共用。 */
export const searchInputClass = "min-h-(--tap) w-full rounded-btn border border-line-strong bg-card py-2 pr-10 pl-10 text-base text-ink-strong placeholder:text-ink-muted focus:border-blue-accent focus:outline-none focus:ring-2 focus:ring-blue-accent/30 [&::-webkit-search-cancel-button]:hidden";
