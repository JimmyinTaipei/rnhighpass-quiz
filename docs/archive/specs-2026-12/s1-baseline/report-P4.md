# S1 回報：P4 每日使用者資料備份

> 分支：`s1-static-content`（worktree：`../rnhighpass-quiz-s1`，已先 `git rebase main` 至 `c6042ab`）
> 日期：2026-12-05

## 1. 改了哪些檔

- `workers/backup/wrangler.jsonc`：新增獨立備份 Worker（`rnhighpass-backup`）設定，排程 `0 18 * * *`（台北 02:00）、R2 binding `BACKUP_BUCKET` → `rnhighpass-backup`、`vars.SUPABASE_URL`、`secrets.required` 宣告 `SUPABASE_SERVICE_KEY`、關閉 `workers_dev` 與 `preview_urls`、開啟 Workers Logs 與 Traces
- `workers/backup/package.json`：獨立 Worker 的套件與腳本定義（`dev`、`types`、`typecheck`、`deploy`），與主站完全解耦
- `workers/backup/pnpm-workspace.yaml`、`workers/backup/pnpm-lock.yaml`：讓 `workers/backup/` 維持獨立 lockfile 與依賴安裝，不污染根目錄 `pnpm-lock.yaml`
- `workers/backup/tsconfig.json`、`workers/backup/worker-configuration.d.ts`：獨立 TypeScript 嚴格設定與 `wrangler types` 自動產生的型別定義
- `workers/backup/.gitignore`：忽略 `.dev.vars`、`.dev.vars.*`、`.wrangler/`、`node_modules/`、`*.tsbuildinfo`
- `workers/backup/src/backup.ts`：實作每日備份核心邏輯——`BACKUP_TABLES` 表清單常數（含 9 張現有表＋預先納入的 `user_plans` 與 `content_edits`）、PostgREST 每頁 1,000 列主鍵遞增分頁、表不存在（`404`／`PGRST205`）記錄略過並繼續、Auth Admin API 分頁讀取帳號清單（僅保留 `id`、`email`、`created_at`、`last_sign_in_at`、`provider`、`providers`）、串流 gzip 壓縮並於第一行寫入 `meta`、失敗時清除金鑰與個資後寫入 `backup/FAILED-YYYY-MM-DD.txt` 並 `console.error`
- `workers/backup/src/index.ts`：Worker 入口，僅實作 `scheduled` handler（不開公開 `fetch` 端點）
- `workers/backup/README.md`：完整操作手冊，涵蓋建立私有 bucket、設定 30 天生命週期（`wrangler r2 bucket lifecycle add`）、部署、設定 `SUPABASE_SERVICE_KEY` secret、本機 `wrangler dev --test-scheduled` 驗收，以及下載與還原流程
- `database/scripts/restore_user_backup.py`：還原腳本（`--date YYYY-MM-DD [--file ...] [--user <uuid>] [--dry-run | --write] [--compare-db] [--from-r2 | --local-r2]`），預設 dry-run 只印預覽與列數核對；`--write` 於單一交易內依各表主鍵做 `ON CONFLICT DO UPDATE`（upsert）並重設 `bigserial` 序號
- `.gitignore`：補上 `.dev.vars`、`.dev.vars.*` 與 `workers/*/node_modules/`，防止金鑰與獨立 Worker 依賴誤進 git
- `tsconfig.json`、`eslint.config.mjs`：將獨立的 `workers/` 排除於主站 Next.js 型別檢查與 ESLint 範圍之外（由 `workers/backup` 自身 `pnpm typecheck` 檢查）
- `docs/specs/s1-baseline/report-P4.md`：本回報文件

## 2. 驗收結果

> **重要說明（正式 Supabase 金鑰連線）**：本實作未接觸亦未要求 `SUPABASE_SERVICE_KEY`。本機所有 Worker 排程、R2 讀寫、分頁、略過缺表、失敗標記與還原演練皆已完成實測；**正式 Supabase REST（`https://pmeiwcksmjjnihyvuqqt.supabase.co`）搭配真實 `SUPABASE_SERVICE_KEY` 的端到端連線，待使用者貼金鑰後由 Opus 驗**（步驟見 `workers/backup/README.md`「本機驗收」一節）。

### 2.1 `workers/backup` 型別與打包檢查

```bash
cd workers/backup
pnpm install && pnpm types && pnpm typecheck && npx wrangler deploy --dry-run
```

- **結果**：**通過**（exit 0）
  - `wrangler types` 正確產生 `BACKUP_BUCKET: R2Bucket`、`SUPABASE_URL`、`SUPABASE_SERVICE_KEY: string`
  - `tsc --noEmit` 0 錯誤
  - `wrangler deploy --dry-run` 打包大小 **13.54 KiB / gzip 4.01 KiB**（零第三方 runtime 依賴）

### 2.2 `wrangler dev --test-scheduled` 端到端流程＋還原腳本 dry-run

