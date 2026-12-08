# 10b 回報：快取（R1 A-6、C-4）

- **分支**：`r1-fix-10b`（自 `r1-fix-10a` `efb00ea` 開出）
- **對應問題**：`docs/specs/reports/report-R1-2026-12-07.md` A-6、C-4
- **日期**：2026-12-07

## 1. 改了哪些檔

- `src/app/(site)/api/tables/[tableId]/route.ts`：
  - 200 成功回應加上 `Cache-Control: public, max-age=3600, s-maxage=86400`，404 回應（畸形參數或查無表格）加上 `Cache-Control: public, max-age=60`。
  - 改直接呼叫 `staticSource.getTable(decodedId)`（不經 `getDevMode()`／`cookies()`），確保完全不依賴使用者 cookie 或管理者未發布編輯，回應欄位只有純靜態表格欄位與固定對應鍵 `favoriteId`（`kb-…` 或 `null`），無任何使用者相關資料。
- `src/proxy.ts`：把 `api/tables/` 加入 `config.matcher` 排除清單，避免 `/api/tables/*` 走過 Supabase session 刷新並夾帶 `Set-Cookie` 導致 Cloudflare CDN 不快取。
- `src/lib/content/static-source.ts`：`createStaticSource()` 內的 `loadTables` 改為在執行個體／模組層級只快取「解析完成的純資料 `TablesIndex`」，不在跨請求間共用進行中的 `Promise`（比照 `answer-grading.ts`）；單一請求內仍以 `React.cache()` 去重，讀取失敗不快取、下次呼叫可重試。
- `src/lib/knowledge/tables.ts`：`loadKnowledgeTableIndex()` 移除模組層級 `indexPromise`，改為只快取解析完成的純資料物件 `cachedIndex`；讀取失敗或回傳 `null` 時不快取、下次重試。
- `scripts/lib/auth-redirects.test.mjs`：補齊 `/api/tables/[tableId]` 200／404 `Cache-Control` 與無 `Set-Cookie`、`proxy.ts` matcher 排除 `/api/tables/*`、`loadKnowledgeTableIndex()` 與 `staticSource.loadTables` 不共用進行中 Promise、失敗不快取可重試、成功後重用純資料快取等測試。
- `docs/specs/reports/report-10b.md`：本回報文件。

## 2. 驗收逐項結果

### `curl` 標頭與頁面檢查（port 3200）
- `curl -sI http://localhost:3200/api/tables/tbl_virology_hepatitis_comparison`：
  - `HTTP/1.1 200 OK`
  - `cache-control: public, max-age=3600, s-maxage=86400`
  - `content-type: application/json`
  - **無 `Set-Cookie`**；dev server log 顯示不經過 `proxy.ts`。
  - 回應 JSON 鍵：`id, title, reason, scope, subject_id, headers, rows, edited_fields, edited_at, favoriteId`（`favoriteId: "kb-viral-hepatitis-comparison-f04db569"`，僅為 `table-pairs.json` 固定對應 ID，無任何使用者資料）。
- `curl -sI http://localhost:3200/api/tables/tbl_nonexistent`：
  - `HTTP/1.1 404 Not Found`
  - `cache-control: public, max-age=60`
  - **無 `Set-Cookie`**；不經過 `proxy.ts`，命中記憶體快取耗時 5 ms。
- 頁面與表格收藏路徑：
  - `/tables/tbl_virology_hepatitis_comparison` → `200`（85,739 B，無錯誤邊界，含對應收藏鍵 `kb-viral-hepatitis-comparison-f04db569`）
  - `/tables/knowledge/kb-abg-interpretation-777c1d75` → `307 /tables/tbl_acid_base_disorders`
  - `/favorites?tab=tables`（未登入）→ `307 /?next=%2Ffavorites%3Ftab%3Dtables`
  - `/dev/favorites?tab=tables`（開發用收藏本 fixture）→ `200`（62,769 B，無錯誤邊界）

### 單元測試
- `node --experimental-strip-types scripts/test-table-canonical.ts`：**5/5 通過**。
- `node --test scripts/lib/*.test.mjs`：**35/35 通過**（含新增快取標頭、matcher 排除、純資料快取不共用 Promise、失敗重試測試）。

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（無任何項目超出基準；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增查詢、內容表 0 處）。

## 4. 3,000 人時的讀寫量

- **0 新增 Supabase 讀寫**，且大幅降低無效運算：
  - `/api/tables/[tableId]` 排除於 `proxy.ts` 之外且直讀 `staticSource`，不再讀 cookie 或執行 Supabase session／admin 檢查；加上 `s-maxage=86400` 後，3,000 位學生點開同一張比較表彈窗幾乎全數命中 Cloudflare CDN。
  - Worker isolate 內 `tables.json`（574 KB）與 `table-index.json` 僅解析一次並快取純資料物件，避免每請求重解析觸及免費方案 CPU 上限。

## 5. 跟規格不同的地方與原因

- `/api/tables/[tableId]/route.ts` 改為直接呼叫 `staticSource.getTable()` 而非經 `getTable()`（原本會呼叫 `getContentSource()` → `getDevMode()` → `cookies()`）：這樣即使請求帶了 `devmode=1` cookie 也不會讀取 cookie、不會觸發 `isAdmin()` 查詢，更不會把管理者未發布的草稿疊加內容寫進 `public, s-maxage=86400` 公共快取。管理者檢視與編輯比較表草稿仍在 `/tables/[tableId]` 頁面透過 `getTable()` 正常運作。

## 6. 需要 Opus 或使用者決定的事

- 無；部署後可於正式站以 `curl -sI https://quiz.rnhighpass.com/api/tables/tbl_virology_hepatitis_comparison` 確認 Cloudflare 邊緣快取標頭與無 `Set-Cookie`。
