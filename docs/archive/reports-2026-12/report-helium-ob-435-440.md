# 08_產科 Ch08～Ch13（435～440）章節頁製作報告

- 分支：`helium-ob-435-440`（自 `helium-ob-428-434` `74c457c9` 開出）
- 交付範圍：`content/chapter-reading/08_產科/435.json`～`440.json` 與對應 `435/intro.md`～`440/intro.md`（皆為 `version: 1`、`status: "review"`，未填 `reviewedBy`／`reviewedAt`）
- 連帶換版：`content/chapter-reading/08_產科/429.json`（尚未放行、尚未合併至 `main`）因 `benign-gynecologic-disorders` 與 `labor-complications` 補寫觸發跨頁反向連結摘要異動，已依規範升至 `version: 2`（`rev-429-2`）並重算 `sourceDigest`
- 受影響已放行 39 章：**0 章**
- 受影響社區 15 章：**0 章**
- 開放名單：`content/chapter-reading/approved.json` 未修改；未開 dev server、未部署、未合併

## 一、各章狀態與摘要

| 章號 | 章名 | 版本／revision | 狀態 | `sourceDigest` | 節數 | 共讀節 | 零題子節 | 精選題 | `pending` |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|
| 435 | Ch08 產後期之護理 | v1 / `rev-435-1` | `review` | `ab364678b6fa04b54f6a6c7d3b6856daaa60124bc82a9a9c86a4274b4a3d600b` | 24 | 0 | 1 | 51 | 0 |
| 436 | Ch09 新生兒的評估與護理 | v1 / `rev-436-1` | `review` | `262f860fde29026361ce677fb1a97c0220defd2b3289320b6fd645132f3439b5` | 27 | 2 | 0 | 54 | 0 |
| 437 | Ch10 高危險妊娠之護理 | v1 / `rev-437-1` | `review` | `cbb8b6b212f69bbbff08c812b1af6b455ff488e84a2dd899058c770b8c7c6565` | 29 | 2 | 1 | 49 | 0 |
| 438 | Ch11 分娩期異常之護理 | v1 / `rev-438-1` | `review` | `24e0f129919810c7560b0fe43521a1c0423781469afeedce696a446879aa1551` | 36 | 5 | 16 | 20 | 0 |
| 439 | Ch12 產後期異常之護理 | v1 / `rev-439-1` | `review` | `7ef679038afdbf52029540271ed8a345d00718acd6ae7a957cccb15d18e09491` | 26 | 3 | 6 | 25 | 0 |
| 440 | Ch13 婦科常見疾病 | v1 / `rev-440-1` | `review` | `dfde27b200edc101a31f76d0acb6f410725e90debc1be0cdcb2f928c28c7d5e1` | 43 | 5 | 6 | 61 | 0 |
| **合計** | **Ch08～Ch13（6 章）** | — | **全數 `review`** | — | **185** | **17** | **30** | **260** | **0** |
| 429（連帶） | Ch02 生殖系統及受孕 | v2 / `rev-429-2` | `review` | `5db0afc1238a837e57de9ad79b0b598605f3e4da658c86926036d4d4ef190bbf` | 21 | 0 | 4 | 19 | 0 |

全科 13 章（428～440）現皆為 `review`、**0 `pending`**、**0 警告**、**0 空區塊**。

## 二、調序、共讀與導讀摘要

