"use server";

import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { cookies } from "next/headers";

// auth-js 2.116 在網路錯誤時也會先移除 session 並通知 SIGNED_OUT。
// 使用單次請求的 client，成功才把 SDK 的 cookie 變更交給瀏覽器。
export async function logoutAccount(): Promise<boolean> {
  const store = await cookies();
  const pending: Parameters<SetAllCookies>[0] = [];
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: { secure: process.env.NODE_ENV === "production" },
      cookies: {
        getAll: () => store.getAll(),
        setAll: (changes) => { pending.push(...changes); },
      },
    },
  );
  const { error } = await supabase.auth.signOut();
  if (error) return false;
  for (const { name, value, options } of pending) store.set(name, value, options);
  return true;
}
