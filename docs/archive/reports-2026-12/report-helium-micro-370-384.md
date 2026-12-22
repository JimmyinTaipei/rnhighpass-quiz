# 04_微免 全科 15 章（370～384）製作與缺口分流報告

- **製作角色**：Antigravity Helium high（主線統籌；讀寫分離／兩階段並行，同時派出 3 位 `self` subagent 平行撰寫 `370～374`、`375～379`、`380～384`）
- **分支**：`helium-micro-all`（基於 `main` `8f6ab213`）
- **範圍**：`content/chapter-reading/04_微免/` 全科 15 章（`370～384`）與 4 篇知識頁新增 4 個獨立 H2
- **保護範圍**：未修改 `approved.json`；未動到既有 134 章之任何既有 H2／H3、`#summary` 與 `sourceDigest`（**`PROTECTED CHECKED: 134, PROTECTED FAILS: 0`**；凍結後全庫 `ALL REVIEW+APPROVED CHECKED=149, FAILS=0`）

---

## 一、15 章摘要表（全科 `status: "review"` v1）

| 章號 | 章名 | revision | sourceDigest | 引用段數（含共讀） | 共讀 `sharedAt` | 精選題數 | 零題子節（非綜合） | pending | 導讀 | status |
|---:|---|---|---|---:|---:|---:|---:|---:|---|---|
| 370 | 微生物學總論與微生物控制 | `rev-370-1` | `15913217dbae1d7ad12b6109737b2d73f3af2ef0d8a9934c0295acb9039c524f` | 24 | 0 | 12 | 3 | 0 | `370/intro.md`（5 行） | `review` |
| 371 | 先天與後天免疫系統 | `rev-371-1` | `5148cac93d38ed6f7b3f6480fe5d287332033cba30e41d92dd698e145e095739` | 35 | 1 | 25 | 0 | 0 | `371/intro.md`（5 行） | `review` |
| 372 | 免疫異常與疫苗應用 | `rev-372-1` | `6ebd5fd84f681c555b4fc8beab8de221cabc51784f5bf4754ea5ebfe70061f44` | 23 | 1 | 29 | 0 | 0 | `372/intro.md`（5 行） | `review` |
| 373 | 細菌學總論與致病機制 | `rev-373-1` | `19a22fc470bafbe1c9598e237fed1e23fc05036b0d2f874e4cc890477113876c` | 13 | 1 | 13 | 1 | 0 | `373/intro.md`（4 行） | `review` |
| 374 | 革蘭氏陽性球菌 | `rev-374-1` | `f098a206efa261381d9d567c58188dc54d43a3245c7dbf961d285ebf1c8d2fe4` | 13 | 0 | 14 | 1 | 0 | `374/intro.md`（5 行） | `review` |
| 375 | 革蘭氏陽性桿菌與分枝桿菌 | `rev-375-1` | `ab599fdd3fe7231f0162829c181cc2e62c08cc4d9b3312f01654ec98dcccc26c` | 10 | 0 | 12 | 0 | 0 | `375/intro.md`（5 行） | `review` |
| 376 | 革蘭氏陰性球菌與腸內桿菌 | `rev-376-1` | `f63a9dbe2b982d1c6a4067dea2063233e82677cfb080f1b9dc0c5d2d9183902c` | 11 | 0 | 18 | 0 | 0 | `376/intro.md`（4 行） | `review` |
| 377 | 其他革蘭氏陰性桿菌與弧菌 | `rev-377-1` | `f71608bcc28a0302c84f108358486d04af53ae28e07801249eda48c1e73e84bb` | 21 | 0 | 22 | 1 | 0 | `377/intro.md`（5 行） | `review` |
| 378 | 厭氧菌 | `rev-378-1` | `4ed71a4ad268abc1a0b6ba4207fc96f7d399702b5e25b18b7af667573c8caf04` | 7 | 0 | 11 | 0 | 0 | `378/intro.md`（5 行） | `review` |
| 379 | 特殊病原菌（螺旋體、黴漿菌、立克次體、披衣菌） | `rev-379-1` | `d66481d1c715eeec9a5372a335521ee46ef6947d00cb0588b402bee88a1d9fc5` | 22 | 1 | 18 | 2 | 0 | `379/intro.md`（5 行） | `review` |
| 380 | 病毒學總論與DNA病毒 | `rev-380-1` | `aa66855e20bc4da970e4c3e04131f11c4fad294149423e762b3a238d6d7e27b2` | 25 | 1 | 25 | 0 | 0 | `380/intro.md`（5 行） | `review` |
| 381 | RNA病毒 | `rev-381-1` | `73abc235cbf4663dfe6e9f517a07980a9644eedb9a3b5cbce6f3bc76f648c4ce` | 28 | 0 | 26 | 2 | 0 | `381/intro.md`（5 行） | `review` |
| 382 | 肝炎病毒、反轉錄病毒與變性蛋白質 | `rev-382-1` | `7c97d7d38816323f699f43c13ff256287f2417aafc2274ae2063d9405cf64703` | 22 | 1 | 22 | 0 | 0 | `382/intro.md`（5 行） | `review` |
| 383 | 真菌學 | `rev-383-1` | `5b92fdbe7dd02d2d5e2143a4f021385fa84c78bc0d0d2e2a16d65d2c4facdbd0` | 15 | 2 | 23 | 0 | 0 | `383/intro.md`（5 行） | `review` |
| 384 | 寄生蟲學 | `rev-384-1` | `9dbaca6f1b41bad7033cc624cb4bd7260383d2be3bcb2bb78aa6127474f731ac` | 25 | 0 | 19 | 0 | 0 | `384/intro.md`（5 行） | `review` |
| **合計** | **15 章** | — | — | **294** | **8** | **289** | **10** | **0** | **15 份（4～5 行）** | **`review`** |

