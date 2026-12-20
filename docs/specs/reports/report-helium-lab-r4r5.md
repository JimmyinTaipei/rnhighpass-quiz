# report-helium-lab-r4r5

> 分支：`helium-lab-r4r5`（從 `main` `7f6c50df` 開）｜製作與自審：Antigravity Helium（high）｜日期：2026-12-20
> 範圍：只改知識庫內容、建置產物、掃描報告、清單、截圖與本報告；不改程式、`taxonomy.yml`（`diagnostic-imaging` 已於 R3 建妥）、不部署、不合併

## 1. 改了哪些檔

### 新增知識頁（7 篇）

- **第 4 輪（R4，4 篇）**
  - `content/knowledge/lab/blood-culture.md`（源自 `r4-blood-culture.md`）：移除文末待核對清單與交回前自檢，保留內文「待核對」標記（26 處／24 行）；修正第 34 行 `(8–10 mL)` 半形括號
  - `content/knowledge/lab/lumbar-puncture-csf.md`（源自 `r4-lumbar-puncture-csf.md`）：移除文末待核對清單與交回前自檢，保留內文「待核對」標記（36 處／21 行）
  - `content/knowledge/lab/stool-analysis.md`（源自 `r4-stool-analysis.md`）：移除文末待核對清單與交回前自檢，保留內文「待核對」標記（39 處／30 行）；微調表格 `≥20 μg/g，避高溫` 分隔
  - `content/knowledge/lab/urine-culture.md`（源自 `r4-urine-culture.md`）：移除文末待核對清單與交回前自檢，保留內文「待核對」標記（28 處／23 行）；修正 `kb-urine-culture-cutoffs` 表格「留置導尿管 CAUTI」列之跳脫直線 `\|` → `|`，恢復 4 欄對齊
- **第 5 輪（R5，3 篇）**
  - `content/knowledge/lab/eeg.md`（源自 `r5-eeg.md`）：移除文末待核對清單與交回前自檢，保留內文「待核對」標記（11 處／9 行）；睡眠剝奪補註「各指引不一，依院所規定」；MedlinePlus 連結整理為 Markdown 連結
  - `content/knowledge/lab/nuclear-medicine.md`（源自 `r5-nuclear-medicine.md`）：`system: fundamentals` 補 `group: diagnostic-imaging`（`taxonomy.yml` 已有該群組，未改動）；移除文末待核對清單與交回前自檢，保留內文「待核對」標記（32 處／27 行）；抗甲狀腺藥停藥天數與 FDG 後哺乳時數補寫範圍並註「各指引不一，依院所規定」；I-131 30 mCi 維持台灣醫院實務寫法＋「法規原文待核對」；3 處裸網址整理為 Markdown 連結
  - `content/knowledge/lab/pulmonary-function-test.md`（源自 `r5-pulmonary-function-test.md`）：移除文末待核對清單與交回前自檢，保留內文「待核對」標記（33 處／29 行）

### 修改既有知識頁（13 篇，單一來源精簡與互連）

