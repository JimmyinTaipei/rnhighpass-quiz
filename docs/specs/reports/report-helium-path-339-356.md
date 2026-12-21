# 02_病理 全科 18 章（339～356）製作與缺口分流報告

- **製作角色**：Antigravity Helium high（主線統籌；讀寫分離／兩階段並行，派出 3 位 `self` subagent 平行撰寫 `339～344`、`345～350`、`351～356`）
- **分支**：`helium-path-all`（基於 `main` `d71c018b`）
- **範圍**：`content/chapter-reading/02_病理/` 全科 18 章（`339～356`）與 5 篇既有知識頁（各新增 1 個獨立 H2，共 5 個新 H2，未新建重複獨立頁面）
- **保護範圍**：未修改 `approved.json`；未動到既有 116 章（67 章 `approved`、49 章 `review`）之任何既有 H2／H3、`#summary` 與 `sourceDigest`（**`PROTECTED CHECKED: 116, PROTECTED FAILS: 0`**）

---

## 一、18 章摘要表（全科 `status: "review"` v1）

| 章號 | 章名 | revision | sourceDigest | 引用段數（含共讀） | 共讀 `sharedAt` | 精選題數 | 零精選子節（非綜合） | pending | 導讀 | status |
|---:|---|---|---|---:|---:|---:|---:|---:|---|---|
| 339 | 緒論與細胞傷害、適應 | `rev-339-1` | `1d0322d09b02b0b3504c35602bf134d8e1011a3bdf649fb885fbffa7690afd3f` | 7 | 1 | 12 | 1 | 0 | `339/intro.md`（5 行） | `review` |
| 340 | 發炎與修復 | `rev-340-1` | `0150f94900746e22430592d53226791fc35d0378468b83a390359c54f4f94fc9` | 16 | 0 | 13 | 0 | 0 | `340/intro.md`（5 行） | `review` |
| 341 | 代謝、體液與循環障礙 | `rev-341-1` | `9aff5f7eb9f5aa10a5d181ecab45ec95eb7ef5901bce89bc7aff66bb334861cb` | 24 | 0 | 16 | 4 | 0 | `341/intro.md`（5 行） | `review` |
| 342 | 腫瘤概論 | `rev-342-1` | `3aec40e5b619ad39353ba8b19e412274f177db3758cbcfc2272968bb62c8af7c` | 21 | 0 | 25 | 0 | 0 | `342/intro.md`（5 行） | `review` |
| 343 | 免疫系統疾病 | `rev-343-1` | `f3db3ff19cd3aa32bb1c930fe9f67901a82301f5b19b927ab115e1dca4e54892` | 31 | 0 | 23 | 1 | 0 | `343/intro.md`（5 行） | `review` |
| 344 | 遺傳與基因疾病 | `rev-344-1` | `226c59b24ad648f496c5f5cf242bb178a429e570b0f2c0c951aacf9c275b951b` | 21 | 0 | 21 | 1 | 0 | `344/intro.md`（5 行） | `review` |
| 345 | 環境傷害與營養疾病 | `rev-345-1` | `5e8888f1e87a3469a5d5fb87987f8a8a30dbaca42b42968d9beb482e33ddb560` | 14 | 0 | 13 | 2 | 0 | `345/intro.md`（5 行） | `review` |
| 346 | 感染性疾病 | `rev-346-1` | `80fe72cda434595020a4c006f3d67f92346282e7ec12ac8f8fa7abe793272214` | 21 | 1 | 12 | 2 | 0 | `346/intro.md`（5 行） | `review` |
| 347 | 心臟血管系統疾病 | `rev-347-1` | `e3b01b950525a9ec9dc8d2f0542e3e3bc239f826aa61493f15af6bda4c642d24` | 25 | 2 | 18 | 0 | 0 | `347/intro.md`（4 行） | `review` |
| 348 | 血液、造血與淋巴系統疾病 | `rev-348-1` | `9f594116c59306b942568a44cfd6b4f1d1121c5d5c29876b915292df81130591` | 21 | 0 | 22 | 1 | 0 | `348/intro.md`（5 行） | `review` |
| 349 | 呼吸系統疾病 | `rev-349-1` | `0c92cb65a8b487305c65c8f2f340ce1358a6a1d35b7ddc4223d825b3eacf2b50` | 21 | 0 | 20 | 2 | 0 | `349/intro.md`（4 行） | `review` |
| 350 | 消化道疾病 | `rev-350-1` | `f63d5368fd73eba7b37a9599bbb0c19219b18523a317a7fb39e280a2a40f31e2` | 22 | 2 | 22 | 1 | 0 | `350/intro.md`（4 行） | `review` |
| 351 | 肝、膽、胰疾病 | `rev-351-1` | `5e11a27538c791acac8067247272f8bca814204b1228e8ad4837187710fee65b` | 16 | 0 | 13 | 0 | 0 | `351/intro.md`（5 行） | `review` |
| 352 | 泌尿系統疾病 | `rev-352-1` | `5c9fb8c50bd28814a30acb15cc6f60d097461bfda9fcb205fa157a209834f2d6` | 17 | 1 | 20 | 1 | 0 | `352/intro.md`（5 行） | `review` |
| 353 | 生殖系統與乳房疾病 | `rev-353-1` | `cf19e850a2a395b55f5851c2f04b9483aded532dd8dd327deac80bf95a16a676` | 20 | 0 | 23 | 0 | 0 | `353/intro.md`（5 行） | `review` |
| 354 | 內分泌系統疾病 | `rev-354-1` | `a100eb886068443034bf2a64e7d667ea85b4f9e87409c332c6517afcfc698226` | 14 | 0 | 14 | 1 | 0 | `354/intro.md`（5 行） | `review` |
| 355 | 骨骼、關節、軟組織與皮膚系統疾病 | `rev-355-1` | `656fd15f4e44395f7b3bc36b3166d463500ee768f8d35071356d2eafc4bf8ff2` | 22 | 1 | 18 | 2 | 0 | `355/intro.md`（5 行） | `review` |
| 356 | 感官與神經系統疾病 | `rev-356-1` | `c95d3e5973735aaa6828d8cfa3e4ade531f2a13dc8d98d60476d3ff6c17cc7a6` | 27 | 1 | 19 | 4 | 0 | `356/intro.md`（5 行） | `review` |
| **合計** | **18 章** | — | — | **360** | **9** | **324** | **23** | **0** | **18 份（4～5 行）** | **`review`** |

