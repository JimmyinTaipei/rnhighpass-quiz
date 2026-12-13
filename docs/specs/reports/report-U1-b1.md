# U1-b1 知識庫整篇筆記與段落總覽（B，待 A 抽查）

## 變更
- src/components/learn/ArticleShell.tsx 在正文與知識面板各掛一次筆記狀態
- src/components/learn/ArticleView.tsx 頁首星號旁新增一個入口
- src/components/notes/TargetNotesDrawer.tsx 共用 Sheet、段落清單與依需要載入的編輯區
- docs/網站/閱讀/知識頁.md 補頁首操作
- docs/網站/閱讀/知識面板.md 補面板操作
- docs/網站/收藏/個人筆記.md 更新支援表

## 驗收
產科護理概論實頁開啟，摘要 1 次，打開抽屜後指定目標內文 1 次。整篇與段落總覽可切換，沿用 Sheet 焦點及 Esc。tsc、check-ui 通過

整合截圖隨總報告提交。[1440 淺色](u1-b1-light-1440.png)、[1440 深色](u1-b1-dark-1440.png)、[390 淺色](u1-b1-light-390.png)、[390 深色](u1-b1-dark-390.png)。本機測試身分與 SQLite，未接正式帳號。pnpm lint、npx tsc --noEmit、check-ui、supabase-usage-audit --strict、docs-sync-check 及測試以[整批驗收紀錄](report-batch-notes-p2.md)為準。文件檢查既有 14 份 C2 文件缺對應程式

## 3,000 人用量與差異
每日 3 萬次文章摘要，段落和表格共用。各來源合計每日 2.4 萬次內文讀取、9 千次異動。未改靜態路由。新增 Supabase 查詢 0，無其他待決事項
