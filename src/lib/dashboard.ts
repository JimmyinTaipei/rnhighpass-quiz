// 錯題分析儀表板的計算。純函式：輸入作答狀態與題目資料，輸出儀表板要畫的數字。
// 不碰資料庫，方便單獨測試與在首頁精簡卡片重用。
//
// D1(作答狀態)之後的資料來源：
// - 作答數、正確率、連續天數、每日長條：user_activity 的每日數字(作答次數口徑)
// - 弱點章節／標籤：最後作答日在期間內的題，以每題最近一次作答判斷對錯(題數口徑；
//   同一題期間內做很多次只算一次)
// - 目前錯題、頑固題、各科錯題：每題最新狀態

import { subjectGroup, type ExamGroupId } from "./subject-groups";
import type { Chapter, QuestionTag, Subject } from "./types";
import { currentMistakeIds as selectCurrentMistakeIds, type QuestionState, type UserActivity } from "./answer-state";
import { answerHistoryByQuestion, subjectIdOf, UNCATEGORIZED } from "./notebook";
import { taipeiDay } from "./spaced-review";
import { computeAnswerSeconds, type AnswerSeconds } from "./stats-marks";

/** 弱點章節 / 標籤至少要錯幾題才顯示；只錯 1、2 題的不算趨勢 */
export const WEAK_SPOT_MIN = 3;

export const DASHBOARD_RANGES = { "7": 7, "14": 14, "30": 30, all: null } as const;
/** custom：使用者自訂起訖日（網址 from、to，YYYY-MM-DD） */
export type DashboardRange = keyof typeof DASHBOARD_RANGES | "custom";

/** 每日作答只留最近 400 天（user_activity.days），自訂期間最早到這裡 */
export const CUSTOM_MAX_DAYS = 400;

/** 統計期間：from～to 都是台北日序號（含）；from 為 null 表示「全部」 */
export interface DashboardPeriod {
  range: DashboardRange;
  from: number | null;
  to: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** 台北日序號 → "YYYY-MM-DD" */
const dayKeyOf = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** "YYYY-MM-DD" → 台北日序號；格式不對回 null */
function dayOfKey(raw: string | undefined): number | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const ms = Date.parse(`${raw}T00:00:00Z`);
  return Number.isNaN(ms) ? null : Math.round(ms / DAY_MS);
}

export function parseRange(raw: string | undefined): DashboardRange {
  return raw === "7" || raw === "14" || raw === "all" || raw === "custom" ? raw : "30";
}

/**
 * 網址參數 → 期間。自訂期間：結束日不晚於今天、開始日不早於 400 天前、起訖顛倒時對調；
 * 沒給日期時預設最近 30 天。
 */
export function parsePeriod(
  params: { range?: string; from?: string; to?: string },
  now = new Date(),
): DashboardPeriod {
  const today = taipeiDay(now);
  const range = parseRange(params.range);
  if (range !== "custom") {
    const days = DASHBOARD_RANGES[range];
    return { range, from: days == null ? null : today - days + 1, to: today };
  }
  const earliest = today - CUSTOM_MAX_DAYS + 1;
  const clamp = (d: number) => Math.min(today, Math.max(earliest, d));
  let from = clamp(dayOfKey(params.from) ?? today - 29);
  let to = clamp(dayOfKey(params.to) ?? today);
  if (from > to) [from, to] = [to, from];
  return { range, from, to };
}

const RANGE_TEXT = { "7": "近 7 天", "14": "近 14 天", "30": "近 30 天", all: "全部" } as const;

/** 期間的文字：「近 7 天」「全部」或「11/20–12/5」（跨年時寫年份） */
export function periodLabel(p: DashboardPeriod): string {
  if (p.range !== "custom") return RANGE_TEXT[p.range];
  const md = (d: number) => {
    const [y, m, dd] = dayKeyOf(d).split("-");
    return { y, text: `${Number(m)}/${Number(dd)}` };
  };
  const a = md(p.from ?? p.to);
  const b = md(p.to);
  if (p.from === p.to) return a.text;
  return a.y === b.y ? `${a.text}–${b.text}` : `${a.y}/${a.text}–${b.y}/${b.text}`;
}

