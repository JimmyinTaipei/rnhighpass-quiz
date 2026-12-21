# 01_生解 全科 14 章（325～338）製作與缺口分流報告

- **製作角色**：Antigravity Helium high（主線統籌；讀寫分離／兩階段並行，派出 3 位 `self` subagent 平行撰寫 `325～329`、`330～334`、`335～338`）
- **分支**：`helium-anat-all`（基於 `main` `fc02fef9`）
- **範圍**：`content/chapter-reading/01_生解/` 全科 14 章（`325～338`）與 13 篇知識頁（共 32 個新增獨立 H2）
- **保護範圍**：未修改 `approved.json`；未動到既有 102 章（67 章 `approved`、35 章 `review`）之任何既有 H2／H3、`#summary` 與 `sourceDigest`（**`PROTECTED CHECKED: 102, PROTECTED FAILS: 0`**）

---

## 一、14 章摘要表（全科 `status: "review"` v1）

| 章號 | 章名 | revision | sourceDigest | 引用段數（含共讀） | 共讀 `sharedAt` | 精選題數 | 零題子節（非綜合） | pending | 導讀 | status |
|---:|---|---|---|---:|---:|---:|---:|---:|---|---|
| 325 | 緒論、細胞組織與生化 | `rev-325-1` | `b514be6d9eb064fcbca7b51cdb6f371f01cabede450c30d8b7d3f8c3c0b312db` | 18 | 3 | 26 | 6 | 0 | `325/intro.md`（5 行） | `review` |
| 326 | 皮膚系統 | `rev-326-1` | `32169da6c27e23a1c27a97461d1016f634889c5b80bbba361414fafe585fef31` | 17 | 8 | 17 | 1 | 0 | `326/intro.md`（5 行） | `review` |
| 327 | 骨骼系統與關節 | `rev-327-1` | `e28bbb84a22d1b71ab78ba588af44bf458d58dba8b9fc84da07da771dc57e5ec` | 36 | 13 | 31 | 13 | 0 | `327/intro.md`（5 行） | `review` |
| 328 | 肌肉系統 | `rev-328-1` | `b8add34a32df2e5240a5e2732c6fd23212459f24399a33c243b8320105a62922` | 20 | 3 | 39 | 4 | 0 | `328/intro.md`（5 行） | `review` |
| 329 | 神經系統 | `rev-329-1` | `db7c8c32d50c48f0ec40fb03093aa8e1e93d50c50328eec2ef3774d5b5ab1ff1` | 68 | 1 | 63 | 1 | 0 | `329/intro.md`（5 行） | `review` |
| 330 | 感覺器官 | `rev-330-1` | `57f394fc01a308bd349499952a4ef93ea01213ad7ad387fafa0a11489919fa0e` | 20 | 2 | 23 | 5 | 0 | `330/intro.md`（5 行） | `review` |
| 331 | 血液、心血管與淋巴系統 | `rev-331-1` | `414a620f4e507cddcf4dd9df5f4fa3e6ba0120d347487f0a1c5cf9b55b8520c2` | 53 | 4 | 52 | 4 | 0 | `331/intro.md`（5 行） | `review` |
| 332 | 呼吸系統 | `rev-332-1` | `635d2c515954be8c629073dc4e4d2577628344ab83d13655ff96f9a4d5bbac7a` | 26 | 3 | 31 | 2 | 0 | `332/intro.md`（5 行） | `review` |
| 333 | 消化系統 | `rev-333-1` | `a7fc663d6de5a39a39d94ab6996765df9bdcec29310118ab9de69165fe2863da` | 45 | 7 | 70 | 4 | 0 | `333/intro.md`（5 行） | `review` |
| 334 | 泌尿系統 | `rev-334-1` | `a8ad9e1c6f6a9d91bde7228d5c15011c90d4d914234501c25860f8b30f55ca16` | 20 | 5 | 39 | 2 | 0 | `334/intro.md`（5 行） | `review` |
| 335 | 體液、電解質與酸鹼平衡 | `rev-335-1` | `bb0a355bac7a29f630cedf53c4a69ac9067ab6490d65ef5c0bc72e5e312103f4` | 22 | 5 | 22 | 1 | 0 | `335/intro.md`（4 行） | `review` |
| 336 | 內分泌系統 | `rev-336-1` | `88fe42531437810273d4fc60c022550cd510ede55f1c1dd182c23c7fcd980c1d` | 38 | 1 | 56 | 0 | 0 | `336/intro.md`（5 行） | `review` |
| 337 | 生殖系統 | `rev-337-1` | `14769c9f8d411a54e2c705f9967aa730652a964b946f88efacd54a86477cfc97` | 23 | 5 | 37 | 1 | 0 | `337/intro.md`（4 行） | `review` |
| 338 | 胚胎學 | `rev-338-1` | `25c8363b9712b62ada7aee6bfd3a699b5a726910e8e2f85a4ff5f31fa4997563` | 21 | 3 | 25 | 1 | 0 | `338/intro.md`（4 行） | `review` |
| **合計** | **14 章** | — | — | **427** | **63** | **531** | **45** | **0** | **14 份（4～5 行）** | **`review`** |

