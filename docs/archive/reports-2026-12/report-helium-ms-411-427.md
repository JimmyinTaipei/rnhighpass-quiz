# 07_內外 全科 17 章（411～427）製作與缺口分流報告

- **製作角色**：Antigravity Helium high（主線統籌；讀寫分離／兩階段並行，派出 3 位 `self` subagent 平行撰寫 `411～416`、`417～422`、`423～427`）
- **分支**：`helium-ms-all`（基於 `main` `940476c7`）
- **範圍**：`content/chapter-reading/07_內外/` 全科 17 章（`411～427`）與 5 篇知識頁（共 7 個新增 H2）
- **保護範圍**：未修改 `approved.json`；未動到 67 個已放行章（行政 `403～410`、基護 `385～402`、精神 `459～471`、社區 `472～486`、產科 `428～440`）與 18 個既有 `review` 兒科章（`441～458`）之 `sourceDigest`（**`PROTECTED CHECKED: 85, PROTECTED FAILS: 0`**）

---

## 一、17 章摘要表（全科 `status: "review"`）

| 章號 | 章名 | revision | sourceDigest | 引用段數（含共讀） | 共讀 `sharedAt` | 精選題數 | 零題子節（非綜合） | pending | 導讀 | status |
|---:|---|---|---|---:|---:|---:|---|---:|---|---|
| 411 | 緒論、老年人與瀕死護理 | `rev-411-1` | `893c1fe07d031028ce14b99afd6206f2eef3db4a07fe4bf8bebaa12076cce362` | 26 | 1 | 15 | 3（`t-7541`、`t-7546`、`t-7547`） | 0 | `411/intro.md`（5 行） | `review` |
| 412 | 免疫系統疾病 | `rev-412-1` | `8e651318c6c4837de11b001385fd3bba2908ef1feb4650859eeff25b99348802` | 33 | 0 | 26 | 1（`t-7556`） | 0 | `412/intro.md`（5 行） | `review` |
| 413 | 癌症護理 | `rev-413-1` | `f4c0e07556d92cc78747a56fe8a924471d34380f297308c60df5284847f64a75` | 43 | 0 | 37 | 1（`t-7572`） | 0 | `413/intro.md`（5 行） | `review` |
| 414 | 體液、電解質與酸鹼不平衡之護理 | `rev-414-1` | `3a5fd15038f09a20cf4897ddc5d143934887a21b3661852bb1201396a4086f16` | 26 | 1 | 21 | 1（`t-7578`） | 0 | `414/intro.md`（5 行） | `review` |
| 415 | 傳染病 | `rev-415-1` | `0526a2f5746972aecd914e6fc7fe200006d72d933fbd3631fb80255162cafec6` | 34 | 0 | 19 | 0 | 0 | `415/intro.md`（5 行） | `review` |
| 416 | 急重症與疼痛護理 | `rev-416-1` | `84a6188ff367c4f10cb8b099300ae01ff3cc359a8358dca0aff8338f1a4c603c` | 34 | 0 | 16 | 3（`t-7595`、`t-7596`、`t-7597`） | 0 | `416/intro.md`（5 行） | `review` |
| 417 | 消化系統疾病 | `rev-417-1` | `1baf919271de3c3b574bf74dc262173012bee8840a7259d2ade81eb369200d31` | 74 | 0 | 36 | 0 | 0 | `417/intro.md`（5 行） | `review` |
| 418 | 內分泌系統疾病 | `rev-418-1` | `8527abe7f8208002f4bd840225548598a4dadc5d32502ea3ab862d931734d974` | 107 | 0 | 39 | 0 | 0 | `418/intro.md`（5 行） | `review` |
| 419 | 呼吸系統疾病 | `rev-419-1` | `eca43f163228b9a6422655eac61f21af97fd4fa50d60586d1c92b7359c6bdced` | 115 | 0 | 40 | 0 | 0 | `419/intro.md`（5 行） | `review` |
| 420 | 腎臟與泌尿系統疾病 | `rev-420-1` | `f1adc0ddf802a6bf5e877a9bc6b04493be148f449b676be2d804f412cbb5f33b` | 80 | 2 | 33 | 0 | 0 | `420/intro.md`（5 行） | `review` |
| 421 | 生殖系統疾病 | `rev-421-1` | `67e77c7214141a82b2bda2d7206056f609c1e626708cfb83ddd2731cb1c9a762` | 61 | 0 | 10 | 5（`t-7657`、`t-7658`、`t-7660`、`t-7663`、`t-7665`） | 0 | `421/intro.md`（5 行） | `review` |
| 422 | 皮膚疾病 | `rev-422-1` | `9c252c9bfcfe8dc942d6a837159cc588433da7ac833f714c639ade29a6d1e981` | 56 | 0 | 27 | 0 | 0 | `422/intro.md`（5 行） | `review` |
| 423 | 心血管系統疾病 | `rev-423-1` | `fa826ec0da28ec2f9632719ba24cb8545b2b1851e58675105e974cd6961d6a86` | 68 | 0 | 42 | 0 | 0 | `423/intro.md`（5 行） | `review` |
| 424 | 血液系統疾病 | `rev-424-1` | `46c226c69fb3fe8fa79ea1a13382bee1734358a751511a1a7a570b267ec44c4a` | 42 | 0 | 31 | 1（`t-7692`） | 0 | `424/intro.md`（5 行） | `review` |
| 425 | 神經系統疾病 | `rev-425-1` | `b8847b3501fdaf154fba8055817cf6dd4ca053333f30f8779a2086d7f44cfb8d` | 63 | 1 | 38 | 2（`t-7716`、`t-7718`） | 0 | `425/intro.md`（5 行） | `review` |
| 426 | 肌肉骨骼系統疾病 | `rev-426-1` | `4271ec2db0a50a443684d0e5e9468653f41d059b6d2f1bee0174937cfae5575d` | 42 | 0 | 31 | 1（`t-7720`） | 0 | `426/intro.md`（5 行） | `review` |
| 427 | 感覺機能與眼耳鼻喉科疾病 | `rev-427-1` | `dfdf93173b2dbda92b956c28dd415947e8e733277094099720c30300e6f473d8` | 23 | 1 | 26 | 2（`t-7734`、`t-7735`） | 0 | `427/intro.md`（5 行） | `review` |
| **合計** | **17 章** | — | — | **927** | **6** | **487** | **20** | **0** | **17 份（各 5 行）** | **`review`** |

