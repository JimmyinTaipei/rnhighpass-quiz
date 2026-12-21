# 07_內外全量審查修正報告（Helium）

- 分支：`helium-fix-ms`（自 `main` `ce8bf1c6` 切出）
- 依據：網頁版 Gemini Pro 完成之 6 份審查結果
  - `結果-07_內外-01a-精選題對齊.md`（Ch 411–416：134 題，通過 97、退 Helium 25、退 Neon／題庫 12）
  - `結果-07_內外-01b-精選題對齊.md`（Ch 417–418：75 題，通過 60、退 Helium 8、退 Neon／題庫 5、雙退 2）
  - `結果-07_內外-01c-精選題對齊.md`（Ch 419–421：83 題，通過 68、退 Helium 12、退 Neon／題庫 2、雙退 1）
  - `結果-07_內外-01d-精選題對齊.md`（Ch 422–424：100 題，通過 76、退 Helium 15、退 Neon／題庫 7、雙退 2）
  - `結果-07_內外-01e-精選題對齊.md`（Ch 425–427：95 題，通過 76、退 Helium 12、退 Neon／題庫 6、雙退 1）
  - `結果-07_內外-02-內容與核源.md`（14 段問題＋2 則輕微建議＋53 筆逐行核源結果）
- 合計退回處理：110 題（`01a` 37＋`01b` 15＋`01c` 15＋`01d` 24＋`01e` 19）
- 核心守則：**未更動任何已放行 67 章 JSON 或 `content/chapter-reading/approved.json`**；**未修改題庫**（詳解有誤、矛盾、過時指引未加註或題組誤入之題目已全數移出精選並於下方列交 A／Neon）；**不變動 `src/data/cross-placement.json`**。

---

## 一、知識頁修訂與核源網址補齊（共 47 篇）

### （一）`結果-07_內外-02` 全部 14 段問題（＋2 則輕微建議）修訂明細

