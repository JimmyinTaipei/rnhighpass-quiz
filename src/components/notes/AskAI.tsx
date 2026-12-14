"use client";

import { useCallback } from "react";
import type { Mode } from "@/lib/ai/config";
import { replyCacheKey } from "@/lib/ai/draft-cache";
import { ask } from "@/lib/ai/gemini";
import { defaultQuestionFor, shortcuts } from "@/lib/ai/prompt";
import type { Question } from "@/lib/types";
import { AiAskPanel } from "./AiAskPanel";
import type { Destination } from "./AnswerTransfer";

type Props = {
  uid: string;
  destination: Destination;
  question: Question;
  busy: boolean;
  full: boolean;
  quotaError: boolean;
  max: number;
  save: (body: string) => Promise<boolean | undefined>;
};

export function AskAI({ uid, destination, question, busy, full, quotaError, max, save }: Props) {
  const request = useCallback(
    (asked: string, mode: Mode, signal: AbortSignal) => ask(uid, question, asked, mode, signal),
    [uid, question],
  );
  return (
    <AiAskPanel
      scope="question"
      uid={uid}
      cacheKey={replyCacheKey("question", question.id)}
      destination={destination}
      defaultQuestion={defaultQuestionFor(question.answer)}
      shortcuts={shortcuts(question.answer)}
      placeholder="例如：為什麼不是（B）？"
      unitLabel="題"
      request={request}
      busy={busy}
      full={full}
      quotaError={quotaError}
      max={max}
      save={save}
    />
  );
}
