"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_NATIONAL_PLAN_TITLE,
  normalizeNationalScope,
  parseGuestPlanPayload,
  type NationalPlanScope,
  type UserPlan,
} from "./plans";

export const GUEST_PLAN_STORAGE_KEY = "guest-plan:v1";
export const ENDED_PROMPT_STORAGE_KEY = "plan:ended-prompt:v1";
const MAX_ENDED_PROMPT_KEYS = 20;

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined = undefined;
let cachedPlan: UserPlan | null = null;

function notify() {
  listeners.forEach((l) => l());
}

/** 讀取本機暫存的未登入國考目標（SSR／無痕不可寫／格式損毀時回 null） */
export function readGuestPlan(): UserPlan | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(GUEST_PLAN_STORAGE_KEY);
  } catch {
    return null;
  }
  if (raw === cachedRaw) return cachedPlan;
  cachedRaw = raw;
  if (!raw) {
    cachedPlan = null;
    return null;
  }
  try {
    cachedPlan = parseGuestPlanPayload(JSON.parse(raw));
  } catch {
    cachedPlan = null;
  }
  return cachedPlan;
}

/** 寫入（建立或修改）本機暫存的未登入國考目標 */
export function saveGuestPlan(input: {
  examDate: string;
  scope: NationalPlanScope;
}): UserPlan {
  const prev = readGuestPlan();
  const nowIso = new Date().toISOString();
  const id =
    prev?.id ?? `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const next: UserPlan = {
    id,
    kind: "national",
    title: DEFAULT_NATIONAL_PLAN_TITLE,
    examDate: input.examDate.trim(),
    scope: normalizeNationalScope(input.scope),
    status: "active",
    createdAt: prev?.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedPlan = next;
  try {
    window.localStorage.setItem(GUEST_PLAN_STORAGE_KEY, serialized);
  } catch {
    // 無痕或儲存空間受限時仍維持本次瀏覽記憶體內狀態
  }
  notify();
  return next;
}

/** 清除本機暫存的未登入國考目標（封存、登入同步完成、刪除資料時呼叫） */
export function clearGuestPlan(): void {
  cachedRaw = null;
  cachedPlan = null;
  try {
    window.localStorage.removeItem(GUEST_PLAN_STORAGE_KEY);
  } catch {
    // 忽略儲存限制
  }
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== GUEST_PLAN_STORAGE_KEY) return;
    cachedRaw = undefined;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 訂閱本機暫存的未登入國考目標（支援跨分頁同步，SSR 回 null） */
export function useGuestPlan(): UserPlan | null {
  return useSyncExternalStore(subscribe, readGuestPlan, () => null);
}

// ===== 「考完了嗎？」已詢問紀錄（同一個目標只問一次，記在 localStorage） =====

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