| 知識頁與錨點 | 修訂內容 |
|---|---|
| `disease/male-reproductive-disorders.md#prostatitis` | 兩處「尿瀦留」→「尿滯留」；「恥骨上膀胱造瘻引流」→「恥骨上膀胱造口（導尿）引流」；補 EAU 泌尿道感染指引網址 |
| `care/wound-dressings.md#dressing-types` | 刪除「課本這樣列」，將「藻膠」由少量滲液移至「中到大量滲液」，消除與上方表格矛盾，並補 `PMC7951626` |
| `disease/acute-kidney-injury.md#kdigo`（及 `#pediatric`） | 清除「課本」字眼改為「傳統臨床定義／傳統兒童教學」；補 KDIGO 2012 與 2026 AKI/AKD 草案 PDF 網址 |
| `disease/chronic-kidney-disease.md#diet`（及 `#summary`、`#exam-points`、`#slow-progression`、`#anemia`、`#mineral-bone`） | 全面清除「課本」字眼，改為「傳統低蛋白飲食標準／傳統目標／早期資料／傳統建議」；補 KDIGO 2024 CKD 指引與健保署 Pre-ESRD PDF 網址 |
| `disease/peripheral-vascular-disease.md#aaa`、`#venous-insufficiency`（及 `#summary`、`#assessment`） | 清除「課本／書上」字眼（3 處＋`#assessment` 1 處）；「擴創」→「清創(debridement)」；「收縮期嘈音」加註 `(bruit)`；補 PubMed `38743805`、`36322642`、`38307694` 與 `PMC7949354` |
| `disease/diabetes.md#dka`、`#hhs`（及 `#gdm`、`#sick-day`、`#diet` 等） | 全面清除「教科書」字眼（6 處）；`#dka` 改「靜脈血液氣體分析(VBG)」並刪除末尾「（血氣）」贅字；補 ADA/EASD 2024 高血糖危象直連網址 |
| `disease/heart-failure.md#summary`（及 `#exam-points`、`#left-vs-right`、`#hf-types`、`#gdmt`、`#home-care`） | `#summary` 明註三分法依 2022 AHA/ACC/HFSA，並補註 2026 ESC 廢除 HFmrEF 改採二分法 `HFrEF(< 50%)` vs `HFpEF(≥ 50% 且未曾 < 50%)`；清除「舊教科書／傳統教科書／各教科書」；「淤積」→「鬱積」；補 PubMed `35363499`、`42661420`、`NBK557748` |
| `disease/valvular-heart-disease.md#valve-types` | 「書上寫生物瓣膜適合 70 歲以上」→「傳統國考常寫生物瓣膜適合 70 歲以上」；補 PubMed `40878295`、`37429508` |
| `disease/pressure-injury.md#prevention` | 輪椅「不久坐超過 1–2 小時……待核對」改為「避免久坐超過 1–2 小時並定時撐起減壓（如每 15–30 分鐘減壓一次）」；移除 `PMC9325194` 改引 NPIAP/EPUAP/PPPIA 國際臨床指引與 2019 營養 PDF |
| `care/activity-immobility.md#cane-walker`（及 `#summary`、`#cast-care`） | 助行器手肘彎曲改「20–30 度（15–30 度；國考 ≤ 30 度）」並移除「待核對」、補 `PMC2231545`；刪除「骨折與關節置換詳細內容留肌肉骨骼輪」與「腔室症候群留肌肉骨骼輪」內部備忘 |
| `disease/fractures.md#soft-tissue-injuries`（及 `#compartment-syndrome`） | 刪除「待核對 BJSM 2020 原文來源」，補正式來源 Dubois & Esculier (2020) `PubMed 31377722`；順手將「部分課本」改為「部分傳統教材」 |
| `disease/eye-disorders.md#eye-trauma-blindness` | 化學性眼灼傷補「持續沖洗至少 15–30 分鐘直至結膜囊 pH 7.0–7.4，停沖 5–10 分鐘複測確認」、移除「待核對」並補 `NBK459221`；穿刺傷補註硬質眼罩不壓迫眼球及雙眼遮蓋易致焦慮跌倒之臨床提醒 |
| `care/neuro-assessment.md#summary`（及 `#exam-points`） | 釐清 Romberg 陽性（睜眼穩、閉眼傾倒）反映本體感覺／脊髓後柱或前庭病變，小腦病變則睜眼與閉眼皆不穩（並保留傳統國考常併列之說明）；補 PubMed `39150325` |
| `disease/coronary-artery-disease.md#drug-classes` | `door-to-needle ≤ 30 分鐘` 補註「（傳統／國考目標；2025 指引強調儘快給藥）」與 `#in-hospital` 一致；補 PubMed `40014670` |
| `care/older-adult-chronic-disease.md#lifestyle`（輕微建議） | 高普林蔬菜補註「國考 109-2 考點；現行 ACR 指引已不限制高普林蔬菜」；補國健署代謝症候群、減鹽、WHO 減鈉與身體活動網址 |
| `disease/increased-icp.md#exam-points`（輕微建議） | `Dilantin` 加註學名 `phenytoin` 與 BTF 第 4 版僅建議預防早期 7 天內外傷後抽搐；補 PubMed `27654000` |

### （二）53 筆核源網址補齊重點（含 `#ttas` 修正）

- `care/emergency-nursing.md`：`#start-triage` 補 CHEMM START 網址；**`#ttas` 修正 2 級再評估時間為 `10 分鐘`（刪除誤寫之 `（候診常每 15–30 分鐘再評）`）**並補衛福部醫事司 TTAS 網址。
- `care/cancer-treatment-toxicities.md#tumor-lysis`：補 `PMC4083673`。
- `lab/sodium.md#correction-ods`：補 `PMC5407738` 並對齊歐美指引數值。
- `lab/potassium.md#iv-replacement`：補 `NBK539791`。
- `procedure/cpr.md#chain-of-survival`：補 2025 AHA 繁中 Highlights PDF 與 Adult FBAO Algorithm PDF。
- `disease/respiratory-viral-infections.md`：補註 2024-09-01 正式更名「新冠併發重症」與疾管署 `#sars-cov-2`、`#sars-cov`、`#novel-influenza-a` 直連網址。
- `care/notifiable-diseases.md#categories`、`pathogen/prions.md#infection-control`、`disease/hiv-aids.md#occupational-exposure`、`pathogen/rna-viruses.md#rabies-pep`：全數補齊疾管署／2025 US PHS（`PMC12616222`）直連網址。
- `disease/copd.md#oxygen`（PubMed `28507176`、`39254466`）、`disease/lung-cancer.md#diagnosis`（國健署 `pid=18751`）、`disease/head-neck-cancers.md#oral`（國健署 `nodeid=191`）、`disease/burns.md#resuscitation`（ABA 2023 PDF）、`disease/stroke.md#acute-treatment`（衛福部健保署與 PubMed `41582814`）、`disease/cns-infections.md#csf`（`PMC11845238`）、`disease/ear-disorders.md#hearing-loss`（ASHA PDF 與全國法規資料庫 `pcode=N0060022`）、`disease/pediatric-respiratory-infections.md#sinusitis`（補成人 5–7 天／兒童 10–14 天區分與 PubMed `22438350`）：全數補齊。

