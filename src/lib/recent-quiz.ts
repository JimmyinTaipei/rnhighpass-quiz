"use client";

import { useSyncExternalStore } from "react";

/**
 * 本機最近測驗紀錄（H-5 首頁「繼續」主按鈕用）：
 * - 章節測驗（/chapters/[id]/quiz、/quiz/[subjectId]/run）存「quiz:last-chapter:v1」
 * - 單卷練習（/quiz/paper/[paper]/[group]）存「quiz:last-paper:v1」，讓同日作答的時間精確到毫秒
 */

const CHAPTER_QUIZ_KEY = "quiz:last-chapter:v1";
const PAPER_QUIZ_KEY = "quiz:last-paper:v1";

export interface RecentChapterQuiz {
  label: string;
  href: string;
  updatedAt: number;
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
    return { label: obj.label, href: obj.href, updatedAt: obj.updatedAt };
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

export function writeRecentChapterQuiz(entry: { label: string; href: string }): void {
  if (typeof window === "undefined") return;
  try {
    const payload: RecentChapterQuiz = {
      label: entry.label,
      href: entry.href,
      updatedAt: Date.now(),
    };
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
  notifyListeners();
}

export function clearRecentQuizzes(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CHAPTER_QUIZ_KEY);
    window.localStorage.removeItem(PAPER_QUIZ_KEY);
  } catch {
    // ignore
  }
  cachedChapterRaw = null;
  cachedChapterValue = null;
  cachedPaperRaw = null;
  cachedPaperValue = null;
  notifyListeners();
}
