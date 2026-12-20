"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const Paused = createContext(false);
export const useChapterPaused = () => useContext(Paused);
const noop = () => () => {};

// layout 會跨章保留。等目前頁的伺服器判定到達後才啟動背景同步。
// 這個訊號只用來停寫，不能授權讀取任何稿件。
function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-legacy-chapter"] });
  return () => observer.disconnect();
}

export function ChapterBoundary({ children }: { children: React.ReactNode }) {
  const id = /^\/chapters\/(\d+)\/?$/.exec(usePathname())?.[1];
  const paused = useSyncExternalStore(id ? subscribe : noop,
    () => !!id && !document.querySelector(`[data-legacy-chapter="${id}"]`), () => !!id);
  return <Paused.Provider value={paused}>{children}</Paused.Provider>;
}

export function PersonalBackground({ children }: { children: React.ReactNode }) {
  return useChapterPaused() ? null : children;
}
