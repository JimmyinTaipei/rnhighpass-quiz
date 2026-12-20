# report-helium-lab-r1

> 分支：`helium-lab-r1`（從 `main` 開）｜製作與自審：Antigravity Helium（high）｜日期：2026-12-20
> 範圍：只改知識庫內容與建置產物，不改程式、不部署、不合併

## 1. 改了哪些檔

### 新增知識頁（3 篇）
- `content/knowledge/lab/wbc.md`（源自 `r1-wbc.md`）：移除 `## 待核對清單 {#pending-verification}` 節，保留內文 3 處「待核對」標記；分類表下加「各院區間不同，以檢驗報告為準」
- `content/knowledge/lab/imaging-overview.md`（源自 `r1-imaging-overview.md`）：移除 `## 待核對清單 {#pending-verification}` 節，保留內文其他「待核對」標記；懷孕家屬陪檢依拍板 (2) 改寫為「懷孕家屬請先告知放射師，依院內規定安排陪同」並移除該處待核對；腹部＋骨盆 CT 劑量依拍板 (3) 註明「RadiologyInfo 典型值」；手動修掉 5 處括號全半形
- `content/knowledge/lab/chest-xray.md`（源自 `r1-chest-xray.md`）：移除 `## 待核對清單 {#pending-verification}` 節；懷孕家屬陪檢依拍板 (2) 改寫並移除該處待核對；手動修掉 `180 cm（6 ft）` → `180 cm(6 ft)`

### 修改既有知識頁（2 篇）
- `content/knowledge/lab/complete-blood-count.md`（**未採用** `r1-complete-blood-count.md`，直接改 repo 現有檔）：
  - 保留全部既有 `{#id}` 與 7 個 `kb-` 表 ID；`#anc`、`#anc-examples`、`::questions` 不動
  - `#reference-range` 維持國考約略值表，表下加一行「各院區間不同，以檢驗報告為準」（拍板 (1)）
  - `#differential`（保留 `kb-complete-blood-count-differential-e75d4c9f`）與 `#wbc`（保留 `kb-complete-blood-count-wbc-55898cfd`）精簡為摘要表＋`[[wbc#reference-range]]`／`[[wbc#high-low]]`（保留費城染色體 → CML 考點與老人／免疫低下者不上升提醒）
  - 依 `medical-review-r1` 第 4、5 項修訂：孕婦海洋性貧血篩檢 MCV 改「≤ 80 fL」（國健署）、孕期 Hb 加註 WHO 2024 第二孕期 `< 10.5 g/dL`、`#chemotherapy` 暫緩門檻刪除「WBC < 3,000/μL」改以 ANC／PLT 為準並加註依療程與醫囑（保留 109-1-內外-35 考題例）
  - `references` 補上國健署孕產兒關懷網站與臺安醫院化療衛教網址，`updated` 改為 `2026-12-20`
- `content/knowledge/care/respiratory-assessment.md`：保留 `{#imaging}`，將第 1 項「胸部 X 光」縮成兩行摘要＋`[[chest-xray]]`

### 建置產物、掃描報告與清單
- `node scripts/build-knowledge.mjs` 產生／更新：`public/knowledge-data/articles/{wbc,imaging-overview,chest-xray,complete-blood-count,respiratory-assessment}.json`、`public/knowledge-data/search.json`、`public/knowledge-data/table-index.json`、`src/data/knowledge/{article-slugs.ts,index.json,taxonomy.json}`
- `python3 scripts/source-scan.py` 更新：`docs/uptodate-scan.md`
- `docs/specs/checklist.md`：第三節第 4 項下新增狀態行（未打勾）
- `docs/specs/reports/helium-lab-r1-*.png`：5 張 1440px 截圖

## 2. 驗證結果

