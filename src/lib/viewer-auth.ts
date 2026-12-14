/**
 * A08：伺服器與瀏覽器共用的身分驗證結果分類。
 * 明確區分「已登入」、「確認未登入」與「暫時無法驗證（Auth 暫時錯誤／網路中斷）」，
 * 確保暫時失敗時不誤判為登出，也不呼叫 reconcileKey(null) 清除有效 AI 金鑰。
 */

export type AuthStatus = "authenticated" | "unauthenticated" | "unavailable";

export type AuthUserLookupResult<TUser = { id: string }> =
  | { status: "authenticated"; user: TUser }
  | { status: "unauthenticated"; user: null }
  | { status: "unavailable"; user: null; errorMessage?: string };

export interface AuthErrorLike {
  name?: string | null;
  status?: number | null;
  code?: string | null;
  message?: string | null;
}

const CONFIRMED_UNAUTH_CODES = new Set([
  "session_not_found",
  "session_expired",
  "bad_jwt",
  "invalid_jwt",
  "user_not_found",
  "refresh_token_not_found",
  "refresh_token_already_used",
  "user_banned",
  "no_authorization",
]);

/**
 * 將 Supabase auth.getUser() 的回傳結果分為三類：
 * - authenticated：已取得有效使用者
 * - unauthenticated：確認未登入（無錯誤且 user 為空、AuthSessionMissingError、401/403 或已知憑證失效碼）
 * - unavailable：暫時性錯誤（AuthRetryableFetchError、5xx/429/0 或未知網路／服務錯誤）
 */
export function classifyAuthUserResponse<TUser>(
  user: TUser | null | undefined,
  error: AuthErrorLike | null | undefined,
): AuthUserLookupResult<TUser> {
  if (user) {
    return { status: "authenticated", user };
  }
  if (!error) {
    return { status: "unauthenticated", user: null };
  }

  const name = typeof error.name === "string" ? error.name : "";
  const code = typeof error.code === "string" ? error.code.toLowerCase() : "";
  const status = typeof error.status === "number" ? error.status : undefined;

  if (name === "AuthSessionMissingError") {
    return { status: "unauthenticated", user: null };
  }
  if (code && CONFIRMED_UNAUTH_CODES.has(code)) {
    return { status: "unauthenticated", user: null };
  }
  if (name === "AuthRetryableFetchError") {
    return { status: "unavailable", user: null, errorMessage: error.message ?? undefined };
  }
  if (status === 401 || status === 403) {
    return { status: "unauthenticated", user: null };
  }

  return { status: "unavailable", user: null, errorMessage: error.message ?? undefined };
}

/** 只有已確認登入或確認未登入時才執行 AI 金鑰帳號校對；暫時無法驗證時絕不清除金鑰 */
export function shouldReconcileAiKeyForStatus(authStatus: AuthStatus): boolean {
  return authStatus === "authenticated" || authStatus === "unauthenticated";
}

export interface ApiMeResponseLike {
  authStatus?: AuthStatus;
  loggedIn?: boolean;
  userId?: string | null;
}

/** 判斷 /api/me 回應屬於「確認結果」還是「暫時無法驗證」 */
export function classifyApiMeHttpResponse(
  httpOk: boolean,
  body: ApiMeResponseLike | null,
): AuthStatus {
  if (!httpOk || !body) return "unavailable";
  if (body.authStatus === "unavailable") return "unavailable";
  if (body.authStatus === "authenticated" || (body.loggedIn && body.userId)) {
    return "authenticated";
  }
  if (body.authStatus === "unauthenticated" || body.loggedIn === false) {
    return "unauthenticated";
  }
  return "unavailable";
}
