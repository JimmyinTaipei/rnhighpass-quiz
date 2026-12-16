"use client";

import { replyCacheKey } from "@/lib/ai/draft-cache";
import { ask, askPrompt } from "@/lib/ai/gemini";
import { defaultKbQuestionFor, kbPrompt, kbShortcuts, MAX_SECTION_CHARS, truncateCodePoints, type KbPromptInput } from "@/lib/ai/kb-prompt";
import { defaultQuestionFor, shortcuts } from "@/lib/ai/prompt";
import { serializeNote } from "@/lib/notes/format";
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

  const truncated = input.kind === "kb_section" && truncateCodePoints(input.sectionText, MAX_SECTION_CHARS).truncated;
  const table = input.kind === "table";
  const selection = input.kind === "kb_selection" ? input.selection : undefined;
  const detail = input.kind === "kb_selection" ? input.context + "\n" + input.selection : undefined;
  return (
    <AiAskPanel
      {...panel}
      scope={table ? "table" : "kb"}
      cacheKey={replyCacheKey(input.kind, panel.destination.target, detail)}
      defaultQuestion={defaultKbQuestionFor(input.kind)}
      shortcuts={kbShortcuts(input.kind)}
      title={table ? "問 AI・整張表格" : selection ? "問 AI・選取原文" : "問 AI・這個段落"}
      contextPreview={selection ? (
        <div className="space-y-2">
          <blockquote className="max-h-32 overflow-y-auto rounded-btn bg-inset p-3 wrap-anywhere">{selection}</blockquote>
          <p className="text-meta text-ink-muted">附上同段前後文（最多 1,500 字）與篇名、段落標題</p>
        </div>
      ) : (
        <p className="text-meta text-ink-muted">
          {table
            ? "提供表格標題、來源篇名、整表內容（最多 3,500 字）和你的問題"
            : "提供篇名、段落標題、這段原文（含子段落，最多 3,000 字）和你的問題"}
          {truncated && <strong className="block">段落已截斷，只送出前 3,000 字</strong>}
        </p>
      )}
      unitLabel="次"
      formatHeader={selection ? question =>
        serializeNote([{ prefix: "> ", runs: [{ text: selection }] }]) + "\n\n**問：**" + question + "\n\n" : undefined}
      request={(asked, mode, signal) => askPrompt(panel.uid, kbPrompt(input, asked, mode), mode, signal,
        process.env.NODE_ENV === "development" ? {
          mockAnswer: table
            ? "這是整表測試回答。先確認各欄的比較項目，再逐列整理差異。"
            : "這是知識庫測試回答。先找出原文中的關鍵詞，再用自己的話整理重點。",
        } : undefined,
      )}
    />
  );
}
