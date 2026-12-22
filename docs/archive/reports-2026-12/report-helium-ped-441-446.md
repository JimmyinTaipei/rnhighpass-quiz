# 09_兒科 Ch01～Ch06（441～446）章節頁製作報告

- 分支：`helium-ped-441-446`（自 `main` `4659bb16` 開出）
- 交付範圍：`content/chapter-reading/09_兒科/441.json`～`446.json` 與對應 `441/intro.md`～`446/intro.md`（皆為 `version: 1`、`status: "review"`，未填 `reviewedBy`／`reviewedAt`）
- 本科 Ch07～Ch18（447～458）：依步驟 1 先產生全科 18 章骨架 JSON 與更新缺口清單，供第 86、87 節接續製作，本包未編輯 447～458 正文、導讀與精選題
- 受影響已放行／既有 67 章（行政 403～410、基護 385～402、精神 459～471、社區 472～486、產科 428～440）：**0 章**（已驗證全部 67 章 `sourceDigest` 零變動）
- 開放名單：`content/chapter-reading/approved.json` 未修改；未開 dev server、未部署、未合併

## 一、各章狀態與摘要

| 章號 | 章名 | 版本／revision | 狀態 | `sourceDigest` | 節數 | 共讀節 | 零題子節 | 精選題 | `pending` |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|
| 441 | Ch01 緒論 | v1 / `rev-441-1` | `review` | `9b789dba01858824ca1f9adbcc9503b48c89abe28eaa9a79c969ed9035e4131f` | 10 | 0 | 3 | 8 | 0 |
| 442 | Ch02 兒童的生長與發展 | v1 / `rev-442-1` | `review` | `80f980f6b5f921499fd20b940fa52601b8337eee6243f6785420ac48108fae1d` | 22 | 1 | 2 | 37 | 0 |
| 443 | Ch03 新生兒及其護理 | v1 / `rev-443-1` | `review` | `1531b0db0744c6d42c2c7ae05b388356172fcf630924bc399d942de608a8ad6f` | 17 | 0 | 0 | 26 | 0 |
| 444 | Ch04 高危險新生兒之護理 | v1 / `rev-444-1` | `review` | `83331735bd9a68d2bcf3e5f84fa5001b07ddb0f01661d7852bf959decf77a07a` | 13 | 0 | 2 | 20 | 0 |
| 445 | Ch05 住院兒童之反應及其護理 | v1 / `rev-445-1` | `review` | `5bc5b16df591ce6284525f6b848b067546fa700b45e7d746d3d1d90904bdce72` | 12 | 0 | 0 | 24 | 0 |
| 446 | Ch06 瀕死兒童之護理 | v1 / `rev-446-1` | `review` | `d5459e329cd3aa48c42256683ab4a376d262f42dac99156bc77b8213f14439f9` | 12 | 2 | 3 | 18 | 0 |
| **合計** | **Ch01～Ch06（6 章）** | — | **全數 `review`** | — | **86** | **3** | **10** | **133** | **0** |

## 二、調序、共讀與導讀摘要

