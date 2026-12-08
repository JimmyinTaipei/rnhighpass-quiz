# 9a 回報：作答不丟、不重複（R1 C-1、C-2 跨分頁鎖）

- **分支**：`r1-fix-9a`（自 `main` `0941a80` 開出）
- **對應問題**：`docs/specs/reports/report-R1-2026-12-07.md` C-1、C-2（跨分頁鎖；write-ahead 依規格延後）
- **日期**：2026-12-07

## 1. 改了哪些檔

- `src/lib/answer-outbox.ts`：`writeOutbox` 回傳是否成功寫入、`enqueueOutbox` 改回傳 `{ written, entries }` 並新增 `"failed"` 狀態與未存到文案；`flushOutbox` 在保留原本單分頁 `inFlightBrowserFlushes` 去重的前提下，新增跨分頁互斥鎖（優先 `navigator.locks.request("answers-outbox:<uid>", …)`，拿到鎖後才讀 outbox；不支援或受限拋錯時退回 `localStorage` 30 秒短鎖 `answers:outbox:lock:v1:<uid>`，含批次續約與 owner 驗證釋放）。
- `src/components/quiz/QuestionCard.tsx`：新增選用 prop `userId`，寫入 outbox 改用 `userId ?? viewer.userId`；依據 `enqueueOutbox().written` 區分「已暫存」與「這次作答沒有存到，請再試一次」（附「再試一次」按鈕，不會在沒寫入時誤報已暫存）；並監聽 `answers:outbox-flushed` 於補送完成後清除暫存提示。
- `src/components/quiz/ChapterQuizRunner.tsx`：依 `enqueueOutbox().written` 切換 `"queued"`／`"failed"` 狀態，失敗時以警示色顯示未存到文案並提供「再試一次」重新送出。
- `src/components/mock-exam/MockExamSession.tsx`：依 `enqueueOutbox().written` 切換 `"queued"`／`"failed"` 狀態，避免寫入失敗時誤報已暫存。
- `src/components/mock-exam/ResultView.tsx`：補上 `saveStatus === "failed"` 的警示色樣式（`text-incorrect-ink`）。
- `src/app/(site)/chapters/[chapterId]/page.tsx`：將 SSR 已查詢的 `user?.id ?? null` 傳給 `TopicSection`。
- `src/components/reading/TopicSection.tsx`：將 `userId` 透傳給主章題卡、跨章收錄（`CrossBlock`）與子主題遞迴 `QuestionCard`。
- `src/app/(site)/exams/[paper]/[group]/page.tsx`：將 SSR 已查詢的 `user?.id ?? null` 傳給 `QuestionCard`。
- `src/app/(site)/diseases/[tag]/page.tsx`：將 SSR 已查詢的 `user?.id ?? null` 傳給 `QuestionCard`。
- `src/app/(site)/favorites/page.tsx`：取得 `requireUser` 回傳的 `user` 並將 `userId={user.id}` 傳給 `NotebookList`。
- `src/app/(site)/mistakes/page.tsx`：取得 `requireUser` 回傳的 `user` 並將 `userId={user.id}` 傳給 `NotebookList`。
- `src/components/notebook/NotebookList.tsx`：接收 `userId` 並透傳給展開後的 `QuestionCard`。
- `src/components/learn/ArticleView.tsx`：將 `user?.id ?? null` 放入 `RenderContext`（靜態 `/learn/[slug]` 為 `null` 退回 `viewer.userId`，動態知識面板 `/k/[slug]` 直接拿到 SSR `userId`）。
- `src/components/learn/ArticleRenderer.tsx`：將 `ctx.userId` 傳給 `ScopedQuestionBlock`。
- `src/components/learn/ScopedQuestionBlock.tsx`：將 `userId` 傳給 `QuestionList`。
- `src/components/learn/QuestionList.tsx`：將 `userId` 傳給 `QuestionCard`。
- `scripts/test-answer-outbox.ts`：更新既有斷言對齊 `{ written, entries }`，並補上 4 項新測試（無 `uid`／無 storage／寫入拋錯回傳 `written: false`、`navigator.locks` 雙 flush 只送一次、`localStorage` 短鎖雙 flush 只送一次、短鎖逾時 30 秒可重拿且舊分頁結束不誤刪新鎖）。
- `docs/specs/reports/report-9a.md`：本回報文件。

## 2. 驗收逐項結果