- 所有父 H2 皆設為 `items: []`、`practiceIds: []`；`綜合題型` 父子節設為 `practice-only`
- 未填 `reviewedBy`、`reviewedAt`
- 全科 `dupP = 0`（同章精選題零重複）、`dupSrc = 0`（未標 `sharedAt` 之同章來源零重複）、`pending = 0`、空區塊 `0`
- 64 個候選缺口分流結果：**26 節已有段直連、38 節概念補寫（收整為 32 個獨立新 H2）、0 節需另開 Muse＋Gemini 起稿**

---

## 二、64 個候選缺口分流總表（全科歸零）

### Ch01–Ch05（`325～329`，28 節：12 節已有段直連、16 節概念補寫 → 10 個獨立新 H2）

| 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---|---:|---|---|
| 325 | `t-6465` | 人體組織構造總論>解剖學與生理學之定義 | 0＋0 | 概念補寫 | `cell-structure-function#anatomy-physiology-basics` |
| 325 | `t-6473` | 化合物與生命過程>無機化合物 | 0＋0 | 概念補寫 | `cell-structure-function#inorganic-compounds` |
| 325 | `t-6475` | 人體四大基本組織>結締組織 | 0＋0 | 概念補寫 | `cell-structure-function#connective-tissue` |
| 325 | `t-6476` | 人體四大基本組織>肌肉組織 | 0＋0 | 已有段 | `muscular-system#muscle-types` |
| 325 | `t-6477` | 人體四大基本組織>神經組織 | 0＋0 | 已有段 | `neuron-synapse#neuron-types`、`#glia` |
| 325 | `t-6478` | 膜的分類>膜的分類 | 0＋0 | 概念補寫 | `cell-structure-function#body-membranes` |
| 326 | `t-6482` | 皮膚之構造>皮下組織 | 0＋0 | 已有段 | `skin#dermis` |
| 326 | `t-6483` | 皮膚之功能>體溫調節作用 | 0＋9 | 已有段 | `body-temperature#heat-loss`、`#regulation` |
| 326 | `t-6485` | 皮膚之功能>保護與免疫作用 | 1＋0 | 已有段 | `skin#functions`、`#epidermal-cells` |
| 326 | `t-6488` | 表皮之衍生物>毛髮 | 1＋0 | 已有段 | `skin#hair-nails`、`autonomic-nervous-system#effects` |
| 327 | `t-6491` | 骨骼組織總論>骨骼之功能 | 0＋0 | 已有段 | `skeletal-system#functions` |
| 327 | `t-6492` | 顱骨>顱縫與囟門 | 0＋4 | 已有段 | `labor-process#fetal-skull` |
| 327 | `t-6496` | 脊柱>頸部區域特殊脊椎骨 | 0＋0 | 已有段 | `skeletal-system#vertebral-column`、`spinal-cord-spinal-nerves#vertebrae` |
| 327 | `t-6497` | 脊柱>薦骨與尾骨 | 0＋0 | 概念補寫 | `skeletal-system#sacrum-coccyx` |
| 327 | `t-6499` | 胸廓>胸骨 | 0＋0 | 已有段 | `skeletal-system#thorax` |
| 327 | `t-6502` | 上肢骨骼>肩帶（鎖骨、肩胛骨） | 0＋0 | 已有段 | `skeletal-system#upper-limb` |
| 327 | `t-6503` | 上肢骨骼>腕骨、掌骨及指骨 | 0＋0 | 概念補寫 | `skeletal-system#hand-foot-arches` |
| 327 | `t-6508` | 下肢骨骼>跗骨、蹠骨及趾骨 | 0＋0 | 概念補寫 | `skeletal-system#hand-foot-arches`（共讀） |
| 327 | `t-6509` | 下肢骨骼>足弓 | 0＋0 | 概念補寫 | `skeletal-system#hand-foot-arches`（共讀） |
| 327 | `t-6512` | 關節系統>關節之功能性與結構性分類 | 0＋0 | 概念補寫 | `skeletal-system#joint-types`、`#fibrous-cartilaginous-joints` |
| 327 | `t-6513` | 關節系統>纖維性關節 | 0＋0 | 概念補寫 | `skeletal-system#fibrous-cartilaginous-joints`（共讀） |
| 327 | `t-6514` | 關節系統>軟骨性關節 | 0＋0 | 概念補寫 | `skeletal-system#fibrous-cartilaginous-joints`（共讀） |
| 327 | `t-6516` | 骨骼之分類>中軸骨與附肢骨 | 0＋0 | 概念補寫 | `skeletal-system#axial-appendicular` |
| 328 | `t-6519` | 肌肉組織總論>肌肉組織之特性 | 0＋0 | 概念補寫 | `muscular-system#muscle-properties-fascia` |
| 328 | `t-6521` | 骨骼肌組織構造>骨骼肌之神經及血液分布 | 4＋0 | 已有段 | `neuron-synapse#neuromuscular-junction`、`#nmj-disorders` |
| 328 | `t-6522` | 骨骼肌組織構造>筋膜與結締組織成分 | 0＋0 | 概念補寫 | `muscular-system#muscle-properties-fascia`（共讀） |
| 328 | `t-6527` | 肌肉之收縮生理>運動單位 | 0＋0 | 概念補寫 | `muscular-system#motor-unit-all-or-none` |
| 328 | `t-6528` | 肌肉之收縮生理>全或無定律 | 0＋0 | 概念補寫 | `muscular-system#motor-unit-all-or-none`（共讀） |

