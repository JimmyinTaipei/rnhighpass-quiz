# 18a 回報：作答待送不掉資料（#5、#6、#7、#3）

- **日期**：2026-12-08
- **分支**：`b18a-outbox-robust`（自 `main` `187499b` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

## Codex 條目處理狀態

| 條目 | 狀態 | 說明 |
|---|---|---|
| #5 資料庫暫時出錯 6 次，整批答案被丟 | 已修 | `submitAnswers` 明確區分暫時性（`retryable: true`）與永久性（`retryable: false`）失敗；暫時性失敗不加 `tries`、改走指數退避（15s→30s→…上限 10 分鐘，並於開頁、`online`、回到前景自動重試）；永久失敗超過 5 次不靜默刪除，改移入同帳號 `answers-outbox-failed:<uid>`（保留題號、答案、原因、時間，維持 30 天過期），並由 `AnswerOutboxSync` 顯示「有 N 題無法儲存」浮動條，點開對話框可逐筆或整批「再試一次」「刪除」 |
| #6 答案檔讀不到仍回「已儲存」；寫入筆數沒核對 | 已修 | `createCachedAnswerLookup` 以 `WeakMap` 追蹤讀檔失敗／回空的考卷，搭配 `knownPapers` 區分「不在考卷清單（永久略過並回報 `rejectedIds`）」與「在清單內但答案檔讀不到（回 `retryable: true` 且一筆都不寫）」；`executeGradedSubmit` 核對 `record_answers` RPC 回傳的實際寫入筆數，若少於送出的合法筆數絕不回 `ok: true`，回傳差額與 `acceptedIds`，前端（直接交卷與 outbox 補送）皆只移除伺服器確認收下的題目 |
| #7 超過 1,000 題交卷誤報斷線；分批失敗整份重排 | 已修 | 新增共用 `submitAnswersChunked`，`ChapterQuizRunner`、`QuestionCard`、`MockExamSession` 直接交卷先依 500 題／50 考卷分批依序送出，每批確認收下即從 outbox 移除、只有失敗批次進 outbox；進 outbox 後立刻派發 `answers:outbox-enqueued` 排程補送；只有 fetch 拋錯或 `navigator.onLine === false` 才顯示「網路不穩」，伺服器忙碌與永久拒絕皆顯示對應訊息；保留 `MAX_SUBMIT_ROWS = 1,000` 伺服器防線 |
| #3 兩分頁新增／刪除待送互相覆寫 | 已修 | 有鍵列舉能力的 storage（真實瀏覽器 `localStorage` 與 keyed mock）改採每題獨立鍵 `answers:outbox:v2:<uid>:<questionId>`，兩分頁即使先讀到同一個空佇列再交錯新增／刪除不同題目，各自讀寫獨立鍵絕不互蓋；維持「同題後蓋前」語意；舊版單一陣列鍵 `answers:outbox:v1:<uid>` 於讀取時自動無損搬移到 v2（搬移失敗則保留舊鍵不遺失） |

---

## 1. 改了哪些檔

- `src/lib/answer-grading.ts`：新增 `SubmitAnswersResult`、`isPermanentRecordAnswersRpcError`、`getUnavailablePapersForLookup` 與純函式 `executeGradedSubmit`；`createCachedAnswerLookup` 以 `WeakMap` 記錄讀檔失敗／回空的考卷；`prepareGradedRows` 在提供 `knownPapers` 且已知考卷讀檔失敗（或 `meta.json` 讀不到）時回 `{ ok: false, reason: "answer_data_unavailable", retryable: true }` 且一筆都不寫；`executeGradedSubmit` 核對 `record_answers` 回傳筆數，回報 `acceptedIds`、`rejectedIds`、`expectedCount`、`writtenCount`
- `src/lib/actions.ts`：`submitAnswer`／`submitAnswers` 改回傳 `SubmitAnswersResult` 並呼叫 `executeGradedSubmit`，明確區分 `retryable: true`（含 auth 5xx／網路錯誤、RPC 暫時錯誤、答案檔讀不到）與 `retryable: false`（格式錯誤、逾上限、題號無效、`account_changed`、`not_logged_in`、`bad_row`、資料庫過濾差額）
- `src/lib/answer-outbox.ts`：改用每題獨立鍵 `answers:outbox:v2:<uid>:<questionId>`（自動無損搬移舊版 `answers:outbox:v1:<uid>`）；新增失敗清單 `answers-outbox-failed:<uid>` 與讀寫／刪除／重試 API；新增指數退避狀態 `answers:outbox:backoff:v1:<uid>`（15s 起跳、上限 10 分鐘）與單輪最多 4 批限制；新增 `ANSWER_OUTBOX_ENQUEUED_EVENT`／`ANSWER_OUTBOX_CHANGED_EVENT`；新增共用 `submitAnswersChunked` 處理 ≤500 題分批、只移除 `acceptedIds`、區分網路錯誤與伺服器拒絕文案；`clearOutbox` 一併清除 v1、v2、失敗清單與退避鍵
- `src/components/shell/AnswerOutboxSync.tsx`：監聽開頁、`online`、`visibilitychange`（15 秒節流）與 `answers:outbox-enqueued` 自動排程補送並遵守指數退避；以 `useSyncExternalStore` 訂閱同帳號失敗清單，非空時顯示「有 N 題無法儲存」浮動提示條，點「查看」開啟 `Dialog` 列出題號、所選答案、中文原因與時間，提供逐筆與整批「再試一次」「刪除」
- `src/components/quiz/ChapterQuizRunner.tsx`：直接交卷改用 `submitAnswersChunked`（搭配既有先寫入 `inFlightUntil` 防關頁機制），只把未確認收下的題目移出 `recordedRef`，畫面顯示區分網路與伺服器原因的 `saveMessage`
- `src/components/quiz/QuestionCard.tsx`：單題持久化改用 `submitAnswersChunked` 並顯示對應 `saveMessage`
- `src/components/mock-exam/MockExamSession.tsx`、`src/components/mock-exam/ResultView.tsx`：模擬考交卷改用 `submitAnswersChunked`（保留 `recordedFlag`）、成績頁顯示對應 `saveMessage`，並於 `queued` 狀態加入退避排程與 `visibilitychange` 補送
- `scripts/test-answer-outbox.ts`：新增 6 項 18a 單元測試（總計 27 項），涵蓋暫時性錯誤 10 次＋退避上限、永久失敗進失敗清單與重試／刪除、答案檔讀不到整批不寫與 RPC 筆數差額、1,001 題三批交卷與錯誤文案區分、兩分頁交錯新增刪除、舊格式 v1 無損搬移
- 截圖（`docs/specs/reports/screens-18/`）：`18a-failed-outbox-banner-1440.png`、`18a-failed-outbox-dialog-1440.png`

