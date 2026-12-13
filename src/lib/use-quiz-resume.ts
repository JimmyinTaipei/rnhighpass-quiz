"use client";

import { useSyncExternalStore } from "react";
import {
  readResumableQuizSnapshot,
  subscribeResumableQuiz,
  type ResumableQuizSession,
} from "./quiz-resume";

export function useResumableQuiz(userId: string | null | undefined): ResumableQuizSession | null {
  const uid = typeof userId === "string" && userId.trim() ? userId.trim() : null;
  return useSyncExternalStore(
    subscribeResumableQuiz,
    () => readResumableQuizSnapshot(uid),
    () => null,
  );
}
