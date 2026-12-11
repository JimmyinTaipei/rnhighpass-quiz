# 批次 26 回報：未登入權限收斂

- 分支：`b26-guest-scope`（worktree `../rnhighpass-quiz-h`，從 main 4fac28d3 開）
- 沒有合併、沒有部署、沒有碰 Supabase；dev server 已關、`.next` 已刪
- 截圖：`docs/specs/screens-26/`（電腦 1440；`m*` 是手機 390，只用來查橫向捲動，五張 scrollWidth 都等於 390）

## 一、刪掉的檔案與行數

| 檔案 | 行數 |
|---|---|
| `src/lib/guest-plan.ts` | 551 |
| `src/lib/guest-plan-sync.ts` | 172 |
| `src/components/plan/GuestPlanAdoptCard.tsx` | 386 |
| `src/components/plan/GuestPlanPageView.tsx` | 99 |
| `scripts/test-guest-plan-sync.ts` | 405 |
| 小計（整檔刪除） | **1,613** |

其他檔案裡刪掉的未登入程式：`plan-actions.ts` 的 `syncGuestNationalPlan`、`syncGuestSchoolPlans` 與型別（−196）、`plans.ts` 的訪客目標解析函式（−155）、`PlanHubView` 的 `GuestNationalTabContent`（−189）、`SchoolPlanForm`／`NationalPlanForm`／`SchoolPlanSection`／`ArchivedPlansSection`／`HomePlanCardView`／`PlanLifecycle` 的 `isGuest` 與本機存檔分支。

整批 diff：新增 512、刪除 2,703（淨減約 2,190 行）。

## 二、改了哪些檔（一行一個）

新增
- `src/lib/legacy-guest-plan.ts`：載入時靜默刪三個舊 key（`guest-plan:v1`、`guest-archived-national-plans:v1`、`guest-school-plans:v1`）
- `src/lib/plan-ended-prompt.ts`：「考完了嗎？」已詢問紀錄從 `guest-plan.ts` 搬出（已登入者也在用，屬裝置偏好，保留）
- `src/components/plan/PlanLoginRequired.tsx`：未登入的 `/plan`、`/plan/new` 共用說明＋登入按鈕
- `src/components/mock-exam/GuestLoginPrompt.tsx`：模擬考開始前的提示卡
- `src/lib/mock-exam/login-prompt.ts`：「這台裝置看過提示了」旗標（`mock-exam:login-prompt-seen:v1`）
- `scripts/test-legacy-guest-plan.ts`：舊 key 清除測試（2 項）

修改
- `src/app/(site)/plan/page.tsx`、`plan/new/page.tsx`：未登入改顯示 `PlanLoginRequired`（登入後回到原頁；`/plan/new` 保留 `?kind=`）；`/plan/new` 未登入時不再查資料
- `PlanHubView`、`SchoolPlanSection`、`ArchivedPlansSection`、`PlanNewView`、`NationalPlanForm`、`SchoolPlanForm`：拿掉 `isGuest`／`isLoggedIn` 與本機存檔、承接卡
- `PlanLifecycle`：拿掉訪客自動歸檔、封存、改期；新增載入時 `removeLegacyGuestPlanKeys()`
- `HomePlanCard`、`HomePlanCardView`：`GuestHomePlanCard` 改成「登入後設定考試目標」說明卡（登入按鈕回 `/plan/new`）；拿掉 `isGuest`
- `FirstVisitCard`：已登入維持連結；未登入選國考／學校後同一張卡改成「登入後就能設定○○目標」（登入後直接回 `/plan/new?kind=…`），不在本機建目標
- `SchoolPlanMarkers`、`use-overall-progress`：未登入一律視為沒有目標
- `MockExamSession`：確認頁「確定」前，主站未登入且這台裝置沒看過 → 跳提示卡；看過之後鈕下方一行小字「登入可儲存作答紀錄」
- `DeleteMyData`、`logout-cleanup`：拿掉已不需要的訪客目標清除與註解（換帳號判斷本來就沒有目標部分，只剩註解）
- `privacy/page.tsx`：「考試目標」與「存在這台裝置的資料」兩段改寫，刪掉「未登入的考試目標」那一項
- `docs/archive/docs-2026-12/ui-system.md`：補「未登入規則」一段、刪掉「未登入建立的考試目標」的刪除確認舉例；`docs/external-review.md` 第 1 步改成新流程
- `scripts/test-archived-plan.ts`：只留排序測試（訪客解析與本機流程測試隨功能移除）
- 註解同步：`site/layout.tsx`、`page.tsx`、`HomeDashboardView`、`HomeFirstVisit`、`plans.ts`