- 所有父 H2 皆設為 `items: []`、`practiceIds: []`；`綜合題型` 父子節設為 `practice-only`
- 未填 `reviewedBy`、`reviewedAt`
- 主線收尾修正 2 項：`351.json` 移除不屬 `t-6853` 題池之跨章題 `113-3_BM_024`（原主章 345）；`355.json` 將 `t-6891`（`skin-diseases#lesions`）改為 `includeChildren: true` 以展開 `#primary-lesions` 與 `#secondary-lesions` 避免空區塊，並追加 `t-6888-3`（`rheumatoid-arthritis#ankylosing-spondylitis`）
- 全科 `dupP = 0`、`dupSrc = 0`、`pending = 0`、`emptyBlocks = 0`
- 50 個候選缺口分流結果：**46 節已有段直連、4 節概念補寫（另附 1 節可選增補 `rheumatoid-arthritis#ankylosing-spondylitis`）、0 節需開 Muse＋Gemini 起稿**；3 個原未定位零題節全數解決且**未新建重複獨立頁面**

---

## 二、50 個候選缺口分流總表（全科歸零）

### Ch01–Ch06（`339～344`，11 節：9 節已有段直連、2 節概念補寫）

| 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---|---:|---|---|
| 341 | `t-6748` | 體液障礙>脫水 | 0＋0 | 已有段 | `fluid-electrolytes#volume-deficit` |
| 341 | `t-6753` | 循環障礙>充血與鬱血 | 2＋0 | 已有段 | `edema-shock#hyperemia-congestion` |
| 341 | `t-6754` | 循環障礙>壞疽 | 0＋0 | 已有段 | `cell-injury-adaptation#necrosis`、`anaerobes#clostridium-perfringens` |
| 341 | `t-6755` | 代謝障礙>肝醣與色素代謝障礙（原未定位零題） | 0＋0 | 概念補寫 | `cell-injury-adaptation#accumulations`、`cell-injury-adaptation#glycogen-pigments` |
| 341 | `t-6756` | 代謝障礙>嘌呤代謝障礙（原未定位零題） | 0＋0 | 已有段 | `osteoarthritis#gout`、`gout-drugs#urate-lowering` |
| 342 | `t-6765` | 腫瘤之病因學>致癌因子（化學、物理、病毒） | 2＋9 | 已有段 | `neoplasia#chemical`、`#physical`、`#biological`、`#other-risks` |
| 343 | `t-6768` | 免疫系統基礎與免疫反應>抗原抗體反應與免疫球蛋白系統 | 0＋0 | 已有段 | `immunoglobulins-hla#antigen`、`#basic-structure`、`#isotypes`、`#antibody-functions`、`#serology` |
| 343 | `t-6769` | 免疫不全疾病>原發性免疫不全症 | 2＋3 | 已有段 | `primary-immunodeficiency#warning-signs`、`#comparison` |
| 344 | `t-6782` | 單一基因與非典型遺傳疾病>粒線體基因遺傳疾病 | 1＋0 | 已有段 | `genetic-inheritance#mitochondrial` |
| 344 | `t-6784` | 多因素遺傳疾病與腫瘤遺傳>多因素遺傳疾病（如糖尿病） | 1＋0 | 已有段 | `genetic-inheritance#multifactorial` |
| 344 | `t-6786` | 基因組多形性與遺傳諮詢>基因組多形性 | 0＋0 | 概念補寫 | `genetic-inheritance#genomic-polymorphism` |

