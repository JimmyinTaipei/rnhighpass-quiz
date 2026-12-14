# U2-c2 整張表格 AI

2026-12-14 Codex，分支 `phase5-u2-c2`，程式 `d85fa9e3`，待 A 審查

## 異動

- `src/components/learn/ArticleRenderer.tsx` 帶入出處篇名，跨篇嵌入用來源篇名
- `src/components/learn/ScrollableTable.tsx` 標記內嵌表格範圍及原始 ID
- `src/components/learn/TableReader.tsx` 限定放大視窗內的表格範圍
- `src/components/tables/ComparisonTableView.tsx` 標記比較表本體的原始 ID
- `src/components/tables/TableDetailLayout.tsx` 在兩種獨立頁共用版面標記來源及範圍
- `src/components/notes/TargetNotesDrawer.tsx` 開啟時驗權與核對正規化 ID，僅從表頭和資料列取文字，保留換行分隔
- `src/components/notes/QuestionNotes.tsx` 開放具表格權限的整表入口
- `src/components/notes/AskAI.tsx` 以 table 情境提供整表快捷問題、估價和回答管理

## 驗收

- `/tables/tbl_obs_ch01_care_models` 與 `/learn/obstetric-nursing-foundations` 內嵌、放大視窗均使用 `kb-obstetric-nursing-foundations-care-models-comparison`。先確認問 AI 收合，點擊後顯示整表快捷問題。非 DEV 僅有一般筆記
- `scripts/shot.mjs --out docs/specs/reports` 截圖 `u2-c2-{standalone,inline,reader}-{light,dark}-{1440,390}.png`，非 DEV 將前綴換成 `u2-c2-student-`
- 單元測試含整表 Markdown 轉義與超過 3,500 字截斷標示、配對表與單邊表、轉存來源及 AI 旗標。TypeScript 與 UI 檢查通過，其餘檢查、文件及模擬方式見 [總回報](report-batch-phase5-2.md)
- 3,000 人提問新增本站請求、D1 及 Supabase 讀寫皆 0。共用既有摘要及筆記，存檔估算已列入整批每日 900 次，無重複計算

## 範圍與交接

共用版面涵蓋兩種獨立頁，無須改個別 page.tsx。只有整張表能提問，無逐列、逐欄或儲存格模式。無待決設計