1. **441（Ch01 緒論）**：父節 `items: []`，子節依「兒科護理的定義 → 以家庭為中心的護理觀念 → 兒科護理人員的角色與功能」及「兒童健康問題及其變遷 → 兒童醫療保健體系的發展與趨勢 → 兒童醫療與健康政策」排序；保留 3 個零題子節照排正文
2. **442（Ch02 兒童的生長與發展）**：生理發展調整為「身高體重頭圍胸圍比例 → 牙齒與生命徵象 → 姿位骨骼肌肉心肺 → 神經淋巴消化泌尿（共讀 `t-7988-1`）→ 睡眠週期」；營養需求調整為「嬰兒期 → 幼兒期及學齡期 → 兒童期健康問題」；`t-7998` 串接 `chromosomal-disorders#down-syndrome` 並共讀 `t-7991-2`（`#language-iq`）；避開附圖題（`105-1_OP_050`、`110-1_OP_027`、`115-1_OP_028`）與爭議答案題（`107-2_OP_059`、`115-3_OP_032`）。另 `t-7993-1`（`#theories`）維持 `includeChildren: false`，不與 `#piaget`、`#illness-concepts`、`#self-concept-moral` 重疊
3. **443（Ch03 新生兒及其護理）**：完全直連產科 436 共用之 `newborn-assessment`、`newborn-adaptation`、`newborn-care`、`breastfeeding`、`perinatal-infections`、`sexually-transmitted-infections#congenital-syphilis`、`airway-clearance#suction-steps`、`pediatric-endocrine`，**零重複寫作、零改動產科引用段落**；`t-8008`（生產損傷）的 `newborn-assessment#head` 共讀 `t-8003-3`
4. **444（Ch04 高危險新生兒之護理）**：早產兒依「病因病理與臨床表徵 → 常見問題與處置 → 護理處置」排序，展開 `preterm-infant` 14 個子段（零重疊）；`t-8015`、`t-8023`、`t-8024` 直連既有段；`t-8017`（周產期評估與新生兒轉送）補寫於未受已放行章引用之 `neonatal-disorders#transport`；避開附圖題 `112-3_OP_036` 與舊制抽吸題 `105-1_OP_054`
5. **445（Ch05 住院兒童之反應及其護理）**：`t-8025`（疼痛評估）補回 `hospitalized-child#pain-concepts` 並沿用 `pain-management#scales`；`t-8026`（疼痛處置）直連 `pain-management#children`、`#non-pharmacologic` 與 `opioids#fentanyl-patch`（避開考鍵爭議題 `111-2_OP_049`）；`t-8031`（入院護理）直連 `pulse-blood-pressure#pediatric-vital-signs` 與 `admission-discharge-specimens#admission-duties`（避開附圖題 `109-1_OP_059`、`113-2_OP_030`）；`t-8032`（常用技術與約束法）完整串接口服、眼、耳、約束、兒童灌腸與集尿袋
6. **446（Ch06 瀕死兒童之護理）**：保留 `end-of-life-care` 中受 `401`／`410` 引用的所有既有段落與 `#summary` **一字未動**，僅於獨立 H2 `## 兒童與死亡 {#children}` 內擴充與新增子錨點；`t-8035` 排於理論與談死亡之間、`t-8040` 排於 `t-8039` 之前；`t-8037` 共讀 `t-8036-1`、`t-8039` 共讀 `t-8040-1`
7. **導讀**：6 份 `intro.md` 為 4～5 行（441～445 各 5 行、446 為 4 行），皆以 `{{slug#summary|唯一行首}}` 引用知識頁原摘要，無情境故事與轉場語句

## 三、29 個候選缺口分流結案表

本包 29 個候選缺口**全數結案（0 pending）**：14 個為已有段直連、15 個於唯一知識頁輕量補齊或新增獨立錨點（單篇補量皆小，**無需列 Muse＋Gemini 起稿清單**）。