### Ch07–Ch12（`345～350`，21 節：19 節已有段直連、2 節概念補寫）

| 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---|---:|---|---|
| 345 | `t-6790` | 物理性傷害>機械性傷害 | 0＋0 | 已有段 | `bandaging#wound-classification` |
| 345 | `t-6794` | 營養疾病>營養過度 | 0＋0 | 已有段 | `nutritional-disorders#obesity` |
| 346 | `t-6796` | 細菌性感染>細菌致病機轉總論（內毒素與外毒素） | 2＋0 | 已有段 | `microbial-pathogenesis#toxins` |
| 346 | `t-6798` | 細菌性感染>腸內桿菌與厭氧菌感染 | 1＋0 | 已有段 | `gram-negative-bacteria#enterobacteriaceae`、`anaerobes#features`、`gram-negative-bacteria#pseudomonas-aeruginosa` |
| 346 | `t-6799` | 細菌性感染>革蘭氏陽性與陰性球菌感染 | 0＋0 | 已有段 | `gram-positive-bacteria#overview`、`staphylococcus-aureus#staphylococcus-aureus`、`streptococci#classification`、`gram-negative-bacteria#neisseria` |
| 346 | `t-6800` | 黴菌、立克次體與非典型病原體感染>黴菌感染 | 0＋1 | 已有段 | `fungi#overview`、`fungi#pneumocystis-jirovecii` |
| 346 | `t-6801` | 黴菌、立克次體與非典型病原體感染>立克次體、黴漿體及披衣菌感染 | 0＋0 | 已有段 | `atypical-bacteria#overview` |
| 346 | `t-6802` | 病毒感染>病毒致病機轉與組織趨向性總論 | 1＋0 | 已有段 | `microbial-pathogenesis#tropism`、`#infection-patterns` |
| 346 | `t-6803` | 病毒感染>中樞神經系統與呼吸系統病毒感染 | 1＋0 | 已有段 | `respiratory-viral-infections#influenza-virus`、`cns-infections#pathogens` |
| 347 | `t-6807` | 心臟疾病>風濕性與感染性心臟病（細菌性心內膜炎、梅毒性心臟病） | 2＋2 | 已有段 | `infective-endocarditis#rheumatic-heart-disease`、`#ie-mechanism`、`sexually-transmitted-infections#syphilis-stages` |
| 347 | `t-6808` | 心臟疾病>先天性心臟病 | 2＋0 | 已有段 | `congenital-heart-disease#left-to-right`、`#tof` |
| 347 | `t-6809` | 心臟疾病>心臟腫瘤 | 1＋0 | 已有段 | `valvular-heart-disease#comparison`（`sharedAt: "t-6805-5"`） |
| 347 | `t-6810` | 血管疾病>血管炎與動靜脈畸形 | 4＋0 | 已有段 | `peripheral-vascular-disease#buerger-raynaud`、`#takayasu`、`kawasaki-disease#epidemiology`、`inflammation-repair#granulomatous-inflammation`、`stroke#hemorrhagic` |
| 347 | `t-6812` | 血管疾病>高血壓 | 0＋1 | 已有段 | `hypertension#types`、`#secondary-causes`、`#targets` |
| 347 | `t-6813` | 血管疾病>靜脈疾病（靜脈曲張、血栓靜脈炎） | 1＋0 | 已有段 | `peripheral-vascular-disease#varicose-veins`、`#venous-thrombosis` |
| 348 | `t-6826` | 血型、輸血與脾臟疾病>脾臟疾病 | 0＋0 | 概念補寫 | `anemias#spleen-disorders` |
| 349 | `t-6829` | 上呼吸道疾病>喉疾病 | 0＋0 | 已有段 | `head-neck-cancers#laryngeal`、`pediatric-respiratory-infections#croup-epiglottitis-bronchiolitis` |
| 349 | `t-6832` | 下呼吸道與肺實質疾病>感染性肺疾病（肺炎、肺膿瘍） | 5＋4 | 已有段 | `pneumonia#types`、`#pathology`、`#complications`、`atypical-bacteria#mycoplasma-pneumoniae`、`fungi#pneumocystis-jirovecii` |
| 349 | `t-6837` | 肺部腫瘤與肉芽腫性疾病>肉樣瘤病 | 0＋0 | 已有段 | `restrictive-lung-diseases#interstitial`、`inflammation-repair#granulomatous-inflammation` |
| 350 | `t-6839` | 口腔與唾液腺疾病>唾液腺疾病 | 0＋0 | 概念補寫 | `childhood-infectious-diseases#mumps-virus`、`autoimmune-diseases#sjogren`、`head-neck-cancers#salivary-gland-diseases` |
| 350 | `t-6841` | 食道疾病>先天性畸形與功能失調 | 2＋0 | 已有段 | `pediatric-gi#tef`、`upper-gi-disorders#esophageal-motility` |

