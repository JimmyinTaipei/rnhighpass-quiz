# report-helium-lab-r7r8

> 分支：`helium-lab-r7r8`（從 `helium-lab-r6` 開）｜製作與自審：Antigravity Helium（high）｜日期：2026-12-20
> 範圍：只改知識庫內容、建置產物、掃描報告、清單、截圖與本報告，不改程式、不改 `taxonomy.yml`、不部署、不合併

## 1. 改了哪些檔

### R7 新增與補強（4 篇）
- `content/knowledge/lab/bilirubin.md`（新，源自 `r7-bilirubin.md`）：移除待核對清單與自檢；補 AAP 2022、MedlinePlus、Gilbert (J Hepatol) 來源連結；AAP 2022 光療維持「查表判讀胎齡、出生小時數與神經毒性危險因子曲線，不抄二手表」；`[[anemia]]` → `[[anemias]]`；修正 `（UGT1A1 活性降）` 全形括號
- `content/knowledge/lab/pt-inr-aptt.md`（新，源自 `r7-pt-inr-aptt.md`）：移除待核對清單與自檢；保留 warfarin INR 目標分層（AF／VTE 2.0–3.0、機械主動脈瓣無風險 2.0–3.0、有風險或二尖瓣 2.5–3.5）、藍頭管 9:1、輕倒轉 3–5 次、Hct 大於 55% 調整、肝素 1.5–2.5 倍或 anti-Xa 0.30–0.70（6 小時複查標待核對），並補回 `coagulation-tests.md` 國考重點（protamine vs 維生素 K、阻塞／溶血性黃疸 PT、PT 20 秒、低血鈣第 IV 因子）
- `content/knowledge/lab/liver-function.md`（補強覆蓋既有頁，源自 `r7-liver-function.md`）：移除待核對清單、自檢與舊華杏課本引用；保留全部原有 `aliases`、`chapters`、5 個 `{#id}`（另新增 `#related`）、2 張原 `kb-` 表 ID、`::questions`（10 題）；保留 ACG 2024 澱粉酶／脂肪酶 ≥3× ULN、臺大醫院血氨冰浴 30 分鐘 SOP、雷氏症候群、抗結核藥與 PT 維生素 K 鑑別、白蛋白半衰期 14–21 天（PubMed 30252336）；統一 `MedlinePlus` 參考值並修正表格括號
- `content/knowledge/lab/thyroid-function-tests.md`（補強覆蓋既有頁，源自 `r7-thyroid-function-tests.md`）：移除待核對清單、自檢與舊 OpenStax／國考書引用；保留全部原有 `aliases`、`chapters`、7 個 `{#id}`（另新增 `#related`）、2 張原 `kb-` 表 ID、3 個 `::questions`；TSH／FT4 並列國考約略值（0.4–4.0／0.8–1.8）與 MedlinePlus 區間（0.4–4.8／0.8–1.9）；保留第二孕期 TBG 最高、FDA Biotin 停 ≥48 小時、衛福部與國健署滿 48 小時篩檢（進食滿 24 小時註明官方原文未見固定時數、待核對）；修正 `（48 小時）` 全形括號

### R8 新增（5 篇）
- `content/knowledge/lab/electrolytes-overview.md`（新，源自 `r8-electrolytes-overview.md`）：移除待核對清單與自檢；`[[acid-base-labs]]` → `[[abg]]`，並完整串連 `[[sodium]]`、`[[potassium]]`、`[[calcium-phosphate]]`、`[[abg]]`；鉀參考值並列國考約略 `3.5–5.0 mEq/L` 與 MedlinePlus `3.7–5.2 mEq/L`；補 UK Kidney Association 靜脈鈣作用時間來源
- `content/knowledge/lab/liver-biopsy.md`（新，源自 `r8-liver-biopsy.md`）：移除待核對清單與自檢；補回 `gi-diagnostic-procedures.md#liver-biopsy` 國考 112-1_MS_012 考點（右側第 8–9 肋間、深吐氣閉氣 5–10 秒、右側臥壓沙袋 4–6 小時、絕對臥床 24 小時、1 星期內避提重物激烈運動），並附 AASLD 密集觀察 2–4 小時與 PMC7398479 凝血門檻（依院所流程／待核對）；修正內文 `weights/time` 為「重量與時間」
- `content/knowledge/lab/pancreatic-enzymes.md`（新，源自 `r8-pancreatic-enzymes.md`）：移除待核對清單與自檢；補 ACG 2024 適度目標導向輸液（乳酸林格優先）、輕症 24–48 小時早期低脂飲食、嗎啡非絕對禁忌（PubMed 11316181）與國考 24 小時雙酵素升高／血鈣降重點
- `content/knowledge/lab/renal-biopsy.md`（新，源自 `r8-renal-biopsy.md`）：移除待核對清單與自檢；補回 `urologic-diagnostic-procedures.md#renal-biopsy` 國考 111-1-內外-66 答案 B（第 12 肋骨與腸骨嵴中間）、早期確診慢性腎絲球腎炎、非截石臥位、閉氣約 10 秒、加壓 20 分鐘、2 週避提重物與舊絕對臥床 6 小時／砂袋 6–8 小時／臥床 24 小時，並附臺大醫院衛教（凝血正常躺 6、異常 24 小時）
- `content/knowledge/lab/sodium.md`（新，源自 `r8-sodium.md`）：移除待核對清單與自檢；保留分層矯正上限（一般 24h ≤10、48h ≤18 mEq/L，高風險 24h ≤8 mEq/L，PubMed 42824684）並明確加列「國考常見答案：24 小時內不超過 8～12 mEq/L」；補 SIADH 判準來源（PMC11975258）

