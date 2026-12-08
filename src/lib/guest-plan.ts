"use client";

import { useSyncExternalStore } from "react";
import { todayTaipeiIso } from "@/data/exam-calendar";
import {
  DEFAULT_NATIONAL_PLAN_TITLE,
  MAX_ACTIVE_SCHOOL_PLANS,
  MAX_SCHOOL_PLAN_TITLE_LEN,
  createStableGuestPlanId,
  isExamDatePast,
  isValidIsoDate,
  normalizeNationalScope,
  normalizeSchoolScope,
  parseGuestArchivedNationalPlansPayload,
  parseGuestPlanPayloadWithMeta,
  parseGuestSchoolPlansPayloadWithMeta,
  sortArchivedPlans,
  type NationalPlan,
  type NationalPlanScope,
  type SchoolPlan,
  type SchoolPlanScope,
  type UserPlan,
} from "./plans";

export const GUEST_PLAN_STORAGE_KEY = "guest-plan:v1";
export const GUEST_ARCHIVED_NATIONAL_PLANS_STORAGE_KEY = "guest-archived-national-plans:v1";
export const GUEST_SCHOOL_PLANS_STORAGE_KEY = "guest-school-plans:v1";
export const ENDED_PROMPT_STORAGE_KEY = "plan:ended-prompt:v1";
const MAX_ENDED_PROMPT_KEYS = 20;

const EMPTY_ARCHIVED_NATIONAL_PLANS: NationalPlan[] = [];
const EMPTY_SCHOOL_PLANS: SchoolPlan[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined = undefined;
let cachedPlan: UserPlan | null = null;

const archivedNationalListeners = new Set<() => void>();
let cachedArchivedNationalRaw: string | null | undefined = undefined;
let cachedArchivedNationalPlans: NationalPlan[] = EMPTY_ARCHIVED_NATIONAL_PLANS;

const schoolListeners = new Set<() => void>();
let cachedSchoolRaw: string | null | undefined = undefined;
let cachedSchoolPlans: SchoolPlan[] = EMPTY_SCHOOL_PLANS;

function notify() {
  listeners.forEach((l) => l());
}

function notifyArchivedNational() {
  archivedNationalListeners.forEach((l) => l());
}

function notifySchool() {
  schoolListeners.forEach((l) => l());
}

/** 讀取本機暫存的未登入國考目標（SSR／無痕不可寫／格式損毀時回 null；舊資料缺少 ID 時補上並寫回） */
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
    const { plan, needsIdBackfill } = parseGuestPlanPayloadWithMeta(JSON.parse(raw));
    cachedPlan = plan;
    if (plan && needsIdBackfill) {
      const serialized = JSON.stringify(plan);
      cachedRaw = serialized;
      try {
        window.localStorage.setItem(GUEST_PLAN_STORAGE_KEY, serialized);
      } catch {
        // 儲存空間受限時維持本次記憶體結果
      }
    }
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
  const id = prev?.id ?? createStableGuestPlanId("local-national");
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

// ===== A-6：未登入已封存國考目標清單（localStorage，可重新啟用與刪除） =====

function writeGuestArchivedNationalPlans(list: NationalPlan[]): void {
  const sorted = sortArchivedPlans(list);
  const serialized = JSON.stringify(sorted);
  cachedArchivedNationalRaw = serialized;
  cachedArchivedNationalPlans = sorted;
  try {
    if (sorted.length === 0) {
      window.localStorage.removeItem(GUEST_ARCHIVED_NATIONAL_PLANS_STORAGE_KEY);
      cachedArchivedNationalRaw = null;
      cachedArchivedNationalPlans = EMPTY_ARCHIVED_NATIONAL_PLANS;
    } else {
      window.localStorage.setItem(GUEST_ARCHIVED_NATIONAL_PLANS_STORAGE_KEY, serialized);
    }
  } catch {
    // 無痕或儲存空間受限時仍維持記憶體內狀態
  }
  notifyArchivedNational();
}

/** 讀取本機暫存的已封存國考目標清單（依考試日期新到舊） */
export function readGuestArchivedNationalPlans(): NationalPlan[] {
  if (typeof window === "undefined") return EMPTY_ARCHIVED_NATIONAL_PLANS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(GUEST_ARCHIVED_NATIONAL_PLANS_STORAGE_KEY);
  } catch {
    return EMPTY_ARCHIVED_NATIONAL_PLANS;
  }
  if (raw === cachedArchivedNationalRaw) return cachedArchivedNationalPlans;
  cachedArchivedNationalRaw = raw;
  if (!raw) {
    cachedArchivedNationalPlans = EMPTY_ARCHIVED_NATIONAL_PLANS;
    return EMPTY_ARCHIVED_NATIONAL_PLANS;
  }
  try {
    const parsed = parseGuestArchivedNationalPlansPayload(JSON.parse(raw));
    cachedArchivedNationalPlans = parsed.length > 0 ? parsed : EMPTY_ARCHIVED_NATIONAL_PLANS;
  } catch {
    cachedArchivedNationalPlans = EMPTY_ARCHIVED_NATIONAL_PLANS;
  }
  return cachedArchivedNationalPlans;
}