### Ch06–Ch10（`330～334`，28 節：8 節已有段直連、20 節概念補寫 → 20 個獨立新 H2）

| 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---|---:|---|---|
| 330 | `t-6564` | 感覺總論與體感覺>感覺之定義與接受體 | 0＋0 | 概念補寫 | `special-senses#sensory-receptors` |
| 330 | `t-6565` | 感覺總論與體感覺>本體感覺（作用、接受體種類、傳導） | 0＋0 | 概念補寫 | `special-senses#proprioception` |
| 330 | `t-6567` | 嗅覺與味覺>嗅覺上皮與嗅覺傳導 | 0＋0 | 概念補寫 | `special-senses#olfaction` |
| 330 | `t-6574` | 聽覺與平衡>外耳 | 0＋0 | 概念補寫 | `special-senses#external-ear` |
| 330 | `t-6575` | 聽覺與平衡>內耳 | 0＋0 | 概念補寫 | `special-senses#inner-ear` |
| 331 | `t-6580` | 血液>血液之物理特性 | 0＋0 | 概念補寫 | `blood-hemostasis#physical-properties` |
| 331 | `t-6581` | 血液>血液之功能 | 0＋0 | 概念補寫 | `blood-hemostasis#blood-functions` |
| 331 | `t-6582` | 心臟>心臟之構造 | 9＋1 | 已有段 | `cardiac-output#structure`、`#valves` |
| 331 | `t-6583` | 心臟>心輸出量與心跳速率調控 | 6＋8 | 已有段 | `cardiac-output#determinants`、`#preload`、`#afterload`、`#contractility`、`#autonomic` |
| 331 | `t-6585` | 心臟>心臟傳導系統與心電圖 | 10＋6 | 已有段 | `cardiac-output#conduction`、`#myocyte`（共讀）、`ecg#components` |
| 331 | `t-6586` | 心臟>心臟之血液供應 | 5＋0 | 已有段 | `coronary-circulation#anatomy`、`#diastolic-filling`、`#collateral` |
| 331 | `t-6587` | 心臟>心包膜 | 2＋0 | 概念補寫 | `cardiac-output#pericardium` |
| 331 | `t-6590` | 血管與循環路線>循環檢查（脈搏、血壓） | 3＋8 | 已有段 | `hypertension#influencing-factors`、`pulse-blood-pressure#pulse-characteristics`、`#pulse-sites`、`#bp-steps`、`blood-pressure-regulation#map`（共讀） |
| 331 | `t-6597` | 淋巴系統>淋巴與組織間液 | 0＋0 | 概念補寫 | `immune-system-basics#lymph-interstitial-fluid` |
| 331 | `t-6598` | 淋巴系統>乳房的淋巴引流 | 0＋0 | 概念補寫 | `immune-system-basics#breast-lymphatic-drainage` |
| 332 | `t-6604` | 呼吸器官>鼻 | 0＋0 | 概念補寫 | `respiratory-anatomy#nose` |
| 332 | `t-6605` | 呼吸器官>咽 | 0＋0 | 概念補寫 | `respiratory-anatomy#pharynx` |
| 332 | `t-6611` | 呼吸控制>神經控制 | 1＋1 | 已有段 | `gas-exchange-transport#chemoreceptors`、`#other-factors`、`respiratory-anatomy#lungs`（共讀） |
| 333 | `t-6623` | 胃>胃內的消化作用 | 0＋0 | 概念補寫 | `gi-anatomy-physiology#gastric-digestion` |
| 333 | `t-6624` | 胃>吸收作用及胃的排空 | 0＋0 | 概念補寫 | `gi-anatomy-physiology#gastric-absorption-emptying` |
| 333 | `t-6628` | 胰臟>胰液分泌的調節 | 0＋0 | 概念補寫 | `liver-biliary-pancreas#pancreatic-secretion-regulation` |
| 333 | `t-6638` | 小腸>小腸分泌作用的調節 | 0＋0 | 概念補寫 | `gi-anatomy-physiology#small-intestine-secretion-regulation` |
| 333 | `t-6641` | 大腸>常見疾病 | 0＋3 | 已有段 | `bowel-elimination#constipation`、`#diarrhea`、`#stoma-sites` |
| 333 | `t-6642` | 大腸>吸收作用及糞便形成 | 0＋2 | 概念補寫 | `bowel-elimination#functions`、`#stool-characteristics`、`gi-anatomy-physiology#colon-absorption-microbiota` |
| 333 | `t-6643` | 大腸>大腸內的消化作用 | 0＋1 | 已有段 | `bowel-elimination#motility` |
| 333 | `t-6644` | 營養物質的代謝>營養物質的代謝 | 0＋1 | 概念補寫 | `nutrition-assessment-diets#macronutrients`、`gi-anatomy-physiology#nutrient-metabolism` |
| 334 | `t-6649` | 腎臟解剖學>血液供應與神經分布 | 0＋0 | 概念補寫 | `kidney-urinary-physiology#blood-supply-innervation` |
| 334 | `t-6650` | 腎臟解剖學>腎的再生 | 0＋0 | 概念補寫 | `kidney-urinary-physiology#renal-regeneration` |

