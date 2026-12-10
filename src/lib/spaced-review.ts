// 間隔複習：從作答狀態(answer-state.ts)算出每題下次該複習的日子。
// 連續答對天數在寫入時由資料庫算好(migration 0016 的 apply_answer)，這裡只排日期。
// 純函式，不 import server-only 模組。
//
// 規則：
// - 複習對象：答錯過的題目，以及答對但標記「不確定」（猜對）的題目
// - 最後一次答錯 → 隔 1 天；之後連續答對 1、2、3、4 次 → 隔 3、7、14、30 天
// - 連續答對 5 次「畢業」，不再排複習(之後又答錯就重新開始)
// - W1 手滑點錯：第一次答錯（wrongCount === 1）標手滑 → 不排複習；舊錯題（wrongCount >= 2）標手滑 → 保留原排程
// - W1 猜對（不確定＋答對）：固定 1 天後再出一次（即使從沒答錯過也排入），不改連對天數與累計答錯
// 日期以台灣時間的「日」為單位，當天任何時候作答都算同一天。

import type { QuestionState } from "./answer-state";

/** 與 src/lib/answer-marks.ts 及 migration 0027 一致的位元常數（維持本檔零 runtime 匯入） */
const MARK_UNSURE = 1;
const MARK_SLIP = 128;

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;
const DAY_MS = 86_400_000;

/** 台灣時間的日序號(1970-01-01 起第幾天)，用來比較「哪一天」 */
export function taipeiDay(iso: string | Date): number {
  const t = typeof iso === "string" ? Date.parse(iso) : iso.getTime();
  return Math.floor((t + 8 * 3_600_000) / DAY_MS);
}

/**
 * 到期題的來源（批次 32b #11）：
 * - mistake：目前還在錯題本的題（最近一次答錯、沒標手滑）
 * - unsure：不確定但答對
 * - retest：其他排程到期的題（答錯後已訂正、還在 3／7／14／30 天複習中，或舊錯題標手滑但保留排程）
 */
export type ReviewKind = "mistake" | "unsure" | "retest";

export interface ReviewItem {
  questionId: string;
  kind: ReviewKind;
  /** 該複習的日(taipeiDay)；畢業的題目沒有 */
  dueDay: number;
  /** 最後一次答錯之後連續答對幾次 */
  streak: number;
}

export interface ReviewSchedule {
  /** 今天(含逾期)該複習的題目，逾期最久的在前 */
  due: ReviewItem[];
  /** 之後 7 天每天到期的題數(index 0 = 明天) */
  upcoming: number[];
  /** 連續答對 5 次、已經不用再複習的題數 */
  graduated: number;
}

export function reviewSchedule(states: QuestionState[], now = new Date()): ReviewSchedule {
  const today = taipeiDay(now);

  const items: ReviewItem[] = [];
  let graduated = 0;

  for (const s of states) {
    const marks = s.marks ?? 0;

    // 第一次答錯就標手滑點錯 → 不排複習（舊錯題 wrongCount >= 2 標手滑則保留原本排程）
    if (!s.lastCorrect && s.wrongCount === 1 && (marks & MARK_SLIP) !== 0) {
      continue;
    }

    // 猜對（不確定＋答對）：固定 1 天後再出一次（放寬 wrongCount <= 0，沒答錯過也排入）
    if (s.lastCorrect && (marks & MARK_UNSURE) !== 0) {
      items.push({ questionId: s.questionId, kind: "unsure", dueDay: s.lastDay + 1, streak: s.streak });
      continue;
    }

    if (s.wrongCount <= 0) continue;
    if (s.streak >= REVIEW_INTERVALS.length) {
      graduated++;
      continue;
    }
    const kind: ReviewKind = !s.lastCorrect && (marks & MARK_SLIP) === 0 ? "mistake" : "retest";
    items.push({ questionId: s.questionId, kind, dueDay: s.lastDay + REVIEW_INTERVALS[s.streak], streak: s.streak });
  }

  const due = items.filter((i) => i.dueDay <= today).sort((a, b) => a.dueDay - b.dueDay);
  const upcoming = Array.from({ length: 7 }, (_, d) => items.filter((i) => i.dueDay === today + d + 1).length);
  return { due, upcoming, graduated };
}

/** 「今天該複習 N 題」的組成說明，例如「到期錯題 63＋到期複習 2」；只有錯題時回 null（不用多寫） */
export function describeDueBreakdown(due: ReviewItem[]): string | null {
  const count = (k: ReviewKind) => due.filter((i) => i.kind === k).length;
  const mistake = count("mistake");
  const unsure = count("unsure");
  const retest = count("retest");
  if (unsure === 0 && retest === 0) return null;
  const parts: string[] = [];
  if (mistake > 0) parts.push(`到期錯題 ${mistake}`);
  if (unsure > 0) parts.push(`不確定但答對 ${unsure}`);
  if (retest > 0) parts.push(`到期複習 ${retest}`);
  return parts.join("＋");
}
