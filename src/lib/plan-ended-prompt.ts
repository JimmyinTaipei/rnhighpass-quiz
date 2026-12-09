// 「考完了嗎？」已詢問紀錄（同一個目標只問一次，記在這台裝置的 localStorage；屬裝置偏好）

export const ENDED_PROMPT_STORAGE_KEY = "plan:ended-prompt:v1";
const MAX_ENDED_PROMPT_KEYS = 20;

function readEndedPromptKeys(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ENDED_PROMPT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string" && item.length > 0)
      : [];
  } catch {
    return [];
  }
}

export function hasEndedPromptBeenAsked(key: string): boolean {
  return readEndedPromptKeys().includes(key);
}

export function markEndedPromptAsked(key: string): void {
  if (typeof window === "undefined") return;
  const list = readEndedPromptKeys().filter((k) => k !== key);
  list.push(key);
  const trimmed = list.slice(-MAX_ENDED_PROMPT_KEYS);
  try {
    window.localStorage.setItem(ENDED_PROMPT_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // 忽略儲存限制
  }
}

export function clearEndedPromptHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ENDED_PROMPT_STORAGE_KEY);
  } catch {
    // 忽略儲存限制
  }
}
