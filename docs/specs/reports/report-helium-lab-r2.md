# report-helium-lab-r2

> 分支：`helium-lab-r2`（從 `main` 開）｜製作與自審：Antigravity Helium（high）｜日期：2026-12-20
> 範圍：只改知識庫內容、建置產物、掃描報告、清單與本報告，不改程式、不部署、不合併

## 1. 改了哪些檔

### 新增知識頁（4 篇）
- `content/knowledge/lab/anc.md`（源自 `r2-anc.md`）：移除 `## 待核對清單 {#pending-verification}` 與 `### 交回前自檢結果 {#self-check}`，保留內文 6 處「待核對」標記（含拍板 (3) 化療暫緩慣例 WBC 1,500／ANC 1,000）；`## 分級與感染風險 {#grading}` 獨立成段供 `cancer-treatment-toxicities` 嵌入
- `content/knowledge/lab/platelet.md`（源自 `r2-platelet.md`）：移除 `## 待核對清單` 與 `### 交回前自檢結果`，保留內文未查實之「待核對」標記；套用 12-20 拍板 (1)（國考輸注切點寫主文、2025 AABB 新版切點寫成「現行指引」加註並附來源）與拍板 (2)（血小板過多 `≥ 450,000/μL` 改引 WHO 2016 Blood PMID 27069254 與 WHO 2022 Leukemia 第 5 版 PMID 35732831；`> 1,000,000/μL` 維持「待核對」）；順手修正 `kb-platelet-interferences` 重複文字「改藍頭檸檬酸鈉管」
- `content/knowledge/lab/hemoglobin-rbc.md`（源自 `r2-hemoglobin-rbc.md`）：移除 `## 待核對清單` 與 `### 交回前自檢`，保留內文「待核對」標記；於孕婦海洋性貧血篩檢表補註補助辦法「夫妻均低於 80 fL」邊界寫法差異（待核對）；修正 1 處括號全半形（`MCV、MCH、MCHC、RDW`）
- `content/knowledge/lab/creatinine-egfr.md`（源自 `r2-creatinine-egfr.md`）：移除 `## 待核對清單` 與 `### 交回前自檢結果`，保留內文「待核對」標記（含拍板 (3)「GFR 喪失約 50% 以上血清 Cr 才明顯上升」）；修正 `ckd-staging` 段中 A1–A3 白蛋白尿分級連結（`[[renal-function-tests]]` → `[[uacr]]`）；修正 6 處非網址括號全半形

### 修改既有知識頁（4 篇，單一來源同步精簡）
- `content/knowledge/lab/complete-blood-count.md`：保留全部 `{#id}`、全部 `::questions{ids="..."}` 與 7 張 `kb-complete-blood-count-*` 表 ID（以精簡摘要表保留原 id，通過 baseline 檢查）；`#anc` 與 `#anc-examples` 改摘要＋`[[anc]]`／`[[anc#calculation-practice]]`；`#anemia`、`#hematocrit` 改摘要＋`[[hemoglobin-rbc]]`；`#platelets` 改摘要＋`[[platelet]]`；`#chemotherapy` 暫緩門檻加註「待核對」並連回 `[[anc#clinical-significance]]` 與 `[[platelet#risk-grading]]`
- `content/knowledge/care/cancer-treatment-toxicities.md`：`![[complete-blood-count#anc]]` 改嵌 `![[anc#grading]]`；血小板分級與輸注門檻改連 `[[platelet#risk-grading]]`
- `content/knowledge/lab/wbc.md`：`#anc` 與 `#related` 的 `[[complete-blood-count#anc]]` 改連 `[[anc]]`（說明文字同步改指絕對嗜中性白血球數頁）；`#nursing-care` 血小板加壓連結改指 `[[platelet]]`
- `content/knowledge/lab/renal-function-tests.md`：保留 `#bun`、`#bun-cr-ratio`、`#reference-range`、`#interference`、全部 `{#id}` 與 `::questions{ids="..."}`；`#creatinine`、`#ccr`、`#egfr`（沿用原表 id `kb-renal-function-tests-egfr-4089f172` 改摘要表）縮為摘要＋`[[creatinine-egfr]]` 並註記「GFR 喪失約 50% 以上（待核對）」；`#related` 補連 `[[creatinine-egfr]]`；`updated` 改為 `2026-12-20`

### 建置產物、掃描報告、清單與截圖
- `node scripts/build-knowledge.mjs` 產生／更新：`public/knowledge-data/articles/*.json`、`public/knowledge-data/search.json`、`public/knowledge-data/table-index.json`、`src/data/knowledge/{article-slugs.ts,index.json,taxonomy.json}`
- `python3 scripts/source-scan.py` 更新：`docs/uptodate-scan.md`
- `docs/specs/checklist.md`：第三節第 4 項下新增狀態行（不打勾）
- `docs/specs/reports/helium-lab-r2-*.png`：7 張 1440px 截圖

## 2. 驗證結果

