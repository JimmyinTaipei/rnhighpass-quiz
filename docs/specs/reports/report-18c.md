# 18c 回報：安全與輸入小修（#11～#15）

- **日期**：2026-12-08
- **分支**：`b18c-security-input`（自 `b18b-ui-honest` `e117fc5` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

## Codex 條目處理狀態

| 條目 | 狀態 | 說明 |
|---|---|---|
| #11 刷新登入 cookie 時丟掉禁止快取標頭 | 已修 | `src/proxy.ts`、`src/lib/supabase-server.ts` 與 `src/app/(site)/auth/callback/route.ts` 的 `setAll(cookiesToSet, headers)` 接收並套用 `@supabase/ssr` 第二個參數的禁止快取標頭（`Cache-Control`、`Expires`、`Pragma`），且累積保留避免同請求第二次 `setAll` 傳空物件覆蓋；proxy 另建轉址回應（`legacyMistakesRedirect` 與受保護路徑導向登入）時一併帶上這些標頭；保底只要寫入驗證 cookie 或帶 `Set-Cookie` 就確保 `Cache-Control` 含 `private, no-store` |
| #12 回報字數單位不同 | 已修 | `src/lib/report-fields.ts` 新增 `countUnicodeChars`（`[...text].length`）與 `sliceUnicodeChars`；`ReportForm` 的計數器、5 字送出門檻、2,000 字輸入截斷與 `src/lib/actions.ts` 的 `submitReport` 驗證全面改用 Unicode 碼點計數（與 PostgreSQL `char_length()` 一致）；實測「圖錯了🙏」計為 4 字並在前端就擋下 |
| #13 回報限額提示「明天」 | 已修（改文案） | 改為「最近 24 小時的回報已達上限」；在 `/report` 頁複用已載入的 `getMyReports()` 時間清單（0 新增 DB 查詢），透過 `computeEarliestReportRetryAt` 於瀏覽器本地時區推算第 20 新那筆滿 24 小時的時刻，顯示「最近 24 小時的回報已達上限，約 HH:MM 後可再回報，或改用 Google 表單」；未載入既有回報清單的彈窗情境則只顯示前半句「最近 24 小時的回報已達上限，請稍後再試，或改用 Google 表單」 |
| #14 匯入訪客目標不驗科目章節 | 已修 | 於 `src/lib/plans.ts` 抽出共用函式 `validateSchoolPlanScope(raw, validChaptersBySubject)`，由 `saveSchoolPlan`（一般建立）與 `syncGuestSchoolPlans`／`planGuestSchoolSyncBatch`（匯入訪客目標）共用，皆讀靜態題庫目錄（0 新增 DB 查詢）；科目不存在或任一章節已失效／跨科時回傳 `invalid_scope`、不寫入、不被前端移除，並在 `GuestPlanAdoptCard` 逐項顯示「範圍已失效，請重新選擇」與「刪除本機這筆」 |
| #15 搜尋字數沒上限 | 已修 | `src/lib/search.ts` 新增共用常數 `SEARCH_QUERY_MAX_CHARS = 100`、`SEARCH_QUERY_TOO_LONG_COPY = "搜尋最多 100 字"` 與 `clampSearchQuery`（以 Unicode 字元計算）；套用於 `SearchApp` 輸入框、`SearchBox` 輸入框、`/search` 頁網址 `q` 解析、`/learn?q=` 舊網址轉址與 `searchParameters`／`searchHref` 分享連結產生；超過時截斷至 100 字並顯示「搜尋最多 100 字」，網址帶超長 `q` 時截斷後照常搜尋不報錯 |

---

## 1. 改了哪些檔

