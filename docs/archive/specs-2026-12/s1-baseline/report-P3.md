# S1 回報：P3 離線來源匯出、縮小 Supabase（`0020_slim_content.sql`）與移除 `CONTENT_SOURCE`

> 分支：`s1-static-content`（worktree：`../rnhighpass-quiz-s1`，已先 `git rebase main` 至 `4a4fc41`）
> 日期：2026-12-05
> 備註：本包未套用 `0020_slim_content.sql` 到正式庫、未部署、未 push，亦未覆寫已 commit 的 P1 `public/content-data/`（待 Opus 審核下方差異表後於上線步驟統一重匯）。

## 1. 改了哪些檔

- `database/scripts/lib/collation.py`：新增與 Supabase Linux Postgres `en_US.UTF-8`（ICU/CLDR）完全一致的排序鍵（macOS 走系統內建 `/usr/lib/libicucore.dylib`，零外部相依；Linux 走 `en_US.UTF-8` locale），讓離線匯出的題目、比較表、筆記卡與標籤順序與 P1 逐字對齊
- `database/scripts/lib/id_allocator.py`：新增 `chapters.id`／`topics.id` 穩定配號器（從已 commit 的 `public/content-data/meta.json` 保留既有 ID 325..486 與 5695..8541，新章節／小節統一由 `max + 1` 確定配號），供 `export_static_content.py --from-source` 與 `sync_all.py` 共用
- `database/scripts/export_static_content.py`：新增 `--from-source` 並設為預設（直接用 `lib/parse_*.py` 從「多保命護理分章」產生，完全不連資料庫、不載入 `psycopg2`）；保留 `--from-supabase` 作為過渡期備援（預定發布後一週移除）；新增 `--out-dir` 與 `--id-map-from` 供離線驗證比對
- `database/scripts/export_all_static.sh`：調整順序為先執行 `export_static_content.py`（預設 `--from-source` 離線匯出 `public/content-data/`），再執行 `export_quiz_index.py`、`export_search_index.py`、`export_mock_papers.py`（全程零資料庫查詢）
- `database/scripts/export_quiz_index.py`：改讀 `public/content-data/`（離線），避免 `0020` 刪除 `questions.exam_sitting`／`is_makeup` 後無法執行
- `database/scripts/export_search_index.py`：改讀 `public/content-data/`（離線），避免 `0020` 刪除題幹、詳解、筆記卡、比較表內容與 `table_chapter_counts` 後掛掉
- `database/scripts/export_mock_papers.py`：改讀 `public/content-data/papers/*.json`（離線），避免 `0020` 刪除題幹與 `images` 表後掛掉；同步圖片時保留既有其他年份圖片（不誤刪主站歷年模擬考所需的附圖）
- `database/scripts/resolve_knowledge_questions.py`：改讀 `public/content-data/papers/*.json`（離線以 Python regex 取代 Postgres `~*`，避免 `0020` 刪除 `question_tags` 與題幹後掛掉；全量 3,158 欄位驗證 0 差異）
- `scripts/section-questions/export_questions.py`：改讀 `public/content-data/papers/*.json`（離線），避免 `0020` 刪除題幹／選項／考點後掛掉
- `database/migrations/0020_slim_content.sql`：改寫 `exam_papers` view（由 `questions.id` 與 `exam_group_id` 推導）、明確刪除依賴待刪表的 `chapter_card_counts` 與 `table_chapter_counts`、刪除 10 張舊內容表、將 `questions` 瘦身至 4 欄並移除 `edited_fields`／`edited_at`／trigram 索引／舊 UPDATE policy 與 GRANT、將 `tables_` 瘦身至 2 欄並移除 `edited_fields`／`edited_at`／舊 UPDATE policy 與 GRANT，最後以 `CLUSTER` 在交易內立即回收磁碟與 TOAST 空間
- `database/migrations/0020_slim_content_down.sql`：完整還原 0020 刪除的 18 個 `questions` 欄、7 個 `tables_` 欄（以暫時 DEFAULT 再 DROP DEFAULT 處理非空既有列）、10 張內容表、所有索引（含 4 個 `pg_trgm` GIN 索引）、RLS、欄位 UPDATE GRANT 與 3 個 view；套用後執行 `sync_all.py --full` 即可完整回補資料
- `database/migrations/test_0020_slim_content.sql`：新增 `BEGIN ... ROLLBACK` 交易內測試，驗證瘦身結構、存活 view（`chapter_question_counts` 與改寫後的 `exam_papers`）、`record_answers`（照 0016 測法）、全部 5 支 `admin_*` 統計函式、非管理者權限阻擋、直接 UPDATE `questions`／`tables_` 被收回，以及所有外鍵（`user_favorites`、`error_reports`、`user_answers`、`questions`、`tables_`）正向插入刪除與 23503 阻擋
- `database/scripts/sync_all.py`：預設改為精簡模式，只同步瘦身後的 6 張表（`subjects`、`exam_groups`、`chapters`、`topics`、`questions` 4 欄、`tables_` 2 欄）與 `sync_runs`，並於 0020 尚未套用時自動阻擋提示；另提供 `--full` 旗標供套用 `0020_slim_content_down.sql` 後一鍵完整回補
- `src/lib/content/supabase-source.ts`：**刪除**（移除 D4 退路，網站程式不再含任何內容表 Supabase 查詢）
- `src/lib/content/index.ts`：移除 `CONTENT_SOURCE` 環境變數讀取與 `supabaseSource` 切換；保留 `staticSource`（一般請求與建置期）與 `devOverlaySource`（管理者 dev mode 讀靜態檔疊加 `content_edits`）
- `src/lib/content/static-source.ts`：抽出 `createStaticSource(reader)` factory（`staticSource` 預設值與 React `cache()` 行為完全不變），讓離線驗證腳本可直接對任意靜態目錄執行全部 32 個 `ContentSource` 函式
- `src/lib/data.ts`：更新內容查詢區塊註解（移除過時的 D4／Supabase 退路說明）
- `scripts/supabase-usage-audit.mjs`：清空 `CONTENT_ALLOWLIST`（移除 `supabase-source.ts`），`--strict` 正式鎖死 `src/` 不可再出現任何內容表查詢
- `scripts/verify-static-content.mjs`：改寫為全離線驗證（移除 `supabase-source.ts` 與 `CONTENT_SOURCE`）：驗證 `public/content-data/version.json` 300 檔雜湊與 `quiz-index.json` 同步、執行全部 32 個 `ContentSource` 函式＋跨檔一致＋`devOverlaySource` 透傳、啟動純靜態 `next dev` 驗證頁面渲染與 `/api/tables/`，並提供 `--compare-source` 執行離線 `--from-source` 逐檔與 D7 穩定性比對
- `docs/archive/docs-2026-12/new-sitting-import.md`：更新第 0、5 步為 P3 全離線匯出與精簡同步流程，並寫入 S1 P3（`0020_slim_content.sql`）首次上線順序與退回方式
- `docs/specs/s1-baseline/report-P3.md`：本回報文件

