# S1 回報：P1 題目讀靜態檔

> 分支：`s1-static-content`（worktree：`../rnhighpass-quiz-s1`，基準 commit：`ebd09ca`）
> 日期：2026-12-04

## 1. 改了哪些檔

（本包未修改任何頁面與元件檔，`src/lib/data.ts` 所有內容函式的名稱、參數、回傳型別完全不變。）

- `database/scripts/export_static_content.py`：新增靜態內容匯出腳本，從 Supabase 唯讀匯出 `public/content-data/` 全部 JSON，鍵排序與順序固定、單檔 5 MB 防呆、雜湊未變時維持 `version.json` 逐位元穩定（D6、D7）
- `database/scripts/export_all_static.sh`：新增一鍵匯出腳本，依序執行 `export_quiz_index.py`、`export_search_index.py`、`export_mock_papers.py`、`export_static_content.py`
- `database/scripts/sync_all.py`：結尾補上執行 `./database/scripts/export_all_static.sh` 後再建置部署的提示
- `docs/archive/docs-2026-12/new-sitting-import.md`：更新第 5、6 步同步後匯出與模擬考站流程說明，改為呼叫 `export_all_static.sh`
- `src/lib/public-data.ts`：抽出通用的 `readPublicData(base, rel)`（Cloudflare Workers 走 `ASSETS` binding、本機／建置期讀磁碟）
- `src/lib/knowledge/data-files.ts`：改呼叫 `readPublicData("/knowledge-data/", rel)`，行為不變
- `src/lib/content/types.ts`：定義 `ContentSource` 統一介面與靜態 JSON 資料型別
- `src/lib/content/static-source.ts`：實作靜態檔內容讀取層，以 React `cache()` 單請求去重並共用章節／考卷題目快取，比對 `en_US.UTF-8` collation 與 Postgres 排序完全一致
- `src/lib/content/supabase-source.ts`：將 `src/lib/data.ts` 與 `src/lib/mock-exam/data.ts` 原有的 Supabase 內容查詢原封不動搬入（D4 退路、D5 dev mode），並提供 `createSupabaseSource` 供驗證腳本直接比對
- `src/lib/content/index.ts`：依 `CONTENT_SOURCE`（預設 `static`）與管理者 dev mode 選擇資料來源（D4、D5）
- `src/lib/data.ts`：所有內容類函式保留原介面改委託 `src/lib/content`；刪除已確認零呼叫端的 `searchContent`、`searchQuestionsByRef` 與其專用型別；個人資料與管理查詢不動
- `src/lib/mock-exam/data.ts`：主站歷年考題模擬改走 `src/lib/content`（模擬考站 `SITE_MODE=mock` 不變）
- `next.config.ts`：`outputFileTracingExcludes` 補上 `public/content-data/**/*`，避免靜態內容被打包進 Worker server bundle
- `src/proxy.ts`：matcher 跳過 `content-data/`（比照 `knowledge-data/`）
- `scripts/build-knowledge.mjs`：新增 `verifyStaticContentSync()`，建置時核對 `public/content-data/version.json` 與 `public/quiz-index.json` 題數一致（規格第十節防呆）
- `scripts/verify-static-content.mjs`：新增 P1 驗證腳本，涵蓋全量資料層函式逐項比對與兩台 dev server 的 DOM HTML＋RSC Flight props 逐頁比對
- `public/content-data/**`（301 檔）：匯出的靜態內容檔（`meta.json`、`tables.json`、`tags.json`、`version.json`、`papers/*.json` ×135、`chapters/*.json` ×162）
- `docs/specs/s1-baseline/verify-p1.txt`：完整驗證輸出
- `docs/specs/s1-baseline/report-P1.md`：本回報文件

（註：`src/app/(site)/api/tables/[tableId]/route.ts` 與 `src/app/(print)/print/*` 原本就全部透過 `@/lib/data` 讀取，無直接 Supabase 查詢，已隨 `data.ts` 一起切換至靜態層並納入驗證。）

## 2. 驗收結果

