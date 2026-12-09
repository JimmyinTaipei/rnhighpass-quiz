import type { Question } from "./types";
import type { QuestionState } from "./answer-state";

const BONUS_ANSWER_RE = /送分|一律給分/;
const CORRECTION_ANSWER_RE = /^([A-D])\s*[(（]原/i;
const OPTION_LIST_ANSWER_RE = /^[A-D](?:\s+or\s+[A-D])*$/i;

export function isBonusAnswer(answer: string): boolean {
  return typeof answer === "string" && BONUS_ANSWER_RE.test(answer);
}

/** 驗證題目 answer 欄位是否合法：必須為送分／一律給分，或至少可解析出一個 A–D 正解字母 */
export function isValidQuestionAnswer(answer: string): boolean {
  if (typeof answer !== "string") return false;
  const trimmed = answer.trim();
  if (!trimmed) return false;
  return isBonusAnswer(trimmed) || parseAcceptedAnswers(trimmed).length > 0;
}

// 少數題目的 answer 欄位不是單一字母，例如 "B or D"（爭議題）、
// "A(原為C)"（更正題，A 才是現在的正解）、"送分"／"一律給分"（送分題，沒有單一正解）。
export function parseAcceptedAnswers(answer: string): string[] {
  if (typeof answer !== "string") return [];
  const trimmed = answer.trim();
  if (!trimmed || isBonusAnswer(trimmed)) return [];
  const correctionMatch = trimmed.match(CORRECTION_ANSWER_RE);
  if (correctionMatch) return [correctionMatch[1].toUpperCase()];
  if (OPTION_LIST_ANSWER_RE.test(trimmed)) {
    const letters = trimmed.split(/\s+or\s+/i).map((s) => s.toUpperCase());
    return [...new Set(letters)];
  }
  return [];
}

export function isAnswerCorrect(answer: string, selected: string): boolean {
  if (isBonusAnswer(answer)) return true; // 送分／一律給分：選什麼都算對
  const accepted = parseAcceptedAnswers(answer);
  if (accepted.length === 0) {
    if (process.env.NODE_ENV === "development") {
      console.warn(`[quiz-utils] 無法解析題目答案：${JSON.stringify(answer)}`);
    }
    return false;
  }
  const normalized = typeof selected === "string" ? selected.trim().toUpperCase() : "";
  return accepted.includes(normalized);
}

export interface ChapterStat {
  chapterId: number;
  answered: number;
  correct: number;
  accuracy: number; // 0-100，answered 為 0 時是 0
}

/**
 * 各章節「已作答題目」的正確率(以每題最近一次作答為準)。
 * chapterOf 決定題目算在哪一章：統計頁用 topics 的章節，才會和
 * chapter_question_counts(涵蓋率的分母)一致。
 */
export function computeChapterStats(
  questionIds: string[],
  states: QuestionState[],
  chapterOf: (questionId: string) => number | null,
): ChapterStat[] {
  const latest = new Map(states.map((s) => [s.questionId, s]));
  const byChapter = new Map<number, { answered: number; correct: number }>();

  for (const id of questionIds) {
    const chapterId = chapterOf(id);
    const answer = latest.get(id);
    if (chapterId == null || !answer) continue;
    const bucket = byChapter.get(chapterId) ?? { answered: 0, correct: 0 };
    bucket.answered += 1;
    if (answer.lastCorrect) bucket.correct += 1;
    byChapter.set(chapterId, bucket);
  }

  return [...byChapter.entries()].map(([chapterId, s]) => ({
    chapterId,
    answered: s.answered,
    correct: s.correct,
    accuracy: s.answered === 0 ? 0 : Math.round((s.correct / s.answered) * 100),
  }));
}

// ===== 選項打亂 =====

export const OPTION_KEYS = ["A", "B", "C", "D"] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

type OptionFields = Pick<Question, "option_a" | "option_b" | "option_c" | "option_d">;

/**
 * 產生一組打亂後的選項順序(陣列內容是「原始」字母，陣列位置是顯示位置)。
 *
 * 選項有空白的題目不打亂：那是整題(含選項)都印在掃描圖裡的題目，
 * 圖上的 A–D 位置是固定的，打亂會讓顯示字母跟圖對不起來。
 */
export function shuffledOptionOrder(question: OptionFields & { id?: string }, seed?: number): OptionKey[] {
  const order: OptionKey[] = [...OPTION_KEYS];
  const texts = [question.option_a, question.option_b, question.option_c, question.option_d];
  if (texts.some((t) => !t || !t.trim())) return order;
  // 給了種子（批次 27e）：順序由「題號＋種子」決定，同一組輸入永遠洗出同一個順序；沒給就是亂數
  const rand = seed === undefined ? Math.random : seededRandom(hashString(question.id ?? "") ^ seed);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** 字串 → 32 位元整數（FNV-1a） */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** 可重現的亂數（mulberry32）：同一個種子，每次呼叫序列都一樣 */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates 洗牌，回傳新陣列 */
export function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
