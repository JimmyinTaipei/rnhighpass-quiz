# 批次 18 總回報（18a～18c）

- **日期**：2026-12-08
- **Worktree**：`../rnhighpass-quiz-d`（port 3200，收工已關 dev server 並刪除 `.next`）
- **分支鏈**：
  `main` (`187499b` 基準) → `b18a-outbox-robust` (`1b16130`) → `b18b-ui-honest` (`e117fc5`) → `b18c-security-input` (`6496d99` + 本份總回報 commit)
- **狀態**：三包均已完成、各自 commit 並寫單包回報；**未合併、未部署、未碰 Supabase**，待 Opus 審核。
- **3,000 人讀寫量與補送風暴防護**：
  - 全批 **0 新增資料庫查詢與寫入**；`node scripts/supabase-usage-audit.mjs --strict` 通過（內容表 0 處，全站維持 60 處）。
  - 18a 暫時性錯誤改延後重試後，確保不會放大請求：遇暫時性錯誤立即中止該輪（只打 1 次請求）、指數退避 `15s → 30s → 60s → 120s → 240s → 480s → 600s`（上限 10 分鐘，3,000 人同時停留頁面且皆有待送時穩態峰值 ≤ 5 req/s）、前景 `visibilitychange` 15 秒節流、單次 `flushOutbox` 最多送 `4` 批（2,000 筆上限），加上單分頁去重與跨分頁 `navigator.locks` 鎖。

---

## Codex 第 2 輪（#1～#15）逐條處理總表

| Codex | 包 | 狀態 | 摘要 |
|---|---|---|---|
| #1 回應遺失後重送多算一次 | — | 未修（依規格留待「作答事件化」批） | 需事件 ID 與資料庫交易去重，規格明定不在本批範圍 |
| #2 離線同一題做兩次只記一次 | — | 未修（依規格留待「作答事件化」批） | 規格要求 18a 維持「按題號後蓋前」語意，之後與事件化一併處理 |
| #3 兩分頁新增／刪除待送互相覆寫 | 18a | 已修 | `localStorage` 改採每題獨立鍵 `answers:outbox:v2:<uid>:<questionId>`，兩分頁交錯新增／刪除不同題絕不互蓋；讀取時自動無損搬移舊版 `answers:outbox:v1:<uid>` |
| #4 同一份模擬考兩分頁續答互蓋 | — | 未修（依規格留待「作答事件化」批） | 規格明定之後與單一分頁編輯一起設計 |
| #5 資料庫暫時出錯 6 次，整批答案被丟 | 18a | 已修 | `submitAnswers` 明確區分暫時性（`retryable: true`）與永久性（`retryable: false`）；暫時性不加 `tries`、走指數退避（上限 10 分鐘）；永久失敗超次改移入 `answers-outbox-failed:<uid>` 並由 `AnswerOutboxSync` 顯示浮動條與對話框供「再試一次」「刪除」 |
| #6 答案檔讀不到仍回「已儲存」；寫入筆數沒核對 | 18a | 部分修（資料庫單批細粒度待事件化 RPC） | 已知考卷答案檔讀不到改回 `retryable: true` 且一筆都不寫；`executeGradedSubmit` 核對 `record_answers` 回傳筆數，少於送出數即回 `partial_write_mismatch` 不再誤報 `ok: true`；前端僅移除 `acceptedIds`。因本批不碰 Supabase migration，既有 RPC 僅回整數筆數，無法反推單批內哪一題被 DB 過濾（詳見 18a 報告第五節） |
| #7 超過 1,000 題交卷誤報斷線；分批失敗整份重排 | 18a | 已修 | 新增共用 `submitAnswersChunked`，超過 500 題／50 份考卷先分批依序送出，每批確認即移除、只有失敗批次進 outbox 並立即派發事件排程補送；只有 fetch 拋錯或 `navigator.onLine === false` 才顯示「網路不穩」，伺服器拒絕顯示對應文案；保留 `MAX_SUBMIT_ROWS = 1,000` 伺服器防線 |
| #8 登入狀態未確認就作答，沒有紀錄 | 18b | 已修 | 所有會呼叫 `submitAnswers` 的非受控 `QuestionCard` 在未傳 `userId` 且 `ViewerProvider` 仍在等 `/api/me` 時，選項鎖定為不可點（`aria-disabled="true"`）；無閃爍動畫，超過 3 秒才顯示「正在確認登入狀態…」；確認完成後立即開放 |
| #9 模擬考存檔失敗仍說重新整理不會遺失 | 18b | 已修 | `saveSession` 改回傳 `boolean` 並新增 `canPersistSessionStorage`；存檔失敗時考場內顯示固定提示「瀏覽器無法儲存進度，重新整理或關閉頁面會遺失作答」，恢復存檔後收起；「重新整理不會遺失／暫存在這台裝置」只在最近一次存檔成功時顯示 |
| #10 管理者預覽：畫面分數與個人統計相反 | 18b | 已修（預覽不入帳） | `applyQuestionEdit`／`applyMockQuestionEdit` 套用待發布 `content_edits` 時標記 `preview_edit: true`；`MockExamSession`、`ChapterQuizRunner`、`QuestionCard` 照預覽答案批改但不呼叫 `submitAnswers`、不進 outbox，交卷頁顯示「預覽模式：這次作答不計入個人統計」 |
| #11 刷新登入 cookie 時丟掉禁止快取標頭 | 18c | 已修 | `src/proxy.ts`、`src/lib/supabase-server.ts`、`src/app/(site)/auth/callback/route.ts` 均接收並套用 `setAll` 第二個參數 headers；proxy 轉址一併帶上；保底只要寫驗證 cookie 就設 `Cache-Control: private, no-store` |
| #12 回報字數單位不同 | 18c | 已修 | `ReportForm` 計數器、5 字門檻、2,000 字上限與 `submitReport` 驗證全面改用 `[...text].length`（Unicode 碼點，與 DB `char_length()` 一致）；實測「圖錯了🙏」計為 4 字並在前端擋下 |
| #13 回報限額提示「明天」 | 18c | 已修（改文案） | 改為「最近 24 小時的回報已達上限」；`/report` 頁複用已載入的 `getMyReports()` 時間清單推算本地 `HH:MM`（「約 HH:MM 後可再回報」），彈窗情境算不出時只顯示前半句 |
| #14 匯入訪客目標不驗科目章節 | 18c | 已修 | 抽出共用 `validateSchoolPlanScope`，一般建立與匯入訪客學校目標共用靜態目錄驗證；失效目標回 `invalid_scope` 不寫入、不被前端移除，確認卡逐項顯示「範圍已失效，請重新選擇」 |
| #15 搜尋字數沒上限 | 18c | 已修 | `SearchApp`、`SearchBox`、`/search`、`/learn?q=` 與 `searchParameters`／`searchHref` 共用 `SEARCH_QUERY_MAX_CHARS = 100`（Unicode 字元）；超過截斷並顯示「搜尋最多 100 字」，超長網址 `q` 截斷後照常搜尋不報錯 |

