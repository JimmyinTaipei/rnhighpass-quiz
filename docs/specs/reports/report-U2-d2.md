# U2-d2　題目回答新建或追加自由筆記並保留來源

2026-12-14，Codex Astra 製作，待 A 審查

## 檔案

- src/lib/notes/access.ts 同時要求題目 AI 與自由筆記權限
- src/lib/notes/actions.ts 解析原題、帶入科目及網址
- src/lib/notes/repo.ts 標題清單只解壓未命名筆記
- src/lib/notes/format.ts 站內來源格式白名單
- src/lib/notes/export.ts 匯出連結
- src/components/notes/NoteBody.tsx 顯示來源
- src/components/notes/QuestionNotes.tsx 傳入可用來源
- src/components/notes/AskAI.tsx 傳入原問題
- src/components/notes/AnswerTransfer.tsx 新建、搜尋及追加
- scripts/test-notes-targets.mjs 驗證新建與追加
- docs/網站/收藏/個人筆記.md 轉存說明

## 驗收與用量

SQLite 10 組、tsc 通過。新建自動帶原題科目，追加保留原分類。檢查來源連結、AI 標記、帳號隔離與關閉權限

3,000 人中一成每日各開一次選擇清單，假設各 50 則自由筆記，約讀 15,000 列，存檔各寫 2 列。Supabase 新增資料表查詢 0 次

截圖 p3-free（1440、390 各淺深色）。整批最終 pnpm lint、npx tsc --noEmit、check-ui、usage-audit --strict、docs-sync-check 輸出及截圖索引見 [總報告](report-batch-notes-p3.md)

## 差異與交接

僅從題目回答操作，不在自由筆記提問。來源行保存在可編輯內文，限本站題目格式產生連結。無待決事項
