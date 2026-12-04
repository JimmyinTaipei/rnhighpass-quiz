# S1 回報：P0 盤點與量測基準

> 分支：`s1-static-content`（worktree：`../rnhighpass-quiz-s1`，基準 commit：`8b40a5a`）
> 日期：2026-12-04

## 1. 改了哪些檔

- `scripts/supabase-usage-audit.mjs`：新增 Supabase `.from()`／`.rpc()` 盤點與 `--strict` 護欄腳本（TypeScript AST 解析、三類歸類、白名單檢查）
- `docs/specs/s1-baseline/audit-before.txt`：保存現況（P1 改動前）的完整盤點輸出作為基準
- `docs/specs/s1-baseline/supabase-egress-2026-12-04.png`：Supabase 後台 Egress 用量基準截圖（P0 第 1 點）
- `docs/specs/s1-baseline/supabase-db-size-2026-12-04.png`：Supabase 後台 Database & Storage Size 基準截圖（P0 第 1 點）
- `docs/specs/s1-baseline/report-P0.md`：本回報文件

（另已於 `../rnhighpass-quiz-s1` 建立 `.env.local` 與 `database/.env` 符號連結，兩者均在 `.gitignore` 內、未提交。）

## 2. 驗收結果

| 項目 | 指令 | 結果摘要 |
|---|---|---|
| 盤點輸出 | `node scripts/supabase-usage-audit.mjs > docs/specs/s1-baseline/audit-before.txt` | **通過**（exit 0）。掃出共 **76 處**呼叫、橫跨 **6 個檔案**：內容表 15 項 42 處、個人資料表／函式 9 項 26 處、管理 7 項 8 處、未分類 0 處；與 `grep -rnE "from\s*\(\|rpc\s*\(" src/` 逐筆核對 100% 吻合（已正確排除 4 處 `Array.from`） |
| 嚴格護欄 | `node scripts/supabase-usage-audit.mjs --strict` | **預期失敗**（exit 1，尚未進 P1）。白名單內允許 4 處（`src/lib/actions.ts` 的 `updateQuestion` ×2、`updateTable` ×2），報出 **38 處**違規（`src/lib/data.ts` 35 處、`src/lib/mock-exam/data.ts` 3 處） |
| Lint | `pnpm lint` | **新檔無問題**。`scripts/supabase-usage-audit.mjs` 0 錯誤、0 警告；僅有原本既有的 `src/components/viewer/ViewerProvider.tsx` 1 錯誤與 `scripts/table-merge.mjs` 1 警告 |
| TypeScript | `npx next typegen && npx tsc --noEmit` | **通過**（exit 0） |
| Supabase 後台截圖（P0 第 1 點） | 使用者截圖存檔 | **完成**：已存為 `supabase-egress-2026-12-04.png`（本計費期 12/02–12/04 已用 **0.22 GB**／免費 5 GB，12/04 單日約 180+ MB）與 `supabase-db-size-2026-12-04.png`（`rnhighpass-quiz` 目前 **134.73 MB**／免費 0.5 GB，Storage 0.00 GB） |

## 3. 數字

### 3.1 `src/` Supabase 呼叫基準（P0）

| 類別 | 項數（表／函式） | 呼叫處數 | 涵蓋檔案 |
|---|---:|---:|---|
| 內容表（`content`） | 15 | 42 | `src/lib/data.ts`（35）、`src/lib/actions.ts`（4，管理編輯白名單）、`src/lib/mock-exam/data.ts`（3） |
| 個人資料表／函式（`user`） | 9 | 26 | `src/lib/actions.ts`（17）、`src/lib/data.ts`（7）、`src/lib/last-visit.ts`（1）、`src/lib/last-visit-actions.ts`（1） |
| 管理（`admin`） | 7 | 8 | `src/lib/data.ts`（5）、`src/lib/actions.ts`（2）、`src/lib/auth.ts`（1） |
| **合計** | **31** | **76** | **6 個檔案**（其中 P1 需遷移的內容表呼叫為 **38 處**） |

### 3.2 Supabase 資料庫與流量現況（2026-12-04）

