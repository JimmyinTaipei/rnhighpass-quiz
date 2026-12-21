# 03_藥理 全科 13 章（357～369）製作與缺口分流報告

- **製作角色**：Antigravity Helium high（主線統籌；讀寫分離／兩階段並行，派出 3 位 `self` subagent 平行撰寫 `357～360`、`361～364`、`365～369`）
- **分支**：`helium-pharm-all`（基於 `main` `e972cd1a`）
- **範圍**：`content/chapter-reading/03_藥理/` 全科 13 章（`357～369`）與 6 篇知識頁（共 11 個新增獨立 H2）
- **保護範圍**：未修改 `approved.json`、`preview.json`；未動到既有 116 章之任何既有 H2／H3、`#summary` 與 `sourceDigest`（**`PROTECTED CHECKED: 116, PROTECTED FAILS: 0`**）

---

## 一、13 章摘要表（全科 `status: "review"` v1）

| 章號 | 章名 | revision | sourceDigest | 引用段數（含共讀） | 共讀 `sharedAt` | 精選題數 | 零題子節（非綜合） | pending | 導讀 | status |
|---:|---|---|---|---:|---:|---:|---:|---:|---|---|
| 357 | 藥理學總論與藥物動力/藥效學 | `rev-357-1` | `3c31fc52eec6383df62aff22c9939bce28dae7474b24c6c1c28eb80e093d3745` | 15 | 2 | 25 | 0 | 0 | `357/intro.md`（5 行） | `review` |
| 358 | 自主神經系統藥物 | `rev-358-1` | `55458a0ce6ac32ff8c9fbb7782854bf239cfd176e63982d6a2585074afc8d380` | 24 | 0 | 22 | 3 | 0 | `358/intro.md`（5 行） | `review` |
| 359 | 中樞神經與精神科藥物 | `rev-359-1` | `1e183338d9813bd0b0b2b092167fafad580c175f5c4afa50e5db218d96eb5d36` | 34 | 0 | 37 | 2 | 0 | `359/intro.md`（5 行） | `review` |
| 360 | 止痛藥與麻醉藥物 | `rev-360-1` | `ae2c30d3e02e9a876823f31dc60dc1cd4a71376ee2a336115abadaa9bc1e344d` | 21 | 1 | 29 | 0 | 0 | `360/intro.md`（5 行） | `review` |
| 361 | 自泌素、抗過敏與呼吸系統藥物 | `rev-361-1` | `fe28fa43b44d807815d2ca652ab90a98a9f29c5536869e33f8e3656488c6d9d0` | 24 | 1 | 31 | 2 | 0 | `361/intro.md`（5 行） | `review` |
| 362 | 消化系統藥物 | `rev-362-1` | `2ceb34124325d681bc0c5934fa49c6e711505dda592a559d2de7c7bb948437d5` | 15 | 1 | 26 | 3 | 0 | `362/intro.md`（5 行） | `review` |
| 363 | 泌尿系統與利尿劑 | `rev-363-1` | `7a2999a5ebfc0606934bb4ed5a35e24d7a5fd4e296e72e2c6be6b121f6aab18b` | 16 | 0 | 13 | 1 | 0 | `363/intro.md`（5 行） | `review` |
| 364 | 心血管藥物 | `rev-364-1` | `0224694a29c2e5804e7ed82df68ab19052be54e3893b5477da65bbc5f54b0cf7` | 47 | 3 | 44 | 3 | 0 | `364/intro.md`（5 行） | `review` |
| 365 | 血液系統藥物 | `rev-365-1` | `8e9ec43ade9b8cbd32c94c0836815ba0b459349ef8baeb67978232f443b06f48` | 24 | 0 | 18 | 0 | 0 | `365/intro.md`（5 行） | `review` |
| 366 | 內分泌與新陳代謝藥物 | `rev-366-1` | `efb8d80f786cd45baa29fdc053e7ea1964beeeda5c6b139980e2da929c2a0253` | 51 | 0 | 36 | 0 | 0 | `366/intro.md`（5 行） | `review` |
| 367 | 抗細菌藥物與抗感染藥 | `rev-367-1` | `1a368d5295eee51115978c914794cbfdd8b929dbd07aa3b0accf5bc3da62ba36` | 61 | 0 | 53 | 2 | 0 | `367/intro.md`（5 行） | `review` |
| 368 | 癌症藥物與免疫製劑 | `rev-368-1` | `071dbeb8f2cac7ed4a27ee275d705bf066b61f457060462ed84b487af8c43d81` | 29 | 0 | 31 | 1 | 0 | `368/intro.md`（5 行） | `review` |
| 369 | 毒理學、成癮藥物與生物製劑 | `rev-369-1` | `af56a106e899a2d6c334923f2f6430995cb39f2dd5387e51163ccf532819e67d` | 21 | 0 | 24 | 2 | 0 | `369/intro.md`（5 行） | `review` |
| **合計** | **13 章** | — | — | **382** | **8** | **389** | **19** | **0** | **13 份（皆 5 行）** | **`review`** |

