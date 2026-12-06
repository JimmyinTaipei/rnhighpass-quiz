# B-4 回報：比較表收藏與「開啟獨立頁面」正式頁收斂

- 分支：`b-4-table-canonical`（自 `a-6-archived-plan` `18b932f` 切出，含 A-5 收藏本與 A-6）
- 工作目錄：`../rnhighpass-quiz-s1`（port 3300）
- 日期：2026-12-06
- 資料庫：不寫 migration、不改資料庫、`supabase-usage-audit --strict` 0 新增查詢

## 1. 改了哪些檔

- `src/lib/table-pairs.ts`：沿用建置期對照檔 `src/data/table-pairs.json`（由 `scripts/table-merge.mjs pairs` 依題庫 repo `tables/merge-ledger.json` 的 294 筆 `merged` 產生，執行時不讀題庫 repo），新增 `canonicalTableHref()`、`favoriteTableIdForPdf()`、`mergedKnowledgeTableRedirect()` 與 `resolveTableFavorite()`；補上 `with { type: "json" }` 供 Node 22 原生 ESM 單元測試直接載入。
- `src/proxy.ts`：在公開路徑攔截已合併知識頁表格的舊網址 `/tables/knowledge/<kb-…>`，透過 `mergedKnowledgeTableRedirect()` 回傳 HTTP 307 轉址到正式頁 `/tables/<tbl_…>`（保留 `?returnTo=…` 等 query string，且免多打一次 Supabase `getClaims()`）。
- `src/components/tables/TableDetailLayout.tsx`（新增）：抽離比較表頁（`/tables/[tableId]`）與僅知識頁表格頁（`/tables/knowledge/[tableId]`）共用的版面元件（`<Card>` 外框、`TableBackLink`、`PageHeader`、副標、收藏星號與 `出自〈知識頁〉` 出處列），全面使用 UI token。
- `src/app/(site)/tables/[tableId]/page.tsx`：改用 `TableDetailLayout`；已合併的 294 張傳入 `favoriteId={favoriteTableIdForPdf(table.id)}`（對應 `kb-…` ID，與知識頁星號同步、不重複）；只有 PDF 有的 90 張傳入 `null`（不顯示收藏星號）。
- `src/app/(site)/tables/knowledge/[tableId]/page.tsx`：改用 `TableDetailLayout`，使僅知識頁的表格頁與比較表頁版面一致；`generateStaticParams()` 排除已合併的 294 張；頁首加上 `pairForKb()` 保底 `redirect()`。
- `src/app/(site)/api/tables/[tableId]/route.ts`：回傳比較表資料時一併帶出 `favoriteId: favoriteTableIdForPdf(table.id)`（純記憶體對照，0 新增查詢），供 `TableModalLink` 彈窗使用。
- `src/components/tables/TableModalLink.tsx`：在題目／章節點開的比較表彈窗標題列補上 `FavoriteButton`（僅於 `table.favoriteId` 存在、即已合併表時顯示；僅 PDF 表不顯示星號），底部「看完整頁面」維持連 `/tables/<tbl_…>` 正式頁。
- `src/components/learn/ArticleRenderer.tsx`：渲染知識頁表格時以 `canonicalTableHref(tableId)` 計算 `standaloneHref` 傳給 `ScrollableTable`（Server 端算好，不把對照 JSON 打進知識頁 client bundle）。
- `src/components/learn/ScrollableTable.tsx`：接收並轉傳 `standaloneHref` 給 `TableReader`；`standalone` 獨立頁模式下取消外距並改用 `rounded-card border-line` 與比較表外框一致。
- `src/components/learn/TableReader.tsx`：頁尾「開啟獨立頁面」連結改用 `standaloneHref ?? /tables/knowledge/<kb-…>`，已合併表直接連 `/tables/<tbl_…>`。
- `src/components/tables/KnowledgeTablesBrowser.tsx`：表格卡片連結改用 `canonicalTableHref(t.id)` 作為防呆（頁端原本已濾掉已合併表）。
- `src/lib/local-search/search.worker.ts`：反轉原本 C2 去重偏好——已合併的一對表格一律保留正式比較表 `/tables/<tbl_…>`；即使只由知識庫包命中，也會解析成對應的 `comparison`（`tbl_…`）結果，避免出現重複或連向 `/tables/knowledge/<kb-…>`。
- `src/components/search/SearchApp.tsx`：當合併表在 `tablesPack` 尚未載入前由知識庫包先行命中時，位置副標優雅回退為 `{article} · 比較表`。
- `src/components/notebook/TableFavoriteList.tsx`：改收 `ResolvedTableFavorite`，主連結改用正式頁標題與正式頁網址（已合併 → `/tables/<tbl_…>`、僅知識頁 → `/tables/knowledge/<kb-…>`），下方保留 `出自〈知識頁〉` 與同步的 `FavoriteButton`。
- `src/app/(site)/favorites/page.tsx`：表格分頁加載靜態 `getAllTables()`（0 Supabase 查詢），用 `resolveTableFavorite()` 轉出正式頁標題與連結，並更新說明文案。
- `src/app/(site)/dev/favorites/page.tsx`：表格分頁預覽改為混放 2 張已合併比較表＋2 張僅知識頁表格，並共用 `resolveTableFavorite()` 供截圖驗收。
- `scripts/test-table-canonical.ts`（新增）：B-4 單元測試（驗證 294 對雙向完整、90 張僅 PDF 表回傳 `null`、正式頁網址、307 轉址保留 query、收藏本解析）。
- `scripts/lib/auth-redirects.test.mjs`：補上 `@/lib/table-pairs` mock 與 `/tables/knowledge/<merged-kb>` 307 轉址測試案例。

