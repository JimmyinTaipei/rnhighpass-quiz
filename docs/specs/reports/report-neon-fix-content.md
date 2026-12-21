# 第二審內容修正與第 73 節無來源數字逐行核對報告（Antigravity Neon high）

- **執行者**：Antigravity Neon high
- **分支**：`neon-fix-content`（基於 `main` `2c8d7690`）
- **範圍**：
  - 依交辦修第二審退回之內容問題第 **2、3、4、5** 項（第 1 項 `R-389-1` 與第 6 項醫療暴力罰金已於第 71 節完成，依交辦跳過）
  - 第 **7** 項：逐行核對 `git diff b0d55dae^1 b0d55dae -- content/knowledge` 中全部 **83** 處含數字改動行（移除「課本」字樣後失去出處之數值），有權威來源即附上官方／實證網址，無權威來源即標註「待核對」，並保留國考答案
  - 未更動任何 `content/chapter-reading/` 檔案（章節 JSON 與摘要重算留交 A 處理）
- **總結**：共修改 **22** 篇知識頁（`content/knowledge/`）與對應建置產物（`public/knowledge-data/`、`src/data/knowledge/index.json`）；**0** 個已放行章（`approved`）受影響，**15** 個已審閱章（`review`：基護 14 章、精神 1 章）`sourceDigest` 變動，清單如下。

---

## 受影響章號清單（供 A 重算摘要）

### 已放行章（`approved`）— 0 章

- 無（行政 `403～410` 均未受本次修改影響）。

### 已凍結審閱章（`review`）— 15 章

| 章號 | 科目／檔案 | 目前版本 | 變動來源錨點 | 原 `sourceDigest` → 新 `sourceDigest` |
|---|---|---|---|---|
| **386** | `fundamentals/386.json` | v4 (`review`) | `patient-safety-environment#comfort` | `d39c1d35dbac...` → `d4d0a1044be1...` |
| **387** | `fundamentals/387.json` | v2 (`review`) | `observation-communication#channels` | `7ed980642616...` → `1ad45f6d3b3d...` |
| **388** | `fundamentals/388.json` | v2 (`review`) | `documentation-orders#exam-points`（整頁來源摘要） | `2f4c1858e0d7...` → `8b820c9a083b...` |
| **391** | `fundamentals/391.json` | v2 (`review`) | `hygiene-comfort-care#summary`、`#purpose`、`#oral-solutions`、`#nail-foot-care`；`positioning-body-mechanics#general-positions` | `ca8bbd58c6cd...` → `93a3e589ea00...` |
| **392** | `fundamentals/392.json` | v2 (`review`) | `activity-immobility#summary`、`#cane-walker`；`pressure-injury#summary`、`#causes`、`#prevention`；`positioning-body-mechanics#general-positions` | `16403ec1bf6a...` → `09a1e5ec98e9...` |
| **393** | `fundamentals/393.json` | v2 (`review`) | `sleep-rest#summary`、`#sleep-stages` | `6a0c9f4d8aaa...` → `998f0b6723b8...` |
| **394** | `fundamentals/394.json` | v2 (`review`) | `body-temperature#measurement`、`#fever`、`#fever-care`、`#hypothermia`；`pulse-blood-pressure#pulse-technique`、`#bp-factors`、`#bp-equipment` | `ae94af3db333...` → `3d60c5b796b9...` |
| **395** | `fundamentals/395.json` | v2 (`review`) | `heat-cold-therapy#heat-indications`、`#cold-methods` | `22fd03de665a...` → `bfe0029abc59...` |
| **396** | `fundamentals/396.json` | v2 (`review`) | `nutrition-assessment-diets#macronutrients`、`#food-guide`、`#screening`；`enteral-parenteral-nutrition#summary`、`#routes`、`#ng-care`、`#parenteral-nutrition` | `502818624bb2...` → `c4dfaae0cd7d...` |
| **397** | `fundamentals/397.json` | v3 (`review`) | `medication-administration-principles#drug-effects`、`#dose-factors`、`#three-reads-five-rights`、`#nursing-process`；`injections#intradermal`、`#intravenous`；`non-parenteral-medication#rectal`、`#vaginal` | `03f831a300fe...` → `dbc6e259dd2c...` |
| **398** | `fundamentals/398.json` | v3 (`review`) | `fluid-electrolytes#compartments`；`iv-therapy#care` | `c5a4debc14a4...` → `341c9cb91e58...` |
| **399** | `fundamentals/399.json` | v3 (`review`) | `bowel-elimination#factors`、`#constipation`、`#enema-types`；`urinary-elimination#catheter-selection`、`#pitfalls` | `7cd01bac496d...` → `56df563c86b4...` |
| **400** | `fundamentals/400.json` | v2 (`review`) | `bandaging#exam-points`（整頁來源摘要） | `de66d95ffeb1...` → `7aa56d9e1c60...` |
| **402** | `fundamentals/402.json` | v2 (`review`) | `admission-discharge-specimens#specimen-principles` | `d92f7842eadb...` → `f2b263cf4e8f...` |
| **462** | `10_精神/462.json` | v2 (`review`) | `observation-communication#channels` | `896bbf773b0a...` → `4f539c355599...` |