| 項目 | 結果 | 說明 |
| --- | --- | --- |
| `node scripts/build-knowledge.mjs` | 通過 | 知識庫 407 篇、5,903 個知識點、4,053 條連結、62 個嵌入、3,206 個考題欄位；章節對照 660/660 H2、162/162 章涵蓋；靜態題數 9,210 題一致；無壞連結、無重複 ID |
| `python3 scripts/source-scan.py` | 通過 | `{'無重疊': 407}`（註：本機無 `相關資源/` UpToDate 匯出檔，只執行形似字元檢查） |
| `python3 scripts/normalize-punctuation.py`（dry-run） | 已處理 | `complete-blood-count.md` 與 `respiratory-assessment.md` 為 0 變動；新頁修正 6 處括號全半形（`imaging-overview.md` 5 處、`chest-xray.md` 1 處）。`wbc.md` 剩餘 3 行回報皆為腳本誤判含 `(Hematology%20and%20Coagulation%20)` 的台大癌醫 PDF 網址，未改寫以避免破壞連結 |
| 保留舊錨點與表 ID | 通過 | `complete-blood-count.md` 7 個 `kb-` 表 ID 全數保留（`reference-range`、`differential`、`anc`、`anc-examples`、`wbc`、`anemia`、`platelets`）及全部 15 個既有 `{#id}` 保留；`respiratory-assessment.md` 保留 `{#imaging}` |
| 頁面截圖與渲染檢查（1440px） | 通過 | 以 `scripts/shot.mjs` 擷取，0 console errors、0 exceptions |

截圖清單（`docs/specs/reports/`）：
- `helium-lab-r1-wbc-light-1440.png`（`/learn/wbc`：顯示標題、副標、血液與免疫 · 檢驗 · 凝血與血球檢驗、也見於 感染／腫瘤、12 節目錄完整）
- `helium-lab-r1-imaging-overview-light-1440.png`（`/learn/imaging-overview`：顯示基本護理（概念） · 檢驗、也見於六系統、五大影像比較表排版正常）
- `helium-lab-r1-chest-xray-light-1440.png`（`/learn/chest-xray`：顯示呼吸 · 檢驗、也見於心臟血管／急重症、10 節目錄完整）
- `helium-lab-r1-complete-blood-count-light-1440.png`（`/learn/complete-blood-count`：相關考題 24 題、被 17 頁引用、全部目錄階層一致）
- `helium-lab-r1-lab-imaging-light-1440.png`（`/learn/type/lab?method=imaging`：檢驗總數 32 篇，影像分類正確列出「心臟超音波」「胸部 X 光」「影像檢查總覽」）

## 3. 與提示詞／草稿差異說明

1. **括號全半形修正 6 處（提示詞稱 4 處）**：以 `normalize-punctuation.py` dry-run 實掃 3 份新頁共發現 9 行，扣除 `wbc.md` 3 行網址括號誤判後，實修 `imaging-overview.md` 5 處＋`chest-xray.md` 1 處（皆為純英文／混合中英括號規則），已複掃確認無其他非網址問題
2. **`#differential` 與 `#wbc` 保留表 ID 的做法**：為同時滿足「7 個 `kb-` 表 ID 都保留」與「精簡成摘要＋`[[wbc]]`、單一來源」，兩個 `:::table` 容器內改為 2 列精簡摘要表並連往 `[[wbc#reference-range]]`／`[[wbc#high-low]]`，不保留第二份完整 6 列分類表或完整增減原因表

## 4. 自審結論

- 內容範圍：僅改動知識庫 markdown、建置資料、掃描結果、清單與本報告，零程式碼變動，符合要求
- 單一來源與拍板：三項 12-20 拍板全數落實；`r1-complete-blood-count.md` 未使用；`#anc` 未動
- 安全性與版權：`source-scan.py` 無形似字元；無課本出處
- 待 A 審核：請確認 `complete-blood-count.md` 的 `#differential`／`#wbc` 2 列摘要表寫法、`wbc.md` 內文仍保留台大癌醫參考區間單行補充是否符合預期，以及 3 個台大癌醫網址未跑 `--write`；通過後可合併 `main`（本機未合併、未部署）
