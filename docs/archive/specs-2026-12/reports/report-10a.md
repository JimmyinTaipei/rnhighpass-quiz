# 10a 回報：網址解碼與登入轉址（R1 A-7、A-5）

- **分支**：`r1-fix-10a`（自 `main` `70940fe` 開出）
- **對應問題**：`docs/specs/reports/report-R1-2026-12-07.md` A-7、A-5
- **日期**：2026-12-07

## 1. 改了哪些檔

- `src/lib/routes.ts`：新增共用 `safeDecodeURIComponent(value: string): string | null`，捕捉不合法百分號編碼的 `URIError` 並回傳 `null`。
- `src/lib/site-redirect.ts`：`redirectWithinSite()` 改為先經 `safeNextPath()` 再透過 `new URL(safe, "https://placeholder.invalid")` 正規化並取 `url.pathname + url.search + url.hash` 作為 `Location`（自動百分號編碼非 ASCII 且確認 `origin` 仍為 placeholder），避免含中文 `next` 觸發 ByteString `TypeError` 500。
- `src/app/(site)/api/tables/[tableId]/route.ts`：改用 `safeDecodeURIComponent(tableId)`，失敗時直接回傳 `404` `{ error: "not_found" }`。
- `src/app/(site)/tables/[tableId]/page.tsx`：`generateMetadata` 與頁面本體皆改用 `safeDecodeURIComponent()`，解碼失敗時頁面呼叫 `notFound()`。
- `src/app/(site)/tables/knowledge/[tableId]/page.tsx`：`generateMetadata` 與頁面本體皆改用 `safeDecodeURIComponent()`，解碼失敗時頁面呼叫 `notFound()`。
- `src/app/(site)/subjects/[subjectId]/page.tsx`：`generateMetadata` 與頁面本體皆改用 `safeDecodeURIComponent()`，解碼失敗時頁面呼叫 `notFound()`。
- `src/app/(site)/diseases/[tag]/page.tsx`：`generateMetadata` 與頁面本體皆改用 `safeDecodeURIComponent()`，解碼失敗時頁面呼叫 `notFound()`。
- `src/app/(site)/quiz/[subjectId]/page.tsx`：改用 `safeDecodeURIComponent()`，解碼失敗時呼叫 `notFound()`。
- `src/app/(site)/quiz/[subjectId]/run/page.tsx`：改用 `safeDecodeURIComponent()`，解碼失敗時呼叫 `notFound()`。
- `src/app/(site)/quiz/paper/[paper]/[group]/page.tsx`：`generateMetadata` 與頁面本體對 `paper`、`group` 皆改用 `safeDecodeURIComponent()`，解碼失敗時呼叫 `notFound()`。
- `src/app/(site)/exams/[paper]/[group]/page.tsx`：`generateMetadata` 與頁面本體對 `paper`、`group` 皆改用 `safeDecodeURIComponent()`，解碼失敗時呼叫 `notFound()`。
- `src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx`：對 `paper`、`group` 改用 `safeDecodeURIComponent()`，解碼失敗時呼叫 `notFound()`。
- `src/app/(print)/print/tables/[tableId]/page.tsx`：改用 `safeDecodeURIComponent()`，解碼失敗時呼叫 `notFound()`。
- `scripts/lib/auth-redirects.test.mjs`：補齊中文路徑（pathname／query／hash 與 `/auth/callback` 登入回跳）、已編碼路徑不可重複編碼、`//evil.com` 仍擋下、`safeDecodeURIComponent()` 與 `/api/tables/[tableId]` 畸形編碼回 404 JSON 之單元測試。
- `docs/specs/reports/report-10a.md`：本回報文件。

## 2. 驗收逐項結果

### 單元測試
- 指令：`node --test scripts/lib/*.test.mjs`
- 結果：**32/32 通過**（含新增中文路徑百分號編碼、已編碼不重複編碼、`//evil.com` 阻擋、`safeDecodeURIComponent` 與 `/api/tables/%E0%A4%A` 直接打 Route Handler 回 404 JSON）。