1. **435**：修正原骨架空區塊 `t-7848`（改指 `postpartum-care#voiding`、`#bowel`）；`t-6207` 依「子宮復舊與惡露 → 產道 → 排卵月經 → 生命徵象循環 → 消化泌尿 → 體重出汗寒顫 → 泌乳」排序；`t-6209` 依「子宮與產後痛 → 會陰 → 排泄 → 營養休息 → 產後運動 → 哺餵母乳 → 坐月子 → 剖腹產 → 性生活避孕」排序
2. **436**：調整 H2 為「新生兒立即護理 → 成熟度評估 → 生理調適 → 評估與監測 → 篩檢與日常照護 → 綜合題型」；`t-7859` 共讀 `t-7858-1`（`newborn-assessment#neuromuscular`），`t-7876` 共讀 `t-7877-1`（`newborn-adaptation#behavioral-states`）；`t-7864` 串接 `newborn-adaptation#immunity` 與 `immune-system-basics#newborn`，`t-7870` 接 `pediatric-neuro#newborn-reflexes`
3. **437**：`t-7880`（多胞胎）串接 `labor-complications#multiple-pregnancy` 與 `prenatal-assessment#diagnostic-tests`（含減胎術）；`t-7881`（胎兒生長遲滯）指 `prenatal-assessment#ultrasound`（並於 `high-risk-pregnancy#risk-factors` 補 FGR／IUGR 定義與照護，待核對百分位）；`t-7896` 共讀 `t-7893-1`、`t-7895` 共讀 `t-7894-1`；跨科串接 `diabetes#gdm`、`single-gene-disorders#thalassemia`、`anemias#thalassemia-care`、`hyperthyroidism#antithyroid-drugs`、`sle#pregnancy`、`hiv-aids#vertical-transmission`、`sexually-transmitted-infections#congenital-syphilis`、`bleeding-disorders#dic`、`shock#hypovolemic`、`hypertension#pregnancy`、`perinatal-infections#torch`／`#group-b-streptococcus`
4. **438**：將 `產前破水` 與 `早產與過期妊娠` 提前於 `引產與產科手術處置` 之前；共讀 5 節：`t-7901`→`t-7902-1`（`#dysfunctional-labor`）、`t-7911`／`t-7910`→`t-7909-1`（`#other-malpresentation`）、`t-7918`→`t-7917-1`（`#amniotic-fluid-volume`）、`t-7925`→`t-7907-1`（`#breech` 含外／內轉向術）；`t-7920` 指新補 `labor-complications#placental-anomalies`
5. **439**：修正原骨架空區塊 `t-6233`（H2 不放空項，`t-7929` 置首並展開 `#pph-definition`、`#four-ts`、`#pph-prevention`）；共讀 3 節：`t-7935`→`t-7930-1`（`#lacerations-hematoma`）、`t-7937`→`t-7939-1`（`#puerperal-infection`）、`t-7947`→`t-7946-1`（`#postpartum-mood`）；`t-7945`（產後高血壓）直連既有 `postpartum-complications#postpartum-hypertension`，**免開新頁**
6. **440**：修正原骨架空區塊 `t-6243`（H2 改空項，由 `t-7963`、`t-7962` 分別承接）與 `t-7976`（`breast-cancer#nursing-postop` 展開為 `#postop-early`、`#arm-exercise`、`#lymphedema`、`#psychosocial`）；共讀 5 節：`t-7951`→`t-7948-1`、`t-7952`→`t-7949-1`、`t-7955`→`t-7954-1`、`t-7961`→`t-7959-3`（`sexually-transmitted-infections#herpes-warts`）、`t-7963`→`t-7950-1`（`#cervical-ectropion`）；`t-7954`／`t-7955` 指新補 `benign-gynecologic-disorders#vulvar-benign`
7. **導讀**：6 份 `intro.md` 皆為 5 行，全以 `{{slug#summary|唯一行首}}` 引用知識頁原摘要，去除粗體標記以免歧義，無情境故事與轉場語句

## 三、46 個候選缺口分流結案表

本包 46 個候選缺口**全數結案（0 pending）**：40 個為已有段直連（涵蓋產科主檔與兒科／內外／微免／檢驗跨科頁），6 個於既有唯一知識頁輕量補齊（無需開新頁，亦無需 Muse＋Gemini 起稿）。

