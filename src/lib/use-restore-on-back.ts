"use client";

import { createContext, useLayoutEffect, useState, type RefObject } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { pageKey } from "./nav-history";
import { USER_INPUT } from "./reader-anchor";
import type { OptionKey } from "./quiz-utils";

type QuestionView = {
  selected: OptionKey | "" | null;
  peek: boolean;
  correctExplanationOpen: boolean;
  order?: readonly OptionKey[];
};

type PageView = {
  openDetails: string[];
  questions: Record<string, QuestionView>;
  scrollY: number;
};

type SavedViews = [url: string, view: PageView][];
const STORAGE_KEY = "reading:back-views:v1";
const MAX_URLS = 5;
const HOLD_MS = 2000;
const EMPTY_QUESTIONS: PageView["questions"] = {};

export const RestoredQuestionsContext = createContext<PageView["questions"] | null>(null);

function currentUrl() {
  return window.location.pathname + window.location.search + window.location.hash;
}

// 重新載入文件時只能由 Navigation Timing 判斷；Next 換頁使用 popstate。
let backUrl = typeof window !== "undefined" &&
  (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "back_forward"
  ? currentUrl()
  : null;

export function isBackToCurrentPage() {
  return typeof window !== "undefined" && backUrl === currentUrl();
}

export function isSiteLinkClick(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return false;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
  return !!link && (!link.target || link.target === "_self") && !link.hasAttribute("download")
    && link.origin === window.location.origin && link.href !== window.location.href;
}

// 這次返回已經恢復離開時的畫面，網址上的 # 不用再定位一次。
let restoredUrl: string | null = null;

/** 這次進頁是「返回」，而且會恢復（或剛恢復）離開時的位置。兩邊的執行順序不固定，所以恢復前後都要答得出來 */
export function isRestoringView() {
  const url = currentUrl();
  return restoredUrl === url || (backUrl === url && readViews().some(([key]) => key === url));
}

let shownPath = "";
let poppedFrom = "";

/** 外框每次換頁時登記。知識面板打開時，底下章節頁自己的 usePathname 不會變，要由外框記 */
export function noteShownPath(pathname: string) {
  shownPath = pathname;
}

/** 最近一次返回／前進是從哪個路徑離開的（關閉知識面板時是 /k/…，同頁錨點時和目前路徑相同） */
export function poppedFromPath() {
  return poppedFrom;
}

/** 由站內外框監聽，來源頁卸載後仍能辨別真正的歷史導覽。 */
export function trackBackNavigation() {
  // capture：趕在 Next 的 popstate 同步更新畫面、改掉 shownPath 之前
  const pop = () => { backUrl = currentUrl(); restoredUrl = null; poppedFrom = shownPath; };
  const click = (event: MouseEvent) => { if (isSiteLinkClick(event)) backUrl = null; };
  window.addEventListener("popstate", pop, true);
  document.addEventListener("click", click, true);
  return () => {
    window.removeEventListener("popstate", pop, true);
    document.removeEventListener("click", click, true);
  };
}

function readViews(): SavedViews {
  try {
    const value: unknown = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveView(url: string, element: HTMLElement) {
  try {
    const view: PageView = {
      openDetails: Array.from(element.querySelectorAll<HTMLDetailsElement>("details[id][open]"), (entry) => entry.id),
      questions: Object.fromEntries(Array.from(
        element.querySelectorAll<HTMLElement>("[data-chain-id][data-restore-question]"),
        (card) => [card.dataset.chainId, JSON.parse(card.dataset.restoreQuestion ?? "null")],
      )),
      scrollY: window.scrollY,
    };
    const views = readViews().filter(([key]) => key !== url);
    views.unshift([url, view]);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(views.slice(0, MAX_URLS)));
  } catch {
    // 瀏覽器停用儲存或空間用完時，維持頁面的預設行為。
  }
}

/** page：這個元件負責的那一頁（pageKey）。讀本章與看考題路徑相同，不能互相認領對方的返回 */
export function useRestoreOnBack(page: string, root: RefObject<HTMLDivElement | null>) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const [restored, setRestored] = useState<{ url: string; view: PageView } | null>(null);

  useLayoutEffect(() => {
    const element = root.current;
    if (!element || pathname !== page.split("?")[0]) return;
    let activeUrl = currentUrl();
    const click = (event: MouseEvent) => { if (isSiteLinkClick(event)) saveView(currentUrl(), element); };
    const pagehide = () => saveView(currentUrl(), element);
    const pop = () => {
      const destination = currentUrl();
      if (activeUrl !== destination) saveView(activeUrl, element);
      activeUrl = destination;
    };
    const hashchange = () => { activeUrl = currentUrl(); };

    const frame = requestAnimationFrame(() => {
      const url = currentUrl();
      if (backUrl !== url || activeUrl !== url || pageKey(window.location) !== page) return;
      backUrl = null;
      const view = readViews().find(([key]) => key === url)?.[1];
      if (!view) return;
      // 讀本章的段落分批載入，離開時已把位置寫進 #，由 ChapterReader 定位
      if (window.location.hash && /^\/chapters\/\d+$/.test(page)) return;
      restoredUrl = url;
      const openDetails = new Set(view.openDetails);
      for (const entry of element.querySelectorAll<HTMLDetailsElement>("details[id]")) {
        entry.open = openDetails.has(entry.id);
      }
      setRestored({ url, view });
    });

    document.addEventListener("click", click, true);
    window.addEventListener("pagehide", pagehide);
    window.addEventListener("popstate", pop, true);
    window.addEventListener("hashchange", hashchange);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", click, true);
      window.removeEventListener("pagehide", pagehide);
      window.removeEventListener("popstate", pop, true);
      window.removeEventListener("hashchange", hashchange);
    };
  }, [page, pathname, query, root]);

  useLayoutEffect(() => {
    if (!restored) return;
    // 等詳解在 DOM 裡有高度，也讓 Next／瀏覽器先完成原本的捲動還原。
    let scrollFrame = 0;
    const align = () => {
      if (currentUrl() === restored.url) window.scrollTo({ top: restored.view.scrollY, behavior: "instant" });
    };
    // 題卡、登入狀態晚一點才到，頁面還會長高：使用者自己動之前維持在離開時的位置
    const observer = new ResizeObserver(align);
    const stop = () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      clearTimeout(timer);
      observer.disconnect();
      for (const type of USER_INPUT) window.removeEventListener(type, stop, { capture: true });
      if (restoredUrl === restored.url) restoredUrl = null;
    };
    const frame = requestAnimationFrame(() => {
      scrollFrame = requestAnimationFrame(() => {
        align();
        observer.observe(document.body);
      });
    });
    const timer = window.setTimeout(stop, HOLD_MS);
    for (const type of USER_INPUT) window.addEventListener(type, stop, { capture: true, passive: true });
    return stop;
  }, [restored]);

  return restored?.view.questions ?? EMPTY_QUESTIONS;
}
