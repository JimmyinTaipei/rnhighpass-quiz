"use client";

import { replyCacheKey } from "@/lib/ai/draft-cache";
import { ask, askPrompt } from "@/lib/ai/gemini";
import { defaultKbQuestionFor, kbPrompt, kbShortcuts, type KbPromptInput } from "@/lib/ai/kb-prompt";
import { defaultQuestionFor, shortcuts } from "@/lib/ai/prompt";
import type { Question } from "@/lib/types";
import { AiAskPanel, type AiAskPanelProps } from "./AiAskPanel";

type Props = Pick<AiAskPanelProps, "uid" | "destination" | "busy" | "full" | "quotaError" | "max" | "save"> &
  ({ question: Question; input?: never } | { input: KbPromptInput; question?: never });

export function AskAI({ question, input, ...panel }: Props) {
  if (question) {
    return (
      <AiAskPanel
        {...panel}
        scope="question"
        cacheKey={replyCacheKey("question", question.id)}
        defaultQuestion={defaultQuestionFor(question.answer)}
        shortcuts={shortcuts(question.answer)}
        placeholder="例如：為什麼不是（B）？"
        request={(asked, mode, signal) => ask(panel.uid, question, asked, mode, signal)}
      />
    );
  }

  const table = input.kind === "table";
  return (
    <AiAskPanel
      {...panel}
      scope={table ? "table" : "kb"}
      cacheKey={replyCacheKey(input.kind, panel.destination.target)}
      defaultQuestion={defaultKbQuestionFor(input.kind)}
      shortcuts={kbShortcuts(input.kind)}
      title={table ? "問 AI・整張表格" : "問 AI・這個段落"}
      contextPreview={
        <p className="text-meta text-ink-muted">
          {table
            ? "提供表格標題、來源篇名、整表內容（最多 3,500 字）和你的問題"
            : "只提供文章與段落標題、這段原文（最多 3,000 字）和你的問題"}
        </p>
      }
      unitLabel="次"
      request={(asked, mode, signal) => askPrompt(panel.uid, kbPrompt(input, asked, mode), mode, signal)}
    />
  );
}
