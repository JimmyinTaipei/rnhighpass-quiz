# 16b 回報：訪客目標承接改成確認（#4、#15）

- **日期**：2026-12-08
- **分支**：`b16b-guest-plan-confirm`（自 `b16a-account-guard` `c7295f8` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

## Codex 條目處理狀態

| 條目 | 狀態 | 說明 |
|---|---|---|
| #4 訪客目標自動匯入下一位登入者 | 已修 | 移除 `PlanLifecycle.tsx` 登入自動匯入 `effect`；改為於首頁目標卡位置、`/plan` 與 `/plan/new` 顯示確認卡片，每筆預設不勾選，由使用者明確選擇「加入我的帳號」或「都不是我的，刪除」；帳號已有國考目標時顯示提示並提供單獨刪除本機那筆 |
| #15 訪客學校目標只匯入一部分卻刪掉全部 | 已修 | 每筆訪客目標建立時產生穩定 ID（舊資料缺少 ID 讀取時補上並寫回）；`syncGuestSchoolPlans` 逐筆回傳 `{ id, status: "imported" \| "duplicate" \| "skipped_quota" \| "invalid" }[]`；前端僅移除 `imported` 與 `duplicate`，`skipped_quota` 留在本機並提示「學校考試最多 12 場，這筆沒有加入」；去重鍵納入出題梯次（`from`／`to`） |

---

## 1. 改了哪些檔

- `src/lib/guest-plan-sync.ts`（新增）：抽出 `schoolPlanDedupeKey`（納入名稱、考試日期、科目、章節與出題梯次 `from`／`to`）、`planGuestSchoolSyncBatch`（逐筆產出 `imported`／`duplicate`／`skipped_quota`／`invalid` 與寫入列）與 `selectRemovableGuestSchoolIds`（僅挑選 `imported` 與 `duplicate` 供前端移除）
- `src/lib/plans.ts`：新增 `createStableGuestPlanId`、`parseGuestPlanPayloadWithMeta` 與 `parseGuestSchoolPlansPayloadWithMeta`，辨識舊資料缺少或重複 ID 並產生穩定 ID
- `src/lib/guest-plan.ts`：`saveGuestPlan`／`saveGuestSchoolPlan` 改用 `createStableGuestPlanId`；`readGuestPlan`／`readGuestSchoolPlans` 讀到缺少 ID 的舊資料時補上穩定 ID 並寫回 `localStorage`；新增 `removeGuestSchoolPlansByIds` 只移除指定 ID 的學校目標
- `src/lib/plan-actions.ts`：`syncGuestSchoolPlans` 改接每筆含穩定 `id` 的項目、改用 `planGuestSchoolSyncBatch` 計算去重（含出題梯次）與 12 場名額，回傳逐筆 `results: { id, status }[]`
- `src/components/plan/PlanLifecycle.tsx`：移除登入後自動呼叫 `syncGuestNationalPlan`、`syncGuestSchoolPlans` 的兩個 `useEffect`，保留過期學校考試自動歸檔與國考「考完了嗎？」詢問
- `src/components/plan/GuestPlanAdoptCard.tsx`（新增）：以 UI system 元件（`Card`、`Checkbox`、`Badge`、`Button`、`Notice`）製作確認承接卡片，顯示「這台裝置有 N 個未登入時建立的考試目標」、名稱與日期、預設不勾的勾選框、帳號已有國考目標提示與單筆刪除按鈕、配額不足保留本機與提示，以及「加入我的帳號」／「都不是我的，刪除」
- `src/components/plan/HomePlanCard.tsx`：已登入首頁目標卡位置掛入 `GuestPlanAdoptCard`（無論帳號目前有無目標皆會顯示）
- `src/components/plan/PlanHubView.tsx`：`/plan` 已登入頁首下方掛入 `GuestPlanAdoptCard`，同步更新未登入提示文案
- `src/components/plan/PlanNewView.tsx`：`/plan/new` 已登入頁首下方掛入 `GuestPlanAdoptCard`（避免帳號尚無目標從 `/plan` 導到 `/plan/new` 時看不到承接卡）
- `src/components/plan/HomePlanCardView.tsx`、`GuestPlanPageView.tsx`、`NationalPlanForm.tsx`、`SchoolPlanForm.tsx`、`SchoolPlanSection.tsx`、`src/app/(site)/privacy/page.tsx`：更新原先「登入後會自動同步到帳號」的文案為「登入後可確認是否加入帳號」
- `scripts/test-guest-plan-sync.ts`（新增）：4 項單元測試涵蓋部分匯入只刪 `imported` 保留 `skipped_quota` 與未勾選、同名不同梯次不被判重複、`invalid` 不自動移除與已結束不佔名額、舊資料缺 ID 自動補寫穩定 ID
- 截圖（均位於 `docs/specs/reports/`）：`16b-guest-plan-adopt-card-1440-light.png`、`16b-guest-plan-adopt-conflict-1440-light.png`

