"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { GLOBAL_SCOPE_COOKIE, parseScopeCookie, serializeScopeCookie } from "@/lib/global-scope";
import { readPreferences, syncScopeCookie, syncThemeCookie } from "@/lib/preferences";
import { isFiltering } from "@/lib/sitting-filter";
import { applyThemeAttribute, parseThemeCookie, THEME_COOKIE } from "@/lib/theme";

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const prefix = `${name}=`;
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
 * cookie 自我修復：
 * - localStorage 的 prefs.theme 與 theme cookie 不同時自動補寫並同步 <html data-theme>
 * - localStorage 的 prefs.scope 有值、但 qscope cookie 不見或不同時自動補寫並 router.refresh() 一次
 */
export function ScopeCookieSync() {
  const router = useRouter();
  const syncedRef = useRef(false);

  useEffect(() => {
    if (syncedRef.current) return;
    syncedRef.current = true;

    const { scope, theme } = readPreferences();
    if (!document.documentElement.dataset.themePreview) {
      applyThemeAttribute(theme);
    }

    const cookieTheme = parseThemeCookie(readCookie(THEME_COOKIE));
    if (cookieTheme !== theme) {
      syncThemeCookie(theme);
    }

    if (!scope || !isFiltering(scope)) return;

    const cookieScope = parseScopeCookie(readCookie(GLOBAL_SCOPE_COOKIE));
    const expected = serializeScopeCookie(scope);
    const actual = serializeScopeCookie(cookieScope);
    if (actual === expected) return;

    syncScopeCookie(scope);
    router.refresh();
  }, [router]);

  return null;
}
