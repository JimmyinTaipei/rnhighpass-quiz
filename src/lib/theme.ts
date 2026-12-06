// 外觀設定（深淺模式）：純函式與常數，server／client 共用。
// 儲存走 prefs:v1（localStorage）加上同步 cookie（THEME_COOKIE），不進資料庫。

export type ThemePreference = "system" | "light" | "dark";

export const THEME_PREFERENCES: readonly ThemePreference[] = ["system", "light", "dark"];

export const DEFAULT_THEME: ThemePreference = "system";

/** 與 prefs:v1.theme 同步的 cookie 名稱 */
export const THEME_COOKIE = "theme";

export function normalizeTheme(raw: unknown): ThemePreference {
  return raw === "light" || raw === "dark" ? raw : "system";
}

export function parseThemeCookie(raw: string | undefined): ThemePreference {
  return normalizeTheme(raw);
}

/** 套用 data-theme 到 <html>：light／dark 寫屬性，system 移除屬性 */
export function applyThemeAttribute(theme: ThemePreference) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  if (theme === "light" || theme === "dark") {
    el.setAttribute("data-theme", theme);
  } else {
    el.removeAttribute("data-theme");
  }
}

/**
 * 放在 <head> 的極短 inline script：在第一次繪製前從 localStorage（prefs:v1）或 cookie（theme）
 * 讀出外觀設定並寫上 <html data-theme="...">，避免深色模式下閃白。
 * 刻意不在 RootLayout 讀 cookies()，以免破壞知識頁／表格頁的靜態產生（force-static）與各頁 loading.tsx。
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t="";var raw=localStorage.getItem("prefs:v1");if(raw){var p=JSON.parse(raw);if(p&&(p.theme==="light"||p.theme==="dark"||p.theme==="system"))t=p.theme;}if(!t){var m=document.cookie.match(/(?:^|;\\s*)theme=(light|dark)(?:;|$)/);if(m)t=m[1];}if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);}else{document.documentElement.removeAttribute("data-theme");}}catch(e){}})();`;
