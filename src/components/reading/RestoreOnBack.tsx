"use client";

import { useViewer } from "@/components/viewer/ViewerProvider";
import type { Manuscript } from "@/lib/chapter-reading/types";
import { LOCAL_ACTIVITY_CLEARED_EVENT } from "@/lib/logout-cleanup";
import { writeChapterPosition, writePosition } from "@/lib/reading-position";
import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { RestoredQuestionsContext, useRestoreOnBack } from "@/lib/use-restore-on-back";

export function RestoreOnBack({ page, ...props }: ComponentPropsWithoutRef<"div"> & { page: string }) {
  const root = useRef<HTMLDivElement>(null);
  const questions = useRestoreOnBack(page, root);

  return (
    <RestoredQuestionsContext.Provider value={questions}>
      <div ref={root} {...props} />
    </RestoredQuestionsContext.Provider>
  );
}

// 只有伺服器確認走一般章頁才掛載。
export function ChapterPosition({ subjectId, chapterId, label }: Parameters<typeof writePosition>[0]) {
  const { loading, authStatus } = useViewer();
  useEffect(() => {
    if (loading || authStatus === "unavailable") return;
    const frame = requestAnimationFrame(() => {
      if (!location.hash.startsWith("#question-") || document.getElementById(location.hash.slice(1)))
        writePosition({ subjectId, chapterId, label });
    });
    return () => cancelAnimationFrame(frame);
  }, [subjectId, chapterId, label, loading, authStatus]);
  return null;
}

export function ReadingPositionTracker({ manifest, subjectId, label, query, targeting }: {
  manifest: Manuscript; subjectId: string; label: string; query: string; targeting: { current: boolean };
}) {
  const { userId, loading, authStatus } = useViewer();
  useEffect(() => {
    if (loading || authStatus === "unavailable") return;
    let timer = 0;
    let last = "";
    let cleared = false;
    function save() {
      if (cleared || targeting.current || /^#(topic-|question-)/.test(location.hash)) return;
      let current: HTMLElement | undefined;
      for (const node of document.querySelectorAll<HTMLElement>("[data-cr-section], [data-cr-item]")) {
        const bounds = node.getBoundingClientRect();
        if (bounds.top > 165) break;
        if (bounds.height > 0 && bounds.bottom > 0) current = node;
      }
      const sectionKey = current?.closest<HTMLElement>("[data-cr-section]")?.dataset.crSection;
      const readingItemId = current?.dataset.crItem;
      if (!sectionKey || last === (readingItemId ?? sectionKey)) return;
      last = readingItemId ?? sectionKey;
      writeChapterPosition(userId ?? "guest", {
        subjectId, chapterId: manifest.chapterId, version: manifest.version, label, query, sectionKey, readingItemId,
      });
    }
    function schedule() {
      clearTimeout(timer);
      timer = window.setTimeout(save, 350);
    }
    const clear = () => { cleared = true; };
    schedule();
    window.addEventListener(LOCAL_ACTIVITY_CLEARED_EVENT, clear);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pagehide", save);
    document.addEventListener("click", save, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(LOCAL_ACTIVITY_CLEARED_EVENT, clear);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("click", save, true);
    };
  }, [manifest, subjectId, label, query, targeting, userId, loading, authStatus]);
  return null;
}