---

## 2. 驗收結果

### 2.1 `export_static_content.py --from-source` 與 P1 `public/content-data/` 逐檔比對

1. **離線與 D7 穩定性驗證**：
   - 指令：`SUPABASE_DB_URL="" "$PY" database/scripts/export_static_content.py --from-source --out-dir <tmp1>` 連跑兩次（完全不連資料庫）
   - 結果：**通過**。輸出 301 個檔案（`papers/` 135、`chapters/` 162、根目錄 4），總大小 **57.09 MB**（59,863,390 bytes），最大單檔 `meta.json` 671.0 KB（0.66 MB）；兩次輸出 300/300 資料檔 **0 bytes 差異**。
   - 過渡期備援 `--from-supabase` 亦已實測與現存 P1 `public/content-data/` 300/300 檔 **0 bytes 差異**。
2. **正式庫未拉回修改確認**：
   - 查詢正式庫：`questions` 與 `tables_` 的 `edited_fields` 非空或 `edited_at IS NOT NULL` 筆數皆為 **`0`**；`content_edits` 尚未套用（0019 待窗口）。
3. **逐檔／逐欄比對結果（`--from-source` vs 現存 P1 `public/content-data/`）**：
   - **完全無差異項目**：
     - `meta.json`：**100% 逐位元相同（0 bytes diff）**（所有 11 科、162 章 ID 325..486、5 考科、135 考卷、2,847 主題 ID 5695..8541、三個題數計數與梯次清單全同）
     - 全部 **9,210 題 × 22 個 `questions` 欄位**（含題幹、四選項、答案、四段詳解、ref、null、型別與排序）：**0 差異**
     - 全部 **1,778 張考點筆記卡與 7,573 條條目**（內容與排序）：**0 差異**
     - 全部 **185 筆圖片中繼資料**（`filename`、`question_id`、`option_letter`、`caption`、`image_type`、`source_kind`、`storage_path` 與排序）：**0 差異**
     - 全部 **17,164 筆題目標籤集合**、`tags.by_tag_order`（1,155 疾病標籤排序）、`tags.sample`（前 1,000 列樣本統計）、全部 1,155 個疾病標籤的題號集合：**0 差異**
     - 全部 **3,019 筆 `question_tables` 關聯**與 **379 / 384 張比較表**：**0 差異**
   - **差異清單與原因（共 4 類，皆已查明來源）**：

