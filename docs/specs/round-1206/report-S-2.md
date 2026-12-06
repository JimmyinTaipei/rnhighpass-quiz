# S-2 外部檢測第 2 次修補回報

> 日期：2026-12-06｜分支：`s-2-answer-outbox`（自 `main` `4a65746` 切出）｜工作目錄：`../rnhighpass-quiz-c`
> 資料庫：不寫 migration、**0 新增 Supabase 查詢**；不跑 `pnpm build`／`cf:deploy`；收尾已關閉 port 3500 dev server 並刪除 `.next`

---

## 一、改了哪些檔

- `src/lib/answer-grading.ts`：移除跨請求共用的模組層級 `inFlight` Promise Map（符合 Cloudflare Workers I/O 隔離規範），保留純資料 `paperCache` 並於單次呼叫內以區域變數 `Set` 去重；新增 `MAX_SUBMIT_ROWS`（1,000）與 `MAX_SUBMIT_PAPERS`（60）上限檢查，以及 `knownPapers`（`meta.json` 考卷清單）過濾，不存在的考卷不觸發讀檔。
- `src/lib/actions.ts`：`submitAnswers` 加上單次 1,000 筆與 60 份考卷上限並快取 `meta.json` 考卷代號清單（純資料 `Set`）過濾假考卷；`updateQuestion` 存檔時以 `isValidQuestionAnswer()` 驗證 `answer` 必為送分或可解析出至少一個 A–D 字母。
- `src/lib/answer-outbox.ts`（新增）：實作 `localStorage` 待送出暫存 `answers:outbox:v1`（`{questionId, selectedOption, at}`、同題只留最新、上限 2,000 筆）、依 500 筆／50 份考卷切批的 `flushOutbox()`（失敗或例外保留、成功僅移除已送出的舊版本避免誤刪送出期間新答），以及統一的結果頁狀態文案 `ANSWER_SAVE_STATUS_COPY`。
- `src/components/shell/AnswerOutboxSync.tsx`（新增）：掛載於主站外框的小型 client 元件，僅在已登入且 outbox 非空時於頁面載入與 `online` 事件補送並清空；未登入不送出、也不清空。
- `src/app/(site)/layout.tsx`：掛載 `<AnswerOutboxSync />`。
- `src/components/quiz/ChapterQuizRunner.tsx`：`flush()` 改用 `try/catch`，送出失敗或拋例外時寫入 outbox 並把該批題號從 `recordedRef` 移除；結果頁依實際狀態顯示「儲存中…」→「作答已記錄，答錯的題目已收進我的題本。」／「網路不穩，作答先存在這台裝置，連上網路後會自動補送」（使用 `text-warning-ink` token），並於 `answers:outbox-flushed` 事件補送完成時即時更新；`formatClock` 與 `spent` 補上 `Math.max(0, …)`。
- `src/components/quiz/QuestionCard.tsx`：改用 `isBonusAnswer()` 統一判斷送分題（無法解析且非送分時顯示原始答案字串，不再四個選項全綠）；單題模式 `handleSelect()` 補上 `try/catch`，失敗時寫入 outbox 並顯示待補送提示。
- `src/components/mock-exam/ResultView.tsx`：`correctAnswerLabel()` 與題目檢視改用 `isBonusAnswer()`，無法解析且非送分時顯示原始答案字串不四選項全綠；成績卡新增 `saveStatus` 顯示列（供主站 `simplified` 模式顯示儲存／已記錄／待補送狀態）；`usedMinutes` 計算補 `Math.max(0, …)`。
- `src/components/print/PrintQuestion.tsx`：同步改用 `isBonusAnswer()` 判斷送分題與選項高亮，消除全站殘餘的 `accepted.length === 0` 送分假設。
- `src/lib/quiz-utils.ts`：新增並匯出 `isValidQuestionAnswer()`，供管理員編輯題目驗證與單元測試使用。
- `src/lib/mock-exam/session.ts`：`validateSession()` 濾掉不在本卷的 `answers`／`marks` 鍵並將 `zoom` 夾在 `[70, 200]`；新增 `sessionStorageKey()` 與選填 `storageScope` 參數，支援依使用者 ID／`guest` 隔離存檔；`gradeSession()` 改直接呼叫 `isBonusAnswer()`。
- `src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx`：將既有 `requireUser()` 回傳的 `user?.id` 傳給 `<MockExamSession userId={user?.id} />`（0 新增查詢）。
- `src/components/mock-exam/MockExamSession.tsx`：確認頁有未交卷存檔時持續倒數；按「繼續作答」前檢查 `remainingMs <= 0` 直接交卷；作答與確認頁計時 effect 啟動時同步 tick 一次；`restore()` 逾時自動交卷依 `simplified` 進 `result` 或 `ended`；主站模式改以 `userId || "guest"` 隔離 storage key 與已記錄旗標，成功寫入後才記旗標、失敗寫入 outbox 並於成績頁顯示真實狀態；`formatClock` 補 `Math.max(0, …)`。
- `src/components/mock-exam/WaitingScreen.tsx`：`formatClock` 補上 `Math.max(0, …)`。
- `src/components/quiz/PracticeSetup.tsx`：`readSaved()` 補純物件檢查與欄位白名單清洗，防止 `localStorage` 存到 `null`、`[]` 或髒值時畫面崩潰。
- `scripts/test-quiz-utils.ts`：配合 `prepareGradedRows()` 回傳 `{ ok, rows }` 結構更新既有 3 處斷言。
- `scripts/test-answer-outbox.ts`（新增）：S-2 單元測試，涵蓋 outbox、上限與假考卷過濾、無跨請求共用 Promise、管理員答案驗證、`validateSession` 與 storage key 隔離。
- `docs/specs/round-1206/s2-mock-confirm-countdown.png`、`s2-mock-timeout-submit.png`（新增）：電腦版 1440×900 模擬考倒數與逾時直接交卷驗收截圖。

