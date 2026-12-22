# 09_兒科 Ch13～Ch18（453～458）製作與缺口分流報告

- **製作角色**：Antigravity Helium high
- **分支**：`helium-ped-453-458`（基於 `helium-ped-447-452` `1115b058`）
- **範圍**：`content/chapter-reading/09_兒科/` 第 453～458 章（第 87 節，兒科全科 18 章收尾包）
- **保護範圍**：未修改 `approved.json`；未動到 67 個已放行章（行政 403～410、基護 385～402、精神 459～471、社區 472～486、產科 428～440）與既有 `review` 兒科 12 章（441～452）之 `sourceDigest`（`PROTECTED CHECKED: 79, PROTECTED FAILS: 0`）

## 一、各章狀態與摘要

| 章號 | 章名 | revision | sourceDigest | 引用段數 | 精選題數 | 零題子節 | pending | 導讀 | status |
|---:|---|---|---|---:|---:|---:|---:|---|---|
| 453 | Ch13 兒童神經系統疾病 | `rev-453-1` | `d3f4a0b5efdb78bec26489a2ae024b58405731e915651eca62a2ebd240608890` | 21 | 18 | 1（`t-8101`） | 0 | `453/intro.md`（5 行） | `review` |
| 454 | Ch14 兒童免疫及肌肉骨骼系統疾病 | `rev-454-1` | `fd4104199adafecf6ccc2b84ff7bb6559cb940ed8a53f1748d2fbf6c44361b4c` | 37 | 17 | 6（`t-8110`、`t-8111`、`t-8112`、`t-8118`、`t-8120`、`t-8121`） | 0 | `454/intro.md`（5 行） | `review` |
| 455 | Ch15 兒童內分泌系統疾病與慢性病 | `rev-455-1` | `feefcbb093a19a39ccdc1a270dd0b7356cb5f6e55c3edf2820b02b5848a1a635` | 19 | 18 | 0 | 0 | `455/intro.md`（5 行） | `review` |
| 456 | Ch16 兒童事故傷害及其護理 | `rev-456-1` | `12551976d0c432915b19b82c633351786af655978e1a769df3a59f1261b00649` | 27 | 23 | 2（`t-8138`、`t-8139`） | 0 | `456/intro.md`（5 行） | `review` |
| 457 | Ch17 兒童、青少年發展及心理社會健康問題之護理 | `rev-457-1` | `353dddf6b0b7f6a7e57cdce8b7ae12e2a11e6933993c390b5728e77aafb486bc` | 27 | 19 | 3（`t-8146`、`t-8148`、`t-8149`） | 0 | `457/intro.md`（5 行） | `review` |
| 458 | Ch18 兒童癌症 | `rev-458-1` | `c17bb766409bdbc8d002a0c64fcd01cbab7a9960d1d0a4fe7f4af2ee74c8ebc7` | 21 | 19 | 0 | 0 | `458/intro.md`（5 行） | `review` |
| **合計** | **6 章** | — | — | **152** | **114** | **12** | **0** | **6 份（各 5 行）** | **`review`** |

- 所有父節（H2）皆設為 `items: []`，避免父子節重複展開同一知識段
- 全數精選題皆確認無重複（`dupP=0`）、無錯題（`badP=0`）、無重複來源（`dupSrc=0`），已排除附圖題（`106-1_OP_077`、`108-2_OP_080`、`109-2_OP_079`、`115-2_OP_018`、`113-2_OP_043`、`111-1_OP_042`、`112-1_OP_071`）、送分題（`111-2_OP_043`）與舊版兩指壓胸題（`111-2_OP_044`）

## 二、18 個候選缺口分流結果（全科歸零）

`09_兒科` 全科 18 章候選缺口從 61 → 32 → 18 → **0**

