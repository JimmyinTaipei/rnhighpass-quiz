"use client";

import { createContext, useLayoutEffect, useState, type RefObject } from "react";
import { usePathname, useSearchParams } from "next/navigation";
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

/** 由站內外框監聽，來源頁卸載後仍能辨別真正的歷史導覽。 */
export function trackBackNavigation() {
  const pop = () => { backUrl = currentUrl(); };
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

export function useRestoreOnBack(path: string, root: RefObject<HTMLDivElement | null>) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const [restored, setRestored] = useState<{ url: string; view: PageView } | null>(null);

  useLayoutEffect(() => {
    const element = root.current;
    if (!element || pathname !== path) return;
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
      if (backUrl !== url || activeUrl !== url) return;
      backUrl = null;
      const view = readViews().find(([key]) => key === url)?.[1];
      if (!view) return;
      if (window.location.hash && path.startsWith("/chapters/")) return;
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
  }, [path, pathname, query, root]);

  useLayoutEffect(() => {
    if (!restored) return;
    // 等詳解在 DOM 裡有高度，也讓 Next／瀏覽器先完成原本的捲動還原。
    let scrollFrame = 0;
    const frame = requestAnimationFrame(() => {
      scrollFrame = requestAnimationFrame(() => {
        if (currentUrl() === restored.url) window.scrollTo({ top: restored.view.scrollY, behavior: "instant" });
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
    };
  }, [restored]);

  return restored?.view.questions ?? EMPTY_QUESTIONS;
}
