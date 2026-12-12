"use client";

import { useRef, type ComponentPropsWithoutRef } from "react";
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