---

## 18a：作答待送不掉資料（#5、#6、#7、#3）

- **Commit**：`1b16130`（分支 `b18a-outbox-robust`）
- **詳細回報**：[report-18a.md](report-18a.md)
- **關鍵改動**：
  - `src/lib/answer-grading.ts`、`src/lib/actions.ts`：區分暫時性與永久性錯誤、追蹤已知考卷讀檔失敗回 `retryable: true` 且一筆不寫、核對 RPC 寫入筆數並回傳 `acceptedIds`／`rejectedIds`。
  - `src/lib/answer-outbox.ts`、`src/components/shell/AnswerOutboxSync.tsx`：每題獨立鍵 v2（自動無損搬移 v1）、指數退避（上限 10 分鐘）、單輪最多 4 批、失敗清單 `answers-outbox-failed:<uid>` 與極簡浮動條＋對話框、共用 `submitAnswersChunked`。
  - `ChapterQuizRunner`、`QuestionCard`、`MockExamSession`、`ResultView` 接入 `submitAnswersChunked` 與正確錯誤文案。
- **驗收**：
  - `scripts/test-answer-outbox.ts` **27 / 27**（含 18a 新增 6 項）、原有測試全過。
  - 截圖：[18a-failed-outbox-banner-1440.png](screens-18/18a-failed-outbox-banner-1440.png)、[18a-failed-outbox-dialog-1440.png](screens-18/18a-failed-outbox-dialog-1440.png)
- **跟規格不同處**：因本批不寫資料庫 migration，既有 `record_answers` RPC 僅回傳整數寫入筆數；遇到單批部分過濾（`0 < writtenCount < chunk.length`）時明確回 `partial_write_mismatch` 不誤報成功，待日後事件化 migration 再讓 RPC 回傳逐筆收件 ID。
- **要決定的事**：無阻斷項目。

---

## 18b：畫面提示照實說（#8、#9、#10）

- **Commit**：`e117fc5`（分支 `b18b-ui-honest`）
- **詳細回報**：[report-18b.md](report-18b.md)
- **關鍵改動**：
  - `QuestionCard.tsx`：等待 `/api/me` 期間鎖住非受控題卡選項、超過 3 秒才顯示「正在確認登入狀態…」。
  - `src/lib/mock-exam/session.ts`、`MockExamSession.tsx`、`ResultView.tsx`：`saveSession` 回傳 `boolean`＋`canPersistSessionStorage` 探測，存檔失敗顯示固定提示並隱藏「重新整理不會遺失」，恢復存檔即收起。
  - `content-edits.ts`、`types.ts`、`MockExamSession.tsx`、`ChapterQuizRunner.tsx`、`QuestionCard.tsx`：套用待發布修訂時標記 `preview_edit: true`，預覽作答照預覽答案批改但不呼叫 `submitAnswers`、不進 outbox，交卷頁顯示「預覽模式：這次作答不計入個人統計」。