### Ch11–Ch14（`335～338`，8 節：6 節已有段直連、2 節概念補寫 → 2 個獨立新 H2）

| 章號 | 節鍵 | 題庫小節 | 主＋跨 | 分流 | 採用 `slug#anchor` |
|---:|---|---|---:|---|---|
| 335 | `t-6668` | 電解質>電解質之定義與功能 | 0＋0 | 已有段 | `electrolytes-overview#overview-table` |
| 337 | `t-6707` | 女性生殖系統>女性生殖系統器官總論 | 0＋0 | 概念補寫 | `female-reproductive-system#organ-overview` |
| 337 | `t-6715` | 女性生殖系統>胎盤 | 1＋1 | 已有段 | `fertilization-embryology#placenta`、`endocrine-overview#placenta` |
| 338 | `t-6717` | 胎兒附屬構造>卵黃囊 | 0＋2 | 已有段 | `fertilization-embryology#membranes`、`blood-hemostasis#hematopoiesis`、`immune-system-basics#tissue-macrophages` |
| 338 | `t-6721` | 各系統的胚胎發育起源>內分泌系統之胚胎起源 | 0＋2 | 已有段 | `endocrine-overview#glands` |
| 338 | `t-6723` | 胎兒生長與生理發育>胎兒循環之建立 | 1＋5 | 已有段 | `blood-vessels#fetal-circulation`、`#transition` |
| 338 | `t-6727` | 受精與著床>卵裂與囊胚形成 | 0＋1 | 已有段 | `fertilization-embryology#implantation`、`infertility#art` |
| 338 | `t-6730` | 胚層分化與器官形成期>三胚層之形成 | 0＋0 | 概念補寫 | `fertilization-embryology#gastrulation` |