- **Supabase 後台基準（截圖紀錄）**：
  - **Egress**：本計費期（12/02–12/04）已用 **0.22 GB**／免費額度 5 GB（12/03 約 35 MB、12/04 單日約 180+ MB）
  - **Database size（後台回報）**：**134.73 MB**／免費額度 0.5 GB（Storage Size 0.00 GB）
- **Postgres 唯讀查詢（`pg_database_size`／`pg_total_relation_size`，未寫入）**：
  - **資料庫總大小**：**120 MB**（126,162,611 bytes）
- **內容表合計約 110 MB**：`questions` 60 MB（9,210 題）、`card_bullets` 17 MB（7,573 列）、`concepts` 7,792 kB（10,411 列）、`concept_questions` 6,640 kB（18,783 列）、`question_tags` 4,944 kB（17,164 列）、`knowledge_cards` 2,296 kB（1,778 列）、`topics` 2,256 kB（2,847 列）、`question_chapters` 2,048 kB（13,322 列）、`tables_` 1,496 kB（384 列）、`concept_nodes` 1,312 kB（1,778 列）、`question_tables` 864 kB（3,019 列）、`images` 472 kB（185 列）、`textbook_refs` 392 kB（766 列）、`chapters` 184 kB（162 列）、`exam_groups` 64 kB（5 列）、`subjects` 64 kB（11 列）
- **個人資料與管理表合計不到 1 MB**：`user_answers` 80 kB（43 列）、`error_reports` 64 kB（1 列）、`sync_runs` 64 kB（30 列）、`user_activity` 64 kB（1 列）、`user_favorites` 48 kB（0 列）、`user_knowledge_favorites` 48 kB（0 列）、`user_table_favorites` 48 kB（0 列）、`admins` 32 kB（1 列）、`user_paper_state` 32 kB（26 列）、`admin_edit_log` 24 kB（0 列）；`user_last_visit` 尚未套用建表
- **靜態檔總大小、最大單檔、章節頁回應時間與 Worker CPU**：本包為 P0 基準盤點，尚未匯出靜態檔（將於 P1 實測回報）

## 4. 跟本規格不同的地方與原因

1. **三類分類補齊資料庫實際存在的表與 RPC**：
   - 個人資料類別補入 `rpc("record_answers")`（migration 0016，`src/lib/actions.ts:63`），因它寫入學生作答狀態至 `user_paper_state` 與 `user_activity`
   - 內容表類別補入 `concepts`、`concept_questions`、`concept_nodes`（migration 0001 的舊概念索引表、P3 待刪），防止日後誤用漏檢
   - 管理類別補入 `content_edits`（P2 預告表）與 `sync_runs`（migration 0001）
2. **`--strict` 一併擋下「未分類」與「動態表名／函式名」呼叫**：避免日後新增內容表或以變數呼叫 `.from(name)` 時默默繞過檢查
3. **管理功能白名單限縮到「檔案＋表＋函式」**：`src/lib/actions.ts` 只放行 `updateQuestion` 存取 `questions` 與 `updateTable` 存取 `tables_`，避免同檔內一般學生 action 誤查內容表被白名單放過
4. **使用 TypeScript AST 解析代替正規式**：直接排除註解、字串字面值、`Array.from`／`Buffer.from` 等內建呼叫，並支援多行呼叫、泛型語法與輸出所屬函式名稱

## 5. 不確定、需要 Opus 決定的事

1. **分類與嚴格規則確認**：將 `rpc("record_answers")` 歸入個人資料類，以及 `--strict` 將未分類表／動態呼叫視為違規（exit 1），是否符合期待？
2. **P1 前置觀察**：
   - `src/lib/data.ts` 中的 `searchContent`（4 處內容表查詢）與 `searchQuestionsByRef`（2 處內容表查詢）在整個 `src/` 確實已無任何呼叫端，P1 將依規格刪除
   - 順帶注意到 `src/lib/actions.ts` 的 `deleteMyData` 目前沒有刪 `user_table_favorites`（屬個人資料，依規格「不動個人資料表讀寫」原則 S1 不動它，僅在此備註）
