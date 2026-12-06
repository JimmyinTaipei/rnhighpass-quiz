"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { readPreferences } from "@/lib/preferences";
import { syncThemeColorMeta } from "@/lib/theme";

/**
 * 換頁時（包含主站與 /mock-exam、/print 之間的 client 導覽）與系統深淺切換時，
 * 同步 <meta name="theme-color">，確保手機狀態列顏色與目前路由一致。
 */
export function ThemeColorSync() {
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (document.documentElement.dataset.themePreview) return;
    syncThemeColorMeta(readPreferences().theme, pathname);
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sync = () => {
      if (document.documentElement.dataset.themePreview) return;
      syncThemeColorMeta(readPreferences().theme, pathnameRef.current);
    };

    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onMediaChange = () => {
      if (readPreferences().theme === "system") sync();
    };
    mq?.addEventListener("change", onMediaChange);

    // Next.js 換頁時可能晚於 useEffect([pathname]) 在 <head> 插入新的 <meta name="theme-color">
    const observer = new MutationObserver((mutations) => {
      const hasThemeMeta = mutations.some((m) =>
        Array.from(m.addedNodes).some(
          (n) => n instanceof HTMLMetaElement && n.name === "theme-color",
        ),
      );
      if (hasThemeMeta) sync();
    });
    observer.observe(document.head, { childList: true });

    return () => {
      mq?.removeEventListener("change", onMediaChange);
      observer.disconnect();
    };
  }, []);

  return null;
}
