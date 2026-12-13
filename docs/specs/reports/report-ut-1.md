# 回報：UT-1（D1 模擬考、D4 模擬考詳解與七項模擬考改善）

- 分支：`neon-ut-1`（從 `neon-ut-0` 開出）
- 規格：[duet-ut-2026-12-13.md](../duet-ut-2026-12-13.md) 第一節 D1（模擬考）／D4、第二節 UT-1 七項、第四節計分說明

## 重現與根因

1. **D1 模擬考成績頁字母跳回原卷**：`ResultView.tsx` 直接將原始 `session.answers[q.id]` 與 `correctAnswerLabel(q.answer)` 傳給 `AnswerSheet`，展開題目也固定以 `OPTION_KEYS` 原始順序渲染，導致作答時選畫面 B、交卷後變成原卷 C 認不得自己的選項。
2. **D4 成績頁缺詳解連結**：`ResultView.tsx` 只有「選擇其他考卷」與「重新考這份」，沒有連往同梯次同科 `/exams/<sitting>/<group>` 的詳解入口，也缺已登入者的「查看錯題管理」。
3. **選卷頁與考試中七項體驗問題**：
   - `select/page.tsx` 使用表單送出搭配「切換」按鈕，改梯次不會立即更新科目卡，且未列出目前進行中的模擬考與剩餘時間，也殘留主站不存在的「勾選顯示成績選項」說明。
   - `HomeLink.tsx`／`leave-guard.ts` 僅在未存成績頁攔截，考試進行中按「返回」未先確認倒數仍在進行。
   - `MockExamSession.tsx` 續考提示位於說明頁底部、剩餘時間隨頁面捲走、說明仍寫「以滑鼠點選」、提前交卷確認未列出註記題數、成績頁分數未寫 `/ 100` 與第四節計分說明。

## 1. 改了哪些檔

- `src/lib/quiz-utils.ts`：新增純函式 `isOptionOrderShuffled`、`toDisplayOptionLetter`、`formatDisplayCorrectAnswer`（處理單選、多正解 `B or D`、更正題 `A(原為C)`、送分題與未打亂掃描圖，供 UT-1 與 UT-2 共用）。
- `src/lib/mock-exam/session.ts`：新增 `listInProgressSessions(storageScope, now, storage)`，依帳號／考場範圍掃描本機進行中且未逾時的模擬考。
- `src/lib/mock-exam/leave-guard.ts`、`src/components/mock-exam/HomeLink.tsx`：擴充 `LeaveGuard` 支援 `kind: "in_progress"`，考試中按「返回」跳出「考試還在計時，確定要離開嗎？」確認框，確認離開保留進度與倒數且不重複觸發 `beforeunload`。
- `src/components/mock-exam/MockExamSelectClient.tsx`（新增）、`src/app/(exam)/mock-exam/(browse)/select/page.tsx`：選卷頁梯次下拉 `onChange` 立即導頁並移除「切換」鈕；顯示本機進行中模擬考清單與即時倒數（科目卡同步標示「續考 MM:SS」）；主站移除畫面上不存在的「勾選顯示成績選項」說明。
- `src/components/mock-exam/MockExamSession.tsx`：
  - 考試進行中登記 `in_progress` 離開確認；
  - 新增固定於上方列的剩餘時間與已答／註記狀態列；
  - 確認頁續考提示搬至最上方，「重新開始」採次要樣式並觸發確認視窗；
  - 「以滑鼠逐題點選」改為「逐題點選」；
  - 提前交卷確認在有註記題時加上「還有 N 題有註記」；
  - 傳遞 `paperSlug`、`groupId`、`simplified`、`isLoggedIn` 至 `ResultView`。
- `src/components/mock-exam/ResultView.tsx`：
  - 分數改為 `N / 100`，補上「未作答題目不會加入錯題管理；已作答題目會計入歷年完成進度」；
  - `AnswerSheet` 的作答與正解改用 `session.orders` 換算後的畫面字母；展開題目依作答順序排列並另標「原卷 X」，判分與儲存維持原卷字母；
  - 主站成績頁主按鈕改為「查看本卷詳解」（經 `examPaperBrowseHref` 連到同梯次同科 `/exams/<sitting>/<group>`，附收合展開提示），已登入者另顯示次按鈕「查看錯題管理」。