## 2. 驗收逐項結果

### 1. 對照檔與單元測試

- `src/data/table-pairs.json` 與題庫 repo `/Users/jimmy/Projects/多保命護理分章/tables/merge-ledger.json`（`merged: 294, rejected: 87, keep: 3`）逐筆比對：**294 對完全一致（0 缺漏、0 多餘）**。
- `node --experimental-strip-types scripts/test-table-canonical.ts`：**5/5 通過**（294 對雙向一致、294 張合併表皆回傳 `kb-…` 收藏 ID、90 張僅 PDF 表皆回傳 `null`、轉址與收藏本解析全過）。
- `node --test scripts/lib/auth-redirects.test.mjs`：**9/9 通過**（含 `/tables/knowledge/kb-abg-interpretation-777c1d75?returnTo=…` 回傳 307 並保留 query，未合併 `kb-…` 回傳 200）。
- 回歸確認 A-5／A-6 單元測試：`scripts/test-spaced-review.ts` 通過、`scripts/test-archived-plan.ts` 3/3 通過。

### 2. 本機實測（port 3300，`curl -sI`＋`scripts/shot.mjs` DOM 驗證）

1. **3 對已合併的表（知識頁 → 放大閱讀 →「開啟獨立頁面」→ 正式頁 `/tables/tbl_…`，且舊 `/tables/knowledge/<kb-…>` 307 轉址）**：

| # | 知識頁與段落 | 知識頁表格 ID | 放大閱讀「開啟獨立頁面」實測 `href` | 舊網址 `/tables/knowledge/<kb>` 實測 | 正式頁收藏星號 |
|---|---|---|---|---|---|
| 1 | `/learn/abg#interpretation` | `kb-abg-interpretation-777c1d75` | `/tables/tbl_acid_base_disorders` | `307` → `/tables/tbl_acid_base_disorders`（含 `?returnTo=…` 保留） | 有（綁 `kb-abg-interpretation-777c1d75`） |
| 2 | `/learn/nursing-care-models#models` | `kb-nursing-care-models-models-7c820f76` | `/tables/tbl_admin_nursing_care_models` | `307` → `/tables/tbl_admin_nursing_care_models` | 有（綁 `kb-nursing-care-models-models-7c820f76`） |
| 3 | `/learn/thyroid-parathyroid#actions` | `kb-thyroid-parathyroid-actions-431a7590` | `/tables/tbl_endo_thyroid_hyper_vs_hypo` | `307` → `/tables/tbl_endo_thyroid_hyper_vs_hypo` | 有（綁 `kb-thyroid-parathyroid-actions-431a7590`） |

