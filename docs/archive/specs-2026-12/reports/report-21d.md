# 21d 回報：撤回回報（只寫 migration，不套用）

- 分支：`b21d-report`（從 `b21c-pages` b56adc2 開）｜做的人：Sonnet｜2026-12-08
- **沒有碰 Supabase**：migration 只寫檔，沒有套用、沒有連線執行；SQL 測試檔也沒有跑過（見第六節）
- 截圖：`docs/specs/reports/screens-21/d-*.png`

## 一、改了哪些檔

| 檔案 | 為什麼 |
|---|---|
| `database/migrations/0024_withdraw_report.sql`（新） | ① `error_reports.status` 約束加 `withdrawn`；② RPC `withdraw_report(report_id bigint) returns boolean`；③ 限流函式調整 |
| `database/migrations/test_0024_withdraw_report.sql`（新） | 交易內測試（BEGIN…ROLLBACK），照 test_0023 的寫法 |
| `src/lib/report-fields.ts` | 狀態加「已撤回」；新增 `ADMIN_SETTABLE_REPORT_STATUSES`（管理端只能設待處理／已處理／不處理） |
| `src/lib/actions.ts` | 新增 server action `withdrawReport()`；`updateReportStatus()` 不接受 `withdrawn` |
| `src/lib/data.ts` | `canWithdrawReports()`（探測 RPC 在不在）；`getAllReports()` 沒指定狀態時排除已撤回 |
| `src/components/report/WithdrawReportButton.tsx`（新） | 紅色「撤回」文字鈕＋確認視窗 |
| `src/components/report/MyReportList.tsx` | 待處理的回報右邊放撤回鈕；已撤回的字變淡 |
| `src/components/report/ReportStatusBadge.tsx` | 「已撤回」標籤（灰） |
| `src/app/(site)/report/page.tsx` | 有待處理回報時才探測 RPC；已撤回的不放進「最早可再回報時間」推算 |
| `src/components/admin/ReportAdminRow.tsx` | 已撤回的只顯示「回報者已撤回」，不給改狀態；下拉選單不含已撤回 |
| `scripts/supabase-usage-audit.mjs` | `withdraw_report` 登記為個人資料 RPC |
| `scripts/test-report-validation.ts` | 加「已撤回」狀態的斷言（現在 6 項） |
| `docs/archive/docs-2026-12/supabase-budget.md` | 問題回報那列補一句撤回 |
| `src/app/(site)/dev/report/page.tsx`（新） | 開發用預覽（假資料，只在 `next dev`，上線 404），截圖用，跟 `/dev/quiz` 同類 |

## 二、migration 0024 重點

1. **狀態**：先用 `pg_constraint` 找出 `error_reports` 上含 `status` 的檢查約束砍掉，再加 `error_reports_status_check`（`new, resolved, wontfix, withdrawn`）；可重複執行
2. **RPC `withdraw_report(report_id bigint)`**
   - `security definer`、`set search_path = public`、用 `auth.uid()`（照 0023 的 `delete_my_data`）
   - 只更新 `user_id = 自己` 且 `status = 'new'` 的那一列：`status = 'withdrawn'`、`resolved_at = now()`
   - 成功回 `true`；不是自己的、已被處理、不存在一律回 `false`（不洩漏別人的回報存不存在）
   - 沒登入報 `not_logged_in`（42501）；`revoke all … from public, anon`，只 `grant execute … to authenticated`
3. **不給使用者 delete 權限**：沒有新增任何 GRANT／policy；0011 的欄位級 UPDATE 授權仍只有 admin 的 RLS policy 放行，所以使用者直接 UPDATE／DELETE 還是 0 列。撤回後列保留
4. **限流** `enforce_report_rate_limit()`：保留 0022（`created_at := now()`）與 0023（使用者層級 advisory lock），「24 小時 20 筆」改成不算 `withdrawn`
5. **回報管理頁**：「全部」預設排除已撤回，另有「已撤回」篩選；預設篩選本來就是「待處理」

