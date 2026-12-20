# report-helium-lab-r3

> 分支：`helium-lab-r3`（從 `main` 開）｜製作與自審：Antigravity Helium（high）｜日期：2026-12-20
> 範圍：只改知識庫內容、`taxonomy.yml`、建置產物、掃描報告、清單與本報告，不改程式、不部署、不合併

## 1. 改了哪些檔

### 分類表調整
- `content/knowledge/taxonomy.yml`：`fundamentals` → `groups` 新增 `{ id: diagnostic-imaging, name: 影像與放射檢查, type: lab }`
- `chest-xray.md` 主分類為 `respiratory`，未加 `group`、未改 `system`

### 新增知識頁（4 篇，皆加 `group: diagnostic-imaging`）
- `content/knowledge/lab/ct-scan.md`（源自 `r3-ct-scan.md`）：移除文末 `## 待核對清單 {#pending-verification}` 與 `### 交回前自檢結果`，保留內文「待核對」標記（25 處／21 行）；鉛護裙段落補齊國考舊答案與現行 AAPM 指引對照；metformin、禁食、過敏與 CA-AKI 維持「國考舊答案＋現行指引加註」
- `content/knowledge/lab/mri.md`（源自 `r3-mri.md`）：移除文末待核對清單與交回前自檢，保留內文「待核對」標記（14 處／14 行）；心律調節器與 ICD 維持「國考舊答案＋現行 MR Conditional 加註」
- `content/knowledge/lab/ultrasound.md`（源自 `r3-ultrasound.md`）：移除文末待核對清單與交回前自檢，保留內文「待核對」標記（12 處／12 行）；修正第 95 行巢狀括號全半形
- `content/knowledge/lab/xray-common-sites.md`（源自 `r3-xray-common-sites.md`）：移除文末待核對清單與交回前自檢，保留內文「待核對」標記（9 處／8 行）；KUB／腹部 X 光 0.7 mSv 改引 Mettler FA et al. 2008（見第 2 節）

### 修改既有知識頁（3 篇，單一來源互連與精簡）
- `content/knowledge/lab/imaging-overview.md`：frontmatter 加 `group: diagnostic-imaging`；`#contrast-safety`、`#mri-safety`、`#prep-and-post-care`（CT／MRI／US／X 光部分，NM 維持不變）、`#pitfalls` 重複細項縮成摘要＋連至 4 篇新詳頁；`#modalities` 與 `#related` 補齊 `[[xray-common-sites]]`、`[[ct-scan]]`、`[[mri]]`、`[[ultrasound]]`、`[[renal-function-tests]]`、`[[creatinine-egfr]]`；全部 14 個 `{#id}` 與 2 張 `kb-` 表 ID 保留
- `content/knowledge/care/neuro-assessment.md`：`#diagnostics` 表中 CT、MRI 改連 `[[ct-scan]]`、`[[mri]]` 並將重複護理細節縮成摘要；EEG 列亦補連 `[[ct-scan|CT]]／[[mri|MRI]]`；`updated` 改為 `2026-12-20`；全部 22 個 `{#id}`、13 個 `::questions`、8 張 `kb-` 表 ID 保留
- `content/knowledge/lab/urologic-diagnostic-procedures.md`：`#summary`、`#comparison`、`#contrast`、`#related` 互連 `[[xray-common-sites#kub]]`、`[[xray-common-sites]]`、`[[ct-scan#contrast-and-safety]]`、`[[ct-scan#medications-and-thyroid]]`、`[[ct-scan]]`、`[[mri]]`；`#contrast` 保留泌尿檢查常考精簡要點與既有錨點（供 `acute-kidney-injury.md` 連結）；`updated` 改為 `2026-12-20`；全部 9 個 `{#id}`、4 個 `::questions`、1 張 `kb-` 表 ID 保留

### 建置產物、掃描報告、清單與截圖
- `node scripts/build-knowledge.mjs` 更新：`public/knowledge-data/articles/*.json`、`public/knowledge-data/search.json`、`public/knowledge-data/table-index.json`、`src/data/knowledge/{article-slugs.ts,index.json,taxonomy.json}`
- `python3 scripts/source-scan.py` 更新：`docs/uptodate-scan.md`
- `docs/specs/checklist.md`：第三節檢驗頁擴充下新增一行狀態（不打勾）
- `docs/specs/reports/helium-lab-r3-*.png`：6 張 1440px 淺色截圖

## 2. 兩項小拍板處理結果

