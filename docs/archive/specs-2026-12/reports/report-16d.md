# 16d 回報：資料庫小遷移 0023（#7、#12、#14、#17、#18）＋還原腳本（#13）

- **日期**：2026-12-08
- **分支**：`b16d-migration-0023`（自 `b16c-delete-outbox` `3b3cf0c` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）
- **資料庫狀態**：**未連線、未執行任何 SQL**（含 `BEGIN ... ROLLBACK` 測試亦未執行），待 Opus 審核後自行測試並套用

## Codex 條目處理狀態

| 條目 | 狀態 | 說明 |
|---|---|---|
| #7 刪除不是同一個交易 | 已修 | `0023_launch_hardening.sql` 新增 `delete_my_data()`（`security definer`、`set search_path = public`、`auth.uid()`，同交易刪 7 張學習資料表並回傳實際刪除 UID，僅授權 `authenticated`）；前端 `deleteMyData` 保留 16a `expectedUserId` 比對後優先呼叫 RPC，僅在函式尚未部署（`PGRST202`／`42883`）時退回舊 7 表刪除（**套用 0023 後可拿掉退路**） |
| #12 回報限額併發 | 已修 | `0023_launch_hardening.sql` 於 `enforce_report_rate_limit()` 開頭加入 `pg_advisory_xact_lock(hashtextextended('report:' || new.user_id::text, 0))`，序列化同帳號併發回報，完整保留 0022 的 `new.created_at := now()` 與 24 小時 20 筆限額 |
| #13 還原備份改寫回報時間 | 已修 | `database/scripts/restore_user_backup.py` 在 `restore_into_cursor()` 中僅對 `error_reports` 區段暫切 `set local session_replication_role = 'replica'`，寫完立即切回原設定（並於例外時避免覆蓋原始錯誤），保留歷史 `created_at` 且容許跨多日 >20 筆還原，不放寬一般使用者欄位授權或限流 |
| #14 學校考試 12 場上限只在應用程式檢查 | 已修 | `0023_launch_hardening.sql` 於 `user_plans` 新增 `BEFORE INSERT OR UPDATE` 觸發器 `enforce_school_plans_limit()`，以使用者層級 advisory lock 序列化並依台北今日日期比對（與 `isExamDatePast` + `todayTaipeiIso` 一致），超過 12 場報 `school_plans_limit`（`P0001`）；前端 `saveSchoolPlan` 與 `syncGuestSchoolPlans` 補上錯誤碼對應，沿用現有 12 場提示文案 |
| #17 0021 備份讀權漏兩張表 | 已修 | `0023_launch_hardening.sql` 依 0021 寫法明列 `grant usage on schema public to service_role; grant select on user_plans, content_edits to service_role;` |
| #18 收藏沒有總筆數上限 | 已修 | `0023_launch_hardening.sql` 於 `user_favorites`、`user_knowledge_favorites`、`user_table_favorites` 各加 `BEFORE INSERT` 觸發器 `enforce_favorites_limit()`，以使用者層級 advisory lock 序列化，限制三表合計每人上限 2,000 筆（保留 `ON CONFLICT DO NOTHING` 重送冪等性），超過報 `favorites_limit`（`P0001`）；前端三支收藏 action、`FavoritesProvider` 與 `FavoriteButton` 收到時退回樂觀更新並顯示「收藏已達上限」 |

---

## 1. 改了哪些檔

- `database/migrations/0023_launch_hardening.sql`（新增）：整支包在 `begin; ... commit;` 內且可重複安全執行，涵蓋 #7、#12、#14、#17、#18
- `database/migrations/test_0023_launch_hardening.sql`（新增）：整段包在 `begin; do $$ ... end $$; rollback;` 內的資料庫驗證腳本，涵蓋 8 大類情境（未對資料庫執行）
- `database/scripts/restore_user_backup.py`：在 `restore_into_cursor()` 中僅對 `error_reports` 區段套用 `set local session_replication_role = 'replica'` 並驗證／還原原角色
- `database/scripts/test_restore_user_backup.py`（新增）：離線假 cursor 單元測試，驗證 `session_replication_role` 只包住 `error_reports`、寫完立刻復原、例外不掩蓋原錯、異常角色值會拒絕
- `src/lib/db-errors.ts`（新增）：純函式 `isMissingRpcFunctionError`、`isFavoritesLimitError`、`isSchoolPlansLimitError`、`deleteUserDataWithRpcFallback`
- `src/lib/account-guard.ts`：`runGuardedDeleteMyData` 允許 `deleteForUser` 回傳實際刪除的 `userId`（對應 `delete_my_data()` 回傳值）
- `src/lib/actions.ts`：
  - `deleteMyData` 保留 16a 的 `expectedUserId` 核對，改優先呼叫 `client.rpc("delete_my_data")`，僅缺函式時退回 7 表刪除（註明套用 0023 後可拿掉退路）
  - `setFavorite`、`setTableFavorite`、`setKnowledgeFavorite` 偵測 `favorites_limit` 時回傳 `{ ok: false, reason: "favorites_limit" }`