---

## 2. 驗收逐項結果

### 2.1 單元測試

- `node --experimental-strip-types scripts/test-guest-plan-sync.ts`：**4 / 4 通過**
  - 帳號已有 11 場進行中學校考試、本機送 2 場 → 回傳 `[imported, skipped_quota]`，前端只移除第 1 筆，第 2 筆與未勾選項目完整留在本機
  - 同名、同日、同科、同章但出題梯次不同（`111-1..115-3` vs `113-1..115-3` vs `null..null`）均不被誤判為重複；完全相同才回 `duplicate`
  - `invalid` 不自動移除；已過期／archived 場次不佔進行中 12 場名額
  - 舊資料缺少 `id` 時 `readGuestPlan`／`readGuestSchoolPlans` 自動補上穩定 ID 並寫回 `localStorage`，再次讀取維持相同 ID
- `node --experimental-strip-types scripts/test-archived-plan.ts`：**3 / 3 通過**

### 2.2 本機 dev server 實測與截圖（port 3200，1440 淺色，0 console errors / 0 exceptions）

以暫時性 dev 預覽頁（驗收後已刪除，未進 commit）搭配 CDP 攔截 `/api/me`（不碰正式 Supabase），實測 `GuestPlanAdoptCard` 兩種情境：

1. **帳號尚無進行中國考目標**：本機放入 1 筆國考＋2 筆學校考試（共 3 筆）→ 顯示「這台裝置有 3 個未登入時建立的考試目標」、3 個勾選框預設全部不勾（`anyCheckedByDefault: false`）、「加入我的帳號」按鈕預設停用（`importDisabledByDefault: true`）。截圖：[16b-guest-plan-adopt-card-1440-light.png](16b-guest-plan-adopt-card-1440-light.png)
2. **帳號已有進行中國考目標**：國考列顯示「你的帳號已有國考目標，這筆不會加入」並提供「刪除本機這筆」（2 個學校考試維持未勾選）；點「刪除本機這筆」後本機國考鍵清空、2 筆學校考試完整保留，標題即時更新為「這台裝置有 2 個未登入時建立的考試目標」。截圖：[16b-guest-plan-adopt-conflict-1440-light.png](16b-guest-plan-adopt-conflict-1440-light.png)

---

## 3. 靜態檢查

- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `npx tsc --noEmit`：**0 errors**
- `node scripts/check-ui.mjs`：**通過**（0 項增加；Tailwind 預設字級 88／90；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（59 處呼叫，白名單外 0 新增查詢）

---

## 4. 3,000 人時的讀寫量

- **Supabase 新增查詢：0**（`supabase-usage-audit.mjs --strict` 維持 59 處）。
- 實際查詢量反而下降：原本每次登入只要本機留有訪客目標就會自動打 `syncGuestNationalPlan`／`syncGuestSchoolPlans`；改為僅在瀏覽器本機 `localStorage` 讀取展示卡片，並使用 `ViewerProvider` 已有的 `viewer.activePlan` 判斷國考目標衝突，只有使用者勾選並按下「加入我的帳號」時才呼叫既有 server action。

---

## 5. 跟規格不同的地方與原因

- 無偏離規格。補充：`GuestPlanAdoptCard` 除掛在首頁目標卡位置與 `/plan` 外，也一併掛在 `/plan/new`（已登入狀態），因為帳號尚無目標的使用者進入 `/plan` 會被導向 `/plan/new`，加上後可確保兩條路徑都看得到確認卡片。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項。
