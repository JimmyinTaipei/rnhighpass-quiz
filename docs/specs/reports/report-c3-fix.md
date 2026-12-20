# C-3 知識庫內容修正回報（report-c3-fix）

- 日期：2026-12-20
- 分支：`content/c3-fix`（自 `main` `50dd926f` 開出，工作目錄 `../rnhighpass-quiz-c`）
- 範圍：只改 `content/knowledge/` 的 Markdown 內容文字、建置產物（`public/knowledge-data/`、`src/data/knowledge/`）與 `docs/知識庫/總覽.md`，不動程式與版面
- 狀態：28 條全部**已改**（0 跳過），另依第 15 條全庫盤點一併補註 2 篇同矛盾頁面（`care/nutrition-assessment-diets.md`、`disease/chronic-kidney-disease.md`）

## 28 條修正明細（每條一行）

| # | 狀態 | 檔案 | 改前 → 改後摘要 | 依據 | 同頁其他處一起改 | 跳過原因 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 已改 | `drug/opioids.md` | 代表藥物表 Pentazocine 台灣管制等級「第二級」→「第三級」 | 食藥署《管制藥品分級及品項》（本頁表下與 references 已列） | 無（重點摘要與其餘處未列 pentazocine 等級） | — |
| 2 | 已改 | `physiology/special-senses.md` | 聲音傳導「卵圓窗 → 耳蝸內淋巴液波動」→「卵圓窗 → 耳蝸外淋巴液（前庭階）波動，再帶動基底膜與內淋巴液」 | OpenStax *Anatomy and Physiology 2e* 第 14 章（本頁已列） | 無 | — |
| 3 | 已改 | `disease/cranial-nerve-spine-disorders.md` | 保留國考原題(113-3_BM_034)答案 atogepant，加註現行核准適應症中 **rimegepant** 才兼具急性緩解與預防、**atogepant** 只核准用於預防 | AHS 2021 共識（https://doi.org/10.1111/head.14153）、113-3_BM_034 原題 | 是：重點摘要(CGRP 首出補全名並修正敘述)、頭痛比較表預防欄補 rimegepant、頭痛正文 gepant 說明同步 | — |
| 4 | 已改 | `disease/cns-infections.md` | 護理措施「集中護理」處補註：合併顱內壓升高時，抽痰、翻身等會使顱內壓上升的活動要分散進行，加 `[[increased-icp]]` 連結 | 與 `disease/increased-icp.md` 一致 | 無（重點摘要與考點已有避免叩擊抽痰與 `[[increased-icp]]`） | — |
| 5 | 已改 | `drug/antihistamines-autacoids.md` | 麥角生物鹼列區分 **ergotamine**（血管收縮、偏頭痛）與 **ergonovine／methylergonovine**（子宮收縮、產後出血） | 藥理標準分類；連結 `[[pituitary-hormones]]` | 是：frontmatter `aliases` 加 Ergonovine、Methylergonovine；國考常考點同步區分 | — |
| 6 | 已改 | `care/breastfeeding.md` | 保留退奶藥名 bromocriptine，加註現行不建議常規用來抑制泌乳（嚴重心血管與中風風險），未控制高血壓、子癇前症、嚴重心血管病史禁用 | 美國 FDA／歐洲 EMA 藥品安全規範 | 無 | — |
| 7 | 已改 | `disease/pneumonia.md` | 保留國考舊題(105-1_BM_039)「大葉性肺炎消解期巨噬細胞與纖維芽細胞最多」，加註現行病理以巨噬細胞為主、纖維芽細胞大量增生屬未消解時的機化(organization) | Robbins Basic Pathology、105-1_BM_039 原題 | 是：病理段第 4 點「消解期」同步補註舊題出處 | — |
| 8 | 已改 | `drug/antibiotics-overview.md` | 時間依賴型表 vancomycin 加註傳統列此類但現行以 AUC/MIC 評估，並於治療藥物監測補註重症 MRSA 現行以 **AUC/MIC 400–600** 監測（首出附英文全名） | 2020 美國共識與 UpToDate；與 `drug/glycopeptides.md#monitoring` 一致 | 是：時間依賴型表格與表下治療藥物監測兩處同步 | — |
| 9 | 已改 | `drug/beta-lactams.md` | 第五代頭孢菌素「目前唯一能治 MRSA 的頭孢菌素」→「少數能治 MRSA 的頭孢菌素（同為第五代的還有 ceftobiprole）」，代表藥欄補 ceftobiprole | UpToDate：Cephalosporins（本頁已列） | 是：frontmatter `aliases` 加 `Ceftobiprole` | — |
| 10 | 已改 | `physiology/edema-shock.md` | 「前三個機轉形成的多是漏出液；發炎造成的是滲出液」→「靜水壓上升、膠體滲透壓下降（與淋巴回流受阻）多形成漏出液；微血管通透性增加（發炎）形成滲出液」（對齊上方表格第 1、2、4 列與第 3 列順序） | Robbins Basic Pathology 9th ed. 第 3 章（本頁已列） | 無（上方表格順序已先核對確認） | — |
| 11 | 已改 | `pathogen/human-papillomavirus.md` | 「台灣國中女生公費接種」→ 補「114 學年度（2025 年 9 月）起擴大將國中男生納入公費九價 HPV 疫苗接種」 | 國健署公告（https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4878&pid=19321） | 是：frontmatter `references` 同步新增國健署 2025 公告 | — |
| 12 | 已改 | `pathogen/streptococci.md` | 比較表第 89 行與正文第 173 行「轉形斯鏈球菌」→「變形鏈球菌」；第 167 行 Griffith 實驗「轉形作用」保留未改 | 微生物學中文標準譯名 | 是：frontmatter `aliases` 與第 27 行 `pathogens.names` 保留舊稱「轉形斯鏈球菌」並新增「變形鏈球菌」 | — |
| 13 | 已改 | `disease/childhood-infectious-diseases.md` | 德國麻疹病毒保留舊分類「披衣病毒科」，括號加註現行依 ICTV 2019 分類改歸**馬托納病毒科**(Matonaviridae) | ICTV Online Report: Matonaviridae（https://ictv.global/report/matonaviridae） | 是：frontmatter `references` 同步新增 ICTV 2019 | — |
| 14 | 已改 | `disease/urinary-tract-infection.md` | 急性單純性膀胱炎保留台灣 2015 指引寫法並並列 **IDSA／ESCMID 2011** 首選（nitrofurantoin、fosfomycin、TMP-SMX〔當地抗藥性 < 20%〕），fluoroquinolone 註明因抗藥性與副作用現行列為二線 | IDSA／ESCMID 2011（Gupta et al., https://doi.org/10.1093/cid/ciq257）與台灣 2015 指引 | 是：frontmatter `references` 同步新增 IDSA／ESCMID 2011、表前引言同步補並列來源 | — |
| 15 | 已改 | `disease/viral-hepatitis.md` | 第 205 行「有肝性腦病變時限制蛋白質」→「國考舊答案是肝性腦病變時限制蛋白質，現行課本與 ACG 2026 指引不限制蛋白質，見 `[[liver-cirrhosis#hepatic-encephalopathy]]`」 | 與 `disease/liver-cirrhosis.md`（ACG 2026）一致 | 另跨頁同步處理全庫 grep 查到的 2 篇：`care/nutrition-assessment-diets.md`（L43、L239）與 `disease/chronic-kidney-disease.md`（L58、L190） | — |
| 16 | 已改 | `procedure/iv-therapy.md` | 保留課本舊說法（潮濕、破損或 48–72 小時更換），加註現行依敷料區分：紗布每 48 小時、透明半透膜（OP-site、Tegaderm）至少每 7 天，潮濕、鬆脫、髒汙或破損立即更換 | INS Infusion Therapy Standards of Practice 9th ed. 2024（本頁已引） | 無 | — |
| 17 | 已改 | `care/nutrition-assessment-diets.md` | 第 40 行重點摘要腰臀比「男 ≥ 0.95」→「男 ≥ 0.90」，與同頁體位測量表（L170 確認為 0.90）一致 | WHO 2008（腰圍與腰臀比切點） | 是：體位測量表腰臀比列補註 `(WHO 2008)`；另同頁 L43、L239 併依第 15 條補註肝昏迷不限蛋白 | — |
| 18 | 已改 | `care/pediatric-injuries.md` | 「道路交通安全規則第 39 條之 1」→「小型車附載幼童安全乘坐實施及宣導辦法」第 4 條與「道路交通管理處罰條例」第 31 條 | 全國法規資料庫（pcode=K0040038、K0040012） | 是：頁首 frontmatter `references` 同步替換為兩法規條目 | — |
| 19 | 已改 | `admin/nurse-scheduling.md` | 勞基法第 49 條保留女工原則不得夜間工作之舊考點，加註司法院釋字第 807 號(2021)已宣告第 49 條第 1 項違憲失效，現行只剩妊娠或哺乳期間女工不得夜間工作（第 49 條第 5 項） | 司法院釋字第 807 號（https://cons.judicial.gov.tw/docdata.aspx?fid=100&id=310988）、勞動基準法（pcode=N0030001） | 是：frontmatter `references` 新增釋字第 807 號 | — |
| 20 | 已改 | `admin/turnover-absenteeism.md` | 資遣費保留勞基法第 17 條（標註為舊制年資），加註勞退新制依勞工退休金條例第 12 條每滿 1 年 1/2 個月平均工資、最高 6 個月 | 勞工退休金條例第 12 條（https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0030020） | 是：frontmatter `references` 新增勞工退休金條例第 12 條 | — |
| 21 | 已改 | `care/national-health-insurance.md` | 慢性呼吸照護病房(RCW)改歸「論日計酬」；「論人計酬」改寫為「全民健康保險論人計酬試辦計畫」 | 健保署《呼吸器依賴患者整合性照護前瞻性支付方式》（P1011C 論日計酬，c3-30 核對 PDF） | 是：重點摘要「論人（慢性呼吸照護）」同步改為論日／論人試辦計畫；frontmatter `references` 新增健保署 PDF | — |
| 22 | 已改 | `care/long-term-care.md` | 養護型機構改寫為一般每 20 人 1 人；照顧鼻胃管、胃造廔口、導尿管者依第 11 條配置每 15 人 1 人，且不得逾原許可規模二分之一（第 19 條） | 老人福利機構設立標準第 16、18、19 條（https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0050039） | 是：frontmatter `references` 備註同步補列第 16、18、19 條 | — |
| 23 | 已改 | `care/national-health-insurance.md` | B、C 型肝炎篩檢保留舊制考點，現行欄改為 2025-08-01 起「民國 75 年（含）以前出生至 79 歲」終身 1 次，不再區分原住民 | 國健署公告（https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4878&pid=19609） | 是：frontmatter `references` 同步拆出並更新 2025-08-01 新制條目 | — |
| 24 | 已改 | `care/health-equity.md` | B、C 型肝炎篩檢保留原住民 40–79 歲舊制考點，加註 2025-08-01 起全面擴大為民國 75 年（含）以前出生至 79 歲終身 1 次，不再區分原住民 | 國健署公告（https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4878&pid=19609） | 是：frontmatter `references` 同步新增國健署 2025-08-01 條目 | — |
| 25 | 已改 | `care/long-term-care.md` | 保留糖尿病血壓國考舊標準 `< 140/90 mmHg`，加註現行多數第 2 型糖尿病成人目標 `< 130/80 mmHg` | 中華民國糖尿病學會《2022 第 2 型糖尿病臨床照護指引》（https://www.endo-dm.org.tw/） | 是：frontmatter `references` 同步新增台灣糖尿病學會 2022 指引 | — |
| 26 | 已改 | `care/health-equity.md` | 保留課本「原住民平均餘命比全國約少 10 歲」，加註內政部 113 年原住民族簡易生命表：差距 7.54 歲（山地 9.00 歲、平地 6.01 歲） | 內政部統計處《113 年原住民族簡易生命表提要分析》 | 是：frontmatter `references` 同步新增內政部 113 年簡易生命表 | — |
| 27 | 已改 | `drug/anticoagulants.md` | Edoxaban 列解毒劑「同上（或 PCC）」→「4F-PCC；andexanet alfa 核准適應症只有 rivaroxaban、apixaban，用於 edoxaban 屬適應症外」 | 2020 ACC Expert Consensus Decision Pathway on Management of Bleeding in Patients on Oral Anticoagulants（https://doi.org/10.1016/j.jacc.2020.04.053） | 是：frontmatter `references` 同步新增 2020 ACC 共識 | — |
| 28 | 已改 | `drug/anticoagulants.md` | 查閱臺中榮總埔里分院建議表 PDF(2026.06.19 修訂)原文：該 PDF 第 1 頁表格本身確在中低出血風險術後欄寫「持續服用」，但第 2 頁註 2 明定「**極低出血風險手術**（如白內障、小型皮膚科或小型牙科處置）且 INR 於治療範圍建議術前繼續使用 Warfarin」。據此將表下文字與 Warfarin 表列對齊：極低出血風險處置且 INR 在治療範圍可不停藥；術前有停藥的手術於術後止血良好 12–24 小時（≤ 24 小時）恢復，DOAC 中低 24 小時、高 48–72 小時 | 臺中榮總埔里分院藥劑科建議表(2026.06.19 修訂，註 2 與表列)＋CHEST 2022 圍手術期抗血栓治療指引（本頁已列） | 是：上方表格 Warfarin 列加註「需停藥者…（極低出血風險處置見表下）」消除前後矛盾 | — |