| 章號 | 節鍵 | 題庫小節 | 分流方式 | 對應知識錨點 |
|---:|---|---|---|---|
| 453 | `t-8101` | 解剖生理特徵(腦、腦神經、脊髓、腦脊髓膜、循環與灌流) | 既有段直連 | `brain-anatomy#meninges-csf`、`#blood-supply`、`#cerebellum`、`cranial-nerves#overview` |
| 453 | `t-8107` | 重症肌無力 | 既有段直連 | `neuromuscular-demyelinating#myasthenia-gravis` |
| 453 | `t-8108` | 頭部外傷、脊髓損傷 | 既有段直連 | `head-injury#types`、`#nursing`、`spinal-cord-injury#immobilization`、`#spinal-neurogenic-shock` |
| 454 | `t-8109` | 自體免疫疾病(SLE) | 既有段直連 | `sle#clinical`、`#treatment`、`#nursing`、`child-adolescent-mental-health#chronic-illness` |
| 454 | `t-8110` | 免疫解剖生理特徵與評估 | 既有段直連 | `immune-system-basics#three-lines`、`#innate-vs-adaptive`、`#lymphoid-organs`、`#newborn` |
| 454 | `t-8111` | 過敏反應(過敏性鼻炎、食物過敏、類過敏性紫斑、溼疹) | 既有直連＋輕量補寫 | `hypersensitivity-reactions#type-1-diseases`、`allergic-rhinitis#clinical`、`autoimmune-diseases#iga-vasculitis`（新增） |
| 454 | `t-8112` | 免疫功能缺失疾病 | 既有段直連 | `primary-immunodeficiency#comparison`、`#nursing` |
| 454 | `t-8118` | 肌肉骨骼解剖生理特徵與評估 | 既有段直連 | `skeletal-system#long-bone`、`#bone-cells`、`#ossification`、`#joint-types`、`#synovial` |
| 454 | `t-8120` | 接觸性皮膚炎、脂漏性皮膚炎 | 既有直連＋輕量補寫 | `allergic-contact-dermatitis-latex#acd-clinical`、`#acd-treatment`、`skin-diseases#seborrheic-dermatitis`（新增） |
| 454 | `t-8121` | 異位性皮膚炎、藥物反應 | 既有直連＋輕量補寫 | `hypersensitivity-reactions#atopy`、`skin-diseases#drug-reactions`（新增） |
| 455 | `t-8125` | 腦下腺分泌異常 | 既有段直連 | `pituitary-disorders#gh-deficiency`、`#gh-excess`、`diabetes-insipidus-siadh#comparison`、`#di-manifestations`、`#water-deprivation-test`、`#di-nursing`、`#siadh-manifestations`、`#siadh-nursing` |
| 456 | `t-8134` | 溺水、咬傷、出血性傷害 | 既有直連＋輕量補寫 | `emergency-nursing#drowning-first-aid`、`#drowning-ed`、`#hypothermia`、`#snake-types`、`#first-aid`、`#ed-management`、`pediatric-injuries#animal-bites`（新增） |
| 456 | `t-8138` | 身體各系統的變化與護理重點 | 既有段直連 | `cpr#activation`、`emergency-nursing#primary-survey` |
| 456 | `t-8139` | 急救藥物 | 既有段直連 | `adrenergic-agonists#epinephrine`、`cpr#acls` |
| 457 | `t-8146` | 物質濫用、認知障礙症 | 既有段直連 | `substance-use-disorders#opioids`、`#stimulants`、`#nursing-principles`、`delirium#core-features`、`dementia#cognitive-symptoms`、`#stages` |
| 457 | `t-8148` | 兒童虐待：對兒童身心的影響與診斷性檢查護理 | 既有段直連 | `family-violence#child-dv-impact`、`#child-abuse-nursing` |
| 457 | `t-8149` | 兒童虐待：預防受虐事件發生之策略 | 既有段直連 | `family-violence#mandatory-reporting` |
| 458 | `t-8154` | 流行病學與病因病理 | 既有直連＋輕量補寫 | `pediatric-cancers#epidemiology`（新增）、`cancer#epidemiology` |

