# 11b 回報：科目進度同步與消除未登入多餘請求（D-3、I-1）

- **分支**：`r2-fix-11b`（自 `r2-fix-11a` `aa854e7` 開出）
- **對應問題**：`docs/specs/reports/report-R2-2026-12-07.md` D-3；`docs/specs/reports/report-R3-2026-12-07.md` I-1
- **日期**：2026-12-07

## 1. 改了哪些檔

- `src/lib/quiz-index.ts`：改造 `useAnswerProgress()` 訂閱 `useViewer()`（`loading` 或未登入時直接回 `null`、0 次 `listAnswerStatus` 請求）；改為依 `userId` 分鍵快取（`Map<string, Promise<AnswerProgress | null>>`），並監聽 `LOCAL_ACTIVITY_CLEARED_EVENT`、`ANSWERS_SAVED_EVENT`（`markAnswersDirty`）與 `ANSWER_OUTBOX_FLUSHED_EVENT`，同時於掛載時檢查 `checkAnswersDirty("__answer_progress__")` 確保跨頁作答或登出後自動清快取與重抓；開發模式保留 `?demo-progress` 行為。
- `src/components/learn/TrackVisit.tsx`：改為訂閱 `useViewer()`，僅在 `!viewer.loading && viewer.loggedIn === true` 時才呼叫 `recordLastVisit(slug)`（未登入 0 次 POST）。
- `src/proxy.ts`：`config.matcher` 補排除 `manifest.webmanifest`、`robots.txt`、`sitemap.xml`、`quiz-index.json` 與 `search-data/`，保留 `/learn/<slug>/quiz` 與所有受保護路徑。
- `scripts/lib/auth-redirects.test.mjs`：擴充 proxy `matcher` 單元測試，涵蓋新增排除項目（`manifest.webmanifest`、`robots.txt`、`sitemap.xml`、`quiz-index.json`、`search-data/*`）與應保留項目（`/learn/<slug>/quiz`、`/api/me`、受保護路由）。
- `docs/specs/reports/report-11b.md`：本回報文件。

## 2. 驗收逐項結果

### 單元測試
- 指令：`node --test scripts/lib/auth-redirects.test.mjs`
- 結果：**19/19 通過**（含完整 `proxy.ts` matcher 排除／保留測試）。

### 本機 Dev Server Log 與 CDP 實測（port 3200，未登入）
- 開啟 `/learn/heart-failure`：
  - CDP `Network.requestWillBeSent` 記錄到 `POST` 請求數：**0**（無 `recordLastVisit`）。
  - Dev server log：`GET /learn/heart-failure 200`（未經 `proxy.ts`），全程無 `POST /learn/heart-failure`。
- 開啟 `/subjects/07_%E5%85%A7%E5%A4%96`：
  - CDP `Network.requestWillBeSent` 記錄到 `POST` 請求數：**0**（無 `listAnswerStatus`），進度條數量 `0`。
  - Dev server log 全程無 `POST /subjects/...`。
- 開啟 `/subjects/07_%E5%85%A7%E5%A4%96?demo-progress=1`：
  - 開發模式假進度仍正常渲染（實測 `18` 條 `[role="progressbar"]`），且 `POST` 數仍為 `0`。
- 靜態設定／索引檔不經過 `proxy.ts`：
  - Dev server log：`GET /manifest.webmanifest 200 in 10ms (next.js: 2ms, application-code: 7ms)`（不含 `proxy.ts:`）；`GET /manifest.webmanifest` 與 `GET /quiz-index.json` 均回 `200` 且 `set-cookie: null`。

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（無任何項目增加；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增查詢、內容表 0 處）。

## 4. 3,000 人時的讀寫量

- **0 新增 Supabase 讀寫，且顯著減少未登入與靜態資源請求**：
  - 未登入瀏覽知識頁（`/learn/[slug]`）消除原本每次開頁 1 次 `POST recordLastVisit`（省下對應的 Worker 請求與 `supabase.auth.getUser()`）。
  - 未登入瀏覽科目頁（`/subjects`、`/subjects/[id]`）消除原本每次開頁 1 次 `POST listAnswerStatus`。
  - 每次載入頁面附帶的 `/manifest.webmanifest`、`/quiz-index.json`、`/search-data/*`、`/robots.txt`、`/sitemap.xml` 不再經過 `proxy.ts`，降低 Cloudflare Workers 請求數與 Supabase Auth 驗證次數。
  - 已登入者在作答後回到 `/subjects` 時會重抓一次最新 `listAnswerStatus()`（僅於作答過後觸發一次，一般切頁仍走快取）。

## 5. 跟規格不同的地方與原因

- 無；完全依 D-3 與 I-1 規格實作。額外在 `useAnswerProgress()` 掛載檢查 `checkAnswersDirty("__answer_progress__")`，確保即使在未載入 `quiz-index.ts` 的頁面完成作答後再以站內連結進 `/subjects` 也能立即取得最新進度。

## 6. 需要 Opus 或使用者決定的事

- 無。
