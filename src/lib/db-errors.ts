/**
 * 16d 資料庫硬化錯誤比對與刪除 RPC 輔助（純函式，無 server-only 依賴，供 server actions 與單元測試共用）。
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

/**
 * 資料庫、登入服務與網路錯誤的原文只寫進伺服器 log（可能含資料表、欄位或連線資訊），
 * 回給前端的一律是固定文字或代碼。
 */
export function hideDbError(where: string, error: unknown, reply: string): string {
  const detail = (error ?? {}) as { code?: unknown; name?: unknown; message?: unknown };
  console.error(`[${where}]`, detail.code ?? detail.name ?? "", detail.message ?? error);
  return reply;
}

/** 刪除完成後核對 RPC 回傳的帳號，供前端清理該帳號的本機資料。 */
export async function deleteUserDataWithRpc(
  userId: string,
  callRpc: () => PromiseLike<{ data: unknown; error: DbErrorLike | null }>,
): Promise<{ ok: true; userId: string } | { ok: false; reason: string }> {
  const { data, error } = await callRpc();
  if (error) {
    const reply = error.message === "not_logged_in" ? "not_logged_in" : "delete_failed";
    return { ok: false, reason: hideDbError("delete_my_data", error, reply) };
  }
  if (data !== userId) return { ok: false, reason: "delete_failed" };
  return { ok: true, userId };
}