| # | 差異類型 | 影響範圍 | 原因與說明 |
|---|---|---|---|
| 1 | **`question_chapters` 13 筆舊列** | 13 題的 `chapters` 陣列（P1 合計 13,322 列 vs 分章題本 13,309 列） | 舊 `sync_all.py` 只做 `ON CONFLICT DO UPDATE` 未刪除已從分章題本移除的 `xchap`，導致這 13 筆舊跨章關聯殘留在 Supabase；**詳見下表，請 Opus 確認以分章題本為準** |
| 2 | **5 張比較表內文更新** | `tables.json` 中 5 張表（其餘 379 張逐位元相同） | 「多保命護理分章」repo 在 P1 匯出（`2026-12-04 23:22`）與最近一次 `sync_all.py`（`2026-12-04 22:51`）之後，於 `2026-12-05 20:22:33 +0800` 新增 commit `205c311`（「QA：比較表內文題號改顯示寫法」），將 5 張表內文中的內部題號（如 `110-2_OP_010`）改為顯示寫法（`110-2-產兒-10`）：`tbl_blood_transfusion_reactions`、`tbl_patho_cardiomyopathy_types`、`tbl_OP_prenatal_exercises`、`tbl_obstetrics_oogenesis_meiosis`、`tbl_peds_developmental_hospital_stress`（`205c311` 之前的 `ac00b93` 與 P1 `tables.json` 逐位元 0 差異） |
| 3 | **Postgres 內部 `bigserial` 代理鍵** | `papers/*.json` 與 `chapters/*.json` 內 `tags[].id`（P1 `16156..466140` → 來源 `1..17164`）與 `images[].id`（P1 `86..270` → 來源 `1..185`） | `question_tags` 與 `images` 在 0020 刪除後已無 Postgres sequence；前端畫面與 API 皆不使用這兩個內部流水號，改由離線匯出依確定順序配發 `1..N` |
| 4 | **Postgres 非確定物理順序** | (a) 單題內 `tags`／`tags.by_question` 順序（2,824 題）；(b) `tags.by_tag[tag]` 內題號順序（655 個標籤，其中 9 個 >60 題標籤會影響 `getQuestionsByDiseaseTag(tag, 60)` 擷取前 60 題的集合） | (a) 舊 `sync_all.py` 用 Python `set()` 寫入 `question_tags`，導致各題標籤 `id` 順序為隨機 hash 序，離線版改為依分章題本出現順序去重；(b) P1 的 `tags.by_tag` 依 Postgres heap `ctid` 物理位置排序，離線版改為依題號 `en_US` 順序確定排列（1,155 個標籤的完整題號集合 100% 相同；影響 >60 題截斷的 9 個標籤為：`失智症`、`思覺失調症`、`憂鬱症`、`燒傷`、`疼痛`、`癌症`、`糖尿病`、`雙相情緒障礙症`、`高血壓`） |

   - **13 筆 Supabase `question_chapters` 殘留舊列完整清單（待 Opus 確認以分章題本為準）**：

