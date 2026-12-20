"use client";

import { useMemo, useSyncExternalStore } from "react";

/**
 * 「上次讀到哪裡」。
 *
 * 目前存 localStorage。主站其他地方刻意不用 localStorage(見 ViewControls 的
 * 註解——狀態放 URL 才能 SSR、能分享)，但閱讀位置是「使用者私有、不該出現在
 * 分享連結裡」的東西，性質不同。
 *
 * 所有讀寫都收在這個檔，介面就是之後搬到帳號時的形狀。要搬的時候只改這裡 +
 * 新增一張 user_reading_position(user_id, subject_id, chapter_id, topic_id)
 * 表(一 user 一 subject 一列、upsert，RLS 同 user_paper_state)。
 *
 * 另有一條零 schema 改動的 fallback：登入者可以用 user_paper_state 最後作答日
 * answered_at -> question.topic_id -> chapter 推出位置。本次未實作。
 *
 * 讀取一律透過 useReadingStore(useSyncExternalStore)：它有 server snapshot，
 * SSR 拿到的是空 store，所以首次 client render 與伺服器輸出一致，不會
 * hydration mismatch，也不需要在 effect 裡 setState。
 */

const KEY = "reading:position";

export interface ReadingPosition {
  subjectId: string;
  chapterId: number;
  /** 章節內的節點。階段 1 先不寫入，等 scrollspy 接上。 */
  topicId?: number;
  sectionKey?: string;
  readingItemId?: string;
  version?: number;
  query?: string;
  /** 顯示用，例如「內外 Ch09 呼吸系統疾病」，避免「繼續上次」還要再查一次 DB */
  label: string;
  /** 最後閱讀時間（epoch ms）；舊版無此欄時比較排序視為最早 */
  updatedAt?: number;
}

export interface ReadingStore {
  bySubject: Record<string, ReadingPosition>;
  last?: ReadingPosition;
}

const EMPTY: ReadingStore = { bySubject: {} };

// useSyncExternalStore 要求 getSnapshot 回傳穩定的參考，否則會無限重繪。
// 這裡快取「上次讀到的原始字串 -> 解析結果」，字串沒變就回同一個物件。
let cachedRaw: string | null = null;
let cachedStore: ReadingStore = EMPTY;
const listeners = new Set<() => void>();

/** 隱私瀏覽、封鎖 site data 都可能讓 localStorage 直接 throw，一律吞掉 */
function rawValue(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function snapshot(): ReadingStore {
  const raw = rawValue();
  if (raw === cachedRaw) return cachedStore;
  cachedRaw = raw;
  cachedStore = parse(raw);
  return cachedStore;
}

function parse(raw: string | null): ReadingStore {
  if (!raw) return EMPTY;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return EMPTY;
    const obj = parsed as Partial<ReadingStore>;
    return { bySubject: obj.bySubject ?? {}, last: obj.last };
  } catch {
    return EMPTY;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // 另一個分頁寫入時同步更新
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const CHAPTER_KEY = "reading:chapter:v1:";
function chapterRaw(owner: string | null) {
  try { return owner ? localStorage.getItem(CHAPTER_KEY + owner) : null; }
  catch { return null; }
}

function locations(raw: string | null): ReadingPosition[] {
  try {
    const rows = JSON.parse(raw ?? "[]");
    return Array.isArray(rows) ? rows.filter(p => Number.isSafeInteger(p?.chapterId) && typeof p.label === "string"
      && typeof p.subjectId === "string" && typeof p.sectionKey === "string" && typeof p.query === "string") : [];
  } catch { return []; }
}

export function savedSectionForItem(owner: string, chapterId: number, itemId: string) {
  return locations(chapterRaw(owner)).find(p => p.chapterId === chapterId && p.readingItemId === itemId)?.sectionKey;
}

export function writeChapterPosition(owner: string, pos: ReadingPosition) {
  const rows = locations(chapterRaw(owner)).filter(p => p.subjectId !== pos.subjectId || p.query !== pos.query);
  rows.unshift({ ...pos, updatedAt: Date.now() });
  try { localStorage.setItem(CHAPTER_KEY + owner, JSON.stringify(rows.slice(0, 20))); }
  catch { return; }
  for (const fn of listeners) fn();
}

export function mergeReadingStores(
  legacy: ReadingStore,
  chapterRows: readonly ReadingPosition[],
): ReadingStore {
  if (!chapterRows.length) return legacy;
  const bySubject: Record<string, ReadingPosition> = { ...legacy.bySubject };
  for (const pos of [...chapterRows].reverse()) {
    const prev = bySubject[pos.subjectId];
    if (!prev || (pos.updatedAt ?? 0) >= (prev.updatedAt ?? 0)) {
      bySubject[pos.subjectId] = pos;
    }
  }
  const last = Object.values(bySubject).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0];
  return { bySubject, last };
}

export function useReadingStore(owner: string | null = null): ReadingStore {
  const legacy = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const raw = useSyncExternalStore(subscribe, () => chapterRaw(owner), () => null);
  return useMemo(() => {
    if (owner === null) return EMPTY;
    return mergeReadingStores(legacy, locations(raw));
  }, [owner, raw, legacy]);
}

export function writePosition(pos: ReadingPosition): void {
  if (typeof window === "undefined") return;
  try {
    const current = snapshot();
    const entry: ReadingPosition = { ...pos, updatedAt: pos.updatedAt ?? Date.now() };
    const next: ReadingStore = {
      bySubject: { ...current.bySubject, [pos.subjectId]: entry },
      last: entry,
    };
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // 存不起來不影響閱讀，靜默略過
    return;
  }
  for (const listener of listeners) listener();
}

export function clearReadingPositions(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
    for (const key of Object.keys(localStorage)) if (key.startsWith(CHAPTER_KEY)) localStorage.removeItem(key);
  } catch {
    // ignore
  }
  try {
    window.sessionStorage.removeItem(schoolSequenceKey);
  } catch {
    // ignore
  }
  cachedRaw = null;
  cachedStore = EMPTY;
  for (const listener of listeners) listener();
  for (const listener of schoolSequenceListeners) listener();
}

