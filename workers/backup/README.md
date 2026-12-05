# 每日使用者資料備份 Worker（`rnhighpass-backup`）

獨立的 Cloudflare Worker，與主站（`rnhighpass-quiz`）完全分開部署與管理：主站部署出錯不會影響每日備份。

## 架構與設定總覽

| 項目 | 設定值 | 說明 |
|---|---|---|
| Worker 名稱 | `rnhighpass-backup` | 關閉 `workers_dev` 與 `preview_urls`，不對外開公開網址 |
| 排程（Cron） | `0 18 * * *` | 每天 18:00 UTC ＝ 台北時間 02:00 |
| R2 Binding 名稱 | `BACKUP_BUCKET` | 綁定私有 R2 bucket `rnhighpass-backup`（不與下載檔混放） |
| 非機密變數（`vars`） | `SUPABASE_URL` | 寫在 `wrangler.jsonc`（`https://pmeiwcksmjjnihyvuqqt.supabase.co`） |
| 機密金鑰（Secret） | `SUPABASE_SERVICE_KEY` | Supabase `service_role` key，**由使用者手動設定，絕不進 git** |
| 輸出路徑 | `backup/YYYY-MM-DD.ndjson.gz` | 日期為台北時間（UTC+8） |
| 失敗標記 | `backup/FAILED-YYYY-MM-DD.txt` | 僅含去敏後的階段與錯誤碼（不含金鑰、JWT、email、UUID），同時輸出 `console.error` |
| 保留期限 | 30 天 | 透過 R2 生命週期規則自動刪除 `backup/` 下超過 30 天的物件 |

### 備份內容與格式

- **第一行（meta）**：`{"type":"meta","version":1,"date":"YYYY-MM-DD","generated_at":"...","counts":{...},"skipped":[...]}`
- **其餘每行**：`{"table":"<表名>","row":{...}}`
- **帳號清單（`auth_users`）**：透過 Supabase Auth Admin API（`/auth/v1/admin/users`）分頁讀出，只保留 `id`、`email`、`created_at`、`last_sign_in_at`、`provider`、`providers`（不含密碼雜湊或權杖）。
- **資料表清單（`src/backup.ts` 的 `BACKUP_TABLES` 常數）**：每頁 1,000 列、依主鍵遞增排序分頁讀取，確保不漏列、不重複：
  - `user_paper_state`、`user_activity`、`user_favorites`、`user_knowledge_favorites`、`user_table_favorites`、`user_last_visit`、`error_reports`、`admins`、`admin_edit_log`
  - 預先納入尚未套用 migration 的 `user_plans`（D 線 0018）與 `content_edits`（P2 0019）；表尚未建立（HTTP `404`／`PGRST205`）時會記進 `meta.skipped` 並繼續，不會造成整份備份失敗。

---

## 首次建立與部署步驟（由 Opus／使用者執行）

以下指令均在 `workers/backup/` 目錄下執行（需先確認已 `wrangler login` 且切換至正確的 Node 22 環境）：

```bash
cd workers/backup
pnpm install
```

### 1. 建立私有 R2 bucket

```bash
npx wrangler r2 bucket create rnhighpass-backup
```

> 確認 Cloudflare Dashboard › R2 › `rnhighpass-backup` 的 **Public Development URL** 與 **Custom Domains** 皆維持關閉（備份檔含使用者 email，必須保持完全私有）。

### 2. 設定 30 天自動刪除生命週期規則

```bash
npx wrangler r2 bucket lifecycle add rnhighpass-backup expire-30d "backup/" --expire-days 30
```

確認規則已生效：

```bash
npx wrangler r2 bucket lifecycle list rnhighpass-backup
```

預期會看到規則 `expire-30d`、prefix `backup/`、30 天後過期刪除（同時涵蓋 `.ndjson.gz` 與 `FAILED-*.txt`）。

### 3. 部署 Worker 並設定 Secret

> 注意：`wrangler secret put` 需掛在已存在的 Worker 上；先執行一次部署建立 Worker，或用 `wrangler versions secret` 預先設定後再部署。

```bash
# 部署 Worker（建立 cron trigger 與 R2 binding）
pnpm deploy

# 以互動方式貼上 Supabase secret key（sb_secret_…，或舊版 service_role）（不要把金鑰寫在指令參數或檔案裡）
npx wrangler secret put SUPABASE_SERVICE_KEY
```

### 4. 確認排程與觀測紀錄

1. 至 Cloudflare Dashboard › Workers & Pages › `rnhighpass-backup` › **Triggers** 確認 Cron Trigger `0 18 * * *` 已啟用。
2. 隔日台北時間 02:05 後（或手動觸發後），於 **Logs** 確認出現 `backup_succeeded` 結構化紀錄，並用以下指令確認 R2 物件已建立：

