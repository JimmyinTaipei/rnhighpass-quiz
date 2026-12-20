# 知識庫「檢查與檢驗」擴充計畫

> 建立日期：2026-12-20｜統籌：Antigravity Neon medium
> 依據：`AGENTS.md`、`docs/positioning.md`、`docs/decisions.md`（12-20 三列）、`content/knowledge/README.md`、`content/knowledge/_templates/lab.md`、repo 外 `工作文件/章節閱讀與檢驗擴充-製作計畫-2026-12-19.md` 第四節
> 分工：Neon medium 規劃與第一關審查（格式／單一來源／錨點／來源完整性）→ Muse 操作網頁 Gemini Helium high 寫稿 → Neon high 核對醫學內容 → A 交 Helium high 放進 `content/knowledge/lab/` 並跑 `build-knowledge.mjs`

## 一、核心原則與搬段規則

1. **總覽與詳頁分工**
   1. **總覽頁**：給考生快速複習。首屏涵蓋常用情境、多項比較表、易混淆處、各單項一行重點與連到詳頁的連結；不開詳頁也能完成基本複習
   2. **檢驗詳頁（抽血／檢體）**：給實習生與進階複習查單一項目。涵蓋中英文名與縮寫、檢體與試管、用途、採檢準備、干擾因素、成人參考值與單位、臨床判讀與限制、危急值、前中後護理、相關疾病
   3. **影像／功能／侵入性詳頁**：不硬套抽血數值模板。涵蓋檢查目的、能回答的問題、受檢者流程、部位與姿勢（如 PA／AP／側位）、輻射／懷孕／顯影劑／金屬安全、前中後護理、常見報告用語與限制
2. **簡潔複習（12-20 定案）**
   1. 不寫情境故事開頭與段落間情境轉場；開頭 1 段直接說明這項檢查測什麼、反映什麼生理或臨床狀態
   2. 內文採分層列點（`1. → a. → i.`），一行一件事、句尾不加「。」；括號含中文用全形 `（）`，純英文／縮寫／數字用半形 `()`
3. **一個內容一個來源（12-20 定案）**
   1. 同一項檢查的完整說明只寫在唯一一頁（詳頁，或未拆詳頁時的總覽頁），其他頁（總覽頁、疾病頁、評估頁、生理頁）只留 2–4 行摘要＋`[[目標頁]]` 連結，不複製第二份完整內容
   2. 疾病頁保留「該疾病特有的判讀重點」（例如糖尿病的診斷切點、腦膜炎的 CSF 鑑別表），一般採檢步驟與通用護理集中到 `lab/` 頁
4. **不顯示課本出處（12-20 定案）**
   1. 內文與 `references` 都不出現課本或原文書名、章節、表號、頁碼、「同書」
   2. 數值、切點、危急值、劑量須當行標注權威來源（台灣醫學中心衛教單張、國健署、衛福部、疾管署、MedlinePlus、國際學會指引）＋網址；查無可靠來源標「待核對」，不用印象補
5. **舊錨點、表格 ID 與嵌入相容規則（搬段 SOP）**
   1. **保留原 `{#id}`**：凡別頁有連入或 `question-map.json` 有對應的標題 `{#id}`，搬段後**原處必須保留該標題與 `{#id}`**，改放精簡摘要＋`[[新頁]]` 連結
   2. **保留 `:::table{#kb-...}` ID**：原頁既有表格若保留（例如比較表、參考值表），沿用原 `kb-…` ID 避免失效收藏；新表用 `kb-<slug>-<主題>`（全站唯一、小寫英數與 `-`）
   3. **處理 `![[slug#id]]` 嵌入**：搬段前檢查全站嵌入。目前已確認 `care/cancer-treatment-toxicities.md` 嵌入 `![[complete-blood-count#anc]]`；因此第 1 輪不動 `complete-blood-count#anc`，待第 2 輪建 `anc` 詳頁時，由整合端同步決定是否改嵌 `![[anc#reference-range]]` 或於 `#anc` 保留分級表
   4. **既有 `::questions`**：Muse 稿不自行編造題號；改寫既有頁時由整合端（Helium）保留原 `::questions{ids="..."}` 或依新頁重跑 `resolve_knowledge_questions.py`

## 二、現況盤點

### （一）現有 `content/knowledge/lab/` 29 頁盤點

依 `method` 分組，標出目前題庫題數（`article-questions.json`）、行數、被連入錨點數與擴充定位：

