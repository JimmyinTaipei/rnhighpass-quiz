"use client";

import { useEffect, useState } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { QUIZ_INDEX_VERSION } from "@/data/quiz-index-version";
import { listAnswerStatus } from "@/lib/actions";
import { ANSWER_OUTBOX_FLUSHED_EVENT } from "@/lib/answer-outbox";
import {
  ANSWERS_SAVED_EVENT,
  checkAnswersDirty,
  subscribeCrossTabAnswersDirty,
} from "@/lib/answer-refresh";
import { LOCAL_ACTIVITY_CLEARED_EVENT } from "@/lib/logout-cleanup";

/**
 * 靜態題目索引 /quiz-index.json(database/scripts/export_quiz_index.py 產生)。
 * 章節走 topics.chapter_id(主章，規格 A 的 S2)，與 chapter_question_counts 同一套。
 */
export interface QuizIndex {
  sittings: string[];
  /** 科目 id → [題目 id, 章節 id, 梯次序號] */
  subjects: Record<string, [string, number, number][]>;
}

let indexPromise: Promise<QuizIndex> | null = null;
export function loadIndex(): Promise<QuizIndex> {
  indexPromise ??= fetch(`/quiz-index.json?v=${QUIZ_INDEX_VERSION}`).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<QuizIndex>;
  });
  indexPromise.catch(() => (indexPromise = null));
  return indexPromise;
}

export interface AnswerProgress {
  /** 主章題裡做過(不管對錯)的題數 */
  bySubject: Map<string, number>;
  byChapter: Map<number, number>;
  /** 主章題裡最近一次答對的題數（同統計頁與目標頁的正確率口徑） */
  correctBySubject: Map<string, number>;
  correctByChapter: Map<number, number>;
}

const DEMO_CACHE_KEY = "__demo__";
const PROGRESS_DIRTY_SCOPE = "__answer_progress__";

// 依 userId 分鍵快取，登出或作答刷新時自動清除並通知已掛載的 hook 重抓
const progressCache = new Map<string, Promise<AnswerProgress | null>>();
let progressVersion = 0;
const progressSubscribers = new Set<() => void>();
let listenersAttached = false;

/** 清空指定 UID（或全部）的科目／章節作答進度快取並通知已掛載元件重讀（16c #9） */
export function clearAnswerProgressCache(userId?: string | null): void {
  const uid = typeof userId === "string" ? userId.trim() : "";
  if (uid) {
    progressCache.delete(uid);
  } else {
    progressCache.clear();
  }
  progressVersion += 1;
  for (const notify of progressSubscribers) {
    notify();
  }
}

function invalidateProgressCache() {
  clearAnswerProgressCache();
}

function ensureProgressListeners() {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;
  window.addEventListener(LOCAL_ACTIVITY_CLEARED_EVENT, invalidateProgressCache);
  window.addEventListener(ANSWERS_SAVED_EVENT, invalidateProgressCache);
  window.addEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, invalidateProgressCache);
  subscribeCrossTabAnswersDirty(invalidateProgressCache);
}

/** 開發用：網址帶 ?demo-progress=1 時用假作答紀錄(每章做過比例與正確率不同)，給沒登入的截圖看進度與正確率 */
async function demoStatus(): Promise<{
  loggedIn: boolean;
  answered: string[];
  currentWrong: string[];
}> {
  const index = await loadIndex();
  const answered: string[] = [];
  const currentWrong: string[] = [];
  // ?demo-progress=few：每科只做 2 題且都答錯，看「已做 <1%」與樣本太少的正確率灰字（批次 32b #6、#8）
  const few = new URLSearchParams(window.location.search).get("demo-progress") === "few";
  for (const rows of Object.values(index.subjects)) {
    if (few) {
      for (const [id] of rows.slice(0, 2)) {
        answered.push(id);
        currentWrong.push(id);
      }
      continue;
    }
    for (const [id, ch] of rows) {
      if (ch % 5 === 0) continue; // 保留部分章節為 0 題未作答，驗證空白狀態
      const num = Number(id.slice(-3));
      if ((ch * 37) % 100 > (num * 13) % 100) {
        answered.push(id);
        // 讓不同章節的正確率落在約 48%–90% 之間，看得出低於 60% 警示色與一般正確率
        const wrongThreshold = 10 + ((ch * 19) % 45);
        if ((num * 29 + ch * 7) % 100 < wrongThreshold) {
          currentWrong.push(id);
        }
      }
    }
  }
  return { loggedIn: true, answered, currentWrong };
}

