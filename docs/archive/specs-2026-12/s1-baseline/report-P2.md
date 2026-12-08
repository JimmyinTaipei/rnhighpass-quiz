# S1 回報：P2 後台改題改走「待套用修改」（`content_edits`）

> 分支：`s1-static-content`（worktree：`../rnhighpass-quiz-s1`，已先 `git rebase main` 至 `b6e5f20`）
> 日期：2026-12-05

## 1. 改了哪些檔

- `database/migrations/0019_content_edits.sql`：新增 `content_edits` 資料表、未套用索引（`target_id` 與 `(kind, target_id)` 唯一部分索引）、只允許 `admins` 讀寫的 RLS policy，以及收回 `anon` 全部權限
- `database/migrations/test_0019_content_edits.sql`：新增 `BEGIN ... ROLLBACK` 交易內測試，驗證管理者讀寫合併／刪除、部分唯一索引、CHECK 與防冒名 `user_id`、一般登入者讀寫全擋、以及 `anon` 完全無權限
- `src/lib/content/content-edits.ts`：新增 dev mode 疊加層 `createDevOverlaySource`（先讀靜態檔，再針對該頁實際用到的題號／表格 ID 查一次 `content_edits` `where applied_at is null` 疊加）、欄位白名單套用函式（不變動靜態快取原物件）與缺表偵測（`42P01`／`PGRST205` 優雅退回靜態內容，畫面不壞）
- `src/lib/content/index.ts`：將 D5（管理者 dev mode）資料來源由 `supabaseSource` 改為 `createDevOverlaySource(staticSource)`，不再向 Supabase 讀題目／比較表全文
- `src/lib/actions.ts`：`updateQuestion` 與 `updateTable` 改從靜態檔＋既有未套用 `content_edits` 計算差異，寫入 `admin_edit_log` 後合併（新值覆蓋舊值）或新增 `content_edits`；不再存取 `questions`／`tables_`；0019 尚未套用時回傳「`待套用修改表尚未建立`」且不留孤兒 log
- `database/scripts/pull_web_edits.py`：改讀 `content_edits`（`applied_at is null`），預設 `--dry-run`（同時支援顯式 `--dry-run` 與 `--write`）；題目四段詳解部分編輯時與原題分段合併再重組、驗證重讀一致後寫回 `01_exam_papers`／`02_chaptered` 與比較表 JSON 並填入 `applied_at`；表尚未建立時輸出清楚錯誤
- `database/scripts/sync_all.py`：移除 `questions` 與 `tables_` 的 `protect_columns`（不再看 `edited_fields`，一律以本地來源檔為準）
- `scripts/supabase-usage-audit.mjs`：確認 `content_edits` 歸類在管理類（`ADMIN_TABLES`），並從 `--strict` 白名單移除 `src/lib/actions.ts` 的 `updateQuestion`／`updateTable`
- `docs/specs/s1-baseline/report-P2.md`：本回報文件

## 2. 驗收結果

> **正式庫狀態確認**：本包未套用 `0019_content_edits.sql` 到正式庫、未部署、未 push。所有資料庫測試均於單一交易內執行並 `ROLLBACK`，結束後確認 `to_regclass('public.content_edits') = None`。

### 2.1 `0019_content_edits.sql`＋`test_0019_content_edits.sql` 正式庫交易內測試（最後 `ROLLBACK`）

在單一 Postgres 交易（`autocommit = False`）內先執行 `0019_content_edits.sql` DDL、接著執行 `test_0019_content_edits.sql`，最後 `ROLLBACK` 並驗證表不存在：

