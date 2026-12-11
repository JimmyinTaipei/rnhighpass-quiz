# 規格 S1：題目內容靜態化（方案三）

> 建立：2026-12-04（Opus 規劃、審核）｜實作：Antigravity Neon（high／extra high）
> 背景與為什麼這樣做：[database-guide.md](../docs-2026-12/database-guide.md) 第七到十一節（給使用者看的白話版）
> 總規劃：[launch-plan.md](../launch-plan.md)（工作包 S1）
> 本文件寫給實作的模型：照第五節的工作包順序做，每包做完照第七節回報，**等 Opus 審過才做下一包**

## 一、目標與不做的事

**目標**：網站讀題目、章節、標籤、比較表、考點筆記時，不再向 Supabase 讀，改讀建置時輸出的靜態 JSON。Supabase 只剩登入、個人資料、管理用的小表

| 指標 | 現在 | 完成後 |
|---|---|---|
| Supabase 資料庫 | 121 MB | 30 MB 以下（P3 之後） |
| 開一次章節頁的 Supabase 流量 | 整章題目全文，約 200–300 KB | 只有個人資料，幾 KB |
| 3,000 人考季的 Supabase 流量 | 估 20 GB 以上／月（免費 5 GB） | 估約 3 GB／月 |

**不做**：

1. 不改任何畫面、網址、作答流程。學生看到的必須和現在逐字相同
2. 不動個人資料表（`user_*`、`error_reports`）的格式與讀寫方式
3. 不動登入（仍用 Supabase 的 Google 登入）
4. 不開 Cloudflare D1（第八節，之後才做）
5. 不部署、不在正式 Supabase 套用 migration、不 push。這些由 Opus 審過後執行

## 二、已確定的設計決定

| # | 決定 | 理由 |
|---|---|---|
| D1 | 靜態檔放 `public/content-data/`，伺服器端用 `ASSETS` binding 讀，本機讀磁碟 | 和知識庫一樣（`src/lib/knowledge/data-files.ts`），已在線上驗證過 |
| D2 | 靜態檔公開可下載，不放 R2 | `public/search-data/q-*.json` 已經公開了完整題目、答案與詳解，不會多暴露任何東西 |
| D3 | 同一題存兩份：依考卷（`papers/`）與依章節（`chapters/`） | 章節頁一次讀一個檔；錯題本、複習用題號查時讀考卷檔。靜態檔不算容量，重複約 40 MB 不花錢 |
| D4 | 環境變數 `CONTENT_SOURCE=static｜supabase`，預設 `static` | 出問題時改設定重新部署就回到讀 Supabase，不用退程式；P3 刪表後移除 |
| D5 | 管理者開著 dev mode 時，資料層照舊讀 Supabase | 網頁改題後馬上看得到；只有管理者用，流量可忽略。P2 再改成讀「待套用修改」 |
| D6 | P1 的匯出從 Supabase 讀；P3 才改成直接從分章題本讀 | P1 輸出的內容保證和現在線上一模一樣，差異只會來自程式，好查 |
| D7 | 匯出的 JSON 必須是穩定的（鍵排序、陣列順序固定、內容沒變就逐位元相同） | 這些檔會 commit；內容沒改就不能產生 diff |
| D8 | Supabase 的 `questions`、`chapters`、`topics`、`subjects`、`tables_` 刪到只剩 ID 與關聯欄，**不整張刪** | `record_answers` 要檢查題號存在、管理統計要 join 章節、收藏與回報有外鍵到 `questions`、`tables_` |

## 三、工作環境（重要）

Codex 正在同一個 repo 的 `main` 做 C2 表格合併，會一直 commit。為了不互相干擾：

```bash
cd /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz
git worktree add ../rnhighpass-quiz-s1 -b s1-static-content main
cd ../rnhighpass-quiz-s1
# 沒進 git 的設定檔用連結
ln -s /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/.env.local .env.local
ln -s /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/database/.env database/.env
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
pnpm install --frozen-lockfile
PY=/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/database/.venv/bin/python
```

