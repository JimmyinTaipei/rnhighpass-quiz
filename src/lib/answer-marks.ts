// W1 錯題標記（docs/archive/specs-2026-12/w1-error-marking-plan.md）：位元旗標常數、驗證與操作純函式。
// 不 import 任何 server-only 模組，前後端與測試共用。

/** 位元旗標常數（與 migration 0027 set_answer_marks 完全一致） */
export const MARK_UNSURE = 1;
export const MARK_UNREAD = 2;
export const MARK_FORGOT = 4;
export const MARK_CONCEPT = 8;
export const MARK_MISREAD = 16;
// 32 保留，64 是資料庫的連對加分位元。兩者都不可由使用者設定。
export const MARK_SLIP = 128;

/** 四個錯因的位元聯集（2|4|8|16 = 30） */
export const MARK_REASONS_MASK = MARK_UNREAD | MARK_FORGOT | MARK_CONCEPT | MARK_MISREAD;
/** 目前合法的所有位元聯集（1|2|4|8|16|128 = 159） */
export const MARK_VALID_MASK = MARK_UNSURE | MARK_REASONS_MASK | MARK_SLIP;

/** 「不會，看答案」送出的選項值（空字串，代表沒有選任何選項） */
export const DONT_KNOW_OPTION = "" as const;

/** 單題作答秒數封頂值（超過 300 秒記 300） */
export const MAX_ANSWER_SECONDS = 300;

export type ErrorReasonBit =
  | typeof MARK_UNREAD
  | typeof MARK_FORGOT
  | typeof MARK_CONCEPT
  | typeof MARK_MISREAD;

export interface ErrorReasonOption {
  bit: ErrorReasonBit;
  label: string;
}

export const ERROR_REASON_OPTIONS: readonly ErrorReasonOption[] = [
  { bit: MARK_UNREAD, label: "還沒讀到／待複習" },
  { bit: MARK_FORGOT, label: "背不熟／忘了" },
  { bit: MARK_CONCEPT, label: "觀念不熟" },
  { bit: MARK_MISREAD, label: "題目看錯" },
] as const;

/** 檢查位元旗標是否合法（與資料庫 set_answer_marks 同規則） */
export function isValidMarks(marks: unknown): marks is number {
  if (typeof marks !== "number" || !Number.isInteger(marks) || marks < 0) return false;
  if ((marks & MARK_VALID_MASK) !== marks) return false;
  if ((marks & MARK_SLIP) !== 0 && (marks & MARK_REASONS_MASK) !== 0) return false;
  return true;
}

/** 答對的題目只能改位元 1（不確定），不能帶錯因或手滑 */
export function isValidMarksForCorrect(marks: unknown): marks is number {
  return isValidMarks(marks) && (marks & MARK_UNSURE) === marks;
}

export function hasUnsureMark(marks: number): boolean {
  return (marks & MARK_UNSURE) !== 0;
}

export function hasSlipMark(marks: number): boolean {
  return (marks & MARK_SLIP) !== 0;
}

export function hasAnyReasonMark(marks: number): boolean {
  return (marks & MARK_REASONS_MASK) !== 0;
}

export function hasReasonBit(marks: number, bit: ErrorReasonBit): boolean {
  return (marks & bit) !== 0;
}

/** 切換單一錯因（1–4 可複選；點錯因會清掉「手滑點錯」） */
export function toggleReasonMark(marks: number, bit: ErrorReasonBit): number {
  const withoutSlip = marks & ~MARK_SLIP;
  return withoutSlip ^ bit;
}

/** 切換「手滑點錯」（再按一次復原；開啟手滑會清掉 1–4 錯因） */
export function toggleSlipMark(marks: number): number {
  if ((marks & MARK_SLIP) !== 0) {
    return marks & ~MARK_SLIP;
  }
  return (marks & ~MARK_REASONS_MASK) | MARK_SLIP;
}

/** 切換「不確定」位元 */
export function toggleUnsureMark(marks: number): number {
  return marks ^ MARK_UNSURE;
}

/** 取得目前勾選的錯因中文名稱列表 */
export function getReasonLabels(marks: number): string[] {
  return ERROR_REASON_OPTIONS.filter((opt) => (marks & opt.bit) !== 0).map((opt) => opt.label);
}

/**
 * 將毫秒轉成要寫入資料庫的整數秒數（0–300）。
 * ms <= 0 回 0（未計時）；有計時（ms > 0）至少記 1 秒、上限 300 秒，
 * 確保秒作答的計時題也會計入每日有計時題數分母。
 */
export function clampAnswerSecondsFromMs(ms: number | null | undefined): number {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return 0;
  return Math.min(MAX_ANSWER_SECONDS, Math.max(1, Math.round(ms / 1000)));
}

/** 清洗已轉為秒的數值（0–300 整數；無效或 <= 0 回 0） */
export function normalizeAnswerSeconds(seconds: unknown): number {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.min(MAX_ANSWER_SECONDS, Math.round(seconds));
}

/**
 * 錯題本依原因篩選：
 * - "all"：全部錯題
 * - "unmarked"：尚未標記任何錯因（1–4 皆未勾選）
 * - ErrorReasonBit：含該錯因位元
 */
export type MistakeReasonFilter = "all" | "unmarked" | ErrorReasonBit;

export function matchesMistakeReasonFilter(marks: number, filter: MistakeReasonFilter): boolean {
  if (filter === "all") return true;
  if (filter === "unmarked") return !hasAnyReasonMark(marks);
  return (marks & filter) !== 0;
}

/** 錯題本網址 `reason` 參數 → 篩選；不合法的值當「全部」 */
export function parseMistakeReasonFilter(raw: string | null | undefined): MistakeReasonFilter {
  if (raw === "unmarked") return "unmarked";
  const bit = ERROR_REASON_OPTIONS.find((opt) => String(opt.bit) === raw)?.bit;
  return bit ?? "all";
}

/** 篩選 → 網址 `reason` 參數值（"all" 回 null，代表不帶參數） */
export function mistakeReasonParam(filter: MistakeReasonFilter): string | null {
  return filter === "all" ? null : String(filter);
}
