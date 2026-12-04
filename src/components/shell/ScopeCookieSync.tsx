"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { GLOBAL_SCOPE_COOKIE, parseScopeCookie, serializeScopeCookie } from "@/lib/global-scope";
import { readPreferences, syncScopeCookie } from "@/lib/preferences";
import { isFiltering } from "@/lib/sitting-filter";

function readScopeCookie(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const prefix = `${GLOBAL_SCOPE_COOKIE}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

/**
 * cookie 自我修復：localStorage 的 prefs.scope 有值、但 qscope cookie 不見或不同時，
 * 網站載入時自動補寫 cookie 並 router.refresh() 一次，讓 server component 重新讀到範圍。
 */
export function ScopeCookieSync() {
  const router = useRouter();
  const syncedRef = useRef(false);

  useEffect(() => {
    if (syncedRef.current) return;
    syncedRef.current = true;

    const { scope } = readPreferences();
    if (!scope || !isFiltering(scope)) return;

    const cookieScope = parseScopeCookie(readScopeCookie());
    const expected = serializeScopeCookie(scope);
    const actual = serializeScopeCookie(cookieScope);
    if (actual === expected) return;

    syncScopeCookie(scope);
    router.refresh();
  }, [router]);

  return null;
}