- `src/proxy.ts`：`setAll(cookiesToSet, headers)` 累積套用 Supabase SDK 禁止快取標頭並加 `private, no-store` 保底；`legacyMistakesRedirect` 與受保護路徑轉址回應一併套用 `applyAuthCacheHeaders`
- `src/lib/supabase-server.ts`：`createClient` 新增可選 `{ responseHeaders?: Headers }`，於 `setAll(cookiesToSet, headers)` 收集 SDK 標頭並保底 `Cache-Control: private, no-store`
- `src/app/(site)/auth/callback/route.ts`：傳入 `authHeaders` 給 `createClient`，於成功與失敗的 `redirectWithinSite` 回應皆套用 `authHeaders` 並保底 `Cache-Control: private, no-store`
- `src/lib/report-fields.ts`：新增 `countUnicodeChars`、`sliceUnicodeChars`、`REPORT_RATE_LIMIT_PER_24H`、`REPORT_RATE_LIMIT_WINDOW_MS`、`computeEarliestReportRetryAt`、`formatReportRateLimitMessage`
- `src/components/report/ReportForm.tsx`：改用 `countUnicodeChars` 與 `sliceUnicodeChars` 計算／截斷字數（移除以 UTF-16 計數的原生 `maxLength`）；接收可選 `recentReportTimestamps` 供達限額時於本地時間顯示最早可再回報時刻
- `src/lib/actions.ts`：`submitReport` 改用 `countUnicodeChars` 驗證字數上限與下限；遇到 `report_rate_limited` 回 `{ ok: false, code: "rate_limited", reason: formatReportRateLimitMessage() }`
- `src/app/(site)/report/page.tsx`：將已查好的 `reports.map((r) => r.created_at)` 傳給 `ReportForm`（不新增資料庫查詢）
- `src/lib/plans.ts`：新增共用驗證函式 `validateSchoolPlanScope`
- `src/lib/guest-plan-sync.ts`：`GuestSchoolSyncItemStatus` 新增 `"invalid_scope"`，`planGuestSchoolSyncBatch` 支援傳入 `validChaptersBySubject` 並共用 `validateSchoolPlanScope` 拒絕失效科目或章節
- `src/lib/plan-actions.ts`：新增靜態目錄載入函式 `loadValidChaptersBySubject`，讓 `saveSchoolPlan` 與 `syncGuestSchoolPlans` 共用 `validateSchoolPlanScope`
- `src/components/plan/GuestPlanAdoptCard.tsx`：處理 `invalid_scope` 逐項狀態，顯示「範圍已失效，請重新選擇」與單筆「刪除本機這筆」
- `src/lib/search.ts`：新增 `SEARCH_QUERY_MAX_CHARS = 100`、`SEARCH_QUERY_TOO_LONG_COPY`、`clampSearchQuery`，並於 `searchParameters` 強制套用上限
- `src/app/(site)/search/page.tsx`、`src/app/(site)/learn/(browse)/page.tsx`：網址 `q` 解析與轉址統一以 `clampSearchQuery` 截斷至 100 字，`/search` 傳入 `initialQueryTruncated`
- `src/components/search/SearchApp.tsx`、`src/components/search/SearchBox.tsx`：輸入與貼上統一以 `clampSearchQuery` 截斷至 100 Unicode 字元（避開中文輸入法組字期間中斷），超過時顯示「搜尋最多 100 字」
- `scripts/lib/auth-redirects.test.mjs`：新增 2 項 #11 測試（總計 23 項），驗證 proxy 放行、重複 `setAll`、無 SDK 標頭保底、`legacyMistakesRedirect`、受保護路徑轉址、無驗證 cookie 不誤加標頭，以及 `supabase-server` 與 `auth/callback` 成敗兩分支
- `scripts/test-report-validation.ts`：新增 5 項 #12／#13 測試
- `scripts/test-guest-plan-sync.ts`：新增 #14 測試（總計 5 項），驗證無效科目、已移除章節、跨科章節回 `invalid_scope` 且不寫入、不被前端移除
- `scripts/lib/search.test.mjs`：新增 #15 測試（總計 11 項），驗證 100 Unicode 字元上限（含 emoji 代理對與 3,000 字中文）與分享網址截斷
- 截圖（`docs/specs/reports/screens-18/`）：`18c-report-unicode-count-1440.png`、`18c-search-max-length-1440.png`

---

## 2. 驗收逐項結果

### 2.1 單元測試