| method | bloodGroup | slug | 中文名 | 題數 | 行數 | 角色定位與處理方向 |
|---|---|---|---|---:|---:|---|
| `blood` | `hematology` | `complete-blood-count` | 全血球計數 | 24 | 181 | **改為總覽＋分輪拆詳頁**：第 1 輪拆 `wbc`，第 2 輪拆 `anc`、`platelet`、`hemoglobin-rbc` |
| `blood` | `hematology` | `coagulation-tests` | 凝血功能檢驗 | 0 | 85 | **改為總覽＋拆詳頁**（第 7 輪）：拆 `pt-inr-aptt` 詳頁，本頁留比較表與疾病對照 |
| `blood` | `chemistry` | `liver-function` | 肝功能與膽胰檢驗 | 76 | 75 | **高題數、篇幅偏短｜改為總覽＋拆詳頁**（第 7 輪）：補強總覽，拆 `bilirubin`、`pancreatic-enzymes` |
| `blood` | `chemistry` | `thyroid-function-tests` | 甲狀腺功能檢驗 | 76 | 84 | **高題數、篇幅偏短｜補強為完整總覽**（第 7 輪）：保留現有架構，補齊判讀、干擾與護理 |
| `blood` | `chemistry` | `blood-glucose` | 血糖 | 72 | 130 | **維持詳頁**：結構完整，暫不拆；後續可由 `endocrine` 檢驗總覽串連 |
| `blood` | `chemistry` | `renal-function-tests` | 腎功能檢驗 | 22 | 153 | **改為總覽＋拆詳頁**（第 2 輪）：拆 `creatinine-egfr`（肌酸酐／CCr／eGFR）詳頁 |
| `blood` | `chemistry` | `hba1c` | 糖化血色素 | 14 | 105 | **維持詳頁**：結構完整，不重做 |
| `blood` | `chemistry` | `lipid-profile` | 血脂檢查 | 14 | 238 | **維持總覽／詳頁**：內容充實，暫不拆 |
| `blood` | `chemistry` | `calcium-phosphate` | 血清鈣與磷 | 11 | 167 | **維持詳頁**：第 8 輪由 `electrolytes-overview` 串連 |
| `blood` | `chemistry` | `potassium` | 血清鉀 | 9 | 321 | **維持詳頁**：內容極完整，第 8 輪由 `electrolytes-overview` 串連 |
| `blood` | `chemistry` | `ogtt` | 口服葡萄糖耐受試驗 | 4 | 106 | **維持詳頁**：結構完整，不重做 |
| `blood` | `chemistry` | `lithium-level` | 血中鋰濃度 | 3 | 152 | **維持詳頁**：結構完整，不重做 |
| `blood` | `gas` | `abg` | 動脈血氣分析 | 54 | 280 | **維持主頁**：內容完整（280 行、10 表），第 8 輪與 `electrolytes-overview` 互連 |
| `blood` | `marker` | `tumor-markers` | 腫瘤標記 | 28 | 105 | **維持總覽**：暫不拆單一標記 |
| `blood` | `marker` | `cardiac-biomarkers` | 心肌生化標記 | 5 | 247 | **維持總覽／詳頁**：內容完整，第 8 輪視需要評估是否補 `troponin` 詳頁 |
| `blood` | `marker` | `immunology-labs` | 免疫檢驗 | 5 | 149 | **維持總覽**：暫不拆 |
| `blood` | `marker` | `bnp` | B 型利鈉胜肽 | 0 | 165 | **維持詳頁**：結構完整 |
| `blood` | `marker` | `inflammatory-markers` | 發炎指標 | 0 | 165 | **維持總覽**：涵蓋 CRP／ESR／PCT／乳酸，暫不拆 |
| `imaging` | — | `echocardiography` | 心臟超音波 | 3 | 161 | **維持詳頁**：現有唯一影像頁；第 1 輪 `imaging-overview` 與第 3 輪 `ultrasound` 連過去 |
| `specimen` | — | `culture-and-sensitivity` | 微生物培養與感受性試驗 | 32 | 194 | **改為總覽＋拆詳頁**（第 4 輪）：拆 `urine-culture`、`blood-culture`，本頁留培養原則與感受性判讀 |
| `specimen` | — | `urinalysis` | 尿液檢查 | 30 | 155 | **改為總覽**（第 4 輪）：補強尿液常規判讀表，`#culture` 改摘要連 `urine-culture` |
| `specimen` | — | `ketones` | 酮體 | 5 | 93 | **維持詳頁**：結構完整 |
| `specimen` | — | `uacr` | 尿液白蛋白/肌酸酐比值 | 0 | 73 | **維持詳頁**：結構完整 |
| `function` | — | `prenatal-assessment` | 產前檢查與胎兒評估 | 61 | 303 | **維持總覽**：內容完整，第 3 輪 `ultrasound` 連到 `#ultrasound` |
| `function` | — | `intrapartum-fetal-monitoring` | 產時胎心監測 | 23 | 212 | **維持詳頁**：內容完整 |
| `function` | — | `ecg` | 12 導程心電圖判讀 | 12 | 533 | **維持總覽＋判讀主頁**（第 5 輪）：已有 533 行與 21 表，**不重做**，僅補導覽連結 |
| `invasive` | — | `urologic-diagnostic-procedures` | 泌尿系統影像與侵入性檢查 | 9 | 110 | **維持總覽**（第 3、8 輪）：顯影劑護理與 `ct-scan`／`imaging-overview` 互連，日後可拆 `renal-biopsy`、`cystoscopy` |
| `invasive` | — | `cardiac-catheterization` | 心導管檢查與治療 | 7 | 131 | **維持詳頁**：內容完整，第 1 輪 `imaging-overview` 可提及血管攝影對照 |
| `invasive` | — | `gi-diagnostic-procedures` | 消化系統影像與侵入性檢查 | 7 | 101 | **改為總覽＋拆詳頁**（第 6 輪）：拆 `egd`（胃鏡）、`colonoscopy`（大腸鏡），本頁留比較表與 ERCP／肝切片／腹腔放液 |

