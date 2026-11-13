// 題目集合字典(docs/specs/question-sources.md 第三節)。畫面上的「N 題」只能用這裡的用語，
// 元件從這裡取字，不自己拼。新增顯示題數的畫面時先在規格表登記集合，再在這裡加一列。
// UI system 的 CountLabel(src/components/ui/page.tsx)讀這個檔。規格 A 實作時在這裡補說明文字等常數。

export const QUESTION_SETS = {
  S1: { name: "全題庫", word: "歷年考題" },
  S2: { name: "主章題", word: "主章" },
  S3: { name: "跨章收錄題", word: "跨章收錄" },
  S4: { name: "小節考頻", word: "歷年" },
  S5: { name: "疾病標籤題", word: "標籤" },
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

/** 章節題數兩段寫法：「主章 47 題・跨章收錄 103 題」(口徑規則 2)；沒有跨章時只寫主章 */
export function chapterCountText(main: number, cross: number): string {
  return cross > 0 ? `${questionCountText("S2", main)}・${questionCountText("S3", cross)}` : questionCountText("S2", main);
}
