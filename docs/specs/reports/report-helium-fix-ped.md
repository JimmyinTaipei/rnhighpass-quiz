# 09_兒科全量審查修正報告（Helium）

- 分支：`helium-fix-ped`（自 `main` `7bb333a1` 切出）
- 依據：網頁版 Gemini Pro 完成之 4 份審查結果
  - `結果-09_兒科-01a-精選題對齊.md`（17 題退回）
  - `結果-09_兒科-01b-精選題對齊.md`（29 題退回＋`455` `t-8129` `111-2_OP_056` 完整詳解核對）
  - `結果-09_兒科-01c-精選題對齊.md`（23 題退回）
  - `結果-09_兒科-02-內容與核源.md`（6 項內容問題＋27 筆逐行核源結果）
- 核心守則：無課本出處、用台灣慣用詞、**不更動任何已放行 67 章之引用段落與 H2 序號**（實測 67/67 已放行章節 **0 筆 hash 異動**）、**不直接修改題庫**（詳解有誤／矛盾之題目全數先移出精選題並交 A 處理）。

---

## 一、知識頁修訂與核源補齊明細

### 已修訂並重建之知識頁（共 17 篇）

| 知識頁 | 修訂錨點 | 修正摘要與權威直連網址 |
|---|---|---|
| `care/pediatric-nursing-foundations.md` | `#nurse-roles` | 補明照護對象涵蓋新生兒至青少年（未滿 18 歲），不限 12 歲以下或身體健康，涵蓋身心社會全面健康（解決 `441` `t-7980` `106-2_OP_041`） |
| | `#definition` | 補註兒童未滿 12 歲、少年 12 歲以上未滿 18 歲（<https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0050001>） |
| | `#health-trends` | 標明 `2023 年死因統計分析`，移除待核對，補社家署專區網址（<https://crc.sfaa.gov.tw/Statistics/Detail/11>） |
| | `#healthcare-system` | 註記行政院 113/09/10 同意第二期計畫，移除待核對，補官方專頁與核定本網址（<https://dep.mohw.gov.tw/DOMA/cp-5176-69357-106.html>、<https://www.mohw.gov.tw/dl-92098-963964ac-ff2b-41ff-9648-db5a58f1df1d.html>） |
| `care/child-growth-development.md` | `#head-proportions` | 修正 `01a` 備註：出生時頭約占身長 1/4，2 歲約占 1/5 |
| | `#systems` | 消化欄補入吸吮／吞嚥反射、3–4 個月轉自主吞嚥、下食道括約肌較鬆弛易溢奶、4 個月自發性吸吮反射消失 |
| | `#sleep-cycle` | 移除 50–60 分鐘與 0–3 個月「待核對」；補 PMC9602694（<https://pmc.ncbi.nlm.nih.gov/articles/PMC9602694/>）、NSF 2015（<https://pubmed.ncbi.nlm.nih.gov/29073412/>）與 AASM 2016 PubMed 連結（<https://pubmed.ncbi.nlm.nih.gov/27250809/>），各列加註「每 24 小時，含白天小睡」 |
| | `#infant-nutrition` | 補 AAP 2022（<https://pubmed.ncbi.nlm.nih.gov/35921640/>）、CDC 嬰幼兒飲食禁忌（<https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html>）、AAP 2017 果汁 PubMed（<https://pubmed.ncbi.nlm.nih.gov/28562300/>）、NCBI NBK560758（<https://www.ncbi.nlm.nih.gov/books/NBK560758/>）及急性腹瀉不常規半奶之呼應註記 |
| | `#toddler-school-nutrition` | **修正年齡下限 `6–17 歲` → `5–17 歲`**，移除待核對，補國健署與 WHO 網址（<https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=127&pid=8157>、<https://www.who.int/europe/news-room/fact-sheets/item/physical-activity>） |
| | `#obesity-prevention`（新增 H3） | 因 `maternal-child-health#obesity` 受已放行 `478` 鎖定，改於此新增兒童肥胖預防與體位管理（純母乳 6 個月、每日 ≥ 60 分活動、螢幕 < 2 小時、全穀雜糧、每月減重 ≤ 0.5 kg、青少年預後）供 `442` `t-7999` 唯讀引用 |
| `disease/neonatal-disorders.md` | `#transport` | 移除待核對，補 S.T.A.B.L.E. 官方網址（<https://stableprogram.org/>） |
| `procedure/pulse-blood-pressure.md` | `#pediatric-vital-signs` | 移除待核對，補 1 歲以下嬰兒下肢血壓註記與 AAP 2017／PMC10070858 網址（<https://pubmed.ncbi.nlm.nih.gov/28827377/>、<https://pmc.ncbi.nlm.nih.gov/articles/PMC10070858/>） |
| `care/end-of-life-care.md` | `#death-concept` | 微調 Kane 1979 階段敘述（7–8 歲掌握核心、10–12 歲趨近成人），補 PMC11122897（<https://pmc.ncbi.nlm.nih.gov/articles/PMC11122897/>） |
| | `#dying-child-care` | **依《安寧緩和醫療條例》第 7 條修正 DNR 敘述**：文書名稱為「**意願書**」（非同意書），未成年人簽署應得法定代理人同意；無法表達意願時由法定代理人簽署意願書；無「滿 7 歲須自行簽署」規定（<https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020066>） |
| `disease/pediatric-gi.md` | `#constipation` | 補 ESPGHAN/NASPGHAN 2014 延遲解胎便警訊切點 `> 48 小時` 與 PEG 3350 第一線首選（<https://pubmed.ncbi.nlm.nih.gov/24345831/>、<https://pmc.ncbi.nlm.nih.gov/articles/PMC10011959/>、<https://pmc.ncbi.nlm.nih.gov/articles/PMC4768242/>） |
| | `#infant-physiology` | 補入約 3–4 個月大由反射逐漸轉為自主控制吞嚥 |
| | `#tef` | 釐清術後安撫奶嘴雙說（部分原則允許非營養性吸吮減少哭鬧，亦有教材主張暫免奶嘴以防吞氣），解決 `451` `t-8088` `106-2_OP_075` 衝突 |
| | `#imperforate-anus` | 補入術後俯臥抬臀或側臥（避免平躺壓迫傷口）、禁止量肛溫、傷口清潔乾燥（解決 `451` `t-8090` `115-3_OP_034`） |
| `disease/pediatric-genitourinary.md` | `#embryology` | 補妊娠第 26 週起睪丸下降註記與 NCBI Bookshelf 兩筆網址（<https://www.ncbi.nlm.nih.gov/books/NBK559309/>、<https://www.ncbi.nlm.nih.gov/books/NBK557763/>） |
| `disease/skin-diseases.md` | `#seborrheic-dermatitis` | **移除待核對**，**「低效價外用類固醇」改為「弱效外用類固醇」**，補 NCBI Bookshelf NBK305403（<https://www.ncbi.nlm.nih.gov/books/NBK305403/>） |
| `disease/autoimmune-diseases.md` | `#iga-vasculitis` | **「可觸摸的紫斑」改「可觸性紫斑(palpable purpura)」、「腎臟受累程度」改「腎臟侵犯程度」**，移除待核對並補歐洲 SHARE 2019 **至少追蹤 6 個月**（<https://pubmed.ncbi.nlm.nih.gov/30879080/>） |
| `disease/pediatric-cancers.md` | `#epidemiology` | **依衛福部《114 年死因統計結果分析》修正 1–14 歲癌症居死因首位**，移除待核對並補官方 PDF 網址（<https://www.mohw.gov.tw/dl-100895-54a44151-2be8-48d7-a1b7-6914bb0ad75d.html>）；癌別順位加註「（兒癌常見順位，白血病居首、腦瘤為最常見實體腫瘤）」 |
| `disease/asthma.md` | `#pef` | 補 PEFR 日變異度計算公式與國內教科書 60%／80% 切點註記（解決 `448` `t-8062` `115-3_OP_038`） |
| `care/cancer-treatment-toxicities.md` | `#infection-prevention` | 明列「禁止量肛溫、使用肛門塞劑及灌腸，以免損傷直腸黏膜引發出血或菌血症」 |
| `disease/single-gene-disorders.md` | `#sickle-cell` | 補註「體染色體隱性遺傳(AR)」（解決 `450` `t-8081` `106-2_makeup_OP_067`） |
| `disease/chronic-kidney-disease.md` | `#pediatric` | 補兒童腹膜透析原則（不特別限制蛋白質、每次注入 30–50 mL/kg、導管出口消毒防腹膜炎；解決 `452` `t-8100` `112-1_OP_075`） |
| `care/chronically-ill-children.md` | `#trends` | 補入「分次、漸進提供資訊（避免一次給予過多造成負荷）」（解決 `455` `t-8127` `112-1_OP_056`） |
| `care/emergency-nursing.md` | `#hypothermia` | 補入「意識改變或知覺遲鈍者禁止經口餵食熱飲或熱湯，以防嗆咳及吸入性肺炎」 |
| `care/pain-management.md` | `#who-principles` | 展開 WHO 依階梯原則，明列可合併不同作用機轉之止痛劑與輔助藥物（解決 `458` `t-8158` `105-2_OP_067`） |