### （二）其他資料夾中的檢查／影像／侵入性段落盤點與搬遷規劃

| 來源頁 | 原標題與 `{#id}` | 目前連入該錨點的頁 | 目標頁 | 搬遷後原處處理方式 |
|---|---|---|---|---|
| `care/respiratory-assessment.md` | `## 影像與肺功能檢查 {#imaging}` | `physiology/ventilation-mechanics.md` | `chest-xray`、`imaging-overview`、`pulmonary-function-test` | 原處保留 `#imaging` 標題與精簡清單，連到新詳頁 |
| `care/respiratory-assessment.md` | `## 支氣管鏡檢查 {#bronchoscopy}` | 無錨點直連（頁內有 2 題） | `bronchoscopy`（第 6 輪） | 完整準備與前後護理搬到 `lab/bronchoscopy.md`，原處保留 `#bronchoscopy` 留 3 行重點＋連結 |
| `care/respiratory-assessment.md` | `## 胸腔穿刺（胸腔放液穿刺術） {#thoracentesis}` | `disease/pleural-chest-trauma.md`、`disease/pulmonary-embolism-hypertension.md` | `thoracentesis`（第 6 輪） | 完整步驟與併發症搬到 `lab/thoracentesis.md`，原處保留 `#thoracentesis` 留 3 行重點＋連結 |
| `care/neuro-assessment.md` | `## 診斷檢查 {#diagnostics}` | 無錨點直連（頁內有 13 題） | `ct-scan`、`mri`、`eeg`、`nuclear-medicine`、`lumbar-puncture-csf` | 原處保留神經檢查對照精簡表與 `#diagnostics`，各檢查細項連到對應 `lab/` 詳頁 |
| `disease/cns-infections.md` | `## 腦脊髓液判讀 {#csf}`、`## 診斷：腰椎穿刺 {#lumbar-puncture}` | `physiology/brain-anatomy.md`（連 `#csf`） | `lumbar-puncture-csf`（第 4 輪） | 通用腰椎穿刺姿勢／禁忌／術後護理與 CSF 正常值集中到 `lab/lumbar-puncture-csf.md`；原頁保留腦膜炎三型鑑別重點＋連結 |
| `physiology/brain-anatomy.md` | `### 腦脊髓液的正常值 {#csf-values}`、`### 腰椎穿刺與腦池穿刺 {#csf-procedures}`、`### 腦波 {#eeg}` | `care/neuro-assessment.md`（連前兩者） | `lumbar-puncture-csf`（第 4 輪）、`eeg`（第 5 輪） | 生理頁保留腦室循環與腦波生理波形，臨床檢查與穿刺護理改連 `lab/` 頁，原 `{#id}` 保留 |
| `disease/leukemia.md` | `### 骨髓抽吸術的護理 {#bone-marrow-aspiration}` | `disease/lymphoma-myeloma.md`、`disease/pediatric-cancers.md`、`physiology/blood-hemostasis.md` | `bone-marrow-exam`（第 6 輪） | 與 `blood-hemostasis#bone-marrow-exam` 去重整合至 `lab/bone-marrow-exam.md`；兩處原 `{#id}` 皆留 2–3 行摘要＋連結 |
| `physiology/blood-hemostasis.md` | `## 骨髓抽吸與切片 {#bone-marrow-exam}` | `physiology/skeletal-system.md` | `bone-marrow-exam`（第 6 輪） | 同上，保留 `#bone-marrow-exam` 留摘要＋連結 |
| `physiology/ventilation-mechanics.md` | `## 肺功能檢查：阻塞性與限制性 {#spirometry}` | `care/respiratory-assessment.md`、`disease/copd.md`、`disease/restrictive-lung-diseases.md` | `pulmonary-function-test`（第 5 輪） | 生理頁保留肺容積與阻塞／限制生理圖表；檢查準備、護理、PEFR 與臨床判讀集中到 `lab/pulmonary-function-test.md` 並互連 |
| `disease/asthma.md` | `### 肺功能 {#spirometry}` | 無錨點直連 | `pulmonary-function-test`（第 5 輪） | 原頁保留氣喘支氣管擴張試驗陽性切點，操作細節改連 `lab/pulmonary-function-test` |
| `disease/colorectal-cancer.md` | `### 化學法糞便潛血檢查的準備 {#guaiac-fobt}`、`### 大腸鏡檢查 {#colonoscopy}` | `lab/gi-diagnostic-procedures.md`（連 `#colonoscopy`） | `stool-analysis`（第 4 輪）、`colonoscopy`（第 6 輪） | 原頁保留大腸癌篩檢資格與陽性追蹤，採檢準備與大腸鏡完整護理改連新頁，原 `{#id}` 保留 |
| `procedure/bowel-elimination.md` | `### 檢查 {#diagnostic-tests}` | 無錨點直連 | `stool-analysis`（第 4 輪） | 原處留摘要＋連 `stool-analysis` |
| `physiology/fluid-electrolytes.md` | `## 電解質總覽 {#electrolytes}`、`## 鈉 {#sodium}` | 多頁連入 | `electrolytes-overview`、`sodium`（第 8 輪） | 生理頁保留水鈉調控與體液滲透壓生理；檢驗參考值、干擾、危急值與採檢護理建 `lab/sodium.md` 並互連 |
| `disease/osteoporosis.md` | `### 骨密度(DXA) {#dxa}` | 無錨點直連 | 暫不搬，由 `imaging-overview`、`xray-common-sites` 連過去 | 避免過度拆頁，維持單一來源 |