| # | 題號 | Supabase 多出來的章節 ID | 多出來的章節名稱 | 分章題本現行章節（`chap`／`xchap`） |
|---:|---|---:|---|---|
| 1 | `106-1_FA_040` | `413` | 內外-Ch03癌症護理 | 基護-Ch10生命徵象、基護-Ch11冷熱療法 |
| 2 | `106-1_PC_010` | `418` | 內外-Ch08內分泌系統疾病 | 精神-Ch12其他精神科疾病的護理、藥理-Ch13毒理學、成癮藥物與生物製劑 |
| 3 | `106-1_PC_028` | `467` | 精神-Ch09焦慮障礙、強迫症和創傷及壓力相關障礙病人的護理 | 精神-Ch12、藥理-Ch04、藥理-Ch13 |
| 4 | `106-2_MS_074` | `413` | 內外-Ch03癌症護理 | 內外-Ch06急重症與疼痛護理、藥理-Ch01、藥理-Ch13 |
| 5 | `107-1_PC_058` | `446` | 兒科-Ch06瀕死兒童之護理 | 社區-Ch14傳染病防治與護理、兒科-Ch07兒童傳染病、微免-Ch12RNA病毒 |
| 6 | `107-2_OP_077` | `418` | 內外-Ch08內分泌系統疾病 | 兒科-Ch12兒童泌尿生殖系統疾病、藥理-Ch07、內外-Ch04 |
| 7 | `109-1_MS_075` | `413` | 內外-Ch03癌症護理 | 內外-Ch06急重症與疼痛護理、微免-Ch09厭氧菌、內外-Ch05傳染病 |
| 8 | `109-2_MS_079` | `413` | 內外-Ch03癌症護理 | 內外-Ch06急重症與疼痛護理、藥理-Ch02、藥理-Ch13 |
| 9 | `112-1_MS_046` | `395` | 基護-Ch11冷熱療法 | 內外-Ch12皮膚疾病、基護-Ch07舒適的需要 |
| 10 | `112-2_BM_016` | `413` | 內外-Ch03癌症護理 | 生解-Ch07血液、心血管與淋巴系統、病理-Ch03、病理-Ch05 |
| 11 | `113-1_MS_048` | `413` | 內外-Ch03癌症護理 | 內外-Ch06急重症與疼痛護理、社區-Ch15、微免-Ch07 |
| 12 | `113-2_MS_050` | `413` | 內外-Ch03癌症護理 | 內外-Ch06急重症與疼痛護理、微免-Ch09、社區-Ch15 |
| 13 | `115-1_PC_043` | `446` | 兒科-Ch06瀕死兒童之護理 | 社區-Ch07婦幼衛生、藥理-Ch11、病理-Ch06、兒科-Ch10 |

### 2.2 其他靜態匯出腳本離線化驗證（避免 `0020` 後 `export_all_static.sh` 與知識庫腳本失效）

盤點全 repo 呼叫 `get_connection()` 的腳本時，發現 `export_quiz_index.py`、`export_search_index.py`、`export_mock_papers.py`、`resolve_knowledge_questions.py`、`scripts/section-questions/export_questions.py` 原本皆直接查詢 `questions` 文字欄或 `question_tags`／`knowledge_cards`／`images`／`table_chapter_counts`，若不改動在套用 0020 後將全數報錯。本包已一併改為離線讀取 `public/content-data/` 並驗證：

- `export_quiz_index.py`：`public/quiz-index.json` 與 `src/data/quiz-index-version.ts` **0 bytes diff**
- `export_search_index.py`：`public/search-data/q-01..11.json`、`notes.json`、`src/data/search-meta.json` **0 bytes diff**（`tables.json` 則同步為 P1／DB 的 C2 最新表格內容）
- `export_mock_papers.py`：`src/data/mock-exam/115-*.json` 與 `index.ts` **0 bytes diff**
- `resolve_knowledge_questions.py`：與現存 `src/data/knowledge/question-map.json` 全量 **3,158 / 3,158 欄位 0 差異**
- `scripts/section-questions/export_questions.py`：離線輸出 9,210 題、7 欄完整，與 DB 查詢結果一致

### 2.3 資料庫完整盤點（Migration `0001`–`0021` 與正式庫實際物件）