- 所有含子節的父 H2 皆設為 `items: []`、`practiceIds: []`；`綜合題型` 父子節設為 `practice-only`
- 未填 `reviewedBy`、`reviewedAt`
- 編譯稽核：`totalBlocks=382`、`realBlocks=374`、`sharedBlocks=8`、`emptyLeaves=0`、`emptyContent=0`、`dupP=0`、`dupSrc=0`、`pending=0`
- 32 個候選缺口分流結果：**21 節已有段直連、11 節補寫新獨立 H2（分布於 6 篇知識頁）、0 節需另開 Muse＋Gemini 起稿**
- Stage 0 重疊提醒（`357`、`359`、`361`、`368`、`369`）已全數拆分或淨空父層；`358` 兩處 `includeChildren: true`（`t-6921`、`t-6924`）經 `collect` 與編譯確認零警告、零重疊

---

## 二、32 個候選缺口分流總表（全科歸零）

### Ch01–Ch04（`357～360`，8 節：3 已有段直連、5 新 H2）

| 章號 | 題庫位置 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---:|---|---|
| 357 | 藥物法規與重要名詞解說>藥物法規與重要名詞解說 | 0＋1 | 已有段直連 | `medication-administration-principles#drug-effects`、`#high-alert-controlled` |
| 358 | 腎上腺素性神經藥物>腎上腺素性神經元阻斷劑 | 0＋0 | **新 H2** | `central-alpha2-agonists#adrenergic-neuron-blockers` |
| 358 | 神經肌阻斷劑>直接作用性骨骼肌鬆弛劑 | 0＋0 | **新 H2** | `cholinergic-drugs#direct-skeletal-muscle-relaxants` |
| 358 | 神經肌阻斷劑>中樞作用性肌肉鬆弛劑 | 0＋0 | **新 H2** | `cholinergic-drugs#central-muscle-relaxants` |
| 359 | 中樞神經興奮劑>脊髓興奮劑 | 0＋0 | **新 H2** | `cns-stimulants#spinal-stimulants` |
| 359 | 中樞神經興奮劑>延腦興奮劑 | 0＋0 | **新 H2** | `cns-stimulants#medullary-stimulants` |
| 360 | 成癮性鎮痛劑（麻醉性鎮痛劑）>麻醉性鎮痛劑拮抗劑 | 0＋2 | 已有段直連 | `addiction-treatment-drugs#antagonists` |
| 360 | 頭痛用藥>偏頭痛急性治療藥物 | 1＋0 | 已有段直連 | `antihistamines-autacoids#serotonin-drugs` |

### Ch05–Ch08（`361～364`，13 節：9 已有段直連、4 新 H2）