### （三）`taxonomy.yml` 與建置檢查提醒

1. **`method` 與 `bloodGroup`（`scripts/build-knowledge.mjs` 強制檢查）**
   1. `method` 必填，僅允許：`blood`、`specimen`、`imaging`、`function`、`invasive`
   2. 只有 `method: blood` 才能且必須填 `bloodGroup`（`hematology`、`chemistry`、`gas`、`marker`）；其他 4 種 `method` **不可寫 `bloodGroup`**
2. **`group` 欄位限制**
   1. `respiratory`、`neuro`、`fundamentals`、`musculoskeletal`、`critical-care` 目前在 `taxonomy.yml` 中**沒有 `type: lab` 的群組**
   2. `group` 為選填，新頁（如 `imaging-overview`、`chest-xray`、`ct-scan`、`mri`、`bronchoscopy`、`eeg`）可先不填 `group`，或由 A／Helium 在 `taxonomy.yml` 補建群組後再補上（見待決定事項）

---

## 三、分輪製作計畫（共 8 輪，38 頁次）

排序原則：依製作計畫第四節（第 1 輪先驗血球與影像兩種模板）→ 國考高頻與實習高查詢度（CBC、腎功能、常用影像、常規檢體、高頻內視鏡／穿刺）→ 高題數偏短頁補強（肝功能 76 題、甲狀腺 76 題、凝血）→ 電解質與其他缺口。

### 第 1 輪：樣稿驗證（CBC 起步＋影像起步，4 頁）

目標：同時驗證「抽血總覽＋詳頁」與「影像總覽＋詳頁」兩套模板，確認格式、錨點保留與單一來源可行後再擴大。

| 頁名（slug） | 新／改 | 總覽或詳頁 | method / bloodGroup / system | 要保留的錨點（含搬段來源） | 連過去的頁（需互連或更新摘要） |
|---|---|---|---|---|---|
| `complete-blood-count`（全血球計數） | 改 | 總覽 | `blood` / `hematology` / `hematology-immunology`（`group: coagulation-labs`） | 全數保留：`#summary`、`#exam-points`、`#reference-range`、`#differential`、`#anc`（本輪不動）、`#anc-examples`、`#high-low`、`#wbc`、`#anemia`、`#hematocrit`、`#platelets`、`#chemotherapy`、`#specimen`、`#nursing`、`#questions` 及原 7 張 `kb-complete-blood-count-*` 表 ID | `wbc`（新）、`coagulation-tests`、`inflammatory-markers`、`anemias`、`leukemia`、`bleeding-disorders`、`cancer-treatment-toxicities`、`blood-hemostasis`、`admission-discharge-specimens` |
| `wbc`（白血球與白血球分類） | 新 | 詳頁 | `blood` / `hematology` / `hematology-immunology`（`group: coagulation-labs`） | 新建標準錨點；承接 `complete-blood-count#wbc` 與 `#differential` 的深入判讀 | `complete-blood-count`、`inflammatory-markers`、`leukemia`、`cancer-treatment-toxicities`、`immune-system-basics`、`inflammation-repair` |
| `imaging-overview`（影像檢查總覽） | 新 | 總覽 | `imaging` / — / `fundamentals`（`alsoIn: [respiratory, neuro, cardiovascular, digestive, renal, musculoskeletal]`） | 新建標準錨點；後續第 3 輪影像詳頁皆由本頁連出 | `chest-xray`（新）、`echocardiography`、`urologic-diagnostic-procedures#contrast`、`gi-diagnostic-procedures`、`respiratory-assessment#imaging`、`neuro-assessment#diagnostics`、`osteoporosis#dxa` |
| `chest-xray`（胸部 X 光） | 新 | 詳頁 | `imaging` / — / `respiratory`（`alsoIn: [cardiovascular, critical-care]`） | 同步檢視 `care/respiratory-assessment.md#imaging`（保留原 `{#imaging}`，改摘要＋連 `[[chest-xray]]`） | `imaging-overview`、`respiratory-assessment#imaging`、`pneumonia`、`pleural-chest-trauma`、`copd`、`heart-failure`、`chest-tube` |

### 第 2 輪：CBC 詳頁補齊＋腎功能拆頁（5 頁）