## 三、驗收

未登入走查（headless Chrome，1440，console 無錯誤、無 exception）
- 首頁 → 三選一：`01-home-first-visit.png`；點「準備國考」→ 同卡變「登入後就能設定國考目標」＋登入／先逛逛：`02-home-after-choose-national.png`，localStorage 沒有任何目標 key
- 選過／關閉後首頁右欄只剩「登入後設定考試目標」說明卡：`03-home-after-dismiss.png`
- `/plan`、`/plan/new?kind=school`：`04-plan.png`、`05-plan-new-school.png`
- 舊 key 靜默刪除：預先寫入三個舊 key 後開 `/plan`，載入後 localStorage 只剩 `prefs:v1`、`theme` 等偏好（`06-legacy-keys-removed.png`）
- 模擬考：第一次按「確定」跳提示卡（`08-mock-login-prompt.png`）；「先不登入，直接開始」→ 進入作答、旗標寫入、不再跳（`09`）；旗標存在時按「確定」直接開始（`10`）、確認頁鈕下方有小字（`11`）
- 開發預覽 `?demo-plan=mixed|archived` 的已登入版面照常（有目標時的 `PlanHubView` 沒壞）
- 手機 390：首頁、`/plan`、`/plan/new`、模擬考提示卡 scrollWidth＝clientWidth＝390，沒有橫向捲動
- 題卡試答不記錄：本批沒動 QuizCard／作答流程，維持原狀（未登入本來就不寫入作答），未另外截圖

指令
- `pnpm lint`：0 error；1 個舊 warning（`scripts/table-merge.mjs` 的 `normalizeCell`）
- `npx next typegen` ＋ `npx tsc --noEmit`：通過
- `node scripts/check-ui.mjs`：沒有增加（基準數字不變）
- `node scripts/supabase-usage-audit.mjs --strict`：通過，白名單外沒有新增呼叫
- `scripts/test-*.ts` 全部通過（含新增的 `test-legacy-guest-plan.ts`；`test-guest-plan-sync.ts` 隨功能刪除）
- `node --test scripts/lib/*.test.mjs`：52 項全過（Node 22.19）

## 四、3,000 人用量

比現在少：未登入不再讀寫本機目標，也不呼叫兩個 sync server action；`/plan/new` 未登入時不再查 `user_plans`。已登入路徑沒有新增任何 Supabase 查詢（audit 通過）。

## 五、跟規格不同的地方

1. 「首次進站三選一」選完後，我讓它在同一張卡上改成登入提示（而不是跳到別頁或彈窗）；登入後回到 `/plan/new?kind=…`。選完會立刻寫入「已選過」旗標，所以重新整理後三選一不會再出現，只剩首頁右欄的說明卡
2. 規格第 6 點「換帳號清除判斷拿掉目標部分」：`logout-cleanup`／`ViewerProvider` 的清除清單本來就沒包含目標 key（註解寫「guest-plan 維持現狀」），所以只刪了註解；`test-account-favorites.ts` 裡「登出保留 guest-plan 鍵」的斷言保留（仍然成立，因為舊 key 是由 `PlanLifecycle` 載入時刪，不是登出時）
3. 「考完了嗎？」已詢問紀錄（`plan:ended-prompt:v1`）保留為裝置偏好，因為已登入者也用；只是搬到 `plan-ended-prompt.ts`
4. 模擬考提示卡：按 Esc 或點「先不登入」都會寫入「已看過」旗標；選「使用 Google 登入」不寫旗標（回來已是登入狀態）。模擬考站（`exam.rnhighpass.com`，`SITE_MODE=mock`）不受影響，因為只有 `simplified`（主站）才會出現

## 六、需要 Opus 或使用者決定／審核

- 沒有登入帳號可測，**已登入路徑（建立／修改／刪除目標、首頁目標卡、承接模擬考）沒有在瀏覽器實測**，只靠型別、lint 與開發預覽頁；審核時建議用測試帳號走一次 `/plan/new` 建國考與學校考試、刪除一場
- 提示卡文案與「登入可儲存作答紀錄」小字是我擬的，請看過是否要改
- 12/20 凍結前上線的話，部署後把 `screens-26/` 與本回報歸檔（依 agent-workflow 第三節第 6 點）
