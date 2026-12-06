# S-1 外部檢測修補回報

> 日期：2026-12-06｜分支：`s-1-hardening`（自 `main` `10ee91f` 切出）｜工作目錄：`../rnhighpass-quiz-c`
> 資料庫：不寫 migration、**0 新增 Supabase 查詢**；不跑 `pnpm build`／`cf:deploy`；收尾已關閉 port 3500 dev server 並刪除 `.next`

---

## 一、改了哪些檔

- `src/lib/quiz-utils.ts`：加固答案解析與對錯判定——先判 `送分`／`一律給分` 回傳全對、更正題正則改為 `/^([A-D])\s*[(（]原/i`、`X or Y` 改為大小寫不分、空字串／無法解析答案且非送分時回傳 `false`（開發模式 `console.warn`）、`selected` 先 `trim().toUpperCase()`，並匯出 `isBonusAnswer()`。
- `src/lib/answer-grading.ts`（新增）：獨立非 `"use server"` 模組，提供 `submitAnswers` 伺服器重算對錯所需的純函式與 Worker 執行個體內答案快取（`createCachedAnswerLookup`、`prepareGradedRows`、`isValidQuizMode`、`paperKeyOf`、`SUBMIT_QUESTION_ID_RE`、`VALID_QUIZ_MODES`），讓 Next.js Server Action 與離線單元測試共用。
- `src/lib/actions.ts`：`submitAnswers` 改用靜態題庫（`staticSource.getExamPaperQuestions`＋Worker 記憶體快取）重算 `isCorrect`，不再信任前端傳入的 `rows[].isCorrect`；驗證 `quizMode` 白名單、`questionId` 格式（`^\d{3}-\d(_makeup)?_[A-Z]{2}_\d{1,3}$`）、`selectedOption` 正規化為 `A`–`D`，不合或找不到題目的列只丟棄該列；維持 `submitAnswer`／`submitAnswers`／`AnswerRow` 介面相容，呼叫端不需修改。
- `src/proxy.ts`：`NODE_ENV === "production"` 且缺少 `NEXT_PUBLIC_SUPABASE_URL` 或 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 時 `console.error` 並回傳純文字 HTTP 500；開發模式維持放行。
- `src/lib/mock-exam/session.ts`：抽出 `validateSession()` 並在 `loadSession()` 使用——`index` 非整數即回 `null`、整數超界 clamp 到 `[0, questions.length - 1]`；驗證 `orders[q.id]` 為只含 `A`–`D` 且無重複之 4 元素陣列；驗證 `answers`、`marks` 為純物件且值符合 `OptionKey`／`Mark` 型別；同時驗證 `startedAt`、`finishedAt`、`zoom`、`showScore`，任一不合回 `null`。
- `src/components/quiz/ChapterQuizRunner.tsx`（第 5.2 點小修）：外層依 `questions` ID 清單設 `key` 重置同路由換 `searchParams`（如 `?topic=`、`?unanswered=1`、`/dev/quiz?chapter=`）的殘留狀態；`submit()` 與 `retry()` 清除自動換題計時器；補上 `questions.length === 0` 防禦性空狀態畫面。
- `src/components/mock-exam/MockExamSession.tsx`（第 5.2 點小修）：交卷送出 `useEffect` 補上記憶體 `recordedSessionsRef` 防護（即使 `localStorage` 被封鎖或計時歸零與手動交卷同時觸發也不重複呼叫 `submitAnswers`）並跳過 0 題空陣列送出；`<ExamRunner>` 加上 `key={`${props.paperSlug}:${props.groupId}`}`；補上 `questions.length === 0` 防禦性空狀態畫面。
- `scripts/test-quiz-utils.ts`（新增）：以 `node --experimental-strip-types` 執行的驗證腳本，涵蓋 `quiz-utils` 全部規定情境、全題庫 `public/content-data`（9,210 題）新舊判斷逐題比對、`answer-grading` 伺服器重算與快取測試，以及 `validateSession` 壞存檔測試。

---

## 二、驗收逐項結果

### 1. `scripts/test-quiz-utils.ts` 全過且新舊判斷不一致 0 題

指令：
```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
node --experimental-strip-types scripts/test-quiz-utils.ts
```

