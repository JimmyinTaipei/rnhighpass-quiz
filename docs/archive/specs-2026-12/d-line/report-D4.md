# D-4 回報：結束流程、未登入目標、刪除資料、隱私頁與實測清單

> 日期：2026-12-05｜分支：`d-exam-mode`（已 `git rebase main` 至 `f691841`）｜工作目錄：`../rnhighpass-quiz-d`

---

## 一、改了哪些檔

- `src/lib/quiz-index-server.ts`：改用 `src/lib/public-data.ts` 的 `readPublicData("/", "quiz-index.json")` 取代重複的 ASSETS／磁碟讀取實作（介面 `getServerQuizIndex()` 不變）
- `src/lib/plans.ts`：新增 `isExamDatePast`、`endedPromptKey`、`parseGuestPlanPayload` 與共用的缺表錯誤判斷 `isMissingTableError`
- `src/lib/plan-data.ts`：`isPlanTableMissingError` 改委派至共用的 `isMissingTableError(error, "user_plans")`
- `src/lib/guest-plan.ts`：新增未登入本機國考目標 `localStorage` 儲存（`guest-plan:v1`，含 `useSyncExternalStore` 跨分頁同步）與「考完了嗎？」已詢問紀錄（`plan:ended-prompt:v1`）
- `src/lib/plan-actions.ts`：新增 `archiveNationalPlan`（封存 `status='archived'`）、`updateNationalPlanDate`（改成下一次考試日）與 `syncGuestNationalPlan`（登入同步本機目標，資料庫已有進行中目標時以資料庫為準、不覆蓋，撞到 `23505` 亦冪等處理）
- `src/components/viewer/ViewerProvider.tsx`：`Viewer` 型別新增 `activePlan` 摘要欄位，讓主站外框可於瀏覽器端得知登入者的進行中目標而不破壞知識頁靜態產生
- `src/app/(site)/api/me/route.ts`：已登入時於既有 `Promise.all` 並行呼叫 `getActiveNationalPlan()` 並回傳 `activePlan` 摘要（缺表優雅回 `null`；未登入零查詢）
- `src/components/plan/PlanLifecycle.tsx`：新增掛在主站外框的生命週期元件與非阻擋 `<ExamEndedBanner />`，處理登入後本機目標自動同步與清除，以及考試日過後第一次進站問一次「考完了嗎？」（不回答換頁／重整不再問、選「考完了」封存、選「改成下一次考試」換成 `exam-calendar.ts` 下一筆或導向 `/plan/new`）
- `src/app/(site)/layout.tsx`：在主站內容區頂端掛載 `<PlanLifecycle />`（不讀 cookie，不影響知識頁 `force-static`）
- `src/components/plan/NationalPlanForm.tsx`：支援未登入時使用同一套 D-2 表單將目標存入／修改於 `localStorage`，並於登入儲存成功後呼叫 `viewer.refresh()`
- `src/components/plan/HomePlanCardView.tsx`：新增 `isGuest` 模式（顯示倒數與範圍，進度處顯示「登入後開始記錄進度」與登入按鈕）與 `<GuestHomePlanCard />`（無本機目標時顯示一行連到 `/plan/new`）
- `src/components/plan/HomePlanCard.tsx`：未登入時改回傳 `<GuestHomePlanCard />`（零資料庫查詢）
- `src/app/(site)/page.tsx`：放寬 `<HomePlanCard />` 讓未登入訪客也能顯示本機目標卡或設定引導
- `src/components/plan/GuestPlanPageView.tsx`：新增未登入 `/plan` 檢視，有本機目標時顯示倒數、範圍、「修改」「封存目標」與「登入後開始記錄進度」
- `src/components/plan/PlanDashboardView.tsx`：`/plan` 底部補上「封存目標」按鈕與確認對話框，與 `study-modes.md` 第二節對齊
- `src/app/(site)/plan/page.tsx`：未登入時改渲染 `<GuestPlanPageView />`
- `src/lib/actions.ts`：`deleteMyData` 加刪 `user_plans` 並補刪 `user_table_favorites`、`user_last_visit`；`user_last_visit`、`user_plans` 缺表（`42P01`／`PGRST205`）時忽略錯誤不中斷刪除；保留 `user_answers`（0017 套用後再移除）；刪除成功後一併 `revalidatePath("/", "/plan", "/plan/new")`
- `src/components/ui/DeleteMyData.tsx`：對話框文案補上「考試目標」，刪除成功後同步清除本機暫存目標／詢問紀錄並呼叫 `viewer.refresh()`
- `src/app/(site)/privacy/page.tsx`：於「我們收集什麼」「怎麼使用」「刪除資料」補上「考試目標（日期、範圍）」一列，說明登入存帳號資料庫、未登入存本機 `localStorage` 與各自的刪除方式
- `docs/test-walkthrough.md`：補齊「D-1～D-4 全域題目範圍與國考模式（封測前實測清單）」，依序涵蓋建立、首頁卡、`/plan`、考卷方格、只做未作答、繼續、考完了、刪除資料 8 段

