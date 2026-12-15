import { AI_MODELS, GEMINI_ORIGIN, microTwd, type Mode } from "./config";
import { readKey } from "./key-store";
import { prompt } from "./prompt";
import type { GeminiPromptPayload } from "./kb-prompt";
import type { Question } from "../types";

type ResponseBody = {
  promptFeedback?: { blockReason?: string };
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  usageMetadata?: {
    promptTokenCount: number;
    candidatesTokenCount?: number;
    thoughtsTokenCount?: number;
    totalTokenCount?: number;
  };
};
export type Result = { answer?: string; error?: string; micro?: number; simulated?: boolean };
export function parseReply(mode: Mode, data: ResponseBody): Result {
  const u = data.usageMetadata;
  const output =
    u &&
    (u.totalTokenCount !== undefined
      ? u.totalTokenCount - u.promptTokenCount
      : (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0));
  const micro =
    u &&
    output !== undefined &&
    Number.isSafeInteger(output) &&
    output >= 0 &&
    Number.isSafeInteger(u.promptTokenCount) &&
    u.promptTokenCount >= 0
      ? microTwd(mode, u.promptTokenCount, output)
      : undefined;
  const candidate = data.candidates?.[0];
  if (data.promptFeedback?.blockReason === "SAFETY" || candidate?.finishReason === "SAFETY") {
    return { micro, error: "這次問答觸發 Google 安全過濾，請參考原詳解或教材" };
  }
  const truncated = candidate?.finishReason === "MAX_TOKENS";
  const body =
    candidate?.content?.parts
      ?.filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text)
      .join("")
      .trim() || "";
  if (!body)
    return {
      micro,
      error: truncated ? "已達輸出上限，還沒有產生回答，Google 仍可能計費" : "沒有取得回答，請調整問題後再試",
    };
  const limit = AI_MODELS[mode].maxAnswerChars;
  const chars = Array.from(body);
  return {
    micro,
    answer: chars.slice(0, limit).join("") + (truncated || chars.length > limit ? "\n（回答過長已截斷）" : ""),
  };
}

function failure(status: number): Result {
  if (status === 400 || status === 401) return { error: "金鑰無效或請求有誤，請到設定頁確認金鑰" };
  if (status === 403) return { error: "無法使用此模型，請確認金鑰的網址限制、使用權限與付費設定" };
  if (status === 429) return { error: "額度已用完或提問太頻繁，請稍後再試" };
  return { error: "Google 暫時無法回答，請稍後再試" };
}

export const AI_TIMEOUT_SECONDS = { fast: 60, careful: 180 } as const;
let pending = false;
let mockCount = 0;
const DEFAULT_MOCK_ANSWER =
  "先看題幹要求的**判斷條件**，再比較各選項。\n### 比較方式\n- 找出題目中的關鍵詞\n- 逐一核對選項是否符合條件\n這是測試回答，請以考選部公布的答案為準。";

export type AskPromptOptions = {
  mockAnswer?: string;
  busyError?: string;
};

export async function askPrompt(
  uid: string,
  payload: GeminiPromptPayload,
  mode: Mode,
  cancel: AbortSignal,
  options?: AskPromptOptions,
): Promise<Result> {
  if (pending) return { error: options?.busyError ?? "請等上一個提問完成，或先取消提問" };
  const key = readKey(uid);
  if (!key) return { error: "請先到設定頁儲存金鑰" };
  const controller = new AbortController();
  const { signal } = controller;
  const abort = () => controller.abort();
  const timeout = new DOMException("Timeout", "TimeoutError");
  const timer = setTimeout(() => controller.abort(timeout), AI_TIMEOUT_SECONDS[mode] * 1000);
  pending = true;
  try {
    if (cancel.aborted) abort();
    signal.throwIfAborted();
    cancel.addEventListener("abort", abort, { once: true });
    if (
      process.env.NODE_ENV === "development" &&
      typeof location !== "undefined" &&
      new URLSearchParams(location.search).get("aimock") === "1"
    ) {
      await new Promise<void>((resolve, reject) => {
        const delay = Number(new URLSearchParams(location.search).get("aidelay"));
        const timer = setTimeout(resolve, delay > 0 ? Math.min(delay, 200_000) : 500);
        signal.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            reject();
          },
          { once: true },
        );
      });
      const n = mockCount++ % 3;
      if (n === 2) return failure(429);
      const reply = parseReply(mode, {
        candidates: [
          {
            finishReason: n === 1 ? "MAX_TOKENS" : "STOP",
            content: {
              parts: [
                {
                  text: (options?.mockAnswer ?? DEFAULT_MOCK_ANSWER) +
                    "\n\n公式示例：$TXA_2$、$PGI_2$、$Ca^{2+}$、$PaCO_2$、$\\frac{1}{2}$\n$$K^+ > 5.5$$",
                },
              ],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 1500,
          candidatesTokenCount: 700,
          thoughtsTokenCount: AI_MODELS[mode].estimatedThoughts,
        },
      });
      return { ...reply, simulated: true };
    }
    const { systemInstruction, contents } = payload;
    const { id, maxOutputTokens, thinkingLevel } = AI_MODELS[mode];
    const response = await fetch(GEMINI_ORIGIN + "/v1beta/models/" + id + ":generateContent", {
      method: "POST",
      signal,
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction,
        contents,
        generationConfig: { maxOutputTokens, thinkingConfig: { thinkingLevel } },
      }),
    });
    if (!response.ok) return failure(response.status);
    return parseReply(mode, await response.json());
  } catch {
    if (signal.reason === timeout) return { error: "提問逾時，原請求可能已計費，系統不會自動重送" };
    return { error: signal.aborted ? "已取消提問，Google 仍可能計費" : "連線中斷，請確認網路後再試" };
  } finally {
    pending = false;
    clearTimeout(timer);
    cancel.removeEventListener("abort", abort);
  }
}

export async function ask(
  uid: string,
  q: Question,
  text: string,
  mode: Mode,
  signal: AbortSignal,
): Promise<Result> {
  return askPrompt(uid, prompt(q, text, mode), mode, signal, {
    busyError: "請等上一題回答完成，或先取消提問",
  });
}
