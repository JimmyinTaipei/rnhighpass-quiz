"use client";

import { useSyncExternalStore } from "react";
import { GLOBAL_SCOPE_COOKIE, normalizeScope, serializeScopeCookie } from "@/lib/global-scope";
import {
  DEFAULT_OVERALL_PROGRESS,
  normalizeOverallProgress,
  type OverallProgressPreference,
} from "@/lib/overall-progress";
import type { SittingFilter } from "@/lib/sitting-filter";
import {
  applyThemeAttribute,
  DEFAULT_THEME,
  normalizeTheme,
  parseThemeCookie,
  THEME_COOKIE,
  type ThemePreference,
} from "@/lib/theme";

// 使用者偏好設定。目前存在這台裝置(localStorage)，之後做設定頁時直接沿用：
// 新增一項 = 在 Preferences 加欄位、在 DEFAULTS 給預設值。
// 讀不到(SSR、無痕模式、資料被清)時一律回到預設值，不會讓頁面壞掉。

export interface Preferences {
  /** 練習時什麼時候看對錯與詳解 */
  feedback: "immediate" | "end";
  /** 練習時顯示計時 */
  timer: boolean;
  /** 作答前打亂選項順序 */
  shuffleOptions: boolean;
  /** 全域題目範圍（固定起訖梯次）；null＝全部 */
  scope: SittingFilter | null;
  /** 外觀深淺模式：跟隨系統／淺色／深色 */
  theme: ThemePreference;
  /** 整體作答進度顯示：跟隨預設（有目標才顯示）／永遠顯示／永遠隱藏 */
  overallProgress: OverallProgressPreference;
}

export const DEFAULT_PREFERENCES: Preferences = {
  feedback: "immediate",
  timer: false,
  shuffleOptions: false,
  scope: null,
  theme: DEFAULT_THEME,
  overallProgress: DEFAULT_OVERALL_PROGRESS,
};

const KEY = "prefs:v1";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const listeners = new Set<() => void>();
let cache: Preferences | null = null;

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

function writeScopeCookie(scope: SittingFilter | null) {
  if (typeof document === "undefined") return;
  const val = serializeScopeCookie(scope);
  if (val) {
    document.cookie = `${GLOBAL_SCOPE_COOKIE}=${encodeURIComponent(val)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  } else {
    document.cookie = `${GLOBAL_SCOPE_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

export function syncScopeCookie(scope: SittingFilter | null) {
  writeScopeCookie(scope);
}

function writeThemeCookie(theme: ThemePreference) {
  if (typeof document === "undefined") return;
  if (theme === "light" || theme === "dark") {
    document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  } else {
    document.cookie = `${THEME_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

export function syncThemeCookie(theme: ThemePreference) {
  writeThemeCookie(theme);
}

function read(): Preferences {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    // 合併預設值：舊版存的資料少了新欄位時，新欄位用預設
    const parsed = raw ? (JSON.parse(raw) as Partial<Preferences>) : {};
    const theme =
      parsed.theme !== undefined
        ? normalizeTheme(parsed.theme)
        : parseThemeCookie(readCookie(THEME_COOKIE));
    cache = {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      scope: normalizeScope(parsed.scope),
      theme,
      overallProgress: normalizeOverallProgress(parsed.overallProgress),
    };
  } catch {
    cache = {
      ...DEFAULT_PREFERENCES,
      theme: parseThemeCookie(readCookie(THEME_COOKIE)),
    };
  }
  return cache;
}

export function readPreferences(): Preferences {
  return read();
}

export function setPreference<K extends keyof Preferences>(key: K, value: Preferences[K]) {
  const nextVal =
    key === "scope"
      ? (normalizeScope(value) as Preferences[K])
      : key === "theme"
        ? (normalizeTheme(value) as Preferences[K])
        : key === "overallProgress"
          ? (normalizeOverallProgress(value) as Preferences[K])
          : value;
  cache = { ...read(), [key]: nextVal };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // 存不了就只在這次瀏覽有效
  }
  if (key === "scope") writeScopeCookie(cache.scope);
  if (key === "theme") {
    writeThemeCookie(cache.theme);
    applyThemeAttribute(cache.theme);
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // 其他分頁改了設定也同步
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null;
    applyThemeAttribute(read().theme);
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_PREFERENCES);
}