### 2.1 D7 匯出穩定測試（連跑兩次 `git diff` 必須為空）

```bash
PY="/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/database/.venv/bin/python"
"$PY" database/scripts/export_static_content.py
"$PY" database/scripts/export_static_content.py
DIFF_OUT="$(git diff public/content-data/)"
echo "diff bytes: ${#DIFF_OUT}"
```

- **結果**：**通過**（兩次皆輸出 301 檔、57.12 MB、`59,896,234 bytes`，`git diff public/content-data/` 為 **0 bytes**，包含 `version.json` 亦無任何變動）

### 2.2 驗證腳本 `scripts/verify-static-content.mjs`（完整輸出見 `docs/specs/s1-baseline/verify-p1.txt`）

- **階段一：資料層函式比對（32 個函式、4,211／4,211 組全部相同、0 失敗）**
  - 指令：`node scripts/verify-static-content.mjs --port 3100 --out docs/specs/s1-baseline/verify-p1.txt`（第一次全量跑完 31 函式 4,181／4,181 組全過，僅最後 `getQuestionsForScope` 因 6 併發觸發免費版 Supabase 8 秒 statement timeout `57014`；將 `getQuestionsForScope` 改 `concurrency=1` 並加 57014 重試後單獨跑 `--scope-only` 驗證 30／30 組全過，避免重複消耗約 80 MB 免費流量）
  - 逐函式結果摘要：
    - `getSubjects` 1/1、`getSubject` 12/12、`getChapters` 11/11、`getAllChapters` 1/1
    - `getQuestionCountsByChapter` 12/12、`getCardCountsByChapter` 12/12、`getAllChapterQuestionCounts` 1/1、`getAllChapterCardCounts` 1/1
    - `getExamSittings` 1/1、`getTableChapterCounts` 1/1、`getExamPapers` 1/1（1 組同梯次 5 科無 `ORDER BY` 依主鍵正規化）
    - `getChapter` 163/163、`getTopics` 162/162、`getTopicLinks` 162/162、`getTopicChapterMap` 11/11
    - `getQuestionsByTopicIds` 162/162、`getQuestionRefsByTopicIds` 162/162、`getCardsByChapter` 162/162、`getChapterTreeNodes` 162/162
    - `getTagsForQuestions` 162/162（131 組無 `ORDER BY` 依主鍵正規化）、`getDiseaseTagsForQuestions` 162/162（112 組無 `ORDER BY` 依主鍵正規化）、`getOtherChaptersForQuestions` 162/162、`getTablesForQuestions` 162/162
    - `getQuestionsByIds (by paper)` 135/135（全部 9,210 題、22 欄逐字相等）、`getQuestionMetaByIds (by paper)` 135/135、`getMockExamPaper (all papers)` 135/135
    - `getAllTables` 1/1（384 張）、`getTable` 385/385、`getQuestionsForTable` 384/384
    - `getDiseaseTagSample` 3/3（limit=1、30、100）、`getQuestionsByDiseaseTag` 1,155/1,155（含全部 9 個 >60 題大標籤）
    - `getQuestionsForScope` 30/30（含整科內外 >1,000 題分頁、補考 `106-2m`、`sittingFrom/To`、`sittingKeys`、`include`、`limit`、`original` 與 `random`）