| 章號 | 節鍵 | 題庫位置 | 主＋跨 | 分流結果 | 落點（唯一來源） |
|---:|---|---|---:|---|---|
| 435 | `t-7844` | 產後的生理調適>體重減輕、產後出汗與產後寒顫 | 0＋0 | 已有段 | `postpartum-adaptation#skin-muscle-weight` |
| 436 | `t-7864` | 生理的調適>免疫系統 | 4＋0 | 已有段 | `newborn-adaptation#immunity`、`immune-system-basics#newborn` |
| 436 | `t-7865` | 生理的調適>腎臟系統 | 2＋0 | 已有段 | `newborn-adaptation#renal` |
| 436 | `t-7866` | 生理的調適>心臟血管系統 | 1＋1 | 已有段 | `newborn-adaptation#circulation` |
| 436 | `t-7870` | 評估與監測>神經狀態評估 | 4＋0 | 已有段 | `pediatric-neuro#newborn-reflexes` |
| 436 | `t-7872` | 新生兒立即護理>阿帕嘉計分系統 | 3＋2 | 已有段 | `newborn-assessment#apgar` |
| 436 | `t-7876` | 新生兒篩檢與日常照護>新生兒的日常行為 | 1＋0 | 已有段 | `newborn-adaptation#behavioral-states`（共讀 `t-7877-1`） |
| 436 | `t-7877` | 新生兒篩檢與日常照護>新生兒睡眠與活動的狀態 | 2＋0 | 已有段 | `newborn-adaptation#behavioral-states` |
| 437 | `t-7880` | 高危險妊娠定義與因素>多胞胎妊娠 | 3＋0 | 已有段 | `labor-complications#multiple-pregnancy`、`prenatal-assessment#diagnostic-tests` |
| 437 | `t-7881` | 高危險妊娠定義與因素>胎兒生長遲滯 | 0＋2 | 已有段＋概念補強 | `prenatal-assessment#ultrasound`（並於 `high-risk-pregnancy#risk-factors` 補 FGR／IUGR） |
| 437 | `t-7884` | 妊娠前的內科疾病>陰道感染與 TORCH | 5＋8 | 已有段 | `perinatal-infections#torch`、`#group-b-streptococcus` |
| 437 | `t-7885` | 妊娠前的內科疾病>免疫方面疾病 | 0＋2 | 已有段 | `sle#pregnancy` |
| 437 | `t-7886` | 妊娠前的內科疾病>海洋性貧血 | 3＋1 | 已有段 | `single-gene-disorders#thalassemia`、`anemias#thalassemia-care` |
| 437 | `t-7887` | 妊娠前的內科疾病>性病（梅毒、淋病、愛滋病） | 1＋4 | 已有段 | `hiv-aids#vertical-transmission`、`sexually-transmitted-infections#congenital-syphilis` |
| 437 | `t-7888` | 妊娠前的內科疾病>甲狀腺機能異常 | 0＋1 | 已有段 | `hyperthyroidism#antithyroid-drugs` |
| 437 | `t-7891` | 伴隨懷孕發生的內科疾病>休克 | 1＋0 | 已有段 | `bleeding-disorders#dic`、`shock#hypovolemic` |
| 437 | `t-7892` | 伴隨懷孕發生的內科疾病>妊娠劇吐症 | 0＋0 | 已有段 | `high-risk-pregnancy#hyperemesis` |
| 438 | `t-7906` | 子宮方面的問題>子宮肌瘤 | 0＋0 | 已有段＋概念補強 | `benign-gynecologic-disorders#fibroids`（另於 `labor-complications#uterine-inversion` 下補妊娠合併肌瘤與產科風險） |
| 438 | `t-7909` | 異常胎產式>橫位 | 0＋0 | 已有段 | `labor-complications#other-malpresentation` |
| 438 | `t-7910` | 異常胎產式>額產式 | 0＋0 | 已有段 | `labor-complications#other-malpresentation`（共讀 `t-7909-1`） |
| 438 | `t-7911` | 異常胎產式>面產式 | 0＋0 | 已有段 | `labor-complications#other-malpresentation`（共讀 `t-7909-1`） |
| 438 | `t-7912` | 異常胎產式>胎頭與骨盆不對稱 | 0＋0 | 已有段 | `labor-complications#cpd` |
| 438 | `t-7914` | 胎兒異常與多胞胎>水腦兒與無腦兒 | 0＋0 | 已有段 | `pediatric-neuro#hydrocephalus`、`#neural-tube-defects`（另於 `labor-complications#multiple-pregnancy` 補連回） |
| 438 | `t-7915` | 胎兒異常與多胞胎>多胞胎發育異常 | 0＋0 | 已有段 | `labor-complications#multiple-pregnancy` |
| 438 | `t-7917` | 羊水方面的問題>羊水過多症 | 0＋0 | 已有段 | `labor-complications#amniotic-fluid-volume` |
| 438 | `t-7918` | 羊水方面的問題>羊水過少 | 0＋0 | 已有段 | `labor-complications#amniotic-fluid-volume`（共讀 `t-7917-1`） |
| 438 | `t-7920` | 胎盤和臍帶異常與胎兒窘迫>胎盤病變 | 0＋0 | 概念類（已補） | `labor-complications#placental-anomalies`（副胎盤、輪狀胎盤、球拍狀胎盤、膜帆狀與前置血管、植入性胎盤） |
| 438 | `t-7921` | 胎盤和臍帶異常與胎兒窘迫>胎盤早期剝離 | 0＋0 | 已有段 | `high-risk-pregnancy#late-bleeding` |
| 438 | `t-7925` | 引產與產科手術處置>轉向術 | 0＋0 | 已有段＋概念補強 | `labor-complications#breech`（補外轉術 vs 內轉術說明；共讀 `t-7907-1`） |
| 438 | `t-7926` | 產前破水>產前破水 | 0＋0 | 已有段 | `perinatal-infections#prom-chorioamnionitis` |
| 438 | `t-7927` | 早產與過期妊娠>早產與過期妊娠 | 0＋0 | 已有段 | `labor-complications#preterm-labor`、`#post-term` |
| 439 | `t-7932` | 產後出血>席漢氏症候群 | 0＋1 | 已有段 | `postpartum-complications#sheehan` |
| 439 | `t-7935` | 產後出血>陰道血腫 | 0＋0 | 已有段 | `postpartum-complications#lacerations-hematoma`（共讀 `t-7930-1`） |
| 439 | `t-7940` | 產褥感染>會陰感染 | 0＋0 | 已有段 | `perinatal-infections#perineal-care` |
| 439 | `t-7941` | 產褥感染>腹膜炎 | 0＋0 | 概念類（已補） | `postpartum-complications#infection`（補會陰感染、骨盆腔蜂窩組織炎、產褥腹膜炎與泌尿道感染連結） |
| 439 | `t-7942` | 產褥感染>泌尿道感染 | 0＋0 | 已有段 | `urinary-tract-infection#types` |
| 439 | `t-7944` | 血栓栓塞性疾病>肺栓塞 | 0＋0 | 已有段 | `pulmonary-embolism-hypertension#pe-manifestations` |
| 439 | `t-7945` | 產後高血壓>產後高血壓 | 0＋0 | 已有段 | `postpartum-complications#postpartum-hypertension`（既有段，不須新開頁） |
| 440 | `t-7950` | 常見的婦科手術、檢查及其護理>冷凍手術 | 0＋0 | 已有段 | `benign-gynecologic-disorders#cervical-ectropion` |
| 440 | `t-7951` | 常見的婦科手術、檢查及其護理>擴張及刮除術 | 0＋0 | 已有段 | `benign-gynecologic-disorders#exams`（共讀 `t-7948-1`） |
| 440 | `t-7952` | 常見的婦科手術、檢查及其護理>婦科手術後的合併症 | 0＋0 | 概念類（已補） | `benign-gynecologic-disorders#hysterectomy`（共讀 `t-7949-1`） |
| 440 | `t-7954` | 女陰的疾病>女陰炎 | 0＋0 | 概念類（已補） | `benign-gynecologic-disorders#vulvar-benign` |
| 440 | `t-7955` | 女陰的疾病>其他女陰疾病（老年性、藥物過敏、巴氏腺炎） | 0＋0 | 概念類（已補） | `benign-gynecologic-disorders#vulvar-benign`（共讀 `t-7954-1`） |
| 440 | `t-7958` | 陰道方面的問題>陰道癌 | 0＋0 | 已有段 | `gynecologic-cancers#vaginal` |
| 440 | `t-7966` | 子宮疾病>子宮內膜癌 | 4＋0 | 已有段 | `gynecologic-cancers#endometrial` |
| 440 | `t-7975` | 月經問題>中毒性休克症候群 | 1＋0 | 已有段 | `menstrual-disorders#tss` |