### （三）配合 `01a`–`01e` 精選題對齊所做之最小知識補述（19 篇）

- `care/older-adult-chronic-disease.md#aging`：補「腸道鈣質吸收減少」、「免疫力降低」。
- `lab/immunology-labs.md#allergy-tests`：補「刮畫試驗(scratch test)」、「檢查前至少 48 小時要停抗組織胺」，及與伍氏燈、切片、免疫螢光之用途區別。
- `physiology/neoplasia.md#benign-vs-malignant`：生長速度改註「多較快（但非所有惡性腫瘤皆快速增殖，核心在於不受調控）」。
- `drug/antineoplastics.md#classes`、`#vesicants`：補註 `Endoxan`、`Ara-C`、`Oncovin` 商品名對照。
- `care/cancer-treatment-toxicities.md#febrile-neutropenia`、`#mucositis`：補 `ANC = WBC × (Band% + Seg%)`；補無糖口香糖與味覺改變（對苦味較敏感）。
- `disease/head-neck-cancers.md#oral`、`#oral-benign-diseases`：補「病理約 90% 以上為鱗狀上皮細胞癌」與口腔炎共通表現（疼痛、吞嚥困難、嚴重時潰瘍出血）。
- `physiology/endocrine-overview.md#feedback`：補「抑制素 inhibin 與醛固酮皆對血糖無關」。
- `disease/hypothyroidism.md#levothyroxine`：補註 digoxin／Ketamine 藥理實證與國內傳統考題差異。
- `disease/adrenal-insufficiency.md#causes`、`#manifestations`：補「破壞達 90% 以上才出現明顯症狀」與 `MSH 促黑色細胞素`。
- `disease/diabetes.md#counter-regulatory`、`#hypoglycemia`、`#macrovascular`：補糖質新生／肝醣分解與壓力性高血糖；標註「早期警訊」vs「較後期表現」；明確標示小血管（微血管）病變三項。
- `disease/skin-diseases.md#primary-lesions`、`#psoriasis`：補「紫斑(Purpura)／瘀點／瘀斑（加壓不褪色）」；乾癬標題加註別名「（牛皮癬）」。
- `pathogen/herpesviruses.md#varicella-zoster-virus`：補出疹前 1–5 天前驅症狀、淋巴腺腫與水疱同步、約 2–4 週結痂痊癒。
- `disease/burns.md#systemic`、`#wound-care`：補壓力性高血糖與代謝性酸中毒；補換藥前說明流程與前 20–30 分鐘給止痛藥。
- `care/transfusion-reactions.md#products`：血小板補「輸注速度宜快（約 20–30 分鐘輸完，避免過慢致凝集失效）」。
- `physiology/cranial-nerves.md#each-nerve`：CN VII 補「參與吞嚥口腔期（閉唇、頰肌與唾液分泌）」。
- `lab/lumbar-puncture-csf.md#normal-values`：葡萄糖統一為「約血糖的 60–80%（約 2/3，比值約 0.6）」。
- `disease/stroke.md#hemorrhagic`：補 SAH 腦膜刺激徵象（頸部僵硬、Kernig、Brudzinski 陽性）。
- `disease/fractures.md#amputation-care`：補彈繃包紮前先評估、清潔傷口並更換無菌敷料。
- `disease/osteoporosis.md#calcium-vitamin-d`：補註葡萄糖胺對骨質疏鬆無效。
- `disease/osteoarthritis.md#carpal-tunnel`：補 Phalen 與 Tinel 檢查做法。

---

## 二、`07_內外` 章節稿逐章摘要（`411`–`427`，全部維持 `status: "review"`）

> 註：`413`、`419`、`422`、`424` 因先前兒科核源同步（`d3dc69e7`）已於 `main` 為 `v2`，故本次遞增為 `v3`；其餘 13 章為 `v1 → v2`。全數 **17/17 章 0 警告、0 空區塊**。