- 所有父 H2 皆設 `items: []`、`practiceIds: []`；`綜合題型` 父子節設為 `practice-only`
- 全部 `includeChildren` 設為 `false`，並已解除骨架原本的 7 筆子樹重疊警告
- 未填 `reviewedBy`、`reviewedAt`
- 全科 `dupPrac = 0`（同章精選題零重複）、`dupSrc = 0`（未標 `sharedAt` 之同章來源零重複）、`pending = 0`、空區塊 `0`、`zeroLeaf = 0`
- 29 個候選缺口分流結果：**28 節已有段直連、1 節概念補寫**；另於逐節審讀時額外盤點補齊 **3 個獨立新 H2**（合計新增 **4 個獨立 H2**），**0 節需另開 Muse＋Gemini 起稿**

---

## 二、29 個候選缺口與額外缺口分流總表（全科歸零）

### Ch01–Ch05（`370～374`，原候選缺口 14 節：全數已有段直連；另補 1 個考點新 H2）

| 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---|---:|---|---|
| 370 | `t-7099` | 細菌之構造與生理>細菌之營養、代謝與生長曲線 | 0＋0 | 已有段 | `microbial-pathogenesis#growth` |
| 370 | `t-7100` | 細菌之構造與生理>細菌之遺傳與遺傳工程 | 0＋0 | 已有段 | `microbial-pathogenesis#gene-transfer` |
| 370 | `t-7102` | 滅菌、消毒與化學治療>化學治療劑之作用原理與抗藥性 | 2＋0 | 已有段 | `antibiotics-overview#mechanism`、`#resistance-mechanisms`、`#prevent-resistance` |
| 370 | `t-7103` | 醫療照護相關感染與感染管制>感染管制原則與泌尿道、傷口感染防治 | 1＋0 | 已有段 | `infection-control#bundles`、`antibiotics-overview#culture-first` |
| 370 | `t-7104` | 醫療照護相關感染與感染管制>院內感染與醫療照護相關感染 | 2＋0 | 已有段 | `infection-control#hai`、`#hand-hygiene` |
| 370 | `t-7106` | 寄生物與宿主之關係>特殊感染性病原（普利昂蛋白疾病） | 0＋1 | 已有段 | `prions#prion`、`#diseases` |
| 370 | `t-7107` | 寄生物與宿主之關係>傳染病之發生與傳播 | 0＋0 | 已有段 | `infection-control#chain-of-infection`、`microbial-pathogenesis#infection-stages` |
| 371 | `t-7115` | 血清學與血型系統>血清學反應原理 | 0＋1 | 已有段 | `immunoglobulins-hla#serology`、`#transplant-matching` |
| 372 | `t-7122` | 免疫缺陷疾病>原發性免疫缺乏症 | 1＋2 | 已有段 | `primary-immunodeficiency#comparison` |
| 372 | `t-7124` | 移植免疫與腫瘤免疫>腫瘤免疫監督機轉 | 1＋0 | 已有段 | `neoplasia#tumor-immunity` |
| 372 | `t-7126` | 移植免疫與腫瘤免疫>移植體對抗宿主疾病與免疫抑制劑 | 1＋1 | 已有段 | `stem-cell-transplant#gvhd`、`immunosuppressants#classes` |
| 373 | `t-7130` | 細菌致病機制總論>抗生素作用機轉與抗藥性 | 2＋0 | 已有段 | `antibiotics-overview#mechanism`、`#resistance-mechanisms` |
| 373 | `t-7136` | 毒素相關疾病舉隅>內毒素相關感染（敗血症、泌尿道感染） | 0＋0 | 已有段 | `sepsis#mechanism`、`urinary-tract-infection#causes` |
| 374 | `t-7139` | 葡萄球菌屬>表皮葡萄球菌與凝固酶陰性葡萄球菌 | 0＋0 | 已有段 | `gram-positive-bacteria#coagulase-negative-staphylococci` |
| 371 | `t-7111` | 先天性免疫系統>發炎反應、吞噬作用與補體系統（額外盤點） | — | 概念＋數字補寫 | 新增 `complement-system#heat-inactivation`（覆蓋兩題 56℃ 30 分鐘補體熱去活化） |