| 檔案 | 主要調整 | 錨點／考題／表 ID（main → 分支） |
| --- | --- | --- |
| `content/knowledge/lab/urinalysis.md` | `#culture` 縮為摘要＋`[[urine-culture]]`；導尿管與 `#related` 補連 `[[urine-culture]]` | 16→16 / 5→5 / 4→4 |
| `content/knowledge/lab/culture-and-sensitivity.md` | `#blood-culture`、`#urine-culture`、`#midstream`、`#catheter-specimen`、`#urine-colony-count`、`#contamination`、`#stool`（保留蟯蟲）縮為摘要／摘要表＋連至新頁；修正 L147 `(gFOBT／FIT)` 半形括號 | 23→23 / 10→10 / 5→5 |
| `content/knowledge/disease/colorectal-cancer.md` | `#guaiac-fobt` 縮為摘要＋`[[stool-analysis#fobt-fit]]`；`#screening` 補連 `[[stool-analysis#crc-screening]]`（`#colonoscopy` 留待 R6） | 19→19 / 12→12 / 3→3 |
| `content/knowledge/procedure/bowel-elimination.md` | 前言與 `#diagnostic-tests` 補連 `[[stool-analysis]]` | 39→39 / 16→16 / 12→12 |
| `content/knowledge/disease/cns-infections.md` | `#csf` 保留腦膜炎鑑別表並連 `[[lumbar-puncture-csf#normal-values]]`；`#lumbar-puncture` 縮為摘要表＋新舊說明連 `[[lumbar-puncture-csf]]` | 18→18 / 10→10 / 4→4 |
| `content/knowledge/physiology/brain-anatomy.md` | `#csf-values` 縮為 2 列摘要表（沿用原 ID）連 `[[lumbar-puncture-csf#normal-values]]`；`#csf-procedures` 腰穿縮摘要（保留腦池穿刺）；`#eeg` 保留波形生理表並連 `[[eeg]]` | 47→47 / 15→15 / 14→14 |
| `content/knowledge/disease/sepsis.md` | `#diagnosis`、`#nursing` 與碘酒備註改連 `[[blood-culture]]`／`[[blood-culture#disinfection]]` | 14→14 / 8→8 / 3→3 |
| `content/knowledge/care/neuro-assessment.md` | `#diagnostics` 表之 PET／SPECT 連 `[[nuclear-medicine#fdg-pet]]`／`[[nuclear-medicine#spect]]`，EEG 改連 `[[eeg]]` 並精簡；腰穿條目精簡連 `[[lumbar-puncture-csf]]` | 22→22 / 13→13 / 8→8 |
| `content/knowledge/physiology/ventilation-mechanics.md` | `#spirometry` 保留生理比較表，臨床檢查準備改連 `[[pulmonary-function-test]]` | 17→17 / 8→8 / 7→7 |
| `content/knowledge/disease/asthma.md` | `#spirometry` 保留氣喘切點表並連 `[[pulmonary-function-test]]`；`#pef` 補連 `[[pulmonary-function-test#pefr]]` | 32→32 / 9→9 / 8→8 |
| `content/knowledge/care/respiratory-assessment.md` | `#imaging` 之 V/Q 連 `[[nuclear-medicine#vq-scan]]`、肺功能縮摘要連 `[[pulmonary-function-test]]`、PEF 連 `[[asthma#pef]]` 與 `[[pulmonary-function-test#pefr]]`（`#bronchoscopy`／`#thoracentesis` 留待 R6） | 29→29 / 15→15 / 10→10 |
| `content/knowledge/lab/imaging-overview.md` | `#prep-and-post-care` 核醫段落縮摘要連 `[[nuclear-medicine#preparation]]`／`[[nuclear-medicine#radiation-safety]]`；`#modalities` 與 `#related` 補連 `[[nuclear-medicine]]` | 14→14 / 0→0 / 2→2 |
| `content/knowledge/disease/epilepsy.md` | `#summary` 與 `#classification` 補連 `[[eeg]]` | 10→10 / 5→5 / 1→1 |

### 建置產物、掃描報告、清單與截圖

- `node scripts/build-knowledge.mjs` 更新：`public/knowledge-data/`、`src/data/knowledge/`
- `python3 scripts/source-scan.py` 更新：`docs/uptodate-scan.md`
- `docs/specs/checklist.md`：第三節第 4 項「檢驗頁擴充」下加一行狀態（未打勾）
- `docs/specs/reports/helium-lab-r4r5-*.png`：20 張 1440px 淺色截圖

## 2. slug 修正與拍板落實

- **slug 修正（`review-r4-r8.md` 第二節）**：7 檔錯誤 slug 皆在 R6–R8，R4＋R5 共 7 篇新頁皆無不存在之 `[[slug]]`（`build-knowledge.mjs` 全過）
- **本包拍板（A 12-20）**：
  1. **R4**：柏油便 50–100 mL、SPA 單一切點、夾管分鐘、CHG 乾燥秒數皆維持原數字＋「待核對」進站，未自行改數（註：對話中同步收到 Muse 另份交接清單建議「非考點操作細節去數字化」，本包仍嚴格依 A 12-20 拍板保留待核對，後續若要改寫請 A 再指示）
  2. **R5**：睡眠剝奪、抗甲狀腺藥停藥天數（2–7 天，至少 3 天）、FDG 後哺乳時數（4–12 小時）皆寫成範圍並註「依院所規定」；I-131 超過 30 mCi 與核醫劑量維持醫院實務寫法＋「待核對」
- **同前綴清單分層**：腳本掃描 7 篇新頁之連續「檢查前／中／後、術前／後、給藥前／後、採檢前／後、穿刺前／後」列表項，0 組違規