- **空區塊清理**：將 15 處原本只指到無本文父 H2 的引用全數改列具體子 H3（維持 `includeChildren: false`），`check-chapter-reading.mjs --baseline` 警告與空區塊歸零
- **Muse＋Gemini 起稿清單**：無（未開新頁；原建議新頁之皮膚疾病已由 `allergic-contact-dermatitis-latex`、`hypersensitivity-reactions` 與 `skin-diseases` 覆蓋）

## 三、修改之知識頁（均置於 `## 綜合考題 {#questions}` 之前，零影響既有 H2 編號）

1. `content/knowledge/disease/skin-diseases.md`：新增 `## 脂漏性皮膚炎與乳痂 {#seborrheic-dermatitis}`、`## 兒童藥物疹與嚴重皮膚不良反應 {#drug-reactions}`
2. `content/knowledge/disease/autoimmune-diseases.md`：新增 `## 類過敏性紫斑（IgA 血管炎） {#iga-vasculitis}`
3. `content/knowledge/care/pediatric-injuries.md`：新增 `## 動物咬傷 {#animal-bites}`（附 `111-2_OP_046`）
4. `content/knowledge/disease/pediatric-cancers.md`：新增 `## 兒童癌症流行病學與病因 {#epidemiology}`（將 `110-1_OP_070` 自 `#questions` 移入以避免重複）

## 四、受影響已放行／既有 review 章號

- **無**（`PROTECTED CHECKED: 79, PROTECTED FAILS: 0`，含 67 個已放行章與 441～452）

## 五、驗收結果

- `python3 scripts/normalize-punctuation.py`（4 份異動 md 檔）：`dry-run：0 個檔、0 行有變動`、`括號裡有括號(全部)(0)`
- `node scripts/build-knowledge.mjs`：434 篇、6,361 知識點、4,724 連結、62 嵌入、3,211 考題欄位、162/162 章全部涵蓋、9,210 題一致
- `node scripts/chapter-skeleton.mjs 09_兒科 --dry-run --report`：`09_兒科 共 18 章，候選缺口 0 節`
- `node scripts/build-chapter-reading.mjs`：公開 67、預覽 2、來源異動 `[ '453', '454', '455', '456', '457', '458' ]`
- `node --test scripts/chapter-skeleton.test.mjs`：7/7 pass、0 fail
- `node scripts/check-chapter-reading.mjs --baseline`：`12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過`、`章節閱讀檢查通過，放行 67 章，未列入清單警告 0 筆`
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 UpToDate 匯出檔，僅執行形似字元檢查）
- `npx tsc --noEmit` & `pnpm lint`：`tsc` exit 0（`TSC OK`）；`pnpm lint` exit 0（0 errors，5 個既有警告位於未異動之 `scripts/e3-zero-check.mjs`、`scripts/table-merge.mjs`）

## 六、逐行核源單（供 Neon high 複核，共 3 行）

| 檔案／錨點 | 待核對敘述（含數字／時程／指引標準） | 核源方向 |
|---|---|---|
| `skin-diseases.md#seborrheic-dermatitis` | 嬰兒脂漏性皮膚炎（乳痂）「多數於 6–12 個月前自行改善」 | UpToDate / AAP 嬰兒脂漏性皮膚炎自然病程月齡 |
| `autoimmune-diseases.md#iga-vasculitis` | 類過敏性紫斑（IgA 血管炎）急性期後「密切監測尿液常規（血尿／蛋白尿）與血壓追蹤數月」 | KDIGO / 兒科風濕指引之 IgA 血管炎腎臟追蹤期（如 6 個月） |
| `pediatric-cancers.md#epidemiology` | 台灣「1–14 歲兒童與青少年主要死因之一（僅次於事故傷害等前位死因）」 | 衛生福利部最新年度死因統計（1–14 歲死因排名） |