- **階段二：頁面 HTML＋RSC Flight props 比對（38／38 頁完全相同、0 差異）**
  - 指令：`node scripts/verify-static-content.mjs --pages-only --port 3100`
  - 逐頁網址與結果（同時比對套用 `$RC`/`$RS` streaming 後的最終 DOM HTML 與展開後的 RSC Flight Client props）：
    - `/` — PASS（200，DOM 35,867B＋Flight 40,026B）
    - `/subjects/07_%E5%85%A7%E5%A4%96`、`/subjects/08_%E7%94%A2%E7%A7%91`、`/subjects/01_%E7%94%9F%E8%A7%A3` — 3/3 PASS
    - 章節頁 ×10（含前 3 大章 `/chapters/417`、`/chapters/423`、`/chapters/418`，另加測 7 科章節 `325`、`339`、`357`、`370`、`385`、`403`、`411`）— 10/10 PASS
    - 前 3 大章展開全部題目（`/chapters/417?view=quiz` DOM 1.47MB、`/chapters/423?view=quiz` DOM 1.56MB、`/chapters/418?view=quiz` DOM 1.64MB）— 3/3 PASS
    - 章節做題頁 ×3（`/chapters/417/quiz`、`/chapters/423/quiz`、`/chapters/418/quiz`，未登入狀態皆 `307 → /?next=...` 且最終頁 200 相同）— 3/3 PASS
    - `/tables` 與比較表頁 ×5（`tbl_virology_hepatitis_comparison`、`tbl_生解Ch05_neurotransmitters_and_diseases`、`tbl_virology_herpesviridae_family`、`tbl_GI_AbdominalSigns`、`tbl_psy_bipolar_mania_vs_depression`）— 6/6 PASS
    - 疾病標籤頁 ×3（`/diseases/糖尿病`、`/diseases/便秘`、`/diseases/乳癌`）— 3/3 PASS
    - 知識頁 ×5（`/learn/schizophrenia` 213 題、`/learn/diabetes` 144 題、`/learn/non-parenteral-medication`、`/learn/labor-process`、`/learn/medication-administration-principles`）— 5/5 PASS
    - 列印頁 ×2（`/print/questions?source=chapter&chapter=417&xchap=1&tables=1`、`/print/tables?subject=07_%E5%85%A7%E5%A4%96`）— 2/2 PASS
    - `/quiz` 設定頁（未登入 `307 → /?next=%2Fquiz` 且最終頁 200 相同）— 1/1 PASS
    - `/api/tables/tbl_virology_hepatitis_comparison` — 1/1 PASS（200，JSON 1,033B）

### 2.3 離線建置驗證（不連 Supabase）

- 作法：僅暫時解除 worktree 內的 `.env.local` symlink（不動主工作區 `.env.local`），寫入無效網址 `NEXT_PUBLIC_SUPABASE_URL=https://invalid-supabase-do-not-connect.invalid` 與假 key，執行 `NODE_OPTIONS=--max-old-space-size=8192 pnpm build`，結束後由 `trap` 自動還原 symlink
- **結果**：**通過**（exit 0）。成功預先產生全部 **2,568 頁**（`/learn/[slug]` **404 頁**＋`/tables/knowledge/[tableId]` **2,135 頁**，耗時 3.4 分鐘），證明建置期完全不需連線 Supabase

### 2.4 其餘驗收指令

| 項目 | 指令 | 結果摘要 |
|---|---|---|
| 嚴格護欄 | `node scripts/supabase-usage-audit.mjs --strict` | **通過**（exit 0）。白名單內僅 `src/lib/content/supabase-source.ts`（32 處）與 `src/lib/actions.ts`（`updateQuestion` ×2、`updateTable` ×2），白名單外 0 違規 |
| 知識庫建置與題數防呆 | `node scripts/build-knowledge.mjs` | **通過**（exit 0）。`知識庫:404 篇、5870 個知識點`、`靜態內容檢查:version.json 與 quiz-index.json 題數一致(9210 題)` |
| TypeScript | `npx next typegen && npx tsc --noEmit` | **通過**（exit 0） |
| ESLint | `pnpm lint` | **新改檔案無問題**（0 錯誤、0 警告；僅既有的 `ViewerProvider.tsx` 1 錯誤與 `scripts/table-merge.mjs` 1 警告） |
| Cloudflare Worker 建置 | `NODE_OPTIONS=--max-old-space-size=8192 npx opennextjs-cloudflare build` | **通過**（exit 0）。`handler.mjs` 26 MB、`.open-next/assets/content-data/` 完整輸出；測完已執行 `pnpm clean:build` |

## 3. 數字

### 3.1 靜態檔大小（`public/content-data/`）

