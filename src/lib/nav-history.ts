"use client";

/**
 * 站內瀏覽紀錄(存在 sessionStorage,分頁關掉就清掉),給返回鍵判斷「有沒有站內的上一頁」。
 *
 * 不能用 document.referrer:Next 站內換頁不會更新它,永遠是第一次進站時的來源,
 * 於是站內點了好幾頁之後,返回鍵仍以為沒有上一頁、改去上一層。
 * 換頁時:新網址等於倒數第二筆 → 視為上一頁(彈出最後一筆);否則推入。
 */
/**
 * 返回鍵眼中的「一頁」。章節頁的讀本章、看考題、考點總覽路徑相同，只差 query，但對使用者是不同頁：
 * 只比路徑時，考題頁點「讀本章」再按返回會略過考題頁，直接退到科目頁(12-23)。
 * 其他 query(範圍、跨章、顯示答案)與錨點仍算同一頁。
 */
export function pageKey(url: { pathname: string; search: string }): string {
  if (!/^\/chapters\/\d+\/?$/.test(url.pathname)) return url.pathname;
  const params = new URLSearchParams(url.search);
  const view = params.get("view");
  if (view === "quiz" || (!view && params.get("reveal") === "1")) return url.pathname + "?view=quiz";
  if (view === "map" && params.get("legacy") === "1") return url.pathname + "?view=map";
  return url.pathname;
}

const KEY = "nav:stack";
const REPLACE_KEY = "nav:replace-next";
const SEARCH_DIRECT_KEY = "search:direct-entry";
const MAX = 50;
const MAX_SKIP = 50;

/** 這次整頁載入就是直接打網址進 /search（沒有同源 referrer） */
const LANDED_DIRECTLY_ON_SEARCH =
  typeof window !== "undefined" &&
  window.location.pathname === "/search" &&
  !(document.referrer && document.referrer.startsWith(window.location.origin));

function load(): string[] {
  try {
    const v = JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

// sessionStorage 可能由開啟者複製。只採用這份文件實際走過的來源，或瀏覽器目前項目之前的同源網址。
let documentPath: string | undefined;
let previousPath: string | undefined;

export function hasQuizSource(): boolean {
  const navigation = (window as Window & {
    navigation?: { currentEntry?: { index: number }; entries(): { url: string | null }[] };
  }).navigation;
  const entry = navigation?.currentEntry;
  if (entry && entry.index >= 0) {
    const prior = navigation?.entries()[entry.index - 1]?.url;
    return !!prior && new URL(prior).origin === location.origin && new URL(prior).pathname !== location.pathname;
  }
  const source = documentPath === location.pathname ? previousPath : documentPath;
  return !!source && source !== location.pathname;
}

export function recordVisit(path: string): void {
  const stack = load();
  let replacing = false;
  try {
    replacing = window.sessionStorage.getItem(REPLACE_KEY) === "1";
    if (replacing) window.sessionStorage.removeItem(REPLACE_KEY);
  } catch {
    // 讀不到就當一般換頁
  }
  if (path !== documentPath) {
    if (!replacing) previousPath = documentPath;
    documentPath = path;
  }
  // 取代目前這頁（router.replace／<Link replace>）：瀏覽器紀錄沒有多一筆，這裡也只換掉最後一筆
  if (replacing && stack.length > 0) {
    stack[stack.length - 1] = path;
    // 考題頁退回同章的讀本章：前一筆就是讀本章，合成一筆
    if (stack.at(-2) === path) stack.pop();
  }
  else if (stack.at(-2) === path) stack.pop();
  else if (stack.at(-1) !== path) stack.push(path);
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(stack.slice(-MAX)));
    if (path !== "/search") {
      window.sessionStorage.removeItem(SEARCH_DIRECT_KEY);
    }
  } catch {
    // 存不了就當作沒有上一頁,返回鍵改走上一層
  }
}

/**
 * 下一次換頁是「取代目前這頁」(router.replace 或 <Link replace>)，在導頁前呼叫。
 * 換章、返回退到上一層都用取代：瀏覽紀錄不會越堆越多，返回也不會在兩頁之間繞圈(12-10)
 */
export function markNextVisitReplace(): void {
  try {
    window.sessionStorage.setItem(REPLACE_KEY, "1");
  } catch {
    // 忽略儲存失敗
  }
}

/** 點擊側欄或底部頁籤的「搜尋」時呼叫，讓 /search 不顯示「← 返回」（21b #4） */
export function markSearchDirectEntry(): void {
  try {
    window.sessionStorage.setItem(SEARCH_DIRECT_KEY, "1");
  } catch {
    // 忽略儲存失敗
  }
}

/** 目前這趟進 /search 是否由側欄或底部頁籤直接點入 */
export function isSearchDirectEntry(): boolean {
  try {
    return window.sessionStorage.getItem(SEARCH_DIRECT_KEY) === "1";
  } catch {
    return false;
  }
}

/** 目前這趟進 /search 是否應顯示「← 返回」（站內其他頁進來才顯示；直接打網址或點側欄／底欄「搜尋」不顯示） */
export function shouldShowSearchBack(): boolean {
  if (LANDED_DIRECTLY_ON_SEARCH) return false;
  if (isSearchDirectEntry()) return false;
  return canGoBackInSite();
}

/** 目前這頁之前還有站內頁面(可以 router.back() 而不會離開網站) */
export function canGoBackInSite(): boolean {
  if (window.history.length <= 1) return false;
  const stack = load();
  if (stack.length !== 1) return stack.length > 1;
  // 新頁還在載入、還沒記進紀錄：唯一一筆就是上一頁。取代當頁的換頁(換章)沒有上一頁，不算
  return stack[0] !== pageKey(window.location) && window.sessionStorage.getItem(REPLACE_KEY) !== "1";
}

/**
 * 沒掛 NavHistoryTracker 的頁面(國考模擬外框)用：只要這個分頁在站內走過任何一頁，
 * 瀏覽器上一頁就還在站內
 */
export function cameFromSite(): boolean {
  return load().length > 0 && window.history.length > 1;
}

/** 退回上一頁（略過同頁的 query／hash 紀錄，同頁的定義見 pageKey） */
export function backToPreviousPage(fallback: () => void): void {
  const start = pageKey(window.location);
  let steps = 0;
  const onPop = () => {
    if (pageKey(window.location) !== start) {
      window.removeEventListener("popstate", onPop);
      return;
    }
    steps += 1;
    if (steps > MAX_SKIP) {
      window.removeEventListener("popstate", onPop);
      fallback();
      return;
    }
    window.history.back();
  };
  window.addEventListener("popstate", onPop);
  window.history.back();
}
