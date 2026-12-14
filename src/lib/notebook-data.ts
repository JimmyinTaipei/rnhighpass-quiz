// 「錯題管理」與「收藏本」的 server 端資料組裝。兩頁、重做(/quiz/review)、列印頁共用，
// 確保對「這一科有哪些錯題 / 收藏」的判定完全一致。

import {
  getAllChapters,
  getAnswerData,
  getFavorites,
  getQuestionMetaByIds,
  getSubjects,
  type QuestionMeta,
} from "./data";
import {
  answerHistoryByQuestion,
  countBySubject,
  currentMistakeIds,
  subjectIdOf,
  unsureCorrectIds,
  type AnswerHistory,
  type NotebookSource,
} from "./notebook";
import { dayToIso } from "./answer-state";
import type { Chapter, Subject } from "./types";
import { reviewSchedule, type ReviewSchedule } from "./spaced-review";

export type ExtendedNotebookSource = NotebookSource | "unsure";

export interface NotebookIndex {
  source: ExtendedNotebookSource;
  subjects: Subject[];
  chapterById: Map<number, Chapter>;
  /** 這個來源的所有題目(只有 meta，不含詳解) */
  metas: QuestionMeta[];
  countsBySubject: Map<string, number>;
  history: Map<string, AnswerHistory>;
  /** 題目 -> 排序用日期(錯題：最後答錯；不確定：最後作答；收藏：收藏時間) */
  dateById: Map<string, string | null>;
  /** W1：題目 -> 標記位元旗標 */
  marksById: Map<string, number>;
  /** W1：題目 -> 最後一次選項（"" 表示不會，看答案） */
  lastOptionById: Map<string, string>;
  /** D3：目前錯題 ID 集合（由既有作答狀態算出，不另查資料庫） */
  mistakeIds: string[];
  /** A09／B16：題目收藏查詢是否失敗（僅 source === "favorites" 時有意義） */
  favoritesFailed: boolean;
  totals: { mistakes: number; favorites: number; unsure: number };
}

export async function loadNotebookIndex(source: ExtendedNotebookSource): Promise<NotebookIndex> {
  const [{ states }, favoritesRes, chapters, subjects] = await Promise.all([
    getAnswerData(),
    source === "favorites" ? getFavorites() : Promise.resolve({ ok: true, items: [] }),
    getAllChapters(),
    getSubjects(),
  ]);
  const favorites = favoritesRes.items;
  const favoritesFailed = source === "favorites" && !favoritesRes.ok;
  const chapterById = new Map(chapters.map((c) => [c.id, c]));
  const history = answerHistoryByQuestion(states);
  const mistakeIds = currentMistakeIds(states);
  const unsureIds = unsureCorrectIds(states);
  const stateById = new Map(states.map((s) => [s.questionId, s]));
  const marksById = new Map<string, number>();
  const lastOptionById = new Map<string, string>();
  for (const s of states) {
    if (s.marks) marksById.set(s.questionId, s.marks);
    lastOptionById.set(s.questionId, s.lastOption);
  }

  const dateById = new Map<string, string | null>();
  if (source === "mistakes") {
    for (const id of mistakeIds) dateById.set(id, history.get(id)?.lastWrongAt ?? null);
  } else if (source === "unsure") {
    for (const id of unsureIds) {
      const st = stateById.get(id);
      dateById.set(id, st ? dayToIso(st.lastDay) : null);
    }
  } else {
    for (const f of favorites) dateById.set(f.question_id, f.created_at);
  }

  const metas = await getQuestionMetaByIds([...dateById.keys()]);
  return {
    source,
    subjects,
    chapterById,
    metas,
    countsBySubject: countBySubject(metas, chapterById),
    history,
    dateById,
    marksById,
    lastOptionById,
    mistakeIds,
    favoritesFailed,
    totals: { mistakes: mistakeIds.length, favorites: favorites.length, unsure: unsureIds.length },
  };
}

/** 某科的題目 id，新到舊排序 */
export function idsForSubject(index: NotebookIndex, subjectId: string): string[] {
  return index.metas
    .filter((m) => subjectIdOf(m, index.chapterById) === subjectId)
    .map((m) => m.id)
    .sort((a, b) =>
      (index.dateById.get(b) ?? "").localeCompare(index.dateById.get(a) ?? ""),
    );
}

/** 間隔複習的排程(首頁卡片、今日複習、錯題管理共用；只算錯題)。未登入時是空的 */
export async function loadReviewSchedule(): Promise<ReviewSchedule> {
  const { states } = await getAnswerData();
  return reviewSchedule(states);
}