### Ch13–Ch18（`351～356`，18 節：18 節已有段直連、0 節缺口；另補 1 段選配 H2 強化 `355 t-6888`）

| 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---|---:|---|---|
| 351 | `t-6849` | 肝臟疾病>病毒性肝炎與感染症 | 5＋0 | 已有段 | `viral-hepatitis#comparison`、`#hepatitis-a-virus`、`#hepatitis-d-virus` |
| 351 | `t-6854` | 胰臟疾病>胰臟腫瘤 | 1＋0 | 已有段 | `biliary-pancreatic#pancreatic-cancer`、`glucose-homeostasis#islets` |
| 352 | `t-6857` | 腎臟疾病>腎臟腫瘤 | 3＋2 | 已有段 | `pediatric-cancers#wilms`、`urologic-disorders#renal-cell-carcinoma` |
| 352 | `t-6858` | 腎臟疾病>腎血管疾病與腎結石 | 2＋2 | 已有段 | `urologic-disorders#stone-types` |
| 352 | `t-6860` | 腎臟疾病>先天性畸形 | 2＋0 | 已有段 | `single-gene-disorders#pkd` |
| 352 | `t-6862` | 泌尿道疾病>先天性異常與感染（泌尿道感染） | 0＋3 | 已有段 | `urinary-tract-infection#causes`、`pediatric-genitourinary#vur`、`urinary-tract-infection#pyelonephritis`（`sharedAt: "t-6859-2"`） |
| 352 | `t-6864` | 泌尿道疾病>泌尿道腫瘤 | 0＋0 | 已有段 | `urologic-disorders#bladder-cancer` |
| 353 | `t-6871` | 男性生殖系統疾病>前列腺（攝護腺）疾病 | 1＋3 | 已有段 | `urologic-disorders#prostate-cancer`、`male-reproductive-disorders#prostatitis`、`neoplasia#bone-metastasis` |
| 355 | `t-6887` | 骨骼疾病>感染性骨骼疾病 | 1＋0 | 已有段 | `skin-bone-infections#osteomyelitis`、`tuberculosis#pathology` |
| 355 | `t-6891` | 皮膚疾病>角質化障礙與常見皮膚病灶 | 0＋0 | 已有段 | `skin-diseases#lesions`（`includeChildren: true`） |
| 355 | `t-6892` | 皮膚疾病>皮膚腫瘤（表皮層與真皮層） | 0＋0 | 已有段 | `skin-diseases#skin-cancer` |
| 355 | `t-6893` | 肌肉與神經肌肉疾病>神經肌肉接合處疾病（重症肌無力） | 2＋0 | 已有段 | `neuromuscular-demyelinating#myasthenia-gravis`、`neuron-synapse#nmj-disorders` |
| 355 | `t-6894` | 肌肉與神經肌肉疾病>原發性肌肉疾病（肌肉失養症） | 0＋1 | 已有段 | `single-gene-disorders#duchenne` |
| 356 | `t-6896` | 眼睛疾病>屈光異常與白內障 | 0＋0 | 已有段 | `eye-disorders#cataract`、`special-senses#refraction` |
| 356 | `t-6897` | 中樞神經系統血管與外傷性疾病>顱內高壓與腦疝脫 | 1＋0 | 已有段 | `increased-icp#herniation` |
| 356 | `t-6901` | 中樞神經系統感染與代謝性疾病>代謝性與中毒性腦病變 | 0＋2 | 已有段 | `alcohol-use-disorder#intoxication`、`#wernicke-korsakoff`、`liver-cirrhosis#hepatic-encephalopathy` |
| 356 | `t-6905` | 中樞神經系統腫瘤與癲癇>癲癇 | 0＋0 | 已有段 | `epilepsy#classification` |
| 356 | `t-6906` | 神經肌肉疾病>神經肌肉疾病（原未定位零題） | 0＋0 | 已有段 | `neuron-synapse#nmj-disorders`、`neuromuscular-demyelinating#myasthenia-gravis`、`single-gene-disorders#duchenne`、`neuromuscular-demyelinating#guillain-barre`（`sharedAt: "t-6903-3"`） |