| 類別 | 物件名稱（來源 migration） | 使用的表與欄位 | 0020 處置與確認 |
|---|---|---|---|
| **函式** | `record_answers` → `apply_answers_for`（0016） | `questions(id)`、`user_paper_state`、`user_activity` | `questions.id` 保留 → **正常** |
| **函式** | `admin_site_totals`／`admin_usage_daily`／`admin_hardest_questions`（0016） | `auth.users`、`user_activity`、`user_paper_state` | 不碰內容表 → **正常** |
| **函式** | `admin_content_heat`（0016） | `user_paper_state`、`questions(id, topic_id)`、`topics(id, chapter_id)` | 欄位皆保留 → **正常** |
| **函式** | `admin_user_summary`（0016） | `user_paper_state`、`user_activity`、`questions(id, primary_chapter_id)`、`chapters(id, subject_id)`、`subjects(id, name)` | 欄位皆保留 → **正常** |
| **函式** | `assert_admin`（0012）、`enforce_report_rate_limit`（0011）、`user_plans_set_updated_at`（0018） | `admins`、`error_reports`、`user_plans` | 不碰內容表 → **正常** |
| **View** | `chapter_question_counts`（0008） | `topics(id, chapter_id)`、`questions(id, topic_id)` | 欄位皆保留 → **原樣保留**（162 列、9,210 題） |
| **View** | `exam_papers`（0007） | 原用 `questions(exam_sitting, exam_group_id, is_makeup)` | **改寫**為由 `questions(id, exam_group_id)` 推導，135 列與原本逐列完全相同，得以安全刪除 `exam_sitting`／`is_makeup` |
| **View** | `chapter_card_counts`（0008） | `knowledge_cards(chapter_id)` | 依賴待刪表 `knowledge_cards`，網站與函式均不再使用 → **0020 明確刪除，down 重建** |
| **View** | `table_chapter_counts`（0010） | `question_tables(table_id, question_id)`、`questions(id, topic_id)`、`topics(id, chapter_id)` | 依賴待刪表 `question_tables`，網站與函式均不再使用 → **0020 明確刪除，down 重建** |
| **外鍵（指向內容表）** | `user_answers.question_id`（0002）、`user_favorites.question_id`（0009）、`error_reports.question_id`（0011） | `questions(id)` | `questions.id` 保留 → **正常** |
| **外鍵（指向內容表）** | `error_reports.table_id`（0011） | `tables_(id)` | `tables_.id` 保留 → **正常** |
| **外鍵（內容表內部）** | `questions.(exam_group_id, primary_chapter_id, topic_id)`、`tables_.subject_id`、`chapters.subject_id`、`topics.(chapter_id, parent_topic_id)` | `exam_groups(id)`、`chapters(id)`、`topics(id)`、`subjects(id)` | 皆保留 → **正常** |
| **RLS / GRANT** | `"public read"` on 保留 6 表（0002／0003） | 唯讀 | 保留（`security_invoker` view 需用） |
| **RLS / GRANT** | `"admin can update questions"`（0005）與 `"admin can update tables"`（0010）及對應欄位 `UPDATE` GRANT | 已被刪除的內容欄＋`edited_fields`／`edited_at` | P2 已改走 `content_edits` → **0020 明確刪除 policy 並 `REVOKE UPDATE`，down 完整還原** |
| **索引** | `idx_questions_stem_trgm`、`idx_questions_key_point_trgm`（0006） | `questions(stem, key_point)` | **0020 刪除，down 重建**（保留 `questions_pkey`、`idx_questions_primary_chapter`、`idx_questions_topic`、`idx_questions_exam_group`） |
| **備份權限** | `0021_backup_read_grants.sql` | 僅個人資料與管理表（＋預設權限） | 不受內容表瘦身影響 |

### 2.4 `0020_slim_content.sql`＋`test_0020_slim_content.sql`＋`0020_slim_content_down.sql` 正式庫交易內測試（最後 `ROLLBACK`）

在單一 Postgres 交易內依序執行：`0020_slim_content.sql` → 量測剩餘各表大小與存活 view 逐列核對 → `test_0020_slim_content.sql` → `0020_slim_content_down.sql` → 比對前後全部 7 類 schema 中繼資料 → `ROLLBACK` → 另開唯讀連線驗證正式庫完全未更動。完整輸出如下：