/** 連續學習換色門檻（批次 C 41-5）：7 天起橘、30 天起紅，像火越燒越旺 */
export const STREAK_WARM_DAYS = 7;
export const STREAK_HOT_DAYS = 30;

export function streakTone(days: number): "normal" | "warm" | "hot" {
  if (days >= STREAK_HOT_DAYS) return "hot";
  if (days >= STREAK_WARM_DAYS) return "warm";
  return "normal";
}

/** 日期欄用的 YYYY-MM-DD */
export const dayInputValue = (day: number) => dayKeyOf(day);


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
  period: DashboardPeriod;
  now?: Date;
}

export interface WeakChapter {
  chapterId: number;
  label: string;
  subjectName: string;
  group?: ExamGroupId;
  wrongQuestions: number;
  accuracy: number;
}

export interface WeakTag {
  type: "dz" | "block";
  value: string;
  wrongQuestions: number;
}

export interface DashboardData {
  range: DashboardRange;
  period: DashboardPeriod;
  /** 「近 7 天」「全部」或「11/20–12/5」 */
  periodLabel: string;
  kpi: {
    answered: number;
    accuracy: number | null;
    /** 與上一段同長度期間的正確率差(百分點)；range=all 或上一段沒資料時為 null */
    accuracyDelta: number | null;
    currentMistakes: number;
    streakDays: number;
  };
  /** 作答秒數（批次 28）：期間平均與答對／答錯對照 */
  seconds: AnswerSeconds;
  daily: { day: string; label: string; correct: number; wrong: number }[];
  /** daily 每根是一天或一週（「全部」超過 60 天時） */
  dailyUnit: "day" | "week";
  weakChapters: WeakChapter[];
  weakTags: WeakTag[];
  /** 頑固題題數：累計錯 2 次以上、最近一次仍然錯（統計頁只放數字，清單在錯題本 `?min=2`，批次 30） */
  stubbornCount: number;
  /** 頑固題最多的科目（連結帶 subject，錯題本一次只顯示一科；同數照科目順序） */
  stubbornTop: { subjectId: string; name: string; count: number } | null;
  mistakesBySubject: { subjectId: string; group?: ExamGroupId; name: string; count: number }[];
}

const pct = (correct: number, total: number) =>
  total === 0 ? null : Math.round((correct / total) * 100);