---

## 二、驗收逐項結果

實測環境：Node 22.19.0（`tsx` 純函式與模擬驗證）＋ 正式 Supabase 單筆交易內測試（全程 `ROLLBACK`，零殘留）＋ 本機 `pnpm dev -p 3200` ＋ 1440×900 Headless Chrome（CDP），全程 Console／Uncaught 錯誤數為 **0**。

| 驗收項 | 實測方式 | 結果 | 摘要 |
|---|---|---|---|
| 1. `quiz-index-server.ts` 改用 `readPublicData("/", "quiz-index.json")` | Node `tsx` 實測呼叫 `readPublicData("/", "quiz-index.json")` | 通過 | 成功讀回 `public/quiz-index.json` 共 **27 個梯次**與全部科目索引，介面 `getServerQuizIndex()` 不變 |
| 2. 考試日過後第一次進站問一次「考完了嗎？」（不回答、改下一次、考完了封存） | Chrome CDP（1440×900）＋ Node 純函式＋ Postgres 交易內測試 | 通過 | 設 `examDate = "2026-11-01"`（已過 34 天）開 `/`：頂端顯示非阻擋詢問條「考完了嗎？」（截圖 `d4-exam-ended-prompt.png`）。① 不回答直接點進 `/subjects`：詢問條立即消失，回 `/` 與重整都不再問（`plan:ended-prompt:v1` 已記在 `localStorage`），目標維持原狀；② 點「改成下一次考試（116-1）」：`examDate` 更新為 `2027-02-20`，首頁倒數變「還有 77 天」（純函式亦驗 2028 年無未來梯次時 `getNextNationalExam` 回 `null` 導向 `/plan/new`）；③ 點「考完了」：目標封存清空，首頁立刻回到一行「設定國考日期，追蹤進度」，重整仍在一般瀏覽。交易內亦驗 `UPDATE user_plans SET exam_date='2027-02-20'` 與 `SET status='archived'` 皆通過 RLS |
| 3. 未登入建立目標存 `localStorage`、重整還在、首頁顯示倒數範圍與「登入後開始記錄進度」 | Chrome CDP（1440×900，無登入態） | 通過 | 未登入開 `/` 見單行「設定國考日期，追蹤進度」→ 進 `/plan/new` 不打字點「建立目標」→ 回首頁見卡片顯示 `護理師國考・還有 77 天`、`2027-02-20・111-1 至 115-3・5 考科`、`登入後開始記錄進度`、`範圍內共 4,010 題・70 卷` 與「登入」按鈕（截圖 `d4-home-guest-plan.png`）；`Page.reload()` 後卡片仍在；開 `/plan` 見本機目標與「封存目標」、點「修改」帶回 `/plan/new` 預填資料 |
| 4. 登入時同步 `localStorage` 目標、資料庫已有時不覆蓋並清掉本機份 | 檢核 `syncGuestNationalPlan`＋`PlanLifecycle` 流程；真實 OAuth 登入**待 0018 套用後由 Opus／封測清單實測** | 邏輯與唯一限制通過；真實登入端到端**待 0018 套用後補驗** | `syncGuestNationalPlan` 先查 `user_plans` 進行中國考目標，存在即回 `kept_existing` 不覆蓋（並發撞 `23505` 亦同），不存在則寫入並回 `imported`；前端收到 `ok: true` 一律呼叫 `clearGuestPlan()` 清掉 `localStorage` |
| 5. `deleteMyData` 加刪 `user_plans`、補刪 `user_table_favorites`／`user_last_visit`、缺表忽略、保留 `user_answers` | Postgres 單筆交易（`BEGIN ... ROLLBACK`）＋ Node 模擬測試 | 通過 | 交易內建 `user_plans`（套 0018）並以 `authenticated` 角色寫入 `user_plans`（進行中＋已封存共 2 筆）、`user_table_favorites`（`kb-demo-1`）、`record_answers()`（寫 `user_paper_state`/`user_activity`）與 `user_knowledge_favorites`，執行 `deleteMyData` 各表刪除後皆歸 **0 列**；`user_last_visit` 缺表回 `42P01`，Node 模擬驗 `42P01`/`PGRST205` 在 `user_last_visit` 與 `user_plans` 均被忽略回 `{ ok: true }`，其他表真錯（如 `42501`）正確回失敗；`ROLLBACK` 後確認正式庫 `to_regclass('public.user_plans')` 為 `None` |
| 6. 隱私頁加「考試目標（日期、範圍）」一列 | Chrome CDP 開 `/privacy` | 通過 | 確認頁面顯示「考試目標（日期、範圍）」並清楚說明登入存資料庫、未登入存 `localStorage` 與各自刪除方式 |
| 7. `docs/test-walkthrough.md` 國考模式封測實測清單 | 檢閱檔案內容 | 通過 | 新增「D-1～D-4 全域題目範圍與國考模式（封測前實測清單）」共 8 段可逐格打勾之步驟 |

