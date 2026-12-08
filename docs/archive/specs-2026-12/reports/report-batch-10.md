# 批次 10 總回報（10a、10b、10c）

- Worktree：`../rnhighpass-quiz-d`
- 分支鏈：`main`（`70940fe`）→ `r1-fix-10a`（`efb00ea`，10a）→ `r1-fix-10b`（`2be4faf`，10b）→ `r1-fix-10c`（`825f06d`，10c，目前所在分支）
- 狀態：已完成並全數通過 `pnpm lint`（0 errors、1 既有 warning）、`npx tsc --noEmit`（0 errors）、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`（總計 59 處、0 新增查詢）、`node --test scripts/lib/*.test.mjs`（36/36）、`node --experimental-strip-types scripts/test-table-canonical.ts`（5/5）與 `node scripts/verify-static-content.mjs`（300/300 檔、資料層 4,198/4,198、頁面 38/38 全綠）；已停止本機 dev server 並刪除 `.next`，等待審核，未合併、未部署。

---

## 10a：網址解碼與登入轉址（`r1-fix-10a`，`efb00ea`，R1 A-7、A-5）

- **改了什麼**：
  - **A-7**：在 `src/lib/routes.ts` 新增共用 `safeDecodeURIComponent(value: string): string | null`（捕捉 `URIError` 回 `null`），並將 R1 報告列出的全部 11 個動態路由與 API 改用之：頁面（含 `generateMetadata`）解碼失敗時呼叫 `notFound()`，`/api/tables/[tableId]` 回傳 `404` `{ error: "not_found" }`。
  - **A-5**：`src/lib/site-redirect.ts` 的 `redirectWithinSite()` 先經 `safeNextPath()`，再用 `new URL(safe, "https://placeholder.invalid")` 正規化並取 `pathname + search + hash` 作為 `Location`（自動百分號編碼非 ASCII 且檢查 `origin`），防止含中文 `next` 觸發 ByteString `TypeError` 500。
  - `scripts/lib/auth-redirects.test.mjs` 補上中文路徑（含 `/auth/callback` 回跳）、已編碼路徑不可重複編碼、`//evil.com` 阻擋、`safeDecodeURIComponent()` 與 `/api/tables/[tableId]` 畸形編碼測試。
- **驗收**：
  - `node --test scripts/lib/*.test.mjs` 通過。
  - 本機 port 3200 `curl`：`/api/tables/%E0%A4%A`、`/tables/%E0%A4%A`、`/subjects/%E0%A4%A`、`/diseases/%E0%A4%A` 皆非 500（Next.js 16.4.6 dev 內建層攔截回 `400`）；另以 `%25E0%25A4%25A` 穿透至路由 `params` 與直接呼叫 Route Handler 單測確認 `/api/tables` 回 `404` JSON、各頁面正確呼叫 `notFound()`（0 筆 500）；正常中文網址 `/diseases/%E7%B3%96%E5%B0%BF%E7%97%85`、`/subjects/07_%E5%85%A7%E5%A4%96` 皆 `200`。
  - 詳見 [report-10a.md](report-10a.md)。
- **跟規格不同處**：
  - Next.js 16.4.6 本機 `next dev` 對單次畸形編碼 `%E0%A4%A` 在進路由前先回 `400`，因此補以雙次編碼 `%25E0%25A4%25A` 及直接呼叫 Route Handler 單元測試完整覆蓋 Cloudflare Workers 轉入原始參數的情境；`(site)` 群組頁面因既有 `(site)/loading.tsx` 串流標頭，呼叫 `notFound()` 時渲染 404 畫面但 HTTP 狀態碼為 200（同既有 `/tables/nonexistent` 與 R1 A-8 紀錄），API、`/tables/knowledge/[tableId]` 與 `/print/tables/[tableId]` 皆為真正 HTTP 404。
- **需要決定的事**：
  - 無（部署後可抽查正式站 `/api/tables/%E0%A4%A` 與 `/tables/%E0%A4%A` 確認無 500）。

---

## 10b：快取（`r1-fix-10b`，`2be4faf`，R1 A-6、C-4）

- **改了什麼**：
  - **A-6**：`/api/tables/[tableId]` 200 加上 `Cache-Control: public, max-age=3600, s-maxage=86400`，404 加上 `Cache-Control: public, max-age=60`；改直讀 `staticSource.getTable()` 不讀 cookie／不走 `devOverlaySource`，確認回應僅含靜態表格與固定鍵 `favoriteId`（無使用者資料）；將 `api/tables/` 加入 `src/proxy.ts` `matcher` 排除清單以避免 `Set-Cookie`。
  - `src/lib/content/static-source.ts`：`loadTables` 改為模組／執行個體層級只快取解析完成的純資料 `TablesIndex`，不在跨請求間共用進行中的 Promise（比照 `answer-grading.ts`），讀取失敗不快取、下次重試。
  - **C-4**：`src/lib/knowledge/tables.ts` 的 `loadKnowledgeTableIndex()` 移除模組級 `indexPromise`，改為只快取解析完成的純資料物件 `cachedIndex`，讀取失敗或 `null` 時不快取、下次重試。
  - `scripts/lib/auth-redirects.test.mjs` 補上快取標頭、matcher 排除、兩處純資料快取不共用 Promise 與失敗重試之單元測試。
- **驗收**：
  - `curl -sI http://localhost:3200/api/tables/tbl_virology_hepatitis_comparison`：`200`、`cache-control: public, max-age=3600, s-maxage=86400`、無 `Set-Cookie`、不經過 `proxy.ts`；`/api/tables/tbl_nonexistent`：`404`、`cache-control: public, max-age=60`、無 `Set-Cookie`。
  - `/tables/tbl_virology_hepatitis_comparison`（200、含對應 `favoriteId`）、`/tables/knowledge/kb-abg-interpretation-777c1d75`（307）、`/favorites?tab=tables`（未登入 307）、`/dev/favorites?tab=tables`（200）皆正常。
  - `node --experimental-strip-types scripts/test-table-canonical.ts` **5/5 通過**、`node --test scripts/lib/*.test.mjs` **35/35 通過**。
  - 詳見 [report-10b.md](report-10b.md)。
- **跟規格不同處**：
  - `/api/tables/[tableId]` 改直呼 `staticSource.getTable()`（而非經 `getTable()` → `getDevMode()` → `cookies()`），避免請求攜帶 `devmode=1` cookie 觸發 `isAdmin()` 或將未發布草稿寫入 CDN 公共快取；管理者編輯比較表仍在 `/tables/[tableId]` 正常使用 `getTable()`。
- **需要決定的事**：
  - 無。

---

## 10c：驗證腳本與 `/dev` 404（`r1-fix-10c`，`825f06d`，R1 C-6、A-8）

- **改了什麼**：
  - **C-6**：更新 `scripts/verify-static-content.mjs`：`chapters↔papers cross-check` 對齊 `toQuestion()` 的題幹掃描圖 `images` 欄位（依 `en-US` 排序、無圖時不帶鍵），`/api/tables/[tableId]` 比對對齊 `favoriteId`（透過 `favoriteTableIdForPdf()` 計算），完全未修改網站程式配合腳本。
  - **A-8**：`src/proxy.ts` 於 `NODE_ENV === "production"` 時對 `/dev` 與 `/dev/*` 直接回傳 HTTP `404`（不渲染頁面、不觸發 Supabase session 刷新）；開發環境照舊，`/admin/*` 不動。
  - `scripts/lib/auth-redirects.test.mjs` 新增正式環境 `/dev/*` 回 404（0 次 Supabase 呼叫）、`/admin/*` 不受影響與開發環境放行之測試。
- **驗收**：
  - `node scripts/verify-static-content.mjs`（full 模式）：**0 失敗**（靜態檔 300/300、資料層 30 項 4,198/4,198、頁面 38/38 全綠；完整輸出貼於 [report-10c.md](report-10c.md)）。
  - 本機 dev 下 `/dev/ui` 回傳 `HTTP 200`（165,395 B，無錯誤邊界）；`node --test scripts/lib/*.test.mjs` **36/36 通過**。
  - 詳見 [report-10c.md](report-10c.md)。
- **跟規格不同處**：
  - 無。
- **需要決定的事**：
  - 無（部署後可抽查正式站 `curl -sI https://quiz.rnhighpass.com/dev/ui` 確認回傳 HTTP `404`）。
