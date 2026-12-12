// 作答狀態(D1，migration 0016；W1 擴充，migration 0027)：每人每卷一列的 user_paper_state ＋ 每人一列的 user_activity。
// 取代以前「每作答一次一列」的 user_answers。純函式，不 import server-only 模組。
//
// state 的值：[最近一次對錯 0/1, 最後一次答錯後連續答對的天數, 累計答錯, 最後作答日, 最後選項, 最後秒數, 標記]
// 舊資料長度 5（缺少秒數與標記）照常可讀，缺少欄預設 0。
// 「日」是台北時間的日序號(1970-01-01 起第幾天)，和 spaced-review.ts 的 taipeiDay 相同。

import { MARK_VALID_MASK, hasSlipMark, hasUnsureMark } from "./answer-marks";

const DAY_MS = 86_400_000;

/** 一題的最新狀態 */
export interface QuestionState {
  questionId: string;
  /** 最近一次作答是否答對 */
  lastCorrect: boolean;
  /** 最後一次答錯之後連續答對幾天(一天算一次，當天答錯過就算錯) */
  streak: number;
  /** 累計答錯次數 */
  wrongCount: number;
  /** 最後作答日(台北日序號) */
  lastDay: number;
  /** 最後選項（"A"–"D"；"" 表示「不會，看答案」） */
  lastOption: string;
  /** 最後一次作答秒數（0–300；沒計時或舊資料為 0） */
  lastSeconds?: number;
  /** 標記位元旗標（W1：1=不確定、2..16=錯因、128=手滑點錯；舊資料為 0） */
  marks?: number;
}

/** 每人一列的活動紀錄 */
export interface UserActivity {
  firstDay: number;
  lastDay: number;
  activeDays: number;
  totalCorrect: number;
  totalWrong: number;
  /** 最近 400 天：日序號 → { correct, wrong, seconds?, timedCount? }（舊 2 格資料 seconds/timedCount 為 0） */
  days: Map<number, { correct: number; wrong: number; seconds?: number; timedCount?: number }>;
}

export interface AnswerData {
  states: QuestionState[];
  activity: UserActivity | null;
}

/** 題號方格用：questionIds 裡有作答紀錄的題目 → 最近一次對或錯（沒作答過的不列） */
export function answerStatusMap(
  states: QuestionState[],
  questionIds: readonly string[],
): Record<string, "correct" | "wrong"> {
  const wanted = new Set(questionIds);
  const out: Record<string, "correct" | "wrong"> = {};
  for (const s of states) {
    if (wanted.has(s.questionId)) out[s.questionId] = s.lastCorrect ? "correct" : "wrong";
  }
  return out;
}

export const EMPTY_ANSWER_DATA: AnswerData = { states: [], activity: null };

type RawEntry = [number, number, number, number, string, number?, number?];

/** user_paper_state 的列 → 每題一筆（相容舊 5 格與 W1 7 格） */
export function parsePaperStates(rows: { paper: string; state: Record<string, unknown> }[]): QuestionState[] {
  const out: QuestionState[] = [];
  for (const row of rows) {
    for (const [key, value] of Object.entries(row.state ?? {})) {
      if (!Array.isArray(value)) continue;
      const [ok, streak, wrong, day, opt, secs, marks] = value as RawEntry;
      out.push({
        questionId: `${row.paper}_${key}`,
        lastCorrect: ok === 1,
        streak: Number(streak) || 0,
        wrongCount: Number(wrong) || 0,
        lastDay: Number(day) || 0,
        lastOption: typeof opt === "string" ? opt : "",
        lastSeconds: Number(secs) || 0,
        marks: Number(marks) & MARK_VALID_MASK,
      });
    }
  }
  return out;
}

export function parseActivity(row: {
  first_day: number;
  last_day: number;
  active_days: number;
  total_correct: number;
  total_wrong: number;
  days: Record<string, unknown>;
} | null): UserActivity | null {
  if (!row) return null;
  const days = new Map<number, { correct: number; wrong: number; seconds: number; timedCount: number }>();
  for (const [k, v] of Object.entries(row.days ?? {})) {
    if (!Array.isArray(v)) continue;
    days.set(Number(k), {
      correct: Number(v[0]) || 0,
      wrong: Number(v[1]) || 0,
      seconds: Number(v[2]) || 0,
      timedCount: Number(v[3]) || 0,
    });
  }
  return {
    firstDay: row.first_day,
    lastDay: row.last_day,
    activeDays: row.active_days,
    totalCorrect: row.total_correct,
    totalWrong: row.total_wrong,
    days,
  };
}

/** 日序號 → ISO 時間字串(取台北中午，任何時區顯示都是同一天) */
export function dayToIso(day: number): string {
  const d = new Date(day * DAY_MS).toISOString().slice(0, 10);
  return `${d}T12:00:00+08:00`;
}

/** 目前的錯題 = 最近一次作答是錯的、且沒有「手滑點錯」標記的題目（答對後自動移出） */
export function currentMistakeIds(states: QuestionState[]): string[] {
  return states
    .filter((s) => !s.lastCorrect && !hasSlipMark(s.marks ?? 0))
    .map((s) => s.questionId);
}

/** 不確定但答對的題目 = 最近一次答對且標記了不確定 */
export function unsureCorrectIds(states: QuestionState[]): string[] {
  return states
    .filter((s) => s.lastCorrect && hasUnsureMark(s.marks ?? 0))
    .map((s) => s.questionId);
}

/** 做過的題目 */
export function answeredIds(states: QuestionState[]): string[] {
  return states.map((s) => s.questionId);
}

/** 曾答錯(任何一次答錯都算) */
export function everWrongIds(states: QuestionState[]): string[] {
  return states.filter((s) => s.wrongCount > 0).map((s) => s.questionId);
}