| 章號 | 版本 | Revision | 新 `sourceDigest` | 精選題（前→後） | 知識引用（前→後） | 空區塊 |
|---|---|---|---|---|---|---|
| 411 | v1→v2 | `rev-411-2` | `8262ea66b45a` | 15 → 12 | 26 → 27 | 0 |
| 412 | v1→v2 | `rev-412-2` | `ea363e4042dc` | 26 → 23 | 33 → 36 | 0 |
| 413 | v2→v3 | `rev-413-3` | `202d9e88b4d4` | 37 → 30 | 43 → 47 | 0 |
| 414 | v1→v2 | `rev-414-2` | `f245f1b37a19` | 21 → 16 | 26 → 28 | 0 |
| 415 | v1→v2 | `rev-415-2` | `90f97da3463c` | 19 → 18 | 34 → 36 | 0 |
| 416 | v1→v2 | `rev-416-2` | `6322c643882a` | 16 → 14 | 34 → 36 | 0 |
| 417 | v1→v2 | `rev-417-2` | `83bd8fdb9ee7` | 36 → 34 | 74 → 74 | 0 |
| 418 | v1→v2 | `rev-418-2` | `aaeb310d68ee` | 39 → 35 | 107 → 112 | 0 |
| 419 | v2→v3 | `rev-419-3` | `362aa753d982` | 40 → 38 | 115 → 126 | 0 |
| 420 | v1→v2 | `rev-420-2` | `36486caa8324` | 33 → 32 | 80 → 85 | 0 |
| 421 | v1→v2 | `rev-421-2` | `8197b8fd3e45` | 10 → 9 | 61 → 61 | 0 |
| 422 | v2→v3 | `rev-422-3` | `15004b66edd8` | 27 → 26 | 56 → 62 | 0 |
| 423 | v1→v2 | `rev-423-2` | `a6ca233ac2b4` | 42 → 39 | 68 → 72 | 0 |
| 424 | v2→v3 | `rev-424-3` | `14b5bc469543` | 31 → 26 | 42 → 44 | 0 |
| 425 | v1→v2 | `rev-425-2` | `0e35ff0913dc` | 38 → 33 | 63 → 68 | 0 |
| 426 | v1→v2 | `rev-426-2` | `5380c932d02c` | 31 → 30 | 42 → 44 | 0 |
| 427 | v1→v2 | `rev-427-2` | `7c2ee13094ce` | 26 → 23 | 23 → 23 | 0 |

### 結構與補連調整說明

- **`420/t-7653`**：補連 `urinary-elimination#retention-causes`、`urinary-elimination#voiding-problems`，`coverage` 由 `shared` 轉為 `primary`。
- **`425/t-7710`**：補連 `stroke#types`（設 `sharedAt: "t-7709-1"`，維持 `shared`）。
- **避免空區塊**：`418`（`glucose-homeostasis#insulin-action`、`#counter-regulation`）與 `419`（`airway-clearance#suctioning`、`asthma-drugs#beta2`）設 `includeChildren: true`。
- **同節內替換**：`423/t-7684` 移除 `107-1_MS_028` 後換入本節 `main` 既有試題 `111-2_MS_029`。
- **無可用同節題之移除後留空**（因 `chapter-sources.mjs` 強制 `practiceIds` 須屬本節 `main`/`cross`，不擅改 `cross-placement.json`）：`411/t-7539`（主讀保留 4 段知識）、`411/t-7540`（主讀保留 3 段知識）、`413/t-7573`（`practice-only`）、`416/t-7600`（`practice-only`）、`424/t-7702`（`practice-only`）、`425/t-7719`（`practice-only`）。若需補跨章精選題，交 A 統一評估調整 `src/data/cross-placement.json`。

### 主要補連摘要

