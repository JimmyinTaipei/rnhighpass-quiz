// 批次 28：做題統計的「錯在哪」與「作答秒數」。純函式，不碰資料庫；
// 輸入是 /stats 已載入的 states 與 activity，不新增任何查詢。

import {
  ERROR_REASON_OPTIONS,
  hasAnyReasonMark,
  hasSlipMark,
  type ErrorReasonBit,
} from "./answer-marks";
import { currentMistakeIds, type QuestionState, type UserActivity } from "./answer-state";
import type { DashboardPeriod } from "./dashboard";

/** 某個原因（或未標記）題數最多的科目：錯題本一次只顯示一科，連結帶這科，點進去的數字才對得上 */
export interface TopSubject {
  subjectId: string;
  count: number;
}

export interface MistakeReasonRow {
  bit: ErrorReasonBit;
  label: string;
  count: number;
  top: TopSubject | null;
}

export interface MistakeReasons {
  /** 目前錯題數（已排除手滑點錯） */
  total: number;
  /** 4 個錯因，可複選，各列加總可大於 total；順序同 ERROR_REASON_OPTIONS */
  rows: MistakeReasonRow[];
  /** 目前錯題中，1–4 錯因都沒標的題數 */
  unmarked: number;
  unmarkedTop: TopSubject | null;
  /** 最近一次答錯、但標了「手滑點錯」而不在錯題本的題數 */
  slip: number;
}

/** 題數最多的科目；同數取 subjectOrder 較前面的（與錯題本 busiestSubject 一致） */
function topOf(counts: Map<string, number>, subjectOrder: readonly string[]): TopSubject | null {
  let best: TopSubject | null = null;
  for (const id of subjectOrder) {
    const c = counts.get(id) ?? 0;
    if (c > (best?.count ?? 0)) best = { subjectId: id, count: c };
  }
  return best;
}

/**
 * 目前錯題本（排除手滑）依錯因統計；一題可以同時計入多個原因。
 * subjectOf／subjectOrder 有給時，另算每個原因題數最多的科目（連結用）。
 */
export function computeMistakeReasons(
  states: QuestionState[],
  subjectOf?: (questionId: string) => string | null,
  subjectOrder: readonly string[] = [],
): MistakeReasons {
  const ids = new Set(currentMistakeIds(states));
  const rows: MistakeReasonRow[] = ERROR_REASON_OPTIONS.map((opt) => ({ bit: opt.bit, label: opt.label, count: 0, top: null }));
  const bySubject = rows.map(() => new Map<string, number>());
  const unmarkedBySubject = new Map<string, number>();
  const bump = (m: Map<string, number>, k: string | null) => {
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  };
  let total = 0;
  let unmarked = 0;
  let slip = 0;
  for (const s of states) {
    const marks = s.marks ?? 0;
    if (!s.lastCorrect && hasSlipMark(marks)) slip += 1;
    if (!ids.has(s.questionId)) continue;
    total += 1;
    const subject = subjectOf ? subjectOf(s.questionId) : null;
    if (!hasAnyReasonMark(marks)) {
      unmarked += 1;
      bump(unmarkedBySubject, subject);
    }
    rows.forEach((row, i) => {
      if ((marks & row.bit) !== 0) {
        row.count += 1;
        bump(bySubject[i], subject);
      }
    });
  }
  rows.forEach((row, i) => {
    row.top = topOf(bySubject[i], subjectOrder);
  });
  return { total, rows, unmarked, unmarkedTop: topOf(unmarkedBySubject, subjectOrder), slip };
}

export interface AnswerSeconds {
  /** 期間內有計時的題次數（各日 timedCount 總和）；0 代表沒有資料 */
  timedCount: number;
  /** 期間平均每題秒數（各日 seconds 總和 ÷ timedCount 總和）；timedCount 為 0 時 null */
  avgSeconds: number | null;
  /** 最後一次作答在期間內、有秒數的題：答對／答錯各自的平均與題數 */
  correct: { avg: number | null; count: number };
  wrong: { avg: number | null; count: number };
}

const mean = (values: number[]) =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

export function computeAnswerSeconds(
  states: QuestionState[],
  activity: UserActivity | null,
  period: DashboardPeriod,
): AnswerSeconds {
  const inPeriod = (day: number) => (period.from == null || day >= period.from) && day <= period.to;

  let seconds = 0;
  let timedCount = 0;
  for (const [day, v] of activity?.days ?? []) {
    if (!inPeriod(day)) continue;
    seconds += v.seconds ?? 0;
    timedCount += v.timedCount ?? 0;
  }

  const correct: number[] = [];
  const wrong: number[] = [];
  for (const s of states) {
    const sec = s.lastSeconds ?? 0;
    if (sec <= 0 || !inPeriod(s.lastDay)) continue;
    (s.lastCorrect ? correct : wrong).push(sec);
  }

  return {
    timedCount,
    avgSeconds: timedCount > 0 ? seconds / timedCount : null,
    correct: { avg: mean(correct), count: correct.length },
    wrong: { avg: mean(wrong), count: wrong.length },
  };
}

/** 60 秒以下「42 秒」，以上「1 分 12 秒」（先四捨五入到整秒） */
export function formatSeconds(value: number): string {
  const total = Math.round(value);
  if (total <= 60) return `${total} 秒`;
  return `${Math.floor(total / 60)} 分 ${total % 60} 秒`;
}