| 章號 | 節鍵 | 題庫位置 | 主＋跨 | 分流結果 | 落點（唯一來源） |
|---:|---|---|---:|---|---|
| 441 | `t-7981` | 兒科護理的基本概念>兒科護理的定義 | 0＋0 | 概念類（已補） | `pediatric-nursing-foundations#definition`（並搭 `#atraumatic-care`、`#nursing-process`） |
| 441 | `t-7983` | 兒科護理的起源與發展>兒童健康問題及其變遷 | 0＋0 | 概念＋數字類（已補，標待核對） | `pediatric-nursing-foundations#health-trends` |
| 441 | `t-7984` | 兒科護理的起源與發展>兒童醫療保健體系的發展與趨勢 | 0＋0 | 概念＋政策類（已補，標待核對） | `pediatric-nursing-foundations#healthcare-system` |
| 442 | `t-7990` | 生理發展>睡眠週期 | 0＋0 | 概念＋數字類（已補，連回成人睡眠頁） | `child-growth-development#sleep-cycle`（連回 `brain-anatomy#sleep-cycle`） |
| 442 | `t-7994` | 心理社會與認知發展>性心理發展階段 | 0＋2 | 已有段 | `psychodynamic-theories#psychosexual` |
| 442 | `t-7995` | 心理社會與認知發展>自我概念及道德的發展 | 0＋2 | 概念類（已補） | `child-growth-development#self-concept-moral` |
| 442 | `t-7999` | 兒童的營養需求>兒童期營養需求相關健康問題 | 0＋3 | 已有段 | `maternal-child-health#obesity` |
| 442 | `t-8000` | 兒童的營養需求>嬰兒期營養需求 | 2＋1 | 已有段＋數字類補齊 | `child-growth-development#infant-nutrition`、`newborn-care#weight-feeding` |
| 442 | `t-8001` | 兒童的營養需求>幼兒期及學齡期營養需求 | 0＋0 | 概念＋數字類（已補） | `child-growth-development#toddler-school-nutrition` |
| 443 | `t-8005` | 新生兒特徵與評估>新生兒呼吸道抽吸與立即護理技術 | 0＋3 | 已有段 | `newborn-care#immediate-care`、`airway-clearance#suction-steps`、`newborn-adaptation#thermoregulation` |
| 443 | `t-8006` | 新生兒餵食>母乳哺育 | 1＋14 | 已有段 | `breastfeeding#milk-stages`、`#foremilk-hindmilk`、`#nutrients`、`#feeding-cues`、`#adequate-intake`、`newborn-adaptation#immunity` |
| 443 | `t-8008` | 新生兒常見健康問題及其護理>生產損傷 | 4＋2 | 已有段 | `neonatal-disorders#birth-injuries`、`newborn-assessment#head`（共讀 `t-8003-3`） |
| 443 | `t-8009` | 新生兒常見健康問題及其護理>新生兒感染 | 1＋8 | 已有段 | `perinatal-infections#neonatal-infections`、`#torch`、`sexually-transmitted-infections#congenital-syphilis`、`newborn-care#cord-care`、`#diaper-rash` |
| 443 | `t-8011` | 新生兒常見健康問題及其護理>新生兒黃疸 | 0＋5 | 已有段 | `newborn-adaptation#liver-jaundice`、`breastfeeding#breastfeeding-jaundice`、`neonatal-disorders#phototherapy` |
| 444 | `t-8015` | 高危險性新生兒之定義與評估>高危險性新生兒之定義 | 1＋0 | 已有段 | `newborn-assessment#classification` |
| 444 | `t-8017` | 高危險性新生兒之定義與評估>周產期的評估與新生兒轉送 | 0＋0 | 概念類（已補） | `neonatal-disorders#transport` |
| 444 | `t-8023` | 常見之高危險性新生兒疾病>新生兒敗血症 | 0＋1 | 已有段 | `neonatal-disorders#infection`、`perinatal-infections#neonatal-infections`、`#group-b-streptococcus` |
| 444 | `t-8024` | 常見之高危險性新生兒疾病>嬰兒猝死症候群 | 0＋0 | 已有段 | `newborn-care#safe-sleep` |
| 445 | `t-8026` | 疼痛的評估及護理>疼痛的處置及護理 | 4＋0 | 已有段 | `pain-management#children`、`#non-pharmacologic`、`opioids#fentanyl-patch` |
| 445 | `t-8031` | 住院過程中的護理>入院護理 | 7＋0 | 已有段＋數字小補 | `pulse-blood-pressure#pediatric-vital-signs`、`admission-discharge-specimens#admission-duties` |
| 446 | `t-8033` | 兒童對死亡的概念>兒童死亡概念的發展 | 4＋0 | 概念類（已擴充） | `end-of-life-care#death-concept`（補 Nagy 三階段、Kane 1979、Erikson、連 Piaget） |
| 446 | `t-8034` | 兒童對死亡的概念>如何與兒童談死亡 | 5＋0 | 概念類（已擴充） | `end-of-life-care#talking-with-children` |
| 446 | `t-8035` | 兒童對死亡的概念>影響兒童時期對死亡概念的因素 | 0＋0 | 概念類（已補） | `end-of-life-care#death-concept-factors` |
| 446 | `t-8036` | 兒童及家庭對瀕死的反應>兒童對瀕死的反應 | 6＋0 | 概念類（已補） | `end-of-life-care#child-family-dying-response`、`#kubler-ross`、`#physical-changes` |
| 446 | `t-8037` | 兒童及家庭對瀕死的反應>家庭對瀕死兒童的反應 | 0＋0 | 概念類（已補） | `end-of-life-care#child-family-dying-response`（共讀 `t-8036-1`） |
| 446 | `t-8038` | 對瀕死兒童及其家庭之護理>對瀕死兒童生理上與心理上的護理 | 12＋0 | 概念類（已獨立拆分） | `end-of-life-care#dying-child-care` |
| 446 | `t-8039` | 對瀕死兒童及其家庭之護理>最後的階段——兒童死亡與家庭哀傷追悼 | 5＋0 | 概念類（已擴充） | `end-of-life-care#family-of-child`（共讀 `t-8040-1`） |
| 446 | `t-8040` | 對瀕死兒童及其家庭之護理>對瀕死兒童家庭的護理 | 6＋0 | 概念類（已擴充） | `end-of-life-care#family-of-child` |
| 446 | `t-8041` | 對瀕死兒童及其家庭之護理>照顧瀕死兒童護理人員之角色 | 0＋0 | 概念類（已補） | `end-of-life-care#nurse-role-peds-eol` |

