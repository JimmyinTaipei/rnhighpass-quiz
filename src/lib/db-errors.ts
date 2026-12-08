/**
 * 16d 資料庫硬化錯誤比對與刪除 RPC 退路輔助（純函式，無 server-only 依賴，供 server actions 與單元測試共用）。
 */

export interface DbErrorLike {
  code?: string | null;
  message?: string | null;
}

/**
 * 判斷 PostgREST／PostgreSQL 錯誤是否為指定 RPC 函式尚未建立（PGRST202／42883）。
 * 僅在函式尚未部署（0023 尚未套用）時回 true；權限不足、交易失敗、網路異常等絕不可誤判為缺函式。
 */
export function isMissingRpcFunctionError(
  error: DbErrorLike | null | undefined,
  fnName: string,
): boolean {
  if (!error) return false;
  if (error.code === "PGRST202" || error.code === "42883") return true;
  const msg = (error.message ?? "").toLowerCase();
  const target = fnName.toLowerCase();
  return (
    msg.includes(target) &&
    (msg.includes("does not exist") || msg.includes("could not find"))
  );
}

/** 判斷是否觸發 0023 收藏總數 2,000 筆上限（enforce_favorites_limit） */
export function isFavoritesLimitError(error: DbErrorLike | null | undefined): boolean {
  if (!error) return false;
  return (error.message ?? "").includes("favorites_limit");
}

/** 判斷是否觸發 0023 學校考試 12 場上限（enforce_school_plans_limit） */
export function isSchoolPlansLimitError(error: DbErrorLike | null | undefined): boolean {
  if (!error) return false;
  return (error.message ?? "").includes("school_plans_limit");
}

export type DeleteUserDataResult =
  | { ok: true; userId: string; usedFallback: boolean }
  | { ok: false; reason: string; usedFallback: boolean };

/**
 * 16d #7：優先呼叫 0023 的 delete_my_data() 單一交易 RPC；
 * 僅在資料庫尚未套用 0023（函式不存在：PGRST202／42883）時退回舊的 7 表刪除。
 * 套用 0023 後可拿掉退路。
 */
export async function deleteUserDataWithRpcFallback(
  expectedActualUserId: string,
  deps: {
    callRpc: () => Promise<{ data: unknown; error: DbErrorLike | null }>;
    deleteLegacySevenTables: (
      userId: string,
    ) => Promise<{ ok: true } | { ok: false; reason: string }>;
  },
): Promise<DeleteUserDataResult> {
  const { data, error } = await deps.callRpc();
  if (!error) {
    const rpcUid = typeof data === "string" && data.trim() ? data.trim() : expectedActualUserId;
    return { ok: true, userId: rpcUid, usedFallback: false };
  }

  if (isMissingRpcFunctionError(error, "delete_my_data")) {
    const fallback = await deps.deleteLegacySevenTables(expectedActualUserId);
    if (!fallback.ok) {
      return { ok: false, reason: fallback.reason, usedFallback: true };
    }
    return { ok: true, userId: expectedActualUserId, usedFallback: true };
  }

  const msg = error.message ?? "";
  if (msg.includes("not_logged_in")) {
    return { ok: false, reason: "not_logged_in", usedFallback: false };
  }
  return { ok: false, reason: msg || "delete_failed", usedFallback: false };
}
