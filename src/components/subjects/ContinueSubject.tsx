"use client";

import { useEffect } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";

import { BookOpen } from "lucide-react";
import { buttonClass } from "@/components/ui/primitives";
import { startSchoolSequence, chapterHref, positionFor, useReadingStore } from "@/lib/reading-position";

/**
 * 科目總覽的「繼續讀」：有這一科的閱讀紀錄就到上次的章，沒有就從第一章開始。
 * 紀錄在 localStorage，SSR 與首次 render 都是「從 Ch01 開始讀」，hydration 後才換。
 */
export function ContinueSubject({ subjectId, firstChapter }: { subjectId: string; firstChapter: { id: number; chapterNo: string } }) {
  const viewer = useViewer();
  useEffect(() => {
    const reset = () => startSchoolSequence(null, null);
    reset();
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  const pos = positionFor(useReadingStore(viewer.loading ? null : viewer.userId ?? "guest"), subjectId);
  const href = pos ? chapterHref(pos) : `/chapters/${firstChapter.id}`;
  // label 是「內外 Ch09 呼吸系統疾病」：總覽頁已經在這一科，去掉科名
  const label = pos ? `繼續讀 ${pos.label.replace(/^\S+\s+/, "")}` : `從 ${firstChapter.chapterNo} 開始讀`;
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