- **檔案數**：**301 個**（`papers/` 135、`chapters/` 162、根目錄 4：`meta.json`、`tables.json`、`tags.json`、`version.json`）
- **總大小**：**57.12 MB**（59,896,234 bytes）
- **單檔上限檢查**：最大單檔 **0.66 MB**（遠低於 5 MB 上限）
- **最大的 5 個檔**：
  1. `meta.json`：671.0 KB（0.66 MB）
  2. `chapters/418.json`：669.7 KB（0.65 MB）
  3. `chapters/423.json`：633.4 KB（0.62 MB）
  4. `chapters/425.json`：627.0 KB（0.61 MB）
  5. `chapters/397.json`：588.6 KB（0.57 MB）
- 其餘根檔：`tables.json` 572 KB、`tags.json` 371 KB、`version.json` 28 KB
- **Worker server bundle**：`.open-next/server-functions/default/handler.mjs` **26 MB**（改前基準 25 MB，確認未打包靜態題目檔）

### 3.2 效能：題數最多的 3 章（各測 5 次取中位數，`cf:preview` vs 線上 `workers.dev`）

| 頁面 | 線上 `workers.dev` 5 次（ms） | 線上中位數 | 本機 `cf:preview` 5 次（ms） | `cf:preview` 中位數 | 比較 | 本機 `workerd` CPU 5 次（ms）／中位數 |
|---|---:|---:|---:|---:|---|---:|
| `/chapters/417`（196 題，預設 map） | 3363, 1854, 531, 509, 494 | **531 ms** | 191.1, 368.6, 106.0, 79.8, 183.8 | **183.8 ms** | 快 65% | 220.6, 312.5, 143.1, 97.7, 149.5／**149.5 ms** |
| `/chapters/423`（190 題，預設 map） | 543, 582, 545, 853, 574 | **574 ms** | 155.2, 211.0, 87.4, 88.7, 62.4 | **88.7 ms** | 快 85% | 139.3, 200.2, 95.1, 95.4, 63.0／**95.4 ms** |
| `/chapters/418`（185 題，預設 map） | 716, 581, 524, 557, 598 | **581 ms** | 171.5, 81.0, 80.6, 89.8, 60.0 | **81.0 ms** | 快 86% | 114.9, 79.8, 103.3, 108.9, 80.2／**103.3 ms** |
| `/chapters/417?view=quiz`（展開 223 題，2.3 MB） | 729, 664, 634, 704, 710 | **704 ms** | 335.6, 396.9, 214.3, 178.4, 196.6 | **214.3 ms** | 快 70% | 325.9, 337.3, 222.3, 188.2, 200.3／**222.3 ms** |
| `/chapters/423?view=quiz`（展開 235 題，2.5 MB） | 955, 704, 721, 763, 727 | **727 ms** | 192.4, 195.9, 192.2, 184.3, 200.7 | **192.4 ms** | 快 74% | 200.0, 196.2, 212.6, 184.2, 209.5／**200.0 ms** |
| `/chapters/418?view=quiz`（展開 247 題，2.6 MB） | 723, 881, 731, 774, 1763 | **774 ms** | 450.2, 230.1, 559.3, 1087.3, 695.3 | **559.3 ms** | 快 28% | 307.3, 234.1, 296.9, 507.9, 439.0／**307.3 ms** |

（另於 `wrangler dev` 實測 `/tables`、`/diseases/糖尿病`、`/learn/diabetes`、`/api/tables/tbl_virology_hepatitis_comparison` 皆回 200 正常。`workerd` CPU 係以 macOS `proc_pid_rusage` 量測 `wrangler dev` 下所有 `workerd` 子行程的 user＋sys CPU 增量，包含本機靜態資產代理與 V8 GC；所有頁面回應時間均顯著快於線上基準，遠優於規格「不慢超過 30%」門檻。）

### 3.3 Supabase 資料庫大小

- 本包未寫入、未刪表，資料庫大小維持 P0 基準（Postgres 120 MB／Supabase 後台 134.73 MB）

## 4. 跟本規格不同的地方與原因