---

## 三、知識頁補寫明細（13 篇、共 32 個獨立新 H2）

主線合併時已完成兩項統整修正：
1. `cell-structure-function.md` `#inorganic-compounds` 原草稿誤寫無效連結 `[[acid-base-balance]]`，已修正為實際存在之 `[[abg]]`
2. 將 `p2` 各表格統一包裝為 `:::table{#kb-<slug>-<anchor> title="..."}` 格式以對齊全庫慣例，並執行 `normalize-punctuation.py --write`（僅修正 `skeletal-system.md` 新增段 5 行括號）

| 知識頁（`content/knowledge/physiology/`） | 插入位置 | 新增 H2 錨點數 | 錨點清單 |
|---|---|---:|---|
| `cell-structure-function.md` | `## 綜合考題 {#questions}` 前 | 4 | `#anatomy-physiology-basics`、`#inorganic-compounds`、`#connective-tissue`、`#body-membranes` |
| `skeletal-system.md` | `## 失調時 {#dysregulation}` 前 | 4 | `#axial-appendicular`、`#sacrum-coccyx`、`#hand-foot-arches`、`#fibrous-cartilaginous-joints` |
| `muscular-system.md` | `## 失調時 {#dysregulation}` 前 | 2 | `#muscle-properties-fascia`、`#motor-unit-all-or-none` |
| `special-senses.md` | `## 綜合考題 {#questions}` 前 | 5 | `#sensory-receptors`、`#proprioception`、`#olfaction`、`#external-ear`、`#inner-ear` |
| `blood-hemostasis.md` | `## 失調時 {#dysregulation}` 前 | 2 | `#physical-properties`、`#blood-functions` |
| `cardiac-output.md` | `## 自主神經對心臟的影響 {#autonomic}` 後 | 1 | `#pericardium` |
| `immune-system-basics.md` | `## 綜合考題 {#questions}` 前 | 2 | `#lymph-interstitial-fluid`、`#breast-lymphatic-drainage` |
| `respiratory-anatomy.md` | `## 綜合考題 {#questions}` 前 | 2 | `#nose`、`#pharynx` |
| `gi-anatomy-physiology.md` | `## 失調時 {#dysregulation}` 前 | 5 | `#gastric-digestion`、`#gastric-absorption-emptying`、`#small-intestine-secretion-regulation`、`#colon-absorption-microbiota`、`#nutrient-metabolism` |
| `liver-biliary-pancreas.md` | `## 失調時 {#dysregulation}` 前 | 1 | `#pancreatic-secretion-regulation` |
| `kidney-urinary-physiology.md` | `## 相關頁面 {#related}` 前 | 2 | `#blood-supply-innervation`、`#renal-regeneration` |
| `female-reproductive-system.md` | `## 綜合考題 {#questions}` 前 | 1 | `#organ-overview` |
| `fertilization-embryology.md` | `## 綜合考題 {#questions}` 前 | 1 | `#gastrulation` |