## 四、知識頁補寫明細與受影響章號

| 知識頁 | 錨點 | 補寫摘要 | 受影響已放行／既有 67 章 |
|---|---|---|---|
| `content/knowledge/care/pediatric-nursing-foundations.md` | `#definition`、`#health-trends`、`#healthcare-system` | 新增 3 個獨立 H2（置於 `#policy` 之後、`## 綜合考題` 之前），未改動 `#policy` | 無（`478` 僅引用 `#policy`） |
| `content/knowledge/care/child-growth-development.md` | `#sleep-cycle`、`#self-concept-moral`、`#child-nutrition`（含 `#infant-nutrition`、`#toddler-school-nutrition`） | 新增兒童睡眠週期與時數建議、自我概念與 Kohlberg 道德發展、嬰幼兒與學齡期營養需求 | 無（未被任何已放行章引用） |
| `content/knowledge/disease/neonatal-disorders.md` | `#transport` | 新增周產期風險評估與新生兒轉送（S.T.A.B.L.E.） | 無（未被任何已放行章引用） |
| `content/knowledge/procedure/pulse-blood-pressure.md` | `#pediatric-vital-signs` | 補壓脈帶周徑比例與 1 歲以上下肢收縮壓高於上肢約 10–20 mmHg | 無（`394` 未引用 `#pediatric-vital-signs` 與本次未更動之 `#summary`） |
| `content/knowledge/care/end-of-life-care.md` | `#children` 下之 `#death-concept`、`#death-concept-factors`、`#child-family-dying-response`、`#talking-with-children`、`#dying-child-care`、`#family-of-child`、`#nurse-role-peds-eol` | 僅擴充／新增 `## 兒童與死亡` 子錨點，**未更動 `#summary` 與任何 `401`／`410` 引用段落** | 無（`401`、`410` `sourceDigest` 零變動） |

## 五、驗收結果

