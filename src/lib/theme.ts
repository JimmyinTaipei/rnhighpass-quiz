// 外觀設定（深淺模式）：純函式與常數，server／client 共用。
// 儲存走 prefs:v1（localStorage）加上同步 cookie（THEME_COOKIE），不進資料庫。

export type ThemePreference = "system" | "light" | "dark";

export const THEME_PREFERENCES: readonly ThemePreference[] = ["system", "light", "dark"];

export const DEFAULT_THEME: ThemePreference = "system";

/** 與 prefs:v1.theme 同步的 cookie 名稱 */
export const THEME_COOKIE = "theme";

/** 手機狀態列 <meta name="theme-color"> 對應主站頁面底色（globals.css --color-page） */
export const THEME_COLOR_LIGHT = "#F7F8FB";
export const THEME_COLOR_DARK = "#101217";

export function normalizeTheme(raw: unknown): ThemePreference {
  return raw === "light" || raw === "dark" ? raw : "system";
}

export function parseThemeCookie(raw: string | undefined): ThemePreference {
  return normalizeTheme(raw);
}

function isLightOnlyPath(pathname: string): boolean {
  return /^\/(?:print|mock-exam)(?:\/|$)/.test(pathname);
}

/** 同步 <meta name="theme-color">，讓手動切換淺／深色與跟隨系統時手機狀態列顏色都正確 */
export function syncThemeColorMeta(theme: ThemePreference, pathname?: string) {
  if (typeof document === "undefined") return;
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (metas.length === 0) return;
  const forceLight = isLightOnlyPath(pathname ?? window.location.pathname);
  const effective: ThemePreference = forceLight ? "light" : theme;
  metas.forEach((meta) => {
    const media = meta.getAttribute("media") ?? "";
    if (effective === "dark") {
      meta.setAttribute("content", THEME_COLOR_DARK);
    } else if (effective === "light") {
      meta.setAttribute("content", THEME_COLOR_LIGHT);
    } else if (media.includes("dark")) {
      meta.setAttribute("content", THEME_COLOR_DARK);
    } else if (media.includes("light")) {
      meta.setAttribute("content", THEME_COLOR_LIGHT);
    } else {
      const sysDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
      meta.setAttribute("content", sysDark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT);
    }
  });
}

/** 套用 data-theme 到 <html> 並同步 theme-color：light／dark 寫屬性，system 移除屬性 */
export function applyThemeAttribute(theme: ThemePreference) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  if (theme === "light" || theme === "dark") {
    el.setAttribute("data-theme", theme);
  } else {
    el.removeAttribute("data-theme");
  }
  syncThemeColorMeta(theme);
}

/**
 * 放在 <head> 的極短 inline script：在第一次繪製前從 localStorage（prefs:v1）或 cookie（theme）
 * 讀出外觀設定並寫上 <html data-theme="..."> 與同步 <meta name="theme-color">，避免深色模式下閃白。
 * 刻意不在 RootLayout 讀 cookies()，以免破壞知識頁／表格頁的靜態產生（force-static）與各頁 loading.tsx。
 */
export const THEME_INIT_SCRIPT = `(function(){try{var L="${THEME_COLOR_LIGHT}",D="${THEME_COLOR_DARK}",t="";var raw=localStorage.getItem("prefs:v1");if(raw){var p=JSON.parse(raw);if(p&&(p.theme==="light"||p.theme==="dark"||p.theme==="system"))t=p.theme;}if(!t){var m=document.cookie.match(/(?:^|;\\s*)theme=(light|dark)(?:;|$)/);if(m)t=m[1];}if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);}else{document.documentElement.removeAttribute("data-theme");}var sync=function(){var force=/^\\/(?:print|mock-exam)(?:\\/|$)/.test(location.pathname);var eff=force?"light":(t||"system");var ms=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<ms.length;i++){var md=ms[i].getAttribute("media")||"";if(eff==="dark")ms[i].setAttribute("content",D);else if(eff==="light")ms[i].setAttribute("content",L);else if(md.indexOf("dark")>=0)ms[i].setAttribute("content",D);else if(md.indexOf("light")>=0)ms[i].setAttribute("content",L);}};sync();if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",sync,{once:true});}catch(e){}})();`;