```text
[BEFORE 0020] pg_database_size=121 MB (126,777,011 B), public tables=107.84 MB (113,082,368 B)

[AFTER 0020] Remaining public tables (16):
  topics                          2256 kB ( 2,310,144 B)
  questions                       1216 kB ( 1,245,184 B)
  chapters                         184 kB (   188,416 B)
  tables_                           80 kB (    81,920 B)
  user_answers                      80 kB (    81,920 B)
  sync_runs                         72 kB (    73,728 B)
  error_reports                     64 kB (    65,536 B)
  exam_groups                       64 kB (    65,536 B)
  subjects                          64 kB (    65,536 B)
  user_activity                     64 kB (    65,536 B)
  user_paper_state                  64 kB (    65,536 B)
  user_favorites                    48 kB (    49,152 B)
  user_knowledge_favorites          48 kB (    49,152 B)
  user_table_favorites              48 kB (    49,152 B)
  admins                            32 kB (    32,768 B)
  admin_edit_log                    24 kB (    24,576 B)
  public tables total  : 4.30 MB (4,513,792 B)
  non-public overhead  : 13.06 MB (13,694,643 B)
  estimated DB size    : 17.36 MB (target < 30 MB: PASS)

[VIEWS DIFF] chapter_question_counts exact match (162 rows); exam_papers exact match (135 rows)

[TEST 0020 NOTICES]
  NOTICE:  PASS 1: schema slimmed (10 tables + 2 obsolete views dropped; questions=4 cols, tables_=2 cols)
  NOTICE:  PASS 2: surviving views OK as anon (chapter_question_counts=162/9210 , exam_papers=135/9210)
  NOTICE:  PASS 3: record_answers OK (recorded 2+1, skipped nonexistent, user_activity total=3)
  NOTICE:  PASS 4: non-admin blocked from admin_content_heat (SQLSTATE 42501)
  NOTICE:  PASS 5: user_favorites FK insert/delete & invalid FK blocked (SQLSTATE 23503)
  NOTICE:  PASS 6: error_reports FK (question_id + table_id) insert & invalid FK blocked (id=7, SQLSTATE 23503)
  NOTICE:  PASS 7: user_answers FK insert/delete & invalid FK blocked (SQLSTATE 23503)
  NOTICE:  PASS 8: all 5 admin_* RPCs OK (totals_answers=47, daily_days=7, heat_chapters=6, user_summary=2, hardest=30)
  NOTICE:  PASS 9: direct UPDATE on questions & tables_ revoked from authenticated (SQLSTATE 42501)
  NOTICE:  PASS 10: slim questions & tables_ insert/delete & FK checks OK (SQLSTATE 23503)
  NOTICE:  ALL 10 SLIM-STATE TESTS PASSED

[AFTER 0020_DOWN SCHEMA DIFF vs BEFORE]
  tables      : EXACT MATCH (26 vs 26)
  views       : EXACT MATCH (4 vs 4)
  cols        : EXACT MATCH (160 vs 160)
  policies    : EXACT MATCH (41 vs 41)
  indexes     : EXACT MATCH (53 vs 53)
  col_grants  : EXACT MATCH (19 vs 19)
  fks         : EXACT MATCH (29 vs 29)

[AFTER ROLLBACK PROD CHECK] (26, 22, 9, 13322, '121 MB')
```

### 2.5 新版 `sync_all.py` 交易內實測（0020 前防呆 → 0020 後精簡同步 → down 後 `--full` 完整回補 → `ROLLBACK`）

```text
PREFLIGHT BEFORE 0020 OK: 錯誤：資料庫的 questions 仍含完整欄位（尚未套用 0020_slim_content.sql）。
SLIM SYNC AFTER 0020 OK: {'subjects': 11, 'exam_groups': 5, 'chapters': 162, 'topics': 2847, 'questions': 9210, 'tables_': 384}
  chapter_question_counts after slim sync: (162, 9210)
  exam_papers after slim sync: (135, 9210)
FULL SYNC AFTER 0020_DOWN OK: {'subjects': 11, 'exam_groups': 5, 'chapters': 162, 'topics': 2847, 'questions': 9210, 'tables_': 384, 'textbook_refs': 766, 'question_chapters': 13309, 'question_tags': 17164, 'question_tables': 3019, 'images': 185, 'knowledge_cards': 1778, 'card_bullets': 7573, 'concept_nodes': 1778, 'concepts': 10411, 'concept_questions': 18783}
  view exam_papers row count after down + --full: 135
  view chapter_question_counts row count after down + --full: 162
  view chapter_card_counts row count after down + --full: 162
  view table_chapter_counts row count after down + --full: 776
  questions with empty stem/answer after down + --full: 0
AFTER ROLLBACK sync_runs max(id): 31
```

### 2.6 靜態檢查、護欄與「程式先部署、0020 還沒套」空窗期驗證

