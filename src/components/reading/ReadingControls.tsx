"use client";

import { useRouter } from "next/navigation";
import { parseQuestionIdMeta, allSittingsRange } from "@/lib/plans";
import { useEffect, useState } from "react";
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

type Destination = { view: "map" | "quiz" | "reading"; focus?: string };

export function ChapterHash({ view, focus }: Destination) {
  const router = useRouter();
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let replacing = "";
    function navigate() {
      const params = new URLSearchParams(location.search);
      let hash: string;
      try { hash = decodeURIComponent(location.hash.slice(1)); } catch {
        setNotice("網址定位格式錯誤"); return;
      }
      setNotice("");
      const question = hash.startsWith("question-") ? hash.slice(9) : focus;
      const topic = /^topic-\d+(-cross|-knowledge)?$/.test(hash);
      const oldMap = /^map-\d+(-knowledge)?$/.test(hash);
      const table = hash === "chapter-comparison-tables";
      if (!hash && !question && !params.has("focus")) {
        if (view === "quiz") {
          const first = document.querySelector("[data-topic] [data-chain-id]");
          for (let el = first?.parentElement; el; el = el.parentElement)
            if (el instanceof HTMLDetailsElement) el.open = true;
        }
        return;
      }
      if (hash.startsWith("question-") && (!question || !parseQuestionIdMeta(question))) {
        setNotice("找不到指定題目"); return;
      }
      if (hash.startsWith("cr-") && view !== "reading") {
        setNotice("本章暫時提供考點與考題"); return;
      }
      const target = document.getElementById(hash || "question-" + question);
      const validQuestion = question && parseQuestionIdMeta(question) && (!hash || hash.startsWith("question-"));
      const legacy = oldMap && (view === "quiz" || hash.endsWith("-knowledge") && view === "reading");
      const change = (topic || validQuestion || table) && view !== "quiz";
      const cross = topic && hash.endsWith("-cross") && params.get("xchap") !== "1";
      const supplement = validQuestion && !target && params.get("focus") !== question;
      if (legacy || change || cross || supplement || (params.has("focus") && (topic || (validQuestion && question !== focus)))) {
        params.set("view", legacy ? "map" : "quiz");
        params.delete("previewReading");
        params.delete("focus");
        if (legacy) params.set("legacy", "1");
        else params.delete("legacy");
        if (cross) params.set("xchap", "1");
        if (validQuestion && !target) params.set("focus", question);
        const next = location.pathname + "?" + params + location.hash;
        if (next !== replacing && next !== location.pathname + location.search + location.hash) {
          replacing = next;
          router.replace(next, { scroll: false });
        }
        return;
      }
      if (!target) {
        if (topic) setNotice("指定小節在目前範圍沒有題目");
        return;
      }
      if (!topic && !oldMap && !table && !validQuestion) return;
      if (params.get("xchap") === "1" && topic) {
        target.querySelectorAll<HTMLDetailsElement>('details[id$="-cross"]').forEach(cross => {
          for (let el: HTMLElement | null = cross; el; el = el.parentElement)
            if (el instanceof HTMLDetailsElement) el.open = true;
        });
      }
      openTopic(target.id);
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    const frame = requestAnimationFrame(navigate);
    window.addEventListener("hashchange", navigate);
    window.addEventListener("popstate", navigate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("popstate", navigate);
    };
  }, [view, focus, router]);
  const all = allSittingsRange();
  return notice ? <div role="status" className="text-ui text-ink-muted">
    {notice} · <a className="underline" href={`?view=quiz&xchap=1&from=${all.from}&to=${all.to}`}>全部歷年與跨章</a>
    {" · "}<a className="underline" href="/search">搜尋題目</a>
  </div> : null;
}

export function TopicHashOpener(props: Destination) {
  // 手機用短字（展開、收合）＋圖示，完整名稱放 aria-label；sm 以上顯示全名
  return (
    <>
      <ChapterHash {...props} />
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