- 所有父 H2 皆設為 `items: []`、`practiceIds: []`；`綜合題型` 設為 `practice-only`
- 未填 `reviewedBy`、`reviewedAt`
- 17 章皆達 `dupP = 0`（同章精選題零重複）、`dupSrc = 0`（未標 `sharedAt` 之同章來源零重複）、`pending = 0`、空區塊 `0`
- 階段 0 骨架產生後，候選缺口由原 46 節更新為 **45 節**（`420` 骨架自動補齊為 0）；階段 B 全數收束至 **0 節**

---

## 二、45 個候選缺口分流結果（全科歸零）

### Ch01–Ch06（`411～416`，原 21 節：19 節已有段直連、2 節輕量補寫）

| # | 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 實際連結／新增錨點 |
|---:|---:|---|---|---:|---|---|
| 1 | 411 | `t-7539` | 健康與疾病的模式 | 1＋1 | 已有段 | `nursing-concepts-health#continuum`、`#five-levels`、`#illness-stages`、`health-promotion#hbm` |
| 2 | 411 | `t-7540` | 壓力源與壓力因應 | 0＋1 | 已有段 | `nursing-concepts-health#stress`、`trauma-stress-disorders#coping`、`dementia#geriatric-mental-health` |
| 3 | 411 | `t-7541` | 成長與發展理論 | 0＋0 | 已有段 | `psychodynamic-theories#erikson`、`older-adult-chronic-disease#aging-theories` |
| 4 | 411 | `t-7545` | 失落與哀傷反應 | 3＋0 | 已有段 | `end-of-life-care#kubler-ross`、`#grief` |
| 5 | 411 | `t-7546` | 焦慮反應與護理 | 0＋0 | 已有段 | `anxiety-disorders#peplau-levels`、`#nursing-principles` |
| 6 | 411 | `t-7547` | 屍體護理 | 0＋0 | 已有段 | `end-of-life-care#postmortem-changes`、`#postmortem-steps` |
| 7 | 412 | `t-7549` | 免疫系統組成與免疫反應機轉 | 9＋0 | 已有段 | `immune-system-basics#innate-vs-adaptive`、`#active-passive`、`b-lymphocytes#humoral-vs-cellular`、`#primary-secondary`、`immunoglobulins-hla#isotypes` |
| 8 | 412 | `t-7556` | 原發性免疫缺陷症 | 0＋0 | 已有段 | `primary-immunodeficiency#warning-signs`、`#comparison`、`#nursing` |
| 9 | 413 | `t-7567` | 骨髓／幹細胞移植 | 0＋1 | 已有段 | `stem-cell-transplant#donor-types`、`#cell-sources`、`#process`、`#gvhd` |
| 10 | 413 | `t-7571` | 疼痛、呼吸困難與營養問題 | 7＋7 | 已有段 | `pain-management#who-principles`、`#ladder`、`respiratory-assessment#dyspnea-hypoxia`、`cancer-treatment-toxicities#mucositis`、`#nutrition` |
| 11 | 413 | `t-7572` | 情緒困擾與靈性問題 | 0＋0 | 已有段 | `cancer#psychosocial`、`end-of-life-care#spiritual` |
| 12 | 414 | `t-7576` | 腫瘤溶解症候群之電解質失衡 | 0＋4 | 已有段（含核源項） | `cancer-treatment-toxicities#tumor-lysis` |
| 13 | 414 | `t-7577` | 急性腎衰竭之體液電解質變化 | 0＋4 | 已有段 | `acute-kidney-injury#phases`、`#oliguric-manifestations`、`#dialysis-indications`、`sharedAt`→`potassium#hyperkalemia-treatment` |
| 14 | 415 | `t-7586` | 呼吸道傳染病（SARS、新型流感、COVID-19） | 7＋5 | 已有段（含核源項） | `respiratory-viral-infections#sars-cov`、`#influenza-virus`、`#novel-influenza-a`、`#sars-cov-2`、`antivirals#anti-influenza`、`#anti-covid`、`tuberculosis#isolation` |
| 15 | 415 | `t-7587` | 人畜共通與其他傳染病 | 3＋7 | 已有段（含核源項） | `gram-positive-bacteria#mycobacterium-leprae`、`rna-viruses#rabies-virus`、`#rabies-pep`、`clostridium-botulinum-tetani#clostridium-botulinum`、`prions#prion`、`#infection-control` |
| 16 | 415 | `t-7588` | 腸道傳染病（痢疾、霍亂、傷寒） | 7＋0 | 已有段 | `gram-negative-bacteria#shigella`、`#vibrio-cholerae`、`#salmonella`、`protozoa#entamoeba-histolytica`、`childhood-infectious-diseases#enteroviruses`、`#enterovirus-warning-signs`、`rna-viruses#norovirus` |
| 17 | 415 | `t-7589` | 感染的來源與傳播 | 1＋0 | 已有段 | `infection-control#hai`、`antibiotics-overview#c-difficile`、`anaerobes#clostridioides-difficile` |
| 18 | 415 | `t-7590` | 感染管制與職業暴露防護 | 1＋1 | 已有段（含核源項） | `infection-control#hand-hygiene`、`#mdro-occupational`、`hiv-aids#occupational-exposure` |
| 19 | 416 | `t-7591` | 檢傷分類與急症病人評估 | 5＋2 | 已有段＋概念補寫 | `emergency-nursing#ttas`、`#primary-survey`、`#secondary-survey`＋**`emergency-nursing#start-triage`（新增）** |
| 20 | 416 | `t-7595` | 重症病人與家屬之壓力源 | 0＋0 | 概念補寫 | **`emergency-nursing#icu-stressors`（新增）** |
| 21 | 416 | `t-7596` | 加護病房法律與倫理議題 | 0＋0 | 已有段 | `nursing-ethics-principles#four-principles`、`end-of-life-care#hospice-act`、`#patient-autonomy-act`、`#brain-death` |

