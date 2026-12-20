"use client";

import { writePosition } from "@/lib/reading-position";
import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";
import { RestoredQuestionsContext, useRestoreOnBack } from "@/lib/use-restore-on-back";

export function RestoreOnBack({ path, ...props }: ComponentPropsWithoutRef<"div"> & { path: string }) {
  const root = useRef<HTMLDivElement>(null);
  const questions = useRestoreOnBack(path, root);

  return (
    <RestoredQuestionsContext.Provider value={questions}>
      <div ref={root} {...props} />
    </RestoredQuestionsContext.Provider>
  );
}

// 只有伺服器確認走一般章頁才掛載。
export function ChapterPosition({ subjectId, chapterId, label }: Parameters<typeof writePosition>[0]) {
  useEffect(() => {
    writePosition({ subjectId, chapterId, label });
  }, [subjectId, chapterId, label]);
  return null;
}