| 項目 | 指令 | 結果 |
|---|---|---|
| TypeScript | `npx next typegen && npx tsc --noEmit` | **通過**（exit 0，0 錯誤） |
| ESLint | `pnpm lint` | **新改檔案 0 錯誤、0 警告**（僅既有的 `ViewerProvider.tsx:58` 1 錯誤、`scripts/table-merge.mjs:34` 1 警告） |
| 知識庫建置＋題數防呆 | `node scripts/build-knowledge.mjs` | **通過**（exit 0；`404 篇、5870 個知識點`、`version.json 與 quiz-index.json 題數一致(9210 題)`） |
| 嚴格護欄 | `node scripts/supabase-usage-audit.mjs --strict` | **通過**（exit 0；**內容表 0 處**、個人資料 37 處、管理 12 處、未分類 0 處，白名單已清空） |
| 靜態驗證（quick＋頁面） | `node scripts/verify-static-content.mjs --quick --port 3100` | **通過**（exit 0；檔案雜湊 300/300、資料層 33 項 127/127 組通過、頁面渲染 11/11 頁通過，本機 `next dev` 直接連向尚未套用 0020 的正式庫，驗證空窗期完全正常） |
| 靜態驗證（全量資料層） | `node scripts/verify-static-content.mjs --data-only` | **通過**（exit 0；資料層 33 項 **4,373/4,373 組通過**、0 失敗） |
| Python 語法 | `python -m py_compile ...`（全部 9 支改動／新增 Python 檔） | **通過**（exit 0） |
| 環境清理 | `rm -rf rnhighpass-quiz-s1/.next` | **已完成**（`.next` 已刪除、無殘留 dev server） |

---

## 3. 數字

- **Supabase 資料庫大小（前後對照）**：
  - 套用 0020 前：`pg_database_size` = **121 MB**（`public` 26 表合計 **107.84 MB**；系統 schema 與中繼資料 **13.06 MB**）
  - 套用 0020 後（交易內 `pg_total_relation_size` 實測）：`public` 剩餘 16 表合計 **4.30 MB**（`questions` 由 60.3 MB 降至 **1.19 MB**、`tables_` 由 1.35 MB 降至 **80 KB**，10 張舊表釋放 **45.2 MB**）
  - **預估套用後資料庫總大小**：**約 17.36 MB**（**目標 30 MB 以下 → 達標**，空間縮減約 **85.6%**）
- **`supabase-usage-audit.mjs` 內容表呼叫演進**：
  - P0：`42` 處 → P1：`36` 處 → P2：`32` 處 → **P3：`0` 處**（全站總呼叫 49 處：個人資料 37、管理 12、內容表 0）
- **靜態檔（`public/content-data/`）**：
  - 本包維持 P1 現存檔未覆寫：301 檔、**57.12 MB**（最大 `meta.json` **0.66 MB**）
  - `--from-source` 輸出：301 檔、**57.09 MB**（最大 `meta.json` **0.66 MB**，差異 32 KB 主要來自 `question_tags.id` 位數縮短與少 13 筆舊 `question_chapters`）

---

## 4. 上線順序（已同步寫入 `docs/archive/docs-2026-12/new-sitting-import.md`）

1. **先部署 P3 程式**：合併本分支至 `main` 並部署網站。此時網站已移除 `CONTENT_SOURCE` 與 `supabase-source.ts`，只讀 `public/content-data/`、`content_edits`、個人資料表與 `admin_*` RPC，完全不讀任何將被刪除的欄位或表；已透過本機 `next dev` 連向未套 0020 的正式庫實測 11/11 頁，確認「程式先部署、0020 還沒套」空窗期完全正常。
2. **維護窗口套用 `database/migrations/0020_slim_content.sql`**：瘦身 `questions`／`tables_`、刪除 10 張表與 2 個 view、改寫 `exam_papers`、並以 `CLUSTER` 回收空間（套完請於 Supabase Dashboard 確認 Database Size 降至 30 MB 以下）。
3. **用新版 `sync_all.py` 同步一次**：`cd database && .venv/bin/python scripts/sync_all.py`，驗證精簡同步與 `chapter_question_counts`／`exam_papers` 正常。
4. **執行 `./database/scripts/export_all_static.sh` 匯出**：預設 `--from-source` 直接由分章題本產生全部靜態檔（含修正 13 筆 `question_chapters` 舊列與 5 張 `205c311` 比較表更新），再跑 `node scripts/verify-static-content.mjs --compare-source --quick` 確認 300/300 檔逐位元一致。
5. **重新建置並部署網站**。
- **退回路徑**：若需還原完整資料庫結構，執行 `database/migrations/0020_slim_content_down.sql` 後再跑 `database/.venv/bin/python database/scripts/sync_all.py --full` 即可完整恢復（已在交易內實測全部 7 類 schema 與 4 個 view 100% 還原）。

