# S-2 修正回報（12-06 審後）

> 日期：2026-12-06｜分支：`s-2-answer-outbox`（接續 `7233e7d`）｜工作目錄：`../rnhighpass-quiz-c`
> 資料庫：不寫 migration、**0 新增 Supabase 查詢**；不跑 `pnpm build`／`cf:deploy`；確認無 port 3500 dev server、已刪除 `.next`

---

## 一、改了哪些檔

- `src/lib/answer-outbox.ts`：
  - 改為分帳號 storage key `answers:outbox:v1:<userId>`（`answerOutboxKey()`），未帶 `userId` 時所有讀寫與補送皆安全略過，並提供 `clearLegacyOutbox()` 清除舊版無 id 的 `answers:outbox:v1`。
  - 每筆 `OutboxEntry` 新增 `tries` 欄位；補送遭伺服器拒絕（且 `reason !== "not_logged_in"`）時該批 `tries + 1`，超過 `ANSWER_OUTBOX_MAX_TRIES`（5 次）或 `at` 超過 `ANSWER_OUTBOX_MAX_AGE_MS`（30 天）直接丟棄；`not_logged_in` 與網路例外不計次數。
  - 瀏覽器端單分頁補送鎖改為依 `userId` 分開的 `Map`，避免同分頁切換帳號互相干擾。
- `src/components/viewer/ViewerProvider.tsx`：`Viewer` 型別與匿名預設值新增 `userId: string | null`。
- `src/app/(site)/api/me/route.ts`：回傳既有的 `user.id` 作為 `userId`（沿用原 `getCurrentUser()`，0 新增查詢；回應原本即 `Cache-Control: private, no-store`）。
- `src/components/shell/AnswerOutboxSync.tsx`：掛載時呼叫 `clearLegacyOutbox()` 清掉舊無 id key；僅於已登入且有 `viewer.userId` 時讀取與補送該帳號專屬的 `answers:outbox:v1:<userId>`。
- `src/components/quiz/ChapterQuizRunner.tsx`：新增選填 `userId` prop（未傳時退回 `useViewer().userId`）；`flush()` 在送出前取 `submittedAt`，失敗時寫入該帳號的 outbox，**成功時呼叫 `removeOutboxEntries(uid, ...)` 清除同題較舊的 outbox 暫存**，避免日後補送蓋掉新答案；文案維持「答錯的題目已收進我的題本」（留待 A-5 統一改名）。
- `src/app/(site)/chapters/[chapterId]/quiz/page.tsx`、`src/app/(site)/learn/[slug]/quiz/page.tsx`、`src/app/(site)/quiz/paper/[paper]/[group]/page.tsx`、`src/app/(site)/quiz/[subjectId]/run/page.tsx`、`src/app/(site)/quiz/review/page.tsx`：將既有的 `requireUser()` 回傳 `user.id` 傳給 `<ChapterQuizRunner userId={user.id} />`（0 新增查詢），確保 SSR 載入當下即可取得 `userId`。
- `src/components/quiz/QuestionCard.tsx`：單題模式送出改帶 `viewer.userId`；送出成功時呼叫 `removeOutboxEntries` 清掉同題較舊暫存，失敗時寫入該帳號 outbox。
- `src/components/mock-exam/MockExamSession.tsx`：交卷送出改帶既有 `userId` prop；成功時呼叫 `removeOutboxEntries` 清掉同題較舊暫存，失敗時寫入該帳號 outbox，成績頁 `online` 補送同步指定 `userId`。
- `scripts/test-answer-outbox.ts`：補齊本次修正三項邊界情境測試（共用電腦換帳號隔離＋清舊 key、`tries > 5` 與超過 30 天丟棄且 `not_logged_in`／網路例外不算次數、同題較新送出成功清除 outbox 舊答案與反向競態）。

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
- `scripts/test-answer-outbox.ts`：**15 項測試全部通過**，本次新增驗證涵蓋：
  ```text
  === 1. answer-outbox 暫存、分帳號隔離、重試上限與舊答案清除 ===
    ✓ 加入 outbox 並寫入 answers:outbox:v1:<userId>，正規化選項大小寫
    ✓ 共用電腦換帳號隔離：B 帳號不補送 A 的暫存，且舊無 id key 直接清掉
    ✓ 同題只留最新一筆（新 at 覆蓋舊值並重置 tries，舊 at 不覆蓋新值）
    ✓ 上限 2,000 筆：超過時丟掉最舊、保留最新 2,000 筆
    ✓ 永久失敗重試上限：tries > 5 或超過 30 天丟棄；not_logged_in 與網路例外不算次數
    ✓ 舊答案不蓋掉新答案：同題較新送出成功時清除 outbox 舊答案，不誤刪更新的暫存
    ✓ flushOutbox：送出期間同題新答不誤刪；橫跨 >50 份考卷自動切批
    ✓ outbox 讀到髒資料（非陣列、壞 JSON）回傳空陣列不報錯
  ```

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

- **Supabase 讀寫**：**0 新增**。`/api/me` 與 5 個作答路由皆重用原本已存在的 `getCurrentUser()`／`requireUser()` 取得 `user.id`。
- **失敗補送收斂**：永久性失敗條目最多補送至 `tries > 5` 即自動丟棄，且超過 30 天自動清理，不會在 3,000 名使用者端持續產生無效重試請求。

---

## 五、跟本文件不同的地方與原因

1. **5 個作答路由由 Server Component 直接傳入 `userId={user.id}`（並以 `useViewer().userId` 為備援）**：
   - 這 5 個頁面原本都已呼叫 `await requireUser(...)` 拿到 `user`，直接傳入 `userId` 不新增任何查詢，且能避免使用者在 `/api/me` 尚未回傳前就交卷時拿不到 `userId` 而漏掉暫存或清舊答案。
2. **比對時間戳 `at` 清除舊答案**：
   - `removeOutboxEntries` 在 `submitAnswers` 送出前擷取 `submittedAt`，只移除 `entry.at <= submittedAt` 的 outbox 項目；這樣既能清掉所有較舊暫存（防止舊答案蓋掉新答案），又不會在併發情況下誤刪送出期間新寫入的同題答案。

---

## 六、需要 Opus 或使用者決定的事

- 無額外待決事項；本包已驗收並 commit 於 `s-2-answer-outbox`，停下來等待審核。
