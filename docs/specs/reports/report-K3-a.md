# K3-a　個人筆記四色背景與自訂字色對比補償

2026-12-14，Codex Astra 製作，待 A 審查

## 檔案

- src/app/globals.css 淺深色 token
- src/lib/notes/contrast.ts 依底色補償
- src/lib/notes/repo.ts 換色白名單
- src/lib/notes/collection.ts 傳回命中底色
- src/components/notes/NotesBook.tsx 摘要底色
- src/components/notes/NoteBody.tsx 自訂字色
- src/components/notes/SavedNote.tsx 選色及還原
- scripts/test-notes-targets.mjs 換色測試
- scripts/test-notes-contrast.mjs 實際 token 對比
- docs/網站/UI/設計規範.md 補四色
- docs/網站/收藏/個人筆記.md 補操作

## 驗收與用量

node scripts/test-notes-contrast.mjs 讀取 globals.css，32 組固定配色最低 5.33，32,768 組補償後自訂色都達 4.5。SQLite 8 組、check-ui、tsc 通過

3,000 人每日各 5 次異動含換色，每次換色只寫 1 列，補償在裝置端。Supabase 新增資料表查詢 0 次

截圖 p3-colors（1440、390 各淺深色）。整批最終 pnpm lint、npx tsc --noEmit、check-ui、usage-audit --strict、docs-sync-check 輸出及截圖索引見 [總報告](report-batch-notes-p3.md)

## 差異與交接

編輯區仍為預設底色。僅筆記選單、卡片與收藏本摘要套用，無原文螢光。無待決事項