### 既有頁精簡與跨輪互連（6 篇，含 R6 兩篇補接 `pt-inr-aptt`）
- `content/knowledge/lab/coagulation-tests.md`：`#tests` PT／INR／aPTT 列縮成摘要並連至 `[[pt-inr-aptt]]`；保留全部 6 個 `{#id}`、2 張 `kb-` 表 ID、2 個 `::questions`
- `content/knowledge/physiology/fluid-electrolytes.md`：`#electrolytes` 連至 `[[electrolytes-overview]]`、`[[sodium]]`；`#sodium`、`#hyponatremia`、`#hypernatremia` 保留生理機轉與 2 列摘要表（沿用原表 ID），檢驗採檢／假性低血鈉／矯正護理改連 `[[sodium]]`；保留全部 15 個 `{#id}`、9 張 `kb-` 表 ID、8 個 `::questions`
- `content/knowledge/lab/gi-diagnostic-procedures.md`：`#liver-biopsy` 縮成 2 行摘要＋`[[liver-biopsy]]`；保留全部 8 個 `{#id}`、1 張 `kb-` 表 ID、5 個 `::questions`
- `content/knowledge/lab/urologic-diagnostic-procedures.md`：`#renal-biopsy` 縮成 2 行摘要＋`[[renal-biopsy]]`；保留全部 8 個 `{#id}`、1 張 `kb-` 表 ID、4 個 `::questions`
- `content/knowledge/lab/bone-marrow-exam.md`（R6 補接）：`[[coagulation-tests|凝血]]` → `[[pt-inr-aptt|凝血]]`
- `content/knowledge/lab/egd.md`（R6 補接）：`[[coagulation-tests|凝血]]` → `[[pt-inr-aptt|凝血]]`（2 處）

### 建置產物、掃描報告、清單與截圖
- `node scripts/build-knowledge.mjs` 更新：`public/knowledge-data/`、`src/data/knowledge/`
- `python3 scripts/source-scan.py` 更新：`docs/uptodate-scan.md`
- `docs/specs/checklist.md`：第三節第 4 項「檢驗頁擴充」下新增一行狀態（不打勾）
- `docs/specs/reports/helium-lab-r6-*.png`（9 張）與 `helium-lab-r7r8-*.png`（13 張），共 22 張 1440px 淺色截圖

## 2. 本包拍板與 slug 修正

1. **TSH／FT4 與鉀參考值**：皆採國考約略值＋MedlinePlus 區間並列加註
2. **AAP 2022 光療曲線**：維持「查表判讀，不抄二手表」
3. **無單一權威時數**：肝素 6 小時複查、新生兒篩檢「餵食滿 24 小時」、肝腎切片觀察與臥床時數皆標「待核對」或「依院所流程」
4. **低鈉矯正**：採分層上限並加列「國考常見答案：24 小時內不超過 8～12 mEq/L」
5. **站內連結 slug 修正**（依 `review-r4-r8.md` 第二節）：
   - `bilirubin.md`：`[[anemia]]` → `[[anemias]]`
   - `electrolytes-overview.md`：`[[acid-base-labs]]` → `[[abg]]`
   - 補接 R6：`bone-marrow-exam.md`、`egd.md` 改回 `[[pt-inr-aptt|凝血]]`

## 3. 剩餘「待核對」統計（R7＋R8 共 9 篇）

| 檔案 | 「待核對」出現次數 | 行數 |
| --- | ---: | ---: |
| `content/knowledge/lab/bilirubin.md` | 2 | 2 |
| `content/knowledge/lab/pt-inr-aptt.md` | 6 | 6 |
| `content/knowledge/lab/liver-function.md` | 3 | 3 |
| `content/knowledge/lab/thyroid-function-tests.md` | 2 | 2 |
| `content/knowledge/lab/electrolytes-overview.md` | 3 | 3 |
| `content/knowledge/lab/liver-biopsy.md` | 6 | 6 |
| `content/knowledge/lab/pancreatic-enzymes.md` | 4 | 3 |
| `content/knowledge/lab/renal-biopsy.md` | 7 | 6 |
| `content/knowledge/lab/sodium.md` | 4 | 4 |
| **合計** | **37** | **35** |