| 頁名（slug） | 新／改 | 總覽或詳頁 | method / bloodGroup / system | 要保留的錨點（含搬段來源） | 連過去的頁 |
|---|---|---|---|---|---|
| `anc`（絕對嗜中性白血球數） | 新 | 詳頁 | `blood` / `hematology` / `hematology-immunology`（`group: coagulation-labs`） | 保留 `complete-blood-count#anc`、`#anc-examples`；整合時檢查 `care/cancer-treatment-toxicities.md` 的 `![[complete-blood-count#anc]]` 嵌入 | `complete-blood-count#anc`、`wbc`、`cancer-treatment-toxicities`、`immunology-labs` |
| `platelet`（血小板） | 新 | 詳頁 | `blood` / `hematology` / `hematology-immunology`（`group: coagulation-labs`） | 保留 `complete-blood-count#platelets`（改摘要＋連結） | `complete-blood-count#platelets`、`coagulation-tests`、`bleeding-disorders`、`cancer-treatment-toxicities`、`thrombosis-embolism-infarction` |
| `hemoglobin-rbc`（血紅素、紅血球、血比容與 MCV） | 新 | 詳頁 | `blood` / `hematology` / `hematology-immunology`（`group: coagulation-labs`） | 保留 `complete-blood-count#anemia`、`#hematocrit`（改摘要＋連結） | `complete-blood-count#anemia`、`anemias`、`single-gene-disorders#thalassemia`、`blood-hemostasis` |
| `renal-function-tests`（腎功能檢驗總覽） | 改 | 總覽 | `blood` / `chemistry` / `renal`（`group: renal-labs`） | 全數保留：`#reference-range`、`#creatinine`、`#bun`、`#bun-cr-ratio`、`#ccr`、`#egfr`、`#interference`、`#nursing` | `creatinine-egfr`（新）、`urinalysis`、`uacr`、`acute-kidney-injury`、`chronic-kidney-disease` |
| `creatinine-egfr`（肌酸酐、清除率與 eGFR） | 新 | 詳頁 | `blood` / `chemistry` / `renal`（`group: renal-labs`） | 承接 `renal-function-tests#creatinine`、`#ccr`、`#egfr` 的詳述（原處留摘要＋連結） | `renal-function-tests`、`urinalysis#24-hour-urine`、`acute-kidney-injury`、`chronic-kidney-disease`、`urologic-diagnostic-procedures#contrast` |

### 第 3 輪：常用影像詳頁（4 頁）

| 頁名（slug） | 新／改 | 總覽或詳頁 | method / bloodGroup / system | 要保留的錨點（含搬段來源） | 連過去的頁 |
|---|---|---|---|---|---|
| `ct-scan`（電腦斷層掃描） | 新 | 詳頁 | `imaging` / — / `fundamentals`（`alsoIn: [neuro, respiratory, digestive, renal]`） | 保留 `neuro-assessment#diagnostics`、`urologic-diagnostic-procedures#contrast`（顯影劑護理去重後互連） | `imaging-overview`、`neuro-assessment#diagnostics`、`respiratory-assessment#imaging`、`urologic-diagnostic-procedures#contrast`、`stroke` |
| `mri`（磁振造影） | 新 | 詳頁 | `imaging` / — / `fundamentals`（`alsoIn: [neuro, musculoskeletal]`） | 保留 `neuro-assessment#diagnostics`（原處留精簡對照＋連結） | `imaging-overview`、`neuro-assessment#diagnostics`、`stroke`、`spinal-cord-injury` |
| `ultrasound`（超音波檢查） | 新 | 詳頁 | `imaging` / — / `fundamentals`（`alsoIn: [digestive, renal, obstetrics]`） | 不搬 `echocardiography` 與 `prenatal-assessment#ultrasound`，本頁寫原理、腹部／腎臟超音波準備與臨床用途並連過去 | `imaging-overview`、`echocardiography`、`prenatal-assessment#ultrasound`、`gi-diagnostic-procedures`、`urologic-diagnostic-procedures` |
| `xray-common-sites`（常見部位 X 光：KUB、腹部與骨骼） | 新 | 詳頁 | `imaging` / — / `fundamentals`（`alsoIn: [renal, digestive, musculoskeletal]`） | 保留 `urologic-diagnostic-procedures#comparison` 中的 KUB 列、`osteoporosis#dxa`（DXA 留原頁僅連過去） | `imaging-overview`、`chest-xray`、`urologic-diagnostic-procedures`、`fractures`、`osteoporosis#dxa` |

### 第 4 輪：尿液與其他檢體＋腰椎穿刺與 CSF（5 頁）

