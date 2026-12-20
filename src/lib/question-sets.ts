// 題目集合字典(docs/specs/question-sources.md 第三節)。畫面上的「N 題」只能用這裡的用語，
// 元件從這裡取字，不自己拼。新增顯示題數的畫面時先在規格表登記集合，再在這裡加一列。
// UI system 的 CountLabel(src/components/ui/page.tsx)讀這個檔。規格 A 實作時在這裡補說明文字等常數。

export const QUESTION_SETS = {
  S1: { name: "全題庫", word: "歷年考題" },
  S2: { name: "本章題目", word: "本章題目" },
  S3: { name: "跨章收錄題", word: "跨章收錄" },
  S4: { name: "小節考頻", word: "歷年" },
  S5: { name: "疾病標籤題", word: "相關考題" },
  S6: { name: "知識頁對照題", word: "相關考題" },
  S7: { name: "段落練習題", word: "本段練習" },
  S8: { name: "表格引用題", word: "用到這張表的題" },
  S9: { name: "考卷", word: "" },
  P1: { name: "錯題", word: "錯題" },
  P2: { name: "收藏", word: "收藏" },
  P3: { name: "今天該複習", word: "待複習" },
} as const;

export type QuestionSetCode = keyof typeof QUESTION_SETS;

/** 「主章 47 題」「相關考題 140 題」「12 題」(考卷沒有前綴) */
export function questionCountText(set: QuestionSetCode, count: number): string {
  const word = QUESTION_SETS[set].word;
  const n = `${count.toLocaleString("zh-TW")} 題`;
  return word ? `${word} ${n}` : n;
}

/** 小卡顯示疾病標籤跨全站梯次的題數，與頁面範圍無關 */
export function diseaseHistoryCountText(count: number): string {
  return `歷年 ${questionCountText("S9", count)}`;
}

/** 章節題數兩段寫法：「主章 47 題・跨章收錄 103 題」(口徑規則 2)；沒有跨章時只寫主章 */
export function chapterCountText(main: number, cross: number): string {
  return cross > 0 ? `${questionCountText("S2", main)}・${questionCountText("S3", cross)}` : questionCountText("S2", main);
}

/** 只放得下一個數字的地方(章節格、側欄)顯示本章題目數，科目頁標題列放這句說明(口徑規則 2) */
export const MAIN_COUNT_NOTE = "題數為本章題目；跨章收錄的題目在章節內另列";

/** 知識頁頁首下方的說明(規格第五節第 1 段) */
export const ARTICLE_SLOT_NOTE = "段落練習是從相關考題挑出與該段最接近的題目，兩邊題目不完全相同";

/** 受梯次範圍影響的數字：「範圍內 12 題／主章 47 題」(口徑規則 5)；範圍等於全部時只寫後半 */
export function rangeCountText(set: QuestionSetCode, shown: number, total: number): string {
  const full = questionCountText(set, total);
  return shown === total ? full : `範圍內 ${shown.toLocaleString("zh-TW")} 題／${full}`;
}

/** 章節頁篩梯次後的頁首：「範圍內：主章 8 題・跨章收錄 23 題」(兩個數都是篩過的；2026-12-04 使用者決定不附全部的數字) */
export function rangeChapterCountText(main: number, cross: number): string {
  return `範圍內：${chapterCountText(main, cross)}`;
}

/** 全域範圍篩選後的兩段題數：「範圍內 X 題／歷年 Y 題」(規格 D 第五節) */
export function scopeCountText(shown: number, total: number): string {
  return `範圍內 ${shown.toLocaleString("zh-TW")} 題／歷年 ${total.toLocaleString("zh-TW")} 題`;
}

/** 章節頁套用梯次範圍時的題數：「範圍內 X 題／歷年 Y 題（主章）・跨章收錄 A／B 題」(沒有跨章時只寫前段) */
export function scopeChapterCountText(
  shownMain: number,
  totalMain: number,
  shownCross: number,
  totalCross: number,
): string {
  const mainPart = scopeCountText(shownMain, totalMain);
  if (totalCross === 0) return mainPart;
  return `${mainPart}（本章題目）・跨章收錄 ${shownCross.toLocaleString("zh-TW")}／${totalCross.toLocaleString("zh-TW")} 題`;
}

/** 考點總覽章頁首：「歷年 150 題（含跨章收錄）」(口徑規則 3) */
export function chapterFrequencyText(count: number): string {
  return `${questionCountText("S4", count)}（含跨章收錄）`;
}

/** 知識庫首頁、系統頁的聯集數字：「相關考題 340 題（不重複）」(口徑規則 6) */
export function unionCountText(count: number): string {
  return `${questionCountText("S6", count)}（不重複）`;
}

/** 章節小節對應知識頁段落的題數：「相關考題 12 題」(D5) */
export function relatedSectionCountText(count: number): string {
  return `相關考題 ${count.toLocaleString("zh-TW")} 題`;
}

/** 科目頁章節卡主章題數：「本章 62 題」（R4） */
export function chapterCardCountText(count: number): string {
  return `本章 ${questionCountText("S9", count)}`;
}

/** 科目頁章節卡已答題數：「已答 8 題」（R4） */
export function answeredCountText(count: number): string {
  return `已答 ${questionCountText("S9", count)}`;
}