---

## 三、知識頁補寫明細（5 篇、共 5 個獨立新 H2）

全數插入於 `## 綜合考題 {#questions}` 之前，未更動任何既有 H2／H3／`#summary`，不影響已放行 67 章與既有 review 49 章

| 知識頁 | 插入位置 | 新增 H2 錨點 | 對應章節 |
|---|---|---|---|
| `content/knowledge/physiology/cell-injury-adaptation.md` | `## 綜合考題 {#questions}` 前 | `#glycogen-pigments` | `341 t-6755`（另依核源提醒微調「黑色素」措辭避免「唯一」絕對語氣） |
| `content/knowledge/physiology/genetic-inheritance.md` | `## 綜合考題 {#questions}` 前 | `#genomic-polymorphism` | `344 t-6786` |
| `content/knowledge/disease/anemias.md` | `## 綜合考題 {#questions}` 前 | `#spleen-disorders` | `348 t-6826` |
| `content/knowledge/disease/head-neck-cancers.md` | `## 綜合考題 {#questions}` 前 | `#salivary-gland-diseases` | `350 t-6839`（已將腮腺炎與乾燥症補齊為 `[[childhood-infectious-diseases#mumps-virus]]`、`[[autoimmune-diseases#sjogren]]`） |
| `content/knowledge/disease/rheumatoid-arthritis.md` | `## 綜合考題 {#questions}` 前 | `#ankylosing-spondylitis` | `355 t-6888`（強化僵直性脊椎炎與 HLA-B27 比較，支撐 `107-2_BM_048`、`110-2_BM_048`） |

---

## 四、逐行核源單（供後續權威來源抽核，共 24 列）

