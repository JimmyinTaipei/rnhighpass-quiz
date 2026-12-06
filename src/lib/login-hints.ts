/**
 * 未登入時的登入提示計數（H-4 / N3）：
 * - 只在兩個時機出現：做完一組題（結果頁）、第一次答錯（解析下方一行）
 * - 同一台裝置每種提示最多出現 3 次（localStorage 計數）
 */

const STORAGE_KEY = "login_hints:v1";

export const LOGIN_HINT_MAX_SHOWS = 3;

export type LoginHintKind = "result" | "wrong";

export const LOGIN_HINT_COPY: Record<LoginHintKind, string> = {
  result: "登入後會記住錯題，之後可以在錯題管理複習",
  wrong: "登入後會記住這題，之後可以在錯題管理複習",
};

interface HintCounts {
  result: number;
  wrong: number;
}

const claimedWrongScopes = new Set<string>();

function readCounts(): HintCounts | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return { result: 0, wrong: 0 };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { result: 0, wrong: 0 };
    }
    const obj = parsed as Record<string, unknown>;
    const toCount = (v: unknown) =>
      typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0;
    return {
      result: toCount(obj.result),
      wrong: toCount(obj.wrong),
    };
  } catch {
    return { result: 0, wrong: 0 };
  }
}

function writeCounts(counts: HintCounts): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(counts));
    return true;
  } catch {
    return false;
  }
}

export interface ClaimLoginHintOptions {
  /** ViewerProvider 是否已完成第一次 /api/me 讀取；未完成（false）時不顯示也不消耗額度 */
  ready?: boolean;
}

/**
 * 嘗試消耗一次指定類型的登入提示額度（最多 3 次）。
 * 回傳 true 表示這次應該顯示，並已將計數 +1 寫入 localStorage。
 */
export function claimLoginHint(kind: LoginHintKind, options?: ClaimLoginHintOptions): boolean {
  if (options?.ready === false) return false;
  const counts = readCounts();
  if (!counts) return false;
  if (counts[kind] >= LOGIN_HINT_MAX_SHOWS) return false;
  const next: HintCounts = {
    ...counts,
    [kind]: counts[kind] + 1,
  };
  return writeCounts(next);
}

/**
 * 在同一個頁面範圍（scopeKey）內，只對第一次答錯嘗試消耗一次 "wrong" 提示額度。
 * 避免使用者在同一頁連錯多題時重複顯示或一次耗盡 3 次額度。
 */
export function claimFirstWrongHintForScope(scopeKey: string, options?: ClaimLoginHintOptions): boolean {
  if (options?.ready === false) return false;
  if (claimedWrongScopes.has(scopeKey)) return false;
  claimedWrongScopes.add(scopeKey);
  return claimLoginHint("wrong", options);
}
