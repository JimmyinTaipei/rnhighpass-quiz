# 13a 回報：補齊 115-3 考點總覽與段落題槽（M-1）

- **日期**：2026-12-07
- **分支**：`r3-fix-13a`（自 `main` `566a83a` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

---

## 1. 改了哪些檔

- `database/scripts/export_all_static.sh`：將原 4 步擴充為 10 步全離線匯出流程，整合 `export_cross_placement.py`、`export_chapter_outline.py`、`resolve_knowledge_questions.py`、`scripts/section-questions/`（`export_questions.py` → `classify.py` → `apply.py`）＋ `scripts/build-knowledge.mjs`、`export_knowledge_questions.py` 與 `scripts/chapter-section-map.mjs`，確保未來新增梯次時考點總覽與段落題槽同步更新、不再脫節
- `scripts/section-questions/apply.py`：若目標段落末尾已有純 `::questions{ids="..."}` 區塊，將新分入題號直接合併進該區塊（避免每次新增梯次都疊出重複 `~2` 題槽造成 `question-slots.json` 膨脹）；且無搬移題目時不重寫 `question-map.json`
- `scripts/verify-static-content.mjs`：於靜態檔完整性驗證新增兩項檢查——(1) 162 章 `src/data/knowledge/chapter-outline.json` 總題數與 `public/content-data/chapters/*.json`（主章＋跨章 `src/data/cross-placement.json`）逐章比對 0 差異；(2) 最新梯次（`meta.sittings` 末筆）在 `src/data/knowledge/question-slots.json` 的題次必須大於 0
- `src/data/knowledge/chapter-outline.json`：由 `export_chapter_outline.py` 全離線重產，補齊 `115-3`（380 題次），全站 162 章考點總覽題數與實際主章＋跨章完全一致
- `src/data/knowledge/question-slots.json`、`src/data/knowledge/question-map.json`、`src/data/knowledge/chapter-section-map.json`：由整合後的 `export_all_static.sh` 重產，補進 `115-3` 段落題槽（133 題次）並同步頁尾 `excluded` 與章節段落對照
- `content/knowledge/**/*.md`（162 篇）與 `public/knowledge-data/articles/*.json`（162 檔）：由 `scripts/section-questions/apply.py` ＋ `scripts/build-knowledge.mjs` 將頁尾「綜合考題」中可精準歸類的 `115-3`（與少數先前更新後達標的舊梯次）考題配對進對應 H2／H3 段落（共搬移 291 題次、合併 171 個既有段落區塊並新增 45 個段落區塊）

---

## 2. 驗收逐項結果

1. **題庫 repo 唯讀確認**：
   - 指令：`git -C /Users/jimmy/Projects/多保命護理分章 status --short`
   - 結果：開工前與收工後皆為空（0 修改，全程只讀不改）。
2. **全離線整合匯出執行**：
   - 指令：`SUPABASE_DB_URL="" ./database/scripts/export_all_static.sh`
   - 結果：10/10 步驟全數通過（耗時 41 秒，0 連線 Supabase）。
   - `export_chapter_outline.py`：`162 章、767 個 H2、141 個可獨立的 H3 → src/data/knowledge/chapter-outline.json`。
   - `section-questions`：`{'excluded': 291, 'inserted_q': 48, 'inserted_blocks': 45, 'merged_q': 207, 'merged_blocks': 171} 177 pages`；再次以同 venv Python 驗收重跑 `classify.py` 可搬移筆數為 **0**（冪等）。
   - `build-knowledge.mjs`：`404 篇、5870 個知識點、4021 條連結、62 個嵌入、3203 個考題欄位`、`162/162 章全部涵蓋`。
3. **指定章節與全站 162 章題數核對**：
   - `內外-Ch13心血管系統疾病`（id `423`）：`outline.count = 235`（實際主章 190 ＋ 跨章 45 = **235**，修正前為 229）。
   - `生解-Ch09消化系統`（id `333`）：`outline.count = 132`（實際主章 94 ＋ 跨章 38 = **132**，修正前為 130）。
   - 全站 **162 / 162 章**差異數：**0**。
4. **`question-slots.json` 含 `115-3`**：
   - 指令：`grep -o "115-3" src/data/knowledge/question-slots.json | wc -l`
   - 結果：**133**（修正前為 0）。
5. **靜態內容與資料層完整驗證**：
   - 指令：`node scripts/verify-static-content.mjs --data-only`
   - 結果：
     - 檔案與 SHA-256 核對：`300/300` 檔完全相符
     - `quiz-index.json` 題數同步：`9210 題 == 9210 題`
     - `chapter-outline.json` 題數核對：`162/162 章一致（總差 0）`
     - `question-slots.json` 最新梯次：`115-3 共 133 題次`
     - 資料層 30 項檢查：**4,198 / 4,198 組通過、0 組失敗**
     - 總結：`✓ 全部驗證通過（0 差異／0 失敗）`

---

## 3. 靜態檢查

- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `npx tsc --noEmit`：**0 errors**（先執行 `npx next typegen`）
- `node scripts/check-ui.mjs`：**通過**（所有項目未增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（59 處呼叫，白名單外 0 新增查詢）

---

## 4. 3,000 人時的讀寫量

- **Supabase 讀寫增加量：0**。
  - 所有更新皆為建置期靜態 JSON／Markdown 檔案（`src/data/knowledge/`、`public/knowledge-data/`），全程全離線產出、執行期不增加任何 Supabase 查詢或寫入。

---

## 5. 跟規格不同的地方與原因

- **額外微調 `scripts/section-questions/apply.py` 合併既有 `::questions{ids="..."}`**：原腳本每次跑都會在段落末尾追加一條新的 `::questions{ids="..."}`，長期下來每新增一梯就會多一組 `~2`/`~3` 槽位、增加打包進 Cloudflare Worker 的 `question-slots.json` 體積。改為若該段落最後一行已是純 `ids` 題槽就直接合併（新題排前面並去重），既保持 Markdown 整潔，也讓本次新增槽位從預期 +216 壓低至 +45（3,158 → 3,203 欄）。
- **`export_all_static.sh` 一併納入 `export_cross_placement.py`、`export_knowledge_questions.py` 與 `chapter-section-map.mjs`**：因這三支同樣依賴最新題本與 `chapter-outline.json`／`question-slots.json`，一併納入可確保未來新增梯次單靠 `./database/scripts/export_all_static.sh` 一次同步全部靜態內容。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項。提醒：`docs/archive/docs-2026-12/new-sitting-import.md` 第五節原本將 `resolve_knowledge_questions.py`、`export_knowledge_questions.py` 與 `section-questions` 列在 `export_all_static.sh` 之後手動執行，現已全部整合進 `export_all_static.sh`（若之後整理文件可順手精簡該節說明）。
