# 回報：UT-0（D2 同組續答，P0）

- 分支：`neon-ut-0`（從 `main` 開出）
- 規格：[duet-ut-2026-12-13.md](../duet-ut-2026-12-13.md) 第一節 D2、第二節 UT-0

## 重現與根因

1. **舊版暫存缺題組順序與帳號隔離**：`src/lib/recent-quiz.ts` 使用未分帳號的 `quiz:last-chapter:v1`，只記 `doneIds` 與第一個未答位置 `resumeAt`，離開跳題或切換帳號都會遺失原題位置或跨帳號殘留。
2. **自選刷題重進會重抽換題**：`src/app/(site)/quiz/[subjectId]/run/page.tsx` 未傳 `resumable`，每次重進或重整都會重新呼叫 `getQuestionsForScope` 抽樣洗牌；`pool=new`／`pool=wrong` 在答題縮小後會直接落入「沒有符合條件的題目」。
3. **章節新題／錯題池提早進空狀態**：`src/app/(site)/chapters/[chapterId]/quiz/page.tsx` 的 `unanswered=1`／`wrong=1` 會在判斷續答前先過濾空池。
4. **首頁顯示與清除入口未對齊**：`HomeTodayCard`／`use-continue-candidate.ts` 未區分閱讀「繼續讀」與有效刷題「繼續刷題｜<範圍>・第 N／M 題」，且 `DeleteMyData.tsx` 與共用電腦登出尚未清除新續答鍵。

## 1. 改了哪些檔

- `src/lib/quiz-resume.ts`（新增）：建立按帳號與輪次分鍵（`quiz:resume:v2:<userId>`）的本機續答儲存、精簡 4 字元選項排列編碼、範圍簽章驗證、錯誤原因與提示文案。
- `src/lib/use-quiz-resume.ts`（新增）：Client 端 `useSyncExternalStore` hook，讓純工具檔可安全被 Server Component 與 Route Handler 引用。
- `src/app/(site)/api/quiz/resume-questions/route.ts`（新增）：靜態題庫按題號取回原組題目與相關知識頁（0 Supabase 查詢、0 cookie）。
- `src/proxy.ts`：於 matcher 排除 `/api/quiz/resume-questions`，避免續答取題觸發 Supabase Auth `getClaims()`。
- `src/lib/question-timer.ts`：新增 `snapshot()` 與 `restore()`，讓單題計時器在續答還原後正確接續未送出題目的秒數並維持已凍結題目。
- `src/components/quiz/ResumableQuizLoader.tsx`（新增）：處理明確 `?resume=<roundId>` 還原、範圍驗證、靜態題庫載入與各類失敗／損壞／舊格式／缺題／已完成提示（絕不默默換題）。
- `src/components/quiz/ChapterQuizRunner.tsx`：先同步還原答案、位置、選項排列、對答模式、已記錄／outbox 狀態與計時器再啟動寫入；即時保存續答快照並以 `replaceState` 附加 `?resume=` 供重整接續；保留交卷後顯示未交卷可改答語意；離開確認新增「放棄本輪」（只清暫存，不動已送出或待補送事件）與「保留進度並離開」。
- `src/app/(site)/chapters/[chapterId]/quiz/page.tsx`：在 `unanswered=1`／`wrong=1` 空池判斷前優先處理 `?resume=`，並以章節完整範圍池驗證還原。
- `src/app/(site)/quiz/[subjectId]/run/page.tsx`：在 `pool=new`／`pool=wrong` 空池與重抽之前優先處理 `?resume=`，由靜態 `quiz-index` 驗證範圍 ID 並交給 `ResumableQuizLoader` 取回原組。
- `src/app/(site)/dev/quiz/page.tsx`：搭配 `?demo-login=1` 支援開發預覽同組續答與錯誤狀態截圖驗證。
- `src/components/home/use-continue-candidate.ts`、`src/components/home/HomeTodayCard.tsx`、`src/components/home/HomeLoggedIn.tsx`、`src/app/(site)/page.tsx`：依登入帳號讀取 `quiz:resume:v2:<userId>`（未登入永遠不讀），區分閱讀「繼續讀」、進行中刷題「繼續刷題｜<範圍>・第 N／M 題」（390px 自動拆至第二行防裁切）與已完成「再練一次」（不含 `resume` 參數）。
- `src/components/ui/DeleteMyData.tsx`、`src/lib/logout-cleanup.ts`：對齊已合併 `main` 的資料清除入口，在刪除所有紀錄與共用電腦登出時清除 `quiz:resume:v2:<userId>`（不更動筆記權限開關）。
- `scripts/test-quiz-resume.ts`（新增）：UT-0 單元、邊界、跨帳號隔離與最大題組容量／耗時測試。
- `docs/網站/作答/離開與存檔.md`、`docs/網站/同步/只存這台裝置的資料.md`、`docs/網站/基本運作/刪除我的資料.md`：同步文件與 `quiz:resume:v2:<帳號>` 鍵名。