### Ch07–Ch12（`417～422`，原 10 節：8 節已有段直連、2 節輕量補寫）

| # | 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 實際連結／新增錨點 |
|---:|---:|---|---|---:|---|---|
| 22 | 417 | `t-7602` | 口腔疾病與口腔癌 | 9＋0 | 已有段＋概念補寫 | `head-neck-cancers#oral`、`#oral-postop`、`gi-anatomy-physiology#saliva`＋**`head-neck-cancers#oral-benign-diseases`（新增）** |
| 23 | 419 | `t-7636` | 肺癌 | 1＋1 | 已有段 | `lung-cancer` 9 個既有子段（全含直屬本文） |
| 24 | 421 | `t-7655` | 女性生殖系統惡性腫瘤 | 1＋1 | 已有段（唯讀共用 440） | `gynecologic-cancers` 12 個既有子段 |
| 25 | 421 | `t-7656` | 骨盆腔發炎性疾病與陰道炎 | 1＋0 | 已有段（唯讀共用 440） | `sexually-transmitted-infections#pelvic-inflammatory-disease`、`#vaginitis`、`protozoa#trichomonas-vaginalis`、`candida#diseases` |
| 26 | 421 | `t-7657` | 月經失調、停經及更年期 | 0＋0 | 已有段（唯讀共用 440） | `menstrual-disorders` 8 個既有 H2 |
| 27 | 421 | `t-7658` | 子宮內膜異位症、子宮肌瘤與子宮移位 | 0＋0 | 已有段（唯讀共用 440） | `benign-gynecologic-disorders#fibroids`、`#endometriosis`、`#prolapse`、`#hysterectomy` |
| 28 | 421 | `t-7660` | 感染性疾病（睪丸炎、副睪丸炎、攝護腺炎） | 0＋0 | 已有段＋概念補寫 | `male-reproductive-disorders#epididymitis`＋**`male-reproductive-disorders#prostatitis`（新增）** |
| 29 | 421 | `t-7663` | 性功能障礙與性健康 | 0＋0 | 已有段（唯讀共用 440） | `male-reproductive-disorders#ejaculation`、`urologic-disorders#erectile-dysfunction`、`benign-gynecologic-disorders#dyspareunia` |
| 30 | 421 | `t-7665` | 乳房纖維囊性疾病與纖維腺瘤 | 0＋0 | 已有段（唯讀共用 440） | `benign-gynecologic-disorders#breast` |
| 31 | 422 | `t-7668` | 傷口概念、評估與敷料選擇 | 3＋0 | 已有段 | `bandaging#wound-classification`、`#wound-healing`、`inflammation-repair#healing-phases`、`#intention`、`wound-dressings#debridement`、`#dressing-types`、`#dressing-change`、`hygiene-comfort-care#adhesive` |

### Ch13–Ch17（`423～427`，原 14 節：11 節已有段直連、3 節輕量補寫）

