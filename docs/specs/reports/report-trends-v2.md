# trends-v2 回報：國考趨勢頁佔比切換、年份區間與隱藏新章節

- 分支：`neon-trends-v2`（worktree：`../rnhighpass-quiz-d`）
- 製作者：Antigravity Neon medium（角色：B 製作）
- 日期：2026-12-13

## 1. 改了哪些檔

- `src/lib/trends.ts`：新增全域指標型別（`TrendsMetricMode`）、三種年份區間型別（`TrendsRangeKey`）、區間排序型別（`HeatmapRangeSortKey`）及純函式（`resolveTrendsRange`、`calcSharePct`、`formatSharePct`、`formatShareDeltaPp`、`computeSubjectRangeMetrics`、`computeChapterRangeMetrics`、`sortRangeHeatmapChapters`、`rankRangeTrendChapters`）；保留原有資料結構與 `getEmergingChapters` 不刪
- `src/components/exams/ExamTrendsView.tsx`：頁首新增全域「佔比（%）（預設）｜題數」與動態推導的「近 5 年（預設）｜近 3 年｜近 10 年」Segmented 控制列與分母口徑說明；同步套用於各科概況、章節熱度圖（排序改為「區間高頻｜近期升溫｜章節順序」）與升溫／降溫排行；隱藏「新出現的章」區塊並移除快速跳轉錨點
- `src/app/(site)/exams/trends/page.tsx`：同步更新頁面 `metadata.description`
- `scripts/test-trends.ts`：擴充 4 組驗證測試（同年度各科／同科目各章佔比加總 ≈ 100%、80→50 題改制下佔比穩定性、三種年份區間切片與比較基準、分母為 0 不產生 `NaN`／`Infinity`），共 10/10 通過
- `docs/網站/題目/考頻與趨勢.md`：同步更新 `/exams/trends` 支援頁面表、佔比口徑、三種年份區間比較基準與隱藏新章節說明
- `docs/specs/reports/trends-v2-*.png`：1440／390 淺深色截圖（預設「佔比＋近 5 年」與切換「題數＋近 10 年」共 8 張）

## 2. 驗收逐項結果

1. **全域指標切換（預設「佔比（%）」｜可切換「題數」）**
   - 頁首提供 `佔比（%）`（預設）｜`題數` Segmented，同步切換各科概況、章節熱度圖與升溫／降溫排行
   - 分母口徑清楚標示於工具列下方：各科概況以「當年／區間全考卷總題數」為分母，章節熱度圖與排行以「所屬科目總題數」為分母；小數顯示 1 位（如 `15.4%`，熱度格 0 題顯示 `0%`）
   - 佔比變化以百分點顯示（如 `▲ +6.9 個百分點`、`▼ −0.8 個百分點`），表頭註明「5 年佔比變化」／「3 年佔比變化」，不把相對增減與百分點混淆
   - 熱度圖五階色階依當科選定區間內最大單年佔比（或題數）計算，圖例同步顯示「本科單年最高 20.0%」／「本科單年最高 17 題」
2. **年份區間切換（`近 5 年`（預設）｜`近 3 年`｜`近 10 年`）**
   - 年份依 `trends.json` 的 `tenYears` 動態推導（桌機顯示 `近 5 年（111–115）`、`近 3 年（113–115）`、`近 10 年（106–115）`；390px 手機窄版自動精簡為 `近 5 年`、`近 3 年`、`近 10 年` 避免橫向溢出）
   - 選定區間後，各科概況 `BarPlot` 長條與小計、章節熱度圖年份欄與合計欄皆只呈現該區間資料
   - 熱度圖排序改為「區間高頻（預設）｜近期升溫｜章節順序」三項
   - 升溫／降溫排行標題與說明明確標出比較基準：選近 5 年或近 10 年比較「近 5 年（111–115）vs 前 5 年（106–110）」，選近 3 年比較「近 3 年（113–115）vs 前 3 年（110–112）」