> 星號同步機制：知識頁（`ScrollableTable`、`TableReader`）、比較表正式頁（`/tables/<tbl_…>`）、題目比較表彈窗（`TableModalLink`）與收藏本表格分頁四處皆對同一 `FavoritesProvider` 傳入相同 `questionId={pair.kb}` 與 `kind="table"`，寫入與讀取同一筆 `user_table_favorites`（`table_id = kb-…`），因此雙邊即時同步且不會重複收藏。本機無登入 session，已以程式碼路徑＋DOM 屬性＋API payload（`/api/tables/tbl_acid_base_disorders` 回傳 `favoriteId: "kb-abg-interpretation-777c1d75"`）驗證，建議上線後用真人帳號點擊星號複核一次。

2. **1 張只有知識頁的表**：`/tables/knowledge/kb-heart-failure-cardiac-output-9d344b47` → HTTP `200`，使用 `TableDetailLayout`（卡片外框、副標「知識庫表格・疾病」、星號在標題右側、出處列「出自〈心衰竭〉」），版面與比較表頁一致。
3. **1 張只有 PDF 的表**：`/tables/tbl_ms_arthritis_differential` → HTTP `200`，實測 `.favorite-button` 數量為 **0**；`/api/tables/tbl_ms_arthritis_differential` 回傳 `favoriteId: null`。
4. **搜尋結果**：`/search?q=酸鹼失衡&scope=tables` 實測回傳 `/tables/tbl_acid_base_disorders?returnTo=…`（僅 1 筆，無重複 `/tables/knowledge/kb-…`）。
5. **收藏本表格分頁**：`/dev/favorites?tab=tables` 實測 2 張已合併表顯示比較表正式標題並連 `/tables/tbl_admin_benner_stages`、`/tables/tbl_admin_group_decision_techniques`；2 張僅知識頁表連 `/tables/knowledge/kb-…`。

### 3. 驗收截圖（`scripts/shot.mjs`，1440px，0 consoleErrors、0 exceptions）

| 截圖檔名 | 頁面與模式 |
|---|---|
| `b4-reader-merged-1-light-1440.png` | 知識頁 `/learn/abg` 放大閱讀彈窗（底部「開啟獨立頁面」→ `/tables/tbl_acid_base_disorders`） |
| `b4-merged-abg-light-1440.png` / `b4-merged-abg-dark-1440.png` | 已合併表 1：`/tables/tbl_acid_base_disorders`（淺／深，含星號） |
| `b4-merged-models-light-1440.png` / `b4-merged-models-dark-1440.png` | 已合併表 2：`/tables/tbl_admin_nursing_care_models`（淺／深，含星號） |
| `b4-merged-thyroid-light-1440.png` / `b4-merged-thyroid-dark-1440.png` | 已合併表 3：`/tables/tbl_endo_thyroid_hyper_vs_hypo`（淺／深，含星號） |
| `b4-kb-only-light-1440.png` / `b4-kb-only-dark-1440.png` | 僅知識頁表：`/tables/knowledge/kb-heart-failure-cardiac-output-9d344b47`（淺／深，統一版面＋星號） |
| `b4-pdf-only-light-1440.png` / `b4-pdf-only-dark-1440.png` | 僅 PDF 表：`/tables/tbl_ms_arthritis_differential`（淺／深，無星號） |
| `b4-favorites-tables-light-1440.png` / `b4-favorites-tables-dark-1440.png` | 收藏本表格分頁：`/dev/favorites?tab=tables`（淺／深，正式頁標題與連結） |

> 另補拍了 A-6 當時因 Headless Chrome 逾時未產出的 4 張截圖：`a6-plan-archived-light-1440.png`、`a6-plan-archived-dark-1440.png`、`a6-plan-mixed-light-1440.png`、`a6-plan-mixed-dark-1440.png`（詳見 `report-batch-1.md`）。