| # | 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 實際連結／新增錨點 |
|---:|---:|---|---|---:|---|---|
| 32 | 423 | `t-7677` | 心臟解剖生理 | 5＋0 | 已有段 | `cardiac-output#structure`、`#valves`、`#cardiac-cycle`、`#determinants`、`#conduction` |
| 33 | 423 | `t-7683` | 心臟瓣膜疾病 | 10＋0 | 已有段 | `valvular-heart-disease#comparison`、`#medical`、`#surgery`、`#valve-types`、`#nursing` |
| 34 | 423 | `t-7689` | 周邊動脈血管疾病 | 6＋0 | 已有段 | `peripheral-vascular-disease#arterial-vs-venous`、`#assessment`、`#pad`、`#acute-occlusion`、`#buerger-raynaud`、`#aaa`、`#dissection` |
| 35 | 424 | `t-7692` | 血液組成與造血功能 | 0＋0 | 已有段 | `blood-hemostasis#composition`、`#hematopoiesis`、`#rbc`、`#wbc`、`#platelets` |
| 36 | 425 | `t-7703` | 中樞與周邊神經系統解剖生理 | 3＋0 | 已有段 | `brain-anatomy#lobes`、`#brainstem-parts`、`#brainstem-lesions`、`cranial-nerves#each-nerve`、`spinal-cord-spinal-nerves#cross-section` |
| 37 | 425 | `t-7710` | 腦膜炎、腦炎與腦膿瘍 | 4＋1 | 已有段 | `cns-infections#csf`、`#manifestations`、`#bacterial-treatment`、`#viral-treatment`、`#encephalitis-abscess`、`#nursing` |
| 38 | 425 | `t-7716` | 肌萎縮性側索硬化症 | 0＋0 | 已有段 | `neuromuscular-demyelinating#als` |
| 39 | 425 | `t-7718` | 三叉神經痛與貝爾氏麻痺 | 0＋0 | 已有段 | `cranial-nerve-spine-disorders#trigeminal-neuralgia`、`#bells-palsy` |
| 40 | 426 | `t-7720` | 骨骼、關節與肌肉解剖生理 | 0＋0 | 已有段 | `skeletal-system#functions`、`#bone-cells`、`#joint-types`、`#synovial`、`muscular-system#muscle-types` |
| 41 | 426 | `t-7723` | 過度使用症候群、挫傷、拉傷與扭傷 | 2＋2 | 已有段＋概念補寫 | `heat-cold-therapy#sprain`（唯讀基護頁）＋**`fractures#soft-tissue-injuries`（新增）** |
| 42 | 426 | `t-7728` | 骨腫瘤 | 1＋1 | 已有段 | `pediatric-cancers#bone-tumors` |
| 43 | 426 | `t-7731` | 限制活動與物理療法 | 4＋3 | 已有段 | `activity-immobility#joint-exercise`、`#isometric-isotonic`、`#crutches`、`#cane-walker`（唯讀基護頁） |
| 44 | 427 | `t-7734` | 屈光異常與角膜疾病 | 0＋0 | 已有段＋概念補寫 | `special-senses#refraction`＋**`eye-disorders#corneal-disorders`（新增）** |
| 45 | 427 | `t-7735` | 眼睛創傷、發炎感染性疾病與失明 | 0＋0 | 已有段＋概念補寫 | `eye-disorders#conjunctivitis`＋**`eye-disorders#eye-trauma-blindness`（新增）** |

- **Muse＋Gemini 起稿清單**：**無**（全科 45 個候選缺口中 38 節已有既有段可直接引用，僅 7 個新 H2 輕量補寫）
- **備註**：`422 t-7671`（壓力性損傷與潮濕相關皮膚損傷）之 `pressure-injury` 頁為已放行章 `392` 引用，維持唯讀未改；後續若欲補強 MASD／IAD 專節，可另案於 `## 綜合考題 {#questions}` 前新增 H2

---

## 三、修改之知識頁與新增錨點（共 5 篇、7 個新 H2）

全數新增 H2 **一律置於 `## 綜合考題 {#questions}` 之前**，不影響任何既有 H2 編號與已放行／兒科 review 章 `sourceDigest`；新增表格（`#kb-emergency-nursing-start-triage`）已依規定加上 `:::table` 容器與持久 ID；無重複 `::questions`、無課本出處、句尾無「。」。

1. `content/knowledge/care/emergency-nursing.md`
   - `## 大量傷患檢傷分類 START {#start-triage}`（含 `:::table{#kb-emergency-nursing-start-triage}`）
   - `## 重症病人與家屬之壓力源 {#icu-stressors}`
2. `content/knowledge/disease/head-neck-cancers.md`
   - `## 常見良性口腔疾病與齲齒預防 {#oral-benign-diseases}`
3. `content/knowledge/disease/male-reproductive-disorders.md`
   - `## 攝護腺炎（前列腺炎） {#prostatitis}`
4. `content/knowledge/disease/fractures.md`
   - `## 軟組織損傷與過度使用症候群 {#soft-tissue-injuries}`
5. `content/knowledge/disease/eye-disorders.md`
   - `## 角膜疾病 {#corneal-disorders}`
   - `## 眼睛創傷、眼瞼發炎與失明 {#eye-trauma-blindness}`

