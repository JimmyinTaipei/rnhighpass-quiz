// 錯題分析儀表板的計算。純函式：輸入作答狀態與題目資料，輸出儀表板要畫的數字。
// 不碰資料庫，方便單獨測試與在首頁精簡卡片重用。
//
// D1(作答狀態)之後的資料來源：
// - 作答數、正確率、連續天數、每日長條：user_activity 的每日數字(作答次數口徑)
// - 弱點章節／標籤：最後作答日在期間內的題，以每題最近一次作答判斷對錯(題數口徑；
//   同一題期間內做很多次只算一次)
// - 目前錯題、頑固題、各科錯題：每題最新狀態

import type { Chapter, QuestionTag, Subject } from "./types";
import type { QuestionState, UserActivity } from "./answer-state";
import { answerHistoryByQuestion, subjectIdOf, UNCATEGORIZED } from "./notebook";
import { taipeiDay } from "./spaced-review";

/** 弱點章節 / 標籤至少要錯幾題才顯示；只錯 1、2 題的不算趨勢 */
export const WEAK_SPOT_MIN = 3;

export const DASHBOARD_RANGES = { "7": 7, "14": 14, "30": 30, all: null } as const;
export type DashboardRange = keyof typeof DASHBOARD_RANGES;

export function parseRange(raw: string | undefined): DashboardRange {
  return raw === "7" || raw === "14" || raw === "all" ? raw : "30";
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** 台北日序號 → "YYYY-MM-DD" */
const dayKeyOf = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** 期間的第一天(含)；range=all 時是 null。7 天＝含今天的最近 7 天 */
function rangeStart(range: DashboardRange, today: number): number | null {
  const days = DASHBOARD_RANGES[range];
  return days == null ? null : today - days + 1;
}

interface QuestionLite {
  id: string;
  primary_chapter_id: number | null;
  source_text: string;
  stem: string;
}

export interface DashboardInput {
  states: QuestionState[];
  activity: UserActivity | null;
  questions: QuestionLite[]; // 至少涵蓋所有作答過的題目
  tags: QuestionTag[]; // 至少涵蓋期間內答錯的題目
  chapters: Chapter[];
  subjects: Subject[];
  range: DashboardRange;
  now?: Date;
}

export interface WeakChapter {
  chapterId: number;
  label: string;
  subjectName: string;
  wrongQuestions: number;
  accuracy: number;
}

export interface WeakTag {
  type: "dz" | "block";
  value: string;
  wrongQuestions: number;
}

export interface StubbornQuestion {
  id: string;
  chapterId: number | null;
  source: string;
  stem: string;
  wrongCount: number;
}

export interface DashboardData {
  range: DashboardRange;
  kpi: {
    answered: number;
    accuracy: number | null;
    /** 與上一段同長度期間的正確率差(百分點)；range=all 或上一段沒資料時為 null */
    accuracyDelta: number | null;
    currentMistakes: number;
    streakDays: number;
  };
  daily: { day: string; label: string; correct: number; wrong: number }[];
  /** daily 每根是一天或一週（「全部」超過 60 天時） */
  dailyUnit: "day" | "week";
  weakChapters: WeakChapter[];
  weakTags: WeakTag[];
  stubborn: StubbornQuestion[];
  mistakesBySubject: { subjectId: string; name: string; count: number }[];
}

const pct = (correct: number, total: number) =>
  total === 0 ? null : Math.round((correct / total) * 100);

export function computeDashboard(input: DashboardInput): DashboardData {
  const { states, activity, questions, tags, chapters, subjects, range } = input;
  const now = input.now ?? new Date();
  const today = taipeiDay(now);
  const days = DASHBOARD_RANGES[range];
  const since = rangeStart(range, today);
  const prevSince = days == null ? null : today - 2 * days + 1;

  const chapterById = new Map(chapters.map((c) => [c.id, c]));
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const daily = activity?.days ?? new Map<number, { correct: number; wrong: number }>();

  const sumDays = (from: number, to: number) => {
    let correct = 0;
    let wrong = 0;
    for (const [d, v] of daily) {
      if (d < from || d > to) continue;
      correct += v.correct;
      wrong += v.wrong;
    }
    return { correct, wrong };
  };

  // ===== KPI =====
  const cur =
    since == null
      ? { correct: activity?.totalCorrect ?? 0, wrong: activity?.totalWrong ?? 0 }
      : sumDays(since, today);
  const answered = cur.correct + cur.wrong;
  const accuracy = pct(cur.correct, answered);
  const prev = since == null || prevSince == null ? { correct: 0, wrong: 0 } : sumDays(prevSince, since - 1);
  const prevAccuracy = pct(prev.correct, prev.correct + prev.wrong);
  const currentMistakeIds = states.filter((s) => !s.lastCorrect).map((s) => s.questionId);

  const activeDay = (d: number) => {
    const v = daily.get(d);
    return !!v && v.correct + v.wrong > 0;
  };
  let streakDays = 0;
  // 今天還沒做題不算斷：從今天或昨天開始往回數
  for (let d = activeDay(today) ? today : today - 1; activeDay(d); d--) streakDays += 1;

  // ===== 期間內每日作答（跟著 7／30／全部切換）=====
  // 全部：從第一次作答那天畫起（days 只留最近 400 天）；超過 60 天改成每週一根，不然長條太細
  const chartFrom =
    since ?? Math.max(Math.min(activity?.firstDay ?? today, today - 13), today - 399);
  const chartLen = today - chartFrom + 1;
  const bucket = chartLen > 60 ? 7 : 1;
  const bars = Math.ceil(chartLen / bucket);
  const dailyBars = Array.from({ length: bars }, (_, i) => {
    // 最後一根對齊今天，第一根可能不滿一週
    const end = today - (bars - 1 - i) * bucket;
    const start = Math.max(chartFrom, end - bucket + 1);
    const v = sumDays(start, end);
    const day = dayKeyOf(start);
    const [, m, dd] = day.split("-");
    return { day, label: `${Number(m)}/${Number(dd)}`, correct: v.correct, wrong: v.wrong };
  });
  const dailyUnit: "day" | "week" = bucket === 7 ? "week" : "day";

  // ===== 弱點章節：期間內做過、最近一次答錯的題數 >= WEAK_SPOT_MIN =====
  const inRange = since == null ? states : states.filter((s) => s.lastDay >= since);
  const chapterAgg = new Map<number, { wrongIds: Set<string>; correct: number; total: number }>();
  const wrongIdsInRange = new Set<string>();
  for (const s of inRange) {
    const q = questionById.get(s.questionId);
    if (!s.lastCorrect) wrongIdsInRange.add(s.questionId);
    if (!q || q.primary_chapter_id == null) continue;
    const agg = chapterAgg.get(q.primary_chapter_id) ?? { wrongIds: new Set(), correct: 0, total: 0 };
    agg.total += 1;
    if (s.lastCorrect) agg.correct += 1;
    else agg.wrongIds.add(s.questionId);
    chapterAgg.set(q.primary_chapter_id, agg);
  }
  const weakChapters: WeakChapter[] = [...chapterAgg.entries()]
    .filter(([, agg]) => agg.wrongIds.size >= WEAK_SPOT_MIN)
    .flatMap(([chapterId, agg]) => {
      const c = chapterById.get(chapterId);
      if (!c) return [];
      return [
        {
          chapterId,
          label: `${c.chapter_no} ${c.title}`,
          subjectName: subjectById.get(c.subject_id)?.name ?? c.subject_id,
          wrongQuestions: agg.wrongIds.size,
          accuracy: pct(agg.correct, agg.total) ?? 0,
        },
      ];
    })
    .sort((a, b) => b.wrongQuestions - a.wrongQuestions || a.accuracy - b.accuracy)
    .slice(0, 8);

  // ===== 弱點標籤：同一個 dz/block 標籤底下期間內答錯的題目數 >= WEAK_SPOT_MIN =====
  const tagAgg = new Map<string, { type: "dz" | "block"; value: string; ids: Set<string> }>();
  for (const t of tags) {
    if (t.tag_type === "other" || t.tag_type === "adm" || !wrongIdsInRange.has(t.question_id)) continue;
    const key = `${t.tag_type}:${t.tag_value}`;
    const agg = tagAgg.get(key) ?? { type: t.tag_type, value: t.tag_value, ids: new Set() };
    agg.ids.add(t.question_id);
    tagAgg.set(key, agg);
  }
  const weakTags: WeakTag[] = [...tagAgg.values()]
    .filter((t) => t.ids.size >= WEAK_SPOT_MIN)
    .map((t) => ({ type: t.type, value: t.value, wrongQuestions: t.ids.size }))
    .sort((a, b) => b.wrongQuestions - a.wrongQuestions)
    .slice(0, 10);

  // ===== 頑固題：累計錯 >= 2 次而且最近一次仍然錯 =====
  const history = answerHistoryByQuestion(states);
  const lastDayOf = new Map(states.map((s) => [s.questionId, s.lastDay]));
  const stubborn: StubbornQuestion[] = currentMistakeIds
    .map((id) => ({ id, wrongCount: history.get(id)?.wrongCount ?? 0 }))
    .filter((x) => x.wrongCount >= 2)
    // 同樣次數時最近做過的在前
    .sort((a, b) => b.wrongCount - a.wrongCount || (lastDayOf.get(b.id) ?? 0) - (lastDayOf.get(a.id) ?? 0))
    .slice(0, 5)
    .map(({ id, wrongCount }) => {
      const q = questionById.get(id);
      return {
        id,
        chapterId: q?.primary_chapter_id ?? null,
        source: q?.source_text ?? id,
        stem: q?.stem ?? "",
        wrongCount,
      };
    });

  // ===== 各科目前錯題數 =====
  const subjectCounts = new Map<string, number>();
  for (const id of currentMistakeIds) {
    const q = questionById.get(id);
    const s = q ? subjectIdOf(q, chapterById) : UNCATEGORIZED;
    subjectCounts.set(s, (subjectCounts.get(s) ?? 0) + 1);
  }
  const mistakesBySubject = [...subjectCounts.entries()]
    .map(([subjectId, count]) => ({
      subjectId,
      name: subjectById.get(subjectId)?.name ?? "未分類",
      count,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    range,
    kpi: {
      answered,
      accuracy,
      accuracyDelta: accuracy != null && prevAccuracy != null ? accuracy - prevAccuracy : null,
      currentMistakes: currentMistakeIds.length,
      streakDays,
    },
    daily: dailyBars,
    dailyUnit,
    weakChapters,
    weakTags,
    stubborn,
    mistakesBySubject,
  };
}

/** 給 loader 用：期間內做過、最近一次答錯的題目 id(只需要查這些題的 tags) */
export function wrongIdsInRange(states: QuestionState[], range: DashboardRange, now = new Date()) {
  const since = rangeStart(range, taipeiDay(now));
  return states
    .filter((s) => !s.lastCorrect && (since == null || s.lastDay >= since))
    .map((s) => s.questionId);
}