- `src/components/favorites/FavoritesProvider.tsx`：`toggle` 失敗型別新增 `"favorites_limit"`，不影響既有的樂觀狀態回復與未登入判斷
- `src/components/favorites/FavoriteButton.tsx`：收到 `"favorites_limit"` 時顯示提示「收藏已達上限」
- `src/lib/plan-actions.ts`：`saveSchoolPlan`（更新與新增兩處）與 `syncGuestSchoolPlans`（`SyncGuestSchoolPlansResult` 補 `"limit"` 錯誤碼）偵測 `school_plans_limit` 時回傳 `code: "limit"` 與現有 12 場上限提示文案
- `scripts/supabase-usage-audit.mjs`：`USER_RPCS` 加入 `"delete_my_data"`
- `scripts/test-launch-hardening.ts`（新增）：5 項單元測試涵蓋 RPC 成功、換帳號攔截、缺函式退路、非缺函式失敗不降級與錯誤碼判定

---

## 2. Migration `0023_launch_hardening.sql` 重點

1. **#7 `delete_my_data() returns uuid`**：
   - `security definer`、`set search_path = public`；取得 `uid := auth.uid()`，若為 `null` 立即 `raise exception 'not_logged_in' using errcode = '42501'`。
   - 單一交易內依序刪除 `user_paper_state`、`user_activity`、`user_favorites`、`user_knowledge_favorites`、`user_table_favorites`、`user_last_visit`、`user_plans`（刪除前兩表順序與 `apply_answers_for()` 一致，並刻意保留 `error_reports`）。
   - 回傳 `uid`；`revoke all from public, anon`、`grant execute to authenticated`。
2. **#12 `enforce_report_rate_limit()`**：
   - 開頭對非空 `new.user_id` 呼叫 `pg_advisory_xact_lock(hashtextextended('report:' || new.user_id::text, 0))`。
   - 保留 0022 的 `new.created_at := now()` 與 24 小時 20 筆判斷（超限 `raise exception 'report_rate_limited' using errcode = 'P0001'`）。
   - 維持 `revoke all from public, anon, authenticated` 與 `trg_report_rate_limit`（`before insert on error_reports`）。
3. **#14 `enforce_school_plans_limit()`**：
   - `before insert or update on user_plans`；以 `today_taipei := (now() at time zone 'Asia/Taipei')::date` 判定。
   - 若 `new.kind <> 'school'`、`new.status <> 'active'`、或 `new.exam_date < today_taipei`（嚴格小於台北今日，當天仍算進行中，與 `src/lib/plans.ts` 的 `isExamDatePast` 完全一致），直接放行。
   - 取 `pg_advisory_xact_lock(hashtextextended('school_plans:' || new.user_id::text, 0))`，並僅在 `tg_op = 'UPDATE'` 時將 `old.id` 設為 `exclude_id`（避免 `INSERT` 階段存取未指派的 `OLD` record）。
   - 計算同使用者未到期進行中學校考試筆數（不含自己），若 `>= 12` 報 `school_plans_limit`（`P0001`）。
   - `revoke all from public, anon, authenticated`。
4. **#17 備份讀權補齊**：
   - 依 `0021_backup_read_grants.sql` 使用的角色 `service_role`，明列：
     - `grant usage on schema public to service_role;`
     - `grant select on user_plans, content_edits to service_role;`
