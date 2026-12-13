# U1-b3 內嵌表格與放大閱讀共用筆記（B，待 A 抽查）

## 變更
- src/components/learn/ScrollableTable.tsx 開放時將工具列移到表頭上方，避免擋住欄名
- src/components/learn/TableReader.tsx 放大閱讀標頭加入入口
- src/components/notes/TargetNotesDrawer.tsx 同一表格同步標記和內文
- src/components/ui/overlays.tsx Sheet 可掛入原生 dialog，取消事件只關閉最上層
- docs/網站/UI/元件.md 說明巢狀對話框
- docs/網站/收藏/個人筆記.md 更新支援表
- docs/網站/收藏/收藏表格.md 說明筆記與收藏獨立

## 驗收
tsc 與 check-ui 通過。工具列與閱讀器皆經 tablePairKey，沿用整篇的摘要及內文快取。放大閱讀由桌面既有入口進入，手機直接從內嵌表操作，跨入口編刪見總報告

整合截圖隨總報告提交。[1440 淺色](u1-b3-light-1440.png)、[1440 深色](u1-b3-dark-1440.png)、[390 淺色](u1-b3-light-390.png)、[390 深色](u1-b3-dark-390.png)。本機測試身分與 SQLite，未接正式帳號。pnpm lint、npx tsc --noEmit、check-ui、supabase-usage-audit --strict、docs-sync-check 及測試以[整批驗收紀錄](report-batch-notes-p2.md)為準。文件檢查既有 14 份 C2 文件缺對應程式

## 3,000 人用量與差異
每人每日十篇包含任意張表，仍共 3 萬次摘要，開放大閱讀不重讀已載入的表格筆記。新增 Supabase 查詢 0，無其他待決事項