---

## 一、第二審退回內容問題修正（第 2–5 項）

> 第 1 項（`R-389-1`）與第 6 項（`schizophrenia#medical-violence` 併科罰金上限）已於第 71 節合併完成，依交辦跳過。

| 項目 | 頁 | 錨點 | 改前 | 改後 | 來源 |
|---|---|---|---|---|---|
| **2. R-394-2** | `content/knowledge/procedure/body-temperature.md` | `#measurement` | `4. **水銀體溫計**已禁止使用（環保署），國考仍可能出現` | `4. **水銀體溫計**依原環保署（現環境部）「限制水銀體溫計輸入及販賣」公告，**2008 年 7 月 1 日**起禁止輸入及販賣給一般民眾（僅得販賣予醫療機構），**2011 年 7 月 1 日**起全面禁止販賣（含醫療機構），國考仍可能出現（來源：行政院公報環署廢字第 0970021484 號公告、環境部新聞稿）` | [行政院公報：環署廢字第 0970021484 號公告](https://gazette.nat.gov.tw/EG_FileManager/eguploadpub/eg014059/ch07/type1/gov60/num20/Eg.pdf)、[環境部新聞稿](https://enews.moenv.gov.tw/moenv-news/zh-tw/News/8122) |
| **3. R-395-1** | `content/knowledge/procedure/heat-cold-therapy.md` | `#heat-indications`（第 73 節已在 `395.json` `t-7357` 以 `sharedAt` 掛好） | `用熱的禁忌：…、**頭部**、…` | `用熱的禁忌：…、**頭部**（頭部熱療會使腦血管擴張、血流量增加與腦充血，造成顱內壓上升，引發頭痛、噁心嘔吐，107-1-基護行政-25）、…` | 國考 `107-1_FA_025`（生理機轉與禁忌依據） |
| **4. R-397-2** | `content/knowledge/procedure/medication-administration-principles.md` | `#nursing-process`（`397.json` `t-7368` 主展開、`t-7384` `extensions` 引用） | `1. **評估**：用藥史、過敏史、肝腎功能、吞嚥與意識、生命徵象與檢驗值（例：給 digoxin 前量心尖脈、給降壓藥前量血壓）` | 展開為四項給藥前評估重點：① **Digoxin** 給藥前量心尖脈滿 1 分鐘，成人 **< 60 次／分**暫停給藥並通知醫師（≥ 60 次／分如 64 次／分可續給，`110-1-基護行政-21`）；② **Morphine** 評估呼吸次數與深度、鎮靜程度與疼痛（按時給藥提早劇痛應評估疼痛並與醫師討論調整處方，`105-1-基護行政-21`）；③ **Lasix(furosemide)** 評估血壓、電解質（尤其血鉀）與輸出入量，衛教早餐飯後服用與適量攝取含鉀食物（`112-3-基護行政-8`）；④ **Nitroglycerin(NTG)** 與降壓藥評估血壓及胸痛部位與程度（`107-2-基護行政-20`） | 國考 `110-1_FA_021`、`105-1_FA_021`、`112-3_FA_008`、`107-2_FA_020`；[2023 台灣心臟學會慢性心衰竭藥物治療共識](https://doi.org/10.6515/ACS.202305_39%283%29.20230301A) p.12；跨連 `[[digoxin#pre-administration]]`、`[[opioids#nursing-administration]]`、`[[loop-diuretics#administration]]` |
| **5. R-399-1** | `content/knowledge/procedure/bowel-elimination.md` | `#factors`（`399.json` `t-7396` 展開段，對應 `108-1_FA_033` `topic_id: 7396`） | `\| 習慣與環境 \| 定時排便習慣、隱私、如廁姿勢（習慣蹲姿的人坐著不易解） \|` | `\| 習慣與環境 \| 定時排便習慣、隱私、如廁姿勢（習慣蹲姿的人坐著不易解）；臥床使用便盆時注意舒適與溫度，**心血管疾病或心肌梗塞急性期病人使用便盆前應先溫熱**，以減少冷刺激引起血管收縮與迷走神經反射而增加心臟負擔，並由護理師協助翻身放置、避免病人自行用力抬臀或做伐氏操作（108-1-基護行政-33） \|` | 國考 `108-1_FA_033` |

---

## 二、第 73 節（`b0d55dae`）移除「課本」後含數字改動行逐行核對（共 83 行）

### 2A. 本次已修改（附權威來源或標註「待核對」，共 62 行／22 檔）

| # | 頁 | 錨點 | 改前 | 改後（摘要／關鍵變更） | 來源／處置 |
|---|---|---|---|---|---|
| 1 | `care/activity-immobility.md` | `#summary` | 助行器…手肘微彎（常見 15–20 度；國考題寫 ≤ 30 度） | 手肘微彎（常見 15–20 度，待核對；國考題寫 ≤ 30 度） | 15–20 度標待核對；保留國考 ≤ 30 度 |
| 2 | `care/activity-immobility.md` | `#cane-walker` | 助行器…手肘微彎（常見 15–20 度，國考題寫可彎 ≤ 30 度） | 手肘微彎（常見 15–20 度，待核對；國考題寫可彎 ≤ 30 度） | 同上 |
| 3 | `care/documentation-orders.md` | `#exam-points` | 電子簽章「48 小時內」錯，正確是 **24 小時**（108-2-基護行政-21） | 改為「法定為 **24 小時**內完成」並附法規條文網址 | [全國法規資料庫《醫療機構電子病歷製作及管理辦法》第 11 條](https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=L0020121&flno=11)；國考 `108-2_FA_021` |
| 4 | `care/nutrition-assessment-diets.md` | `#macronutrients` | 組成蛋白質的胺基酸常說 20 種（另有寫 22 種）；必需胺基酸成人 9 種（另有寫 10 種，含兒童需要的精胺酸） | 補明標準 20 種（含硒代半胱胺酸、吡咯賴胺酸另有寫 22 種）、成人 9 種與精胺酸屬兒童成長期條件性必需胺基酸，附網址 | [StatPearls: Biochemistry, Essential Amino Acids](https://pubmed.ncbi.nlm.nih.gov/32496725/) |
| 5 | `care/nutrition-assessment-diets.md` | `#food-guide` | **國民飲食指標**重點…每週至少 150 分鐘…母乳哺餵至少 6 個月…男性 2 杯、女性 1 杯（國健署 2018） | 核對原文相符，補官方手冊 PDF 網址 | [衛福部國健署《國民飲食指標手冊》2018](https://health99.hpa.gov.tw/Uploads/Health99/Materials/30788.pdf) |
| 6 | `care/nutrition-assessment-diets.md` | `#screening` | MUST(BAPEN…)…BMI／3–6 個月體重減輕／超過 5 天沒進食計分 | 核對相符，補 BAPEN 官方 Toolkit 網址 | [BAPEN MUST Toolkit](https://www.bapen.org.uk/must-and-self-screening/must-toolkit/) |
| 7 | `care/observation-communication.md` | `#channels` | 語言溝通（說與寫）約占 **35%**；非語言約 **65%**（Birdwhistell 估算，強調非語言占比高） | 註明「Birdwhistell 1970 早期估算，強調非語言占比高，非精確臨床實測比例，原著頁碼待核對」 | 早期人類學估算，標原著頁碼待核對 |
| 8 | `care/patient-safety-environment.md` | `#exam-points` | 室內外溫差 4–6 ℃（說 1–3 ℃ 是錯的） | 補註「4–6 ℃ 為傳統護理考點，待核對」 | 保留國考對照，傳統數字標待核對 |
| 9 | `care/patient-safety-environment.md` | `#exam-points` | 手術室溫度與溼度：國考答案 **20–27 ℃、50–70%**（醫療機構設置標準 20–28 ℃、溼度 50–80%） | 確認兩組數字均為法規原文，改寫為「現行法規為室溫 **20–28 ℃**、相對濕度 **50–80%**」並附網址 | [全國法規資料庫《醫療機構設置標準》附表（一）醫院設置基準表](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020025)（第 26 頁原文） |
| 10 | `care/patient-safety-environment.md` | `#comfort`（溫度列） | 約 20–24 ℃（另一種寫法 20–23.8 ℃）；溫差 **4–6 ℃**；手術室等依《醫療機構設置標準》20–28 ℃ | 左欄標「均為傳統護理參考值，待核對」；右欄附《醫療機構設置標準》附表一網址 | [全國法規資料庫《醫療機構設置標準》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020025)；一般病房溫度標待核對 |
| 11 | `care/patient-safety-environment.md` | `#comfort`（溼度列） | **支氣管炎、呼吸道感染約 80%**（黏膜不乾）；氣喘偏低（10–20%，過溼易誘發）；手術室偏高（防靜電火花） | 支氣管炎約 80% 保留國考考點並標待核對；氣喘改為「傳統寫法偏低至 10–20%，待核對；現行環境指引如美國 EPA 建議室內相對濕度維持 **30–50%** 以防塵蟎與黴菌滋生」；手術室補法規 **50–80%** | [美國 EPA 氣喘控制指引](https://www.epa.gov/asthma/asthma-triggers-gain-control)、[《醫療機構設置標準》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020025)；10–20% 與 80% 標待核對 |
| 12 | `care/patient-safety-environment.md` | `#comfort`（第 3 點） | 《醫療機構設置標準》溫度為 20–28 ℃、溼度另有 50–80% 的寫法 | 改正為「現行《醫療機構設置標準》附表（一）醫院設置基準表明定手術室、產房、加護病房、嬰兒室應維持**室溫 20–28 ℃、相對濕度 50–80%**」，保留國考 `110-2-基護行政-17` | [全國法規資料庫《醫療機構設置標準》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020025) |
| 13 | `care/sleep-rest.md` | `#summary` | 一個週期約 **90 分鐘**，成人一晚約 **4–6 個週期**（國考答案也接受 4–5 個） | 補 StatPearls 網址並保留國考 4–5 個 | [StatPearls: Physiology, Sleep Stages](https://www.ncbi.nlm.nih.gov/books/NBK526132/) |
| 14 | `care/sleep-rest.md` | `#sleep-stages` | 新版分期已把 NREM 第 3、4 期合併為 N3；國考仍用四期 | 補「美國睡眠醫學會(AASM)新版分期」與 StatPearls 網址，保留國考四期 | [StatPearls: Physiology, Sleep Stages](https://www.ncbi.nlm.nih.gov/books/NBK526132/) |
| 15 | `disease/pressure-injury.md` | `#summary` | 壓迫不解除，3–4 小時內就可能形成（臨床以每 2 小時翻身為原則） | 改為「傳統說法 3–4 小時內就可能形成（確切時數待核對；臨床以每 2 小時翻身為原則）」並附網址 | [StatPearls: Pressure Injury](https://www.ncbi.nlm.nih.gov/books/NBK553107/)；3–4 小時標待核對 |
| 16 | `disease/pressure-injury.md` | `#summary` | **先搖高床尾再搖床頭**（傳統說法：床頭不超過 45 度） | 改為「國際指引建議床頭盡量不超過 **30 度**（附網址；傳統說法為 45 度）」 | [StatPearls: Pressure Injury](https://www.ncbi.nlm.nih.gov/books/NBK553107/) |
| 17 | `disease/pressure-injury.md` | `#causes`（壓力列） | 超過微血管壓（正常約 12–32 mmHg） | 改為「超過微血管閉鎖壓（動脈端約 **32 mmHg**、靜脈端約 8–12 mmHg，傳統常寫 12–32 mmHg）」並附網址 | [StatPearls: Pressure Injury](https://www.ncbi.nlm.nih.gov/books/NBK553107/) |
| 18 | `disease/pressure-injury.md` | `#causes`（剪力列） | 床頭不超過 45 度（傳統說法） | 改為「床頭盡量不超過 **30 度**（附網址；傳統說法為 45 度）」 | [StatPearls: Pressure Injury](https://www.ncbi.nlm.nih.gov/books/NBK553107/) |
| 19 | `disease/pressure-injury.md` | `#prevention`（減少剪力） | 床頭盡量不超過 30 度（傳統說法為 45 度） | 補 PMC 系統性回顧網址，保留傳統 45 度對照 | [PMC9325194](https://pmc.ncbi.nlm.nih.gov/articles/PMC9325194/) |
| 20 | `disease/pressure-injury.md` | `#prevention`（輪椅） | **不久坐超過 1–2 小時** | 補註「（傳統建議，現行指引依個別耐受度定時減壓，待核對）」 | 1–2 小時固定時限標待核對 |
| 21 | `physiology/fluid-electrolytes.md` | `#compartments` | 正常成人尿量每天 1–2 L，約每小時每公斤 1 mL | 改為「正常成人尿量約每小時每公斤 **0.5–1 mL**（以 70 kg 成人計約 800–2,000 mL／天，常簡寫每天 1–2 L、約 1 mL/kg/h）」並附網址 | [StatPearls: Normal and Abnormal Urine Output](https://www.ncbi.nlm.nih.gov/books/NBK606132/) |
| 22 | `procedure/admission-discharge-specimens.md` | `#exam-points` | 精液：**取精後室溫、1–2 小時內送檢**（依國考 108-2-產兒-39） | 保留國考答案，補註 WHO 第 6 版（2021）建議維持 20–37 ℃ 並於 **1 小時內**開始檢驗 | 國考 `108-2_OP_039`；[WHO 精液檢查手冊第 6 版(2021)](https://www.who.int/publications/i/item/9789240030787) |
| 23 | `procedure/admission-discharge-specimens.md` | `#specimen-principles` | 精液：取精後**室溫保存、1–2 小時內送檢**…（依國考 108-2-產兒-39） | 同上，補 WHO 第 6 版網址對照 | 國考 `108-2_OP_039`；[WHO 精液檢查手冊第 6 版(2021)](https://www.who.int/publications/i/item/9789240030787) |
| 24 | `procedure/bandaging.md` | `#exam-points` | 包紮後「**每 30 分鐘**評估末梢血循」被列為錯誤選項（111-2-基護行政-49；另一種寫法是 20 分鐘後評估一次，之後每 2–4 小時） | 「20 分鐘後評估一次，之後每 2–4 小時」補標「待核對」；保留國考 `111-2-基護行政-49` | 無單一權威指引直連，標待核對 |
| 25 | `procedure/body-temperature.md` | `#measurement` | 正常範圍（成人 11–65 歲）：口溫 36.4–37.6、肛溫 37–38.1、腋溫 35.2–36.9、耳溫 35.9–37.6 ℃ | 補 StatPearls 核心體溫參考約 36.5–37.5 ℃，原 11–65 歲各部位確切區間標「待核對」 | [StatPearls: Physiology, Temperature Regulation](https://www.ncbi.nlm.nih.gov/books/NBK507838/)；各部位細分區間標待核對 |
| 26 | `procedure/body-temperature.md` | `#fever` | 定義：體溫 > **38 ℃**；COVID-19 期間指揮中心用耳溫 ≥ 38 ℃、額溫 ≥ 37.5 ℃ | 改「中心體溫 ≥ **38 ℃**」並附台灣兒童感染症醫學會指引網址 | [台灣兒童感染症醫學會《兒童發燒處置建議》](https://www.pids.org.tw/index.php?route=education/education&path=92) |
| 27 | `procedure/body-temperature.md` | `#fever` | 分級（肛溫）：低度 38.1–39、中度 39.1–40、高燒 40.1–41.1、體溫過高 > 41.1 ℃ | 標註「（肛溫，傳統分級切點待核對）」 | 無單一現行權威指引對應，標待核對 |
| 28 | `procedure/body-temperature.md` | `#fever-care` | 室溫約 **20–24 ℃**（另一種寫法 20–23.9 ℃），安靜、通風；不要調高到 27–28 ℃ | 標註「（另一種寫法 20–23.9 ℃，傳統參考範圍待核對）」 | 保留國考對照，標待核對 |
| 29 | `procedure/body-temperature.md` | `#fever-care` | 降溫（依醫囑，兒科常規）：37.5–38 水枕、38–38.5 冰枕、38.5–39.5 栓劑、39.5 以上溫水拭浴 | 改為「舊兒科護理常規…（此階梯切點待核對）」，並補現行台灣兒童感染症醫學會不建議對感染發燒常規使用冰枕／溫水拭浴 | [台灣兒童感染症醫學會《兒童發燒處置建議》](https://www.pids.org.tw/index.php?route=education/education&path=92)；舊階梯切點標待核對 |
| 30 | `procedure/body-temperature.md` | `#hypothermia` | 凍傷：泡溫水回溫（常見做法 **40–42 ℃**；另有舊說法從 10–15 ℃ 開始逐漸加溫） | 補現行 WMS 2024 指引 **37–39 ℃** 與 PubMed 網址，保留傳統急護教材 40–42 ℃，舊說法 10–15 ℃ 標待核對 | [WMS 2024 凍傷臨床指引](https://pubmed.ncbi.nlm.nih.gov/38577729/)；10–15 ℃ 標待核對 |
| 31 | `procedure/bowel-elimination.md` | `#constipation` | 便秘：每週排便少於 3 次、糞便乾硬、用力、排不乾淨 | 補註「符合 Rome IV 功能性便秘特徵」並附網址 | [StatPearls: Constipation](https://www.ncbi.nlm.nih.gov/sites/books/NBK513291/) |
| 32 | `procedure/bowel-elimination.md` | `#enema-types` | 保留時間：另一種寫法為保留灌腸 **15–30 分鐘**、甘油灌腸 15–30 分鐘、大量 5–10 分鐘；國考 `105-1-38`／`105-1-33` | 傳統另一種寫法標「（傳統範圍待核對）」，國考答案完整保留 | 國考 `105-1_FA_038`、`105-1_FA_033`；另一種寫法標待核對 |
| 33 | `procedure/enteral-parenteral-nutrition.md` | `#summary` | 現行指引以 X 光為準、床邊 pH ≤ 5.5、不建議打空氣聽診 | 改為「以床邊 pH ≤ 5.5 為首選、必要時照 X 光、不建議打空氣聽診」並附 NHS 官方安全警訊 PDF 網址 | [NHS Patient Safety Alert](https://www.england.nhs.uk/wp-content/uploads/2013/12/psa-ng-tube.pdf) |
| 34 | `procedure/enteral-parenteral-nutrition.md` | `#exam-points` | 國考 `115-2-基護行政-31`…另一種寫法為每日旋轉 45 度 | 「每日旋轉 45 度」補標「（待核對）」，保留國考答案 | 國考 `115-2_FA_031`；每日旋轉 45 度標待核對 |
| 35 | `procedure/enteral-parenteral-nutrition.md` | `#routes` | 預計 4–6 週以上用造瘻，否則鼻胃管 | 改為「預計超過 **4 週**（常見寫 4–6 週以上）用造瘻」並附 ESPEN 官方指引 PDF 網址 | [ESPEN 臨床營養指引](https://www.espen.org/files/ESPEN-Guidelines/ESPEN_practical_guideline_Clinical_nutrition_in_surgery.pdf) |
| 36 | `procedure/enteral-parenteral-nutrition.md` | `#ng-care` | 國考 `115-2-基護行政-31`…與另一種寫法「每日旋轉 45 度」不同 | 「每日旋轉 45 度」補標「（待核對）」，保留國考答案 | 國考 `115-2_FA_031`；每日旋轉 45 度標待核對 |
| 37 | `procedure/enteral-parenteral-nutrition.md` | `#parenteral-nutrition` | 紗布至少每 2 天、透明敷料每 7 天換，髒濕鬆脫立即換（衛福部） | 補衛福部疾管署與 INS 2024 網址（與 `iv-therapy#equipment` 對齊） | [衛福部疾管署組合式照護資源](https://www.cdc.gov.tw/Category/MPage/K20wqCzSTz_eSz3Yyk0m9w)、[INS 2024](https://pubmed.ncbi.nlm.nih.gov/38211609/) |
| 38 | `procedure/heat-cold-therapy.md` | `#cold-methods` | 發燒時（國健署）：適度發燒可提升免疫力，41 ℃ 以下不會直接傷害腦… | 原 frontmatter 國健署舊網址已導回首頁；改附有效之台灣兒童感染症醫學會《兒童發燒處置建議》網址並對齊物理退燒立場 | [台灣兒童感染症醫學會《兒童發燒處置建議》](https://www.pids.org.tw/index.php?route=education/education&path=92) |
| 39 | `procedure/hygiene-comfort-care.md` | `#summary` | **1% 雙氧水**（傷牙肉）與**蘇打水**（燒灼感）已不建議使用 | 雙氧水附 PubMed 黏膜損傷文獻；1% 蘇打水濃度與停用依據標待核對 | [PubMed 3470495](https://pubmed.ncbi.nlm.nih.gov/3470495/)；1% 蘇打水標待核對 |
| 40 | `procedure/hygiene-comfort-care.md` | `#purpose` | 重複使用的臉盆在 48 小時內就會殘留 MRSA 等細菌；ICU 改用 **2% CHG** 拋棄式擦澡巾可減少感染 | 臉盆細菌儲槽附 Johnson et al. 2009、2% CHG 附 Climo et al. 2009；「48 小時內」確切時限未見於 Johnson 2009 摘要，標待核對 | [Johnson et al., 2009](https://pubmed.ncbi.nlm.nih.gov/19116402/)、[Climo et al., 2009](https://pubmed.ncbi.nlm.nih.gov/19384220/)；48 小時標待核對 |
| 41 | `procedure/hygiene-comfort-care.md` | `#oral-solutions`（優碘） | 水性優碘…**要稀釋**（1：15，依醫囑與院內規範） | 改為「（常見 1：15，待核對，依醫囑與院內規範）」 | 1：15 比例無單一權威標準，標待核對 |
| 42 | `procedure/hygiene-comfort-care.md` | `#oral-solutions`（雙氧水、蘇打水 2 行） | 1% 雙氧水會損傷牙肉現已不建議；1% 蘇打水有燒灼感臨床已不使用 | 雙氧水附 PubMed 3470495／8859608；1% 蘇打水濃度與停用依據標待核對 | [PubMed 3470495](https://pubmed.ncbi.nlm.nih.gov/3470495/)、[PubMed 8859608](https://pubmed.ncbi.nlm.nih.gov/8859608/)；1% 蘇打水標待核對 |
| 43 | `procedure/hygiene-comfort-care.md` | `#nail-foot-care` | 足部按摩禁忌：…**血小板過低(< 50,000)或出血傾向** | 改為「**血小板過低（< 50,000，確切切點待核對）或出血傾向**」 | `< 50,000` 切點無單一權威指引直連，標待核對 |
| 44 | `procedure/injections.md` | `#intradermal` | 陽性切點（來源：[疾管署《結核病診治指引》](https://www.cdc.gov.tw/)）≥ 5／≥ 10／≥ 15 mm | 原僅連疾管署首頁，換為第七版官方專頁直連網址 | [疾管署《結核病診治指引》第七版](https://www.cdc.gov.tw/InfectionReport/Info/-D0xD7J-BYjaaDMH5YMuSA?infoId=WntFbrMaP_QEYVFYkm11og) |
| 45 | `procedure/injections.md` | `#intravenous` | 護理人員依護理人員法第 24 條…臨時急救另見醫師法第 28 條除外規定 | 補全國法規資料庫兩條文直連網址 | [《護理人員法》第 24 條](https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=L0020166&flno=24)、[《醫師法》第 28 條](https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=L0020001&flno=28) |
| 46 | `procedure/iv-therapy.md` | `#care` | 液面高於注射部位約 **90 cm**（國考也有 75–90 cm 的說法） | 標「（傳統護理參考高度，待核對；國考也有 75–90 cm 的說法）」 | 保留國考 75–90 cm，90 cm 標待核對 |
| 47 | `procedure/medication-administration-principles.md` | `#drug-effects` | 中西藥一起吃：一般建議間隔 1–2 小時，當歸、銀杏會增加出血風險 | 依食藥署衛教改為「一般建議至少間隔 **2 小時**（部分臨床衛教寫 1–2 小時），且仍須由醫師或藥師評估交互作用」並附網址 | [衛福部食藥署](https://www.fda.gov.tw/tc/newsContent.aspx?cid=5049&id=19430) |
| 48 | `procedure/medication-administration-principles.md` | `#dose-factors` | 一般劑量：**12 歲以上**…**60–80 歲約成人的 4/5**；**80 歲以上約 1/2** | 標「（傳統經驗法則，現代臨床依腎功能與藥品仿單調整，待核對）」 | 舊比例經驗法則無權威指引支持，標待核對 |
| 49 | `procedure/medication-administration-principles.md` | `#three-reads-five-rights` | 三讀五對自 2004 年起列在國內病人安全目標的用藥安全… | 調整為「我國自 2004 年起由衛生主管機關委託醫策會推動病人安全年度工作目標並納入用藥安全；2004 年原始目標條文直連待核對」 | 2004 年原始目標手冊直連標待核對 |
| 50 | `procedure/non-parenteral-medication.md` | `#rectal`（深度） | 成人：國考約 6.4–7.6 cm…另有概念圖寫「約 2–4 公分」（引 Lowry 2016） | 保留全部國考答案，補 Lowry (2016) *Nursing Times* PubMed 網址 | 國考 `110-1_FA_017`、`111-2_FA_003`、`109-1_FA_007`；[Lowry 2016](https://pubmed.ncbi.nlm.nih.gov/27071237/) |
| 51 | `procedure/non-parenteral-medication.md` | `#rectal`（時間） | **飯前約 30 分鐘**塞，配合飯後的胃結腸反射 | 補標「（國考常見說法，待核對）」 | 保留國考對照，標待核對 |
| 52 | `procedure/non-parenteral-medication.md` | `#vaginal` | 推入約 8–10 cm…另一種寫法約 5 cm；國考 112-3_FA_010 判只塞 2 cm 為錯 | 8–10 cm 與 5 cm 補標「此兩組深度數值待核對」，保留國考 `112-3_FA_010` | 國考 `112-3_FA_010`；兩組公分數標待核對 |
| 53 | `procedure/positioning-body-mechanics.md` | `#general-positions`（仰臥） | 腰椎穿刺後與脊髓麻醉後**去枕**平躺（常見為 6–8 小時） | 保留傳統考點 6–8 小時（標待核對），補現行 Cochrane 系統性回顧顯示常規平躺無法預防穿刺後頭痛 | [Cochrane 2016 (PubMed 26950232)](https://pubmed.ncbi.nlm.nih.gov/26950232/)；6–8 小時標待核對 |
| 54 | `procedure/positioning-body-mechanics.md` | `#general-positions`（ARDS） | ARDS 俯臥通氣：研究顯示，PaO₂/FiO₂ < 150 mmHg 者每天俯臥**至少 16 小時**可降低死亡率 | 補 PROSEVA 試驗（NEJM 2013）PubMed 網址 | [PROSEVA 試驗(NEJM 2013)](https://pubmed.ncbi.nlm.nih.gov/23688302/) |
| 55 | `procedure/pulse-blood-pressure.md` | `#pulse-technique` | **2 歲以下**（心跳快，建議心尖脈）；3 歲以下心尖在第 4 肋間 | 補標「（傳統兒科護理原則，待核對）」 | 無單一權威指引直連，標待核對 |
| 56 | `procedure/pulse-blood-pressure.md` | `#bp-factors` | **右手通常比左手略高**（約 10 mmHg；雙手差 > 10–15 mmHg 要追查）；**站姿下肢比上肢高 10–15 mmHg** | 補 AHA 2019 雙臂收縮壓差 ≥ 10 mmHg（> 20 mmHg 須查血管異常）網址；「右手較高約 10 mmHg」與「站姿下肢高 10–15 mmHg」標待核對 | [AHA 2019 血壓測量科學聲明](https://pubmed.ncbi.nlm.nih.gov/30827125/)；傳統左右／上下肢差值標待核對 |
| 57 | `procedure/pulse-blood-pressure.md` | `#bp-equipment`（水銀血壓計） | 國內 **2021-01-01 起不得製造含汞血壓計**（食藥署） | 改為「**2021-01-01 起全面禁止製造及輸入含汞血壓計**」並附環境部官方專網網址 | [環境部汞水俁公約資訊網](https://topic.moenv.gov.tw/hg/cp-367-8707-e7326-3.html) |
| 58 | `procedure/pulse-blood-pressure.md` | `#bp-equipment`（壓脈帶尺寸） | 尺寸：新生兒寬 2.5–4、嬰兒 6–8、兒童 9–10、一般成人 12–14、手臂粗 15–16、大腿 18–20 cm | 舊細分尺寸標待核對，並補 AHA 2019 依上臂圍建議寬度（小成人 12、一般／大成人 16、大腿 16–20 cm）與網址 | [AHA 2019 血壓測量科學聲明](https://pubmed.ncbi.nlm.nih.gov/30827125/)；舊教材細分尺寸標待核對 |
| 59 | `procedure/urinary-elimination.md` | `#exam-points` | 單次導尿一次不超過 **500 mL**；16 小時未解尿導尿「一次導出所有尿液」不適當（106-2-基護行政-36） | 保留國考 `106-2_FA_036` 答案，補註現行泌尿實證指出快速完全排空安全、無須限 500 mL | 國考 `106-2_FA_036`；[PubMed 9379700](https://pubmed.ncbi.nlm.nih.gov/9379700/)、[StatPearls: Acute Urinary Retention](https://www.ncbi.nlm.nih.gov/books/NBK538499/) |
| 60 | `procedure/urinary-elimination.md` | `#catheter-selection` | 國考 `106-2`／`110-2`…另一種寫法是男 16–18、女 14–16 Fr | 「男 16–18、女 14–16 Fr」補標「（待核對）」，保留國考答案 | 國考 `106-2_makeup_FA_040`、`110-2_FA_004`；另一種寫法標待核對 |
| 61 | `procedure/urinary-elimination.md` | `#pitfalls` | `\| 正常餘尿 < 100–200 mL \| < 50 mL \| 一般標準 \|` | 補 StatPearls 健康成人正常餘尿通常 `< 50 mL` 與網址 | [StatPearls: Bladder Post Void Residual Volume](https://www.ncbi.nlm.nih.gov/books/NBK539839/) |

> 註：上表 #42 合併顯示 `hygiene-comfort-care.md#oral-solutions` 相鄰 2 行（雙氧水 L85、蘇打水 L86），合計對應 62 行中之修改項。

### 2B. 逐行核對後確認無須再改之行（21 行，已達 83／83 全數結清）

| 分類 | 涵蓋檔案與行（對應 `b0d55dae` 含數字行） | 核對結論 |
|---|---|---|
| **已於第 71 節補齊權威來源**（2 行） | `bowel-elimination.md` L373（`#colonic-irrigation` 造口灌洗，已附 MSKCC 與中國醫大附醫）；`iv-therapy.md` L176（`#equipment` 敷料更換，已附 INS 2024 與疾管署） | 現行主幹已具權威網址，無須再改 |
| **當行或緊接處已有完整權威指引網址**（5 行） | `hypertension.md` L337、L338、L339（`#hypertensive-crisis`，下接 2025 AHA/ACC p.e180 DOI）、L409（`#pregnancy`，同上來源 p.293–294）、L571（`#treatment-threshold`，2022 台灣高血壓指引 DOI p.265 與 2025 AHA/ACC DOI） | 原指引來源完整無缺，無須再改 |
| **純國考題號／衛教單張對照／否定干擾選項**（10 行） | `documentation-orders.md` L242（否定「新進護理師三個月」干擾項）；`patient-safety-environment.md` L162（僅條列序號 4）、L168（已列北醫衛教單張與國考對照）、L237（僅 `109-1-基護行政-16` 題號）、L331（僅 `108-2-基護行政-18` 題號）；`bandaging.md` L148–149（僅 `113-1`/`113-2` 題號）；`injections.md` L147（僅「四個部位」）、L174（僅 `112-2-基護行政-20` 題號）；`iv-therapy.md` L277（僅 `110-1-內外-29` 題號） | 無無來源之臨床數值，無須再改 |
| **純數學驗算／表題微調**（4 行） | `iv-therapy.md` L218（`2,000 × 15 ÷ 1,440 = 20.83 ≈ 21 滴`）；`admission-discharge-specimens.md` L163（表題）；`enteral-parenteral-nutrition.md` L102（表題）；`pulse-blood-pressure.md` L76（表題） | 驗算無誤／表題無臨床數值，無須再改 |

---

## 三、驗收命令結果

- `python3 scripts/normalize-punctuation.py <22 篇修改檔>`：**通過**（`dry-run：0 個檔、0 行有變動`；括號裡有括號 0 筆）
- `node scripts/build-knowledge.mjs`：**通過**（434 篇、6322 個知識點、4657 條連結、62 個嵌入、3209 個考題欄位、162/162 章涵蓋、9210 題一致）
- `python3 scripts/source-scan.py`：**通過**（`{'無重疊': 434}`，本機無 `相關資源/` 匯出檔，形似字元檢查 0 異常）
- `collect(project, false)` 摘要比對：已放行章（`approved`）**0 章**異動；已審閱章（`review`）**15 章**（`386、387、388、391、392、393、394、395、396、397、398、399、400、402、462`）`sourceDigest` 變動，留交 A 重算摘要；未修改任何 `content/chapter-reading/` 檔案。