| # | 目標頁 | 錨點 | 原句 | 建議核對來源／狀態 |
|---:|---|---|---|---|
| 1 | `cell-injury-adaptation.md` | `#glycogen-pigments` | 控制不良的糖尿病常見肝醣堆積於腎小管上皮、肝細胞與心肌 | 待核對（MedlinePlus／NCBI Bookshelf StatPearls） |
| 2 | `cell-injury-adaptation.md` | `#glycogen-pigments` | 肝醣貯積症多數為體染色體隱性遺傳（少數例外） | 待核對（MedlinePlus Genetics: Glycogen storage disease） |
| 3 | `cell-injury-adaptation.md` | `#glycogen-pigments` | 第 I 型（von Gierke 病）缺乏葡萄糖-6-磷酸酶，肝醣堆積於肝與腎，嚴重低血糖、高乳酸血症、高尿酸與肝腫大 | 待核對（MedlinePlus Genetics: GSD type I） |
| 4 | `cell-injury-adaptation.md` | `#glycogen-pigments` | 第 II 型（Pompe 病）缺乏溶小體酸性 α-葡萄糖苷酶（酸性麥芽糖酶），堆積於心肌與骨骼肌 | 待核對（MedlinePlus Genetics: Pompe disease） |
| 5 | `cell-injury-adaptation.md` | `#glycogen-pigments` | 第 V 型（McArdle 病）缺乏骨骼肌肝醣磷酸化酶，運動痙攣、肌紅蛋白尿、血乳酸不易上升 | 待核對（MedlinePlus Genetics: GSD type V） |
| 6 | `cell-injury-adaptation.md` | `#glycogen-pigments` | 血鐵質 Prussian blue 染色陽性 | 待核對（StatPearls: Hemosiderosis） |
| 7 | `cell-injury-adaptation.md` | `#glycogen-pigments` | 黑色素由酪胺酸經酪胺酸酶合成，為非血紅素衍生的主要內源性色素 | 待核對（已移除「唯一」絕對語氣） |
| 8 | `genetic-inheritance.md` | `#genomic-polymorphism` | 較少見等位基因在族群中的頻率通常 ≥ 1%（< 1% 慣稱突變或罕見變異） | 待核對（NHGRI Talking Glossary；ACMG 2015 變異分類指引已淡化單純頻率門檻） |
| 9 | `genetic-inheritance.md` | `#genomic-polymorphism` | SNP 為人類基因組中最常見的多形性 | 待核對（MedlinePlus Genetics: SNP） |
| 10 | `genetic-inheritance.md` | `#genomic-polymorphism` | STR 為法醫與親子鑑定常用 DNA 指紋工具 | 待核對（NHGRI／NIST STRBase） |
| 11 | `genetic-inheritance.md` | `#genomic-polymorphism` | HLA-B\*1502（carbamazepine）、HLA-B\*5801（allopurinol）、HLA-B\*5701（abacavir） | 已見站內 `[[immunoglobulins-hla#hla-disease]]`，建議順帶確認衛福部食藥署標示 |
| 12 | `anemias.md` | `#spleen-disorders` | 形成鐵質與鈣鹽沉積之伽納–甘第小體(Gamna-Gandy bodies) | 待核對（StatPearls／UpToDate Splenomegaly） |
| 13 | `anemias.md` | `#spleen-disorders` | 周邊血抹片可見含核殘留物之 Howell-Jolly 小體 | 待核對（UpToDate Asplenia / Hyposplenism） |
| 14 | `anemias.md` | `#spleen-disorders` | 脾切除或功能性無脾者需依醫囑接種莢膜細菌相關疫苗（肺炎鏈球菌、Hib、腦膜炎雙球菌；接種時機依指引或醫師評估） | 待核對（台灣疾管署成人預防接種建議與 ACIP 時程） |
| 15 | `head-neck-cancers.md` | `#salivary-gland-diseases` | 細菌性多由金黃色葡萄球菌逆行性感染所致 | 待核對（UpToDate Suppurative parotitis in adults） |
| 16 | `head-neck-cancers.md` | `#salivary-gland-diseases` | 唾液腺結石最常見於頷下腺（導管較長、向上走行且分泌物含較高黏液與鈣鹽） | 待核對（UpToDate Salivary gland stones） |
| 17 | `head-neck-cancers.md` | `#salivary-gland-diseases` | 多形性腺瘤為最常見之唾液腺腫瘤，約多數發生於腮腺；少數有惡變風險 | 待核對（WHO Classification of Head and Neck Tumours） |
| 18 | `head-neck-cancers.md` | `#salivary-gland-diseases` | 華辛氏瘤幾乎只見於腮腺，男性及吸菸者較常見 | 待核對（UpToDate Salivary gland tumors） |
| 19 | `head-neck-cancers.md` | `#salivary-gland-diseases` | 黏液表皮樣癌為最常見之原發性惡性唾液腺腫瘤，以腮腺居多 | 待核對（WHO Classification of Head and Neck Tumours） |
| 20 | `head-neck-cancers.md` | `#salivary-gland-diseases` | 越小的唾液腺，其腫瘤屬於惡性的比例相對越高 | 待核對（UpToDate Salivary gland tumors） |
| 21 | `rheumatoid-arthritis.md` | `#ankylosing-spondylitis` | 血清陰性脊椎關節病變族群常見 HLA-B27 陽性，且類風濕性因子(RF)多呈陰性 | 待核對（ASAS 分類準則／台灣風濕病醫學會指引） |
| 22 | `rheumatoid-arthritis.md` | `#ankylosing-spondylitis` | 其他成員包含反應性關節炎、乾癬性關節炎與發炎性腸道疾病相關關節炎 | 待核對（風濕病學共識定義） |
| 23 | `rheumatoid-arthritis.md` | `#ankylosing-spondylitis` | 年輕男性居多、主要侵犯薦髂關節與脊椎等中軸關節 | 待核對（ASAS／流行病學文獻） |
| 24 | `rheumatoid-arthritis.md` | `#ankylosing-spondylitis` | 附著點發炎並可伴隨骨化沾黏 | 待核對（病理機轉綜述） |