## 3. 剩餘「待核對」統計（7 篇新頁）

| 檔案 | 「待核對」出現次數 | 行數 |
| --- | ---: | ---: |
| `content/knowledge/lab/blood-culture.md` | 26 | 24 |
| `content/knowledge/lab/lumbar-puncture-csf.md` | 36 | 21 |
| `content/knowledge/lab/stool-analysis.md` | 39 | 30 |
| `content/knowledge/lab/urine-culture.md` | 28 | 23 |
| `content/knowledge/lab/eeg.md` | 11 | 9 |
| `content/knowledge/lab/nuclear-medicine.md` | 32 | 27 |
| `content/knowledge/lab/pulmonary-function-test.md` | 33 | 29 |
| **合計** | **205** | **163** |

## 4. 檢查與驗證結果

| 項目 | 結果 | 說明 |
| --- | --- | --- |
| `node scripts/build-knowledge.mjs` | 通過 | 知識庫 422 篇（+7）、6,153 個知識點、4,454 條連結、62 個嵌入、3,206 個考題欄位；章節對照 660/660 H2、162/162 章涵蓋；9,210 題一致 |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | `12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過`；放行 0 章、未列入清單警告 0 筆 |
| `python3 scripts/source-scan.py` | 通過 | `{'無重疊': 422}`（本機無 `相關資源/` UpToDate 匯出檔，僅檢查形似字元） |
| `python3 scripts/normalize-punctuation.py`（dry-run） | 通過 | 本包 20 檔 0 筆待修；全站剩餘 5 檔 12 行皆為既有網址內括號誤判（與 R3 相同） |
| 既有頁 `{#...}`／`::questions`／`:::table{#kb-...}` 比對 `main` | 通過 | 13 篇修改頁全部 0 遺失 |
| 截圖（1440px 淺色，3400 埠，`/learn/<slug>`） | 通過 | 20 張皆 `consoleErrors: []`、`exceptions: []`；截後已關閉 dev server 並刪除 `.next` |

## 5. 截圖清單（`docs/specs/reports/`，20 張）

- 新頁（7）：`helium-lab-r4r5-blood-culture-light-1440.png`、`helium-lab-r4r5-lumbar-puncture-csf-light-1440.png`、`helium-lab-r4r5-stool-analysis-light-1440.png`、`helium-lab-r4r5-urine-culture-light-1440.png`、`helium-lab-r4r5-eeg-light-1440.png`、`helium-lab-r4r5-nuclear-medicine-light-1440.png`、`helium-lab-r4r5-pulmonary-function-test-light-1440.png`
- 既有頁（13）：`helium-lab-r4r5-urinalysis-light-1440.png`、`helium-lab-r4r5-culture-and-sensitivity-light-1440.png`、`helium-lab-r4r5-colorectal-cancer-light-1440.png`、`helium-lab-r4r5-bowel-elimination-light-1440.png`、`helium-lab-r4r5-cns-infections-light-1440.png`、`helium-lab-r4r5-brain-anatomy-light-1440.png`、`helium-lab-r4r5-sepsis-light-1440.png`、`helium-lab-r4r5-neuro-assessment-light-1440.png`、`helium-lab-r4r5-ventilation-mechanics-light-1440.png`、`helium-lab-r4r5-asthma-light-1440.png`、`helium-lab-r4r5-respiratory-assessment-light-1440.png`、`helium-lab-r4r5-imaging-overview-light-1440.png`、`helium-lab-r4r5-epilepsy-light-1440.png`
- 已目視抽查 7 篇新頁與 4 篇關鍵既有頁（`imaging-overview`、`urinalysis`、`culture-and-sensitivity`、`neuro-assessment`）：群組階層（`nuclear-medicine` 歸於 `影像與放射檢查`、顯示「其他影像與放射檢查 5 頁」）、引用計數、目錄與表格排版皆正常

## 6. 自審結論

- 僅改內容、建置產物、掃描報告、清單、截圖與本報告；未改程式、未改 `taxonomy.yml`、未部署、未合併
- 7 篇新頁與 13 篇既有頁全數完成單一來源互連與精簡，錨點／考題／表格 ID 零遺失，所有驗證與 20 張截圖通過
- 已 commit 至 `helium-lab-r4r5`，停下來等 A 審核