export function computeDashboard(input: DashboardInput): DashboardData {
  const { states, activity, questions, tags, chapters, subjects, period } = input;
  const range = period.range;
  const now = input.now ?? new Date();
  const today = taipeiDay(now);
  const since = period.from;
  const until = period.to;
  // 前一段＝緊接在前、同樣長度的期間
  const prevSince = since == null ? null : since - (until - since + 1);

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
      : sumDays(since, until);
  const answered = cur.correct + cur.wrong;
  const accuracy = pct(cur.correct, answered);
  const prev = since == null || prevSince == null ? { correct: 0, wrong: 0 } : sumDays(prevSince, since - 1);
  const prevAccuracy = pct(prev.correct, prev.correct + prev.wrong);
  const currentMistakeIds = selectCurrentMistakeIds(states);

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
  const chartLen = until - chartFrom + 1;
  const bucket = chartLen > 60 ? 7 : 1;
  const bars = Math.ceil(chartLen / bucket);
  const dailyBars = Array.from({ length: bars }, (_, i) => {
    // 最後一根對齊期間最後一天，第一根可能不滿一週
    const end = until - (bars - 1 - i) * bucket;
    const start = Math.max(chartFrom, end - bucket + 1);
    const v = sumDays(start, end);
    const day = dayKeyOf(start);
    const [, m, dd] = day.split("-");
    return { day, label: `${Number(m)}/${Number(dd)}`, correct: v.correct, wrong: v.wrong };
  });
  const dailyUnit: "day" | "week" = bucket === 7 ? "week" : "day";

  // ===== 弱點章節：期間內做過、最近一次答錯的題數 >= WEAK_SPOT_MIN =====
  // 作答狀態只記每題最後一次作答日：期間＝最後一次作答落在期間內的題
  const inRange = states.filter((s) => (since == null || s.lastDay >= since) && s.lastDay <= until);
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
      const subject = subjectById.get(c.subject_id);
      return [
        {
          chapterId,
          label: `${c.chapter_no} ${c.title}`,
          group: subject && subjectGroup(subject),
          subjectName: subject?.name ?? c.subject_id,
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
  const stubbornIds = currentMistakeIds.filter((id) => (history.get(id)?.wrongCount ?? 0) >= 2);
  const stubbornCount = stubbornIds.length;
  const stubbornBySubject = new Map<string, number>();
  for (const id of stubbornIds) {
    const q = questionById.get(id);
    const s = q ? subjectIdOf(q, chapterById) : UNCATEGORIZED;
    if (s === UNCATEGORIZED) continue;
    stubbornBySubject.set(s, (stubbornBySubject.get(s) ?? 0) + 1);
  }
  let stubbornTop: DashboardData["stubbornTop"] = null;
  for (const subj of subjects) {
    const n = stubbornBySubject.get(subj.id) ?? 0;
    if (n > 0 && (!stubbornTop || n > stubbornTop.count)) stubbornTop = { subjectId: subj.id, name: subj.name, count: n };
  }

  // ===== 各科目前錯題數 =====
  const subjectCounts = new Map<string, number>();
  for (const id of currentMistakeIds) {
    const q = questionById.get(id);
    const s = q ? subjectIdOf(q, chapterById) : UNCATEGORIZED;
    subjectCounts.set(s, (subjectCounts.get(s) ?? 0) + 1);
  }
  const mistakesBySubject = [...subjectCounts.entries()]
    .map(([subjectId, count]) => {
      const subject = subjectById.get(subjectId);
      return { subjectId, group: subject && subjectGroup(subject), name: subject?.name ?? "未分類", count };
    })
    .sort((a, b) => b.count - a.count);

  return {
    range,
    period,
    periodLabel: periodLabel(period),
    kpi: {
      answered,
      accuracy,
      accuracyDelta: accuracy != null && prevAccuracy != null ? accuracy - prevAccuracy : null,
      currentMistakes: currentMistakeIds.length,
      streakDays,
    },
    seconds: computeAnswerSeconds(states, activity, period),
    daily: dailyBars,
    dailyUnit,
    weakChapters,
    weakTags,
    stubbornCount,
    stubbornTop,
    mistakesBySubject,
  };
}

/** 首頁「這週」卡：近 7 天與再前 7 天的作答數、正確率（只用 user_activity.days，不查資料庫） */
export interface WeekCompare {
  /** 近 7 天每日作答（舊到新） */
  daily: { label: string; total: number }[];
  answered: number;
  accuracy: number | null;
  /** 上週（再前 7 天）；沒有任何作答時 null，卡片就只顯示這週 */
  prev: { answered: number; accuracy: number | null } | null;
}

export function computeWeekCompare(activity: UserActivity | null, now = new Date()): WeekCompare {
  const today = taipeiDay(now);
  const days = activity?.days ?? new Map<number, { correct: number; wrong: number }>();
  const sum = (from: number, to: number) => {
    let correct = 0;
    let wrong = 0;
    for (let d = from; d <= to; d++) {
      const v = days.get(d);
      if (!v) continue;
      correct += v.correct;
      wrong += v.wrong;
    }
    return { correct, wrong };
  };
  const daily = Array.from({ length: 7 }, (_, i) => {
    const d = today - 6 + i;
    const v = days.get(d);
    const [, m, dd] = dayKeyOf(d).split("-");
    return { label: `${Number(m)}/${Number(dd)}`, total: v ? v.correct + v.wrong : 0 };
  });
  const cur = sum(today - 6, today);
  const prevSum = sum(today - 13, today - 7);
  const prevTotal = prevSum.correct + prevSum.wrong;
  return {
    daily,
    answered: cur.correct + cur.wrong,
    accuracy: pct(cur.correct, cur.correct + cur.wrong),
    prev: prevTotal === 0 ? null : { answered: prevTotal, accuracy: pct(prevSum.correct, prevTotal) },
  };
}

/** 給 loader 用：期間內做過、最近一次答錯的題目 id(只需要查這些題的 tags) */
export function wrongIdsInRange(states: QuestionState[], period: DashboardPeriod) {
  return states
    .filter((s) => !s.lastCorrect && (period.from == null || s.lastDay >= period.from) && s.lastDay <= period.to)
    .map((s) => s.questionId);
}