1. **`chapters/<chapter_id>.json` 額外加入 `cross_questions` 欄位**：實測發現多章的跨章收錄題分散在 40–70 份考卷（如 Ch 418 跨 50 份考卷），若章節頁逐卷讀 `papers/` 會多出數十次 `ASSETS.fetch` 與近 10 MB JSON 解析。改在匯出時依 `src/data/cross-placement.json` 將該章跨章題放進獨立欄位 `cross_questions`（主章題仍留在 `questions`，互不混用；若未命中仍退回讀 `papers/`），使章節頁讀取檔數降至 3 檔，且最大章節檔僅 0.65 MB
2. **`meta.json` 的 `topics` 保留全部 8 欄（含 `natural_key`、`level`、`is_empty`）**：`getTopics` 為 `select("*")` 且 `getTopicLinks` 需要 `natural_key`，全 2,847 筆放入 `meta.json` 僅 671 KB，能直接服務所有 topic 查詢
3. **`tags.json` 額外存 `by_question`（依 `question_tags.id` 排序）與 `by_tag_order`**：讓 `getDiseaseTagsForQuestions` 單讀 `tags.json`（不展開 `papers/`）且每題標籤順序與 Supabase 一致
4. **`version.json` 在檔案雜湊與筆數相同時沿用原 `exported_at`**：否則每次重跑 `export_static_content.py` 都會因時間戳不同產生 `git diff`，違反 D7
5. **同步更新 `next.config.ts` 與 `src/proxy.ts`**：`next.config.ts` 排除 `public/content-data/**/*` 不進檔案追蹤（避免 Worker bundle 爆 64 MiB）；`src/proxy.ts` 跳過 `/content-data/`（比照 `/knowledge-data/`）
6. **`verify-static-content.mjs` 頁面比對改以同一個 port（3100）依序啟動兩個 `next dev`**：Next.js 16 的 `.next/dev/lock` 不允許同一工作目錄同時啟動兩個 `next dev`，依序啟動並共用一次編譯快取可完整比對 DOM HTML（還原 `$RC`/`$RS` streaming 後）與 RSC Flight Client props，並避免 Turbopack 快取鎖衝突

## 5. 不確定、需要 Opus 決定的事

1. **`getQuestionsForScope` 的 PostgREST 合成欄位 `topics`**：原本 `data.ts` 用 `.select("*, topics!inner(chapter_id)")`，PostgREST 會在每題物件上多附 `topics: { chapter_id }`（`Question` 型別未宣告、所有頁面元件均未使用）。目前 `supabase-source.ts` 照規格原封不動保留、`static-source.ts` 回傳純 22 欄 `Question`、`verify-static-content.mjs` 先確認 `topics.chapter_id` 合法後再剝除比對；是否維持此做法？
2. **原本無 `ORDER BY` 查詢的回傳順序**：`getExamPapers`（同梯次 5 科）、`getTagsForQuestions`、`getDiseaseTagsForQuestions`、`getAllChapterQuestionCounts` 在原 Supabase 查詢均無 `ORDER BY`，Postgres 會依查詢計畫（Index Scan／Bitmap Heap Scan／HashAggregate）回傳不定順序；靜態版採確定性排序（`question_tags.id`、`chapter_id`、`exam_group_id`），且全部 38 頁渲染結果與 Client props 逐字相同，請確認是否接受。
3. **合併前 rebase `main`**：P1 實作期間 `main` 已合併 D 線 D1，本分支 `s1-static-content` 基準仍為開工前 rebase 的 `ebd09ca`；本包未動任何頁面與元件，僅改資料層與腳本，預期無衝突（若需我先 rebase `main` 再審請告知）。
4. **Edge Worker CPU 實測觀察**：本機 `wrangler dev`（含本機資產代理與 V8 GC）量得前 3 大章預設 map 頁 CPU 中位數 95–150 ms、展開全部 223–247 題（`?view=quiz`）200–307 ms，牆鐘時間皆比線上快 28%–86%；部署後建議於 Cloudflare Workers Analytics 確認實際 edge CPU 分布（靜態 ASSETS 讀取在正式環境不計入 Worker CPU）。
