"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SIM_STORAGE_KEY = "dev:sim-standalone:v1";

/**
 * 開發模擬（H-14）：網址加 ?sim=standalone 時模擬 iPad 主畫面版的
 * 「20px 狀態列＋24px 霧化帶」，記在 localStorage 讓站內跳頁持續；?sim=off 關閉。
 * 正式環境完全不執行。
 */
export function StandaloneSimSync() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NODE_ENV === "production" || pathname.startsWith("/dev/chapter-sample/") || /^\/chapters\/\d+$/.test(pathname)) return;
    const sim = new URLSearchParams(window.location.search).get("sim");
    let enabled = sim === "standalone";
    try {
      if (sim === "standalone") {
        localStorage.setItem(SIM_STORAGE_KEY, "1");
      } else if (sim === "off") {
        localStorage.removeItem(SIM_STORAGE_KEY);
        enabled = false;
      } else {
        enabled = localStorage.getItem(SIM_STORAGE_KEY) === "1";
      }
    } catch {
      // 瀏覽器禁用儲存時，僅在目前這頁透過網址參數模擬
    }
    document.documentElement.toggleAttribute("data-sim-standalone", enabled);
  }, [pathname]);

  return null;
}