5. **#18 `enforce_favorites_limit()`**：
   - 掛載於 `user_favorites`、`user_knowledge_favorites`、`user_table_favorites` 的 `before insert` 觸發器，共用同一把使用者層級鎖 `pg_advisory_xact_lock(hashtextextended('favorites:' || new.user_id::text, 0))`。
   - 透過 `to_jsonb(new)` 取得各表主鍵欄位，若同 `(user_id, key)` 已存在則直接 `return new` 放行，確保前端 `.upsert(..., { ignoreDuplicates: true })`（`ON CONFLICT DO NOTHING`）在滿 2,000 筆時重送已收藏項目仍維持冪等不誤報上限（純 `INSERT` 重複主鍵則維持報 `23505`）。
   - 加總三表同使用者總筆數，若 `>= 2000` 報 `favorites_limit`（`P0001`）；`revoke all from public, anon, authenticated`。
   - **2,000 上限依據**：依使用者指示不連資料庫執行唯讀查詢，改依產品資料規模判斷——靜態知識庫 404 篇、比較表約 400 張、題庫 9,210 題，正常考生的題目／知識／表格收藏多落在數十至數百筆，2,000 筆遠高於正常用量且足以封頂惡意灌爆；Opus 套用 0023 前可順手以唯讀查詢抽核現行最高單人收藏數。

---

## 3. 測試涵蓋表

### 3a. SQL 交易內測試 `database/migrations/test_0023_launch_hardening.sql`（尚未連線執行，待 Opus 審後實跑）

| 編號 | 對應條目 | 測試內容 |
|---|---|---|
| PASS 1 | #7 | `anon` 呼叫 `delete_my_data()` 被 `42501` 拒絕；`authenticated` 但無 JWT `sub`（`auth.uid()` 為 null）報 `not_logged_in`（`42501`） |
| PASS 2 | #7 | 建立暫時 `BEFORE DELETE` 觸發器令第 7 張表 `user_plans` 失敗，驗證前 6 張表（`user_paper_state`、`user_activity`、三張收藏表、`user_last_visit`）與 `user_plans` 皆原子性回滾保留 |
| PASS 3 | #7 | 正常呼叫 `delete_my_data()` 回傳 `uid_a`，清空 `uid_a` 全部 7 張表，同時保留 `uid_a` 的 `error_reports` 與 `uid_b` 全部 7 張表 |
| PASS 4 | #12 | 驗證 `enforce_report_rate_limit()` 定義含 `pg_advisory_xact_lock`；`authenticated` 寫入 20 筆成功，第 21 筆報 `report_rate_limited`（`P0001`） |
| PASS 5 | #13 | `postgres` 於交易內 `set local session_replication_role = 'replica'` 還原跨 25 天 25 筆歷史 `error_reports`，驗證筆數與 `min/max(created_at)` 完整保留；切回 `origin` 後一般寫入帶過去時間立刻被覆寫回 `now()` |
| PASS 6 | #14 | 驗證 `enforce_school_plans_limit()` 含 `pg_advisory_xact_lock`；寫入 12 場進行中學校考試（含台北今日）成功、編輯既有場次成功、第 13 場主動新增報 `school_plans_limit`、已封存／已過期／國考目標不佔額、重新啟用已封存或把已過期日期改回未來皆報 `school_plans_limit`、封存 1 場後可再新增 1 場、他帳號互不影響 |
| PASS 7 | #18 | 驗證 `enforce_favorites_limit()` 含 `pg_advisory_xact_lock`；跨三表鋪滿 2,000 筆（1 題目 + 1 表格 + 1,998 知識），達上限時三表 `ON CONFLICT DO NOTHING` 重送皆成功，三表新增第 2,001 筆皆報 `favorites_limit`（`P0001`），刪 1 筆後可再跨表新增 1 筆，他帳號互不影響 |
| PASS 8 | #17 | `has_table_privilege` 與實際 `set local role service_role` `SELECT` 驗證 `user_plans`、`content_edits` 備份讀權；確認 `delete_my_data()` 僅 `authenticated` 可執行，三支觸發函式對 `anon`／`authenticated` 皆無執行權 |

> 註：單一交易測試無法直接模擬兩條並行連線的鎖等待；若要進一步驗 #12／#14／#18 併發時序，可於測試環境以兩條獨立 psql 連線併發送出最後一筆名額驗證至多成功 1 筆。