- `node --test scripts/lib/auth-redirects.test.mjs`：**23 / 23 通過**（含 18c #11 全分支測試）
- `node --test scripts/lib/search.test.mjs`：**11 / 11 通過**（含 18c #15 上限測試）
- `node --experimental-strip-types scripts/test-report-validation.ts`：**5 / 5 通過**（18c #12／#13）
- `node --experimental-strip-types scripts/test-guest-plan-sync.ts`：**5 / 5 通過**（含 18c #14 共用驗證測試）
- 原有回歸測試全過：`test-answer-outbox.ts` **27 / 27**、`test-mock-exam-guest.ts` **15 / 15**、`test-account-guard.ts` **6 / 6**、`test-quiz-utils.ts` **15 / 15**

### 2.2 本機 dev server 實測、curl 與截圖（port 3200，1440 寬，0 console errors / 0 exceptions）

1. **#11 OAuth callback `Cache-Control` 核對**：
   - `curl -sI http://localhost:3200/auth/callback` → `HTTP/1.1 307 Temporary Redirect`、`cache-control: private, no-store`、`location: /?error=auth`
   - `curl -sI http://localhost:3200/api/me` → `HTTP/1.1 200 OK`、`cache-control: private, no-store`
   - 其餘會寫驗證 cookie 的 proxy 分支（一般放行、舊版 `/mistakes?tab=favorites` 轉址、未登入導向受保護頁轉址、第二次 `setAll` 空 headers、無 SDK headers 保底）均於 `scripts/lib/auth-redirects.test.mjs` 逐項驗證通過。
2. **#12 回報表單 Unicode 字數（「圖錯了🙏」）**：於 `http://localhost:3200/exams/115-3/FA` 開啟回報表單並輸入「圖錯了🙏」，計數顯示 `4 / 2000`、顯示「至少輸入 5 字」且「送出回報」為停用狀態；補 1 字為「圖錯了🙏喔」後計數變 `5 / 2000` 且最低字數提示消失。
   - 截圖：[18c-report-unicode-count-1440.png](screens-18/18c-report-unicode-count-1440.png)
3. **#15 搜尋 100 字上限（超長網址 `q` 與貼上 emoji）**：
   - 直接開啟超過 300 字的 `/search?q=...`：HTTP 200、無報錯，輸入框與網址 `q` 皆自動截斷為 100 字，顯示「搜尋最多 100 字」並照常完成搜尋。截圖：[18c-search-max-length-1440.png](screens-18/18c-search-max-length-1440.png)
   - 於搜尋框貼入 105 個 `🙏`（UTF-16 長度 210）：截斷為精準 100 個 `🙏`、網址 `q` 長度 100 字元、顯示「搜尋最多 100 字」。

---

## 3. 靜態檢查

- `pnpm lint`：**0 錯誤**（僅既有的 `scripts/table-merge.mjs` unused warning 1 則，無新增 warning）
- `npx next typegen && npx tsc --noEmit`：**0 錯誤**
- `node scripts/check-ui.mjs`：**通過**（88/90，無新增違規）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（內容表 0 處，全站共 60 處，**0 新增查詢**）

---

## 4. 3,000 人時的讀寫量

- **0 新增資料庫讀寫**：
  - #11 僅處理 HTTP 回應標頭。
  - #12／#13：字數計算純 CPU；`/report` 推算最早可再回報時間複用既有 `getMyReports()` 結果，其餘回報入口不加查 `error_reports`。
  - #14：`loadValidChaptersBySubject` 讀取靜態 `content-data` JSON，0 次 Supabase 查詢。
  - #15：純前端／URL 截斷。

---

## 5. 跟規格不同的地方與原因

- **輸入框不用原生 UTF-16 `maxLength`（#12、#15）**：瀏覽器原生 `maxLength` 以 UTF-16 編碼單元計數，會把表情符號與罕用漢字算成 2 字，且貼上超長文字時會在觸發 `onChange` 前就靜默裁切、讓前端無法得知發生截斷進而顯示「搜尋最多 100 字」。改由 `onChange` 統一呼叫 `sliceUnicodeChars`／`clampSearchQuery`（以 `[...text].length` 計算，並於 `input` 加上 `data-max-chars={SEARCH_QUERY_MAX_CHARS}` 標記），兼顧 Unicode 碼點一致與即時提示。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻斷項目。