1. 所有工作都在 `s1-static-content` 分支、`../rnhighpass-quiz-s1` 目錄
2. 每包開始前 `git rebase main`，衝突以 main 為準再把自己的改動補回
3. 本機測試用 `pnpm dev`（port 3000 若被占用就用 `-p 3100`），不要關掉別人開著的 dev server
4. `database/scripts/lib/db.py` 從 `database/.env` 讀 `SUPABASE_DB_URL`；只**讀**正式資料庫，任何寫入都要在交易裡做完就 rollback

## 四、靜態檔格式

全部放 `public/content-data/`，由 `database/scripts/export_static_content.py` 產生並 commit

| 檔案 | 內容 | 取代的查詢 |
|---|---|---|
| `meta.json` | `subjects`、`chapters`、`exam_groups`、`exam_papers`、`topics`（只放 id、chapter_id、parent_topic_id、編號、標題、排序）、各種題數（`chapter_question_counts`、`chapter_card_counts`、`table_chapter_counts` 三個 view 的結果）、梯次清單 | `getSubjects`、`getSubject`、`getChapters`、`getAllChapters`、`getChapter`、`getTopics`、`getTopicLinks`、`getTopicChapterMap`、題數類函式、`getExamSittings`、`getChapterTreeNodes` |
| `papers/<考卷>.json` | 這份考卷每一題的完整資料：`questions` 的全部欄位（和 `select("*")` 回傳的鍵完全相同）＋ `tags`、`chapters`（question_chapters）、`table_ids`、`images` | `getQuestionsByIds`、`getQuestionMetaByIds`、`getQuestionsForScope`（題號由 `quiz-index.json` 篩出後讀這裡） |
| `chapters/<chapter_id>.json` | 該章的 topics 樹、主章題目完整資料（同上格式、依現在的排序）、考點筆記（`knowledge_cards`＋`card_bullets`） | `getQuestionsByTopicIds`、`getQuestionRefsByTopicIds`、`getCardsByChapter`、`getTagsForQuestions`、`getOtherChaptersForQuestions` |
| `tables.json` | 384 張比較表全部欄位＋每張表的題號清單 | `getTable`、`getAllTables`、`getQuestionsForTable`、`getTablesForQuestions` |
| `tags.json` | 疾病標籤 → 題號清單、標籤樣本 | `getDiseaseTagSample`、`getQuestionsByDiseaseTag`、`getDiseaseTagsForQuestions` |
| `version.json` | 匯出時間、各檔雜湊、題數總計 | 驗證與除錯 |

規則：

1. 「考卷」＝題號最後一個 `_` 之前的部分（`105-1_FA_073` → `105-1_FA`），和 `user_paper_state.paper` 同一套
2. 單一檔案不超過 5 MB；超過就回報（可能要把章節檔再切）
3. 欄位值與型別必須和 Supabase 回傳的一樣（日期是同樣的字串、null 就是 null），頁面程式才不用改

## 五、工作包

### P0　盤點與量測基準（約 0.5 天）

1. **使用者做**（Opus 會提醒）：Supabase 後台 › Reports › 看最近 7 天的 Egress 與 Database size，截圖存 `docs/archive/specs-2026-12/s1-baseline/`
2. 寫 `scripts/supabase-usage-audit.mjs`：掃 `src/` 所有 `.from("…")`、`.rpc("…")`，輸出「表／函式 → 檔案:行號」，並把表分成三類：
   1. 內容表：`questions`、`chapters`、`topics`、`subjects`、`exam_groups`、`question_tags`、`question_chapters`、`question_tables`、`tables_`、`images`、`knowledge_cards`、`card_bullets`、`textbook_refs`、`exam_papers`、三個題數 view
   2. 個人資料表：`user_*`、`error_reports`
   3. 管理：`admins`、`admin_edit_log`、`admin_*` 函式
3. 加 `--strict`：內容表只允許出現在 `src/lib/content/supabase-source.ts`（P1 新增）與白名單裡的管理功能檔；違反就結束碼 1。P1 完成時要通過
4. 交付：腳本、`docs/archive/specs-2026-12/s1-baseline/audit-before.txt`（現況輸出）