| 章號 | 題庫位置 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---:|---|---|
| 361 | 自泌素>血清胺（5-HT）相關藥物 | 3＋1 | 已有段直連 | `antihistamines-autacoids#serotonin-drugs` |
| 361 | 自泌素>慢動素與血管收縮素 | 0＋0 | 已有段直連 | `antihistamines-autacoids#bradykinin`、`blood-pressure-regulation#raas` |
| 361 | 其他呼吸系統用藥>祛痰藥物 | 0＋0 | 已有段直連（共讀） | `asthma-drugs#cough-drugs` |
| 362 | 腸胃蠕動與嘔吐相關藥物>催吐藥 | 0＋0 | **新 H2** | `gi-drugs#emetics` |
| 362 | 其他消化系統用藥>消化劑 | 0＋0 | **新 H2** | `gi-drugs#digestants` |
| 362 | 其他消化系統用藥>減重藥物 | 0＋0 | **新 H2** | `gi-drugs#weight-loss-drugs` |
| 363 | 利尿劑>Thiazide類利尿劑 | 1＋1 | 已有段直連 | `thiazide-diuretics#mechanism`、`#agents`、`#adverse-effects` |
| 363 | 利尿劑>碳酸酐酶抑制劑 | 0＋1 | 已有段直連 | `cholinergic-drugs#glaucoma-drugs` |
| 363 | 男性泌尿生殖系統用藥>勃起障礙治療藥物 | 0＋1 | 已有段直連 | `urologic-disorders#erectile-dysfunction`、`antihistamines-autacoids#prostaglandin-drugs` |
| 363 | 男性泌尿生殖系統用藥>良性前列腺肥大治療藥物 | 0＋0 | 已有段直連 | `urologic-disorders#bph-treatment`、`alpha-blockers#agents`、`sex-hormones#androgens` |
| 364 | 抗心律不整藥物>第IV類：鈣離子通道阻斷劑 | 0＋0 | 已有段直連 | `calcium-channel-blockers#non-dhp`、`antiarrhythmics#mechanism` |
| 364 | 抗心絞痛藥物>鈣離子通道阻斷劑 | 0＋0 | 已有段直連 | `calcium-channel-blockers#indications`、`#mechanism` |
| 364 | 抗心絞痛藥物>冠狀動脈擴張劑與鉀離子通道活化劑 | 0＋0 | **新 H2** | `nitrates#coronary-vasodilators` |

### Ch09–Ch13（`365～369`，11 節：9 已有段直連、2 新 H2）

| 章號 | 題庫位置 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---:|---|---|
| 366 | 糖尿病用藥>低血糖處置藥物 | 1＋0 | 已有段直連 | `diabetes#hypoglycemia`、`insulin#nursing` |
| 366 | 骨鈣代謝相關藥物>副甲狀腺素 | 0＋1 | 已有段直連 | `bone-calcium-drugs#anabolic`、`parathyroid-disorders#hypo-nursing` |
| 367 | 抗生素類藥物>頭孢菌素類（Cephalosporins） | 0＋0 | 已有段直連 | `beta-lactams#cephalosporins` |
| 367 | 抗結核病與抗痲瘋病藥物>抗痲瘋病（漢生病）藥物 | 0＋1 | 已有段直連 | `antituberculars#leprosy-drugs`、`gram-positive-bacteria#mycobacterium-leprae` |
| 367 | 消毒劑和防腐劑>消毒劑和防腐劑 | 0＋1 | 已有段直連 | `asepsis-sterilization#chemical-disinfectants` |
| 368 | 治療腫瘤藥物>放射性同位素與其他抗癌藥物 | 1＋1 | 已有段直連 | `antineoplastics#other-agents`、`#protectants` |
| 368 | 治療腫瘤藥物>化學治療給藥安全與外滲處理 | 0＋9 | 已有段直連 | `antineoplastics#routes`～`#extravasation-management`（9 子段） |
| 368 | 治療腫瘤藥物>抗生素類抗癌藥物 | 2＋0 | 已有段直連 | `antineoplastics#antitumor-antibiotics` |
| 368 | 治療腫瘤藥物>免疫檢查點抑制劑 | 0＋0 | 已有段直連 | `antineoplastics#immunotherapy` |
| 369 | 重金屬中毒及其螯合劑>鎘、砷、銅中毒 | 0＋0 | **新 H2** | `antidotes#cadmium-arsenic-copper` |
| 369 | 重金屬中毒及其螯合劑>汞中毒 | 0＋0 | **新 H2** | `antidotes#mercury` |

---

## 三、知識頁補寫明細（6 篇、共 11 個獨立新 H2）

所有新 H2 一律插入於目標頁 `## 綜合考題 {#questions}` 前（不改動任何既有 H2／H3／`#summary` 或原 `::questions` 區塊）。主線合併時一併修正：
1. `cns-stimulants.md` `#spinal-stimulants` 草稿誤字「横紋肌溶解」→ 正體「橫紋肌溶解」
2. 全數 `[[slug]]` 內連結經檢查均真實存在（18 個 slug 皆命中）
3. 跑 `normalize-punctuation.py --write`（6 檔中僅 2 檔 4 行微調）