- `411/t-7543`：`dementia#adl-care`
- `412/t-7550`：`immunology-labs#complement-tests`；`t-7552`：`immunology-labs#allergy-tests`；`t-7555`：`hiv-aids#occupational-exposure`
- `413/t-7559`：`antineoplastics#normal-tissue`；`t-7564`：`antineoplastics#vesicants`；`t-7569`：`anc#reference-and-formula`；`t-7571`：`cancer-treatment-toxicities#xerostomia`
- `414/t-7574`：`sodium#classification`；`t-7577`：`acute-kidney-injury#causes`
- `415/t-7584`：`infection-control#chain-of-infection`；`t-7587`：`prions#diseases`
- `416/t-7599`：`pain-management#who-principles`、`pain-management#breakthrough`
- `418/t-7614`：`glucose-homeostasis#insulin-action`、`#hepatic-glucose`；`t-7623`：`hba1c#reference-range`、`#interference`；`t-7624`：`glucose-homeostasis#counter-regulation`
- `419/t-7628`：`airway-clearance#suctioning`；`t-7631`：`asthma-drugs#overview`、`#beta2`、`#ics`、`#ltra`；`t-7634`：`antituberculars#first-line`；`t-7637`：`anticoagulants#vte-care`、`#warfarin`、`#warfarin-food`；`t-7639`：`thoracentesis#procedure-nursing`；`t-7640`：`lung-cancer#positioning`
- `420/t-7643`：`renal-function-tests#creatinine`、`creatinine-egfr#cr-kinetics`；`t-7647`：`urinary-tract-infection#urine-acidification`；`t-7653`：`urinary-elimination#retention-causes`、`#voiding-problems`
- `422/t-7668`：`wound-dressings#summary`；`t-7669`：`herpesviruses#herpes-simplex-virus`；`t-7670`：`urticaria-angioedema#urticaria-features`、`#urticaria-treatment`；`t-7673`：`burns#electrical`；`t-7675`：`burns#positioning`
- `423/t-7677`：`heart-failure#physical-assessment`；`t-7678`：`coronary-artery-disease#met`；`t-7679`：`nitrates#sublingual`、`#storage`
- `424/t-7691`：`complete-blood-count#anc`、`anc#reference-and-formula`
- `425/t-7704`：`neuro-assessment#mental-status`；`t-7710`：`stroke#types`；`t-7711`：`cranial-nerves#each-nerve`；`t-7714`：`antiparkinson-drugs#levodopa`、`#nursing`
- `426/t-7729`：`osteoarthritis#hip-precautions`；`t-7731`：`osteoarthritis#physical-exam`

---

## 三、已移出精選、交 A／Neon 處理之題號清單

### （一）退 Neon／題庫（含雙退）：共 37 題（已全部移出精選）

- **Ch 411**：`106-2_makeup_FA_006`（t-7539，疾病病程混淆為 Kübler-Ross）、`112-1_PC_072`（t-7540，主詞誤植「新進人員」）
- **Ch 412**：`110-1_MS_050`（t-7551，NSAIDs／COX-2 與出血時間說明錯亂）
- **Ch 413**：`112-2_PC_044`（t-7563，未註明舊制四癌篩檢）、`113-1_MS_024`（t-7564，誤將 doxorubicin 歸類生物鹼類）、`109-2_MS_039`（t-7565，集中護理敘述與正文衝突）
- **Ch 414**：`107-1_MS_038`（t-7576，鹼化尿液未註明舊說）、`112-2_OP_070`（t-7576，延伸提醒仍教鹼化尿液）、`106-2_makeup_MS_065`（t-7580，紙袋呼吸未註風險）、`108-1_MS_063`（t-7580，紙袋回吸未註風險）、`113-1_MS_040`（t-7581，ROME 一致／相同語意矛盾）
- **Ch 416**：`112-2_MS_077`（t-7592，乳酸門檻 > 2 vs ≥ 4 自相矛盾）
- **Ch 417**：`112-2_MS_011`（t-7604，ranitidine 2020 已下市）、`112-3_MS_011`（t-7612，未註明 ACG 2024 早期進食指引）
- **Ch 418**：`114-3_MS_044`（t-7614，雙退；腎上腺素誤植「升糖素」）、`113-3_MS_009`（t-7617，未註 2022 限鈣新共識）、`113-3_MS_042`（t-7621，「三高一低」口訣筆誤）、`115-3_MS_028`（t-7622，VMA 定位過時）
- **Ch 419**：`113-2_MS_031`（t-7640，肺葉切除臥位機轉寫反）
- **Ch 420**：`111-1_MS_063`（t-7648，漏 `/kg` 單位矛盾）
- **Ch 421**：`113-2_MS_033`（t-7664，雙退；Tamoxifen vs AI 骨鬆與療程不精準）
- **Ch 422**：`110-2_MS_045`（t-7668，誤稱紗布透氣性差）
- **Ch 423**：`106-1_MS_031`（t-7678，`upregulate` 與兩個「最慢」矛盾）、`108-1_MS_029`（t-7679，抗血小板誤寫抗凝血）、`107-1_MS_028`（t-7684，皮下結節主要／次要矛盾）、`106-2_makeup_MS_028`（t-7688，雙退；140/90 目標過時）
- **Ch 424**：`109-2_MS_042`（t-7694，「熱水澎」錯字）、`108-2_MS_034`（t-7695，「漏出性溶骨病變」誤用）、`115-1_MS_022`（t-7695，雙退；題組殘留＋1975 舊標準）、`106-2_makeup_MS_042`（t-7698，「五多五少」口訣數目不符）
- **Ch 425**：`106-2_makeup_MS_002`（t-7706，M4／M5 定義寫反）、`106-1_MS_004`（t-7707，神經性休克與脊髓休克混淆）、`106-1_MS_006`（t-7708，巴特爾氏徵象誤標後顱窩）
- **Ch 426**：`112-1_MS_020`（t-7726，網球／保齡球／慢跑敘述矛盾）
- **Ch 427**：`107-1_MS_041`（t-7732，「乙醯膽鹼酯酶抑制劑」誤植）、`105-1_MS_024`（t-7733，視網膜內外側寫反）、`105-2_MS_020`（t-7736，雙退；中耳炎抗生素 10–14 天舊說爭議）