- **驗收**：
  - `scripts/test-mock-exam-guest.ts` **15 / 15**（18b commit 時 14 / 14，加上既有回歸全過）。
  - dev server（port 3200，1440 寬）實測 #8 延遲 `/api/me`、#9 阻斷 `localStorage` 與恢復、#10 模擬考與章節作答預覽頁皆通過。
  - 截圖：[18b-search-auth-wait-1440.png](screens-18/18b-search-auth-wait-1440.png)、[18b-mock-save-failed-1440.png](screens-18/18b-mock-save-failed-1440.png)、[18b-preview-mode-result-1440.png](screens-18/18b-preview-mode-result-1440.png)
- **跟規格不同處**：僅於 `NODE_ENV === "development"` 在模擬考頁與 `/dev/quiz` 支援 `?preview=1` 方便本機不碰 Supabase 驗收截圖（正式環境無效）。
- **要決定的事**：無阻斷項目。

---

## 18c：安全與輸入小修（#11～#15）

- **Commit**：`6496d99`（分支 `b18c-security-input`）
- **詳細回報**：[report-18c.md](report-18c.md)
- **關鍵改動**：
  - `src/proxy.ts`、`src/lib/supabase-server.ts`、`src/app/(site)/auth/callback/route.ts`：套用 `setAll` 第二個參數 headers、proxy 轉址保留標頭、保底 `Cache-Control: private, no-store`。
  - `src/lib/report-fields.ts`、`ReportForm.tsx`、`actions.ts`、`src/app/(site)/report/page.tsx`：Unicode 碼點計數與截斷；24 小時回報限額新文案與 `/report` 本地時間推算。
  - `src/lib/plans.ts`、`guest-plan-sync.ts`、`plan-actions.ts`、`GuestPlanAdoptCard.tsx`：一般建立與訪客匯入共用 `validateSchoolPlanScope`，失效範圍回 `invalid_scope` 並顯示「範圍已失效，請重新選擇」。
  - `src/lib/search.ts`、`SearchApp.tsx`、`SearchBox.tsx`、`search/page.tsx`、`learn/(browse)/page.tsx`：共用 100 Unicode 字元上限與「搜尋最多 100 字」提示。
- **驗收**：
  - `scripts/lib/auth-redirects.test.mjs` **23 / 23**、`scripts/lib/search.test.mjs` **11 / 11**、`scripts/test-report-validation.ts` **5 / 5**、`scripts/test-guest-plan-sync.ts` **5 / 5**。
  - dev server（port 3200，1440 寬，0 console errors / 0 exceptions）實測 `curl -sI /auth/callback` 具 `cache-control: private, no-store`、回報表單「圖錯了🙏」計為 4/2000 並擋下、超長網址 `q` 與貼入 105 emoji 皆截斷為 100 字並顯示提示。
  - 截圖：[18c-report-unicode-count-1440.png](screens-18/18c-report-unicode-count-1440.png)、[18c-search-max-length-1440.png](screens-18/18c-search-max-length-1440.png)
- **跟規格不同處**：輸入框不加原生 UTF-16 `maxLength`（會錯算表情符號並在 `onChange` 前靜默裁切使截斷提示無法觸發），改由 `onChange` 呼叫共用的 Unicode 截斷函式處理。
- **要決定的事**：無阻斷項目。

---

## 整批最終靜態檢查與測試彙總（於 `b18c-security-input`）

| 檢查項目 | 結果 |
|---|---|
| `pnpm lint`（先刪 `.open-next`） | **0 錯誤**（僅既有 `scripts/table-merge.mjs` warning 1 則） |
| `npx next typegen && npx tsc --noEmit` | **0 錯誤** |
| `node scripts/check-ui.mjs` | **通過**（Tailwind 預設字級 88/90，其餘皆持平，0 新增違規） |
| `node scripts/supabase-usage-audit.mjs --strict` | **通過**（內容表 0、個人資料 48、管理 12、總計 60，**0 新增查詢**） |
| `node --experimental-strip-types scripts/test-answer-outbox.ts` | **27 / 27 通過** |
| `node --experimental-strip-types scripts/test-mock-exam-guest.ts` | **15 / 15 通過** |
| `node --experimental-strip-types scripts/test-account-guard.ts` | **6 / 6 通過** |
| `node --experimental-strip-types scripts/test-quiz-utils.ts` | **15 / 15 通過**（全題庫 9,210 題 0 不一致） |
| `node --experimental-strip-types scripts/test-guest-plan-sync.ts` | **5 / 5 通過** |
| `node --experimental-strip-types scripts/test-report-validation.ts` | **5 / 5 通過** |
| `node --test scripts/lib/auth-redirects.test.mjs` | **23 / 23 通過** |
| `node --test scripts/lib/search.test.mjs` | **11 / 11 通過** |