```bash
# 以當天台北日期測試下載檔案頭
DATE=$(TZ=Asia/Taipei date +%Y-%m-%d)
npx wrangler r2 object get "rnhighpass-backup/backup/${DATE}.ndjson.gz" --remote --file "/tmp/backup-${DATE}.ndjson.gz"
gzip -dc "/tmp/backup-${DATE}.ndjson.gz" | head -n 1
rm -f "/tmp/backup-${DATE}.ndjson.gz"
```

---

## 本機驗收（`wrangler dev --test-scheduled`）

本機模擬 R2 與排程，讀取正式 Supabase 時需暫時建立 `workers/backup/.dev.vars`（已列入 `.gitignore`，**絕對不要 commit**）：

```bash
cd workers/backup
pnpm install

# 1. 建立本機暫時金鑰檔（勿進 git）
cat > .dev.vars <<'EOF'
SUPABASE_SERVICE_KEY=<貼上 Supabase secret key（sb_secret_…，或舊版 service_role）>
EOF

# 2. 啟動本機 Worker（開啟 --test-scheduled）
pnpm dev
```

開另一個終端機觸發一次排程並取出本機模擬 R2 中的備份檔：

```bash
cd workers/backup
DATE=$(TZ=Asia/Taipei date +%Y-%m-%d)

# 觸發 cron
curl -i "http://127.0.0.1:8787/__scheduled?cron=0+18+*+*+*"

# 從本機模擬 R2 下載產生的備份檔
npx wrangler r2 object get "rnhighpass-backup/backup/${DATE}.ndjson.gz" --local --file "/tmp/backup-${DATE}.ndjson.gz"

# 檢視第一行 meta
gzip -dc "/tmp/backup-${DATE}.ndjson.gz" | head -n 1

# 用還原腳本 dry-run 驗證列數（回到專案根目錄）
cd ../..
/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/database/.venv/bin/python \
  database/scripts/restore_user_backup.py --date "${DATE}" --file "/tmp/backup-${DATE}.ndjson.gz"
```

驗收完畢後，請關閉 `wrangler dev` 並清除暫存與本機金鑰檔：

```bash
rm -f "/tmp/backup-${DATE}.ndjson.gz"
rm -rf workers/backup/.dev.vars workers/backup/.wrangler
```

---

## 下載與還原流程

還原腳本位於 `database/scripts/restore_user_backup.py`，透過 `database/.env` 的 `SUPABASE_DB_URL` 連線 Postgres。

### 1. 從 R2 下載指定日期備份檔

```bash
cd workers/backup
npx wrangler r2 object get "rnhighpass-backup/backup/2026-12-05.ndjson.gz" \
  --remote \
  --file "/tmp/backup-2026-12-05.ndjson.gz"
```

### 2. Dry-run 預覽（預設模式，不寫入資料庫）

```bash
# 全庫預覽（檢視 meta 與每張表會寫回幾列）
python database/scripts/restore_user_backup.py \
  --date 2026-12-05 \
  --file /tmp/backup-2026-12-05.ndjson.gz

# 單一使用者預覽
python database/scripts/restore_user_backup.py \
  --date 2026-12-05 \
  --file /tmp/backup-2026-12-05.ndjson.gz \
  --user <user-uuid>

# 若想同時對照目前資料庫的列數，可加 --compare-db（唯讀）
python database/scripts/restore_user_backup.py \
  --date 2026-12-05 \
  --file /tmp/backup-2026-12-05.ndjson.gz \
  --compare-db
```

### 3. 實際寫回（`--write`）

確認 dry-run 筆數無誤後，加上 `--write` 才會執行寫入。整段會在**單一交易**中依各表主鍵做 `ON CONFLICT DO UPDATE`（upsert），並重設 `bigserial` 序號（`error_reports`、`admin_edit_log`、`content_edits`）；任何一步失敗都會整批 rollback：

```bash
# 還原單一使用者
python database/scripts/restore_user_backup.py \
  --date 2026-12-05 \
  --file /tmp/backup-2026-12-05.ndjson.gz \
  --user <user-uuid> \
  --write
```

> **重要提醒**：
> 1. `auth_users` 記錄的是帳號對照資訊，不會自動寫入 `auth.users`。若是同一 Supabase 專案局部還原，帳號本來就存在可直接寫回；若是整個專案毀損重建，須先依 `auth_users` 清單透過 Supabase Auth Admin API 重建帳號（或對應新的 `user_id`）後再還原個人資料表。
> 2. 還原完成後，請立即刪除本機暫存檔（`rm -f /tmp/backup-*.ndjson.gz`），避免內含使用者 email 的備份檔留在本機磁碟。