### 為保護已放行 67 章而未改動之知識段（重要）

以下知識段因被已放行章節直接或遞移嵌入引用，為確保 67 章 hash 零異動，本次**維持原文未動**，並改以換題／移出精選／新增獨立小節處理：

- `pathogen/herpesviruses.md#herpes-simplex-virus`：被已放行 **`08_產科/440`** 經由 `sexually-transmitted-infections#herpes-warts` 遞移嵌入（改換 `447` `t-8047` 移出 `105-2_OP_058`）。
- `disease/childhood-infectious-diseases.md#enterovirus-care`：屬 `#enteroviruses` 子節，會牽動已放行 **`11_社區/483`、`485`**（改於 `447` `t-8046` 將 `111-2_OP_069` 換為 `106-1_OP_056`）。
- `care/pediatric-injuries.md#summary` 與 `#risk-factors`：`#summary` 受 `intro.md` 錨點字串引用、`#risk-factors` 屬 `#prevention` 子節會牽動已放行 **`11_社區/474`**（改於 `456` `t-8131` 移出 `106-2_OP_042`）。
- `care/maternal-child-health.md#obesity`：已放行 **`11_社區/478`** 鎖定（改於 `child-growth-development#obesity-prevention` 新增並唯讀補連）。
- `procedure/airway-clearance.md#postural-drainage` / `#suction-steps`：已放行 **`fundamentals/394`** 鎖定（改唯讀補連 `#chest-physiotherapy` 並換題）。
- `care/transfusion-reactions.md#during`：已放行 **`fundamentals/398`** 鎖定（改於 `450` `t-8073` 移出 `105-1_OP_068`）。
- `care/child-adolescent-mental-health.md#youth-depression`：已放行 **`10_精神/470`** 鎖定，且實為 `![[depressive-disorder#youth]]` 嵌入並非空白（改於 `457` `t-8142` 直接唯讀補連 `depressive-disorder#youth`）。
- `physiology/newborn-adaptation.md#liver-jaundice`：已放行 **`08_產科/436`** 鎖定（改於 `443` `t-8011` 唯讀補連 `neonatal-disorders#jaundice-types`）。