## 4. 檢查結果

| 項目 | 結果 | 說明 |
| --- | --- | --- |
| `node scripts/build-knowledge.mjs` | 通過 | 知識庫 434 篇、6,275 個知識點、4,613 條連結、62 個嵌入、3,206 個考題欄位；章節對照 660/660 H2、162/162 章涵蓋；靜態題數 9,210 題一致 |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | `12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過`；放行 0 章、未列入清單警告 0 筆 |
| `python3 scripts/source-scan.py` | 通過 | `{'無重疊': 434}`（本機無 `相關資源/` UpToDate 匯出檔，僅檢查形似字元） |
| `python3 scripts/normalize-punctuation.py`（dry-run） | 通過 | 本包 15 檔僅剩 `bilirubin.md:101` 1 行誤判（`journal-of-hepatology.eu/.../S0168-8278(23)00421-X/fulltext` 網址內含半形括號，未執行 `--write`）；`括號裡有括號(全部)(0)` |
| 既有頁 `{#id}`／`kb-` 表／`::questions` 比對 `main` | 通過 | `liver-function`（5→6/2/1，新增 `#related`）、`thyroid-function-tests`（7→8/2/3，新增 `#related`）、`coagulation-tests`（6/2/2）、`fluid-electrolytes`（15/9/8）、`gi-diagnostic-procedures`（8/1/5）、`urologic-diagnostic-procedures`（8/1/4），全部 0 遺失 |
| 同前綴清單分層檢查 | 通過 | 9 篇皆無連續 2 行以上同階段前綴 |
| 截圖（1440px 淺色，3400 埠，`/learn/<slug>`） | 通過 | 22 張（含 R6 全部）皆 `consoleErrors: []`、`exceptions: []`；截後已關閉 dev server 並刪除 `.next` |

## 5. 截圖清單（`docs/specs/reports/`，22 張）

### 第 50 節（R6，9 張＋`gi-diagnostic-procedures` 列於下方）
- 新頁（5）：`helium-lab-r6-bone-marrow-exam-light-1440.png`、`helium-lab-r6-bronchoscopy-light-1440.png`、`helium-lab-r6-colonoscopy-light-1440.png`、`helium-lab-r6-egd-light-1440.png`、`helium-lab-r6-thoracentesis-light-1440.png`
- 既有頁（4）：`helium-lab-r6-colorectal-cancer-light-1440.png`、`helium-lab-r6-respiratory-assessment-light-1440.png`、`helium-lab-r6-leukemia-light-1440.png`、`helium-lab-r6-blood-hemostasis-light-1440.png`

### 第 51 節（R7＋R8，13 張）
- R7（5）：`helium-lab-r7r8-bilirubin-light-1440.png`、`helium-lab-r7r8-pt-inr-aptt-light-1440.png`、`helium-lab-r7r8-liver-function-light-1440.png`、`helium-lab-r7r8-thyroid-function-tests-light-1440.png`、`helium-lab-r7r8-coagulation-tests-light-1440.png`
- R8（8）：`helium-lab-r7r8-electrolytes-overview-light-1440.png`、`helium-lab-r7r8-liver-biopsy-light-1440.png`、`helium-lab-r7r8-pancreatic-enzymes-light-1440.png`、`helium-lab-r7r8-renal-biopsy-light-1440.png`、`helium-lab-r7r8-sodium-light-1440.png`、`helium-lab-r7r8-fluid-electrolytes-light-1440.png`、`helium-lab-r7r8-gi-diagnostic-procedures-light-1440.png`、`helium-lab-r7r8-urologic-diagnostic-procedures-light-1440.png`

已目視抽查 8 篇關鍵截圖（`bone-marrow-exam`、`colonoscopy`、`liver-function`、`thyroid-function-tests`、`electrolytes-overview`、`sodium`、`liver-biopsy`、`renal-biopsy`）：分類／群組、引用計數、相關考題框（肝功能 76 題、甲狀腺 76 題）、雙參考值並列與表格排版皆正常

## 6. 自審結論

- 範圍合規：僅改知識庫內容、建置產物、掃描報告、清單、截圖與本報告；未改程式、未改 `taxonomy.yml`、未部署、未合併
- 檢驗擴充第 6、7、8 輪全數完成落地與單一來源互連，錨點／考題／表格 ID 零遺失，所有驗證與 22 張截圖通過；已清除 `liver-biopsy.md` 內文一處殘留英文詞 `weights/time` 並重跑建置與驗證
- 已 commit 至 `helium-lab-r7r8`，停下來等 A 審核