### 本機 `curl`（port 3200，`next dev` Next.js 16.4.6）
- 畸形單次編碼（`%E0%A4%A`）：
  - `/api/tables/%E0%A4%A` → `400`（非 500；Next.js 16.4.6 開發伺服器在進路由前即於 HTTP 層攔截無效 UTF-8 編碼回 400）
  - `/tables/%E0%A4%A` → `400`（非 500）
  - `/subjects/%E0%A4%A` → `400`（非 500）
  - `/diseases/%E0%A4%A` → `400`（非 500）
  - `/exams/%E0%A4%A/FA`、`/print/tables/%E0%A4%A`、`/tables/knowledge/%E0%A4%A` → 皆 `400`（非 500）
- 雙次編碼（`%25E0%25A4%25A`，讓 Next.js 外層解碼後把原始 `"%E0%A4%A"` 送進路由 `params`，實測 `safeDecodeURIComponent` 路徑）：
  - `/api/tables/%25E0%25A4%25A` → **`404`** `{"error":"not_found"}`
  - `/print/tables/%25E0%25A4%25A` → **`404`**
  - `/tables/knowledge/%25E0%25A4%25A` → **`404`**
  - `/tables/%25E0%25A4%25A`、`/subjects/%25E0%25A4%25A`、`/diseases/%25E0%25A4%25A`、`/exams/%25E0%25A4%25A/FA` → 觸發 `notFound()` 並輸出 `NEXT_HTTP_ERROR_FALLBACK;404` 404 頁面（無任何 500；HTTP 狀態碼為 `200` 係因既有的 `(site)/loading.tsx` 串流標頭，與 `/tables/nonexistent` 相同）
- 正常中文網址與正常 API：
  - `/diseases/%E7%B3%96%E5%B0%BF%E7%97%85` → **`200`**
  - `/subjects/07_%E5%85%A7%E5%A4%96` → **`200`**
  - `/api/tables/tbl_virology_hepatitis_comparison` → **`200`**

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（無任何項目超出基準；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增查詢、內容表 0 處）。

## 4. 3,000 人時的讀寫量

- 純字串解碼與轉址 URL 編碼調整，**0 新增 Supabase 讀寫**（畸形 `%` 編碼在進資料層前即攔截，略降無效查詢）。

## 5. 跟規格不同的地方與原因

- 在本機 Next.js 16.4.6 `next dev` 下，直接 `curl` 畸形 `%E0%A4%A` 會先由 Next.js 16.4.6 內建伺服器回傳 `400 Bad Request`（不會進入路由、也不會 500）；為了完整實測路由層的 `safeDecodeURIComponent()` 行為（對應 Cloudflare Workers / OpenNext 轉入原始參數的情境），額外以雙次編碼 `%25E0%25A4%25A` 與直接呼叫 `/api/tables/[tableId]` `GET` 單元測試驗證，皆確認回 404／呼叫 `notFound()`、0 筆 500。
- `(site)` 路由群組因既有 `src/app/(site)/loading.tsx` 串流標頭，呼叫 `notFound()` 時在瀏覽器顯示 404 頁（HTML 含 `NEXT_HTTP_ERROR_FALLBACK;404`），但 HTTP 狀態碼會維持 200（同既有 `/tables/nonexistent` 與 R1 A-8 紀錄）；API（`/api/tables/[tableId]`）、`/tables/knowledge/[tableId]` 與 `/print/tables/[tableId]` 皆為真正 HTTP `404`。

## 6. 需要 Opus 或使用者決定的事

- 無；部署後可再於正式站對 `/api/tables/%E0%A4%A`、`/tables/%E0%A4%A` 補做一次 `curl` 抽查，確認 Cloudflare Workers 實測皆不再出現 500。
