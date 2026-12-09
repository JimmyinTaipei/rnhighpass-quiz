# 批次 23 回報：管理員統計

- 製作：Sonnet（2026-12-09），worktree `rnhighpass-quiz-h`，分支 `b23-admin-stats`（從 main 0bb85465）
- 規格：[batch-23.md](batch-23.md)
- **沒有合併、沒有部署、沒有碰 Supabase**。migration 0025 只寫檔，等 Opus 在使用者同意後套用

## 一、最重要的三件事

1. **`test_0025` 沒有在真正的 Supabase 跑過**。本機沒有 Postgres，我用 PGlite（WASM 版真 Postgres）在暫存資料夾做了假的 `auth` schema、`admins`、`user_activity`、`user_last_visit`、`user_plans`、`error_reports`，套用 0025 後跑測試：5 組全過（輸出見第四節）。另外改了一個預期值做變異測試，測試會確實失敗。真正的 `auth.users` 欄位比我的假表多、版本也可能不同，所以套用前後仍要在正式庫跑一次 `test_0025`（交易內，最後 rollback）
2. **`/admin/analytics` 本身在本機看不到**（要管理員登入）。畫面用 `/dev/admin-analytics` 假資料驗證，真正的頁面只過了 `tsc`、eslint。套用 0025 後請 Opus 用管理員帳號打開五個分頁各看一次
3. **`admin_report_stats()` 的「處理完」我把 `resolved` 和 `wontfix` 都算進去**（撤回不算）。規格只寫「處理完」，如果只想算 `resolved`，改 0025 裡 `handled` 那段的 `status in (...)` 即可

## 二、異動檔案

| 檔案 | 內容 |
|---|---|
| `database/migrations/0025_admin_stats.sql` | 8 支 function（規格的 7 項，回報那項拆成 2 支） |
| `database/migrations/test_0025_admin_stats.sql` | 交易內測試，5 組 |
| `src/lib/admin-stats.ts` | 型別與純計算（每週彙總、比例、容量預估、分頁參數） |
| `src/lib/data.ts` | `getAdminAnalytics` 拆成 5 支：`getAdminOverview／Usage／Plans／Content／System`，每個分頁只呼叫自己要的 RPC |
| `src/components/admin/AdminAnalyticsView.tsx` | 外框（標題、分頁籤、期間）與五個分頁的畫面，純顯示 |
| `src/app/(site)/admin/analytics/page.tsx` | 依 `?tab=` 取資料、組畫面；既有區塊的計算沒改 |
| `src/app/(site)/dev/admin-analytics/page.tsx` | 假資料預覽，只在 `next dev` 存在 |
| `src/app/(site)/privacy/page.tsx` | 「怎麼使用」第二點補「設定考試目標的人數」 |
| `scripts/test-admin-stats.ts` | 純計算的單元測試 |
| `scripts/ui-baseline.json` | 預設字級 89 → 69（舊頁的 `text-xs／sm` 改用 token），已用 `--update` 更新 |

## 三、每個 function 的 SQL 摘要

共通：`security definer`、`set search_path = public`、第一行 `perform assert_admin()`、`revoke ... from public, anon`、`grant execute ... to authenticated`、只讀。

| function | 回傳 | 計算 |
|---|---|---|
| `admin_plan_stats()` | 一列 10 欄 | 從 `user_plans` 算。國考／學校人數用 `count(distinct user_id)`；兩者皆有＝國考的 user 在學校 user 集合裡；倒數＝`exam_date − 台北今天`：0–30、31–90、>90、<0（已過期）、null（未設日期）；封存＝`status='archived'` 筆數 |
| `admin_plan_exam_dates()` | `(exam_date, users)` | 進行中國考目標依 `exam_date` 分組，排除未設日期，依日期排序 |
| `admin_signup_daily(days)` | `(day, signups, signups_answered)` | `days` 夾 1–730；`auth.users.created_at` 轉台北日分組，用日期序列補 0；`signups_answered`＝該使用者在 `user_activity` 有列 |
| `admin_retention_monthly()` | `(month, registered, answered, returned_7d, returned_28d)` | 依註冊月份分組；`auth.users` left join `user_activity`；`last_day − first_day >= 7／28` |
| `admin_inactivity_buckets()` | 固定 8 列 `(bucket, users)` | 最後活躍＝`greatest(user_activity.last_day（轉台北當日 00:00）, user_last_visit.visited_at, auth.users.last_sign_in_at)`；4.5 年用常數 `make_interval(days => 1643)`；各桶上界含右端；三者皆無＝「從沒用過」；沒有人的桶也回 0 |
| `admin_report_stats()` | 一列 7 欄 | 4 種狀態筆數；最舊待處理天數（無待處理為 null）；近 90 天（以 `resolved_at` 判斷）處理完的平均、中位天數（`percentile_cont(0.5)`），取到小數 1 位 |
| `admin_report_pending_by_category()` | `(category, pending)` | `status='new'` 依分類計數，只有分類名稱與數字 |
| `admin_capacity()` | `(kind, name, bytes, est_rows, user_data)` | `database`＝`pg_database_size`；`auth_users`＝`auth.users` 大小與實際筆數；`public_user_data`＝public 裡**有 `user_id` 欄位**的表合計；`public_content`＝其餘表合計；`table`＝public 各表前 15 大（`pg_total_relation_size`、`reltuples`） |

