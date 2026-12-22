import type { User } from "@supabase/supabase-js";
import type { createClient } from "./supabase-server";
import { classifyAuthUserResponse, type AuthUserLookupResult } from "./viewer-auth";

/** 寫入前確認登入身分：分開「確認未登入」與「登入服務暫時失敗」，後者不能請使用者重新登入 */
export async function readAuthUser(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<AuthUserLookupResult<User>> {
  try {
    const { data, error } = await supabase.auth.getUser();
    const result = classifyAuthUserResponse(data.user, error);
    if (result.status === "unavailable") console.error("[auth.getUser]", result.errorMessage);
    return result;
  } catch (cause) {
    console.error("[auth.getUser]", cause);
    return { status: "unavailable", user: null };
  }
}