## 四、知識頁補寫明細與受影響章號

| 知識頁 | 錨點 | 補寫摘要 | 受影響已放行 39 章／社區 15 章／產科既有 review 章 |
|---|---|---|---|
| `content/knowledge/disease/high-risk-pregnancy.md` | `#risk-factors` | 補胎兒生長遲滯(FGR／IUGR)定義（百分位標待核對）、對稱／不對稱型成因與監測 | 無 |
| `content/knowledge/disease/labor-complications.md` | `#breech`、`#multiple-pregnancy`、`#uterine-inversion`、`#placental-anomalies` | 補外／內轉向術區分、水腦／無腦兒分娩障礙連結、妊娠合併肌瘤與產科風險、新增 H2 `胎盤異常`（5 類常見胎盤病變） | 無（已放行與社區 0 章；產科 `429` 連帶重算升 v2） |
| `content/knowledge/disease/postpartum-complications.md` | `#infection` | 補產褥感染蔓延類型（會陰傷口、骨盆腔蜂窩組織炎、腹膜炎與產後泌尿道感染連結） | 無 |
| `content/knowledge/disease/benign-gynecologic-disorders.md` | `#hysterectomy`、`#vulvar-benign` | 補婦科手術後 6 類常見合併症；新增 H3 `女陰良性疾病`（女陰炎、老年性萎縮、接觸性／藥物過敏性、巴氏腺炎／囊腫與造袋術） | 無（已放行與社區 0 章；產科 `429` 連帶重算升 v2） |