### Ch06–Ch10（`375～379`，原候選缺口 6 節：全數已有段直連；另補 2 個標題缺口新 H2）

| 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---|---:|---|---|
| 375 | `t-7146` | 分枝桿菌屬>痲瘋桿菌與漢生病（痲瘋） | 1＋1 | 已有段 | `gram-positive-bacteria#mycobacterium-leprae` |
| 377 | `t-7158` | 綠膿桿菌>綠膿桿菌與院內感染、燒傷感染 | 0＋2 | 已有段 | `gram-negative-bacteria#pseudomonas-aeruginosa`、`infection-control#hai` |
| 377 | `t-7166` | 人畜共通革蘭氏陰性桿菌>鼠疫桿菌屬（耶耳辛氏桿菌屬） | 0＋0 | 已有段 | `gram-negative-bacteria#yersinia-pestis` |
| 378 | `t-7176` | 其他厭氧菌>痤瘡丙酸桿菌與痤瘡、慢性鼻竇炎 | 0＋1 | 已有段 | `anaerobes#cutibacterium-acnes`、`pediatric-respiratory-infections#sinusitis` |
| 379 | `t-7180` | 螺旋體>鉤端螺旋體屬 | 0＋0 | 已有段 | `atypical-bacteria#leptospira` |
| 379 | `t-7185` | 立克次體屬>斑疹傷寒群（流行性、地方性斑疹傷寒） | 0＋0 | 已有段 | `atypical-bacteria#rickettsia-typhi`、`#rickettsia-prowazekii` |
| 377 | `t-7167` | 其他革蘭氏陰性致病菌>紅斑丹毒絲菌與類桿菌屬（額外盤點） | 2＋0 | 概念補寫 | 既有 `rat-bite-fever`、`bartonella-henselae`、`anaerobes#bacteroides-fragilis`；新增 `gram-positive-bacteria#erysipelothrix-rhusiopathiae` |
| 379 | `t-7182` | 黴漿菌與L型細菌>其他黴漿菌與L型細菌（額外盤點） | 2＋0 | 概念補寫 | 既有 `glycopeptides#mechanism`、`mycoplasma-pneumoniae`（共讀）；新增 `atypical-bacteria#other-mycoplasma-l-form` |