1. **KUB／腹部 X 光約 0.7 mSv**：
   - 以 NCBI E-utilities 驗證 PubMed 18566177 書目屬實（Mettler FA Jr, Huda W, Yoshizumi TT, Mahesh M. *Effective doses in radiology and diagnostic nuclear medicine: a catalog.* *Radiology* 2008;248(1):254-263, DOI: `10.1148/radiol.2481071451`），無 PMC 全文
   - 嘗試直接開啟 `https://pubs.rsna.org/doi/10.1148/radiol.2481071451` 時遭遇 Cloudflare 防爬蟲驗證（HTTP 403 `cf-mitigated: challenge`），未繞過驗證
   - 搜尋結果摘要（`rsna.org`、`researchgate.net`）一致指出 Table 1 的 Abdomen 平均有效劑量為 0.7 mSv（文獻範圍 0.04–1.1 mSv），但因**未能直接開啟原文表格**，依拍板規則已在 `xray-common-sites.md` 改引 Mettler 2008（含 DOI 與 PubMed 連結並加入 `references`），**數字不改、暫保留「待核對」**
2. **急性出血 HU +50～+80、探頭頻率、TI／MI 上限**：照拍板接受「待核對」進站，未改寫

## 3. 剩餘「待核對」統計（4 篇新頁）

| 檔案 | 「待核對」出現次數 | 行數 |
| --- | ---: | ---: |
| `content/knowledge/lab/ct-scan.md` | 25 | 21 |
| `content/knowledge/lab/mri.md` | 14 | 14 |
| `content/knowledge/lab/ultrasound.md` | 12 | 12 |
| `content/knowledge/lab/xray-common-sites.md` | 9 | 8 |
| **合計** | **60** | **55** |

## 4. 檢查與驗證結果

| 項目 | 結果 | 說明 |
| --- | --- | --- |
| `node scripts/build-knowledge.mjs` | 通過 | 知識庫 415 篇、6,072 個知識點、4,264 條連結、62 個嵌入、3,206 個考題欄位；章節對照 660/660 H2、162/162 章涵蓋；靜態題數 9,210 題一致 |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | `12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過`；放行 0 章、未列入清單警告 0 筆 |
| `python3 scripts/source-scan.py` | 通過 | `{'無重疊': 415}`（本機無 `相關資源/` UpToDate 匯出檔，僅檢查形似字元） |
| `python3 scripts/normalize-punctuation.py`（dry-run） | 通過 | 本輪 7 檔為 `0 個檔、0 行有變動`；全站 dry-run 剩餘 5 檔 12 行皆為既有網址內括號誤判（`anc`、`platelet`、`wbc`、`schizophrenia` 等） |
| 既有頁 `{#...}`／`::questions`／表格 ID 比對 `main` | 通過 | `imaging-overview`（14/0/2）、`neuro-assessment`（22/13/8）、`urologic-diagnostic-procedures`（9/4/1）皆 0 遺失 |
| 截圖（1440px 淺色，3400 埠） | 通過 | 6 張皆 `consoleErrors: []`、`exceptions: []`，截後已關閉 dev server 並刪除 `.next` |

截圖清單（`docs/specs/reports/`）：
- `helium-lab-r3-ct-scan-light-1440.png`（顯示群組「影像與放射檢查」、被 6 頁引用、其他影像與放射檢查 4 頁）
- `helium-lab-r3-mri-light-1440.png`（顯示群組「影像與放射檢查」、被 6 頁引用、其他影像與放射檢查 4 頁）
- `helium-lab-r3-ultrasound-light-1440.png`（顯示群組「影像與放射檢查」、被 4 頁引用、其他影像與放射檢查 4 頁）
- `helium-lab-r3-xray-common-sites-light-1440.png`（顯示群組「影像與放射檢查」、被 4 頁引用、其他影像與放射檢查 4 頁）
- `helium-lab-r3-imaging-overview-light-1440.png`（顯示群組「影像與放射檢查」、被 6 頁引用、目錄與比較表正常）
- `helium-lab-r3-neuro-assessment-light-1440.png`（顯示神經系統評估、相關考題 7 題、被 8 頁引用、目錄 6 節完整）

## 5. 自審結論

- 範圍合規：僅改知識庫內容、`taxonomy.yml`、建置產物、掃描報告、清單、截圖與本報告；未改程式、未部署、未合併
- 單一來源、群組與拍板：新群組 `diagnostic-imaging` 已建並掛在 4 篇新頁與 `imaging-overview`（`chest-xray` 保持 `respiratory` 不動）；3 篇既有頁完成互連與精簡且零錨點遺失；兩項小拍板全數依規則處理
- 已 commit 至 `helium-lab-r3`，待 A 審核