| 頁名（slug） | 新／改 | 總覽或詳頁 | method / bloodGroup / system | 要保留的錨點（含搬段來源） | 連過去的頁 |
|---|---|---|---|---|---|
| `urinalysis`（尿液檢查總覽） | 改 | 總覽 | `specimen` / — / `renal`（`alsoIn: [fundamentals]`，`group: renal-labs`） | 全數保留：`#reference-range`、`#color`、`#hematuria`、`#nursing`、`#routine`、`#culture`、`#catheter-specimen`、`#urine-bag`、`#24-hour-urine` | `urine-culture`（新）、`uacr`、`ketones`、`renal-function-tests`、`urinary-elimination`、`admission-discharge-specimens` |
| `urine-culture`（尿液培養與採檢） | 新 | 詳頁 | `specimen` / — / `infection`（`alsoIn: [renal, fundamentals]`，`group: infection-labs`） | 保留 `culture-and-sensitivity#urine-culture`、`#midstream`、`#catheter-specimen`、`#urine-colony-count` 及 `urinalysis#culture`（原處去重改摘要＋連結） | `urinalysis`、`culture-and-sensitivity`、`urinary-tract-infection`、`gram-negative-bacteria` |
| `blood-culture`（血液培養） | 新 | 詳頁 | `specimen` / — / `infection`（`alsoIn: [critical-care, fundamentals]`，`group: infection-labs`） | 保留 `culture-and-sensitivity#blood-culture`、`#contamination`（原處改摘要＋連結） | `culture-and-sensitivity`、`sepsis`、`infective-endocarditis`、`antibiotics-overview#culture-first` |
| `stool-analysis`（糞便常規與潛血檢查） | 新 | 詳頁 | `specimen` / — / `digestive`（`alsoIn: [oncology, fundamentals]`，`group: gi-labs`） | 保留 `colorectal-cancer#guaiac-fobt`、`bowel-elimination#diagnostic-tests`、`culture-and-sensitivity#stool`（原處留摘要＋連結） | `colorectal-cancer`、`bowel-elimination`、`gi-diagnostic-procedures`、`culture-and-sensitivity` |
| `lumbar-puncture-csf`（腰椎穿刺與腦脊髓液分析） | 新 | 詳頁 | `invasive` / — / `neuro`（`alsoIn: [infection]`） | 保留 `cns-infections#csf`、`#lumbar-puncture`、`brain-anatomy#csf-values`、`#csf-procedures`、`neuro-assessment#diagnostics`（原處保留生理或腦膜炎特論＋連結） | `cns-infections`、`brain-anatomy`、`neuro-assessment`、`spinal-cord-spinal-nerves#lumbar-puncture-site` |

### 第 5 輪：電生理與功能檢查＋核醫（4 頁）

| 頁名（slug） | 新／改 | 總覽或詳頁 | method / bloodGroup / system | 要保留的錨點（含搬段來源） | 連過去的頁 |
|---|---|---|---|---|---|
| `ecg`（12 導程心電圖判讀） | 改（微調） | 總覽＋主頁 | `function` / — / `cardiovascular`（`group: cardiac-labs`） | 全數保留（21 表與全部 `{#id}` 不動；僅補相關檢查導覽，不重做） | `cardiac-biomarkers`、`echocardiography`、`coronary-artery-disease`、`arrhythmias`、`potassium#ecg` |
| `pulmonary-function-test`（肺功能檢查） | 新 | 詳頁 | `function` / — / `respiratory` | 保留 `ventilation-mechanics#spirometry`、`asthma#spirometry`、`respiratory-assessment#imaging`（生理頁留肺容積，臨床檢查準備與護理搬到本頁） | `ventilation-mechanics#spirometry`、`asthma#spirometry`、`copd`、`restrictive-lung-diseases`、`respiratory-assessment#imaging` |
| `eeg`（腦波檢查） | 新 | 詳頁 | `function` / — / `neuro` | 保留 `neuro-assessment#diagnostics`、`brain-anatomy#eeg`（原處留摘要／生理波形＋連結） | `neuro-assessment#diagnostics`、`brain-anatomy#eeg`、`seizures-epilepsy` |
| `nuclear-medicine`（核醫檢查：PET、SPECT、V/Q 與骨掃描） | 新 | 詳頁 | `imaging` / — / `fundamentals`（`alsoIn: [neuro, respiratory, oncology, endocrine]`） | 保留 `neuro-assessment#diagnostics`、`respiratory-assessment#imaging`、`thyroid-function-tests#etiology` | `imaging-overview`、`neuro-assessment`、`pulmonary-embolism-hypertension`、`thyroid-function-tests` |

### 第 6 輪：高頻內視鏡與侵入性檢查（6 頁）