- **作法**：於本機 `127.0.0.1` 啟動符合 PostgREST 與 Supabase Auth Admin API 規格的 mock server（資料即時唯讀自正式資料庫查詢，並對 `user_last_visit`、`user_plans`、`content_edits` 回傳 `404`＋`PGRST205`），搭配暫時 `.dev.vars` 假金鑰執行 `wrangler dev --test-scheduled --local`，呼叫 `/__scheduled?cron=0+18+*+*+*` 寫入本機模擬 R2，再以 `wrangler r2 object get ... --local` 取出驗證
- **結果**：**通過**
  - `/__scheduled` 回應 `200`，Worker 紀錄 `backup_succeeded`
  - 產生 `backup/2026-12-05.ndjson.gz`，`gzip -t` 通過（確認 RFC 1952 concatenated gzip stream 完全相容標準 `gzip` 與 Python `gzip.open`）
  - 第一行 `meta`：`version=1`、`date="2026-12-05"`、`skipped=["user_last_visit","user_plans","content_edits"]`
  - 執行 `python database/scripts/restore_user_backup.py --date 2026-12-05 --file <檔> --compare-db`（dry-run）：所有資料表列數與正式資料庫 **100% 一致**（0 差異）：
    - `auth_users`：備份 1 ／ 資料庫 1（標示為帳號對照清單、不寫入 public 表）
    - `admins`：1 ／ 1（OK）
    - `user_paper_state`：26 ／ 26（OK）
    - `user_activity`：1 ／ 1（OK）
    - `user_favorites`：0 ／ 0（OK）
    - `user_knowledge_favorites`：0 ／ 0（OK）
    - `user_table_favorites`：0 ／ 0（OK）
    - `error_reports`：1 ／ 1（OK）
    - `admin_edit_log`：0 ／ 0（OK）
    - `user_last_visit`、`user_plans`、`content_edits`：皆標示 `MISSING` / `OK`（備份時表不存在，已略過）

### 2.3 正式庫交易內還原演練（`DELETE` → 寫回 → 比對 → 冪等重寫 → `ROLLBACK`）

- **作法**：在單一 Postgres 交易（`autocommit=False`）內，針對測試帳號逐表拍下完整欄位快照 → 刪除該帳號在全部 8 張現有表的所有列並確認歸零 → 以 `restore_user_backup.load_backup_file(..., user_id=...)` 與 `restore_into_cursor()` 寫回 → 逐列逐欄比對快照 → 再重跑一次 `restore_into_cursor()` 驗證 `ON CONFLICT DO UPDATE` 冪等性 → 檢查 `error_reports_id_seq` 序號同步 → 執行 `ROLLBACK` 並驗證資料庫原狀不變
- **結果**：**通過**
  - 刪除前與第一次還原後完全一致：`admins: 1`、`user_paper_state: 26`、`user_activity: 1`、`error_reports: 1`，其餘 4 張表皆 `0`
  - 第二次重複 upsert 結果完全一致（冪等通過）
  - `error_reports_id_seq` 同步為 `last_value=3, is_called=true`（與 `max(id)=3` 一致）
  - `ROLLBACK` 後重新查詢確認正式庫完全未受影響

### 2.4 分頁與失敗處理驗證（Mock）

- **跨頁分頁測試**：mock 模擬 `user_paper_state` **2,500 列**（3 頁：`offset=0, 1000, 2000`）與 `auth_users` **1,250 筆**（2 頁：`page=1, 2`）
  - **結果**：**通過**——完整讀回 2,500 筆不重複主鍵與 1,250 筆不重複帳號，0 漏列、0 重複
- **失敗處理與去敏測試**：mock 對 `error_reports` 回傳 HTTP 500（`code=XX000`），回應內故意夾帶假 JWT、假 `SUPABASE_SERVICE_KEY`、假 email 與假 UUID
  - **結果**：**通過**——Worker 輸出 `backup_failed` 至 `console.error`，並於本機 R2 寫入 `backup/FAILED-2026-12-05.txt`：
    ```text
    backup_failed
    date: 2026-12-05
    timestamp_utc: 2026-12-05T09:24:58.521Z
    stage: table:error_reports
    error: Supabase REST HTTP 500 (code=XX000)
    ```
  - 確認 `FAILED-2026-12-05.txt` 與 Worker log 均**不含任何金鑰、JWT、email 或 UUID**

### 2.5 根專案與 `.gitignore` 檢查

| 項目 | 指令 | 結果 |
|---|---|---|
| 根專案 TypeScript | `npx next typegen && npx tsc --noEmit`（測完已刪 `.next`） | **通過**（exit 0） |
| 嚴格護欄 | `node scripts/supabase-usage-audit.mjs --strict` | **通過**（exit 0） |
| 根專案 ESLint | `pnpm lint` | **無新增問題**（僅既有的 `ViewerProvider.tsx` 1 錯誤、`scripts/table-merge.mjs` 1 警告） |
| `.gitignore` 驗證 | `git check-ignore -v .dev.vars workers/backup/.dev.vars workers/backup/.dev.vars.local workers/backup/.wrangler workers/backup/node_modules` | **全部命中忽略規則** |
| Python 語法 | `python -m py_compile database/scripts/restore_user_backup.py` | **通過** |

## 3. 數字（容量實測與 3,000 人估計）

