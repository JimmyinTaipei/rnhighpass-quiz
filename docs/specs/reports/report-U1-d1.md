# U1-d1　收藏本自由筆記與本機驗證的 D1 0002

2026-12-14，Codex Astra 製作，待 A 審查

## 檔案

- database/d1-notes/migrations/0002_notes_meta.sql 新增三欄與索引
- src/lib/notes/actions.ts 限定自由筆記入口
- src/lib/notes/repo.ts 驗證標題、科目、大小及本人資料
- src/lib/notes/sources.ts 新增自由來源
- src/lib/notes/collection.ts 依筆記 ID 分組、搜尋
- src/lib/notes/origins.ts 排除自由筆記的表格解析
- src/lib/notes/export.ts 匯出標題
- src/components/notes/NotesBook.tsx 建立、編輯、確認刪除
- scripts/test-notes-targets.mjs SQLite 整合測試
- scripts/test-notes-book.ts 來源小計
- docs/網站/收藏/個人筆記.md 補欄位與支援頁面
- docs/網站/收藏/收藏本.md 補入口

## 驗收與用量

node scripts/test-notes-targets.mjs 6 組通過。記憶體 SQLite 由 0001 帶舊列升級，驗證預設值、跨帳號、關閉來源、搜尋、匯出與 8 KiB。自由筆記無問 AI 入口

3,000 人每日各 5 次異動共 15,000 次，通常寫 2 列。每次重讀清單按 300 列估算。Supabase 新增資料表查詢 0 次

截圖 p3-create、p3-book（1440、390 各淺深色）。整批最終 pnpm lint、npx tsc --noEmit、check-ui、usage-audit --strict、docs-sync-check 輸出及截圖索引見 [總報告](report-batch-notes-p3.md)

## 差異與交接

標題計入單則 UTF-8，總額沿用 gzip 內文。無待決設計。0002 和本包必由 A 獨立審查，遠端尚未套用