| 頁名（slug） | 新／改 | 總覽或詳頁 | method / bloodGroup / system | 要保留的錨點（含搬段來源） | 連過去的頁 |
|---|---|---|---|---|---|
| `gi-diagnostic-procedures`（消化系統影像與侵入性檢查總覽） | 改 | 總覽 | `invasive` / — / `digestive`（`group: gi-labs`） | 全數保留：`#comparison`、`#ercp`、`#liver-biopsy`、`#paracentesis`、`#laparoscopy` | `egd`（新）、`colonoscopy`（新）、`liver-function`、`biliary-pancreatic`、`liver-cirrhosis` |
| `egd`（上消化道內視鏡／胃鏡） | 新 | 詳頁 | `invasive` / — / `digestive`（`group: gi-labs`） | 保留 `gi-diagnostic-procedures#comparison`（胃鏡列改摘要＋連 `[[egd]]`） | `gi-diagnostic-procedures`、`upper-gi-disorders`、`peptic-ulcer-gerd` |
| `colonoscopy`（大腸鏡檢查） | 新 | 詳頁 | `invasive` / — / `digestive`（`alsoIn: [oncology]`，`group: gi-labs`） | 保留 `colorectal-cancer#colonoscopy`、`gi-diagnostic-procedures#comparison`（原處留摘要＋連結） | `gi-diagnostic-procedures`、`colorectal-cancer`、`stool-analysis`、`bowel-elimination` |
| `bronchoscopy`（支氣管鏡檢查） | 新 | 詳頁 | `invasive` / — / `respiratory` | 保留 `care/respiratory-assessment.md#bronchoscopy`（原處改摘要＋連 `[[bronchoscopy]]`） | `respiratory-assessment#bronchoscopy`、`lung-cancer`、`pneumonia`、`tuberculosis` |
| `thoracentesis`（胸腔穿刺） | 新 | 詳頁 | `invasive` / — / `respiratory` | 保留 `care/respiratory-assessment.md#thoracentesis`（原處改摘要＋連 `[[thoracentesis]]`） | `respiratory-assessment#thoracentesis`、`pleural-chest-trauma#effusion`、`chest-tube` |
| `bone-marrow-exam`（骨髓抽吸與切片） | 新 | 詳頁 | `invasive` / — / `hematology-immunology`（`alsoIn: [oncology]`，`group: coagulation-labs`） | 保留 `disease/leukemia.md#bone-marrow-aspiration`、`physiology/blood-hemostasis.md#bone-marrow-exam`（去重整合後兩處皆留摘要＋連結） | `leukemia`、`lymphoma-myeloma`、`pediatric-cancers`、`blood-hemostasis`、`skeletal-system` |

### 第 7 輪：高題數生化與凝血補強（5 頁）

| 頁名（slug） | 新／改 | 總覽或詳頁 | method / bloodGroup / system | 要保留的錨點（含搬段來源） | 連過去的頁 |
|---|---|---|---|---|---|
| `liver-function`（肝功能與膽胰檢驗總覽） | 改 | 總覽 | `blood` / `chemistry` / `digestive`（`group: gi-labs`） | 全數保留：`#tests`、`#patterns`、`#nursing`（目前僅 75 行但有 76 題，補強為完整總覽） | `bilirubin`（新）、`gi-diagnostic-procedures`、`liver-cirrhosis`、`viral-hepatitis`、`biliary-pancreatic` |
| `bilirubin`（膽紅素與黃疸判讀） | 新 | 詳頁 | `blood` / `chemistry` / `digestive`（`alsoIn: [obstetrics, hematology-immunology]`，`group: gi-labs`） | 保留 `liver-function#tests`、`#patterns` | `liver-function`、`liver-biliary-pancreas#bilirubin`、`biliary-pancreatic`、`anemias`、`neonatal-jaundice` |
| `thyroid-function-tests`（甲狀腺功能檢驗） | 改 | 總覽＋補強 | `blood` / `chemistry` / `endocrine`（`group: endocrine-labs`） | 全數保留：`#interpretation`、`#t4-t3`、`#etiology`、`#nursing`（目前僅 84 行但有 76 題，補齊干擾因素、亞臨床判讀與抗體） | `thyroid-parathyroid#regulation`、`thyroid-disorders`、`nuclear-medicine` |
| `coagulation-tests`（凝血功能檢驗總覽） | 改 | 總覽 | `blood` / `hematology` / `hematology-immunology`（`alsoIn: [cardiovascular]`，`group: coagulation-labs`） | 全數保留：`#tests`、`#specimen`、`#interpretation`、`#nursing` | `pt-inr-aptt`（新）、`complete-blood-count`、`platelet`、`bleeding-disorders`、`anticoagulants` |
| `pt-inr-aptt`（PT／INR 與 aPTT） | 新 | 詳頁 | `blood` / `hematology` / `hematology-immunology`（`alsoIn: [cardiovascular]`，`group: coagulation-labs`） | 承接 `coagulation-tests#tests` 詳述（原處留比較表＋連結） | `coagulation-tests`、`anticoagulants`、`bleeding-disorders`、`liver-function` |

### 第 8 輪：電解質、血氣與臨床收尾（5 頁）

