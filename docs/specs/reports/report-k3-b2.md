# K3-b2　共用額度及帳號隔離　d5b331fd

- `database/d1-notes/migrations/0003_highlights.sql`　原樣擷取第五節 SQL
- `src/lib/notes/highlights-repo.ts`　靜態索引、字數及位移驗證，原子寫入與版本條件
- `src/lib/notes/highlights-actions.ts`　四個入口都走 withNotes("highlight")，必須提供 expectedUserId
- `src/components/notes/HighlightLayer.tsx`　以帳號及文章區隔，一次讀取，寫入成功才畫
- `src/lib/actions.ts`　deleteMyData 於本人 RPC 成功後呼叫共用清除
- `src/lib/notes/db.ts`　既有清除 batch 增為四表
- `scripts/test-highlights-d1.mjs`　記憶體 SQLite 執行三份 migration 與真實 actions，替換登入、RPC、binding

`pnpm exec wrangler d1 migrations apply NOTES_DB --local` 在全新 D 工作樹本機 0001～0003 成功。未碰遠端。 `node scripts/test-highlights-d1.mjs` 5/5，覆蓋第二個客戶端重新載入、每頁一查、1 MiB 最末空間、滿額刪除、復原重新驗額度、關閉、模擬考、換帳號與 deleteMyData 隔離。以兩個獨立模組模擬裝置。

3,000 人每日各讀 10 篇、異動 10 筆，約 3 萬次查詢、最多約 90 萬列讀取、6 萬列寫入（含 trigger）。每人 100 筆以 0.5 KB 估約 150 MB。strict 通過，無新增 Supabase 查詢。大小計完整欄位 UTF-8 JSON（不含計數器），色名長度改變亦計費。失效資料依本人、文章、ID、版本刪除，避免舊段落消失後不能清除。無開關變更。A 部署窗口需先有 0003 才能使用新版清除。

整批檢查指令、截圖與說明頁清單見 [第四階段總結](report-batch-phase4.md)。待 A 獨立審查，無其他待決事項。
