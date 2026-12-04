import { cache } from "react";
import { cookies } from "next/headers";
import { GLOBAL_SCOPE_COOKIE, parseScopeCookie } from "./global-scope";
import type { SittingFilter } from "./sitting-filter";

/** 從 cookie 讀取全域題目範圍（server component 用，無設定或損毀時回 null＝全部） */
export const getGlobalScope = cache(async (): Promise<SittingFilter | null> => {
  const store = await cookies();
  return parseScopeCookie(store.get(GLOBAL_SCOPE_COOKIE)?.value);
});
