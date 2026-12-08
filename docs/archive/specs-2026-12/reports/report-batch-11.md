# 批次 11 總回報（11a、11b、11c）

- Worktree：`../rnhighpass-quiz-d`
- 分支鏈：`main`（`d6bfbad`）→ `r2-fix-11a`（`aa854e7`，11a）→ `r2-fix-11b`（`e63987b`，11b）→ `r2-fix-11c`（`4058ec9`，11c，目前所在分支）
- 狀態：已完成並全數通過 `pnpm lint`（0 errors、1 既有 warning：`scripts/table-merge.mjs`）、`npx tsc --noEmit`（0 errors）、`node scripts/check-ui.mjs`（通過，且 `defaultText` 由 89 降至 88）、`node scripts/supabase-usage-audit.mjs --strict`（總計 59 處、0 新增查詢）與 `node --test scripts/lib/auth-redirects.test.mjs`（19/19）；已完成本機 CDP 實測與 390px 截圖、關閉 dev server 並刪除 `.next`，停下來等審核，**未合併、未部署**。

---

## 11a：錯誤邊界、Supabase 逾時降級與表單錯誤回饋（`r2-fix-11a`，`aa854e7`，D-1、K-1、D-6）

- **改了什麼**：
  - **D-1**：新增 `src/app/(site)/error.tsx`（`EmptyState tone="error"`＋「再試一次」`reset()` 與「回首頁」按鈕，純繁體中文、無內部代號）與最簡 `src/app/global-error.tsx`（含 `<html lang="zh-Hant"><body>`、套用 `globals.css` token、`reset()` 重試與 `<a href="/">` 回首頁）。
  - **K-1**：`src/proxy.ts` 替 Supabase client 加入 Workers 相容的 3.5 秒 `fetchWithTimeout`（`AbortController`＋`clearTimeout`），並於 `supabase.auth.getClaims()` 外包 `try/catch`＋`Promise.race`（4 秒保護、先綁 `.catch(() => {})` 避免未捕捉 rejection）；逾時或失敗時公開頁降級為未登入繼續渲染，受保護頁維持 fail-closed 導回登入，避免整頁 500。
  - **D-6**：`ReportForm`、`DeleteMyData`、`NationalPlanForm`、`SchoolPlanSection` 呼叫 Server Action 全面加上 `try/catch` 並將 `not_logged_in` 等代碼轉為友善繁體中文（如「登入已過期，請重新登入後再試」）；`ReportForm` 字數不足 5 字時於輸入框旁顯示「至少輸入 5 字」；`TableModalLink` 載入失敗時加上「再試一次」按鈕，且關閉重開彈窗時清除先前失敗狀態重新抓取。
  - `scripts/lib/auth-redirects.test.mjs` 新增 `proxy.ts` 在 `getClaims` 拋錯與逾時下的降級測試。
- **驗收**：
  - `node --test scripts/lib/auth-redirects.test.mjs` 19/19 通過；靜態檢查（`lint`、`tsc`、`check-ui`、`supabase-usage-audit --strict`）全數通過。
  - 本機 port 3200 CDP 攔截 `/api/tables/*` 回 500 實測 `TableModalLink`：首次顯示錯誤與「再試一次」鈕（`tableFetches: 1`）→ 關閉重開自動重抓（`tableFetches: 2`）→ 解除攔截後點「再試一次」成功載入比較表（`tableFetches: 3`）。未寫入正式 Supabase。
  - 詳見 [report-11a.md](report-11a.md)。
- **跟規格不同處**：
  - 無（`global-error.tsx` 回首頁採原生 `<a href="/">` 搭配 `buttonClass`，確保根層 layout 崩潰時仍可完整導回首頁）。
- **需要決定的事**：
  - 無。

---

## 11b：科目進度同步與消除未登入多餘請求（`r2-fix-11b`，`e63987b`，D-3、I-1）

- **改了什麼**：
  - **D-3**：改造 `src/lib/quiz-index.ts` 的 `useAnswerProgress()` 訂閱 `useViewer()`（`loading` 或未登入時回 `null`、0 次 `listAnswerStatus` 請求），改依 `userId` 分鍵快取，並監聽 `LOCAL_ACTIVITY_CLEARED_EVENT`、`ANSWERS_SAVED_EVENT`（`markAnswersDirty`）與 `ANSWER_OUTBOX_FLUSHED_EVENT`，同時掛載時檢查 `checkAnswersDirty("__answer_progress__")` 確保跨頁作答或登出後自動清快取與重抓；開發模式保留 `?demo-progress` 行為。
  - **I-1**：`src/components/learn/TrackVisit.tsx` 改為 `!viewer.loading && viewer.loggedIn === true` 才呼叫 `recordLastVisit(slug)`（未登入 0 次 POST）；`src/proxy.ts` matcher 補排除 `manifest.webmanifest`、`robots.txt`、`sitemap.xml`、`quiz-index.json`、`search-data/`（保留 `/learn/<slug>/quiz` 與受保護路徑）。
  - `scripts/lib/auth-redirects.test.mjs` 補上完整 `proxy.ts` matcher 排除／保留單元測試。
