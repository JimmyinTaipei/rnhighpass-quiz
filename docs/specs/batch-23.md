# 批次 23：管理員統計（目標人數、註冊、留存、回報、容量）

- 規劃：Opus（2026-12-09）
- 製作：Sonnet high，worktree `../rnhighpass-quiz-h`（port 3400），分支 `b23-admin-stats`（從 main）
- 寫 `docs/specs/reports/report-23.md`；截圖只截電腦版 1440 寬，放 `docs/specs/reports/screens-23/`；手機 390 寬查有沒有橫向捲動
- **不合併、不部署、不碰 Supabase**：migration 0025 由 Opus 在使用者同意後套用
- 做完關 dev server、刪 `.next`，用中文回報

## 使用者決定（2026-12-09）

- 做 A1 目標統計、A2 註冊成長、A3 註冊後有沒有在用（含「多久沒用」）、A5 回報處理狀況、A6 容量監控
- **只用現有資料，不多收**：不加頁面瀏覽紀錄、搜尋關鍵字、使用者身分、通過與否
- A3 要能看「最後活躍距今」的年分布，日後用來篩出 **4.5 年以上**沒使用的帳號（這批只看人數，不做刪除）

## 共通規則（沿用 0012 的做法）

每個 function 都要：

1. `security definer`、`set search_path = public`，第一行 `perform assert_admin();`
2. **只回傳彙總數字**：不回傳 user_id、email、名稱、目標標題、回報內文
3. `revoke execute ... from public, anon`，`grant execute ... to authenticated`
4. 日期一律台北時區（可用 `taipei_day()`）
5. 只讀，不寫任何表

用量：只有管理員打開頁面時才跑，3,000 人規模也只是掃幾千列，不需要索引或快取；不影響一般使用者

---

## 23a　migration `database/migrations/0025_admin_stats.sql`＋`test_0025_admin_stats.sql`

| function | 回傳 | 計算 |
|---|---|---|
| `admin_plan_stats()` | 一列 | 有進行中國考目標的人數；有進行中學校考試目標的人數、筆數；兩種都有的人數；國考目標倒數：`≤30 天`、`31–90 天`、`>90 天`、`已過期仍進行中`、`未設日期` 各幾人；已封存目標筆數 |
| `admin_plan_exam_dates()` | 多列 `(exam_date, users)` | 進行中國考目標依考試日期分組（看大家設的是哪一梯次）；只回日期與人數 |
| `admin_signup_daily(days int default 90)` | 多列 `(day, signups, signups_answered)` | `auth.users.created_at` 依台北日分組；`signups_answered`＝當天註冊、之後有作答過的人數（`user_activity` 有列）。`days` 夾在 1–730 |
| `admin_retention_monthly()` | 多列 `(month, registered, answered, returned_7d, returned_28d)` | 依註冊月份：註冊數、有作答過、第一次作答後 7 天以上還有作答（`last_day - first_day >= 7`）、28 天以上 |
| `admin_inactivity_buckets()` | 多列 `(bucket, users)` | 最後活躍距今：`7 天內`、`8–30 天`、`31–90 天`、`91 天–1 年`、`1–2 年`、`2–4.5 年`、`4.5 年以上`、`從沒用過`。最後活躍取三者最大：`user_activity.last_day`、`user_last_visit.visited_at`、`auth.users.last_sign_in_at`；三者皆無算「從沒用過」 |
| `admin_report_stats()` | 一列＋可另一個 function 回分類 | 各狀態筆數（`new`、`resolved`、`wontfix`、`withdrawn`）；待處理各分類筆數；最舊待處理已幾天；近 90 天處理完的平均、中位天數（`resolved_at - created_at`） |
| `admin_capacity()` | 多列 `(name, bytes, est_rows)`＋總計 | `pg_database_size(current_database())`；`public` 各表 `pg_total_relation_size`、`reltuples`，前 15 大；另回 `auth.users` 筆數 |

- 4.5 年：用 `make_interval(days => 1643)`（4.5 × 365.25 ≈ 1643），寫成常數並加註解
- 測試檔比照 `test_0024`：在 transaction 內 `rollback`，驗證①非管理員呼叫回 42501 ②管理員呼叫回得到數字、欄位沒有 uuid／email ③anon 沒有 execute 權限

## 23b　`/admin/analytics` 改成分頁籤

**目的**：照「少捲動」原則，現在所有區塊直排一長頁，改成分頁籤，每個分頁電腦版 ≤ 2 屏

| 分頁籤 | 內容 |
|---|---|
| 總覽 | 既有 6 格數字＋每日活躍圖；**新增**：近 30 天新註冊數、註冊後有作答的比例 |
| 使用 | A2 每日／每週註冊圖（切換）；A3 註冊月份留存表；**最後活躍距今**長條（4.5 年以上用警示色並註明「日後清理對象」）；既有「使用者分佈（匿名）」表移來這裡 |
| 目標 | A1：國考目標人數、學校考試目標人數與筆數、兩者皆有；倒數分布長條；考試日期分組表 |
| 內容 | 既有：各科作答量、熱門章節、全站錯最多的題目 |
| 系統 | A5 回報：各狀態數字卡、待處理分類、最舊待處理天數、平均處理天數，連到 `/admin/reports`；A6 容量：資料庫大小進度條（刻度 350 MB 警示、500 MB 免費上限，見 `docs/specs/capacity-tiers.md`）、前 15 大表、**換算 3,000 人**的預估（使用者相關表的總大小 ÷ 註冊人數 × 3,000＋內容表大小），超過 350 MB 顯示「考慮升級 Pro」 |

- 分頁籤用既有 `Tabs`，記在網址 `?tab=`；**只呼叫該分頁需要的 function**（不要一次全跑）
- 既有區塊只搬位置，不改計算
- 圖表沿用頁面現有的 `UsageChart` 等元件與色彩 token，不新增圖表套件
- 本機看不到管理員畫面：比照 `/dev/stats` 做 `/dev/admin-analytics`，用假資料渲染五個分頁，截圖用這頁
- 隱私頁「怎麼使用」第二點的例子補一項：「例如每天有多少人使用、哪些章節最常被練習、設定考試目標的人數」；其餘不改（都是彙總）

## 驗收

- eslint、`next typegen`＋`tsc --noEmit`、`check-ui`、`supabase-usage-audit --strict`、`scripts/test-*.ts`、`node --test scripts/lib/*.test.mjs`（用 Node 22）
- 回報列出：每個 function 的 SQL 摘要、五個分頁截圖與高度、`test_0025` 的預期結果