輸出摘要：
```text
=== 1. quiz-utils 答案解析與判定 ===
  ✓ 單一字母（A–D）
  ✓ 送分與一律給分（含括號附註）
  ✓ 複選爭議題（B or D / B OR D / 小寫 / 三選）
  ✓ 更正題（半形／全形括號、有無空白、原為／原給）
  ✓ 空字串與無法解析答案回傳 false（開發模式 console.warn）
  ✓ selected 小寫與前後空白正規化

=== 2. 全題庫 public/content-data 新舊判斷一致性掃描 ===
    已掃描題數：9210 題｜新舊判斷不一致：0 題
  ✓ 掃描 papers 與 chapters 全部題目，新舊判斷不一致為 0 題

=== 3. answer-grading 伺服器重算與快取 ===
  ✓ 偽造 isCorrect: true 但選錯選項 → 重算為 false；選對卻傳 false → 重算為 true
  ✓ 不合法的題號、選項或查無題目只丟棄該列，不讓整批失敗
    412 章抽驗題 105-1_MS_048（正解 C，傳選 A＋isCorrect:true → 重算 c=false）
  ✓ 真實靜態題庫（第 412 章真實題目）重算驗證
  ✓ quizMode 白名單與 paperKeyOf 格式

=== 4. mock-exam/session validateSession 存檔驗證 ===
  ✓ 合法存檔通過；index 超界 clamp 到 [0, questions.length - 1]
  ✓ index 非整數 → 回傳 null
  ✓ orders 不合（缺字母、重複、含非 A-D、非陣列）→ 回傳 null
  ✓ answers / marks 非物件或值型別錯 → 回傳 null

全部通過：15 項測試
```

### 2. `/dev/quiz?chapter=412` 與伺服器重算驗證說明

- 啟動 `pnpm dev -p 3500`，請求 `GET /dev/quiz?chapter=412` 回傳 **HTTP 200**（332,103 bytes，頁面正常渲染第 412 章題目，含 `105-1_MS_048`，dev server 0 錯誤）。
- **本機未登入限制與重算說明**：`/dev/quiz` 本身未登入且固定 `isLoggedIn={false}`；若未登入直接從 console 呼叫 `submitAnswers`，會在 `src/lib/actions.ts` 的 `supabase.auth.getUser()` 檢查直接回 `{ ok: false, reason: "not_logged_in" }`，不會寫入資料庫。已登入狀態下，若前端偽造呼叫 `submitAnswers([{ questionId: "105-1_MS_048", selectedOption: "A", isCorrect: true }], "quiz")`：
  1. `submitAnswers` 先驗證 `isValidQuizMode("quiz")` 與登入者身分。
  2. 交由 `prepareGradedRows(rows, lookupStaticAnswers)` 忽略傳入的 `isCorrect: true`，以 `105-1_MS_048` 對應考卷 `papers/105-1_MS.json`（首次讀取後快取於 Worker 記憶體）查得題庫正解為 `"C"`。
  3. 透過 `isAnswerCorrect("C", "A")` 重算得 `false`，最終傳給 `supabase.rpc("record_answers", { rows: [{ q: "105-1_MS_048", o: "A", c: false }] })`，寫入資料庫的對錯值必為 `false`（錯）。
- 上述完整重算流程（含直接讀 `public/content-data/chapters/412.json` 與 `papers/105-1_MS.json` 的真實題目 `105-1_MS_048`、偽造 `isCorrect: true` 卻選錯選項、不合法列丟棄與 Worker 快取命中）皆已於 `scripts/test-quiz-utils.ts` 第 3 節以單元測試覆蓋並全數通過。

### 3. 只讀檢查 5.1：所有資料表 RLS 與權限總表（依 `database/migrations/0001`–`0021` 最新定義）

> 註：`0017` 已刪除 `user_answers`；`0020` 已刪除 10 張舊內容表（`concept_questions`、`concepts`、`concept_nodes`、`card_bullets`、`knowledge_cards`、`question_tags`、`question_chapters`、`question_tables`、`images`、`textbook_refs`），並收回 `authenticated` 對 `questions` 與 `tables_` 的 `UPDATE` 權限與 policy。