> 註：加上 `01a`～`01e` 純退 Helium 因跨章／無對應段而移出之 13 題：`411/t-7539` `112-2_MS_035`、`412/t-7553` `115-1_MS_002`、`412/t-7558` `112-1_MS_036`、`413/t-7561` `106-2_MS_032`、`413/t-7562` `111-1_MS_042`、`413/t-7573` `110-1_FA_035` 與 `111-2_MS_065`、`415/t-7583` `115-2_MS_028`、`416/t-7600` `111-2_OP_040`、`419/t-7631` `114-3_MS_031`、`424/t-7702` `107-2_MS_068`、`425/t-7711` `111-2_MS_004`、`425/t-7719` `115-2_MS_050`（共 13 題移除）。合計移出精選 37＋13＝50 題（另 `423/t-7684` 換入 `111-2_MS_029` 1 題，總精選題數 487 → 438）。

### （二）附註純文字／舊新提醒（交 Neon 順手修訂，本次未移出）

- `413/t-7569` `110-2_MS_037`：題幹單位 `10,000 cells/mm` 漏上標 `³`
- `413/t-7569` `114-1_MS_022`：選項 (A)「補充單白質」錯字 →「蛋白質」
- `414/t-7581` `112-1_MS_064`：詳解「代表 body 尚未啟動」→「代表身體尚未啟動」
- `423/t-7681` `112-1_MS_028`：詳解「避免食用深綠色蔬菜」建議補註定量攝取維生素 K 之現行原則
- `424/t-7693` `107-2_MS_043`：詳解列舉 Schilling test 建議補註已停用

---

## 四、受影響之已放行章與他科 `review` 章（交 A 合併後統一升版重算）

> 本次**未擅動任何已放行章 JSON、`approved.json` 或他科章節稿 JSON**。

### （一）受影響之已放行章（67 章中共有 **11 章** `sourceDigest` 異動）