---

## 二、驗收逐項結果

### 1. 單元測試（`scripts/test-answer-outbox.ts` 與 `scripts/test-quiz-utils.ts`）

指令：
```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
node --experimental-strip-types scripts/test-quiz-utils.ts
node --experimental-strip-types scripts/test-answer-outbox.ts
```

輸出摘要：
- `scripts/test-quiz-utils.ts`：**15 項測試全部通過**（全題庫 9,210 題新舊判斷不一致 **0 題**）。
- `scripts/test-answer-outbox.ts`：**13 項測試全部通過**：
  ```text
  === 1. answer-outbox 暫存與補送 ===
    ✓ 加入 outbox 並寫入 answers:outbox:v1，正規化選項大小寫
    ✓ 同題只留最新一筆（新 at 覆蓋舊值，舊 at 不覆蓋新值）
    ✓ 上限 2,000 筆：超過時丟掉最舊、保留最新 2,000 筆
    ✓ flushOutbox：失敗或例外時保留 outbox，恢復成功後清除並移除 key
    ✓ flushOutbox：送出期間同題新答不誤刪；橫跨 >50 份考卷自動切批
    ✓ outbox 讀到髒資料（非陣列、壞 JSON）回傳空陣列不報錯

  === 2. prepareGradedRows 上限與 knownPapers 過濾 ===
    ✓ 不存在考卷經 meta.json 過濾後不觸發讀檔（0 次 loadPaper）
    ✓ 超過 1,000 筆回 too_many_rows，且不觸發讀檔
    ✓ 超過 60 份不同考卷回 too_many_papers，且不觸發讀檔
    ✓ createCachedAnswerLookup 不跨請求共用 inFlight Promise，單次呼叫內重複考卷仍去重

  === 3. 送分判斷與管理員答案驗證 ===
    ✓ isValidQuestionAnswer：送分與可解析字母通過，空字串或亂填擋下

  === 4. 模擬考 validateSession 與 storage key 隔離 ===
    ✓ validateSession 濾掉非本卷 answers/marks 鍵，zoom 夾在 70–200
    ✓ sessionStorageKey 依使用者隔離（userId / guest / 未隔離考場站）

  全部通過：13 項測試
  ```