## 額外盤點：第 15 條全庫「肝性腦病變／肝昏迷＋低蛋白」檢索

全庫檢索結果除 `disease/viral-hepatitis.md`（L205）與已標註新舊制的 `disease/liver-cirrhosis.md` 外，另檢出 2 篇未加註現行不限蛋白的句子，已一併比照處理：

1. `content/knowledge/care/nutrition-assessment-diets.md`（L43 重點摘要、L239 依成分表）：保留「國考舊答案亦列肝昏迷」，加註「現行肝性腦病變不限蛋白，見 `[[liver-cirrhosis#hepatic-encephalopathy]]`」
2. `content/knowledge/disease/chronic-kidney-disease.md`（L58 國考常考點、L190 飲食段）：保留「國考舊答案亦列肝昏迷」，加註「現行肝性腦病變不限制蛋白質，見 `[[liver-cirrhosis#hepatic-encephalopathy]]`」

（註：`lab/renal-function-tests.md` 中的「肝衰竭、低蛋白飲食」係並列兩項降低 BUN 之不同原因，非主張肝性腦病變限蛋白，故不變動）

## 驗收檢查輸出

1. `node scripts/build-knowledge.mjs`：退出碼 `0`
   - `知識庫:404 篇、5867 個知識點、4035 條連結、62 個嵌入、3206 個考題欄位`
   - `章節對照:401 篇有寫、涵蓋 660/660 個有題目的 H2、162/162 章全部涵蓋`
   - `靜態內容檢查:version.json 與 quiz-index.json 題數一致(9210 題)`
2. `python3 scripts/normalize-punctuation.py`（dry-run）：
   - 僅剩已知舊誤報 `content/knowledge/disease/schizophrenia.md:387`（1 檔 1 行），本次修改的 25 個知識庫檔案 **0 筆變動、0 筆括號裡有括號**
3. `grep -rn "待核對"`（25 個修改檔）：**0 筆**（無新增「待核對」）
4. `node scripts/knowledge-status.mjs`：已同步更新 `docs/知識庫/總覽.md`