| 頁名（slug） | 新／改 | 總覽或詳頁 | method / bloodGroup / system | 要保留的錨點（含搬段來源） | 連過去的頁 |
|---|---|---|---|---|---|
| `electrolytes-overview`（電解質與酸鹼檢驗總覽） | 新 | 總覽 | `blood` / `chemistry` / `renal`（`alsoIn: [cardiovascular, critical-care]`，`group: acid-base-labs`） | 新建總覽，串連 `sodium`、`potassium`、`calcium-phosphate`、`abg` | `sodium`（新）、`potassium`、`calcium-phosphate`、`abg`、`fluid-electrolytes` |
| `sodium`（血清鈉） | 新 | 詳頁 | `blood` / `chemistry` / `renal`（`alsoIn: [endocrine, neuro]`，`group: acid-base-labs`） | 保留 `physiology/fluid-electrolytes.md#sodium`、`#hyponatremia`、`#hypernatremia`（生理機轉留原頁，檢驗採檢／干擾／假性低血鈉／處置護理收斂於本頁並互連） | `electrolytes-overview`、`fluid-electrolytes`、`diabetes-insipidus-siadh`、`abg#osmolality` |
| `pancreatic-enzymes`（澱粉酶與脂肪酶） | 新 | 詳頁 | `blood` / `chemistry` / `digestive`（`group: gi-labs`） | 保留 `liver-function#tests` 中的澱粉酶／脂肪酶列（改摘要＋連結） | `liver-function`、`biliary-pancreatic` |
| `liver-biopsy`（肝臟切片） | 新 | 詳頁 | `invasive` / — / `digestive`（`group: gi-labs`） | 保留 `gi-diagnostic-procedures#liver-biopsy`（原處改摘要＋連結） | `gi-diagnostic-procedures`、`liver-cirrhosis`、`coagulation-tests` |
| `renal-biopsy`（腎臟切片） | 新 | 詳頁 | `invasive` / — / `renal`（`group: renal-labs`） | 保留 `urologic-diagnostic-procedures#renal-biopsy`（原處改摘要＋連結） | `urologic-diagnostic-procedures`、`glomerular-diseases`、`coagulation-tests` |

---

## 四、每輪交付與審查流程

1. **派工**：Neon medium 將該輪 Muse 提示詞寫在 `docs/specs/交辦提示詞.md` 第 36 節（上一輪完成後刪除原提示詞）
2. **收件**：使用者將 Muse 成品存至 repo 外 `/Users/jimmy/Projects/多保命測驗/工作文件/檢驗擴充/`（檔名 `r<輪>-<slug>.md`）
3. **第一關審查（Neon medium）**：逐檔核對：
   1. Frontmatter 完整且合規（`method`、`bloodGroup`、`system`、`group`、`summary`、`references`）
   2. 標題階層正確、每個標題皆有 `{#id}`、既有 `{#id}` 與 `kb-…` 表 ID 全部保留
   3. 標點與格式（句尾無「。」、括號全半形、表格用 `:::table{#kb-... title="..."}`）
   4. 一個內容一個來源（無與他頁重複的完整段落）
   5. 無課本出處（無書名、章節、表號、頁碼、「同書」）
   6. 數值／切點／危急值／劑量皆有當行權威來源或標「待核對」
   7. 審查結果寫於同資料夾 `review-r<輪>.md`：標記「可放行／退回 Muse（附修正清單）／送 Neon high 核對醫學內容清單」
4. **第二關與整合**：醫學內容交 Neon high 核對 → 放行後由 A 交 Helium high 依本計畫搬段、建頁、更新連入頁摘要與 `::questions`，並跑 `pnpm knowledge:build`、`normalize-punctuation.py`、`source-scan.py`

## 五、待使用者或 A 確認事項

1. **跨系統影像頁的 `system` 歸屬**：`imaging-overview`、`ct-scan`、`mri`、`ultrasound`、`xray-common-sites`、`nuclear-medicine` 跨越所有器官系統，本計畫暫歸 `system: fundamentals`（並用 `alsoIn` 掛主要系統，不填 `group`）。是否同意，或希望另開跨系統分類／在 `taxonomy.yml` 新增 `type: lab` 群組？
2. **第 1 輪 `complete-blood-count#anc` 嵌入處理**：`care/cancer-treatment-toxicities.md` 第 78 行使用 `![[complete-blood-count#anc]]`。本計畫安排第 1 輪保持 `#anc` 不動，第 2 輪拆 `anc` 詳頁時再由整合端同步改嵌 `![[anc#reference-range]]`（或保留精簡分級表在 `#anc`）。
3. **第 1 輪 `chest-xray` 落地時是否同步精簡 `care/respiratory-assessment.md#imaging`**：建議由 Helium 在第 1 輪整合時一併將 `#imaging` 的胸部 X 光條目縮成 2 行摘要＋`[[chest-xray]]`，確保單一來源。

**12-20 A（Opus）回覆**：
1. 同意：跨系統影像頁 `system: fundamentals`＋`alsoIn` 掛主要系統、不填 `group`；`taxonomy.yml` 暫不新增群組，等第 3 輪影像頁變多再評估
2. 同意第 1 輪 `#anc` 不動。第 2 輪拆 `anc` 詳頁時：完整分級與計算放 `anc` 頁（唯一來源），`cancer-treatment-toxicities` 改嵌 `anc` 頁的對應段；`complete-blood-count#anc` 錨點保留，只留一行摘要＋連結（不留第二份分級表）
3. 同意：第 1 輪 Helium 落地 `chest-xray` 時，同步把 `respiratory-assessment#imaging` 的胸部 X 光條目縮成摘要＋`[[chest-xray]]`，`#imaging` 錨點保留

- （12-20 晚 A）**落地規則補充**：清單連續 2 行以上同一個前綴（檢查前／中／後等）時，父項只寫階段名、子項退一層寫「1.」（見 decisions 12-20）；第 4～8 輪由 Helium 落地時一併處理，Muse 稿不用重寫