- **驗收**：
  - 未登入以 CDP 開啟 `/learn/heart-failure` 與 `/subjects/07_%E5%85%A7%E5%A4%96`：CDP 記錄到 0 次 POST，dev server log 不再出現 `POST recordLastVisit` 或 `POST listAnswerStatus`；`GET /manifest.webmanifest` 與 `GET /quiz-index.json` 皆回 200、無 `Set-Cookie` 且 dev server log 確認不經過 `proxy.ts`。
  - `/subjects/07_%E5%85%A7%E5%A4%96?demo-progress=1` 實測渲染 18 條進度條（開發假進度保留、0 次 POST）。
  - 靜態檢查與 `auth-redirects.test.mjs`（19/19）全數通過。
  - 詳見 [report-11b.md](report-11b.md)。
- **跟規格不同處**：
  - 無。
- **需要決定的事**：
  - 無。

---

## 11c：鍵盤操作、浮層焦點、刷題頁與手機體驗（`r2-fix-11c`，`4058ec9`，F-1、D-4、G-1、G-2、F-2、E-2 前兩點）

- **改了什麼**：
  - **F-1**：`ChapterQuizRunner.tsx` 全域 `keydown` 監聽在焦點位於 `button`、`a`、`summary`、`[role="button"]`、`[role="radio"]`、`[role="checkbox"]`、`[role="tab"]` 時，`Enter` 與 `Space` 一律直接 `return`，交給元素本身執行。
  - **D-4**：`PracticeSetup.tsx` 讀取 `listAnswerStatus().loggedIn`，為 `false` 時於「做題狀態」顯示登入提示與「前往登入」連結（`/?next=/quiz`）；自訂題數 `< 1` 或空白時顯示欄位錯誤「請輸入 1 以上的題數」。
  - **G-1**：三處 `<select>` 全面改為 `text-base`（16px）：`ChapterQuizRunner` 跳題選單、`SearchApp` 更多篩選 3 個 `<select>`、`SittingControls` 梯次起訖選單。
  - **G-2**：`PracticeSetup` 掛載時於 `document.documentElement` 標記 `data-has-practice-bar="true"`，於 `globals.css` 設 `--scroll-top-mobile-offset: 5rem`，讓 `ScrollTopButton` 在手機版避開底部黏性「開始（N 題）」列。
  - **F-2**：`ZoomableFigureImage` 燈箱與 `TableModalLink` 彈窗改用原生 `<dialog>.showModal()`（共用 `overlays.tsx` 匯出的 `portalRoot()` 與計數式 `lockScroll()`）；`AppSidebar` iPad 浮層補上 `role="dialog"`、`aria-modal="true"`、`Escape` 關閉與焦點還原；`KnowledgePanel` 手機面板補上 `aria-modal="true"` 與 Esc 保護（未動手勢動畫）。
  - **E-2（前兩點）**：`ChapterQuizRunner` 手機小卡改為「點下方「1 / N」可跳題」；`NationalPlanForm.tsx` 移除「（0018）」。
- **驗收**：
  - CDP 實測：`/dev/quiz` 聚焦選項按 Enter 正確選取停在第 1 題、聚焦「上一題」按 Enter 正常回第 1 題；三處 `<select>` 實測字級均為 `16px`；`ZoomableFigureImage` 與 `TableModalLink` 皆為原生 `:modal` `<dialog>` 且 Esc 關閉還原焦點；iPad `820×1180` 展開 `AppSidebar` 浮層按 Esc 正常關閉並還原焦點；`/dev/practice` 未登入選「曾答錯」顯示登入提示與連結、自訂清空顯示「請輸入 1 以上的題數」。
  - `390×844` `/dev/practice` 捲動後 `ScrollTopButton`（`bottom: 708`）與黏性列（`barTop: 723`）無重疊（15px 淨空），截圖存於 [11c-practice-390-light.png](11c-practice-390-light.png)。
  - 靜態檢查全數通過（`check-ui` 的 `defaultText` 由 89 降至 88）。
  - 詳見 [report-11c.md](report-11c.md)。
- **跟規格不同處**：
  - `SittingControls.tsx` 採維持全裝置 `text-base`（16px）而非僅於 `pointer: fine` 縮字（規格允許兩者其一），確保所有裝置與桌機實測皆 ≥ 16px 並減少 1 處 `defaultText`。
- **需要決定的事**：
  - 無（合併後可選擇是否執行 `node scripts/check-ui.mjs --update` 更新已下降的 `defaultText` 基準 90 → 88）。
