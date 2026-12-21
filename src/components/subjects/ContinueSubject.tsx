"use client";

import { useEffect } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";

import { BookOpen } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import { chapterEntryHref, type chapterEntry } from "@/lib/chapter-reading/policy";
import { startSchoolSequence, positionFor, useReadingStore } from "@/lib/reading-position";

/**
 * 科目總覽的「繼續讀」：有這一科的閱讀紀錄就到上次的章，沒有就從第一章開始。
 * 紀錄在 localStorage，SSR 與首次 render 都是「從 Ch01 開始讀」，hydration 後才換。
 */
export function ContinueSubject({ subjectId, firstChapter, entries }: { entries: Map<number, ReturnType<typeof chapterEntry>>; subjectId: string; firstChapter: { id: number; chapterNo: string } }) {
  const viewer = useViewer();
  useEffect(() => {
    const reset = () => startSchoolSequence(null, null);
    reset();
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  const saved = positionFor(useReadingStore(viewer.loading ? null : viewer.userId ?? "guest"), subjectId);
  const pos = saved && entries.has(saved.chapterId) ? saved : null;
  const entry = entries.get(pos?.chapterId ?? firstChapter.id)!;
  const anchor = pos?.sectionKey
    ? pos.readingItemId || (pos.sectionKey === "intro" ? "cr-intro" : `cr-${pos.chapterId}-section-${pos.sectionKey}`)
    : undefined;
  const href = chapterEntryHref(entry, pos?.query ?? "", anchor);
  const chapter = pos ? pos.label.replace(/^\S+\s+/, "") : firstChapter.chapterNo;
  const label = entry.readable
    ? pos ? `繼續讀 ${chapter}` : `從 ${chapter} 開始讀`
    : pos ? `續看考點 ${chapter}` : `看 ${chapter} 考點`;
  return (
    <a
      href={href}
      onClick={() => startSchoolSequence(null, null)}
      className={buttonClass({ variant: "soft", size: "lg", className: "max-w-full" })}
    >
      <BookOpen size={18} className="shrink-0" />
      <span className="truncate">{label}</span>
    </a>
  );
}
