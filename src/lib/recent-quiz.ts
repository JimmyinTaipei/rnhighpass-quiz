"use client";

import { useSyncExternalStore } from "react";

/**
 * 本機最近測驗紀錄（H-5 首頁「繼續」主按鈕用）：
 * - 章節測驗（/chapters/[id]/quiz、/quiz/[subjectId]/run）存「quiz:last-chapter:v1」
 * - 單卷練習（/quiz/paper/[paper]/[group]）存「quiz:last-paper:v1」，讓同日作答的時間精確到毫秒
 */

const CHAPTER_QUIZ_KEY = "quiz:last-chapter:v1";
const PAPER_QUIZ_KEY = "quiz:last-paper:v1";
const ABANDONED_PAPERS_KEY = "quiz:abandoned-papers:v1";

export interface RecentChapterQuiz {
  label: string;
  href: string;
  updatedAt: number;
  /** 批次 32b #4：這次練習已作答的題目 id（跨幾次進出累積；只有章節作答才有） */
  doneIds?: string[];
  /** 這次練習第一題還沒作答的位置（0 起算）；undefined 表示沒有記錄 */
  resumeAt?: number;
  /** 這次練習的題目都答完了：首頁按鈕改成「再練一次」 */
  complete?: boolean;
}

/**
 * 首頁「繼續上次」的章節作答連結（批次 32b #4）：
 * - 還有未答的題：網址帶 q=第幾題（1 起算），章節作答頁直接跳到那一題
 * - 全部答完：回傳原連結（從頭開始），並標示 complete，讓首頁按鈕寫「再練一次」
 */
export function resumeTarget(entry: RecentChapterQuiz): { href: string; complete: boolean } {
  if (entry.complete) return { href: entry.href, complete: true };
  if (!entry.resumeAt || entry.resumeAt < 1) return { href: entry.href, complete: false };
  try {
    const url = new URL(entry.href, "http://local.invalid");
    url.searchParams.set("q", String(entry.resumeAt + 1));
    return { href: `${url.pathname}${url.search}${url.hash}`, complete: false };
  } catch {
    return { href: entry.href, complete: false };
  }
}

export interface RecentPaperQuiz {
  paper: string;
  updatedAt: number;
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function notifyListeners() {
  for (const listener of listeners) listener();
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

let cachedChapterRaw: string | null = null;
let cachedChapterValue: RecentChapterQuiz | null = null;

function parseChapterQuiz(raw: string | null): RecentChapterQuiz | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Partial<RecentChapterQuiz>;
    if (
      typeof obj.label !== "string" ||
      !obj.label.trim() ||
      typeof obj.href !== "string" ||
      !obj.href.startsWith("/") ||
      typeof obj.updatedAt !== "number" ||
      !Number.isFinite(obj.updatedAt)
    ) {
      return null;
    }
    return {
      label: obj.label,
      href: obj.href,
      updatedAt: obj.updatedAt,
      doneIds: Array.isArray(obj.doneIds) ? obj.doneIds.filter((id): id is string => typeof id === "string") : undefined,
      resumeAt: typeof obj.resumeAt === "number" && Number.isFinite(obj.resumeAt) ? obj.resumeAt : undefined,
      complete: obj.complete === true ? true : undefined,
    };
  } catch {
    return null;
  }
}

function chapterSnapshot(): RecentChapterQuiz | null {
  const raw = readRaw(CHAPTER_QUIZ_KEY);
  if (raw === cachedChapterRaw) return cachedChapterValue;
  cachedChapterRaw = raw;
  cachedChapterValue = parseChapterQuiz(raw);
  return cachedChapterValue;
}

export function useRecentChapterQuiz(): RecentChapterQuiz | null {
  return useSyncExternalStore(subscribe, chapterSnapshot, () => null);
}

export function writeRecentChapterQuiz(entry: {
  label: string;
  href: string;
  /** 給了這兩個才會記錄進度：這次練習的全部題目（照出題順序）與目前已作答的題目 */
  questionIds?: readonly string[];
  answeredIds?: readonly string[];
}): void {
  if (typeof window === "undefined") return;
  try {
    const payload: RecentChapterQuiz = {
      label: entry.label,
      href: entry.href,
      updatedAt: Date.now(),
    };
    if (entry.questionIds && entry.answeredIds) {
      // 同一個連結、上次還沒答完 → 把上次答過的題累積進來；上次已答完就當作重新開始
      const prev = chapterSnapshot();
      const carried = prev && prev.href === entry.href && !prev.complete ? (prev.doneIds ?? []) : [];
      const inScope = new Set(entry.questionIds);
      const done = new Set([...carried, ...entry.answeredIds].filter((id) => inScope.has(id)));
      const firstUndone = entry.questionIds.findIndex((id) => !done.has(id));
      payload.doneIds = [...done];
      if (firstUndone === -1) payload.complete = true;
      else payload.resumeAt = firstUndone;
    }
    window.localStorage.setItem(CHAPTER_QUIZ_KEY, JSON.stringify(payload));
  } catch {
    return;
  }
  notifyListeners();
}