/** 將目前進行中的本機國考目標封存並移入已封存清單 */
export function archiveGuestPlan(): NationalPlan | null {
  const active = readGuestPlan();
  if (!active) return null;
  const archived: NationalPlan = {
    ...active,
    status: "archived",
    updatedAt: new Date().toISOString(),
  };
  const rest = readGuestArchivedNationalPlans().filter((p) => p.id !== archived.id);
  writeGuestArchivedNationalPlans([archived, ...rest]);
  clearGuestPlan();
  return archived;
}

export type ReactivateGuestNationalPlanResult =
  | { ok: true; plan: NationalPlan }
  | { ok: false; code: "active_exists" | "invalid"; reason: string };

/** 重新啟用一筆已封存的本機國考目標（若已有進行中目標則擋下） */
export function reactivateGuestNationalPlan(planId: string): ReactivateGuestNationalPlanResult {
  if (readGuestPlan() !== null) {
    return {
      ok: false,
      code: "active_exists",
      reason: "目前已有進行中的國考目標，請先封存目前的國考目標再重新啟用",
    };
  }
  const archived = readGuestArchivedNationalPlans();
  const target = archived.find((p) => p.id === planId);
  if (!target) {
    return { ok: false, code: "invalid", reason: "找不到這筆已封存的國考目標" };
  }
  const nowIso = new Date().toISOString();
  const reactivated: NationalPlan = {
    ...target,
    status: "active",
    updatedAt: nowIso,
  };
  const serialized = JSON.stringify(reactivated);
  cachedRaw = serialized;
  cachedPlan = reactivated;
  try {
    window.localStorage.setItem(GUEST_PLAN_STORAGE_KEY, serialized);
  } catch {
    // 忽略儲存限制
  }
  notify();
  writeGuestArchivedNationalPlans(archived.filter((p) => p.id !== planId));
  return { ok: true, plan: reactivated };
}

/** 刪除單筆本機國考目標（進行中或已封存皆可刪） */
export function deleteGuestNationalPlan(planId: string): void {
  const active = readGuestPlan();
  if (active && active.id === planId) {
    clearGuestPlan();
  }
  const archived = readGuestArchivedNationalPlans();
  const next = archived.filter((p) => p.id !== planId);
  if (next.length !== archived.length) {
    writeGuestArchivedNationalPlans(next);
  }
}

/** 清除所有本機暫存的已封存國考目標（刪除資料時呼叫） */
export function clearGuestArchivedNationalPlans(): void {
  cachedArchivedNationalRaw = null;
  cachedArchivedNationalPlans = EMPTY_ARCHIVED_NATIONAL_PLANS;
  try {
    window.localStorage.removeItem(GUEST_ARCHIVED_NATIONAL_PLANS_STORAGE_KEY);
  } catch {
    // 忽略儲存限制
  }
  notifyArchivedNational();
}

function subscribeArchivedNational(listener: () => void) {
  archivedNationalListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== GUEST_ARCHIVED_NATIONAL_PLANS_STORAGE_KEY) return;
    cachedArchivedNationalRaw = undefined;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    archivedNationalListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 訂閱本機暫存的已封存國考目標清單（支援跨分頁同步，SSR 回空陣列） */
