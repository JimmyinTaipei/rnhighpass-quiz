/**
 * 換帳號核對與刪除／作答寫入守衛（批次 16a）。
 *
 * 原則：伺服器實際寫入或刪除的身分永遠由 getUser()／auth.uid() 決定；
 * 前端傳入的 expectedUserId 只用來比對，不一致即拒絕，絕不可拿前端傳的 UID 當寫入身分。
 */

export const ACCOUNT_CHANGED_REASON = "account_changed" as const;
export const NOT_LOGGED_IN_REASON = "not_logged_in" as const;

/** 登入服務暫時失敗，不是使用者沒登入 */
export const AUTH_UNAVAILABLE_COPY = "暫時無法確認登入，請稍後再試";
export const ACCOUNT_CHANGED_FORM_COPY = "登入帳號已變更，請切回原帳號再送出";
export const ACCOUNT_CHANGED_DELETE_COPY = "登入帳號已變更，請重新整理後再操作";
export const ACCOUNT_CHANGED_ANSWER_COPY = "登入帳號已變更，這次作答會在原帳號重新登入後補送";
export const ACCOUNT_CHANGED_NOTE_COPY = "登入帳號已變更，草稿已保留在畫面。請先複製內容，或切回原帳號後再儲存";
export const ACCOUNT_UNKNOWN_NOTE_COPY = "正在確認登入狀態，暫停儲存，請稍候再試";

export type AccountGuardResult =
  | { ok: true; userId: string }
  | { ok: false; reason: typeof NOT_LOGGED_IN_REASON | typeof ACCOUNT_CHANGED_REASON };

function normalizeUid(uid: string | null | undefined): string {
  return typeof uid === "string" ? uid.trim() : "";
}

/**
 * 刪除我的資料時的帳號核對：
 * - 伺服器未登入 → not_logged_in
 * - 缺少預期帳號或與目前登入帳號不符 → account_changed（什麼都不刪）
 */
export function verifyExpectedDeleteUser(
  actualUserId: string | null | undefined,
  expectedUserId: string | null | undefined,
): AccountGuardResult {
  const actual = normalizeUid(actualUserId);
  if (!actual) return { ok: false, reason: NOT_LOGGED_IN_REASON };
  const expected = normalizeUid(expectedUserId);
  if (!expected || actual !== expected) {
    return { ok: false, reason: ACCOUNT_CHANGED_REASON };
  }
  return { ok: true, userId: actual };
}

/**
 * 作答寫入時的帳號核對：
 * - expectedUserId 為空（未登入）→ not_logged_in（維持現行不送出）
 * - 伺服器未登入 → not_logged_in
 * - 預期帳號與目前登入帳號不符 → account_changed（不寫入，保留在原帳號 outbox）
 */
export function verifyExpectedSubmitUser(
  actualUserId: string | null | undefined,
  expectedUserId: string | null | undefined,
): AccountGuardResult {
  const expected = normalizeUid(expectedUserId);
  if (!expected) return { ok: false, reason: NOT_LOGGED_IN_REASON };
  const actual = normalizeUid(actualUserId);
  if (!actual) return { ok: false, reason: NOT_LOGGED_IN_REASON };
  if (actual !== expected) return { ok: false, reason: ACCOUNT_CHANGED_REASON };
  return { ok: true, userId: actual };
}

/**
 * 個人表單與筆記寫入／轉存／讀取的帳號核對：
 * - 伺服器未登入 → not_logged_in
 * - 缺少預期帳號或與目前登入帳號不符 → account_changed（不寫入，保留草稿）
 * - 實際 SQL 一律只採伺服器認證的 userId
 */
export function verifyExpectedFormUser(
  actualUserId: string | null | undefined,
  expectedUserId: string | null | undefined,
): AccountGuardResult {
  const actual = normalizeUid(actualUserId);
  if (!actual) return { ok: false, reason: NOT_LOGGED_IN_REASON };
  const expected = normalizeUid(expectedUserId);
  if (!expected || actual !== expected) {
    return { ok: false, reason: ACCOUNT_CHANGED_REASON };
  }
  return { ok: true, userId: actual };
}

export const verifyExpectedNoteUser = verifyExpectedFormUser;

/**
 * 刪除確認框的錯誤訊息格式化（供 DeleteMyData.tsx 與單元測試共用）。
 */
export function formatDeleteError(reason?: string): string {
  if (reason === ACCOUNT_CHANGED_REASON) return ACCOUNT_CHANGED_DELETE_COPY;
  if (reason === NOT_LOGGED_IN_REASON) return "登入已過期，請重新登入後再試";
  if (reason && /[\u4e00-\u9fff]/.test(reason)) return reason;
  return "刪除失敗，請確認網路連線後再試一次";
}

export interface DeleteMyDataResult {
  ok: boolean;
  reason?: string;
  /** 實際完成刪除的伺服器 UID，供前端只清理該帳號本機資料 */
  userId?: string;
}

/**
 * 可注入依賴的刪除執行核心，供 server action 與單元測試共用。
 * 實際刪除一定傳入 getUser() 取得的 userId，絕不使用前端傳入的 expectedUserId。
 */
export async function runGuardedDeleteMyData(
  confirmText: string,
  expectedUserId: string | null | undefined,
  deps: {
    getActualUserId: () => Promise<string | null>;
    deleteForUser: (
      actualUserId: string,
    ) => Promise<{ ok: true; userId?: string } | { ok: false; reason: string }>;
  },
): Promise<DeleteMyDataResult> {
  if (confirmText !== "刪除") return { ok: false, reason: "請輸入「刪除」確認" };
  const actualUserId = await deps.getActualUserId();
  const guard = verifyExpectedDeleteUser(actualUserId, expectedUserId);
  if (!guard.ok) return { ok: false, reason: guard.reason };
  const deleted = await deps.deleteForUser(guard.userId);
  if (!deleted.ok) return { ok: false, reason: deleted.reason };
  return { ok: true, userId: deleted.userId ?? guard.userId };
}

/**
 * 可注入依賴的作答送出核對核心，供 server action 與單元測試共用。
 */
export async function runGuardedSubmitAnswers<TResult extends { ok: boolean; reason?: string }>(
  expectedUserId: string | null | undefined,
  deps: {
    getActualUserId: () => Promise<string | null>;
    writeForActualUser: (actualUserId: string) => Promise<TResult>;
  },
): Promise<TResult | { ok: false; reason: typeof NOT_LOGGED_IN_REASON | typeof ACCOUNT_CHANGED_REASON }> {
  if (!normalizeUid(expectedUserId)) {
    return { ok: false, reason: NOT_LOGGED_IN_REASON };
  }
  const actualUserId = await deps.getActualUserId();
  const guard = verifyExpectedSubmitUser(actualUserId, expectedUserId);
  if (!guard.ok) return { ok: false, reason: guard.reason };
  return deps.writeForActualUser(guard.userId);
}