---

## 四、主線整合修正與受影響章號

- **導讀 HTML 字元修正**：`414/intro.md` 第 4 行（移除 `<` 改唯一行首 `少尿期液體：`）、`424/intro.md` 第 4 行（移除 `<` 改唯一行首 `血小板型出血`）
- **空區塊修正**：`423.json` 展開兩處無直屬本文的父 H3（`heart-failure#nursing-clinical` → `#reduce-workload`、`#monitoring`、`#drug-nursing`、`#activity`；`hypertension#diet` → `#sodium`、`#dash`、`#weight-alcohol`），並重算 `sourceDigest`
- **重疊警示與空父段清理**：411 `delirium#nursing`、412 `allergic-contact-dermatitis-latex#acd`、416 `pain-management#assessment`、421 `breast-cancer#nursing-postop` 全改指具體子節；414 `abg#metabolic` 與 `#metabolic-examples` 無重疊
- **舊制／爭議／附圖題排除代表**：`413 107-2_PC_072`（舊乳癌篩檢年齡）、`415 107-1_MS_047`（舊 HIV 針扎追蹤一年）、`416 112-3_MS_050`（2020 AHA 舊生存之鏈）、`416 106-1_MS_078`（含圖 START 題）、`416 109-2_MS_040`（Fentanyl 舊貼法衝突）、`419 112-2_MS_055`（GINA 2019）、`421 105-1_PC_068`（舊抹片年齡）、`421 114-1_PC_042`（舊乳攝年齡）、`423–427` 排除 4 題爭議與 2 題含圖關鍵字題
- **受影響已放行／既有 review 章號**：**0**（`PROTECTED CHECKED: 85, PROTECTED FAILS: 0`）

---

## 五、全套驗收結果

- `python3 scripts/normalize-punctuation.py`（5 份異動 `.md`）：`dry-run：0 個檔、0 行有變動`、`括號裡有括號(全部)(0)`
- `node scripts/build-knowledge.mjs`：`434 篇、6368 個知識點（+7）、4725 條連結（+1）、62 個嵌入、3211 個考題欄位`、`162/162 章全部涵蓋`、`9210 題一致`
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 UpToDate 匯出檔，僅執行形似字元檢查）
- `node scripts/chapter-skeleton.mjs 07_內外 --dry-run --report`：`07_內外 共 17 章，候選缺口 0 節`
- `node scripts/build-chapter-reading.mjs`：`章節閱讀公開 67 預覽 2 來源異動`（17 章全數編譯通過，修 `423` 後僅 `['423']` 異動）
- `node --test scripts/chapter-skeleton.test.mjs`：`7/7 pass, 0 fail`
- `node scripts/check-chapter-reading.mjs --baseline`：`12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過`、`章節閱讀檢查通過，放行 67 章，未列入清單警告 0 筆`
- 嚴格 `collect(project)`：`STRICT CHECK OK | WARNINGS: 0 | PROTECTED CHECKED: 85 | PROTECTED FAILS: 0`
- `npx tsc --noEmit`：`TSC OK`（exit 0）
- `npm run lint`（環境無全域 `pnpm`）：`0 errors, 5 warnings`（均為既有未異動之 `scripts/e3-zero-check.mjs`、`scripts/table-merge.mjs`）

---

## 六、逐行核源單（供 Neon high 逐行核對，共 53 筆）

### Ch01–Ch06（12 筆）