---

## 四、逐行核源單（供後續權威來源抽核，共 25 列）

| # | 目標頁 | 錨點 | 原句 | 建議核對來源／狀態 |
|---:|---|---|---|---|
| 1 | `cell-structure-function` | `#inorganic-compounds` | 成人體內水分約占體重 60%（依年齡與性別略有差異） | OpenStax A&P 2e Ch26 |
| 2 | `cell-structure-function` | `#inorganic-compounds` | 成人動脈血正常 pH 約維持在 7.35–7.45 | OpenStax A&P 2e Ch26（與本站 `abg` 一致） |
| 3 | `skeletal-system` | `#axial-appendicular` | 成人全身骨骼共約 206 塊（中軸骨 80＋附肢骨 126） | OpenStax A&P 2e Ch7–Ch8 |
| 4 | `skeletal-system` | `#sacrum-coccyx` | 薦骨由 5 塊薦椎癒合而成；尾骨由 3–5 塊尾椎癒合而成 | OpenStax A&P 2e Ch7（與同頁 `#vertebral-column` 一致） |
| 5 | `skeletal-system` | `#hand-foot-arches` | 單側手骨 27 塊（腕 8、掌 5、指 14）；單側足骨 26 塊（跗 7、蹠 5、趾 14） | OpenStax A&P 2e Ch8 |
| 6 | `muscular-system` | `#motor-unit-all-or-none` | 一條運動神經元支配數百至上千條肌纖維（如股四頭肌、臀大肌） | **待核對**（OpenStax A&P 2e Ch10 具體上限表述） |
| 7 | `special-senses` | `#external-ear` | 外耳道：外 1/3 軟骨部、內 2/3 骨部；成人與 3 歲以上兒童向後上方、3 歲以下嬰幼兒向後下方牽拉 | 待核對（OpenStax A&P 2e／兒科耳鏡檢查標準指引） |
| 8 | `blood-hemostasis` | `#physical-properties` | 總血量約占體重 7–8%（成人男性約 5–6 L，女性約 4–5 L） | 待核對（OpenStax A&P 2e Ch18） |
| 9 | `blood-hemostasis` | `#physical-properties` | pH 7.35–7.45；比重約 1.050–1.060；黏稠度約為水的 3–5 倍；溫度約 38°C；血漿滲透壓約 275–295 mOsm/kg H₂O | 待核對（OpenStax A&P 2e Ch18／Guyton & Hall） |
| 10 | `cardiac-output` | `#pericardium` | 心包腔內含約 15–50 mL 淡黃色漿液作為潤滑 | 待核對（StatPearls: Anatomy, Thorax, Pericardium） |
| 11 | `immune-system-basics` | `#lymph-interstitial-fluid` | 大部分（約 85–90%）液體在靜脈端重吸收回微血管；剩餘（約 10–15%）進入微淋巴管 | 待核對（OpenStax A&P 2e Ch20/21／Guyton & Hall） |
| 12 | `immune-system-basics` | `#breast-lymphatic-drainage` | 腋下淋巴結約 75%、內乳（胸骨旁）淋巴結約 20–25% | 待核對（StatPearls: Anatomy, Thorax, Mammary Gland） |
| 13 | `gi-anatomy-physiology` | `#gastric-digestion` | 唾液澱粉酶於 pH 降至 4 以下即失活 | 待核對（Guyton & Hall／StatPearls: Physiology, Digestion） |
| 14 | `gi-anatomy-physiology` | `#gastric-absorption-emptying` | 一般混合餐食進入小腸約需 2–4 小時 | 待核對（StatPearls: Physiology, Gastric Emptying） |
| 15 | `gi-anatomy-physiology` | `#colon-absorption-microbiota` | 每日自迴腸流入約 1–2 公升液態食糜，濃縮成約 200–250 mL 糞便 | 待核對（與同頁 `#large-intestine` 既有資料核對） |
| 16 | `kidney-urinary-physiology` | `#blood-supply-innervation` | 雙腎接收約 20–25% 心輸出量（總腎血流量約 1,100–1,200 mL/min） | 待核對（OpenStax A&P 2e Ch25／Guyton & Hall） |
| 17 | `kidney-urinary-physiology` | `#blood-supply-innervation` | 腎臟主要接受約 T10–L1 交感神經經腎神經叢支配 | 待核對（StatPearls: Anatomy, Abdomen and Pelvis, Kidneys） |
| 18 | `female-reproductive-system` | `#organ-overview` | 卵巢動脈直接源自腹主動脈；子宮動脈、陰道動脈與陰部內動脈源自髂內動脈 | OpenStax A&P 2e（待核對中文譯詞） |
| 19 | `female-reproductive-system` | `#organ-overview` | 腹膜反摺形成膀胱子宮陷凹與直腸子宮陷凹（道格拉斯陷凹，為仰臥位骨盆腔最低處） | 待核對（OpenStax A&P 2e／Gray's Anatomy） |
| 20 | `female-reproductive-system` | `#organ-overview` | 外生殖器與會陰感覺與骨盆底橫紋肌運動主要經由陰部神經（體神經）傳導 | 待核對 |
| 21 | `fertilization-embryology` | `#gastrulation` | 第 2 週（雙板胚盤期）：內細胞團分化為上胚層與下胚層 | OpenStax A&P 2e Ch28 |
| 22 | `fertilization-embryology` | `#gastrulation` | 第 3 週初（約第 14–16 天）：上胚層中線尾端增厚出現原條與原結 | 待核對（部分教材寫約第 15 天或第 14–16 天） |
| 23 | `fertilization-embryology` | `#gastrulation` | 外胚層、中胚層與內胚層皆源自上胚層，原本的下胚層被新移行的內胚層取代 | 待核對 |
| 24 | `fertilization-embryology` | `#gastrulation` | 脊索在脊椎發育完成後大幅退化，成人體內僅於椎間盤髓核留存殘跡 | 待核對 |
| 25 | `electrolytes-overview`（既有頁註記） | `#overview-table` | 原表註明「參考值（待核對機構）」，本次未修改既有頁，僅提示留意 | https://medlineplus.gov/ency/article/003468.htm |