export function useGuestArchivedNationalPlans(): NationalPlan[] {
  return useSyncExternalStore(
    subscribeArchivedNational,
    readGuestArchivedNationalPlans,
    () => EMPTY_ARCHIVED_NATIONAL_PLANS,
  );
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

// ===== 未登入學校考試目標（localStorage，支援多筆、過期自動歸類已結束、上限 12 筆）=====

function writeGuestSchoolPlans(list: SchoolPlan[]): void {
  const serialized = JSON.stringify(list);
  cachedSchoolRaw = serialized;
  cachedSchoolPlans = list;
  try {
    if (list.length === 0) {
      window.localStorage.removeItem(GUEST_SCHOOL_PLANS_STORAGE_KEY);
      cachedSchoolRaw = null;
      cachedSchoolPlans = EMPTY_SCHOOL_PLANS;
    } else {
      window.localStorage.setItem(GUEST_SCHOOL_PLANS_STORAGE_KEY, serialized);
    }
  } catch {
    // 無痕或儲存空間受限時仍維持記憶體內狀態
  }
  notifySchool();
}

/** 讀取本機暫存的未登入學校考試清單（含進行中與已結束；舊資料缺少 ID 時自動補寫穩定 ID） */
export function readGuestSchoolPlans(): SchoolPlan[] {
  if (typeof window === "undefined") return EMPTY_SCHOOL_PLANS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(GUEST_SCHOOL_PLANS_STORAGE_KEY);
  } catch {
    return EMPTY_SCHOOL_PLANS;
  }
  if (raw === cachedSchoolRaw) return cachedSchoolPlans;
  cachedSchoolRaw = raw;
  if (!raw) {
    cachedSchoolPlans = EMPTY_SCHOOL_PLANS;
    return EMPTY_SCHOOL_PLANS;
  }
  try {
    const { plans, needsIdBackfill } = parseGuestSchoolPlansPayloadWithMeta(JSON.parse(raw));
    cachedSchoolPlans = plans.length > 0 ? plans : EMPTY_SCHOOL_PLANS;
    if (plans.length > 0 && needsIdBackfill) {
      const serialized = JSON.stringify(plans);
      cachedSchoolRaw = serialized;
      try {
        window.localStorage.setItem(GUEST_SCHOOL_PLANS_STORAGE_KEY, serialized);
      } catch {
        // 儲存空間受限時維持本次記憶體結果
      }
    }
  } catch {
    cachedSchoolPlans = EMPTY_SCHOOL_PLANS;
  }
  return cachedSchoolPlans;
}

export type SaveGuestSchoolPlanResult =
  | { ok: true; plan: SchoolPlan }
  | { ok: false; code: "invalid" | "limit"; reason: string };