let cachedPaperRaw: string | null = null;
let cachedPaperValue: RecentPaperQuiz | null = null;

function parsePaperQuiz(raw: string | null): RecentPaperQuiz | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Partial<RecentPaperQuiz>;
    if (
      typeof obj.paper !== "string" ||
      !obj.paper.trim() ||
      typeof obj.updatedAt !== "number" ||
      !Number.isFinite(obj.updatedAt)
    ) {
      return null;
    }
    return { paper: obj.paper, updatedAt: obj.updatedAt };
  } catch {
    return null;
  }
}

function paperSnapshot(): RecentPaperQuiz | null {
  const raw = readRaw(PAPER_QUIZ_KEY);
  if (raw === cachedPaperRaw) return cachedPaperValue;
  cachedPaperRaw = raw;
  cachedPaperValue = parsePaperQuiz(raw);
  return cachedPaperValue;
}

export function useRecentPaperQuiz(): RecentPaperQuiz | null {
  return useSyncExternalStore(subscribe, paperSnapshot, () => null);
}

export function writeRecentPaperQuiz(paper: string): void {
  if (typeof window === "undefined") return;
  try {
    const payload: RecentPaperQuiz = { paper, updatedAt: Date.now() };
    window.localStorage.setItem(PAPER_QUIZ_KEY, JSON.stringify(payload));
  } catch {
    return;
  }
  clearAbandonedPaper(paper);
  notifyListeners();
}

const EMPTY_STRING_SET: ReadonlySet<string> = new Set();
let cachedAbandonedRaw: string | null = null;
let cachedAbandonedValue: ReadonlySet<string> = EMPTY_STRING_SET;

function parseAbandonedPapers(raw: string | null): ReadonlySet<string> {
  if (!raw) return EMPTY_STRING_SET;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return EMPTY_STRING_SET;
    const items = parsed.filter((v): v is string => typeof v === "string" && v.trim().length > 0);
    return items.length > 0 ? new Set(items) : EMPTY_STRING_SET;
  } catch {
    return EMPTY_STRING_SET;
  }
}

function abandonedSnapshot(): ReadonlySet<string> {
  const raw = readRaw(ABANDONED_PAPERS_KEY);
  if (raw === cachedAbandonedRaw) return cachedAbandonedValue;
  cachedAbandonedRaw = raw;
  cachedAbandonedValue = parseAbandonedPapers(raw);
  return cachedAbandonedValue;
}

/** 曾按「放棄本次（不計分）」而從學習計畫「上次做到」排除的考卷清單（R6-10） */
export function useAbandonedPapers(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, abandonedSnapshot, () => EMPTY_STRING_SET);
}

/** 放棄模擬考時呼叫：排除學習計畫「上次做到」的該卷紀錄，若 quiz:last-paper:v1 正好是該卷一併清除（R6-10） */
export function markAbandonedPaper(paper: string): void {
  if (typeof window === "undefined" || !paper.trim()) return;
  try {
    const prev = paperSnapshot();
    if (prev && prev.paper === paper) {
      window.localStorage.removeItem(PAPER_QUIZ_KEY);
      cachedPaperRaw = null;
      cachedPaperValue = null;
    }
    const next = new Set(abandonedSnapshot());
    next.add(paper);
    window.localStorage.setItem(ABANDONED_PAPERS_KEY, JSON.stringify([...next]));
  } catch {
    return;
  }
  notifyListeners();
}

/** 重新完成或開始該卷練習時移出排除清單，恢復「上次做到」追蹤 */
export function clearAbandonedPaper(paper: string): void {
  if (typeof window === "undefined" || !paper.trim()) return;
  try {
    const current = abandonedSnapshot();
    if (!current.has(paper)) return;
    const next = new Set(current);
    next.delete(paper);
    if (next.size === 0) window.localStorage.removeItem(ABANDONED_PAPERS_KEY);
    else window.localStorage.setItem(ABANDONED_PAPERS_KEY, JSON.stringify([...next]));
  } catch {
    return;
  }
  notifyListeners();
}

export function clearRecentQuizzes(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CHAPTER_QUIZ_KEY);
    window.localStorage.removeItem(PAPER_QUIZ_KEY);
    window.localStorage.removeItem(ABANDONED_PAPERS_KEY);
  } catch {
    // ignore
  }
  cachedChapterRaw = null;
  cachedChapterValue = null;
  cachedPaperRaw = null;
  cachedPaperValue = null;
  cachedAbandonedRaw = null;
  cachedAbandonedValue = EMPTY_STRING_SET;
  notifyListeners();
}