### Ch11–Ch15（`380～384`，原候選缺口 9 節：8 節已有段直連、1 節概念補寫）

| 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---|---:|---|---|
| 380 | `t-7196` | 疱疹病毒>巨細胞病毒與先天性感染（TORCH症候群） | 1＋1 | 已有段 | `herpesviruses#cytomegalovirus`、`perinatal-infections#torch` |
| 381 | `t-7202` | 正黏液病毒與副黏液病毒>副流行性感冒病毒、腮腺炎病毒與麻疹病毒 | 2＋1 | 已有段 | `rna-viruses#parainfluenza-virus`、`childhood-infectious-diseases#mumps-virus`、`#measles-virus` |
| 381 | `t-7203` | 正黏液病毒與副黏液病毒>呼吸道融合病毒 | 0＋2 | 已有段 | `rna-viruses#respiratory-syncytial-virus`、`antivirals#anti-rsv` |
| 381 | `t-7205` | 德國麻疹病毒與冠狀病毒>冠狀病毒（含SARS） | 0＋0 | 已有段 | `respiratory-viral-infections#sars-cov`、`#mers-cov`、`#sars-cov-2` |
| 381 | `t-7207` | 小RNA病毒>小兒麻痺病毒 | 1＋0 | 已有段 | `rna-viruses#poliovirus` |
| 381 | `t-7208` | 小RNA病毒>鼻病毒 | 0＋0 | 概念補寫 | `respiratory-viral-infections#common-cold`；新增 `rna-viruses#rhinovirus` |
| 382 | `t-7217` | 肝炎病毒>C型肝炎病毒 | 2＋0 | 已有段 | `viral-hepatitis#hepatitis-c-virus`、`antivirals#anti-hcv` |
| 382 | `t-7219` | 反轉錄病毒>腫瘤病毒與反轉錄病毒致癌機轉 | 2＋3 | 已有段 | `neoplasia#biological`、`rna-viruses#human-t-lymphotropic-virus` |
| 384 | `t-7237` | 醫用昆蟲學>病媒節肢動物（蚊、蜱、蝨、蚤） | 1＋3 | 已有段 | `helminths-ectoparasites#arthropod-vectors`、`#pediculus`、`atypical-bacteria#orientia-tsutsugamushi` |

### 骨架誤配與題庫品質備註

- **已修正之骨架誤配**：`381` `t-7210`（狂犬病）原誤引 `htlv` → 改 `rabies-virus`、`rabies-pep`；`381` `t-7212`（漢他與出血熱）原誤引 `japanese-encephalitis-virus` → 改 `hantavirus`、`ebola-virus`；`382` `t-7215`（A/E 肝）原誤引 `hepatitis-d-virus` → 改 `hepatitis-a-virus`、`hepatitis-e-virus`；`382` `t-7216`（B/D 肝）改 `primary`；`383`（Ch14 雖列 0 缺口）已補齊念珠菌與雙相型真菌等 3 處；`384` 已補齊腸道／血液原蟲、8 個線蟲子節與吸蟲／絛蟲段落
- **分類提醒**：`04_微免` Ch08 題庫將「紅斑丹毒絲菌」置於「其他革蘭氏陰性致病菌」下，實為**革蘭氏陽性**桿菌，知識頁主檔已正確歸於 `gram-positive-bacteria.md` 並在內文註明
- **未納入 `practiceIds` 之題目**：附圖題（`114-2_BM_024`、`107-2_BM_065`、`114-1_BM_041`、`108-1_BM_035`、`107-2_BM_070`、`107-2_BM_022`、`109-2_BM_075`）、雙答案題（`115-3_BM_050`、`106-1_BM_073`）、疑似誤歸／鑑別度偏低題（`108-2_MS_012`、`106-2_makeup_BM_071`）
- **低優先細項備註**：`370` `t-7099`（零題）暫未展開營養類型分類、`t-7100`（零題）暫未展開遺傳工程細節；`380` `106-2_BM_079` 與 `381` `106-2_makeup_BM_078` 之細項目前在對應知識頁 `#summary`／`#exam-points` 而非正文

