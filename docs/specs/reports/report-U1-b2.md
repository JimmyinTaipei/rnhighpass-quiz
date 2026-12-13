# U1-b2 段落標題單一筆記圖示與原文錨點（B，待 A 抽查）

## 變更
- src/components/learn/CollapsibleSection.tsx 標題旁加入一顆筆記圖示
- src/components/notes/TargetNotesDrawer.tsx 以 slug#id 直接切換指定段落
- docs/網站/收藏/個人筆記.md 更新段落和段落練習差異
- docs/網站/收藏/收藏知識頁.md 說明引用回原文

## 驗收
桌面無資料時 hover 或鍵盤聚焦顯示，觸控常駐，沿用 --tap。EmbeddedSection 不掛 CollapsibleSection，合併常考點由 summary 記錄，test-notes-targets 3/3。check-ui 無增加

整合截圖隨總報告提交。[1440 淺色](u1-b2-light-1440.png)、[1440 深色](u1-b2-dark-1440.png)、[390 淺色](u1-b2-light-390.png)、[390 深色](u1-b2-dark-390.png)。本機測試身分與 SQLite，未接正式帳號。pnpm lint、npx tsc --noEmit、check-ui、supabase-usage-audit --strict、docs-sync-check 及測試以[整批驗收紀錄](report-batch-notes-p2.md)為準。文件檢查既有 14 份 C2 文件缺對應程式

## 3,000 人用量與差異
每人每日十篇仍只需 3 萬次摘要，不隨段數倍增。開目標與寫入已含在整批估算。新增 Supabase 查詢 0，無其他待決事項