---

## 五、Muse＋Gemini 起稿清單

無（64 個候選缺口全數歸零）

---

## 六、驗證結果

- `normalize-punctuation.py --write`（13 篇修改檔）：1 檔 5 行括號調整完成
- `node scripts/build-knowledge.mjs`：434 篇、6400 個知識點（+32）、4738 條連結、660/660 H2、162/162 章涵蓋、9210 題一致
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 UpToDate 匯出檔，僅檢查形似字元）
- `node scripts/chapter-skeleton.mjs 01_生解 --dry-run --report`：`01_生解 共 14 章，候選缺口 0 節`
- `node scripts/build-chapter-reading.mjs`：公開 67、預覽 2、來源異動僅 `325～338`
- `node --test scripts/chapter-skeleton.test.mjs`：**7/7 通過**（0 失敗）
- `node scripts/check-chapter-reading.mjs --baseline`：**通過**（12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過；放行 67 章，未列入清單警告 0 筆）
- 嚴格 `collect(project)`：**`STRICT collect OK: total=116, warnings=0, PROTECTED CHECKED: 102, PROTECTED FAILS: 0`**；`ANAT 325-338 review verified: emptyBlocks=0`
- `npx tsc --noEmit`：**0 錯誤**
- `npm run lint`：**0 錯誤**（5 個既有警告位於未異動之 `scripts/e3-zero-check.mjs` 與 `scripts/table-merge.mjs`）