/** 建立或修改本機暫存的學校考試目標（與 server action 採用相同規則與上限 12 筆） */
export function saveGuestSchoolPlan(
  input: {
    planId?: string | null;
    title: string;
    examDate: string;
    scope: SchoolPlanScope;
  },
  todayIso: string = todayTaipeiIso(),
): SaveGuestSchoolPlanResult {
  const title = input.title.trim().slice(0, MAX_SCHOOL_PLAN_TITLE_LEN);
  if (!title) {
    return { ok: false, code: "invalid", reason: "請填寫考試名稱" };
  }
  const examDate = input.examDate.trim();
  if (!isValidIsoDate(examDate)) {
    return { ok: false, code: "invalid", reason: "請選擇正確的考試日期" };
  }
  const scope = normalizeSchoolScope(input.scope);
  if (!scope.subjectId) {
    return { ok: false, code: "invalid", reason: "請選擇科目" };
  }
  if (scope.chapterIds.length === 0) {
    return { ok: false, code: "invalid", reason: "請至少選擇一個章節" };
  }

  // 先把本機已過期的進行中學校考試自動轉成 archived（不計入 12 筆進行中上限）
  const current = readGuestSchoolPlans().map((p) =>
    p.status === "active" && isExamDatePast(p.examDate, todayIso)
      ? { ...p, status: "archived" as const }
      : p,
  );

  const nextStatus = isExamDatePast(examDate, todayIso) ? ("archived" as const) : ("active" as const);
  const nowIso = new Date().toISOString();
  const targetId = input.planId?.trim() || null;

  if (targetId) {
    const idx = current.findIndex((p) => p.id === targetId);
    if (idx === -1) {
      return { ok: false, code: "invalid", reason: "找不到這場學校考試，請重新整理後再試" };
    }
    const existing = current[idx];
    // 若由已結束改為未來日期重新啟用，一樣要檢查進行中上限
    if (existing.status !== "active" && nextStatus === "active") {
      const activeCount = current.filter((p) => p.status === "active").length;
      if (activeCount >= MAX_ACTIVE_SCHOOL_PLANS) {
        return {
          ok: false,
          code: "limit",
          reason: `進行中的學校考試最多 ${MAX_ACTIVE_SCHOOL_PLANS} 場，請先刪除其他場次再啟用`,
        };
      }
    }
    const updated: SchoolPlan = {
      ...existing,
      title,
      examDate,
      scope,
      status: nextStatus,
      updatedAt: nowIso,
    };
    const nextList = [...current];
    nextList[idx] = updated;
    writeGuestSchoolPlans(nextList);
    return { ok: true, plan: updated };
  }

  if (nextStatus === "active") {
    const activeCount = current.filter((p) => p.status === "active").length;
    if (activeCount >= MAX_ACTIVE_SCHOOL_PLANS) {
      return {
        ok: false,
        code: "limit",
        reason: `進行中的學校考試最多 ${MAX_ACTIVE_SCHOOL_PLANS} 場，請先刪除不需要的場次再新增`,
      };
    }
  }

  const created: SchoolPlan = {
    id: createStableGuestPlanId("local-school"),
    kind: "school",
    title,
    examDate,
    scope,
    status: nextStatus,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  writeGuestSchoolPlans([...current, created]);
  return { ok: true, plan: created };
}

/** 刪除單筆本機學校考試目標 */
export function deleteGuestSchoolPlan(planId: string): void {
  const current = readGuestSchoolPlans();
  const next = current.filter((p) => p.id !== planId);
  if (next.length === current.length) return;
  writeGuestSchoolPlans(next);
}

/** 依指定 ID 批次移除本機學校考試目標（僅移除已匯入或重複項目，未匯入項目完整保留） */
export function removeGuestSchoolPlansByIds(planIds: readonly string[]): void {
  if (planIds.length === 0) return;
  const removeSet = new Set(planIds);
  const current = readGuestSchoolPlans();
  const next = current.filter((p) => !removeSet.has(p.id));
  if (next.length === current.length) return;
  writeGuestSchoolPlans(next);
}

/** 考試日過後靜默將本機學校考試移至已結束（archived），不詢問；回傳是否有異動 */
export function archiveExpiredGuestSchoolPlans(todayIso: string = todayTaipeiIso()): boolean {
  const current = readGuestSchoolPlans();
  let changed = false;
  const nowIso = new Date().toISOString();
  const next = current.map((p) => {
    if (p.status === "active" && isExamDatePast(p.examDate, todayIso)) {
      changed = true;
      return { ...p, status: "archived" as const, updatedAt: nowIso };
    }
    return p;
  });
  if (changed) writeGuestSchoolPlans(next);
  return changed;
}

/** 清除所有本機暫存的學校考試目標（登入同步完成、刪除資料時呼叫） */
export function clearGuestSchoolPlans(): void {
  cachedSchoolRaw = null;
  cachedSchoolPlans = EMPTY_SCHOOL_PLANS;
  try {
    window.localStorage.removeItem(GUEST_SCHOOL_PLANS_STORAGE_KEY);
  } catch {
    // 忽略儲存限制
  }
  notifySchool();
}

function subscribeSchool(listener: () => void) {
  schoolListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== GUEST_SCHOOL_PLANS_STORAGE_KEY) return;
    cachedSchoolRaw = undefined;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    schoolListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 訂閱本機暫存的未登入學校考試清單（支援跨分頁同步，SSR 回空陣列） */
export function useGuestSchoolPlans(): SchoolPlan[] {
  return useSyncExternalStore(subscribeSchool, readGuestSchoolPlans, () => EMPTY_SCHOOL_PLANS);
}
