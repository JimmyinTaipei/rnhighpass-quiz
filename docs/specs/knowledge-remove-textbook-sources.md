# 知識頁拿掉課本來源（同書、表號）

> 建立：2026-12-20 Opus（A）；製作：Antigravity Helium；12/23 晚最後一次直接切正式前要合併
> 使用者 12-20：「來源：同書」一定要移除；參考課本的來源沒有必要顯示（太多地方都有）；「表 6-3」這類表號、技術號也不用

## 目的

知識頁上的課本出處（「來源：同書」「同書、表 6-3」「（同書）」「華杏《內外科護理學》第 X 章」等）對學生沒有用，還讓頁面很雜。全部拿掉，只留學生點得到、看得懂的來源

## 拿掉

1. 所有「同書」：獨立的 `- 來源：同書…` 列點整行刪；句尾的「（同書）」「（同書 表 11-1 整理）」「（同書；ICU Book Ch34）」整個括號刪
2. 課本與原文書的出處：中文護理課本（華杏、蘇麗智、陳靜敏、《內外科護理學》《實用基本護理學》《兒科護理學》《實用兒科護理》《社區衛生護理學》等）、原文教科書（Robbins、Guyton and Hall、Williams Obstetrics、ICU Book、OpenStax 等）
3. 課本的表號、圖號、技術號、章號、頁碼（「表 6-3」「技術 4-2」「第 19 章」）
4. 一行同時有課本和其他來源時，只刪課本那一段，留下其他來源（例：`來源：國考 106-2-產兒-2；工作模式見同書表 1-5` → `來源：國考 106-2-產兒-2`）
5. frontmatter 的 `sources` 若列課本：**保留**（不顯示在頁面上、留作內部紀錄）；若確認會顯示在頁面上，回報給 A 再決定

## 保留（不要動）

- 指引、期刊、政府、醫院衛教單張、法規、UpToDate 等有網址或具名機構的來源（AHA、ADA、國健署、疾管署、醫療法第 68 條…）
- 國考題號（「國考 106-2-產兒-2」「舊題 110-1」）
- 「待核對」「新指引」標注
- 內文本身用到「表」字的正常敘述、頁內自己的表格標題、`{#id}` 與嵌入語法
- 「不同書對…歸類略有差異」這類內容敘述（不是出處）

## 做法

1. 先寫一支 dry-run 腳本（放 `scripts/strip-textbook-sources.py`，預設只列出、`--write` 才改），列出每一處「原文 → 改後」，自己看過一遍再 `--write`
2. 規則抓不準的（括號裡混了內容說明和出處、刪掉後句子不通、整個列點只剩「來源：」）逐處人工判斷；刪完不能留下空列點、空括號、多餘的「；」「、」
3. 刪除後一個列點若變成空的，整行刪；若某段因此沒有任何來源，**不用補**（使用者決定課本出處不必顯示）
4. 只改出處，不改醫學內容、不改句子意思
5. 改完跑 `python3 scripts/normalize-punctuation.py`（dry-run 看就好，不要 `--write`：會改壞網址括號）、`python3 scripts/source-scan.py`、`node scripts/build-knowledge.mjs`

範圍：`content/knowledge/**/*.md`（A 盤點：「同書」127 處／13 檔；含課本或表號的約 90 檔）。`docs/`、題庫詳解不在範圍

## 驗收

1. `grep -rn "同書" content/knowledge` 只剩非出處的內容敘述（逐條列在 report）
2. `grep -rnE "(表|技術|圖) ?[0-9]+-[0-9]+" content/knowledge` 剩下的每一條在 report 說明為什麼保留
3. `grep -rnE "《|華杏|Robbins|Guyton|Williams|OpenStax|ICU Book" content/knowledge`（排除 frontmatter）剩下的逐條說明
4. 沒有空列點、空括號、行尾多餘標點；`git diff --stat` 只有 `content/knowledge/` 和新腳本
5. `node scripts/build-knowledge.mjs` 通過；抽 5 頁（含 observation-communication、dialysis-crrt、pediatric-genitourinary）用 dev server 或建置結果看過，截圖放 `docs/specs/reports/`
6. 3,000 人用量：純靜態內容，不增加讀寫

## 不做

- 不改資料庫、不部署、不合併
- 不重寫內容、不補新來源
- 不改 AGENTS.md／positioning（A 已改規則）
