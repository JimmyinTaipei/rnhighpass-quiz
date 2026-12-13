# U2-d1　同題 AI 追加與並行寫入保護

2026-12-14，Codex Astra 製作，待 A 審查

## 檔案

- src/lib/notes/actions.ts 驗證 AI 與目標
- src/lib/notes/repo.ts 重讀及條件更新
- src/lib/notes/format.ts 問答分隔線
- src/components/notes/QuestionNotes.tsx 同步筆記快取
- src/components/notes/AskAI.tsx 保留新建、編輯與選取
- src/components/notes/AnswerTransfer.tsx 選擇與超限提示
- scripts/test-notes-targets.mjs 追加測試
- docs/網站/收藏/個人筆記.md 使用說明

## 驗收與用量

SQLite 9 組、tsc 通過。驗證他人與異題、8 KiB、降低個人額度模擬空間不足、並行追加和 AI 標記。問答操作列用固定範例驗收

3,000 人中假設一成每天追加 5 次，1,500 次各讀 1 則及用量設定，寫 2 列，併入每日異動。Supabase 新增資料表查詢 0 次

截圖 p3-append（1440、390 各淺深色）。整批最終 pnpm lint、npx tsc --noEmit、check-ui、usage-audit --strict、docs-sync-check 輸出及截圖索引見 [總報告](report-batch-notes-p3.md)

## 差異與交接

目前只開發題目 AI 入口。知識庫、表格待第五階段。無待決事項