| 章號 | 科目目錄 | 現行版本 | 舊 `sourceDigest`（前 12 碼） | 新預期 `sourceDigest` |
|---|---|---|---|---|
| `389` | `fundamentals` | v4 | `d83ddfe0e061` | `f8877891bc350005881b9ff298c6dc3965abf4f7e341ff6c4fd40543d15843fc` |
| `391` | `fundamentals` | v3 | `29faa9c7ec0a` | `0e36339a1e626722163ebc6c8208d7e64d84c58739ac1ad64da1ee8e7a7c7b06` |
| `392` | `fundamentals` | v3 | `ae855b20ffb8` | `53e786f082c16e29c45b07afdb0d500443db7bb0491390e858fe9d96da693d21` |
| `431` | `08_產科` | v3 | `801bb1cd03df` | `1f7ddb13a8ccb95ba88784f3dd92f6a80d5a479e2ee3d895f583b870837108ea` |
| `437` | `08_產科` | v4 | `18bdcf58e4dc` | `66aabcc0e79ffece4a37b7109ada390388e79dcbd696e7c2d956abdbd575ae47` |
| `440` | `08_產科` | v3 | `d27c3e3792a9` | `48083b474343e1271128ca475dc0ad1d4a48dc2476344255139e58879b832116` |
| `475` | `11_社區` | v1 | `545c7ddac0bc` | `366d5782562b1b94467042aad48a18c39243741d7d580667856f50a16f3156a3` |
| `479` | `11_社區` | v3 | `bc6cf7a18689` | `1810d96f6a212b7d356a48250a260181c2b1f61dc5694b3f257636585d810815` |
| `480` | `11_社區` | v2 | `9300216b2ab5` | `7cfb04c4195494f723f71b9496fa5e5444707491f40943e02e85d20e207f259d` |
| `483` | `11_社區` | v4 | `1854ff153df9` | `9811d6e912b437dab0b8b5074f8aa690f67571efb0ab3d018c1e7aaf6c8b289e` |
| `485` | `11_社區` | v3 | `c527ad1d406d` | `0af272993edb05f3e97731bd0b83ed88ddc619f3ad766b5367a28dc34a215eb8` |

### （二）受影響之他科 `review` 章（共 **33 章**）