| 知識頁（`content/knowledge/drug/`） | 插入位置 | 新增 H2 數 | 錨點清單 |
|---|---|---:|---|
| `central-alpha2-agonists.md` | `## 綜合考題 {#questions}` 前 | 1 | `#adrenergic-neuron-blockers` |
| `cholinergic-drugs.md` | `## 綜合考題 {#questions}` 前 | 2 | `#direct-skeletal-muscle-relaxants`、`#central-muscle-relaxants` |
| `cns-stimulants.md` | `## 綜合考題 {#questions}` 前 | 2 | `#spinal-stimulants`、`#medullary-stimulants` |
| `gi-drugs.md` | `## 綜合考題 {#questions}` 前 | 3 | `#emetics`、`#digestants`、`#weight-loss-drugs` |
| `nitrates.md` | `## 綜合考題 {#questions}` 前 | 1 | `#coronary-vasodilators` |
| `antidotes.md` | `## 綜合考題 {#questions}` 前 | 2 | `#cadmium-arsenic-copper`、`#mercury` |

---

## 四、藥理高風險逐行核源單（供後續權威來源抽核，共 40 列）

> 僅聚焦**新補寫 11 個 H2** 之高風險行（劑量、上限、解毒劑、禁忌症、黑框警語、撤藥風險、法規現況與現行一線用藥）及 2 列審讀時發現的既有頁提示，不盲抄既有已核頁。主線已透過 web 搜尋交叉初核 **#5、#6、#19、#25、#26、#34、#37** 共 7 列與權威文件敘述一致，惟因搜尋工具回傳重導向網址、未逐一驗證最終永久直連 URL，全表維持「待核對／待核對網址」標記並載明權威來源名稱。