export function positionFor(
  store: ReadingStore,
  subjectId: string,
): ReadingPosition | null {
  return store.bySubject[subjectId] ?? null;
}

/** 最近一次寫入的位置，供科目頁的「繼續上次」使用 */
export function lastPosition(store: ReadingStore): ReadingPosition | null {
  const last = store.last;
  if (!last) return null;
  // last 只是指標，真正的值仍以該科的紀錄為準
  return store.bySubject[last.subjectId] ?? last;
}

export function chapterHref(pos: ReadingPosition): string {
  if (pos.sectionKey) {
    const params = new URLSearchParams(pos.query);
    const next = new URLSearchParams({ view: "map" });
    for (const k of ["from", "to", "xchap"]) if (params.has(k)) next.set(k, params.get(k)!);
    const anchor = pos.readingItemId || "cr-" + pos.chapterId + "-section-" + pos.sectionKey;
    return "/chapters/" + pos.chapterId + "?" + next + "#" + encodeURIComponent(anchor);
  }
  return pos.topicId
    ? `/chapters/${pos.chapterId}?view=quiz#topic-${pos.topicId}`
    : `/chapters/${pos.chapterId}`;
}

/**
 * 該科的進入點。有紀錄就回上次的 Ch，沒有就回 /subjects/<id>——
 * 那個路由是 server redirect，會自己導到第一個 Ch。
 */
export function entryHref(store: ReadingStore, subjectId: string): string {
  const pos = positionFor(store, subjectId);
  return pos ? chapterHref(pos) : `/subjects/${encodeURIComponent(subjectId)}`;
}

export const schoolSequenceKey = "reading:school:v1";
const schoolSequenceListeners = new Set<() => void>();

export function subscribeSchoolSequence(listener: () => void): () => void {
  schoolSequenceListeners.add(listener);
  return () => {
    schoolSequenceListeners.delete(listener);
  };
}

export function startSchoolSequence(uid: string | null, planId: string | null) {
  try {
    if (!uid || !planId) sessionStorage.removeItem(schoolSequenceKey);
    else sessionStorage.setItem(schoolSequenceKey, JSON.stringify({ uid, planId }));
  } catch { /* 無法儲存時採一般科目順序 */ }
  for (const listener of schoolSequenceListeners) listener();
}

type Plan = { id: string; subjectId: string; chapterIds: number[] };
export function schoolSequence(raw: string | null, uid: string | null, plans: Plan[], subject: string, ids: number[], id: number) {
  let plan: Plan | undefined;
  let invalid = false;
  try {
    const entry = JSON.parse(raw ?? "null");
    if (uid && entry?.uid === uid) {
      plan = plans.find(p => p.id === entry.planId);
      invalid = !plan;
      if (plan?.subjectId !== subject || !plan?.chapterIds.includes(id)) plan = undefined;
    }
  } catch { /* 損壞的分頁資料不影響一般閱讀 */ }
  const selected = plan?.chapterIds;
  const order = selected ? ids.filter(i => selected.includes(i)) : ids;
  const idx = order.indexOf(id);
  return { plan, invalid, next: idx >= 0 ? order[idx + 1] : undefined };
}