和規格不同或補充的地方：

- `admin_capacity()` 多了 `kind` 與 `user_data` 兩欄。「使用者相關表」用「有沒有 `user_id` 欄位」判斷，不寫死表名，之後新增使用者表會自動算進去，不用改程式
- 回報分類獨立成 `admin_report_pending_by_category()`（規格允許）
- `est_rows` 用 `reltuples`，從沒 `analyze` 過的表可能是 0，只當估計值

## 四、`test_0025` 預期結果（PGlite 實跑）

正式庫已有真實資料，所以數字都用「放入測試資料前後的差」判斷。測試資料：6 位使用者＋1 位管理員＋1 位一般使用者，7 筆目標，5 筆回報。

```
PASS 1: non-admin gets 42501 (forbidden) from all 8 functions
PASS 2a: admin_plan_stats counts users, school plans, countdown buckets, archived
PASS 2b: admin_plan_exam_dates groups active national plans only
PASS 2c: admin_signup_daily counts per Taipei day, signups_answered, days clamped to 1–730
PASS 2d: admin_retention_monthly registered / answered / returned_7d / returned_28d
PASS 2e: admin_inactivity_buckets takes the latest of activity / last visit / last sign-in; buckets add up to all users
PASS 2f: admin_report_stats and pending-by-category (withdrawn excluded from pending and handled)
PASS 2g: admin_capacity returns database / auth / user-data / content totals and at most 15 tables
PASS 3: no uuid / email / user_id / message / title in any return type
PASS 4: anon has no EXECUTE (privilege check and real call), authenticated has it
PASS 5: all 8 functions run in a read-only transaction
ALL 5 TESTS PASSED — rolling back transaction
```

第 3 組用 `pg_get_function_result` 檢查 8 支函式的回傳型別，第 5 組在 `transaction_read_only = on` 下呼叫全部函式，確認沒有寫任何表。

## 五、前端

### 5.1 分頁籤

`/admin/analytics?tab=overview|usage|plans|content|system`，用既有 `Tabs`（連結式），期間膠囊（近 30／90／365 天）只在總覽、使用、內容三個分頁出現，網址帶 `days`。每個分頁只呼叫自己需要的 RPC：

| 分頁 | RPC |
|---|---|
| 總覽 | `admin_site_totals`、`admin_usage_daily`、`admin_signup_daily(30)` |
| 使用 | `admin_signup_daily(days)`、`admin_retention_monthly`、`admin_inactivity_buckets`、`admin_user_summary` |
| 目標 | `admin_plan_stats`、`admin_plan_exam_dates` |
| 內容 | `admin_content_heat`、`admin_hardest_questions`（加章節與題目對照） |
| 系統 | `admin_report_stats`、`admin_report_pending_by_category`、`admin_capacity` |

### 5.2 各分頁內容