| 章號 | 科目 | 現行版本 | 舊 `sourceDigest`（前 12 碼） | 新預期 `sourceDigest` |
|---|---|---|---|---|
| `326` | `01_生解` | v1 | `32169da6c27e` | `6635f243af75b2e76b6a53765c3b49fc5afa3e5ad529ac3bec93b8c317676845` |
| `328` | `01_生解` | v1 | `b8add34a32df` | `e4c39f58e242c5b5e764bf5e564385211475052f86bb87b052ee98df82180704` |
| `329` | `01_生解` | v1 | `db7c8c32d50c` | `ee451aa13da7371c475d4f4f089340870e06590cefc8ca95a9486a3b3176d00d` |
| `331` | `01_生解` | v2 | `304e79889548` | `f60d0311829d080a5c0430fe9b69fa43e98f94bd47f675cc6358787365843114` |
| `334` | `01_生解` | v1 | `a8ad9e1c6f6a` | `5772155f8f02a9e7a322878770ed659fc94f9dcd8169d74462de26b8f1345404` |
| `336` | `01_生解` | v1 | `88fe42531437` | `cc8630a2de6a5f3ddd15dd6d9501eb653c450f0f49e92b45e63c74546bea09af` |
| `338` | `01_生解` | v2 | `b9f6f1f6bf9b` | `09156d92f34940acd073275f84940eda0992635bd3f6c41aa8fe5eaaca369acc` |
| `341` | `02_病理` | v1 | `9aff5f7eb9f5` | `d0a22e83cf3523a987ffafaee4e6ca0712d11ce94afd5c7307488cb44ee89e72` |
| `342` | `02_病理` | v1 | `3aec40e5b619` | `8dad5f1d6f1d3f72e7619547ff43898a635ddf60ec33e551782aae608317e710` |
| `343` | `02_病理` | v2 | `90d252773e33` | `1b39c8935b3bb3aa6a5c1b47715b3c5bd951713beee2b26ef2c433c37d1b4209` |
| `345` | `02_病理` | v1 | `5e8888f1e87a` | `cef4d2d73f602b9c10f88e5c66d79bee64fbbf8ef5825c30c7b4b95f7431d08d` |
| `346` | `02_病理` | v1 | `80fe72cda434` | `84186f88b59d24df108e391a8757614211f8ebe4b7047969b8f88b605bbce916` |
| `347` | `02_病理` | v1 | `e3b01b950525` | `935da3f99ce7db841fc627a460a73ddc8a3019b1eab633551d744665d64fe60d` |
| `348` | `02_病理` | v2 | `099176d6f9b3` | `2517aff5acd1cc9e5c7fed3e66e7e69e01392f477a71aed8678e59bd354785e7` |
| `350` | `02_病理` | v2 | `bfba27c5218e` | `89f5117489c313552ceafa41a4f99a05c32e4bc473a29ba49f0e9fb374073e48` |
| `352` | `02_病理` | v1 | `5c9fb8c50bd2` | `81b272ff67cd4d4263d47a32037094ec138e9731e1e62e7424276cf1d2fd0e6c` |
| `353` | `02_病理` | v1 | `cf19e850a2a3` | `7e54ef954fd8900bd33285ef9bd1d848a71e78aefb3b9f61b49dd6ed597a71c4` |
| `354` | `02_病理` | v1 | `a100eb886068` | `994e34577ec499934a5e44ccf64a354aeb2f243b66b560e28a94779cb3d02b09` |
| `355` | `02_病理` | v1 | `656fd15f4e44` | `5bcc99dd3362df03c509cedd6d623b62493a07d62f35b76a978b1ec4c850ce6d` |
| `356` | `02_病理` | v1 | `c95d3e597373` | `baf59fe2b4cb96f6f6c5af79bcc08e177b4c911af585f4996fff7e3643b615e8` |
| `365` | `03_藥理` | v1 | `8e9ec43ade9b` | `541210855b81e4f62fda2bbfc7adc8fde40329eca806f4d8f5a2cc23969b7d43` |
| `366` | `03_藥理` | v1 | `efb8d80f786c` | `06a634a369228ed3b10704d997a1cf16081a968f3415bfda847fa0a305b719c8` |
| `368` | `03_藥理` | v1 | `071dbeb8f2ca` | `e0937623cdb95b13fd7e4d95c60d02aada349b193c18809d4334e6312369a9e5` |
| `378` | `04_微免` | v1 | `4ed71a4ad268` | `d2c48411f3a15369a3d2cd723afec64d0366208cd8befc1aa386c5d9385ade92` |
| `380` | `04_微免` | v1 | `aa66855e20bc` | `2ce4db695eda98f24a3bd960fe3f9920c0c0693de759ba5256e0b84957cc988e` |
| `381` | `04_微免` | v1 | `73abc235cbf4` | `233644cba6df19a538215aeedef00acd0ebfbb1c237718fc12babd5e075a4298` |
| `382` | `04_微免` | v1 | `7c97d7d38816` | `2fd9758e63cf46151a3526a537fbb5a19219ef8b909f8201b80ab5e668a54860` |
| `447` | `09_兒科` | v2 | `c5b2042afff5` | `5b8d49a281d34f4540b9d4e62131fd73b6f408721ebfed831ea3e353c216ecf4` |
| `450` | `09_兒科` | v2 | `b3cf2f85df24` | `2d1cd132b906af34a7e2b7b329cbd3ad0c6cab06ba4a4de940fa0acd03ef4d52` |
| `452` | `09_兒科` | v2 | `a51f157b8056` | `ba9a3c3e55a6c7cef9b2bed5480e464c1d335c6ec42b044f984c1193092fd36c` |
| `453` | `09_兒科` | v2 | `e5a44e4376f0` | `e1b06548ba4e386bd6981313c27121db664a2b7782cab3aa8a57866e5587ce79` |
| `455` | `09_兒科` | v2 | `e143b262c44f` | `285fe991f2988bc0538ddbab7445fbd851adf652f59ffe2f13015bce33b591cd` |
| `458` | `09_兒科` | v2 | `ffe9632b587a` | `e35e66ec4ce3c9ba585743c4fc1571af02a9feba4b8373242e5f5322cf466796` |

---

## 五、驗收結果

| 檢查項目 | 結果 |
|---|---|
| `normalize-punctuation.py --write`（47 篇知識頁） | 通過（已修正 2 檔 2 行） |
| `node scripts/build-knowledge.mjs` | 通過（434 篇、6421 個知識點、4782 條連結、62 個嵌入、3211 個考題欄位；9210 題一致） |
| `python3 scripts/source-scan.py` | 通過（`{'無重疊': 434}`；註：本機無 UpToDate 匯出檔，僅執行形似字元檢查） |
| `compile()` 逐章驗證 `411`～`427` | 通過（**17/17 章 0 警告、0 空區塊**） |
| `node --test scripts/chapter-skeleton.test.mjs` | 6/7 通過（唯一失敗係 `collect()` 擋到上述刻意未改動之已放行章 `08_產科/431.json` 摘要差異，非 `07_內外` 問題） |
| `npx tsc --noEmit` | 通過（0 errors） |
| `npm run lint` | 通過（0 errors；5 筆既有 warnings 位於無關腳本 `e3-zero-check.mjs` 與 `table-merge.mjs`） |