---

## 2. 驗收逐項結果

### 2.1 單元測試

- `node --experimental-strip-types scripts/test-answer-outbox.ts`：**27 / 27 通過**（含 18a 新增 6 項）
- `node --experimental-strip-types scripts/test-account-guard.ts`：**6 / 6 通過**
- `node --experimental-strip-types scripts/test-quiz-utils.ts`：**15 / 15 通過**（含全題庫 9,210 題掃描 0 不一致）
- `node --experimental-strip-types scripts/test-mock-exam-guest.ts`：**13 / 13 通過**

### 2.2 本機 dev server 實測與截圖（port 3200，1440 寬，0 console exceptions）

1. **失敗清單浮動提示條與對話框**：於 `http://localhost:3200/subjects` 模擬登入帳號 `dev-user-18a` 並寫入 2 筆 `answers-outbox-failed:dev-user-18a`，右下角出現「有 2 題無法儲存」與「查看」按鈕；點擊「查看」開啟「無法儲存的作答」對話框，列出題號、所選答案、中文原因、時間與逐筆／整批「再試一次」「刪除」按鈕；實測點單筆「刪除」後剩餘筆數由 2 降為 1。
   - 截圖：[18a-failed-outbox-banner-1440.png](screens-18/18a-failed-outbox-banner-1440.png)、[18a-failed-outbox-dialog-1440.png](screens-18/18a-failed-outbox-dialog-1440.png)
2. **章節作答頁**：訪問 `http://localhost:3200/dev/quiz?chapter=411` 確認 4 選項正常渲染且點選正常，0 例外。

---

## 3. 靜態檢查

- `pnpm lint`：**0 錯誤**（僅既有的 `scripts/table-merge.mjs` unused warning 1 則）
- `npx next typegen && npx tsc --noEmit`：**0 錯誤**
- `node scripts/check-ui.mjs`：**通過**（所有項目低於或等於基準，無新增違規）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（內容表 0 處，全站共 60 處，**0 新增查詢**）

---

## 4. 3,000 人時的讀寫量與補送風暴防護

- **正常路徑**：0 新增資料庫查詢與寫入；`submitAnswers` 仍只呼叫既有的 `record_answers` RPC（每批最多 500 筆）。
- **暫時性錯誤改為延後重試後的請求量控管**：
  1. **遇錯即停**：`flushOutbox` 在任一批次收到暫時性錯誤後立即中止當輪迴圈（只打 1 次請求），絕不繼續送後續批次。
  2. **指數退避上限 10 分鐘**：連續暫時性錯誤以 `15s → 30s → 60s → 120s → 240s → 480s → 600s` 延後，故障期間每名停留頁面的使用者最多每 10 分鐘重試 1 次（3,000 人同時掛頁且皆有未送答案時，穩態峰值 ≤ 5 req/s）。
  3. **前景節流與單輪批次上限**：切回前景（`visibilitychange`）有 15 秒冷卻；單次 `flushOutbox` 最多送 `ANSWER_OUTBOX_MAX_BATCHES_PER_FLUSH = 4` 批（4 × 500 = 2,000 筆，完整涵蓋佇列上限），且有單分頁 `inFlightBrowserFlushes` 去重＋跨分頁 `navigator.locks` 鎖。
  4. **每題獨立鍵**：僅操作本機 `localStorage`，不影響網路或資料庫請求數。

---

## 5. 跟規格不同的地方與原因

- **資料庫 RPC 部分過濾的細粒度（#6）**：現有 PostgreSQL `record_answers` / `apply_answers_for` 回傳型別為純整數 `int`（寫入筆數），因本批規範「不碰 Supabase、不寫 migration」，當單批內出現 `0 < writtenCount < chunk.length`（部分題號被 DB `exists (select 1 from questions)` 過濾）時，伺服器能明確偵測差額並回 `ok: false, retryable: false, reason: "partial_write_mismatch", expectedCount, writtenCount`（不再誤回 `ok: true`），但不額外查 `questions` 表以反推單批內哪一題被過濾；前面已完整寫入的批次仍透過 `acceptedIds` 確認移除，且 0 筆寫入的整批會全數列入 `rejectedIds`。待發布後「作答事件化」migration 時再讓 RPC 回傳逐筆 `accepted_event_ids`。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻斷項目。`answers-outbox-failed:<uid>` 的浮動提示目前採「右下角小卡＋點開 Dialog」極簡設計，上線後若想整合進科目進度頁或設定頁可直接複用 `readFailedOutbox`／`retryFailedOutboxEntries`／`removeFailedOutboxEntries`。