---

## 二、兒科章節稿逐章摘要（`441`–`458`，全部 `v1 → v2`）

| 章號 | 版本 | Revision | 新 `sourceDigest` | 精選題數（前→後） | 知識引用數（前→後） |
|---|---|---|---|---|---|
| 441 | v1→v2 | `rev-441-2` | `d9f3eaa9ea74` | 8 → 7 | 8 → 8 |
| 442 | v1→v2 | `rev-442-2` | `6bce31bf3212` | 37 → 36 | 25 → 27 |
| 443 | v1→v2 | `rev-443-2` | `eb02c3d698b9` | 26 → 25 | 35 → 37 |
| 444 | v1→v2 | `rev-444-2` | `1708dcd88bb4` | 20 → 20 | 29 → 29 |
| 445 | v1→v2 | `rev-445-2` | `067a65370624` | 24 → 22 | 20 → 20 |
| 446 | v1→v2 | `rev-446-2` | `7a40c9a1535f` | 18 → 18 | 11 → 11 |
| 447 | v1→v2 | `rev-447-2` | `c5b2042afff5` | 18 → 17 | 33 → 33 |
| 448 | v1→v2 | `rev-448-2` | `40f49399eda0` | 29 → 29 | 32 → 33 |
| 449 | v1→v2 | `rev-449-2` | `b602fc800c27` | 21 → 19 | 22 → 23 |
| 450 | v1→v2 | `rev-450-2` | `b3cf2f85df24` | 23 → 20 | 24 → 26 |
| 451 | v1→v2 | `rev-451-2` | `1731cab3a169` | 23 → 21 | 28 → 28 |
| 452 | v1→v2 | `rev-452-2` | `a51f157b8056` | 12 → 12 | 19 → 20 |
| 453 | v1→v2 | `rev-453-2` | `e5a44e4376f0` | 18 → 17 | 21 → 22 |
| 454 | v1→v2 | `rev-454-2` | `2a8b3a51eda9` | 17 → 16 | 37 → 37 |
| 455 | v1→v2 | `rev-455-2` | `e143b262c44f` | 18 → 17 | 19 → 19 |
| 456 | v1→v2 | `rev-456-2` | `727d91858972` | 23 → 21 | 27 → 31 |
| 457 | v1→v2 | `rev-457-2` | `babb29c8abfd` | 19 → 18 | 27 → 31 |
| 458 | v1→v2 | `rev-458-2` | `ffe9632b587a` | 19 → 17 | 21 → 26 |