3. **隱藏「新出現的章」區塊**
   - 畫面已不渲染 `#emerging` 區塊，快速跳轉導覽僅保留「各科概況」「章節熱度圖」「升溫／降溫排行」三項
   - `shot.mjs` DOM 驗證：`{"hasEmerging":false,"title":"國考趨勢"}`
   - `src/lib/trends.ts` 保留 `getEmergingChapters` 與 `emergingIds` 未刪
4. **測試驗證**
   - 指令：`node --experimental-strip-types scripts/test-trends.ts`
   - 結果：`全部通過（10/10）`（含佔比加總 ≈ 100%、80→50 題改制穩定性、三區間切片與比較基準、分母為 0 防呆）
5. **截圖驗收（`scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports`，`consoleErrors: []`、`exceptions: []`）**
   - 預設「佔比（%）＋近 5 年（111–115）」：
     - `trends-v2-share-5y-light-1440.png`
     - `trends-v2-share-5y-dark-1440.png`
     - `trends-v2-share-5y-light-390.png`
     - `trends-v2-share-5y-dark-390.png`
   - 切換「題數＋近 10 年（106–115）」：
     - `trends-v2-count-10y-light-1440.png`
     - `trends-v2-count-10y-dark-1440.png`
     - `trends-v2-count-10y-light-390.png`
     - `trends-v2-count-10y-dark-390.png`

## 3. 靜態檢查結果

- `npx next typegen && npx tsc --noEmit`：通過（0 errors）
- `npx eslint src/lib/trends.ts src/components/exams/ExamTrendsView.tsx "src/app/(site)/exams/trends/page.tsx" scripts/test-trends.ts`：通過（0 errors、0 warnings）
- `node scripts/check-ui.mjs`：通過（沒有增加；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（白名單外 0 新增查詢）

## 4. 3,000 人時的讀寫量

- 本頁完全讀取建置期靜態檔 `public/content-data/trends.json` 並於前端純函式計算，對 Supabase 讀寫量為 **0 次**（不新增查詢、不碰資料庫）

## 5. 跟規格不同的地方與原因

- 無功能差異；僅針對 390px 手機窄版，年份區間 Segmented 的括號年份（`（111–115）`）改用 `hidden sm:inline` 於小螢幕精簡為 `近 5 年｜近 3 年｜近 10 年`，避免按鈕超出 390px 寬度（完整起訖年份仍清楚顯示於頁首 meta 與各區塊標題）

## 6. 需要 Opus 或使用者決定的事

- 無；待 A 抽查截圖與 diff 後合併 `main`

## 7. `docs-sync-check` 輸出與已更新的說明頁

- 已更新：`docs/網站/題目/考頻與趨勢.md`
- `node scripts/docs-sync-check.mjs` 結果：
  - `src/app/(site)/exams/trends/page.tsx`、`src/components/exams/ExamTrendsView.tsx`、`src/lib/trends.ts` 對應之 `docs/網站/題目/考頻與趨勢.md` 均顯示`（已更新）`
  - 既有 14 項 `docs/知識庫/c2-*.md` 缺少對應程式為既有項目，與本包無關

## 審查（自審）

- 審查人：Antigravity Neon medium（自審，本包純前端靜態分析與視覺調整，不碰資料讀寫／登入權限／資料庫）
- 日期：2026-12-13
- 逐項核對：
  1. 全域指標切換（預設佔比、可切題數，分母口徑清楚，百分點不誤寫相對增減）：**通過**
  2. 年份區間切換（近 5 年預設、近 3 年、近 10 年動態推導，長條與表格只呈現選定區間，比較基準明確）：**通過**
  3. 隱藏「新出現的章」區塊與快速跳轉錨點（保留 `trends.ts` 資料結構與函式）：**通過**
  4. 測試擴充（10/10 通過）與文件同步（`考頻與趨勢.md` 已更新）：**通過**
  5. 1440／390 淺深色截圖檢視：無破版、無對比不足、無 Console 錯誤、無 `#emerging`：**通過**
  6. `tsc`、`eslint`、`check-ui`、`supabase-usage-audit --strict`、`docs-sync-check` 全部通過：**通過**