| 目標檔／錨點 | 原句（待核對） | 建議核對來源方向 |
|---|---|---|
| `content/knowledge/care/emergency-nursing.md#start-triage`（新增） | 呼吸每分鐘 > 30 次、微血管回填時間 > 2 秒或無法摸到橈動脈脈搏、無法遵從簡單指令 → 歸為紅色（立即） | 美國 HHS CHEMM（START Triage Algorithm）與衛福部大量傷患檢傷指引 |
| `content/knowledge/care/emergency-nursing.md#ttas` | 五級候診與再評估時間：1 級立即、2 級 10 分鐘（候診常每 15–30 分鐘再評）、3 級 30 分鐘、4 級 60 分鐘、5 級 120 分鐘；中樞性疼痛 4–7 分為 3 級 | 衛福部《急診五級檢傷分類基準（TTAS）》現行版與台灣急診醫學會公告 |
| `content/knowledge/care/cancer-treatment-toxicities.md#tumor-lysis` | 化療後 12–72 小時發生；UpToDate 不建議常規鹼化尿液（舊教材與國考曾視為處置） | UpToDate TLS 指引及 Cairo-Bishop 切點（尿酸 ≥ 8 mg/dL、K ≥ 6 mEq/L、P ≥ 4.5 mg/dL［成人］、Ca ≤ 7 mg/dL 或較基準變化 ≥ 25%） |
| `content/knowledge/lab/sodium.md#correction-ods` | 慢性低血鈉矯正過快致滲透性脫髓鞘症候群，須限 24 小時升幅 | UpToDate／歐美低血鈉指引（常見上限 24 小時 ≤ 8–10 mEq/L，高風險 ≤ 4–6 mEq/L） |
| `content/knowledge/lab/potassium.md#iv-replacement` | 靜脈補鉀(KCl)濃度與滴速安全上限、不可 IV push | 衛福部病人安全高警訊藥品指引／UpToDate 周邊與中心靜脈補鉀上限 |
| `content/knowledge/procedure/cpr.md#chain-of-survival` | 2025 年 AHA 將院內、院外、成人、兒童統一成一條生存之鏈；嚴重哽塞成人與兒童 5 次背擊＋5 次腹戳交替 | 2025 AHA Guidelines for CPR and ECC（與 2020 版及 `112-3_MS_050` 差異） |
| `content/knowledge/disease/respiratory-viral-infections.md#sars-cov-2` | COVID-19 併發重症為第四類法定傳染病（2023 年起）；潛伏期 1–14 天、發病前 2 天具傳染力；nirmatrelvir/ritonavir 發病 5 天內給高風險者 | 疾管署傳染病分類與《SARS-CoV-2 感染臨床處置暫行指引》現行版 |
| `content/knowledge/disease/respiratory-viral-infections.md#sars-cov`、`#novel-influenza-a` | SARS 第一類、潛伏期 2–7 天（最長 10 天以上）；新型 A 型流感第五類、24 小時內通報、密切接觸者自主健康管理 10 天 | 疾管署《傳染病防治法》法定傳染病分類及通報時限表 |
| `content/knowledge/care/notifiable-diseases.md#categories` | 漢生病第三類、狂犬病第一類、肉毒桿菌中毒第四類（24 小時）、庫賈氏病第四類（1 個月）通報時限 | 疾管署法定傳染病分類與通報時限總表 |
| `content/knowledge/disease/prions.md#infection-control` | 庫賈氏病死亡後遺體不得深埋，需火化（國考答案：火化溫度 1,000 度並持續 30 分鐘） | 疾管署《庫賈氏病感染管制與病例通報指引》與 WHO 指引 |
| `content/knowledge/disease/hiv-aids.md#occupational-exposure` | 針扎 PEP 三合一抗病毒藥 24 小時內最佳、不得晚於 72 小時、服用 28 天；追蹤基礎值、4–6 週、12 週（12 週陰性排除；國考 107-1 舊答 1 年） | 台灣愛滋病學會《愛滋病檢驗及治療指引》現行版第 9 章與疾管署職業暴露流程 |
| `content/knowledge/disease/rna-viruses.md#rabies-pep` | 肥皂與流動清水沖洗至少 15 分鐘；家犬貓觀察 10 天；WHO 暴露 I／II／III 級疫苗與免疫球蛋白給藥時機 | 疾管署《疑似狂犬病或麗沙病毒感染動物抓咬傷臨床處置指引》現行版 |

### Ch07–Ch12（15 筆）