### 2. 本機瀏覽器實測：作答暫存補送與 `PracticeSetup` 髒資料（port 3500，Chrome `--headless=new` 1440×900）

- **主站未登入限制與驗證說明**：
  - 本機 `pnpm dev -p 3500` 未登入 Supabase 帳號（`/api/me` 回 `loggedIn: false`），`/chapters/[id]/quiz` 須登入故改測 `/dev/quiz?chapter=412` 與 `/dev/practice`。
  - 實測 1（`PracticeSetup` 髒資料）：於 `/dev/practice` 依序寫入 `practice:last:v1` 為 `"null"`、`"[]"`、`'"str"'` 與非法巢狀欄位後重整，頁面皆正常渲染且顯示「開始（…）」，Console / Page 錯誤 **0**。
  - 實測 2（`AnswerOutboxSync` 未登入不送不清）：寫入測試項目至 `localStorage["answers:outbox:v1"]` 後載入 `/` 並等 `/api/me` 完成，確認 `answers:outbox:v1` 完整保留未被清除。
  - 實測 3（`ChapterQuizRunner` 交卷流程）：於 `/dev/quiz?chapter=412` 作答並交卷，正常進入「測驗結束」結果頁，Console / Page 錯誤 **0**。
  - 離線失敗 → 暫存 → 恢復連線補送清空路徑：因本機未登入，以 `scripts/test-answer-outbox.ts` 模擬 `submitAnswers` 離線拋錯（`TypeError: Failed to fetch`）與回傳 `{ ok: false, reason: "not_logged_in" }` 驗證 outbox 完整保留，接著切換為成功回傳 `{ ok: true }` 驗證 `flushOutbox()` 補送並移除 `answers:outbox:v1` 與觸發 `onBatchSuccess`；`ChapterQuizRunner` 與 `MockExamSession` 皆於失敗／例外時呼叫 `enqueueOutbox(rows)` 並切換 `saveStatus` 為 `"queued"`（顯示「網路不穩，作答先存在這台裝置，連上網路後會自動補送」），補送完成後轉為 `"saved"`。

### 3. 本機瀏覽器實測：模擬考倒數、逾時直接交卷與髒存檔（`SITE_MODE=mock pnpm dev -p 3500`，1440×900）

- 登入模擬考場並進入 `/mock-exam/115-3/FA`，作答建立存檔後實測 3 項情境（Console / Page 錯誤 **0**）：
  1. **確認頁倒數與按繼續直接交卷**：將存檔 `startedAt` 設為剩餘約 6 秒後重整確認頁，實測剩餘時間由 `00:00:05` 持續倒數至 `00:00:02` 再到 `00:00:00`；歸零後點擊「繼續作答」，直接交卷進入「本節考試結束！」畫面（未進作答頁）。
     - 截圖：`s2-mock-confirm-countdown.png`、`s2-mock-timeout-submit.png`
  2. **剩 5 秒離開、等 10 秒再進**：將存檔設為剩 5 秒並離開至 `/mock-exam/select`，等待 10 秒後重進 `/mock-exam/115-3/FA`，`restore()` 立即自動交卷進入「本節考試結束！」。
  3. **髒存檔清洗**：注入非本卷鍵 `"999-9_ZZ_999": "B"` 與 `zoom: 30` 後重整確認頁，顯示「已作答 1 / 50 題」（非本卷鍵已濾除），進入作答後存檔 `zoom` 自動夾回 `70`。

---

