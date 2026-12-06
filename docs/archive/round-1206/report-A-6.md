# A-6 回報：目標——看得到已封存的國考目標、可以刪除

- 分支：`a-6-archived-plan`（依使用者指示從 `a-5-favorites` `581d25c` 切出）
- 工作目錄：`../rnhighpass-quiz-d`（port 3200）
- 日期：2026-12-06

## 1. 改了哪些檔

- `src/lib/plans.ts`：新增共用 `sortArchivedPlans()`（國考與學校考試一起依考試日期新到舊、同日以更新時間新到舊）與 `parseGuestArchivedNationalPlansPayload()`。
- `src/lib/plan-data.ts`：`UserPlansResult` 新增 `archivedNational: NationalPlan[]`，在既有單次 `getUserPlans()` 查詢內同步保留 `kind='national' && status='archived'`（0 新增查詢）。
- `src/lib/plan-actions.ts`：新增 `reactivateNationalPlan()`（檢查無進行中國考目標才允許恢復 `status='active'`，並以資料庫 partial unique index `23505` 雙重把關）與 `deleteNationalPlan()`（僅刪除 `user_plans` 該筆，不動任何作答紀錄、錯題與收藏）。
- `src/lib/guest-plan.ts`：新增未登入已封存國考本機清單 `guest-archived-national-plans:v1`，提供 `readGuestArchivedNationalPlans`、`useGuestArchivedNationalPlans`、`archiveGuestPlan`、`reactivateGuestNationalPlan`、`deleteGuestNationalPlan`、`clearGuestArchivedNationalPlans`。
- `src/components/plan/ArchivedPlansSection.tsx`（新增）：`/plan` 下方統一「已結束」收合區塊，將已封存國考與已結束學校考試合併依考試日期新到舊排序；已封存國考顯示名稱、日期、範圍、可計算時的完成數與正確率，無進行中國考時顯示「重新啟用」、已有進行中國考時提示先封存目前的目標，並提供確認 `Dialog` 的「刪除」。
- `src/components/plan/PlanDashboardView.tsx`：進行中國考目標的「封存目標」旁新增「刪除目標」（`Dialog` 確認文案：「刪除後無法復原，作答紀錄、錯題與收藏都會保留」）；封存後留在 `/plan` 並刷新，讓使用者立即在下方「已結束」看到。
- `src/components/plan/PlanHubView.tsx`：接入 `archivedNationalPlans` 並於分頁下方掛載統一 `ArchivedPlansSection`；未登入進行中國考亦於「封存目標」旁新增「刪除目標」，封存改呼叫 `archiveGuestPlan()` 留在本機清單。
- `src/components/plan/SchoolPlanSection.tsx`：匯出 `SchoolPlanCard` 供 `ArchivedPlansSection` 共用，移除原學校分頁內獨立的「已結束的學校考試」區塊（改由統一「已結束」區塊呈現）。
- `src/components/plan/GuestPlanPageView.tsx`：訂閱 `useGuestArchivedNationalPlans()`，有已封存國考時不退回空白頁，並傳入 `PlanHubView`。
- `src/components/plan/PlanLifecycle.tsx`：未登入者在考試日過後的「考完了嗎？」橫條按「考完了」時，改呼叫 `archiveGuestPlan()` 保留進已封存清單。
- `src/components/ui/DeleteMyData.tsx`：「刪除我的所有紀錄」成功時一併呼叫 `clearGuestArchivedNationalPlans()` 清除本機已封存國考清單（資料庫原本即刪 `user_plans` 全部，不變）。
- `src/app/(site)/plan/page.tsx`：把 `plansResult.archivedNational` 納入 `hasAny` 判斷與 `PlanHubView` props；開發預覽 `?demo-plan=mixed` 加入已封存國考並新增 `?demo-plan=archived`（無進行中國考＋已封存國考＋已結束學校考試）。
- `scripts/test-archived-plan.ts`（新增）：驗證混合排序、本機已封存國考解析、以及未登入完整生命週期（建立 → 封存 → 已結束 → 重新啟用 → 有進行中時擋下 → 刪除）。

## 2. 驗收逐項結果