| 檢查項目 | 結果 |
|---|---|
| `npx next typegen` | 通過（Types generated successfully） |
| `node scripts/build-knowledge.mjs` | 通過（434 篇、6,353 個知識點、4,705 條連結、62 個嵌入、162/162 章涵蓋、9,210 題一致） |
| `node scripts/chapter-skeleton.mjs 09_兒科 --dry-run --report` | 通過（`09_兒科 共 18 章，候選缺口 32 節`，原 61 → 32，441～446 全數歸零） |
| `node scripts/build-chapter-reading.mjs` | 通過（公開 67、預覽 2、`來源異動 []`） |
| `node --test scripts/chapter-skeleton.test.mjs` | 通過（7/7 pass，0 fail） |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過（12-20 核帳 26 章通過、放行 67 章；441～446 **0 警告 0 空區塊**；其餘 7 筆空區塊警告皆屬未編輯之第 87 節骨架 `456`、`457`、`458`） |
| `collect(project)` 嚴格警告與摘要檢查 | 通過（`WARNINGS: 0`、`CHANGED APPROVED: 0`、6 章 `review` 摘要全符） |
| 精選題與重複展開稽核 | 通過（133 題，`dupP=0`、`badP=0`、`dupSrc=0`） |
| `python3 scripts/source-scan.py` | 通過（`無重疊: 434`；本機無 `相關資源/` UpToDate 匯出檔，僅查形似字元） |
| `python3 scripts/normalize-punctuation.py`（5 篇修改頁） | 通過（0 個檔、0 行變動、0 個括號內含括號） |
| `pnpm lint` | 通過（0 error；既有 5 筆 warning 皆在未改動之 `scripts/e3-zero-check.mjs`、`scripts/table-merge.mjs`） |
| `npx tsc --noEmit` | 通過（0 error） |

## 六、逐行核源單（供 Neon high 核對，共 20 行）

