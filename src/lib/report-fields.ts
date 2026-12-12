// 錯誤回報的共用常數。獨立於 "use server" 的 actions.ts(那裡只能匯出 async function)。

export const REPORT_CATEGORIES = {
  question: "題目有錯",
  answer: "答案有爭議",
  explanation: "詳解不清楚",
  content: "內容有錯",
  site: "網站問題",
  suggestion: "建議",
} as const;

export type ReportCategory = keyof typeof REPORT_CATEGORIES;

/** 知識頁「建議改進」可選的類型 */
export const KNOWLEDGE_REPORT_CATEGORIES: ReportCategory[] = ["suggestion", "content", "site"];

export const REPORT_STATUS_LABELS = {
  new: "待處理",
  resolved: "已處理",
  wontfix: "不處理",
  /** 使用者自己撤回（migration 0024 的 withdraw_report）；管理端預設不顯示 */
  withdrawn: "已撤回",
} as const;

export type ReportStatus = keyof typeof REPORT_STATUS_LABELS;

/** 管理者可以手動設定的狀態（「已撤回」只有使用者本人能設，管理端只讀） */
export const ADMIN_SETTABLE_REPORT_STATUSES: readonly ReportStatus[] = ["new", "resolved", "wontfix"];

export const REPORT_MESSAGE_MIN = 5;
export const REPORT_MESSAGE_MAX = 2000;

/** 以 Unicode 碼點計算字數，與 PostgreSQL char_length() 一致（18c #12） */
export function countUnicodeChars(text: string): number {
  return [...text].length;
}

/** 依 Unicode 碼點截斷字串，避免把代理對（如表情符號、罕用漢字）切成半個字元 */
export function sliceUnicodeChars(text: string, max: number): string {
  const chars = [...text];
  return chars.length > max ? chars.slice(0, max).join("") : text;
}

export const REPORT_RATE_LIMIT_PER_24H = 20;
export const REPORT_RATE_LIMIT_WINDOW_MS = 24 * 60 * 60 * 1000;

/** 從既有回報時間清單推算達最近 24 小時 20 筆上限後的最早可再回報時間（算不出回 null，不新增 DB 查詢） */
export function computeEarliestReportRetryAt(
  createdAtList: readonly string[] | undefined,
  nowMs = Date.now(),
): Date | null {
  if (!createdAtList || createdAtList.length < REPORT_RATE_LIMIT_PER_24H) return null;
  const cutoff = nowMs - REPORT_RATE_LIMIT_WINDOW_MS;
  const inWindow = createdAtList
    .map((iso) => Date.parse(iso))
    .filter((ms) => Number.isFinite(ms) && ms > cutoff)
    .sort((a, b) => b - a);
  if (inWindow.length < REPORT_RATE_LIMIT_PER_24H) return null;
  const twentiethNewest = inWindow[REPORT_RATE_LIMIT_PER_24H - 1];
  return new Date(twentiethNewest + REPORT_RATE_LIMIT_WINDOW_MS);
}

/** 24 小時回報限額文案（18c #13）；若已知最早解鎖時間則附上本地 HH:MM */
export function formatReportRateLimitMessage(earliestRetryAt?: Date | null): string {
  if (earliestRetryAt && Number.isFinite(earliestRetryAt.getTime())) {
    const hh = String(earliestRetryAt.getHours()).padStart(2, "0");
    const mm = String(earliestRetryAt.getMinutes()).padStart(2, "0");
    return `最近 24 小時的回報已達上限，約 ${hh}:${mm} 後可再回報，或改用 Google 表單`;
  }
  return "最近 24 小時的回報已達上限，請稍後再試，或改用 Google 表單";
}

/** 沒登入時的備援：原本多保命網頁用的 Google 表單 */
export const GOOGLE_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSdthtlA0QfYFPvtfp0Z0ndT23StYGZGmk9ry5WVjZ2Ey2cyxw/viewform";

// Google 表單「題目 ID 或題目編號」。只用公開內容產生固定網址，排除瀏覽器網址、搜尋詞與回報文字
export function guestReportUrl(questionId?: string, tableId?: string, pagePath?: string) {
  const origin = "https://quiz.rnhighpass.com";
  const question = questionId?.match(/^(\d{3}-\d)(_makeup)?_(BM|FA|MS|OP|PC)_\d+$/);
  let target = origin + "/report";
  if (question) {
    const [, sitting, makeup, group] = question;
    target = `${questionId} ${origin}/exams/${sitting}${makeup ? "m" : ""}/${group}`;
  } else if (tableId && /^tbl_[\w-]+$/.test(tableId)) {
    target = `${tableId} ${origin}/tables/${tableId}`;
  } else if (pagePath && /^\/learn\/[\w-]+(?:#[\w-]+)?$/.test(pagePath)) {
    target = origin + pagePath;
  }
  const url = new URL(GOOGLE_FORM_URL);
  url.searchParams.set("usp", "pp_url");
  url.searchParams.set("entry.245569202", target);
  return url.href;
}

export interface ErrorReport {
  id: number;
  question_id: string | null;
  table_id: string | null;
  category: ReportCategory;
  message: string;
  page_path: string | null;
  status: ReportStatus;
  admin_note: string | null;
  resolved_at: string | null;
  created_at: string;
}