---

## 五、發現之題庫疑義備忘（唯讀紀錄，未動題庫）

- **Ch01–Ch06**：`341 109-1_BM_033`（肺栓塞休克舊分類）、`341 114-1_BM_022`（選項分類混雜）、`342 106-2_makeup_MS_033`（「AFB」誤植）、`342 108-2_MS_040`（雙爭議選項）、`342 115-1_BM_048`（HCV 誤列 DNA 病毒）、`343 105-1_BM_070`（選項漏字「B」）、`343 111-1_BM_043`（OCR 殘字 `g`）、`343 114-3_BM_022`（`activate補體` 中英混雜）、`343 115-2_BM_044`（題幹分類不夠嚴謹＋附圖）
- **Ch07–Ch12**：`345 115-2_PC_037`（石綿誤配矽肺病）、`346 106-1_BM_045`（梅毒分期舊敘述）、`347 113-3_MS_016`（爭議：AS vs HCM）、`347 106-2_makeup_MS_028`（舊目標 140/90）、`348 112-1_MS_042`（爭議：T-ALL vs B-ALL）、`348 105-2_OP_029`（單位誤印 `μg/dL`）、`349 105-1_BM_039`（纖維芽細胞舊 wording）、`349 107-2_BM_030`（題幹誤印 FEV1 實為 FEV1/FVC）、`350 107-2_BM_042`（缺血性腸病歸在 IBD 節）、`350 106-2_MS_016`（含「瀦留」）；另有數題含附圖均已避開
- **Ch13–Ch18**：`351 111-2_MS_017`（茶色尿／尿膽素原表述混用）、`351 105-2_BM_044`（脂肪肝／MASLD 新舊註記）、`352 111-2_MS_064`（汞與鎘差異）、`353 106-2_makeup_BM_042`（酒精性肝炎誤跨章至生殖系統）、`353 111-2_MS_063`（附圖＋「尿瀦留」）、`354 109-2_MS_069`（甲狀腺素誤標 TSH）、`354 108-2_BM_024`（cAMP 檢驗未詳載故未選）、`355 107-2_BM_048`／`110-2_BM_048`（舊譯「黏連性脊椎關節炎」）、`355 115-1_BM_030`（葡萄狀肉瘤分化描述）

---

## 六、驗證結果

- `normalize-punctuation.py --write`（5 篇修改檔）：`已寫入：0 個檔、0 行有變動`
- `node scripts/build-knowledge.mjs`：434 篇、6405 個知識點（+5）、4748 條連結（+10）、62 個嵌入、3211 個考題欄位、162/162 章涵蓋、9210 題一致
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 UpToDate 匯出檔，僅檢查形似字元）
- `node scripts/chapter-skeleton.mjs 02_病理 --dry-run --report`：`02_病理 共 18 章，候選缺口 0 節`
- `node scripts/build-chapter-reading.mjs`：公開 67、預覽 2、來源異動僅 `355`（初建後更新 `includeChildren: true`）
- `node --test scripts/chapter-skeleton.test.mjs`：**7/7 通過**（0 失敗）
- `node scripts/check-chapter-reading.mjs --baseline`：**通過**（12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過；放行 67 章，未列入清單警告 0 筆）
- 嚴格 `collect(project)`：**`STRICT collect OK: total=134, warnings=0, PROTECTED CHECKED: 116, PROTECTED FAILS: 0`**；`PATH 339-356 verified: statusFails=0, digestFails=0, emptyBlocks=0, dupSrc=0, dupP=0`
- `npx tsc --noEmit`：**0 錯誤**
- `npm run lint`：**0 錯誤**（5 個既有警告位於未異動之 `scripts/e3-zero-check.mjs` 與 `scripts/table-merge.mjs`）
