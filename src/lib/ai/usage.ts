import { DEFAULT_BUDGET, type Mode } from "./config";

export const MAX_BUDGET = 1_000_000;
export const MAX_MICRO = 100_000_000; // 單題最多 NT$100
export type Usage = {
  month: string;
  mode: Mode;
  budget: number;
  fast: number;
  careful: number;
  micro: number;
  notified: number;
};
export type Preference = { kind: "mode"; mode: Mode } | { kind: "budget"; budget: number };
export type Increment = { kind: "add"; id: string; mode: Mode; micro: number; retry?: boolean };
export type Change = Preference | Increment | { kind: "import"; id: string; data: Usage };

export function month(now = Date.now()) {
  return new Date(now + 8 * 3600000).toISOString().slice(0, 7);
}

export function validBudget(value: number) {
  return Number.isSafeInteger(value) && value > 0 && value <= MAX_BUDGET;
}

export const legacyKey = (uid: string) => "ai:usage:v1:" + uid;
export const importKey = (uid: string) => "ai:import:v1:" + uid;
export const pendingPrefix = (uid: string) => "ai:pending:v1:" + uid + ":";

// 只挑出舊版數字與模式，月份交給伺服器比對。
export function legacyUsage(raw: string): Usage | null {
  try {
    const data = JSON.parse(raw);
    if (typeof data?.month !== "string" || !/^\d{4}-\d{2}$/.test(data.month)) return null;
    const count = (n: number) => Number.isSafeInteger(n) && n >= 0 ? n : 0;
    return {
      month: data.month,
      mode: data.mode === "careful" ? "careful" : "fast",
      budget: validBudget(data.budget) ? data.budget : DEFAULT_BUDGET,
      fast: count(data.fast),
      careful: count(data.careful),
      micro: count(data.micro),
      notified: [80, 100].includes(data.notified) ? data.notified : 0,
    };
  } catch {
    return null;
  }
}

export function pendingKeys(uid: string) {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(pendingPrefix(uid))) keys.push(key);
  }
  return keys;
}

export function clearUsage(uid: string) {
  try {
    localStorage.removeItem(legacyKey(uid));
    localStorage.removeItem(importKey(uid));
    for (const key of pendingKeys(uid)) localStorage.removeItem(key);
  } catch {
    /* 停用儲存 */
  }
}