---

## 5. 跟本規格不同的地方與原因

1. **`chapter_card_counts` 與 `table_chapter_counts` 在 0020 一併刪除、`exam_papers` 改寫**：
   - `chapter_card_counts` 直接依賴待刪表 `knowledge_cards`，`table_chapter_counts` 直接依賴待刪表 `question_tables`；網站已全面改讀 `public/content-data/meta.json` 且沒有任何 SQL 函式呼叫這兩個 view，因此於 0020 明確 `DROP VIEW`（而非 `DROP TABLE ... CASCADE`），並在 `0020_slim_content_down.sql` 完整重建。
   - `exam_papers` 原依賴 `questions.exam_sitting` 與 `is_makeup`；改寫為從 `questions.id`（`split_part` 與 `_makeup_` 判斷）＋`exam_group_id` 計算，使 `questions` 可嚴格瘦身到 4 欄同時保留 `exam_papers` view 與原本 135 列完全相同。
2. **一併將其餘 5 支靜態匯出／知識庫腳本離線化**：
   - `export_quiz_index.py`、`export_search_index.py`、`export_mock_papers.py`、`resolve_knowledge_questions.py`、`scripts/section-questions/export_questions.py` 原本皆查 Supabase 題幹／詳解／`question_tags`／`knowledge_cards`／`images`，0020 套用後會立即失效。改為讀取 `public/content-data/` 並把 `export_all_static.sh` 改為先跑 `export_static_content.py`，讓整個新梯次匯出流程在 0020 後全程離線運作。
3. **`0020_slim_content.sql` 尾端加入 `CLUSTER questions` 與 `CLUSTER tables_`**：
   - Postgres 的 `ALTER TABLE ... DROP COLUMN` 只標記 `attisdropped` 而不釋放 heap／TOAST 磁碟空間，若不重寫 `questions` 會續占約 40 MB（總庫 ~56 MB 無法達標 30 MB 以下）。使用可在交易內執行的 `CLUSTER` 立即把 `questions` 由 60.3 MB 壓至 1.19 MB、總庫降至約 17.36 MB。
4. **`export_static_content.py` 暫保留 `--from-supabase` 選項；`sync_all.py` 保留 `--full` 選項**：
   - `export_static_content.py` 預設已是 `--from-source`（不連資料庫），保留 `--from-supabase` 至發布後一週再移除，便於過渡期交叉核對。
   - `sync_all.py` 預設只同步瘦身後的 6 張表（並在 0020 尚未套用時阻擋防呆），另留 `--full` 讓 `0020_slim_content_down.sql` 退回時能一鍵完整回補所有表與欄位，不必回翻舊 commit。

---

## 6. 不確定、需要 Opus 決定的事

1. **13 筆 `question_chapters` 舊列與 5 張 `205c311` 比較表更新**：
   - 上述 13 筆 `question_chapters` 舊列均為分章題本早已移除、但舊 `sync_all.py` 未刪除而殘留在 Supabase 的資料；另有 5 張比較表在 `2026-12-05 20:22` 被分章 repo commit `205c311` 更新題號顯示寫法。
   - 本包尚未覆寫已 commit 的 `public/content-data/`，預期於上線步驟 4 執行 `export_all_static.sh` 時統一以分章題本（`--from-source`）為準更新。請確認此判斷。
2. **9 個超過 60 題的疾病標籤排序**：
   - `tags.json` 的 `by_tag[tag]` 離線化後改以題號 `en_US` 升冪確定排序（不再依賴 Postgres heap `ctid`）；這使 9 個超過 60 題的疾病標籤（`思覺失調症`、`糖尿病`、`癌症`、`憂鬱症`、`雙相情緒障礙症`、`高血壓`、`疼痛`、`失智症`、`燒傷`）在 `/diseases/<tag>`（上限 60 題）會改取較早梯次的 60 題。若希望改為取**最新 60 題**（降冪）或取消 60 題截斷，請告知再微調。
3. **`exam_papers` view 的保留方式**：
   - 目前 0020 選擇改寫 `exam_papers`（保留 0 bytes 成本、135 列與原本完全一致），若希望比照 `chapter_card_counts`／`table_chapter_counts` 直接刪除也可以在合併前調整。
4. **移除 `--from-supabase` 時機**：
   - 目前暫保留至正式發布後一週再於後續清理移除，請確認是否符合預期。