| 項目 | 結果 | 說明 |
| --- | --- | --- |
| `node scripts/build-knowledge.mjs` | 通過 | 知識庫 411 篇、5,982 個知識點、4,108 條連結、62 個嵌入、3,206 個考題欄位；章節對照 660/660 H2、162/162 章涵蓋；靜態題數 9,210 題一致 |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | `12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過`；未列入清單警告 0 筆 |
| `python3 scripts/source-scan.py` | 通過 | `{'無重疊': 411}`（註：本機無 `相關資源/` UpToDate 匯出檔，僅執行形似字元檢查） |
| `python3 scripts/normalize-punctuation.py`（dry-run） | 已處理 | 8 檔內所有非網址標點問題皆已修正；複掃剩餘 10 行（`anc.md` 5、`platelet.md` 2、`wbc.md` 3）皆為腳本誤判台大癌醫 PDF 網址內 `(Hematology%20and%20Coagulation%20)`，未改寫以避免破壞連結 |
| 拍板 (1)(2)(3) 檢查 | 通過 | 血小板輸注切點已照「國考放主文、2025 指引加註」；`≥ 450,000/μL` 已引 WHO PubMed（27069254、35732831）並以 NCBI E-utilities 驗證書目與 PMC9252913 全文脈絡，`> 1,000,000/μL` 維持待核對；「GFR 喪失約 50%」與化療暫緩慣例保留並標待核對 |
| 頁面截圖與渲染檢查（1440px） | 通過 | 以 `node --experimental-websocket scripts/shot.mjs`（本機 Node v20.13.1）擷取 7 張，`consoleErrors: []`、`exceptions: []` |

截圖清單（`docs/specs/reports/`）：
- `helium-lab-r2-anc-light-1440.png`（`/learn/anc`：被 5 頁引用、10 節目錄完整、表格與連結正常）
- `helium-lab-r2-platelet-light-1440.png`（`/learn/platelet`：被 5 頁引用、7 節目錄完整）
- `helium-lab-r2-hemoglobin-rbc-light-1440.png`（`/learn/hemoglobin-rbc`：被 3 頁引用、10 節目錄完整）
- `helium-lab-r2-creatinine-egfr-light-1440.png`（`/learn/creatinine-egfr`：被 1 頁引用、10 節目錄完整）
- `helium-lab-r2-complete-blood-count-light-1440.png`（`/learn/complete-blood-count`：相關考題 24 題、被 21 頁引用、目錄與原錨點完整）
- `helium-lab-r2-renal-function-tests-light-1440.png`（`/learn/renal-function-tests`：相關考題 22 題、被 8 頁引用、BUN 與 BUN/Cr 保留原頁）
- `helium-lab-r2-cancer-treatment-toxicities-light-1440.png`（`/learn/cancer-treatment-toxicities`：二、(一) 正確顯示藍線嵌入「分級與感染風險 來自（絕對嗜中性白血球數）」）

## 3. 觀察與補充說明

1. **CBC 與腎功能表 ID 保留方式**：比照第 1 輪做法，`complete-blood-count.md` 的 `#anc`、`#anc-examples`、`#anemia`、`#platelets` 及 `renal-function-tests.md` 的 `#egfr` 皆沿用原 `kb-` 表 ID 改為 1–2 列摘要表＋連結至新詳頁，同時滿足「單一來源精簡」與「`check-chapter-reading.mjs --baseline` CBC 三錨七表通過」。
2. **其他連入舊錨點的頁未擴改**：全站 grep 仍有多頁以一般文字連結指向 `complete-blood-count#platelets`／`#anemia`、`renal-function-tests#creatinine`／`#ccr`／`#egfr`（如 `anemias`、`bleeding-disorders`、`chronic-kidney-disease`、`acute-kidney-injury`、`urinalysis`、`coagulation-tests`、`kidney-urinary-physiology`、`thrombosis-embolism-infarction`、`blood-hemostasis`、`single-gene-disorders`），因原錨點全數保留為摘要＋連結，連結皆有效且不影響本輪範圍；後續輪次可依需要再統一改直連新詳頁。
3. **`anc.md` 裸網址欄位寬度**：`kb-anc-overview` 表內使用台大癌醫長裸網址，桌機版靠表內水平捲動顯示，不破版；後續可比照 `platelet.md` 改為 Markdown 文字連結以提升閱讀性。

## 4. 自審結論

- 範圍合規：僅改知識庫 markdown、建置產物、掃描報告、清單、截圖與本報告；零程式碼變動、未部署、未合併
- 單一來源與拍板：4 篇新頁落地、4 篇關聯頁同步精簡與改嵌 `![[anc#grading]]`、三項 12-20 拍板全數落實
- 待 A 審核：請確認 `platelet.md` 新舊切點呈現、WHO 兩篇 PubMed 引用、`complete-blood-count.md` 與 `renal-function-tests.md` 摘要表保留方式；通過後可合併 `main`（本機已關 dev server 並刪除 `.next`）