---

## 三、知識頁補寫明細（4 篇、共 4 個獨立新 H2）

| 知識頁 | 插入位置 | 新增 H2 錨點 | 涵蓋範圍 |
|---|---|---|---|
| `content/knowledge/physiology/complement-system.md` | `## 綜合考題 {#questions}` 前 | `#heat-inactivation` | 補體對熱敏感（56℃ 加熱 30 分鐘去活化）、抗體相對耐熱與檢體保存原則 |
| `content/knowledge/pathogen/gram-positive-bacteria.md` | `## 綜合考題 {#questions}` 前 | `#erysipelothrix-rhusiopathiae` | 紅斑丹毒絲菌分類注意、職業暴露、類丹毒／心內膜炎與首選 penicillin、天生抗 vancomycin |
| `content/knowledge/pathogen/atypical-bacteria.md` | `## 綜合考題 {#questions}` 前 | `#other-mycoplasma-l-form` | 生殖道／人型黴漿菌、解尿尿漿菌與 L 型細菌比較表（含無細胞壁與天然抗藥性） |
| `content/knowledge/pathogen/rna-viruses.md` | `## 綜合考題 {#questions}` 前 | `#rhinovirus` | 鼻病毒特徵與腸道腸病毒比較表（耐酸性、最適溫度、受體、血清型） |

主線合併前已逐一核對 8 處跨頁 `[[...]]` 連結與 1 處頁內 `#test-types` 連結，全數存在無缺錨。

---

## 四、逐行核源單（共 15 列，供後續權威來源抽核）

