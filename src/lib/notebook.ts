// 「錯題管理」與「收藏本」及統計頁共用的純函式：把題目依 科目 → 章節 分組。
// 不 import 任何 server-only 模組，方便之後單獨測試。

import { SUBJECT_DISPLAY_NAMES } from "./subject-groups";
import { matchesMistakeReasonFilter, mistakeReasonParam, parseMistakeReasonFilter } from "./answer-marks";
import type { Chapter, Subject } from "./types";
import { currentMistakeIds, dayToIso, unsureCorrectIds, type QuestionState } from "./answer-state";

/** 沒有 primary_chapter_id 的題目歸到這個虛擬科目 */
export const UNCATEGORIZED = "none";

export type NotebookSource = "mistakes" | "favorites";

/** 重做仍須在伺服器重驗篩選條件，選取的 IDs 只能再縮小範圍。 */
export function reviewFilter(params: { reason?: string | string[]; min?: string | string[] }) {
  const reason = parseMistakeReasonFilter(typeof params.reason === "string" ? params.reason : undefined);
  const minWrong = params.min === "2" ? 2 : 0;
  return (marks: number, wrongCount: number) =>
    matchesMistakeReasonFilter(marks, reason) && wrongCount >= minWrong;
}

export function parseNotebookSource(raw: string | undefined): NotebookSource {
  return raw === "favorites" ? "favorites" : "mistakes";
}

/** 結果頁無歷史時只回固定站內路徑，忽略 ids、任意網址及重複參數。 */
export function reviewReturnHref(params: Record<string, string | string[] | undefined>) {
  if (params.source === "due" && params.from !== "mistakes") return "/";
  const favorites = params.source === "favorites";
  const query = new URLSearchParams();
  if (favorites) query.set("tab", "questions");
  else if (params.tab === "unsure") query.set("tab", "unsure");
  if (typeof params.subject === "string" && (params.subject === UNCATEGORIZED || Object.hasOwn(SUBJECT_DISPLAY_NAMES, params.subject))) {
    query.set("subject", params.subject);
  }
  if (!favorites && params.tab !== "unsure") {
    const reason = mistakeReasonParam(parseMistakeReasonFilter(typeof params.reason === "string" ? params.reason : null));
    if (reason) query.set("reason", reason);
    if (params.min === "2") query.set("min", "2");
  }
  return (favorites ? "/favorites" : "/mistakes") + (query.size ? "?" + query : "");
}

interface HasChapter {
  id: string;
  primary_chapter_id: number | null;
}

export function subjectIdOf(q: HasChapter, chapterById: Map<number, Chapter>): string {
  if (q.primary_chapter_id == null) return UNCATEGORIZED;
  return chapterById.get(q.primary_chapter_id)?.subject_id ?? UNCATEGORIZED;
}

/** 每個科目有幾題(科目選擇器上的數字) */
export function countBySubject(
  questions: HasChapter[],
  chapterById: Map<number, Chapter>,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const q of questions) {
    const s = subjectIdOf(q, chapterById);
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  return counts;
}

/** 題數最多的科目；同數時依課綱順序。全部為 0 時回 null */
export function busiestSubject(counts: Map<string, number>, subjects: Subject[]): string | null {
  let best: string | null = null;
  let bestCount = 0;
  for (const s of [...subjects].sort((a, b) => a.order_index - b.order_index)) {
    const c = counts.get(s.id) ?? 0;
    if (c > bestCount) {
      best = s.id;
      bestCount = c;
    }
  }
  if (!best && (counts.get(UNCATEGORIZED) ?? 0) > 0) return UNCATEGORIZED;
  return best;
}

/**
 * 最近答錯（或最近標記）的科目（Muse #5 定案 A）：
 * 依每科最新一筆日期排序；同日時取題數較多者，再依課綱順序；若無日期資料則退回 busiestSubject。
 */
export function mostRecentSubject(
  questions: HasChapter[],
  dateById: Map<string, string | null>,
  chapterById: Map<number, Chapter>,
  counts: Map<string, number>,
  subjects: Subject[],
): string | null {
  const latestBySubject = new Map<string, string>();
  for (const q of questions) {
    const d = dateById.get(q.id);
    if (!d) continue;
    const sid = subjectIdOf(q, chapterById);
    const prev = latestBySubject.get(sid);
    if (!prev || d > prev) latestBySubject.set(sid, d);
  }
  if (latestBySubject.size === 0) return busiestSubject(counts, subjects);

  const orderById = new Map(subjects.map((s) => [s.id, s.order_index]));
  let best: string | null = null;
  let bestDate = "";
  let bestCount = -1;
  let bestOrder = Number.POSITIVE_INFINITY;

  for (const [sid, date] of latestBySubject) {
    const count = counts.get(sid) ?? 0;
    if (count <= 0) continue;
    const order = orderById.get(sid) ?? Number.POSITIVE_INFINITY;
    const isNewer = date > bestDate;
    const isSameDayMore = date === bestDate && count > bestCount;
    const isSameDaySameCountEarlier = date === bestDate && count === bestCount && order < bestOrder;
    if (isNewer || isSameDayMore || isSameDaySameCountEarlier) {
      best = sid;
      bestDate = date;
      bestCount = count;
      bestOrder = order;
    }
  }
  return best ?? busiestSubject(counts, subjects);
}

export interface AnswerHistory {
  wrongCount: number;
  /** 目前仍是錯題時的最後作答日(就是最後一次答錯)；只顯示月／日，不需要時間 */
  lastWrongAt: string | null;
}

/** 每題累計答錯幾次；目前還錯的題附上最後答錯日 */
export function answerHistoryByQuestion(states: QuestionState[]): Map<string, AnswerHistory> {
  const map = new Map<string, AnswerHistory>();
  for (const s of states) {
    if (s.wrongCount === 0) continue;
    map.set(s.questionId, {
      wrongCount: s.wrongCount,
      lastWrongAt: s.lastCorrect ? null : dayToIso(s.lastDay),
    });
  }
  return map;
}

export { currentMistakeIds, unsureCorrectIds };

export interface ChapterGroup<T> {
  chapterId: number | null;
  label: string;
  order: number;
  items: T[];
}

/**
 * 依章節分組，章節依課綱順序；組內保持傳入的順序(呼叫端先排好)。
 */
export function groupByChapter<T extends { question: HasChapter }>(
  items: T[],
  chapterById: Map<number, Chapter>,
): ChapterGroup<T>[] {
  const groups = new Map<number | null, ChapterGroup<T>>();
  for (const item of items) {
    const cid = item.question.primary_chapter_id;
    const chapter = cid != null ? chapterById.get(cid) : undefined;
    const key = chapter ? chapter.id : null;
    let g = groups.get(key);
    if (!g) {
      g = {
        chapterId: key,
        label: chapter ? `${chapter.chapter_no} ${chapter.title}` : "未分類",
        order: chapter ? chapter.order_index : Number.POSITIVE_INFINITY,
        items: [],
      };
      groups.set(key, g);
    }
    g.items.push(item);
  }
  return [...groups.values()].sort((a, b) => a.order - b.order);
}