## 3. 靜態檢查與護欄

- `npx next typegen && npx tsc --noEmit`：✅ 通過（0 errors）
- `pnpm lint`：✅ 通過（0 errors；僅既有 `scripts/table-merge.mjs:34` warning）
- `node scripts/check-ui.mjs`：✅ 通過（各項違規 0 增加；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：✅ 通過（總計 59 處呼叫，內容表 0、個人資料 47、管理 12，相較 A-6 基準 **0 新增查詢**）

## 4. 3,000 人時的讀寫量

- **Supabase 讀取**：**0 新增查詢**。
  - `/tables/[tableId]`、`/tables/knowledge/[tableId]`、`/api/tables/[tableId]`、`/favorites?tab=tables`、`src/proxy.ts` 全部讀取建置期靜態檔（`src/data/table-pairs.json`、`public/content-data/tables.json`、`public/knowledge-data/table-index.json`）。
  - 比較表頁收藏星號狀態直接複用主站 `FavoritesProvider` 進站時已抓過的那 1 次 `listFavoriteIds()` 快取，換頁不重查。
  - `/tables/knowledge/<merged-kb>` 在 `proxy.ts` 進入 Supabase `getClaims()` 前即 307 轉址，避免單次跳轉多打 1 次認證查詢。
- **Supabase 寫入**：僅使用者主動點擊已合併比較表星號時呼叫既有 `setTableFavorite(pair.kb, on)`（1 次 upsert/delete `user_table_favorites`），3,000 人規模推估屬極低頻操作（每日約數百至數千次點按），且因合併表與知識頁共用同一個 `kb-…` ID，不會產生重複列。

## 5. 跟本文件不同的地方與原因

1. **直接沿用既有 `src/data/table-pairs.json` 作為建置期 `kb ↔ tbl` 對照檔**：規格寫「對照用 `merge-ledger.json` 的 `merged`，建置時產生一份 `kb → tbl` 對照 JSON」。檢查發現 C2 已透過 `node scripts/table-merge.mjs pairs` 產出 `src/data/table-pairs.json`（且 `scripts/build-knowledge.mjs` 與 `scripts/table-merge-accept.mjs` 已驗證它與 `merge-ledger.json` 294 筆 `merged` 完全一致），`src/lib/table-pairs.ts` 已在模組載入時建立雙向 `byPdf`／`byKb` Map，因此直接沿用而不另增第二份重複 JSON，執行時同樣完全不讀題庫 repo。
2. **題目旁的比較表彈窗（`TableModalLink`）順手加上同步收藏星號**：規格主要要求比較表頁放星號、題目旁連結連正式頁；考慮使用者常從題目直接點開比較表彈窗閱讀，透過 `/api/tables/[tableId]` 多帶一個純靜態計算的 `favoriteId`（合併表為 `kb-…`、僅 PDF 表為 `null`），讓彈窗內也能直接收藏且維持「僅 PDF 表不放星號」規則。
3. **分支起點**：配合批次 1（A-5 → A-6 → B-4）整批送審流程，於 `../rnhighpass-quiz-s1` 從 `a-6-archived-plan`（`18b932f`，已包含 A-5 收藏本與 A-6）切出 `b-4-table-canonical`，並在同批補拍 A-6 截圖。

## 6. 需要 Opus 或使用者決定的事

1. **上線後真人登入實測項目**（建議併入 test-walkthrough）：登入狀態下在知識頁 `/learn/abg` 按下 ABG 表格星號 → 點「放大閱讀」→「開啟獨立頁面」落到 `/tables/tbl_acid_base_disorders` 確認星號已亮起 → 在比較表頁取消星號 → 回到 `/learn/abg` 與 `/favorites?tab=tables` 確認雙邊同步取消且無重複。
2. **`TableModalLink` 彈窗內的收藏星號**：若希望題目彈窗保持精簡、只在獨立比較表頁與知識頁顯示星號，移除 `TableModalLink.tsx` 的 `FavoriteButton` 即可（不影響其餘 B-4 功能）。