| 項目 | 結果 | 說明 |
|---|---|---|
| 單元測試 `node --experimental-strip-types scripts/test-archived-plan.ts` | ✅ 通過（3/3） | 涵蓋混合國考＋學校考試排序、無效資料過濾、未登入建立 → 封存 → 重新啟用 → 有進行中時擋下（`active_exists`）→ 刪除進行中與已封存 |
| SSR 頁面檢查（port 3200） | ✅ 通過 | `/plan?demo-plan=archived`（200，含「已結束」「重新啟用」「刪除」「國考」「已封存」）、`/plan?demo-plan=mixed&tab=national`（200，含「封存目標」「刪除目標」「已結束」「已有進行中的國考目標，請先封存目前的目標才能重新啟用」）、`/plan`（200） |
| 已登入資料庫流程 | ⚠️ 本機無登入 session，已以程式碼＋demo 模式＋RLS 檢查驗證 | `0018_user_plans.sql` 已具備 `authenticated` 的 `select/update/delete` RLS 與 `idx_user_plans_one_active_national`；`reactivateNationalPlan` 同時做應用層檢查與 `23505` 防護；`deleteNationalPlan` 僅刪 `user_plans` 該筆。上線後可由使用者用真實帳號走一次建→封存→啟用→刪除 |
| `scripts/shot.mjs` 截圖 | ⚠️ 未產出（已依指示中斷） | 本機執行 `scripts/shot.mjs` 時 Headless Chrome CDP 啟動逾時卡住，依使用者指示中斷 Headless Chrome 繼續完成其餘工作並提交 |

## 3. 靜態檢查與護欄

- `npx tsc --noEmit`：✅ 通過（0 errors）
- `pnpm lint`：✅ 通過（0 errors，僅既有 `scripts/table-merge.mjs:34` warning）
- `node scripts/check-ui.mjs`：✅ 通過（各項違規數皆無增加；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：✅ 通過（內容表 0 處；`getUserPlans` 維持單次 `user_plans` 讀取，頁面載入 0 新增查詢）

## 4. 3,000 人時的讀寫量

- **頁面載入（`/plan`、`/`）**：**0 新增查詢**。`getUserPlans()` 原本就以單次 `SELECT ... FROM user_plans WHERE user_id = ? LIMIT 100` 讀出全部目標列，這次僅在記憶體內把原本丟棄的 `kind='national' && status='archived'` 留下並排序；已封存國考的完成數與正確率沿用同一請求的 `getAnswerData()` 與靜態 `public/quiz-index.json` 在瀏覽器端計算。
- **使用者主動操作（低頻寫入）**：
  - 重新啟用國考目標（`reactivateNationalPlan`）：每次操作 1 次 `SELECT` 檢查進行中國考 + 1 次 `UPDATE user_plans`（3,000 人推估每半年考試季低於數百次）。
  - 刪除國考目標（`deleteNationalPlan`）：每次操作 1 次 `DELETE FROM user_plans`（低頻，不觸碰其他資料表）。

## 5. 跟規格書不同的地方與原因

- **統一「已結束」區塊放在 `PlanHubView` 分頁下方**：規格 A-6 第 1 點要求「`/plan` 的『已結束』區塊把封存的國考目標也列進去，和已結束的學校考試一起依考試日期新到舊」。原本「已結束的學校考試」藏在學校分頁內，國考分頁看不到；因此將其抽成 `ArchivedPlansSection` 移至 `PlanHubView` 分頁下方，不論在國考或學校分頁都能直接看到合併排序的「已結束」清單。
- **封存進行中國考後留在 `/plan`**：原本 `PlanDashboardView` 封存後會 `router.push("/")`，現在改為 `router.refresh()` 留在 `/plan` 並自動展開「已結束」，讓使用者封存後立刻確認目標已移至下方（也符合 A-6 第 6 點流程）。
- **分支起點**：依使用者選擇，從尚未合併的 `a-5-favorites`（`581d25c`）切出 `a-6-archived-plan`。

## 6. 需要 Opus 或使用者決定的事

1. 若審核需要本機截圖，待 Headless Chrome 環境正常後可重跑 `scripts/shot.mjs` 補拍 `/plan?demo-plan=archived`、`/plan?demo-plan=mixed&tab=national`（淺／深色 1440px）與未登入封存畫面。
2. 建議上線後用真實登入帳號跑一次「建國考 → 封存 → 重新啟用 → 已有進行中時重新啟用被擋 → 刪除」確認正式環境體驗。