| # | 知識頁 | 錨點 | 原句（含數字／切點／法規／指引） | 目前標注來源／狀態 |
|---:|---|---|---|---|
| 1 | `pediatric-nursing-foundations.md` | `#definition` | 針對新生兒至青少年（依《兒童及少年福利與權益保障法》第 2 條，未滿 18 歲）提供整合生理、心理、情緒與社會層面的健康照護 | `https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0050001` |
| 2 | `pediatric-nursing-foundations.md` | `#health-trends` | 依據衛生福利部與社會及家庭署統計，0–17 歲兒童及少年前三大死因依序為源於周產期的病況、事故傷害、先天性畸形變形與染色體異常 | **待核對**最新年度統計數字（`https://www.sfaa.gov.tw/`） |
| 3 | `pediatric-nursing-foundations.md` | `#healthcare-system` | 衛福部自 2021–2024 年（110–113 年）推動第一期「優化兒童醫療照護計畫」，並續辦 2025–2028 年（114–117 年）第二期計畫…24 小時兒童緊急醫療救護 | **待核對**官方計畫核定頁面網址（`https://www.mohw.gov.tw/`） |
| 4 | `child-growth-development.md` | `#sleep-cycle` | 新生兒睡眠週期較短（約 50–60 分鐘，待核對） | **待核對** |
| 5 | `child-growth-development.md` | `#sleep-cycle` | 新生兒（0–3 個月）｜約 14–17 小時（非 2016 AASM 4 個月以上共識範圍） | **待核對** |
| 6 | `child-growth-development.md` | `#sleep-cycle` | 嬰兒（4–12 個月）｜12–16 小時 | `https://aasm.org/resources/pdf/pediatricsleepdurationconsensus.pdf` |
| 7 | `child-growth-development.md` | `#sleep-cycle` | 幼兒（1–2 歲）｜11–14 小時 | `https://aasm.org/resources/pdf/pediatricsleepdurationconsensus.pdf` |
| 8 | `child-growth-development.md` | `#sleep-cycle` | 學齡前（3–5 歲）｜10–13 小時 | `https://aasm.org/resources/pdf/pediatricsleepdurationconsensus.pdf` |
| 9 | `child-growth-development.md` | `#sleep-cycle` | 學齡期（6–12 歲）｜9–12 小時 | `https://aasm.org/resources/pdf/pediatricsleepdurationconsensus.pdf` |
| 10 | `child-growth-development.md` | `#sleep-cycle` | 青少年（13–18 歲）｜8–10 小時 | `https://aasm.org/resources/pdf/pediatricsleepdurationconsensus.pdf` |
| 11 | `child-growth-development.md` | `#infant-nutrition` | WHO 與 AAP 建議出生前 6 個月純母乳哺育，滿 6 個月後開始添加富含鐵質的副食品並可持續哺乳至 2 歲以上 | `https://www.who.int/health-topics/complementary-feeding` |
| 12 | `child-growth-development.md` | `#infant-nutrition` | 蜂蜜：可能含有肉毒桿菌芽孢，1 歲以下腸道菌叢尚未成熟，易引起嬰兒型肉毒桿菌中毒 | `https://www.cdc.gov/botulism/prevention/index.html` |
| 13 | `child-growth-development.md` | `#infant-nutrition` | 果汁：AAP 建議 1 歲以下不常規飲用果汁 | `https://doi.org/10.1542/peds.2017-0967` |
| 14 | `child-growth-development.md` | `#infant-nutrition` | 鮮奶（全脂牛乳）：蛋白與礦物質負荷較高、鐵含量低且可能造成腸道微出血引發缺鐵性貧血，1 歲以下不作為主要飲品 | `https://www.healthychildren.org/English/ages-stages/baby/formula-feeding/Pages/Why-Formula-Instead-of-Cows-Milk.aspx` |
| 15 | `child-growth-development.md` | `#infant-nutrition` | 標準嬰兒配方奶（全奶，常見濃度 14%）每 30 mL(1 oz)約含 20 kcal（約 0.67 kcal/mL）；半奶（濃度減半，如 7%）每 30 mL 熱量亦減半為約 10 kcal | 依國考 `115-3_OP_045` 換算，請核對台灣標準沖泡參考值 |
| 16 | `child-growth-development.md` | `#toddler-school-nutrition` | 衛生福利部國民健康署建議 6–17 歲兒童及青少年每日應累積 60 分鐘以上中度至費力身體活動，每週至少 3 天包含肌力與骨質強化活動 | **待核對**官方指引細頁網址（`https://www.hpa.gov.tw/`） |
| 17 | `neonatal-disorders.md` | `#transport` | 轉送前穩定原則（S.T.A.B.L.E. 概念）：Sugar、Temperature、Airway、Blood pressure、Lab work、Emotional support | **待核對**官方網址 |
| 18 | `pulse-blood-pressure.md` | `#pediatric-vital-signs` | 壓脈帶寬約上臂長度 2/3（或約上臂周徑 40%，氣囊長覆蓋周徑 80–100%）；1 歲以上兒童下肢（膕動脈）收縮壓約比上肢（肱動脈）高出 10–20 mmHg | **待核對**（國考 `112-2_OP_045` 正確選項寫約 20 mmHg） |
| 19 | `end-of-life-care.md` | `#death-concept` | Kane（克恩，1979）研究：探討 3–12 歲兒童對死亡概念的組成要素…約 8 歲以上多能一致展現較接近成人的核心概念 | `https://doi.org/10.1080/00221325.1979.10533406` |
| 20 | `end-of-life-care.md` | `#dying-child-care` | 未成年病童的「不施行心肺復甦術」(DNR)同意書由法定代理人簽署，沒有「滿 7 歲須自行簽署」的規定 | `https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020066` |

## 七、Muse＋Gemini 起稿清單

無（本包 29 個候選缺口均為已有段直連或輕量概念／數字補齊，無單篇龐大缺口需另行起稿）。