```text
NOTICE:  policy "admin can read content edits" for relation "content_edits" does not exist, skipping
NOTICE:  policy "admin can insert content edits" for relation "content_edits" does not exist, skipping
NOTICE:  policy "admin can update content edits" for relation "content_edits" does not exist, skipping
NOTICE:  policy "admin can delete content edits" for relation "content_edits" does not exist, skipping
NOTICE:  PASS 1: admin insert & select pending question edit (id=1)
NOTICE:  PASS 2: admin update & merge fields ({"stem": "更新後題幹", "answer": "B"})
NOTICE:  PASS 3: duplicate pending edit blocked by partial unique index (SQLSTATE 23505)
NOTICE:  PASS 4: after applied_at set, new pending edit allowed (q=3, table=4)
NOTICE:  PASS 5: invalid kind rejected by CHECK (SQLSTATE 23514)
NOTICE:  PASS 6: non-object fields rejected by CHECK (SQLSTATE 23514)
NOTICE:  PASS 7: spoofed user_id blocked by RLS (SQLSTATE 42501)
NOTICE:  PASS 8: non-admin cannot read content_edits (count = 0)
NOTICE:  PASS 9: non-admin blocked from inserting content_edits by RLS (SQLSTATE 42501)
NOTICE:  PASS 10: non-admin cannot update or delete content_edits (0 rows affected)
NOTICE:  PASS 11: anon blocked from reading content_edits (SQLSTATE 42501)
NOTICE:  PASS 12: anon blocked from inserting content_edits by RLS (SQLSTATE 42501)
NOTICE:  PASS 13: admin can delete content_edits row (affected = 1)
NOTICE:  ALL 13 TESTS PASSED — rolling back transaction
After ROLLBACK, to_regclass(public.content_edits) = None
```

- **結果**：**13/13 全部通過**，交易回滾後正式庫完全未更動。

### 2.2 `updateQuestion`／`updateTable` 與 `devOverlaySource` 整合測試（本機）

以真實 `public/content-data/` 靜態檔搭配 mock Supabase 測試 `src/lib/actions.ts` 與 `src/lib/content/content-edits.ts`：

```text
PASS A: 0019 未套用時，updateQuestion/updateTable 回傳「待套用修改表尚未建立」、不寫 log，且 devOverlaySource 畫面不壞
PASS B: updateQuestion 新增與同 target 合併 fields（新值覆蓋舊值）＋ admin_edit_log 正常
PASS C: devOverlaySource 只查本頁用到的 ID、正確疊加修改且不污染 staticSource
PASS D: updateTable 新增／合併／devOverlaySource 疊加皆通過
PASS E: 非管理者呼叫 updateQuestion 被擋下（not_admin）
ALL TS/INTEGRATION TESTS PASSED (refreshCalls=4)
```

- **結果**：**5/5 全部通過**。確認：
  1. 0019 尚未套用前，dev mode 讀頁會自動退回靜態內容不壞畫面；呼叫 `updateQuestion`／`updateTable` 回傳 `{ ok: false, reason: "待套用修改表尚未建立" }` 且不寫入 `admin_edit_log`
  2. 同一 target 第二次修改會更新既有未套用列並合併 `fields`（新值覆蓋舊值、保留先改過的其他欄位），且 `admin_edit_log` 兩次都正確記錄 `before`／`after`
  3. `devOverlaySource` 只查該次呼叫實際用到的 ID（`where applied_at is null`），疊加後帶入 `edited_fields` 與 `edited_at`（讓 `QuestionCard`、`QuestionEditForm`、`TableEditForm` 的 `key={table.edited_at ?? "orig"}` 與手改標示維持正常），且不污染 `staticSource` 快取物件

### 2.3 端到端鏈路驗證（交易內＋暫存目錄；實機瀏覽器待 0019 套用後驗）