### 2.1 單元測試
- 指令：`node --experimental-strip-types scripts/test-answer-outbox.ts`
- 輸出摘要：**19/19 全部通過**，包含新增：
  - `enqueueOutbox(null / "" / "   ", ...)` 回傳 `{ written: false, entries: [] }` 且不寫任何 key
  - `storage = null`、`setItem` 拋 `QuotaExceededError`、無效選項列均回傳 `written: false`
  - 跨分頁鎖（`navigator.locks` 模擬排他鎖）：兩個 `flushOutbox` 同時執行，第 2 個等拿到鎖後才讀 outbox（已清空），`submitAnswers` 只呼叫 **1 次**
  - 跨分頁退回 `localStorage` 短鎖（`locks: null`）：兩個 `flushOutbox` 同時執行，第 2 個回傳 `reason: "locked"`，`submitAnswers` 只呼叫 **1 次**，完成後釋放短鎖
  - `localStorage` 短鎖逾時（30 秒）：`NOW + 29,999ms` 仍被擋、`NOW + 30,000ms` 可重新接手補送；慢分頁結束時因 owner 不符不會誤刪新分頁的鎖

### 2.2 本機雙分頁離線作答與恢復連線補送實測（`pnpm dev -p 3200`）
- 測試方式：以獨立 headless Chrome profile 同時開啟兩個分頁至 `http://localhost:3200/exams/114-3/FA`，透過 CDP Fetch 攔截 `/api/me` 回傳測試帳號 `test-user-9a` 並攔截 `submitAnswers` Server Action（加 350ms 延遲放大雙分頁競態視窗，且完全不對正式 Supabase 寫入）。
- 實測結果：
  1. **C-1 寫入失敗不假報已暫存**：在分頁 1 模擬離線並讓 `localStorage.setItem` 拋 `QuotaExceededError` 後點選第 1 題選項 → 畫面顯示「這次作答沒有存到，請再試一次」與「再試一次」按鈕，**未顯示**「先存在這台裝置」，`localStorage` 無寫入。
  2. **離線暫存**：恢復 `localStorage` 並維持離線點選第 2 題選項 → 寫入 `answers:outbox:v1:test-user-9a`（`114-3_FA_002`）且畫面顯示「網路不穩，作答先存在這台裝置，連上網路後會自動補送」。
  3. **C-2 雙分頁同時恢復連線**：恢復連線並於分頁 1、分頁 2 同時觸發 `online` 事件 → Chrome 原生 `navigator.locks` 生效，**`submitAnswers`（對應 `record_answers` RPC）總計只被呼叫 1 次**（僅 Tab1 送出 `[[{"questionId":"114-3_FA_002","selectedOption":"A"}],"quiz"]`），完成後 `answers:outbox:v1:test-user-9a` 清空，分頁 1 題卡上的暫存提示同步消除。
- **註**：為避免無測試 Google 帳密下對正式 Supabase 寫入，上述雙分頁實測以攔截 Server Action 驗證真實編譯後的瀏覽器程式與 Chrome `navigator.locks` 行為；使用者本機審核時可用自己的測試 Google 帳號在 DevTools Network 複驗一次實際 `record_answers` 寫入。

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx next typegen && npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（無任何項目超出基準；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增查詢、內容表 0 處）。

## 4. 3,000 人時的讀寫量

- 所有傳入 `userId` 的頁面（章節、歷年考卷、疾病、收藏本、錯題管理、知識面板）原本就已有 `getCurrentUser()`／`requireUser()`，本包 **0 新增 Supabase 查詢**。
- `flushOutbox` 補上跨分頁鎖後，3,000 名使用者同時開多分頁恢復連線時，每個帳號原本可能產生 2～N 倍重複 `record_answers` RPC 寫入，現收斂為固定 1 次，實際降低高峰寫入量並避免錯題／統計重複累計。

## 5. 跟規格不同的地方與原因（含「之後再做」）

1. **之後再做（依規格延後）**：交卷前 write-ahead（在 `ChapterQuizRunner`／`MockExamSession` 交卷送出前先寫 outbox 並在 `saving` 期間維持 `beforeunload` 保護，避免交卷途中關分頁掉單）本包依指示不做，留待後續批次處理。
2. **雙分頁實測未打正式 Supabase**：因無獨立自動化測試 Google 帳號且遵循不共用使用者 Chrome profile 原則，改以獨立無頭 Chrome 開真實雙分頁＋CDP 攔截 Server Action 驗證跨分頁 `navigator.locks` 僅送出 1 次。
3. **未存到狀態附「再試一次」按鈕**：`QuestionCard` 作答後選項列會鎖定，若直接只寫「請再按一次」使用者無法重按選項，因此改為「這次作答沒有存到，請再試一次」並在同列提供可點擊的「再試一次」按鈕（`ChapterQuizRunner` 結果頁同處理）。

## 6. 需要 Opus 或使用者決定的事

1. 若希望連同真實 Supabase `record_answers` 走一次端對端確認，請使用者在本機以自己的測試 Google 帳號開兩個分頁、DevTools 切 Offline 作答一題再切回 Online，確認 Network 只送出 1 次補送請求。
2. C-2 的 write-ahead（交卷途中關分頁防丟單）已列為「之後再做」，待後續排程決定是否納入發布前或發布後批次。