## 2. 驗收逐項結果

- 單元與邊界測試（隨機 20 題答 3 題停第 4 題、跳題、兩種對答模式含交卷模式全選完仍可續答、新題／錯題池縮減、放棄本輪保留 outbox、跨帳號隔離、DeleteMyData／共用電腦登出清除、同網址新開與舊輪次 `round_mismatch`、舊格式／損壞／儲存失敗、QuestionTimer 續接）：
  - 指令：`node --experimental-strip-types scripts/test-quiz-resume.ts`
  - 輸出：`全部通過：10 項`
  - 既有帳號安全測試：`test-account-favorites.ts`（3/3 通過）、`test-account-guard.ts`（6/6 通過）
- **最大題組容量與恢復耗時量測**（單科最大 1,860 題、全部已作答）：
  - 本機暫存大小：**227.4 KB**（遠低於 localStorage 5 MB 上限）
  - 寫入耗時：**1.76 ms**；解析＋驗證＋選項還原耗時：**13.33 ms**
- 靜態題庫恢復 API 實測（port 3400）：
  - `POST /api/quiz/resume-questions` 傳入 `["115-3_BM_002","115-3_BM_001"]` → `HTTP 200 OK`、`HAS SET-COOKIE: false`，完整依原順序回傳 2 題與 2 筆知識頁對照。
  - 缺題測試 `["115-3_BM_001","999-9_BM_999"]` → 正確回報 `missingIds: ["999-9_BM_999"]`。
- 無頭 Chrome 實作與截圖（`scripts/shot.mjs --base http://localhost:3400 --out docs/specs/reports`，0 console errors、0 exceptions）：
  - 首頁「今天做這些」顯示「繼續刷題｜兒科 Ch09 …・第 4／20 題」：`ut0-home-1440.png`、`ut0-home-390.png`
  - 作答頁互動：作答第 1 題並切到第 2 題後，網址自動附加 `?resume=<roundId>`、`localStorage` 寫入 `quiz:resume:v2:dev-demo`（`currentIndex: 1, answeredCount: 1, totalIds: 11`），按離開顯示「繼續作答」「放棄本輪」「保留進度並離開」：`ut0-leave-dialog-1440.png`、`ut0-leave-dialog-390.png`
  - 無法接續（無對應本機進度／損壞／舊格式）顯示明確原因與「重新開始」（不默默換題）：`ut0-resume-error-1440.png`、`ut0-resume-error-390.png`
- **未驗項**：真實 Supabase 雙 Google 帳號登入切換與實際線上 `deleteMyData` RPC 刪除（受限無頭環境無真實 Google OAuth cookie；帳號隔離、預期 UID 核對、outbox 去重與清除函式已透過 `test-quiz-resume.ts` 與 `test-account-guard.ts` 完整驗證，將於整合走查由真實帳號複核）。

## 3. 靜態檢查

- `npx tsc --noEmit`：0 errors
- `pnpm lint`：0 errors（僅舊有 `scripts/table-merge.mjs:34` warning）
- `node scripts/check-ui.mjs`：沒有增加（0 新增違規；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（內容表 0、總計 64 處、0 新增查詢）

## 4. 3,000 人時的讀寫量

- 3,000 人各續答一次：**新增 Supabase 資料庫查詢 = 0 次、新增作答寫入 = 0 次**（已記錄與 outbox 待補送題還原後不重發事件；`/api/quiz/resume-questions` 僅讀靜態資產並於 `proxy.ts` 排除 Auth 檢查）。
- 本機儲存每帳號僅保留最近 1 輪，單科最大 1,860 題全答完約 227.4 KB，一般 20 題約 3–5 KB。

## 5. 跟規格不同的地方與原因

- 無偏離規格。390px 手機版首頁「今天做這些」因寬度有限，將 `第 4／20 題` 改排在第二行副標，避免章節名稱被完全裁切；桌機／平板維持單行「繼續刷題｜<範圍>・第 4／20 題」。

## 6. 需要 Opus 或使用者決定的事

- 無。

## 7. `docs-sync-check` 與說明頁更新

- `node scripts/docs-sync-check.mjs`：`文件對應：共 68 頁，0 項需修正`。
- 已同步更新：`docs/網站/作答/離開與存檔.md`、`docs/網站/同步/只存這台裝置的資料.md`、`docs/網站/基本運作/刪除我的資料.md`（皆已標示 2026-12-13 UT-0 與新鍵名）。