| 資料表 | RLS | `SELECT` 政策／權限 | `INSERT` 政策／權限 | `UPDATE` 政策／權限 | `DELETE` 政策／權限 | 檢查結果 |
|---|---|---|---|---|---|---|
| `user_paper_state` (0016) | 開啟 | `authenticated` 僅本人（`auth.uid() = user_id`）；`anon` revoke all | 無（無 grant、無 policy；限走 `record_answers()`） | 無（無 grant、無 policy；限走 `record_answers()`） | `authenticated` 僅本人（`auth.uid() = user_id`） | ✅ 符合（只能讀刪自己的、不能直接寫） |
| `user_activity` (0016) | 開啟 | `authenticated` 僅本人（`auth.uid() = user_id`）；`anon` revoke all | 無（限走 `record_answers()`） | 無（限走 `record_answers()`） | `authenticated` 僅本人（`auth.uid() = user_id`） | ✅ 符合（只能讀刪自己的、不能直接寫） |
| `user_plans` (0018) | 開啟 | `authenticated` 僅本人（`auth.uid() = user_id`）；`anon` revoke all | `authenticated` 僅本人（`with check auth.uid() = user_id`） | `authenticated` 僅本人（`using`＋`with check` 皆 `auth.uid() = user_id`） | `authenticated` 僅本人（`auth.uid() = user_id`） | ✅ 符合 |
| `user_favorites` (0009) | 開啟 | `authenticated` 僅本人（`auth.uid() = user_id`）；`anon` revoke all | `authenticated` 僅本人（`with check auth.uid() = user_id`） | 無（無 grant、無 policy） | `authenticated` 僅本人（`auth.uid() = user_id`） | ✅ 符合 |
| `user_knowledge_favorites` (0014) | 開啟 | `authenticated` 僅本人（`auth.uid() = user_id`）；`anon` revoke all | `authenticated` 僅本人（`with check auth.uid() = user_id`） | 無（無 grant、無 policy） | `authenticated` 僅本人（`auth.uid() = user_id`） | ✅ 符合 |
| `user_table_favorites` (0015) | 開啟 | `authenticated` 僅本人（`auth.uid() = user_id`）；`anon` revoke all | `authenticated` 僅本人（`with check auth.uid() = user_id`） | 無（無 grant、無 policy） | `authenticated` 僅本人（`auth.uid() = user_id`） | ✅ 符合 |
| `user_last_visit` (0013) | 開啟 | `authenticated` 僅本人（`auth.uid() = user_id`）；`anon` revoke all | `authenticated` 僅本人（`with check auth.uid() = user_id`） | `authenticated` 僅本人（`using`＋`with check` 皆 `auth.uid() = user_id`） | `authenticated` 僅本人（`auth.uid() = user_id`） | ✅ 符合 |
| `error_reports` (0011, 0014) | 開啟 | 本人（`auth.uid() = user_id`）或 admin；`anon` revoke all | 本人且限定 `status = 'new'`, `admin_note is null`, `resolved_at is null`（另有每日 20 筆 trigger 限流） | 僅 admin，且欄位 grant 限 `(status, admin_note, resolved_at)` | 無（無 grant、無 policy；刻意不讓使用者刪站長信箱） | ✅ 符合 |
| `admins` (0005) | 開啟 | 僅本人那一列（`auth.uid() = user_id`） | 無（無 grant、無 policy） | 無（無 grant、無 policy） | 無（無 grant、無 policy） | ✅ 符合（見第六節備註：`anon` 仍保有 0003 default select grant，但 RLS 回 0 列） |
| `admin_edit_log` (0010) | 開啟 | 僅 admin；`anon` revoke all | 僅 admin 且 `auth.uid() = user_id` | 無（append-only 稽核紀錄） | 無（append-only 稽核紀錄） | ✅ 符合 |
| `content_edits` (0019) | 開啟 | 僅 admin；`anon` revoke all | 僅 admin 且 `auth.uid() = user_id` | 僅 admin 且 `with check auth.uid() = user_id` | 僅 admin | ✅ 符合 |
| 保留內容表 6 張：`subjects`, `exam_groups`, `chapters`, `topics`, `questions`, `tables_` (0002, 0003, 0020) | 開啟 | `public read`（`using (true)`），`anon`／`authenticated` 皆可讀 | 無 | 無（`0020` 已刪 `questions`／`tables_` 之 admin update policy 並 revoke update） | 無 | ✅ 符合（前端完全不能改題庫） |
| `sync_runs` (0001, 0003) | **未開啟** | `0003` `grant select on all tables` 使 `anon`／`authenticated` 可讀 | 無 | 無 | 無 | ⚠️ 僅含同步時間與筆數、無個資且不可寫；建議於未來 migration 補上開 RLS＋`revoke all from anon, authenticated`（見第六節） |

