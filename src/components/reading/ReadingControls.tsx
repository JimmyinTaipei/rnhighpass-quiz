"use client";

import { useEffect } from "react";
import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/primitives";

/**
 * 閱讀頁的展開／收合。
 *
 * 內容區的每個主題都是原生 <details data-topic>(server component 渲染)，
 * 這裡只負責批次切換 open，所以整棵樹不需要變成 client component。
 * 21b #9：「全部展開／全部收合」兩顆鈕移回內容區，放在「考點總覽／題目瀏覽」右邊、「匯出本章 PDF」左邊。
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

/** 處理 #topic-… 錨點展開，並渲染章節工具列的「全部展開／全部收合」兩顆鈕（21b #9） */
export function TopicHashOpener() {
  useEffect(() => {
    const openTarget = () => {
      let id: string;
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
      if (!id) return;
      const params = new URLSearchParams(location.search);
      if (params.get("xchap") === "1" && /^topic-\d+$/.test(id)) {
        document.getElementById(id)?.querySelectorAll<HTMLDetailsElement>('details[id$="-cross"]').forEach(cross => {
          for (let el: HTMLElement | null = cross; el; el = el.parentElement)
            if (el instanceof HTMLDetailsElement) el.open = true;
        });
      }
      openTopic(id);
    };
    openTarget();
    const raf = requestAnimationFrame(openTarget);
    window.addEventListener("hashchange", openTarget);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", openTarget);
    };
  }, []);

  // 手機用短字（展開、收合）＋圖示，完整名稱放 aria-label；sm 以上顯示全名
  return (
    <>
      <Button
        variant="gray"
        icon={ChevronsUpDown}
        onClick={() => setAllTopics(true)}
        aria-label="全部展開"
        className="max-sm:px-2.5"
      >
        <span className="@lg/controls:hidden">展開</span>
        <span className="hidden @lg/controls:inline">全部展開</span>
      </Button>
      <Button
        variant="gray"
        icon={ChevronsDownUp}
        onClick={() => setAllTopics(false)}
        aria-label="全部收合"
        className="max-sm:px-2.5"
      >
        <span className="@lg/controls:hidden">收合</span>
        <span className="hidden @lg/controls:inline">全部收合</span>
      </Button>
    </>
  );
}