## 五、驗收結果

| 檢查項目 | 結果 |
|---|---|
| `node scripts/build-knowledge.mjs` | 通過（434 篇、6,337 個知識點、4,676 條連結、62 個嵌入、3,209 個考題欄位、162/162 章、9,210 題一致） |
| `node scripts/chapter-skeleton.mjs 08_產科 --dry-run --report` | 通過（`08_產科 共 13 章，候選缺口 0 節`） |
| `node scripts/build-chapter-reading.mjs` | 通過（公開 39、預覽 2） |
| `node --test scripts/chapter-skeleton.test.mjs` | 通過（7/7 pass，0 fail） |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過（12-20 核帳 26 章通過、放行 39 章、未列入清單警告 **0 筆**） |
| `collect(project)` 嚴格警告檢查 | 通過（`STRICT ZERO WARNINGS`，合計 67 份 artifact：已放行 39＋社區 15＋產科 13） |
| 精選題稽核（同章去重、歸屬範圍、無重複展開） | 通過（435～440 共 260 題，0 重複、0 越界、0 重複展開） |
| `python3 scripts/source-scan.py` | 通過（`無重疊: 434`；本機無 `相關資源/` UpToDate 匯出檔，僅查形似字元） |
| `python3 scripts/normalize-punctuation.py`（4 篇修改頁） | 通過（0 個檔、0 行變動、0 個括號內含括號） |
| `npx tsc --noEmit` | 通過（0 error） |
| `pnpm lint` | 通過（0 error；既有 5 筆 warning 皆在未改動之 `scripts/e3-zero-check.mjs`、`scripts/table-merge.mjs`） |

### Muse＋Gemini 起稿清單

無（本包 46 個候選缺口均為既有段或可於既有唯一知識頁輕量補齊的概念段，無需開新頁或交 Muse＋Gemini 大篇幅起稿）。

## 六、逐行核源單（交 Neon high 複核）

以下列出本包新補寫且標「待核對」項目（#1）及本包章節引用之既有高風險數字／切點／用藥行（#2～#9），供 Neon high 一併逐行核源：