function loadProgress(cacheKey: string, demo: boolean): Promise<AnswerProgress | null> {
  const cached = progressCache.get(cacheKey);
  if (cached) return cached;

  const promise = (demo ? demoStatus() : listAnswerStatus()).then(async (status) => {
    if (!status.loggedIn) return null;
    const answered = new Set(status.answered);
    const currentWrong = new Set(status.currentWrong);
    const index = await loadIndex();
    const bySubject = new Map<string, number>();
    const byChapter = new Map<number, number>();
    const correctBySubject = new Map<string, number>();
    const correctByChapter = new Map<number, number>();
    for (const [sid, rows] of Object.entries(index.subjects)) {
      let n = 0;
      let ok = 0;
      for (const [id, ch] of rows) {
        if (!answered.has(id)) continue;
        n++;
        byChapter.set(ch, (byChapter.get(ch) ?? 0) + 1);
        if (!currentWrong.has(id)) {
          ok++;
          correctByChapter.set(ch, (correctByChapter.get(ch) ?? 0) + 1);
        }
      }
      bySubject.set(sid, n);
      correctBySubject.set(sid, ok);
    }
    return { bySubject, byChapter, correctBySubject, correctByChapter };
  });

  progressCache.set(cacheKey, promise);
  promise.catch(() => {
    if (progressCache.get(cacheKey) === promise) {
      progressCache.delete(cacheKey);
    }
  });
  return promise;
}

/**
 * 科目卡與科目總覽的進度(已做主章題／主章題)。
 * 訂閱 useViewer()：loading 或未登入時直接回 null、不呼叫 listAnswerStatus；
 * 登出（LOCAL_ACTIVITY_CLEARED_EVENT）或作答送出（markAnswersDirty / ANSWER_OUTBOX_FLUSHED_EVENT）自動清快取重抓。
 * 開發模式保留 ?demo-progress 行為。
 */
export function useAnswerProgress(enabled = true): AnswerProgress | null {
  const viewer = useViewer();
  const [version, setVersion] = useState(progressVersion);
  const [state, setState] = useState<{
    key: string | null;
    data: AnswerProgress | null;
  }>({ key: null, data: null });

  const viewerKey =
    enabled && !viewer.loading && viewer.loggedIn && viewer.userId ? viewer.userId : null;

  useEffect(() => {
    ensureProgressListeners();
    const onInvalidate = () => setVersion(progressVersion);
    progressSubscribers.add(onInvalidate);
    return () => {
      progressSubscribers.delete(onInvalidate);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const demo =
      process.env.NODE_ENV === "development" &&
      new URLSearchParams(window.location.search).has("demo-progress");
    const activeKey = demo ? DEMO_CACHE_KEY : viewerKey;
    if (!activeKey) return;

    if (!demo && checkAnswersDirty(PROGRESS_DIRTY_SCOPE)) {
      progressCache.delete(activeKey);
    }

    let alive = true;
    loadProgress(activeKey, demo).then(
      (data) => {
        if (alive) setState({ key: activeKey, data });
      },
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [enabled, viewerKey, version]);

  if (!enabled) return null;
  if (state.key === DEMO_CACHE_KEY) return state.data;
  if (!viewerKey || state.key !== viewerKey) return null;
  return state.data;
}