1. **交易內＋暫存目錄實測通過**：
   在單一 Postgres 交易（最後 `ROLLBACK`）與暫存目錄複本內，針對真實題目 `114-3_FA_001`（含 01 與 02 跨章共 3 份）與真實比較表 `tbl_CNS_Antiepileptic_Drugs` 跑完整段流程：
   - 模擬寫入並合併 `content_edits`（改 `stem` 與四段詳解中的單一欄 `key_point`，及比較表 `title`）
   - 執行 `pull_web_edits` 預設 `--dry-run`：列出待套用修改，確認不寫檔、`applied_at` 仍為 `NULL`
   - 執行 `pull_web_edits --write`：寫回暫存 `01_exam_papers` 與 `02_chaptered` 共 3 份檔案及暫存比較表 JSON，重讀解析 100% 相符且未改動的 `correct_reason`／`wrong_options_reason` 完整保留，兩筆 `content_edits` 的 `applied_at` 均已填入時間戳（`2026-12-05T10:15:37.967625+00:00`）；再次預覽顯示 0 筆待套用
   - 於同一交易內以無 `protect_columns` 的 `upsert` 同步（刻意先塞舊 `edited_fields` 驗證不再略過覆寫）→ 執行 `export_static_content` 匯出至暫存目錄 → 驗證匯出的 `papers/114-3_FA.json`、`chapters/386.json`、`tables.json` 皆已包含新內容
   - `ROLLBACK` 後確認 `to_regclass('public.content_edits') = None`、`questions` 原文未變、暫存目錄已刪除
2. **正式庫尚未套用 0019 時的 `pull_web_edits.py --dry-run` CLI 實測**：
   ```text
   錯誤：content_edits 資料表尚未建立（請先套用 database/migrations/0019_content_edits.sql）
   exit=1
   ```
3. **待 0019 套用後由 Opus 驗**：
   因本包不套用 `0019_content_edits.sql` 到正式庫，且本機沒有站長帳號的 Google OAuth 瀏覽器 session，規格中的**實機瀏覽器端到端驗收**（「網頁登入 dev mode 改一題 → 管理者畫面立刻顯示新內容 → `pull_web_edits.py --write` 寫回分章題本 → `sync_all.py`＋重新匯出後靜態檔有新內容 → `applied_at` 有值」）**待 0019 套用後由 Opus 驗**。

### 2.4 備份 Worker 與還原腳本相容性確認

逐欄核對 `0019_content_edits.sql` 與 P4 的備份／還原設定，完全相符（無需修改備份 Worker）：

| 項目 | `0019_content_edits.sql` | `workers/backup/src/backup.ts` | `database/scripts/restore_user_backup.py` | 結果 |
|---|---|---|---|---|
| 表名 | `content_edits` | `name: "content_edits"`（L38） | `"content_edits"`（L67） | 相符 |
| 主鍵／排序 | `id bigserial primary key` | `order: "id.asc"`（L38） | `pk=("id",), serial_col="id"`（L67） | 相符 |
| JSONB 欄 | `fields jsonb not null` | `select=*` 整列輸出 | `json_cols=("fields",)`（L67） | 相符 |
| 使用者外鍵欄 | `user_id uuid not null references auth.users(id)` | `select=*` 整列輸出 | 預設 `user_col="user_id"`（L52） | 相符 |

### 2.5 靜態檢查與回歸驗證

| 項目 | 指令 | 結果 |
|---|---|---|
| TypeScript | `npx next typegen && npx tsc --noEmit` | **通過**（exit 0，0 錯誤） |
| ESLint | `pnpm lint` | **無新增問題**（僅既有的 `ViewerProvider.tsx:45` 1 錯誤、`scripts/table-merge.mjs:34` 1 警告） |
| 嚴格護欄 | `node scripts/supabase-usage-audit.mjs --strict` | **通過**（exit 0；內容表白名單只剩 `supabase-source.ts` 32 處，`content_edits` 4 處歸類在「3. 管理（admin）」） |
| P1 回歸驗證 | `node scripts/verify-static-content.mjs --quick` | **通過**（exit 0；資料層 32 函式 122/122 組通過、頁面 HTML 10/10 頁 0 差異） |
| Python 語法 | `python -m py_compile database/scripts/pull_web_edits.py database/scripts/sync_all.py` | **通過**（exit 0） |
| 環境清理 | 確認無殘留 dev server、`rm -rf rnhighpass-quiz-s1/.next` | **已完成** |