### 3b. 本機單元測試（已實跑通過，均不連資料庫）

- `python3 -m py_compile database/scripts/restore_user_backup.py database/scripts/test_restore_user_backup.py`：**通過**
- `python3 database/scripts/test_restore_user_backup.py`：**3 / 3 通過**
- `node --experimental-strip-types scripts/test-launch-hardening.ts`：**5 / 5 通過**
- `node --experimental-strip-types scripts/test-account-guard.ts`：**6 / 6 通過**
- `node --experimental-strip-types scripts/test-mock-exam-guest.ts`：**13 / 13 通過**
- `node --experimental-strip-types scripts/test-answer-outbox.ts`：**21 / 21 通過**
- `node --experimental-strip-types scripts/test-account-favorites.ts`：**3 / 3 通過**
- `node --experimental-strip-types scripts/test-guest-plan-sync.ts`：**4 / 4 通過**
- `node --experimental-strip-types scripts/test-archived-plan.ts`：**3 / 3 通過**

---

## 4. #13 還原腳本方案說明

- **選用方案**：`restore_user_backup.py` 連線角色為維運直連的 `postgres`，在單一交易內**只包住 `error_reports` 的 `upsert()` 區段**執行 `set local session_replication_role = 'replica'`，先查 `show session_replication_role` 並檢查白名單（`origin`／`replica`／`local`），寫入完畢立刻還原原角色（在 `setval` 與後續 `admin_edit_log`、`content_edits` 之前就切回 `origin`）。
- **例外處理**：若 `error_reports` 寫入發生例外，會嘗試復原角色；若 Postgres 交易已進入 aborted 狀態則吞掉復原語句錯誤、保留原始錯誤向上拋出，由外層 `conn.rollback()` 自動復原 `SET LOCAL`。
- **安全性**：完全不動 `authenticated` 對 `error_reports` 的欄位級授權（0022）與 `enforce_report_rate_limit()`（0022／0023）；不額外開新的 `security definer` 維運函式面。

---

## 5. 靜態檢查與 3,000 人讀寫量

- `npx next typegen && npx tsc --noEmit`：**0 errors**
- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `node scripts/check-ui.mjs`：**通過**（0 項增加；Tailwind 預設字級 88／90；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（白名單外 0 處內容表／未分類呼叫）：
  - **執行期請求數**：套用 0023 後，每次「刪除我的資料」從 **7 次表刪除請求降為 1 次 `delete_my_data` RPC**（少 6 次請求）。
  - **靜態掃描呼叫點**：因規格要求保留 0023 尚未套用前的 7 表退路，目前靜態 AST 呼叫點暫為 60 處（原本 59 處＋1 處 `delete_my_data` RPC）；**套用 0023 後移除 `src/lib/actions.ts` 的 7 表退路即可降為 53 處（淨少 6 處）**。
  - 其餘改動（`favorites_limit`、`school_plans_limit`）均只在既有寫入觸發錯誤時做錯誤碼對應，**0 新增查詢**。

---

## 6. 跟規格不同的地方與原因

- 依使用者指示「16d 的 migration 只寫檔案與測試、不要連資料庫執行」，#18 的 2,000 筆上限未對正式資料庫執行唯讀查詢，改依產品內容規模判斷確認（規格 16d 第 5.1 點亦明訂若無執行條件可略過並以產品判斷註明）。其餘項目完全依規格落實。

---

## 7. 需要 Opus 或使用者決定的事

1. **審核並套用 0023**：審閱 `database/migrations/0023_launch_hardening.sql` 與 `database/migrations/test_0023_launch_hardening.sql` 後，先在測試／正式環境於交易內跑 `test_0023_launch_hardening.sql`（含驗證 `postgres` 角色具 `set local session_replication_role = 'replica'` 權限，並可順手唯讀查詢目前單人最高收藏數確認遠低於 2,000），確認全過再套用 `0023_launch_hardening.sql`。
2. **套用 0023 後可拿掉退路**：確認正式庫已有 `delete_my_data()` 後，可於後續清理移除 `src/lib/actions.ts` `deleteMyData` 中的 7 表退路（靜態查詢點由 60 處降為 53 處）。