### P1　題目讀靜態檔（約 2–3 天，最大的一包）

1. **匯出**：新增 `database/scripts/export_static_content.py`，從 Supabase 讀出第四節的所有檔案。查詢寫法照 `src/lib/data.ts` 現有的函式（排序、篩選條件都要一樣）
2. **讀取層**：
   1. 把 `src/lib/knowledge/data-files.ts` 的讀檔邏輯抽成通用的 `readPublicData(base, rel)`，知識庫改用它（行為不變）
   2. 新增 `src/lib/content/`：
      1. `static-source.ts`：讀第四節的檔案，同一請求內用 React `cache()` 去重
      2. `supabase-source.ts`：把 `data.ts` 現在的 Supabase 查詢原封不動搬過來
      3. `index.ts`：依 D4、D5 選來源
   3. `src/lib/data.ts` 的內容類函式**保留名稱、參數、回傳型別**，內部改成呼叫 `src/lib/content`。頁面與元件不用改
   4. `src/lib/mock-exam/data.ts`、`src/app/(site)/api/tables/[tableId]/route.ts`、列印頁一併改
   5. `searchContent`、`searchQuestionsByRef` 若已經沒有任何地方呼叫就刪掉（先確認）
3. **建置時預先產生的頁**（`/learn/[slug]`、`/tables/knowledge/[tableId]`）：建置時也改讀靜態檔，建置不再需要連 Supabase 讀內容
4. **流程**：
   1. 新增 `database/scripts/export_all_static.sh`：依序跑 `export_quiz_index.py`、`export_search_index.py`、`export_mock_papers.py`、`export_static_content.py`
   2. 更新 `docs/archive/docs-2026-12/new-sitting-import.md` 與 `sync_all.py` 結尾的提示：同步完要跑這支、再部署
5. **驗證腳本** `scripts/verify-static-content.mjs`（P1 驗收的核心）：
   1. 資料相等：對 Supabase 逐一呼叫 `supabase-source` 與 `static-source` 的每個函式，比對結果完全相同。範圍：全部題目（依考卷）、全部章節、全部比較表、全部疾病標籤、30 組隨機的 `getQuestionsForScope` 條件
   2. 頁面相同：同一份程式開兩個 dev server（`CONTENT_SOURCE=supabase` 與 `static`），抓下列頁面，去掉 nonce、時間戳後比對 HTML 文字：首頁、科目頁 ×3、章節頁 ×10（含題數最多的 3 章）、章節做題頁 ×3、`/tables` 與比較表頁 ×5、疾病標籤頁 ×3、知識頁 ×5、列印頁 ×2、`/quiz` 設定頁。需要登入的頁用未登入狀態比
   3. 輸出 `docs/archive/specs-2026-12/s1-baseline/verify-p1.txt`
6. **效能**：用 `pnpm cf:preview` 量章節頁（題數最多的 3 章）的回應時間，和 P0 前的線上比，不能慢超過 30%；記下 Worker CPU 時間
7. 驗收：
   1. `verify-static-content.mjs` 全部相同
   2. `supabase-usage-audit.mjs --strict` 通過
   3. `pnpm lint`（`ViewerProvider.tsx` 那一個是舊的，不算）、`npx tsc --noEmit`、`node scripts/build-knowledge.mjs` 通過
   4. 靜態檔總大小、最大單檔大小寫進回報

### P4　每日備份（約 1 天，可以和 P1 並行，排在 P2 之前）

1. 新的獨立 Worker `workers/backup/`（不放進網站的 Worker，網站部署出錯不會影響備份）：
   1. 排程每天 18:00 UTC（台北 02:00）
   2. 用 Supabase REST（service role key，設成 Worker secret `SUPABASE_SERVICE_KEY`，**金鑰由使用者自己貼**）分頁讀出：`user_paper_state`、`user_activity`、`user_favorites`、`user_knowledge_favorites`、`user_table_favorites`、`user_last_visit`、`error_reports`、`admins`、`admin_edit_log`（P2 之後加 `content_edits`）
   3. 帳號清單：用 Auth Admin API 讀出每位使用者的 `id`、`email`、`created_at`、`last_sign_in_at`、登入方式（沒有這份，個人資料在專案毀損後對不回人）
   4. 寫成 `backup/YYYY-MM-DD.ndjson.gz` 放進新的私有 R2 bucket `rnhighpass-backup`（**不和多保命的下載檔混放**）；R2 生命週期規則 30 天後自動刪
   5. 失敗時寫進 Worker log，並寫一個 `backup/FAILED-YYYY-MM-DD.txt`
   6. 寫法可參考 `/Users/jimmy/Projects/postmed-qbank/worker/` 的每日備份（那邊是 D1 → R2）