| # | 目標頁 | 錨點 | 原句 | 類別 | 來源／狀態 |
|---:|---|---|---|---|---|
| 1 | `central-alpha2-agonists` | `#adrenergic-neuron-blockers` | 不可逆抑制突觸小泡單胺轉運體(VMAT)，耗竭中樞與周邊的正腎上腺素、多巴胺及血清素 | 機轉 | 待核對（NCBI StatPearls — Reserpine） |
| 2 | `central-alpha2-agonists` | `#adrenergic-neuron-blockers` | 重鬱症或自殺風險病史者禁用 reserpine | 禁忌症 | 待核對（NCBI StatPearls — Reserpine／FDA 舊仿單） |
| 3 | `central-alpha2-agonists` | `#adrenergic-neuron-blockers` | 三環抗憂鬱藥(TCA)與古柯鹼會阻斷 NET，拮抗其降壓作用 | 高風險交互作用 | 待核對（NCBI StatPearls — Guanethidine／Sympatholytic Antihypertensives） |
| 4 | `cholinergic-drugs` | `#direct-skeletal-muscle-relaxants` | 阻斷肌漿網的 ryanodine 受體(RyR1)，抑制鈣離子釋放至肌漿 | 機轉 | 待核對（FDA DailyMed — Dantrolene Sodium Label） |
| 5 | `cholinergic-drugs` | `#direct-skeletal-muscle-relaxants` | 嚴重肝毒性：可能發生致命性或非致命性肝炎，須避免非核准適應症使用，長期口服需追蹤肝功能 | 黑框警語 | **初核一致**／待核對永久網址（FDA DailyMed — Dantrolene Sodium Boxed Warning；口服劑量與女性／>35 歲風險詳見仿單） |
| 6 | `cholinergic-drugs` | `#direct-skeletal-muscle-relaxants` | 惡性高熱(malignant hyperthermia)之緊急治療與高風險病人術前預防 | 解毒劑／一線用藥 | **初核一致**／待核對永久網址（FDA DailyMed — Dantrolene Sodium Indications） |
| 7 | `cholinergic-drugs` | `#central-muscle-relaxants` | 突然停藥可引發危及生命的戒斷症候群（高燒、意識改變、反彈性痙攣、抽搐） | 黑框／危急撤藥警語 | 待核對（NCBI StatPearls — Baclofen） |
| 8 | `cholinergic-drugs` | `#central-muscle-relaxants` | 注意嗜睡、低血壓、心搏過緩及肝毒性（須追蹤肝功能）；避免與強效 CYP1A2 抑制劑（如 fluvoxamine、ciprofloxacin）併用 | 禁忌症／交互作用 | 待核對（NCBI StatPearls — Tizanidine） |
| 9 | `cholinergic-drugs` | `#central-muscle-relaxants` | 具抗膽鹼副作用（口乾、嗜睡、視力模糊、尿滯留），不可與單胺氧化酶抑制劑(MAOI)併用 | 禁忌症 | 待核對（NCBI StatPearls — Cyclobenzaprine） |
| 10 | `cholinergic-drugs` | `#central-muscle-relaxants` | 高齡者跌倒、譫妄與姿勢性低血壓風險較高，應謹慎評估使用 | 高風險族群 | 待核對（AGS Beers Criteria／NCBI StatPearls Skeletal Muscle Relaxants） |
| 11 | `cns-stimulants` | `#spinal-stimulants` | 選擇性競爭拮抗脊髓與腦幹突觸後之甘胺酸受體(glycine receptor)，阻斷氯離子內流所造成的抑制效果 | 機轉／毒理 | 待核對（NCBI StatPearls — Strychnine Toxicity） |
| 12 | `cns-stimulants` | `#spinal-stimulants` | 靜脈給予高劑量 benzodiazepine 控制痙攣，頑固型個案必要時加用神經肌肉阻斷劑 | 急救處置 | 待核對（NCBI StatPearls — Strychnine Toxicity／California Poison Control） |
| 13 | `cns-stimulants` | `#medullary-stimulants` | 癲癇或痙攣病史、嚴重高血壓、嚴重冠心病、機械性通氣受限（如氣喘重積、氣胸、氣道阻塞）禁用 | 禁忌症 | 待核對（FDA DailyMed — Doxapram Hydrochloride Label） |
| 14 | `cns-stimulants` | `#medullary-stimulants` | 部分含苯甲醇(benzyl alcohol)針劑禁用於新生兒與早產兒 | 禁忌症（特殊族群） | 待核對（FDA DailyMed — Doxapram Hydrochloride Label） |
| 15 | `cns-stimulants` | `#medullary-stimulants` | 鴉片類過量導致之呼吸抑制應優先維持氣道並使用 naloxone，而非依賴延腦興奮劑 | 解毒劑／現行一線 | 待核對（FDA DailyMed — Doxapram／Naloxone Label） |
| 16 | `gi-drugs` | `#emetics` | 現行毒理學與急診指引已不建議常規使用催吐藥處理中毒 | 現行一線／臨床地位 | 待核對網址（AAP 2003 Policy Statement *The Demise of Ipecac*、AACT/EAPCCT Position Paper） |
| 17 | `gi-drugs` | `#emetics` | Apomorphine 具嚴重中樞抑制、持續嘔吐與低血壓風險，不建議作為中毒催吐劑；現行臨床僅用於巴金森氏症「斷電期」皮下急救 | 臨床地位／禁忌 | 待核對網址（StatPearls Apomorphine／FDA Apokyn 仿單） |
| 18 | `gi-drugs` | `#emetics` | 催吐絕對禁忌：意識不清、嗜睡、抽搐、腐蝕性物質、碳氫化合物、未滿 6 個月嬰兒 | 禁忌症 | 待核對網址（Mayo Clinic／AACT Position Paper） |
| 19 | `gi-drugs` | `#digestants` | 囊性纖維化病人通常每餐不應超過 2,500 lipase units/kg（或每日 10,000 lipase units/kg）；超過 6,000 lipase units/kg/meal 與纖維化結腸病高度相關 | 劑量上限／重大警語 | **初核一致**／待核對永久網址（FDA Creon／Pancreaze／Zenpep Label；6,000 閾值尤見 <12 歲兒童） |
| 20 | `gi-drugs` | `#weight-loss-drugs` | Orlistat 減少約 30% 飲食脂肪吸收；須與含脂溶性維生素之綜合維生素間隔至少 2 小時；慢性吸收不良症候群、膽汁鬱積禁用 | 禁忌症／用藥間隔 | 待核對網址（FDA Orlistat / Xenical Label） |
| 21 | `gi-drugs` | `#weight-loss-drugs` | Naltrexone／Bupropion：台灣已核准；未控制高血壓、癲癇病史、厭食或暴食症、長期使用鴉片或戒斷期、14 天內併用 MAOI、併用其他含 bupropion 藥品、懷孕禁用 | 核准現況／禁忌症 | 待核對網址（衛福部食藥署 TFDA 藥證查詢 https://www.fda.gov.tw/ ；FDA Contrave Label） |
| 22 | `gi-drugs` | `#weight-loss-drugs` | Phentermine／Topiramate：台灣尚未核准上市；孕婦（唇顎裂風險）、青光眼、甲狀腺亢進、14 天內併用 MAOI 禁用 | 核准現況／禁忌症 | 待核對網址（衛福部食藥署 TFDA；FDA Qsymia Label） |
| 23 | `gi-drugs` | `#weight-loss-drugs` | 處方減重藥適用於 BMI ≥ 30 kg/m²，或 BMI ≥ 27 kg/m² 且合併至少一種肥胖相關共病；台灣均為處方自費藥 | 現行指引／適應症 | 待核對網址（《台灣成人肥胖及肥胖相關併發症與疾病臨床照護指引》／TFDA） |
| 24 | `gi-drugs` | `#weight-loss-drugs` | Sibutramine 因心血管風險、lorcaserin 因致癌疑慮已廢止許可或撤市 | 法規狀態 | 待核對網址（衛福部食藥署 TFDA 廢止公告 https://www.fda.gov.tw/ ） |
| 25 | `nitrates` | `#coronary-vasodilators` | Nicorandil 為穩定型心絞痛第二線用藥；禁止與 PDE5 抑制劑併用（嚴重致命低血壓） | 臨床地位／絕對禁忌 | **初核一致（第二線）**／待核對永久網址（UK MHRA Drug Safety Update, Jan 2016；EMA SmPC） |
| 26 | `nitrates` | `#coronary-vasodilators` | Nicorandil 可能引起嚴重口腔、腸胃道（可致穿孔／瘻管）、皮膚或眼部潰瘍，發生時須停藥並評估 | 重大安全警示 | **初核一致**／待核對永久網址（UK MHRA Drug Safety Update, Jan 2016；EMA SmPC） |
| 27 | `nitrates` | `#coronary-vasodilators` | Ranolazine 經 CYP3A4 代謝，可能造成劑量相關 QT 延長，避免併用強效 CYP3A4 抑制劑或其他延長 QT 藥物 | 交互作用／心電圖警語 | 待核對網址（FDA Ranexa Label） |
| 28 | `nitrates` | `#coronary-vasodilators` | Dipyridamole 可能引發冠狀動脈盜血現象；藥物負荷試驗前 12–24 小時避免咖啡因 | 臨床禁忌／檢查前指導 | 待核對網址（與庫內 `coronary-artery-disease.md` 一致；AHA／ASNC 核醫心肌灌流指引） |
| 29 | `antidotes` | `#cadmium-arsenic-copper` | 禁用 BAL（BAL－鎘複合物會重新分布至腎臟與中樞神經，大幅加重腎毒性） | 禁忌症 | 待核對（StatPearls *Dimercaprol*、*Cadmium Toxicity* NBK536966、CDC ATSDR） |
| 30 | `antidotes` | `#cadmium-arsenic-copper` | 鎘：半衰期長（約 11–30 年），蓄積於肝與腎臟近曲小管 | 毒動數據 | 待核對（StatPearls *Cadmium Toxicity* NBK536966、WHO／CDC） |
| 31 | `antidotes` | `#cadmium-arsenic-copper` | 砷：急性或嚴重用 BAL 深部肌肉注射；中度或後續口服螯合可評估 DMSA(succimer) | 解毒劑／一線用藥 | 待核對（StatPearls *Arsenic Toxicity*、MSD Manuals） |
| 32 | `antidotes` | `#cadmium-arsenic-copper` | 銅（威爾森氏症）：D-penicillamine 或 trientine（耐受性較佳，常作為替代首選）；可搭配鋅劑抑制腸道銅吸收 | 一線用藥／禁忌症 | 待核對（StatPearls *Wilson Disease*、*Penicillamine*、AASLD Practice Guidance） |
| 33 | `antidotes` | `#cadmium-arsenic-copper` | BAL 溶液溶於花生油，花生過敏與嚴重肝功能不全者禁用；禁用於鎘、鐵與硒中毒 | 禁忌症／給藥途徑 | 待核對（FDA Dimercaprol 仿單、StatPearls *Dimercaprol*） |
| 34 | `antidotes` | `#mercury` | 有機汞（甲基汞）：首選口服 DMSA(succimer)；嚴禁使用 BAL（會使汞重新分布至腦部，顯著增加腦組織汞濃度） | 禁忌症／解毒劑 | **初核一致**／待核對永久網址（NCBI StatPearls *Mercury Toxicity* NBK499935） |
| 35 | `antidotes` | `#mercury` | 元素汞／無機汞急性嚴重：先予 BAL 深部肌肉注射，後續改口服 DMSA(succimer)；慢性無機汞不宜用 BAL | 解毒劑／禁忌症 | 待核對（StatPearls *Mercury Toxicity* NBK499935、CDC Mercury Guidance） |
| 36 | `antidotes` | `#mercury` | DMSA 較不易耗損鐵、銅、鋅，不良反應包括腸胃不適、皮疹、暫時性肝指數上升、偶見嗜中性白血球減少 | 藥物安全性 | 待核對（StatPearls *Succimer*、FDA Chemet 仿單） |
| 37 | `antidotes` | `#mercury` | BAL 傳統示例：每 4 小時肌肉注射 5 mg/kg 持續 48 小時，之後逐步減量 | 高風險劑量 | **初核一致（初始 5 mg/kg IM）**／待核對確切階段減量方案（StatPearls *Mercury Toxicity* NBK499935、FDA Dimercaprol 仿單） |
| 38 | `antidotes` | `#mercury` | DMSA 傳統示例：口服 10 mg/kg 每日三次持續 5 天，之後改每日兩次持續 14 天 | 高風險劑量 | 待核對（StatPearls *Mercury Toxicity* NBK499935、FDA Chemet 仿單） |
| 39 | `antidotes`（既有頁提示） | `#antidote-table` | 既有表列「汞、砷｜BAL、DMSA」未於同列註明「有機汞禁用 BAL」，易導致跨段誤讀（本輪未動既有表，避免影響保護章） | 既有頁高風險提示 | 待核對（後續統一修訂時建議補註於同列） |
| 40 | `antituberculars`（既有頁提示） | `#leprosy-drugs` | 既有段列「dapsone＋rifampin＋clofazimine」，未標示少菌型／多菌型療程差異與監測重點（僅提醒，非必補） | 既有頁補充提示 | 待核對（衛福部疾管署《漢生病診治指引》、WHO Leprosy Guidelines） |

