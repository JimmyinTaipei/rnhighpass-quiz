# H-6 知識頁刪除課本頁碼回報

- 分支：`h-6-textbook-pages`（從 `main` 開出）
- 工作目錄：`../rnhighpass-quiz-h`

## 1. 改了哪些檔

- `scripts/strip-textbook-pages.py`：新增移除知識頁課本頁碼腳本（預設 dry-run、`--write` 寫入，保留書名、章節及指引／期刊頁碼）。
- `content/knowledge/` 共 108 檔（`care` 34、`device` 4、`disease` 32、`drug` 6、`lab` 9、`physiology` 17、`procedure` 6）：移除 frontmatter `references` 與內文中的課本頁碼（含腳本處理 718 處與手改 9 檔 11 處殘餘格式），並跑過 `normalize-punctuation.py --write` 修正 1 處括號前空白。
- `public/knowledge-data/articles/`（108 檔）、`public/knowledge-data/search.json`、`public/knowledge-data/table-index.json`、`src/data/knowledge/`：由 `node scripts/build-knowledge.mjs` 重新建置產出。
- `docs/specs/round-1206/h6-dryrun.txt`：dry-run 輸出紀錄（108 檔、718 處修改）。
- `docs/specs/round-1206/h6-anemias-light-1440.png`、`h6-chronic-kidney-disease-light-1440.png`、`h6-fractures-light-1440.png`：驗收截圖。
- `docs/specs/round-1206/report-H-6.md`：本回報。

## 2. 驗收逐項結果

1. **dry-run 與寫入**：
   - `python3 scripts/strip-textbook-pages.py > docs/specs/round-1206/h6-dryrun.txt`：108 檔、718 處修改。
   - `python3 scripts/strip-textbook-pages.py --write`：寫入 108 檔、718 處。
   - 手改腳本未覆蓋的 9 檔 11 處殘餘格式（如 `書頁約`、`書頁 起`、`書頁 心尖位置`、`課本書頁約 496/497`、`（上冊 p.122）`、`（IABP、ECMO、VAD，書頁，Box）`）。
2. **標點與知識庫建置**：
   - `python3 scripts/normalize-punctuation.py --write`：修正 1 處空白（`content/knowledge/procedure/urinary-elimination.md:139`），括號內有括號為 0。
   - `node scripts/build-knowledge.mjs`：通過（知識庫 404 篇、5870 個知識點、4021 條連結、62 個嵌入、3158 個考題欄位；章節對照 401 篇、660/660 H2、162/162 章；靜態內容檢查 9210 題一致）。
3. **驗證 grep**：
   - `grep -rnE "書頁|(上|下)冊 ?p\.|》 ?p\.? ?[0-9]|課本(上|下)冊 ?[0-9]" content/knowledge`：0 筆。
   - 另檢 `p.\d+`（不含指引／期刊關鍵字與網址）：僅餘 `disease/hypertension.md:409` 與 `drug/obstetric-drugs.md:109` 的 `（同上來源，p.293–294）`／`（同上來源，p.297）`，皆為《2022 台灣高血壓治療指引》頁碼，依規格保留。
4. **電腦版 1440 寬全頁截圖**（`scripts/shot.mjs --base http://localhost:3400 --out docs/specs/round-1206 --full --wait 2000`）：
   - `docs/specs/round-1206/h6-anemias-light-1440.png`（`/k/anemias`）
   - `docs/specs/round-1206/h6-chronic-kidney-disease-light-1440.png`（`/k/chronic-kidney-disease`）
   - `docs/specs/round-1206/h6-fractures-light-1440.png`（`/k/fractures`）
   - consoleErrors 0、exceptions 0，內文與頁尾「參考資料」區皆已無課本頁碼且保留書名、章節與指引／期刊頁碼。

## 3. Lint / Typecheck / UI 檢查

- `pnpm lint`：0 errors、1 warning（`scripts/table-merge.mjs` 既有舊 warning）。
- `npx next typegen && npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（所有護欄 0 增加，深色模式兩組宣告一致）。

## 4. 3,000 人時的讀寫量

- 本包僅移除靜態知識庫 Markdown 內的課本頁碼並重建靜態 JSON，無新增任何執行期資料庫或 API 讀寫（0 新增）。

## 5. 跟本文件不同的地方與原因

- 無（完全依規格執行）。

## 6. 需要 Opus 或使用者決定的事

- 無。
