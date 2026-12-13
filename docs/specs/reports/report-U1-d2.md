# U1-d2　置頂、科目整理與更新排序

2026-12-14，Codex Astra 製作，待 A 審查

## 檔案

- src/lib/notes/repo.ts 限定整理欄位與本人 ID
- src/lib/notes/actions.ts 依來源驗權
- src/lib/notes/collection.ts 群組與組內排序
- src/components/notes/NotesBook.tsx 辨識只改科目、同步小計
- src/components/notes/SavedNote.tsx 置頂選單與圖示
- src/components/notes/QuestionNotes.tsx 同步內容頁排序
- scripts/test-notes-targets.mjs 驗證 SQL 與隔離
- docs/網站/收藏/個人筆記.md 更新排序說明

## 驗收與用量

SQLite 7 組與 test-notes-book 4 組通過，包含搜尋失去命中、末頁刪除、置頂優先及改科目不碰內文欄位

3,000 人每日各 5 次寫入內含整理，每次整理寫 1 列，不重算用量，跨頁重排另讀清單。Supabase 新增資料表查詢 0 次

截圖 p3-book（1440、390 各淺深色）。整批最終 pnpm lint、npx tsc --noEmit、check-ui、usage-audit --strict、docs-sync-check 輸出及截圖索引見 [總報告](report-batch-notes-p3.md)

## 差異與交接

科目只允許自由筆記改，原文來源沿用伺服器索引。無待決事項