## 3. 數字

- **`supabase-usage-audit.mjs` 呼叫統計（P1 → P2）**：
  - 總呼叫數：`74` 處（橫跨 `9` 個檔案）
  - 內容表（`content`）：`36` → **`32`** 處（`src/lib/actions.ts` 的 4 處 `questions`／`tables_` 讀寫已全數移除，僅剩 `src/lib/content/supabase-source.ts` 作為 D4 退路，待 P3 移除）
  - 個人資料（`user`）：`30` 處（無變動）
  - 管理（`admin`）：`8` → **`12`** 處（新增 `content_edits` 4 處：`actions.ts` 3 處、`content-edits.ts` 1 處）
- **靜態檔**：本包未改動 `public/content-data/`（維持 P1 的 301 檔、57.12 MB，單檔最大 `meta.json` 0.66 MB）
- **資料庫**：正式庫未套用 migration，空間無變動；上線前查 `questions` 與 `tables_` 目前皆有 `0` 筆未拉回的 `edited_fields`

## 4. 跟本規格不同的地方與原因

1. **`content_edits` 額外增加 `idx_content_edits_one_pending_per_target` 部分唯一索引與 `jsonb_typeof(fields) = 'object'` CHECK**：保留規格要求的 `idx_content_edits_pending_target (target_id) where applied_at is null`，另加 `(kind, target_id) where applied_at is null` 唯一索引，從資料庫層保證同一題／同一表不會因併發編輯產生兩筆未套用紀錄；`applied_at` 填上後仍可正常開啟下一輪編輯。
2. **合併既有待套用修改時一併刷新 `created_at` 與 `user_id`**：規格的 schema 不含 `updated_at` 欄位；合併時更新 `created_at = now()`，可讓 `src/app/(site)/tables/[tableId]/page.tsx` 的 `<TableEditForm key={table.edited_at ?? "orig"} />` 在同一張表連續編輯多次時自動重掛載並載入最新內容，也讓 `pull_web_edits.py` 印出的「最後修改時間」準確反映最後一次編輯。
3. **0019 套用前的優雅降級**：`loadPendingEditsFromSupabase` 遇到 `42P01`／`PGRST205`（缺表）時會記住本請求缺表狀態並退回空 Map，確保管理者在 0019 套用前開 dev mode 瀏覽各頁完全不壞；只有在按下儲存改題／改表時，由 action 回傳「`待套用修改表尚未建立`」。
4. **`pull_web_edits.py` 同時支援 `--dry-run`（預設）與 `--write`**：並區分「本地檔案已與 `content_edits` 一致」與「在本地來源檔完全找不到該題號」，後者會列為失敗且不填入 `applied_at`，避免誤標遺失修改。

## 5. 不確定、需要 Opus 決定的事

1. **0019 套用與實機驗收順序**：
   - 先合併 P2 到 `main` 並部署（部署後到套用 0019 之間的空窗期，dev mode 瀏覽正常、改題會提示「`待套用修改表尚未建立`」不會壞畫面）
   - 在正式 Supabase 套用 `database/migrations/0019_content_edits.sql`
   - 依規格由 Opus 執行實機瀏覽器端到端驗收：開 dev mode 改一題 → 管理者畫面立刻顯示新內容（非管理者／無痕視窗看不到）→ 執行 `pull_web_edits.py --dry-run` 與 `--write` → 確認分章題本更新且 `content_edits.applied_at` 有值 → 跑 `sync_all.py` 與 `./database/scripts/export_all_static.sh` → 確認靜態檔出現新內容
2. **`questions.edited_fields`／`tables_.edited_fields` 舊欄位**：目前正式庫兩表 `edited_fields` 非空筆數皆為 `0`。本包先不動這兩欄（待 P3 `0020_slim_content.sql` 瘦身時一併清理），請確認是否照此安排。