- **總覽**：既有 6 格＋「近 30 天新註冊」＋「註冊後有作答的比例」（近 30 天註冊者中有作答的人數比例，並列出分子分母）；每日活躍圖
- **使用**：新註冊圖（每日／每週切換，`?view=week`，週一為一週開頭）；月留存表（百分比分母是「有作答過」的人，並註明近期月份數字偏低）；最後活躍距今長條，**4.5 年以上用警示色，並有「日後清理對象」提示條**；既有「使用者分佈（匿名）」移來這裡
- **目標**：5 格數字（國考人數、學校人數、兩者皆有、學校筆數、已封存）；倒數分布長條（已過期用警示色）；考試日期分組表
- **內容**：既有三塊原樣搬移（各科作答量、熱門章節、全站錯最多的題目），只改成 token 寫法，計算沒動
- **系統**：回報 7 格數字、待處理分類長條、連到 `/admin/reports`；容量：目前大小與「換算 3,000 人預估」兩條進度條，刻度 350 MB 警示線、500 MB 上限；預估 ≥350 MB 顯示「考慮升級 Pro」警示條（≥500 MB 改紅色）；前 15 大表（標示使用者資料）；「預估怎麼算」說明；註冊人數少於 100 時註明誤差大

預估公式：`(auth.users ＋ 有 user_id 的表) ÷ 註冊人數 × 3,000 ＋ 內容表 ＋ 系統其他`，系統其他＝資料庫總大小 − 使用者相關 − 內容表（不會小於 0）。沒有註冊人數時不預估，改用目前大小判斷。

### 5.3 截圖與高度（電腦版 1440 寬，檔案在 `screens-23/`）

| 分頁 | 檔案 | 頁高 | 是否 ≤ 2 屏（1800px） |
|---|---|---|---|
| 總覽 | `23-overview-light-1440.png` | 900（一屏內） | 是 |
| 使用 | `23-usage-light-1440.png`（另有 `23-usage-week-light-1440.png`、近 90 天每週） | 1491 | 是 |
| 目標 | `23-plans-light-1440.png` | 900（一屏內） | 是 |
| 內容 | `23-content-light-1440.png` | 1230 | 是 |
| 系統 | `23-system-light-1440.png`、警示狀態 `23-system-warn-light-1440.png`（`?big=1`） | 1022 | 是 |

表格都有 `max-h` 加內部捲動（月留存 18 列、使用者分佈、考試日期、前 15 大表），真實資料變多時頁高不會暴增。

手機 390 寬（`23-m-*-390.png`，另含每週視圖）：6 張全部 `scrollWidth = clientWidth = 390`，**沒有橫向捲動**。過程中「使用」分頁一度溢出 1px，原因是兩欄格線裡的卡片被表格撐寬，已在格線子元素加 `min-w-0` 修掉。

### 5.4 驗收指令（Node 22.19）

| 項目 | 結果 |
|---|---|
| `eslint`（全專案） | 0 error；1 個既有 warning（`scripts/table-merge.mjs` 的 `normalizeCell`，不是這批的檔案） |
| `next typegen` ＋ `tsc --noEmit` | 通過 |
| `node scripts/check-ui.mjs` | 沒有增加；預設字級 89 → 69，已更新基準 |
| `node scripts/supabase-usage-audit.mjs --strict` | 通過 |
| `scripts/test-*.ts`（15 支，含新的 `test-admin-stats.ts`） | 全部通過 |
| `node --test scripts/lib/*.test.mjs` | 52 pass、0 fail |
| 截圖時 console | `consoleErrors`、`exceptions` 皆為空 |

## 六、需要 Opus 或使用者決定、確認的事

1. 套用 0025 到正式庫（需使用者同意）：先在正式庫的交易內跑 `test_0025`，再套用，再用管理員帳號看五個分頁
2. 「處理完」是否只算 `resolved`（見第一節第 3 點）
3. 「從沒用過」這桶在正式庫幾乎一定是 0：因為 Google 登入的帳號都有 `last_sign_in_at`。這是規格指定的算法，我照做；日後篩 4.5 年以上也會受登入時間影響（登入過就算活躍），如果想只看「有作答或看知識頁」要另外調整
4. `admin_retention_monthly` 的 `month` 與 `admin_signup_daily` 的 `day` 回傳 `date`，前端 `month.slice(0, 7)` 顯示年月；若 Supabase 回傳格式不是 `YYYY-MM-DD` 字串請告訴我
5. 這台 Mac 剩約 5.6 GB，這批只開了 dev server（已關），沒有做 build 或部署

## 七、收尾狀態

- dev server（port 3400）已關閉，worktree 的 `.next` 已刪除
- 已 commit 到 `b23-admin-stats`，未合併、未 push
