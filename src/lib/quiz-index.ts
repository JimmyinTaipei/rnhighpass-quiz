"use client";

import { useEffect, useState } from "react";
import { QUIZ_INDEX_VERSION } from "@/data/quiz-index-version";
import { listAnswerStatus } from "@/lib/actions";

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

// 同一個分頁裡換頁不重抓；作答後要看新數字重新整理即可
let progressPromise: Promise<AnswerProgress | null> | null = null;
/** 開發用：網址帶 ?demo-progress=1 時用假作答紀錄(每章做過比例與正確率不同)，給沒登入的截圖看進度與正確率 */
async function demoStatus(): Promise<{
  loggedIn: boolean;
  answered: string[];
  currentWrong: string[];
}> {
  const index = await loadIndex();
  const answered: string[] = [];
  const currentWrong: string[] = [];
  for (const rows of Object.values(index.subjects)) {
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

function loadProgress(): Promise<AnswerProgress | null> {
  const demo = process.env.NODE_ENV === "development" && new URLSearchParams(window.location.search).has("demo-progress");
  progressPromise ??= (demo ? demoStatus() : listAnswerStatus()).then(async (status) => {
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
  progressPromise.catch(() => (progressPromise = null));
  return progressPromise;
}

/**
 * 科目卡與科目總覽的進度(已做主章題／主章題)。
 * 沒登入或還在讀：null，畫面不放進度條。
 */
export function useAnswerProgress(): AnswerProgress | null {
  const [progress, setProgress] = useState<AnswerProgress | null>(null);
  useEffect(() => {
    let alive = true;
    loadProgress().then(
      (p) => alive && setProgress(p),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, []);
  return progress;
}