| # | 目標頁 | 錨點 | 原句 | 建議核對來源／狀態 |
|---:|---|---|---|---|
| 1 | `complement-system.md` | `#heat-inactivation` | 實驗室標準補體去活化條件為 56℃ 加熱 30 分鐘，可使補體失去溶血與殺菌活性 | 待核對（CDC／WHO 血清學試驗手冊或臨床檢驗指引） |
| 2 | `complement-system.md` | `#heat-inactivation` | 抗體較耐熱，56℃ 加熱 30 分鐘一般不會破壞抗體活性 | 待核對（同上，留意特定 IgE 亞型穩定性） |
| 3 | `gram-positive-bacteria.md` | `#erysipelothrix-rhusiopathiae` | 分類注意：題庫章節雖將本菌列於革蘭氏陰性致病菌小節下，實為革蘭氏陽性、不產芽孢、兼性厭氧的細長桿菌 | https://www.ncbi.nlm.nih.gov/books/NBK557678/ （待核對直連網址） |
| 4 | `gram-positive-bacteria.md` | `#erysipelothrix-rhusiopathiae` | 人畜共通病原，常見於豬、家禽與魚類；人類多經職業接觸由皮膚小傷口進入感染 | https://dermnetnz.org/topics/erysipeloid （待核對直連網址） |
| 5 | `gram-positive-bacteria.md` | `#erysipelothrix-rhusiopathiae` | 侵襲性／全身性感染可引起菌血症並併發感染性心內膜炎（常侵犯主動脈瓣） | 待核對直連網址（nih.gov / pcds.org.uk） |
| 6 | `gram-positive-bacteria.md` | `#erysipelothrix-rhusiopathiae` | 首選藥物為青黴素；天生對 vancomycin 具抗藥性；青黴素過敏者可依藥敏結果改用 cephalosporin、ciprofloxacin 或 clindamycin | 待核對直連網址（nih.gov / DermNet NZ） |
| 7 | `atypical-bacteria.md` | `#other-mycoplasma-l-form` | 生殖道黴漿菌(*Mycoplasma genitalium*)：引起男性非淋菌性尿道炎、女性子宮頸炎與骨盆腔炎；依抗藥性評估選用 doxycycline、azithromycin 或 moxifloxacin | https://www.cdc.gov/std/treatment-guidelines/mycoplasmagenitalium.htm （待核對現行轉址） |
| 8 | `atypical-bacteria.md` | `#other-mycoplasma-l-form` | 人型黴漿菌(*Mycoplasma hominis*)：對巨環類多具抗藥性 | 待核對個別藥物感受性 |
| 9 | `atypical-bacteria.md` | `#other-mycoplasma-l-form` | 解尿尿漿菌(*Ureaplasma urealyticum*)：具尿素酶、無細胞壁故對 vancomycin 與 β-lactam 天生抗藥 | 站內 `glycopeptides#mechanism`；待補權威外部網址 |
| 10 | `atypical-bacteria.md` | `#other-mycoplasma-l-form` | L 型細菌：原本具有細胞壁的細菌經抗生素或溶菌酶誘導後失去或缺乏完整細胞壁，條件許可時可回復 | 基礎微生物學概念，無需數字核源 |
| 11 | `rna-viruses.md` | `#rhinovirus` | **不耐酸**（胃酸 pH < 3 易失活），故多局限於上呼吸道 | 待核對（NCBI Bookshelf / StatPearls *Rhinovirus*） |
| 12 | `rna-viruses.md` | `#rhinovirus` | 約 **33–35℃**（接近鼻腔溫度） | 待核對（NCBI Bookshelf / StatPearls） |
| 13 | `rna-viruses.md` | `#rhinovirus` | 接近體溫 **37℃** | 待核對（與上列同來源） |
| 14 | `rna-viruses.md` | `#rhinovirus` | 多數血清型（約 90%）結合 **ICAM-1** | 待核對（NCBI Bookshelf / StatPearls *Rhinovirus*） |
| 15 | `rna-viruses.md` | `#rhinovirus` | 傳統血清型逾 **100 種**（現行 A、B、C 三種共逾 160 型） | 待核對（ICTV / NCBI PMC） |

---

## 五、Muse＋Gemini 起稿清單

無（29 個候選缺口與 3 個額外盤點缺口全數歸零）

---

## 六、驗證結果

- `python3 scripts/normalize-punctuation.py`（4 篇修改知識頁）：`0 個檔、0 行有變動`
- `node scripts/build-knowledge.mjs`：434 篇、6409 個知識點（+4）、4757 條連結（+9）、62 個嵌入、3211 個考題欄位、660/660 H2、162/162 章涵蓋、9210 題一致
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 UpToDate 匯出檔，僅檢查形似字元）
- 凍結前嚴格 `collect(project)`：`COLLECT TOTAL: 149, WARNINGS: 0`、`PROTECTED CHECKED: 134, PROTECTED FAILS: 0`、`370～384` 全數 `pending=0`、`zeroLeaf=0`、`artEmpty=0`、`compEmpty=0`、`dupPrac=0`、`dupSrc=0`
- `node scripts/build-chapter-reading.mjs`：公開 67、預覽 2
- `node scripts/chapter-skeleton.mjs 04_微免 --dry-run --report`：`04_微免 共 15 章，候選缺口 0 節`
- `node --test scripts/chapter-skeleton.test.mjs`：**7/7 通過**（0 失敗）
- `node scripts/check-chapter-reading.mjs --baseline`：**通過**（12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過；放行 67 章，未列入清單警告 0 筆）
- `npx tsc --noEmit`：**0 錯誤**
- `npm run lint`：**0 錯誤**（本機無 `pnpm` 指令，改跑 `npm run lint`；5 個既有警告位於未異動之 `scripts/e3-zero-check.mjs` 與 `scripts/table-merge.mjs`）
- 凍結後最終覆核：`FINAL STRICT collect OK: total=149, warnings=0, ALL REVIEW+APPROVED CHECKED=149, FAILS=0`
