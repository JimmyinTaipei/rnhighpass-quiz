# U1-b4 獨立比較表與知識庫表格共用筆記（B，待 A 抽查）

## 變更
- src/app/(site)/tables/[tableId]/page.tsx 傳入比較表 ID
- src/app/(site)/tables/knowledge/[tableId]/page.tsx 傳入知識表 ID
- src/components/tables/TableDetailLayout.tsx 頁首動作獨立於收藏資格
- src/components/notes/TargetNotesDrawer.tsx 正規化後只開一份摘要
- docs/網站/閱讀/比較表.md 說明兩種入口
- docs/知識庫/表格.md 記錄共用鍵值
- docs/網站/收藏/個人筆記.md 更新支援頁面

## 驗收
靜態清單比對 320 對均存在且 KB 鍵不重複。check-ui 無增加。內文延遲讀取，獨立頁不重掛工具列。三處操作與截圖見總報告

整合截圖隨總報告提交。[1440 淺色](u1-b4-light-1440.png)、[1440 深色](u1-b4-dark-1440.png)、[390 淺色](u1-b4-light-390.png)、[390 深色](u1-b4-dark-390.png)。本機測試身分與 SQLite，未接正式帳號。pnpm lint、npx tsc --noEmit、check-ui、supabase-usage-audit --strict、docs-sync-check 及測試以[整批驗收紀錄](report-batch-notes-p2.md)為準。文件檢查既有 14 份 C2 文件缺對應程式

## 3,000 人用量與差異
每日獨立表摘要 15,000 次。實際有 389 張比較表、320 對、69 張純 PDF，依索引支援，未寫死規格舊數字 90。新增 Supabase 查詢 0，無其他待決事項