> `444` 雖 20 題全過，但因引用之 `neonatal-disorders#transport` 已補核源網址，連動更新 `sourceDigest` 並升版為 `v2` / `rev-444-2`。
> `455` `t-8129` 之 `111-2_OP_056` 已直接核對 `public/content-data/papers/111-2_OP.json` 完整詳解，確認為 Erikson 幼兒期（1–3 歲）「自主獨立 vs 羞恥懷疑」，與 `chronically-ill-children#developmental-impact` 正確對應，保留於精選題。

### 主要精選題異動與唯讀補連摘要

- **441**：`t-7979` `105-1_OP_046` → `112-3_OP_028`；`t-7982` 移出 `108-2_OP_054`；`t-7980` 保留（已補 `#nurse-roles`）。
- **442**：`t-7989` 移出 `106-2_OP_073`；`t-7998` 補連 `intellectual-disability#early-intervention`；`t-7999` 補連 `child-growth-development#obesity-prevention`。
- **443**：`t-8005` 移出 `113-2_OP_038`；`t-8009` 補連 `perinatal-infections#group-b-streptococcus`；`t-8011` 補連 `neonatal-disorders#jaundice-types`。
- **445**：`t-8026` 移出 `111-1_OP_050`、`112-3_OP_031`；`t-8031` `112-2_OP_045` → `107-2_OP_060`。
- **446**：`t-8033` `111-1_OP_056` → `114-1_OP_035`。
- **447**：`t-8046` `111-2_OP_069` → `106-1_OP_056`；`t-8047` 移出 `105-2_OP_058`（註：同節 `112-1_OP_060` 含附圖，編譯器排除）；`t-8048` `113-2_OP_037` → `113-1_OP_037`。
- **448**：`t-8054` 補連 `airway-clearance#chest-physiotherapy`，將 `107-2_OP_044`、`109-1_OP_070`、`113-2_OP_038` 換為 `105-2_OP_065`、`105-1_OP_059`、`106-1_OP_061`；`t-8055` `113-3_OP_038` → `109-2_OP_061`；`t-8059` `111-2_OP_063` → `108-2_OP_070`；`t-8062` 保留（已補 `#pef` 公式）。
- **449**：`t-8067` 補連 `congenital-heart-disease#explaining`，`107-1_OP_072` → `107-2_OP_073`；`t-8068` `105-1_OP_064` → `106-1_OP_063`；`t-8069` 移出 `110-2_OP_066`；`t-8071` `110-2_OP_064` → `106-2_OP_063`、移出 `114-1_OP_040`。
- **450**：`t-8072` 補連 `anc#reference-and-formula`、`anc#grading`；`t-8073` 移出 `105-1_OP_068`；`t-8076` 移出 `111-1_OP_067`；`t-8080` 移出 `109-2_OP_068`（`01c` 另標為 Neon 錯）；`t-8081` 保留（已補 `#sickle-cell` AR）。
- **451**：`t-8082` 移出 `106-2_OP_073`；`t-8084` 移出 `113-1_OP_047`；`t-8088`、`t-8090` 保留（已修 `#tef`、`#imperforate-anus`）。
- **452**：`t-8095` 補連 `urologic-diagnostic-procedures#comparison`；`t-8100` 保留（已補 `#pediatric` 腹膜透析）。
- **453**：`t-8102` 補連 `neuro-assessment#cerebellum-meninges`，`114-1_OP_050` → `112-1_OP_077`；`t-8107` 移出 `107-2_OP_079`。
- **454**：`t-8119` 移出越界題 `107-2_OP_064`（膿皰病）。
- **455**：`t-8125` 移出 `112-1_OP_070`；`t-8127` 保留（已補 `#trends`）；`t-8129` `111-2_OP_056` 核對通過保留。
- **456**：`t-8131` 移出 `106-2_OP_042`；`t-8132` `115-2_OP_027` → `105-2_OP_043`；`t-8133` 補連 `burns#tbsa`、`burns#resuscitation`；`t-8134` `105-2_OP_042` → `110-2_OP_042`、移出 `106-1_OP_044`；`t-8137` `110-2_OP_041`、`115-3_OP_027` → `105-1_OP_041`、`108-1_OP_055`；`t-8140` 轉 `primary` 並補連 `family-violence#child-abuse-nursing`、`family-violence#mandatory-reporting`。
- **457**：`t-8142` 補連 `depressive-disorder#youth`（使匯出包不再受 `k-embed` 未展開影響）；`t-8143` 移出 `112-2_PC_030`；`t-8150` 轉 `primary` 並補連 `child-adolescent-mental-health#principles`、`child-adolescent-mental-health#chronic-illness`、`chronically-ill-children#developmental-impact`。
- **458**：`t-8151` 補連 `anc#reference-and-formula`、`anc#grading`、移出 `111-2_OP_071`；`t-8152` 移出 `112-2_OP_070`；`t-8155` 補連 `leukemia#types`、`leukemia#diagnosis`、`leukemia#prognosis`；`t-8158` `109-2_OP_068` → `105-2_OP_068`。