2. 還原腳本 `database/scripts/restore_user_backup.py --date YYYY-MM-DD [--user <uuid>] [--dry-run]`：預設 dry-run，只列出會寫回幾列
3. 驗收：
   1. `wrangler dev --test-scheduled` 觸發一次，產生的檔案用還原腳本 dry-run 讀得回來，列數和資料庫一致
   2. **還原演練**：在交易裡刪掉測試帳號的資料、用還原腳本寫回、比對相同、rollback
   3. 容量：每份壓縮檔大小（現在幾 KB；估 3,000 人約 10–30 MB），30 份的總量寫進回報
4. 建立 bucket、設 secret、部署這個 Worker 由 Opus／使用者做；實作只寫程式與步驟（`workers/backup/README.md`）

### P2　後台改題走「待套用修改」（約 1 天，發布後做也可以）

1. 新 migration `0019_content_edits.sql`：
   ```sql
   create table content_edits (
     id bigserial primary key,
     kind text not null check (kind in ('question', 'table')),
     target_id text not null,
     fields jsonb not null,          -- 只放改過的欄位與新值
     user_id uuid not null references auth.users on delete cascade,
     created_at timestamptz not null default now(),
     applied_at timestamptz          -- pull_web_edits 寫回分章題本後填
   );
   create index on content_edits (target_id) where applied_at is null;
   ```
   RLS：只有 `admins` 能讀寫。用 0016 的方式寫 rollback 交易測試（管理者能寫、一般使用者讀寫都被擋）
2. `src/lib/actions.ts` 改題、改比較表的 action 改成寫 `content_edits`（同一題多次修改就合併成一筆未套用的）；`admin_edit_log` 照寫
3. 資料層：dev mode 下讀靜態檔後，再套上該題未套用的修改（D5 改成這個做法，不再讀 Supabase 的題目全文）
4. `database/scripts/pull_web_edits.py` 改讀 `content_edits`，寫回分章題本後填 `applied_at`；`sync_all.py` 不再看 `edited_fields`
5. 驗收：網頁改一題 → 畫面立刻顯示新內容（只有管理者）→ `pull_web_edits.py --write` 寫回分章題本 → 重新匯出後靜態檔有新內容 → 該筆 `applied_at` 有值。整段在本機與交易裡做，正式資料庫只在 Opus 審過後套 migration

### P3　縮小 Supabase（約 1 天；P1 上線穩定一週後才做）

1. `export_static_content.py` 加 `--from-source`：改用 `database/scripts/lib/parse_*.py` 直接從分章題本產生，不連資料庫
2. 比對：`--from-source` 的輸出和 P1（從 Supabase）的輸出逐檔相同。不同的地方要逐條列出原因；只接受「Supabase 有未拉回的網頁修改」這一種差異，其他都要修到相同
3. 新 migration `0020_slim_content.sql`：
   1. `questions` 只留 `id`、`exam_group_id`、`primary_chapter_id`、`topic_id`（和 `record_answers`、管理統計、外鍵要用的欄），刪掉題幹、選項、詳解等文字欄與全文搜尋索引
   2. 刪 `concepts`、`concept_questions`、`concept_nodes`、`knowledge_cards`、`card_bullets`、`question_tags`、`question_chapters`、`question_tables`、`images`、`textbook_refs`
   3. `tables_` 只留 `id`、`subject_id`（回報的外鍵要用）
   4. 先寫一份 `0020_slim_content_down.sql`：重建欄位與表，跑一次 `sync_all.py` 就能完整回來
   5. 檢查：0016 的函式、管理統計函式、view 在刪欄後都還能跑（交易內測試）
