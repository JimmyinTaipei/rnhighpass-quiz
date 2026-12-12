import { DEFAULT_BUDGET, type Mode } from "./config";

const name = (uid: string) => "ai:usage:v1:" + uid;
const event = "ai:usage-changed";
export function month(now = Date.now()) {
  return new Date(now + 8 * 3600000).toISOString().slice(0, 7);
}
export function snapshot(uid: string) {
  try {
    return localStorage.getItem(name(uid)) ?? "";
  } catch {
    return "";
  }
}
export function subscribeUsage(refresh: () => void) {
  window.addEventListener(event, refresh);
  window.addEventListener("storage", refresh);
  return () => {
    window.removeEventListener(event, refresh);
    window.removeEventListener("storage", refresh);
  };
}
export function summary(raw: string, current = month()) {
  const empty = {
    month: current,
    mode: "fast" as Mode,
    budget: DEFAULT_BUDGET,
    fast: 0,
    careful: 0,
    micro: 0,
    notified: 0,
  };
  if (!raw) return empty;
  try {
    const data = JSON.parse(raw);
    if (data.mode === "careful") empty.mode = "careful";
    if (Number.isSafeInteger(data.budget) && data.budget > 0) empty.budget = data.budget;
    if (data.month === current) {
      for (const k of ["fast", "careful", "micro", "notified"] as const)
        if (Number.isSafeInteger(data[k]) && data[k] >= 0) empty[k] = data[k];
    }
  } catch {
    /* 使用預設 */
  }
  return empty;
}
type Update = { budget: number } | { mode: Mode } | { used: Mode; micro: number };
export function updateUsage(uid: string, change: Update) {
  const data = summary(snapshot(uid));
  if ("used" in change) {
    data[change.used]++;
    data.micro += change.micro;
  } else Object.assign(data, change);
  const warnings = [80, 100].filter((p) => p > data.notified && data.micro >= data.budget * 10000 * p);
  if (warnings.length) data.notified = warnings[warnings.length - 1];
  try {
    localStorage.setItem(name(uid), JSON.stringify(data));
    window.dispatchEvent(new Event(event));
    return warnings.length ? "本月估價已達預算的 " + warnings.join("、") + "%，仍可繼續提問" : "";
  } catch {
    return "無法儲存本機設定或用量，請確認瀏覽器允許儲存資料";
  }
}
export function clearUsage(uid: string) {
  try {
    localStorage.removeItem(name(uid));
    window.dispatchEvent(new Event(event));
  } catch {
    /* 停用儲存 */
  }
}