| 目標檔／錨點 | 原句（摘要） | 建議核對來源方向 |
|---|---|---|
| `diabetes#dka` | 2024 新共識三項：血糖 ≥ 200 mg/dL 或已知糖尿病；β-羥基丁酸 ≥ 3.0 mmol/L 或尿酮 ≥ 2+；pH < 7.3 及/或 HCO₃⁻ < 18 mEq/L；DAROC 第 1 型指引：pH < 7.30、HCO₃⁻ < 20 mEq/L | 2024 ADA/EASD Hyperglycemic Crises Consensus、ADA Standards of Care 2026 Ch16、台灣 DAROC 2026 |
| `diabetes#dka` | 成人（無心腎問題）前 2–4 小時 500–1,000 mL/h，24–48 小時補足；兒童 DAROC 第 1 小時 10–20 mL/kg | 2024 ADA/EASD Hyperglycemic Crises Consensus、DAROC 2026 |
| `diabetes#hhs` | 2024 新共識四項：血糖 ≥ 600 mg/dL、有效血漿滲透壓 > 300 mOsm/kg（舊版與 DAROC > 320）、β-羥基丁酸 < 3.0 mmol/L 或尿酮 < 2+、pH ≥ 7.3 且 HCO₃⁻ ≥ 15 mEq/L | 2024 ADA/EASD Consensus、ADA 2026、DAROC 2026 |
| `older-adult-chronic-disease#lifestyle` | 代謝症候群（國健署 5 項中 ≥ 3 項）：腰圍男 ≥ 90 / 女 ≥ 80 cm、血壓 ≥ 130/85 mmHg、空腹血糖 ≥ 100 mg/dL、TG ≥ 150 mg/dL、HDL 男 < 40 / 女 < 50 mg/dL | 衛福部國健署代謝症候群防治與判定標準網頁 |
| `older-adult-chronic-disease#lifestyle` | 膽固醇每日 < 300 mg（美國 2015 後不設上限）；食鹽 ≤ 6 g（WHO < 5 g）；每週 ≥ 150 分鐘中度或 75 分鐘費力活動 | 國健署飲食指標、WHO 2020 Physical Activity & Sodium Guidelines |
| `copd#oxygen` | 目標 SpO₂ 88–92%；LTOT 適應症：穩定期 PaO₂ ≤ 55 mmHg 或 SaO₂ ≤ 88%（3 週內確認兩次），或 55–60 合併肺高壓／右心衰水腫／Hct > 55%；每日 > 15 小時 | BTS Oxygen Guideline 2017、GOLD 2026 Report |
| `lung-cancer#diagnosis` | 台灣公費 LDCT（114 年起每 2 年 1 次）：家族史男 45–74、女 40–74 歲；重度吸菸史 50–74 歲、≥ 20 包－年、目前吸菸或戒菸 15 年內 | 衛福部國健署 114 年擴大肺癌篩檢(LDCT)公告 |
| `head-neck-cancers#oral` | 台灣男性常見癌症（112 年全體第 6 名）；公費口腔黏膜檢查：30 歲以上嚼檳榔（含已戒）或吸菸者、18–29 歲嚼檳榔原住民，每 2 年 1 次 | 國健署 112 年癌症登記報告及公費口腔黏膜檢查公告 |
| `acute-kidney-injury#kdigo` | 48 小時內 Cr 上升 ≥ 0.3 mg/dL、7 天內升至基準 1.5 倍、尿量 < 0.5 mL/kg/h 持續 6 小時；2026 草案納入生物標記 | KDIGO 2012 AKI Guideline、KDIGO 2026 Draft Update |
| `chronic-kidney-disease#staging` | CGA 分類 G1–G5、A1–A3；台灣 1–3a 期初期 CKD、3b–5 期 Pre-ESRD | KDIGO 2024 CKD Guideline、健保署／國健署 Pre-ESRD 收案標準 |
| `chronic-kidney-disease#diet` | 未透析蛋白質：課本第 4 期起 0.6 g/kg；KDIGO 2024 G3–G5 約 0.8 g/kg/天（避免 > 1.3）；HD 1.2 g/kg、PD 1.2–1.3 g/kg | KDIGO 2024 CKD Guideline Ch3 |
| `burns#resuscitation` | Parkland 4 mL/kg/%TBSA；ABA 2023 成人熱燒傷（≥ 20%）可用 2 mL/kg/%TBSA、兒童 3＋維持液、電燒傷 4；尿量成人 30–50 mL/hr（0.5 mL/kg/hr）、兒童 1 mL/kg/hr | ABA 2023 Burn Shock Resuscitation Guidelines |
| `wound-dressings#dressing-types` | 依滲液選擇：少量 → 透明薄膜、親水凝膠、藻膠（註：一般藻膠用於中到大量滲液，國考亦同） | NPIAP/EPUAP/PPPIA Wound Dressing Guidelines / WOCN 共識 |
| `pressure-injury#prevention` | 半坐臥床頭 ≤ 30 度（傳統 45 度）；輪椅不久坐逾 1–2 小時（標待核對）；熱量 30–35 kcal/kg、蛋白質 1.25–1.5 g/kg | NPIAP/EPUAP/PPPIA Pressure Injury Guideline 最新版 |
| `male-reproductive-disorders#prostatitis`（新增） | 急性細菌性攝護腺炎禁忌執行攝護腺按摩；抗生素療程依醫囑完成 | 台灣泌尿科醫學會／EAU Guidelines on Urological Infections |

### Ch13–Ch17（26 筆）