| # | 知識頁 | 錨點 | 原句／重點數值 | 目前來源／狀態 |
|---:|---|---|---|---|
| 1 | `content/knowledge/disease/high-risk-pregnancy.md` | `#risk-factors` | 胎兒生長遲滯(FGR／IUGR)：超音波預估胎兒體重低於同妊娠週數**第 10 百分位**（待核對） | **待核對**（本包新寫；需核 ACOG Practice Bulletin No. 227 直連 URL 與定義細節） |
| 2 | `content/knowledge/care/newborn-assessment.md` | `#apgar` | 出生後 1 分鐘與 5 分鐘評估；5 分鐘 < 7 分時每 5 分鐘再評直到 20 分鐘；7–10 分正常、4–6 分中度抑制、0–3 分重度抑制 | 既有引用 Apgar 1953（建議核 2025 AHA/AAP NRP 敘述與 20 分鐘追蹤規則） |
| 3 | `content/knowledge/care/newborn-care.md` | `#screening` | 台灣先天代謝異常篩檢 2026-07-01 起 **22 項**；出生滿 **48 小時**或進食滿 **24 小時**採足跟兩側血 | **待核對**（既有頁未附國健署 2026-07 擴增 22 項新聞稿直連 URL） |
| 4 | `content/knowledge/disease/postpartum-complications.md` | `#pph-definition` | 傳統定義陰道產 24 小時內 ≥ 500 mL、剖腹產 ≥ 1,000 mL；ACOG 2017 累積失血 ≥ 1,000 mL 或合併低血容徵象；tranexamic acid 1 g IV 產後 3 小時內 | 既有引用 ACOG PB 183 / WOMAN Trial（DOI 已列，建議抽核 WHO 2023 bundle 連結與劑量） |
| 5 | `content/knowledge/disease/postpartum-complications.md` | `#postpartum-hypertension` | 產後 **48 小時到 6 週**內血壓 **≥ 140/90 mmHg**（間隔 4 小時兩次）；硫酸鎂產後通常再用 **24 小時**；麥角鹼禁用 | 既有頁（建議補 ACOG PB 222 產後追蹤／MgSO₄ 24 小時依據） |
| 6 | `content/knowledge/disease/hypertension.md` | `#pregnancy` | 台灣 2022 高血壓指引急症門檻 > 170/> 110 vs 2025 AHA/ACC **≥ 160 或 ≥ 110**（15 分鐘內複測、30–60 分鐘內降壓） | 既有已附 DOI（供抽核兩者並行與 MgSO₄ 毒性監測呼吸 ≥ 12、尿量 ≥ 30 mL/h） |
| 7 | `content/knowledge/disease/hiv-aids.md` | `#vertical-transmission` | 病毒量 > 1,000 copies/mL 或未知建議擇期剖腹產；111-2 題解析新生兒 8–12 小時內 AZT 持續 6 週 | **待核對**（建議核台灣愛滋病學會《愛滋病檢驗及治療指引》第 6 章現行母嬰預防用藥劑量／療程直連 URL） |
| 8 | `content/knowledge/disease/perinatal-infections.md` | `#prenatal-screening` | GBS **35–37 週**篩檢、待產前 ≥ 4 小時 IV 青黴素；梅毒第一及第三孕期（約 32 週）、生產前 30 天完成治療；B 肝病毒量 ≥ 10⁶ IU/mL 抗病毒藥 | 既有已附國健署 URL（建議核 2026 現行 GBS 篩檢週數 35–37 週 vs ACOG 36⁰⁄₇–37⁶⁄₇ 週差異註記） |
| 9 | `content/knowledge/disease/high-risk-pregnancy.md` | `#hyperemesis` | 妊娠劇吐體重下降 > 5%；懷孕 Hb **< 11 g/dL**（第二孕期 < 10.5 g/dL）；105-2_OP_029 缺鐵性貧血 serum ferritin < 12 μg/L | **待核對**（需核 WHO／ACOG 孕期 Hb 與 ferritin 切點，並確認 `anemias#iron-deficiency` 是否並列） |