| 情境 | 單份未壓縮 | 單份 `.ndjson.gz` | 保留 30 份合計 | 佔 R2 免費 10 GB 比例 |
|---|---:|---:|---:|---:|
| **現況實測**（1 位使用者：26 卷、1 activity、1 report、1 admin） | 6.36 KB（6,508 B） | **1.13 KB（1,155 B）** | **33.8 KB** | < 0.001% |
| **現況線性 × 3,000 人**（每人約 26 卷、輕量作答） | ~19.1 MB | ~3.3 MB | ~99 MB | ~1.0% |
| **3,000 人考季典型**（每人 30 卷 × 30 題、120 天 activity、25 題目收藏、10 知識收藏、5 表格收藏、1 目標計畫＋帳號清單） | ~100.8 MB | **~11.65 MB** | **~350 MB（0.34 GB）** | ~3.4% |
| **3,000 人重度考季**（每人 80 卷 × 60 題、300 天 activity、80 題目收藏、30 知識收藏、15 表格收藏＋帳號清單） | ~437.2 MB | **~54.16 MB** | **~1.59 GB** | ~15.9% |

- **記憶體與 R2 容量結論**：
  - 由於 Worker 採**邊讀邊串流 gzip 壓縮**（不把未壓縮全文留在記憶體），即使 3,000 人考季未壓縮達 ~100 MB、重度情境達 ~437 MB，Worker 記憶體僅需暫存壓縮後的 ~11.7 MB～54.2 MB chunks，都在 Workers 128 MB 記憶體上限內。
  - 30 天合計容量約 0.34 GB（重度情境 1.59 GB），加上帳號現有已用約 2 GB，仍遠低於 R2 免費額度 10 GB。

## 4. 跟本規格不同的地方與原因

1. **`BACKUP_TABLES` 預先納入 `user_plans`（D 線 0018）與 `content_edits`（P2 0019）**：搭配 `404`／`PGRST205` 自動略過機制，目前正式庫還沒建這兩張表時會記在 `meta.skipped` 並正常完成備份；之後套用 0018／0019 migration 時會自動納入備份，不必再重新部署 Worker。
2. **串流 gzip＋RFC 1952 前置 `meta` member**：規格要求第一行放含各表列數的 `meta`，但若要等所有表讀完才壓縮，3,000 人規模下未壓縮字串會逼近 Workers 128 MB 記憶體上限。改為先邊讀邊串流壓縮資料列，全部讀完後將 `meta` 單獨壓成前置 gzip member 串接輸出——這符合 RFC 1952 標準，實測 macOS `gzip -t`、`gzip -dc` 與 Python `gzip.open()` 皆透明解壓為單一 NDJSON（第 1 行即 `meta`）。
3. **還原腳本補充功能**：除支援規格與交辦的 `--date YYYY-MM-DD [--file ...] [--user <uuid>] [--dry-run | --write]` 外，額外支援 `--compare-db`（唯讀對照資料庫列數）、`--tables`（局部還原）與 `--from-r2`／`--local-r2`（自動呼叫 `wrangler r2 object get` 至暫存目錄並於結束後刪除），同時在寫回 `error_reports`、`admin_edit_log`、`content_edits` 後自動重設 `bigserial` sequence，避免還原後新寫入撞主鍵。

## 5. 不確定、需要 Opus 決定的事

1. **首次建置與正式連線驗收**：依要求本包未建立 R2 bucket、未設 secret、未部署、未 push。請 Opus 審過後依 `workers/backup/README.md` 執行：
   - `wrangler r2 bucket create rnhighpass-backup`
   - `wrangler r2 bucket lifecycle add rnhighpass-backup expire-30d "backup/" --expire-days 30`
   - 待使用者貼上 `SUPABASE_SERVICE_KEY` 後，於本機 `wrangler dev --test-scheduled` 對正式 Supabase 實測一次，再執行 `pnpm deploy` 與 `wrangler secret put SUPABASE_SERVICE_KEY`。
2. **`wrangler secret put` 與首次 `deploy` 順序**：`wrangler.jsonc` 宣告了 `secrets.required: ["SUPABASE_SERVICE_KEY"]`（供 `wrangler types` 與本機 dev 檢查用）。首次部署若尚未建立 Worker，先 `pnpm deploy` 再立即執行 `npx wrangler secret put SUPABASE_SERVICE_KEY`（cron 要到台北 02:00 才觸發，且即使誤觸發也只會寫 `FAILED` 檔不影響主站）；或者使用 `wrangler versions upload` + `wrangler versions secret put` 先掛好 secret 再發布。
3. **`error_reports` 的 24 小時 20 筆限流 trigger**：`0011_reports.sql` 的 `trg_report_rate_limit` 為 `BEFORE INSERT` trigger。一般還原不會觸發，但若災難還原遇到同一使用者 24 小時內恰好累積 ≥ 20 筆回報，該表 `upsert` 會被 trigger 擋下（單一交易會整批 rollback）；目前維持不繞過 trigger（因為 Supabase 的 `postgres` 角色無 superuser 權限設 `session_replication_role`），若未來需要可再調整。
