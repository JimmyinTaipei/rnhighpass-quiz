"use client";

import { useEffect } from "react";

/**
 * 閱讀頁的展開／收合。
 *
 * 內容區的每個主題都是原生 <details data-topic>(server component 渲染)，
 * 這裡只負責批次切換 open，所以整棵樹不需要變成 client component。
 * 2026-12-04：「全部展開／全部收合」從內容上方的兩顆鈕搬到左側目錄標題的 ⌃⌄(同知識頁)。
 */
export function setAllTopics(open: boolean) {
  document.querySelectorAll<HTMLDetailsElement>("details[data-topic]").forEach((el) => {
    el.open = open;
  });
}

/** 展開目標主題(含所有祖先層)並捲過去 */
export function openTopic(id: string, smooth = false) {
  const target = document.getElementById(id);
  if (!target) return;
  let el: HTMLElement | null = target;
  while (el) {
    if (el instanceof HTMLDetailsElement) el.open = true;
    el = el.parentElement;
  }
  target.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
}

/** 從目錄或別頁帶 #topic-… 過來時，目標預設是收合的，要順手打開。不畫任何東西 */
export function TopicHashOpener() {
  useEffect(() => {
    const openTarget = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (id) openTopic(id);
    };
    openTarget();
    window.addEventListener("hashchange", openTarget);
    return () => window.removeEventListener("hashchange", openTarget);
  }, []);
  return null;
}