| 目標檔／錨點 | 原句 | 建議核對來源方向 |
|---|---|---|
| `heart-failure.md#summary` | EF 分類：HFrEF(≤ 40%)、HFmrEF(41–49%)、HFpEF(≥ 50%)；ACC/AHA 分期 A–D、NYHA 功能分級 | 2022 AHA/ACC/HFSA 與 2026 ESC HF 指引 |
| `heart-failure.md#summary` | HFrEF 四大支柱：ARNI／ACEI／ARB、β 阻斷劑、MRA、SGLT2 抑制劑 | 2022 AHA/ACC/HFSA 與 2023 台灣心臟學會慢性心衰竭共識 |
| `heart-failure.md#exam-points` | PCWP 正常 6–12 mmHg，> 18 表示肺鬱血；運動心電圖不能評估心輸出量 | ICU 血行動力學參考值標準 |
| `coronary-artery-disease.md#in-hospital` | Primary PCI 首選（症狀 < 12 小時）；FMC 到 first device ≤ 90 分鐘（轉院 ≤ 120 分鐘） | 2025 ACC/AHA 急性冠心症指引（`doi:10.1161/CIR.0000000000001309`） |
| `coronary-artery-disease.md#drug-classes` | Alteplase、Tenecteplase：12 小時內且預估 PCI > 120 分鐘、door-to-needle ≤ 30 分鐘 | 2025 ACC/AHA ACS 指引溶栓時間窗 |
| `valvular-heart-disease.md#comparison` | 重度狹窄瓣膜面積：AS ≤ 1.0 cm²（尖峰流速 ≥ 4 m/s 或平均壓差 ≥ 40 mmHg）；風濕性 MS ≤ 1.5 cm²（極重度 < 1.0 cm²） | ACC/AHA 2020 與 ESC/EACTS 2025 瓣膜指引（`doi:10.1093/eurheartj/ehaf194`） |
| `valvular-heart-disease.md#surgery` | 2025 ESC/EACTS 指引建議重度三葉 AS ≥ 70 歲可首選 TAVI | 2025 ESC/EACTS 瓣膜指引年齡切點 |
| `valvular-heart-disease.md#valve-types` | 雙葉型主動脈機械瓣膜 INR 2.5(2–3)、二尖瓣 3.0(2.5–3.5)，有血栓危險因子各加 0.5；DOAC 用於機械瓣膜為 III A | ESC/EACTS 2025 Table 10 / Rec Table 14 |
| `valvular-heart-disease.md#medical` | 風濕性 MS（MVA ≤ 2.0 cm²）合併心房顫動 → 長期 warfarin（INR 2.0–3.0），禁用 DOAC | INVICTUS 試驗與 ESC/EACTS 2025 Rec Table 2 |
| `valvular-heart-disease.md#nursing` | AHA 2021 預防性抗生素限極高風險族群（首選術前 30–60 分鐘口服 amoxicillin 2 g） | AHA 2021 IE Prevention 聲明（`doi:10.1161/CIR.0000000000000969`） |
| `peripheral-vascular-disease.md#summary` | ABI：1.00–1.40 正常、0.91–0.99 邊緣、≤ 0.90 異常（≤ 0.40 重度）、> 1.40 血管鈣化改測 TBI | 2024 ACC/AHA 下肢 PAD 指引（`doi:10.1161/CIR.0000000000001251`） |
| `peripheral-vascular-disease.md#aaa` | AAA 擇期手術切點：男性 ≥ 5.5 cm、女性 ≥ 5.0 cm | 2022 ACC/AHA 主動脈疾病指引與 ESVS 2024 |
| `peripheral-vascular-disease.md#acute-occlusion` | 急性肢體缺血黃金搶救時間約 4–6 小時 | 2024 ACC/AHA PAD 指引 |
| `peripheral-vascular-disease.md#venous-insufficiency` | 醫療彈性襪 20–30 mmHg（靜脈曲張）、30–40 mmHg（靜脈潰瘍）；ABI < 0.5–0.6 禁忌高壓加壓 | SVS/AVF 靜脈疾病與加壓指引 |
| `stroke.md#acute-treatment` | 台灣健保署 2023 年 10 月 1 日放寬靜脈血栓溶解劑給付至發作 4.5 小時內 | 衛福部健保署給付規定公告 |
| `stroke.md#acute-treatment` | 發作 4.5 小時內：tenecteplase 0.25 mg/kg（上限 25 mg）或 alteplase 0.9 mg/kg（上限 90 mg） | 2026 AHA/ASA AIS 指引（`doi:10.1161/STR.0000000000000513`）與 TFDA |
| `increased-icp.md#summary` | 成人 ICP 正常 5–15 mmHg、持續 > 20 mmHg 升高（重度 TBI 指引 > 22 mmHg 開始治療） | Brain Trauma Foundation 第 4 版重度 TBI 指引 |
| `increased-icp.md#summary` | CPP = MAP − ICP；重度 TBI 目標 60–70 mmHg（國考 50–70 mmHg） | Brain Trauma Foundation 第 4 版 |
| `neuro-assessment.md#summary` | 國考以 GCS ≤ 7 為昏迷、≤ 8 重度腦傷須保護呼吸道 | GCS／ATLS 重度腦傷氣道標準 |
| `cns-infections.md#csf` | 正常 CSF 壓力 70–180 mmH₂O、蛋白 15–45 mg/dL、葡萄糖約血糖 60–80%(50–80 mg/dL) | 成人 CSF 正常參考值（對照 `lumbar-puncture-csf.md`） |
| `cns-infections.md#meningococcal` | 可傳染期：發病前 7 天至適當抗生素治療後 24 小時 | 衛福部疾管署流行性腦脊髓膜炎防治指引 |
| `activity-immobility.md#cane-walker` | 助行器手把與腰同高、手肘微彎（15–20 度待核對；國考 ≤ 30 度） | 基護既有頁待核對項；復健輔具評估手冊 |
| `ear-disorders.md#hearing-loss` | 聽力分級：≤ 25 dB 正常、26–40 輕、41–55 中、56–70 中重、71–90 重、> 90 極重；8 小時暴露 ≥ 85 dB | 《勞工健康保護規則》與 ASHA / WHO 聽損分級 |
| `pediatric-respiratory-infections.md#sinusitis` | 鼻血管收縮噴劑限用 3–5 天；細菌性鼻竇炎抗生素療程（國考 ≥ 7 天） | 台灣感染症醫學會／IDSA 急性細菌性鼻竇炎指引 |
| `fractures.md#soft-tissue-injuries`（新增） | PEACE & LOVE：急性期避免過度依賴抗發炎藥與長時間冰敷，無痛範圍內及早負重活動 | Dubois & Esculier (2020) *Br J Sports Med* |
| `eye-disorders.md#eye-trauma-blindness`（新增） | 化學性眼灼傷立即大量清水或生理食鹽水持續沖洗（待核對沖洗時間與 pH 檢查標準） | AAO 眼科化學灼傷急救標準（≥ 15–30 分鐘、pH 7.0–7.4） |