## 三、前端：RPC 不存在時隱藏撤回鈕

- `/report` 頁只在使用者**有待處理回報**時，才呼叫一次 `withdraw_report(0)` 探測：函式存在回 `false`（沒有第 0 列、沒副作用）；PostgREST 回 `PGRST202`／`42883`（`isMissingRpcFunctionError`）就當作還沒套用，不顯示撤回鈕
- 結果在 Worker 內快取：存在 10 分鐘、不存在 1 分鐘；網路等其他錯誤不快取、當作不存在
- 所以沒套 migration 也能部署；套用後最多 1 分鐘內（新 isolate 立刻）撤回鈕就會出現
- 就算有人繞過畫面直接呼叫 `withdrawReport`，RPC 不存在時回 `code: "unavailable"`，不會壞掉

## 四、驗收

- `d-report-list-light-1440.png`：「我的回報」四種狀態（待處理有紅色「撤回」在右邊、已處理含站長回覆、已撤回字變淡）
- `d-report-withdraw-dialog-light-1440.png`：確認視窗「撤回這則回報？／撤回後管理端不會再處理」，**取消在左（預設焦點，已用腳本確認 `document.activeElement` 是「取消」）、撤回（紅色 danger）在右**
- 以上用 `/dev/report`（假資料）截的；**真的登入後撤回、管理頁顯示「已撤回」、探測函式的兩條路徑都沒有實測**，只用程式碼確認：本機登入不了，且 migration 不能套用
- `pnpm lint` 0 error（1 個舊 warning）；`npx tsc --noEmit` 過；`node scripts/check-ui.mjs` 過（預設字級 89／90，沒增加）
- `node scripts/supabase-usage-audit.mjs --strict`：通過，`withdraw_report` 列為個人資料 RPC（2 處呼叫：`withdrawReport`、`canWithdrawReports`）
- `scripts/test-*.ts` 14 支、`scripts/lib/*.test.mjs` 5 支：全過

## 五、3,000 人用量

| 項目 | 估計 |
|---|---|
| 撤回頻率 | 低頻：假設 3,000 人裡每天 1–2% 送出回報（30–60 則），其中 1 成撤回，約每天 3–6 次 RPC，每次更新 1 列 |
| 探測 | 只有「開 `/report` 且有待處理回報」的人才多 1 次 RPC；Worker 內快取 10 分鐘，每個 isolate 最多每 10 分鐘 1 次；每天預估 < 100 次，不會成為瓶頸 |
| 儲存 | 不新增列（只改狀態與 `resolved_at`），不增加資料量；總量保險讓單人 24 小時最多 60 列 |
| 付費功能 | 不是付費功能；不需要收回機制。要收回時只要不套 migration，前端自動隱藏 |

## 六、跟規格不同、需要知道的地方

1. **總量保險（規格沒有）**：規格要求「撤回的不計入限流」，但單純這樣做會變成「送 20 筆 → 全撤回 → 再送 20 筆」可以無限循環，破壞「保留紀錄方便看限流與濫用」的目的。所以加了「24 小時內含已撤回最多 60 筆」。不想要的話，刪 0024 第 3 節第二個 `if` 區塊即可
2. **`resolved_at` 設成撤回時間**：規格沒說；跟管理端「非待處理就有 resolved_at」的慣例一致，也方便看撤回發生的時間
3. **管理端不能把回報設成「已撤回」**：`updateReportStatus` 與下拉選單都擋掉，「已撤回」只能由本人觸發（DB 層沒擋，因為 admin 的 RLS policy 本來就能改 `status`，若要擋要再加 trigger，我認為沒必要）
4. **SQL 測試沒有跑**：`test_0024_withdraw_report.sql` 沒有對任何資料庫執行過（規定不碰 Supabase）。套用 0024 後請在維護窗口先跑一次，預期輸出 `ALL 6 TESTS PASSED`

## 七、需要 Opus 或使用者決定

- 第六節第 1 點的總量保險要不要留（我建議留）
