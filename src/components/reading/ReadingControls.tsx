"use client";

import { useRouter } from "next/navigation";
import { parseQuestionIdMeta, allSittingsRange } from "@/lib/plans";
import { useEffect, useState } from "react";
import { locateReaderAnchor } from "@/lib/reader-anchor";
import { isRestoringView, poppedFromPath } from "@/lib/use-restore-on-back";

export function setAllTopics(open: boolean) {
  document.querySelector("[data-chapter-reading]")?.dispatchEvent(new CustomEvent("cr:toggle-all", { detail: open }));
  document.querySelectorAll<HTMLDetailsElement>("details[data-topic][id^=topic-]").forEach((el) => {
    el.open = open;
  });
}

/** 展開目標主題(含所有祖先層)並捲過去 */
export function openTopic(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  let el: HTMLElement | null = target;
  while (el) {
    if (el instanceof HTMLDetailsElement) el.open = true;
    el = el.parentElement;
  }
  if (/^(topic|map)-\d+$/.test(id)) locateReaderAnchor(target);
  else target.scrollIntoView({ block: "start" });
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
    // 返回時已恢復離開時的位置與展開的小節，不再依 # 或預設重新定位
    const frame = requestAnimationFrame(() => { if (!isRestoringView()) navigate(); });
    // 關閉知識面板：畫面沒動過，不要跳去網址上的 #。瀏覽器這時 popstate、hashchange 都會送
    const pop = () => { if (poppedFromPath() === location.pathname) navigate(); };
    const hashchange = (event: Event) => {
      if (event instanceof HashChangeEvent && event.oldURL && new URL(event.oldURL).pathname !== location.pathname) return;
      navigate();
    };
    window.addEventListener("hashchange", hashchange);
    window.addEventListener("popstate", pop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", hashchange);
      window.removeEventListener("popstate", pop);
    };
  }, [view, focus, router]);
  const all = allSittingsRange();
  return notice ? <div role="status" className="text-ui text-ink-muted">
    {notice} · <a className="underline" href={`?view=quiz&xchap=1&from=${all.from}&to=${all.to}`}>全部歷年與跨章</a>
    {" · "}<a className="underline" href="/search">搜尋題目</a>
  </div> : null;
}
