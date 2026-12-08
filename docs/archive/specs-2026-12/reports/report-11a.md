# 11a 回報：錯誤邊界、Supabase 逾時降級與表單錯誤回饋（D-1、K-1、D-6）

- **分支**：`r2-fix-11a`（自 `main` `d6bfbad` 開出）
- **對應問題**：`docs/specs/reports/report-R2-2026-12-07.md` D-1、D-6；`docs/specs/reports/report-R3-2026-12-07.md` K-1
- **日期**：2026-12-07

## 1. 改了哪些檔

- `src/app/(site)/error.tsx`：新增主站錯誤邊界，套用 UI system 的 `EmptyState`（`tone="error"`）、「再試一次」（`reset()`）與「回首頁」按鈕，採繁體中文文案、不露出內部代號或原始例外。
- `src/app/global-error.tsx`：新增最簡根層錯誤邊界，包含 `<html lang="zh-Hant"><body>`、套用 `globals.css` token 與 `EmptyState`、`reset()` 重試與 `<a href="/">` 回首頁。
- `src/proxy.ts`：替 Supabase client 補上 Workers 相容的 `fetchWithTimeout`（3.5 秒 `AbortController` 逾時），並於 `supabase.auth.getClaims()` 外包 `try/catch`＋`Promise.race`（4 秒保護、先綁 `.catch(() => {})` 避免未捕捉 rejection、`finally` 清除 timer）；逾時或失敗時公開頁降級為未登入繼續渲染，受保護頁維持 fail-closed 導回登入，避免整頁 500。
- `src/components/report/ReportForm.tsx`：呼叫 `submitReport` 外包 `try/catch`，將 `not_logged_in` 轉為「登入已過期，請重新登入後再試」，並於輸入框旁在字數不足 5 字時明確顯示「至少輸入 5 字」。
- `src/components/ui/DeleteMyData.tsx`：呼叫 `deleteMyData` 外包 `try/catch`，透過 `formatDeleteError()` 將 `not_logged_in` 轉為「登入已過期，請重新登入後再試」，避免露出英文代碼或資料庫原始訊息。
- `src/components/plan/NationalPlanForm.tsx`：呼叫 `saveNationalPlan` 外包 `try/catch`，將 `code === "not_logged_in"` 轉為友善繁體中文提示，連線異常時顯示明確錯誤訊息。
- `src/components/plan/SchoolPlanSection.tsx`：呼叫 `deleteSchoolPlan` 外包 `try/catch`，將 `code === "not_logged_in"` 轉為友善繁體中文提示，連線異常時顯示明確錯誤訊息。
- `src/components/tables/TableModalLink.tsx`：載入比較表失敗時於錯誤 `Notice` 加上「再試一次」按鈕（按重試時清除 `error` 重新抓取），關閉後再重開彈窗時若先前失敗亦會清除 `error` 允許重試。
- `scripts/lib/auth-redirects.test.mjs`：補上 `proxy.ts` 在 `getClaims()` 拋錯與逾時兩種情境下的降級單元測試（確認公開頁回 200、受保護頁 307 導向登入且無未捕捉 rejection）。
- `docs/specs/reports/report-11a.md`：本回報文件。

## 2. 驗收逐項結果

### 單元測試
- 指令：`node --test scripts/lib/auth-redirects.test.mjs`
- 結果：**19/19 通過**（含新增 `getClaims` 拋錯與逾時降級測試，無未捕捉 Promise rejection）。

### 本機瀏覽器（CDP，port 3200）與 HTTP 驗證
- **比較表載入失敗與重試**（`/chapters/423` 點「三大原發性心肌病變（Cardiomyopathy）病理與病因比較表」）：
  1. 以 CDP `Fetch.enable` 攔截 `/api/tables/*` 回傳 500 → 彈窗顯示「比較表載入失敗，請確認網路連線後再試一次」與「再試一次」按鈕（`tableFetches: 1`）。
  2. 關閉彈窗後再次點開（仍維持 500）→ 自動清除先前失敗狀態並重新送出請求（`tableFetches: 2`）。
  3. 解除攔截後點「再試一次」→ 清除錯誤並重抓（`tableFetches: 3`），成功渲染比較表 `<table>`、錯誤提示消失。
- **公開頁與回報頁本機檢查**：
  - `GET /`、`GET /subjects` → HTTP `200`；`/report` 未登入正常顯示登入說明與 Google 表單備援；無寫入正式 Supabase。

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（無任何項目增加；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增查詢、內容表 0 處）。

## 4. 3,000 人時的讀寫量

- **0 新增 Supabase 讀寫**。`proxy.ts` 加入 3.5 秒逾時保護可在 Supabase 異常時提早中止卡住的 auth 請求，降低 Worker 請求堆積；比較表重試僅在使用者主動點擊或重開彈窗時讀取靜態 `/api/tables/[tableId]`（不查 Supabase）。

## 5. 跟規格不同的地方與原因

- 無；完全依 D-1、K-1、D-6 規格實作。其中 `global-error.tsx` 採用原生 `<a href="/">`（搭配 `buttonClass({ variant: "gray" })`）而非 Next `<Link>`，避免根層 layout 崩潰時因缺少 router context 而無法回首頁。

## 6. 需要 Opus 或使用者決定的事

- 無。