### 截圖（1440 寬電腦版，同資料夾）

- 考完了詢問（非阻擋頂端詢問條）：`d4-exam-ended-prompt.png`（1440×900 @2x）
- 未登入首頁目標卡：`d4-home-guest-plan.png`（1440×900 @2x）

---

## 三、靜態檢查與環境收尾結果

- `npx next typegen && npx tsc --noEmit`：通過（**0 錯誤**）
- `node scripts/check-ui.mjs`：通過（**無新增違規**）
  ```text
  UI system 護欄(目前／基準)
       21 / 21    .tsx 內的色碼
        7 / 7     任意字級 text-[…]
       95 / 99    Tailwind 預設字級(text-xs／sm／lg／xl…) ↓ 減少
        6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
        1 / 1     shadow-*(不含 shadow-pop、shadow-none)
       27 / 27    Tailwind 預設色盤(含 white、black)
        3 / 4     引用 src/lib/ui.ts 的按鈕字串 ↓ 減少
        0 / 0     <div onClick>、<span onClick>
  ```
- `pnpm lint`：本次新增與修改的檔案皆 **0 錯誤、0 警告**（僅剩既有 `src/components/viewer/ViewerProvider.tsx` 1 error 與 `scripts/table-merge.mjs` 1 warning）
- `node scripts/supabase-usage-audit.mjs --strict`：**exit 0 通過**
  - 總計：81 處呼叫（內容表 36｜個人資料 37｜管理 8｜未分類 0）
  - 新增 7 處皆為「個人資料表（`user_*`）」：
    - `deleteMyData` 補刪：`user_table_favorites`、`user_last_visit`、`user_plans`（各 1 處）
    - `plan-actions.ts`：`archiveNationalPlan`（1 處）、`updateNationalPlanDate`（1 處）、`syncGuestNationalPlan`（2 處）
  - 白名單外內容表呼叫：**0 處**；`src/lib/data.ts`：**0 行變動**
- dev server（port 3200）：已關閉（`lsof -i :3200` 確認無進程）
- `rnhighpass-quiz-d/.next`：已刪除

---

## 四、跟規格文件不同的地方與原因

1. **「考完了嗎？」以主站頂端非阻擋條（`<PlanLifecycle />`）呈現，且 `/api/me` 多回傳 `activePlan` 摘要**：
   - 因 `(site)/layout.tsx` 刻意不讀 cookie 以保留知識頁 `force-static`，因此沿用既有 `ViewerProvider` + `/api/me`（每個瀏覽器載入只讀一次）在瀏覽器端取得進行中目標摘要，未登入則讀 `localStorage`。使用者不論從首頁或任何章節／知識頁進站都能在第一次進站看到一次非阻擋詢問，換頁即收起、同目標同日期記於 `localStorage` 不重複打擾。
2. **「考完了嗎？」已詢問鍵值採 `${planId}:${examDate}`**：
   - 同一個目標在同一個過期日期只問一次；若使用者選了「改成下一次考試」換成未來新日期，等到那一次新考試日也過去時仍能再詢問一次，不會被舊紀錄永久靜音。
3. **未登入沒有目標時首頁顯示單行「設定國考日期，追蹤進度」**：
   - D-2 時未登入首頁隱藏整張卡；D-4 開放未登入建立本機目標後，未登入無目標時顯示與已登入一致的單行入口（連到 `/plan/new`），封存本機目標後也會一致回到這一行。
4. **`/plan` 補上未登入檢視與手動「封存目標」**：
   - 未登入點首頁卡片標題進入 `/plan` 時可看到本機目標的倒數、範圍、「修改」「封存目標」與「登入後開始記錄進度」；已登入 `/plan` 底部同步補上 `study-modes.md` 第二節提到的「封存目標」。

---

## 五、需要 Opus 或使用者決定的事

1. **`0013_user_last_visit.sql` 缺少 `DELETE` RLS policy 與 `GRANT DELETE`**：
   - 盤點發現 `database/migrations/0013_user_last_visit.sql` 只寫了 `select / insert / update` 的 policy 與 grant，沒有 `delete`。目前正式庫尚未建 `user_last_visit`，所以 `deleteMyData` 會忽略 `42P01`/`PGRST205` 正常通過；但未來若套用 0013 建表，請一併補上 `delete` policy 與 `grant delete on user_last_visit to authenticated`，否則屆時 `deleteMyData` 刪 `user_last_visit` 會收到 `42501 permission denied`。
2. **`0018_user_plans.sql` 套用後的登入端到端補驗**：
   - 請於套用 0018 後照 `docs/test-walkthrough.md` 的「D-1～D-4 封測前實測清單」實測真實 OAuth 登入同步（含新帳號匯入與舊帳號衝突不覆蓋）、已登入「考完了」封存與「刪除我的所有紀錄」清空 `user_plans`。