---

## 三、受影響他科章號（需 A 重算摘要）

- **已放行 67 章**：**0 章受影響**（全數 hash 零異動）。
- **未放行（`review`）他科章號（共 11 章）**：因連動引用本次修訂之知識段，`check-chapter-reading.mjs` 提示下列章號 `sourceDigest` 需由 A 重算升版（本次不擅改他科章節稿）：

| 章號 | 科目 | 新預期 `sourceDigest` | 受影響知識錨點 |
|---|---|---|---|
| `331` | `01_生解` | `3a420599cb0bdd14813e42eee93b9d60dd788e8c827800ec5cba38b8c9c079bc` | `cancer-treatment-toxicities#neutropenia` |
| `338` | `01_生解` | `acdc3bfd340006be5e439821657f81de273bb951e371dca6017173702e73af5a` | `cancer-treatment-toxicities#neutropenia` |
| `343` | `02_病理` | `182b350303ffdba42aa057422d1bf3b8bca76d2a7bafaf3c8bc1daed4d83c629` | `cancer-treatment-toxicities#neutropenia` |
| `344` | `02_病理` | `33c3b14fc41bdcf325c7e516074f2a8694b1095f2c328e660f57bc6c5b2936a3` | `single-gene-disorders#sickle-cell` |
| `348` | `02_病理` | `6a3220b704d6eb48ad6dd57a45d2d8e5009edb6777fc502c7350aa7ac0bb4dd3` | `single-gene-disorders#sickle-cell` |
| `350` | `02_病理` | `dedd839b49f883675720795a55cae4e8da9c207a19bc639df4017c4f62b6a5ff` | `pediatric-gi#tef` |
| `360` | `03_藥理` | `b5caa33bcee6a6965397fd262ba02984d429be724af14505ad7c041f27ce75a2` | `pain-management#who-principles` |
| `413` | `07_內外` | `618e7a47aec6615f066a49aece51c2fa836adae3c9aac79b6105a51d010448ba` | `cancer-treatment-toxicities#infection-prevention`、`pain-management#who-principles` |
| `419` | `07_內外` | `d10346c463d090715df2b71f2d1742e9722bd69f713443260f939e5361e756b3` | `asthma#pef` |
| `422` | `07_內外` | `bfd5d46ac0d7409419112cefed11ad267bee04f396c740e2940ca8debeec6e06` | `skin-diseases#seborrheic-dermatitis` |
| `424` | `07_內外` | `873d9f08d844f18f1c0924ad51f875d01db826f830bfbf1cf8e797de2556dd0f` | `cancer-treatment-toxicities#neutropenia`、`#infection-prevention`、`single-gene-disorders#sickle-cell` |

---

## 四、題庫待修清單（均已移出精選題，交 A／Neon 處理）