4. `sync_all.py` 只同步瘦身後的欄與表；`export_static_content.py` 預設改成 `--from-source`
5. 移除 `CONTENT_SOURCE`、`supabase-source.ts`（D4 的退路到這裡結束）
6. 驗收：資料庫 30 MB 以下；`verify-static-content.mjs` 改成比對 P1 的存檔輸出，全部相同；`supabase-usage-audit.mjs --strict` 的白名單只剩管理功能

## 六、排程

| 時間 | 工作包 | 誰 |
|---|---|---|
| 12 月上旬 | P0、P1、P4 | Neon 實作 → Opus 審 → Opus 部署 |
| 12 月中 | P1 上線後觀察一週流量 | 使用者看 Supabase 後台 |
| 12 月下旬或發布後 | P2、P3 | 同上 |

P1、P4 上線就拿到九成的效果（流量）；P2、P3 是把 Supabase 空間收回來，不急

## 七、每包的回報與審核

每包做完，在 `docs/archive/specs-2026-12/s1-baseline/report-P<n>.md` 寫（中文）：

1. 改了哪些檔（一行一個，附一句為什麼）
2. 驗收結果：每一項的指令與輸出摘要（失敗的照實寫）
3. 數字：靜態檔總大小、最大單檔、章節頁回應時間與 CPU、資料庫大小（看是哪一包）
4. 跟本規格不同的地方與原因
5. 不確定、需要 Opus 決定的事

然後 commit 到 `s1-static-content` 分支（訊息寫 `S1 P<n>：…`），**停下來等審核**。Opus 審過後合併到 main、部署

## 八、之後才做：D1（畫線、筆記）

不在本規格範圍。要做時另寫規格，原則已定：資料放 Cloudflare D1（和後醫題庫共用帳號的 5 GB，後醫上限 1 GB）、登入仍用 Supabase、Worker 驗 Supabase 的登入憑證後才讀寫、每人有上限（[supabase-budget](../docs-2026-12/supabase-budget.md) 第三、四節）

## 九、容量（3,000 位使用者）

| 項目 | 估計 | 上限 | 結論 |
|---|---|---|---|
| 靜態檔 | 約 40–80 MB（兩份題目＋表格＋meta） | 不算容量；單檔 25 MB、檔數 10 萬 | 沒問題 |
| Worker CPU | 章節頁解析 1–3 MB JSON 約 10–30 ms；考季每月約 2,000 萬 ms | Workers Paid 每月含 3,000 萬 ms | 沒問題；6,000 人時超出部分約 US$0.3 |
| Supabase 流量 | 只剩個人資料，考季約 3 GB／月 | 5 GB | 可以；6,000 人考季要 Pro（已規劃） |
| Supabase 資料庫 | P3 後約 25 MB＋個人資料 | 500 MB | 6,000 人一般情況約 385 MB |
| R2 備份 | 30 份，估 3,000 人時合計不到 1 GB | R2 全帳號免費 10 GB（現在已用約 2 GB） | 沒問題 |
| git | 題目改動只影響有改的檔；新梯次約多 1–2 MB | — | 匯出要穩定（D7），不然每次重匯都是整包 diff |

## 十、風險與退回

| 風險 | 預防 | 退回 |
|---|---|---|
| 靜態檔和線上內容不一致 | P1 驗證腳本逐函式、逐頁比對 | 設 `CONTENT_SOURCE=supabase` 重新部署 |
| 改了題目忘記重新匯出 | `export_all_static.sh` 寫進同步流程；`version.json` 記題數，建置時和 `quiz-index.json` 對不上就失敗 | 重新匯出、部署 |
| Worker 讀大檔太慢 | P1 量測；單檔 5 MB 上限 | 章節檔再切小 |
| P3 刪錯欄 | down migration；刪之前交易內測過所有函式 | 套 down migration、跑 `sync_all.py` |
| 備份含 email 外流 | 私有 bucket、沒有公開網址、只有備份 Worker 有寫入權 | — |