- `scripts/test-mock-exam-ut1.ts`（新增）：驗證 D1 字母換算、D4 正式／補考詳解網址、續考倒數不重置、進行中模擬考跨帳號隔離清單。
- `docs/網站/作答/國考模擬.md`：同步更新選卷、固定倒數列、返回確認、畫面字母與詳解入口說明。

## 2. 驗收逐項結果

- 單元測試：
  - `node --experimental-strip-types scripts/test-mock-exam-ut1.ts` → `全部通過：5 項`（涵蓋 D1 單選／多正解／更正／送分／未打亂掃描圖、D4 正式與補考梯次對應、續考倒數不重置且沿用 `session.orders`、`listInProgressSessions` 隔離）
  - `node --experimental-strip-types scripts/test-mock-exam-guest.ts` → `全部通過：15 項測試`
- 詳解頁路由抽查（port 3400）：
  - `/exams/115-3/BM` → `200`（不啟動新作答、不重計次）
  - `/exams/106-2m/OP` → `200`（補考梯次對應正確）
- 無頭 Chrome 互動驗收與截圖（`scripts/shot.mjs --base http://localhost:3400 --out docs/specs/reports`，0 console errors、0 exceptions）：
  - 考試中固定倒數列與提前交卷「還有 1 題有註記」：`ut1-exam-early-1440.png`（`hasMarkedCopy: true, hasStickyBar: true`）
  - 選卷頁無「切換」鈕、無「勾選顯示成績選項」文案、顯示進行中模擬考與即時倒數：`ut1-select-1440.png`、`ut1-select-390.png`（`hasSwitchBtn: false, hasInProgress: true, hasScoreOptionCopy: false`）
  - 確認頁續考提示在最上方、無「以滑鼠」文案、次要樣式「重新開始」＋主要「繼續作答」：`ut1-confirm-resume-1440.png`（`hasMouseCopy: false, resumeAtTop: true`）
  - 成績頁 `0 / 100`、第四節計分說明、題號格 `[1]` `正解 C`（`[50]` 多正解 `正解 A/D`）與展開 `(C) 原卷 D` 一致、主按鈕「查看本卷詳解」連向 `/exams/115-3/BM`：`ut1-result-1440.png`、`ut1-result-390.png`（`hasOutOf100: true, hasScoringNote: true, browseHref: "/exams/115-3/BM", hasOrigLabel: true`）
- **未驗項**：已登入帳號在成績頁顯示次按鈕「查看錯題管理」須登入 cookie（程式條件 `simplified && isLoggedIn` 已驗證，整合走查時以真實帳號確認）。

## 3. 靜態檢查

- `npx tsc --noEmit`：0 errors
- `pnpm lint`：0 errors（僅舊有 `scripts/table-merge.mjs:34` warning）
- `node scripts/check-ui.mjs`：沒有增加（0 新增違規；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（內容表 0、總計 64 處、0 新增查詢）

## 4. 3,000 人時的讀寫量

- 模擬考選卷、續考、呈現與詳解連結全部沿用既有讀寫：**新增 Supabase 查詢 = 0 次、新增作答寫入 = 0 次**。點「查看本卷詳解」進入 `/exams/[paper]/[group]` 僅照常載入靜態考卷與（已登入時）既有作答狀態，不寫入任何作答紀錄。

## 5. 跟規格不同的地方與原因

- 無偏離規格。獨立考場站（`isMockOnly()`）因不跳過 `ScoreOptionsScreen` 且無 `/exams` 路由，保留其原本的顯示成績說明與主按鈕「重新考這份」；主站完整套用 UT-1 全部變更。

## 6. 需要 Opus 或使用者決定的事

- 無。

## 7. `docs-sync-check` 與說明頁更新

- `node scripts/docs-sync-check.mjs --base neon-ut-0`：`文件對應：共 68 頁，0 項需修正`。
- 已同步更新：`docs/網站/作答/國考模擬.md`（標示 2026-12-13 UT-1）。