1. `105-1_OP_046`（441）：詳解延伸提醒將「賦權／增能」中英文對應反置。
2. `108-2_OP_054`（441）：詳解誤寫低出生體重目標為 7.5%（應 5.0%）、0.016‰ 誤算為 16/10 萬（應 1.6/10 萬）。
3. `106-2_OP_073`（442／451）：詳解 (D) 含異常字詞「衝擊點：」，右側臥衛教未註明限清醒監測下。
4. `113-2_OP_038`（443／448）：詳解延伸提醒稱早產兒抽吸前後一律給 100% O₂（有 ROP 風險）。
5. `111-1_OP_050`（445）：雙解爭議題（正文未涵蓋 naloxone，且原題將 morphine 判錯）。
6. `112-3_OP_031`（445）：詳解前後自我矛盾（Fentanyl 貼片實為經皮吸收，非黏膜吸收）。
7. `112-2_OP_045`（445）：詳解 (B) 將「上臂周徑 40%」與「上臂長度 2/3」混寫為同一基準。
8. `111-1_OP_056`（446）：詳解將 Nagy 第二階段（5–9 歲）特徵誤歸為第一階段（3–5 歲）。
9. `113-2_OP_037`（447）：詳解將日本腦炎誤寫為「乙類傳染病」（現行應為第三類法定傳染病）。
10. `113-3_OP_038`（448）：詳解 (B) 語意反轉（「無法蓄積排出」）並含「重重複吸入」贅字。
11. `111-2_OP_063`（448）：詳解延伸提醒將黴漿菌肺炎 X 光表現與臨床症狀顛倒。
12. `107-1_OP_072`（449）：詳解 (C) 漏「欠」字造成原意反轉。
13. `105-1_OP_064`（449）：詳解稱膝胸臥姿可「增加回心血量」，與正確機轉相反。
14. `110-2_OP_064`（449）：詳解誤稱毛地黃本身導致低血鉀（實為併用排鉀利尿劑），並誤植「頂心脈」。
15. `114-1_OP_040`（449）：主詳解與備註對 5 歲暫停心率門檻自相矛盾。
16. `114-1_OP_050`（453）：詳解將 M5（輕觸縮回）與 M4（痛覺縮回）混寫。
17. `107-2_OP_079`（453）：詳解延伸提醒誤將診斷試驗用藥 Tensilon 當作肌無力危機補充治療藥。
18. `112-1_OP_070`（455）：主詳解將 Desmopressin 誤括註「血管緊縮素」（應血管加壓素），與備註矛盾。
19. `115-2_OP_027`（456）：詳解 (B) 寫「稀釋中和」，違反腐蝕性物質禁忌酸鹼中和原則。
20. `105-2_OP_042`（456）：詳解將核心體溫 33℃ 誤判為中度低體溫（應輕度）。
21. `106-1_OP_044`（456）：詳解 (C) 提及止血帶壓迫且 (D) 未指出蛇口致病菌為革蘭氏陰性菌／厭氧菌。
22. `110-2_OP_041`、`115-3_OP_027`（456）：詳解引用 2020 以前舊版嬰兒兩指法（2025 AHA 已改單手掌根／雙拇指環抱）。
23. `112-2_PC_030`（457）：詳解將「理解文字有困難」誤寫為「理解文字能力佳」。
24. `111-2_OP_071`（458）：詳解 (A)(D) 錯誤選項之反推算式有誤。
25. `109-2_OP_068`（450／458）：詳解將 ANC 800/mm³ 誤稱「嚴重」低下（應中度，< 500 才屬嚴重）。

---

## 五、額外備註

- **跨章重複題**：`106-2_OP_027` 與 `115-3_OP_045` 同時在 `442` `t-8000` 與 `443` `t-8007`，因 `t-8007` 題庫無其餘替代題，本次保留並於此備註。
- **已放行鎖定段待日後解鎖時順修**：`transfusion-reactions#during`（`398` 鎖定，建議後續修訂不可用一般精密點滴輸液套輸血）；`pediatric-injuries#summary` 與 `#risk-factors`（`474` 鎖定，建議後續更新為衛福部 114 年死因統計）。
- **驗收結果**：
  - `normalize-punctuation.py`：0 檔、0 行變動
  - `build-knowledge.mjs`：434 篇、660/660 H2、162/162 章通過
  - `source-scan.py`：`{'無重疊': 434}`（本機無 UpToDate 匯出檔，僅查形似字元）
  - `build-chapter-reading.mjs`：公開 67、預覽 2
  - `check-chapter-reading.mjs --baseline`：放行 67 章通過、12-20 核帳通過、未列入清單警告 11 筆（即第三節 11 個他科 review 章號）
  - 兒科 18 章嚴格檢查：18/18 編譯成功、0 警告、0 空區塊
  - `chapter-skeleton.test.mjs`：6/7 通過，唯一失敗為前述 11 個他科 review 章號之 `sourceDigest` 異動斷言
  - `npx tsc --noEmit`：通過（0 錯誤）
  - `npm run lint`：通過（0 錯誤，5 個既有他檔警告）