- RPC 函式權限確認：
  - `record_answers(jsonb)`：僅 `authenticated` 可執行，內部固定用 `auth.uid()` 與 `taipei_day(now())`；內部輔助函式 `apply_answer`、`apply_answers_for` 已對 `public, anon, authenticated` 全部 revoke。
  - `admin_*`（5 支）與 `assert_admin()`：`assert_admin()` 已 revoke 全部角色；5 支 `admin_*` 僅 `authenticated` 可執行且第一行呼叫 `perform assert_admin()`。

### 4. 只讀檢查 5.2：`ChapterQuizRunner` 與 `MockExamSession` 狀態與送出稽核

1. **`ChapterQuizRunner` 交卷／離開是否會重複送出**：
   - **不會重複送出**。`flush()` 在呼叫 `submitAnswers()` 之前就同步將所有待送 `r.questionId` 寫入 `recordedRef.current`；連點「交卷」、交卷後立刻離開觸發 unmount cleanup、或從離開確認框按「記錄並離開」後 unmount，`pendingRows()` 皆過濾掉已在 `recordedRef.current` 的題號而回傳空陣列。選「不記錄並離開」時 `leave(false)` 同時設 `latest.current.recordOnLeave = false` 並把全部 `q.id` 加入 `recordedRef.current`，unmount 亦不會補送。
2. **`MockExamSession` 計時歸零自動交卷與手動交卷同時發生**：
   - `finish()` 透過 functional state update `s.finishedAt ? s : { ...s, finishedAt: Date.now() }` 保證 `finishedAt` 只由 `null` 轉成時間戳一次。
   - **發現並已小修**：原本送出 `useEffect` 僅靠 `localStorage` flag 防重送；若無痕／封鎖網站資料導致 `localStorage` 拋錯，在 Strict Mode 或 `session` 物件後續更新時沒有記憶體層防護，可能重複呼叫 `submitAnswers`；另未答任何題時也會送出空陣列。本次已補上 `recordedSessionsRef` 記憶體防重送與 `if (rows.length === 0) return;`。
3. **換章或重做時狀態是否清乾淨**：
   - `ChapterQuizRunner` 重做（`retry()`）：已重置 `recordedRef`、`answers`、`index`、`finished`、`finishedAt`、`lockedFeedback`、`startedAt`、`now`、`orders`、`round`；**發現並已小修**：`submit()` 與 `retry()` 原本未清除 `advanceTimer.current`，已補上 `clearTimeout`。
   - **換章／同路由切換 `searchParams`（發現並已小修）**：不同動態路徑（如 `/chapters/101/quiz` → `/chapters/102/quiz`）Next.js App Router 會重新掛載，但**同一路由只換 query string**（如 `/chapters/412/quiz?unanswered=1` → `/chapters/412/quiz`、`/chapters/412/quiz?topic=A` → `?topic=B`、`/quiz/review?source=mistakes` → `?source=favorites`、`/dev/quiz?chapter=411` → `?chapter=412`）不會卸載 `ChapterQuizRunner`，會殘留舊輪 `answers`、`orders`、`index`、`finished` 與 `recordedRef`。本次已將 `ChapterQuizRunner` 改為以題目 ID 清單當 `key` 包裝內層元件，確保題目集合變動時自動觸發舊輪卸載並乾淨重置所有狀態；`MockExamSession` 亦於 `<ExamRunner>` 加上 `key={`${paperSlug}:${groupId}`}`。