## 三、靜態檢查結果

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit
pnpm lint
node scripts/check-ui.mjs
node scripts/supabase-usage-audit.mjs --strict
```

- **`npx tsc --noEmit`**：通過（**0 errors**）
- **`pnpm lint`**：通過（**0 errors**；僅餘既有 `scripts/table-merge.mjs` line 34 warning）
- **`node scripts/check-ui.mjs`**：通過（全數護欄 `沒有增加`＋深色模式兩組宣告一致）
- **`node scripts/supabase-usage-audit.mjs --strict`**：通過（總計 56 處呼叫：內容表 0、個人資料 44、管理 12，**0 新增查詢**）

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫（正常路徑）**：**0 新增**。`AnswerOutboxSync` 進入頁面先讀本機 `localStorage`，outbox 為空時不發出任何網路請求；`MockExamPaperPage` 重用既有 `requireUser()` 回傳的 `user.id`，未增加任何查詢。
- **Supabase 讀寫（失敗補送路徑）**：僅在原交卷失敗（網路中斷或暫時錯誤）時，於下次載入頁面或瀏覽器恢復 `online` 時補打原本該成功的那 1 次 `submitAnswers`（單批 ≤ 500 筆／≤ 50 份考卷，對齊資料庫 `record_answers` 上限）。
- **Workers 靜態檔與記憶體**：`knownPapersCache` 僅快取 135 個短字串（`< 5 KB`），過濾掉全部假考卷代號，避免惡意或壞題號造成無謂 ASSETS 讀取；移除跨請求 `inFlight` 後，最壞情況為冷啟動併發兩請求同時讀同一份尚未進快取的靜態 JSON，落袋後立即命中純資料 `paperCache`。

---

## 五、跟本文件不同的地方與原因

1. **`flushOutbox` 自動依 500 筆與 50 份考卷切批**：
   - Outbox 上限為 2,000 筆，而 S-2 第 3 點將單次 `submitAnswers` 上限定為 1,000 筆／60 份考卷。若離線跨多章作答累積超過上限，一次送出會被伺服器擋下導致 outbox 永遠清不掉；切批（≤ 500 筆且 ≤ 50 份考卷）可同時對齊伺服器上限與資料庫 500 筆 RPC 批次，且每批成功即依 `at` 移除已送出條目，不會誤刪補送途中同題的新答案。
2. **順手統一 `QuestionCard` 單題模式與 `PrintQuestion`**：
   - `QuestionCard` 單題作答原本 `submitAnswer` 沒有 `try/catch`，離線時會產生未攔截 rejection；已一併接入 `enqueueOutbox` 並顯示待補送提示。
   - `PrintQuestion.tsx` 原本也以 `accepted.length === 0` 當送分判斷，已同步改用 `isBonusAnswer()` 以消除全站殘留。
3. **`MockExamSession` 成績頁於 `queued` 狀態監聽 `online`**：
   - 主站模擬考位於 `(exam)` layout，不經過 `(site)/layout.tsx` 的 `AnswerOutboxSync`；若使用者停在模擬考成績頁等到網路恢復，補上 `online` 監聽可即時補送、寫入已記錄旗標並更新狀態文字（離開回到主站時亦會由 `AnswerOutboxSync` 補送）。

---

## 六、需要 Opus 或使用者決定的事

1. **線上實測建議（補進 `test-walkthrough`）**：本機無登入 Google 帳號，建議上線後用真實帳號在 DevTools 切 Offline 實測一次章節測驗與主站模擬考交卷，確認「儲存中…」→「網路不穩，作答先存在這台裝置，連上網路後會自動補送」→ 切回 Online 後自動清空 `answers:outbox:v1` 且畫面轉為「作答已記錄，答錯的題目已收進我的題本。」。
2. 本包已驗收完成並 commit 於 `s-2-answer-outbox`，等待 Opus 審核後決定合併與部署。
