export const NOTES_PUBLIC = true;
export const NOTES_SCOPE_PUBLIC = {
  question: true,
  kb: true,
  table: true,
  free: true,
  // 12-19 暫停：知識庫大調整（章節閱讀、Muse＋Gemini 擴充檢驗頁等）完成後再開。資料留在 D1，管理員 DEV 仍可用
  highlight: false,
} as const;
export type NoteScope = keyof typeof NOTES_SCOPE_PUBLIC;