4. **空題庫畫面**：
   - 既有頁面層盤點：`/chapters/[chapterId]/quiz`（範圍空／全部做完皆顯示 `EmptyState`）、`/learn/[slug]/quiz`（顯示 `EmptyState`）、`/quiz/[subjectId]/run`（顯示空提示與返回按鈕）、`/quiz/review`（顯示空提示與回題本／回首頁）、`/quiz/paper/[paper]/[group]`（`notFound()`）、`/dev/quiz`（`notFound()`）、`/mock-exam/[paper]/[group]`（`notFound()`）。
   - **元件層防禦（發現並已小修）**：若直接傳 `questions={[]}` 進元件，`ChapterQuizRunner` 原本回傳 `null`（空白頁）、`MockExamSession` 會產生 `100 / 0 = Infinity` 並在進入作答頁時讀到 `questions[-1]`。兩元件現均已補上 `questions.length === 0` 的防禦性空狀態畫面。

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
- **`pnpm lint`**：通過（**0 errors**；僅餘既有 `scripts/table-merge.mjs` line 34 unused warning）
- **`node scripts/check-ui.mjs`**：通過（全數護欄 0 增加，`沒有增加`＋深色模式兩組宣告一致）
- **`node scripts/supabase-usage-audit.mjs --strict`**：通過（總計 56 處呼叫：內容表 0、個人資料 44、管理 12，**0 新增查詢**）

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫：0 新增**（維持原本每次交卷 1 次 `auth.getUser()`＋1 次 `record_answers` RPC）。
- **靜態題庫讀取（Cloudflare Workers ASSETS + Isolate 記憶體快取）**：
  - 每次交卷需對應題目的正解，透過 `createCachedAnswerLookup` 以 `paperKey`（共 135 份考卷）在 Worker 執行個體記憶體中快取 `Map<questionId, answer>`。
  - 冷啟動每份考卷至多讀 1 次靜態檔 `public/content-data/papers/<paper>.json`；熱實例後續交卷皆為記憶體 `Map` 查詢（0 次磁碟／ASSETS 請求）。
  - 3,000 位使用者共用同一個／少數幾個熱 Worker isolate，即使 135 份考卷全部載入，快取僅保留 9,210 筆短字串（`< 500 KB` 記憶體），不存在的假考卷不寫入快取。

---

## 五、跟本文件不同的地方與原因

1. **將伺服器重算邏輯拆出為 `src/lib/answer-grading.ts`**：
   - `src/lib/actions.ts` 為 `"use server"` 模組，依 Next.js 規則僅能匯出 `async function`；拆成純 TypeScript 模組既可讓 `actions.ts` 引用，也能讓 `scripts/test-quiz-utils.ts` 直接以 `node --experimental-strip-types` 執行單元測試。
2. **`scripts/test-quiz-utils.ts` 額外涵蓋 `answer-grading` 與 `validateSession` 測試**：
   - 除了規格指定的 `quiz-utils` 全測項與全庫 9,210 題比對外，也將伺服器重算（含 412 章真實題目 `105-1_MS_048` 與快取命中）及模擬考存檔驗證納入同一腳本，一次指令即可回歸驗證全部 S-1 核心邏輯。
3. **5.2 只讀檢查順手補上 4 個低風險防禦小修**：
   - 依規格第 5 點「能小修就修」，於 `ChapterQuizRunner.tsx` 與 `MockExamSession.tsx` 補上同路由換參數重置 key、自動換題 timer 清理、無痕模式防重複送出 ref、以及元件層空題庫畫面；不改任何對外 props 介面與既有正常流程。

---

## 六、需要 Opus 或使用者決定的事

1. **`sync_runs` 未開啟 RLS（低風險，本次不寫 migration）**：
   - `0001` 建立的 `sync_runs` 未列入 `0002` 的 RLS 迴圈，且受 `0003` `grant select on all tables` 影響，目前 `anon`／`authenticated` 可透過 PostgREST 讀取同步時間與各表筆數（無個資、不可寫）。建議 Opus 評估是否排進下一次資料庫維護窗口補 `enable row level security` 並 `revoke all from anon, authenticated`。
2. **`admins` 未明確對 `anon` 執行 `revoke select`（無實質風險）**：
   - `0005` 已開啟 RLS 並設 `for select using (auth.uid() = user_id)`，`anon` 查詢必得 0 列；如追求與其他個人表一致，可在後續維護 migration 順手加 `revoke all on admins from anon`。
3. 本包已驗收完成，等待 Opus 審核後決定是否合併與部署。