---

## 五、Muse＋Gemini 起稿與後續備註

- **Muse＋Gemini 起稿**：無（32 個候選缺口全數歸零）
- **後續優化建議（不阻擋本批 `review` v1）**：
  1. `357` 台灣《藥事法》處方藥／指示藥／成藥甲乙類與學名藥／孤兒藥條文全庫目前無專節（現有題目僅考到習慣性／依賴性，已由 `medication-administration-principles#drug-effects` 涵蓋）
  2. `361` 既有 `antihistamines-autacoids#bradykinin` 可於後續修訂時補「慢動素」同義詞；`cholinergic-drugs.md` frontmatter `aliases` 可補 `Dantrolene`、`Baclofen`、`Tizanidine`、`Cyclobenzaprine`
  3. 建議交由 Neon high 針對第四節「待核對」列（特別是 #19、#21～#22、#25～#26、#34、#37～#38 高風險劑量／禁忌／台灣核准現況）補齊正式直連網址，並評估 #39 `antidotes#antidote-table` 補註「有機汞禁用 BAL」

---

## 六、驗證結果

- `normalize-punctuation.py --write`（6 篇修改檔）：2 檔 4 行調整完成
- `node scripts/build-knowledge.mjs`：434 篇、6411 個知識點（+11）、4761 條連結（+23）、660/660 H2、162/162 章涵蓋、9210 題一致
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 `相關資源/` UpToDate 匯出檔，僅檢查形似字元）
- `node scripts/chapter-skeleton.mjs 03_藥理 --dry-run --report`：`03_藥理 共 13 章，候選缺口 0 節`
- `node scripts/build-chapter-reading.mjs`：公開 67、預覽 2、來源異動 `[]`（凍結重跑後）
- `node --test scripts/chapter-skeleton.test.mjs`：**7/7 通過**（0 失敗）
- `node scripts/check-chapter-reading.mjs --baseline`：**通過**（12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過；放行 67 章，未列入清單警告 0 筆）
- 嚴格 `collect(project)`：**`STRICT collect OK: total=129, warnings=0, emptyBlocks=0`**；**`PROTECTED CHECKED: 116, PROTECTED FAILS: 0`**；編譯內容稽核 `totalBlocks=382, realBlocks=374, sharedBlocks=8, emptyLeaves=0, emptyContent=0`
- `npx tsc --noEmit`：**0 錯誤**
- `NODE_OPTIONS=--max-old-space-size=8192 npm run lint`：**0 錯誤**（5 個既有警告位於未異動之 `scripts/e3-zero-check.mjs` 與 `scripts/table-merge.mjs`）
