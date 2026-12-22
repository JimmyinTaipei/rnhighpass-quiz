# 08_產科 Ch01～Ch07（428～434）章節頁製作報告

- 分支：`helium-ob-428-434`（自 `main` `59df9b2a` 開出）
- 交付範圍：`content/chapter-reading/08_產科/428.json`～`434.json` 與對應 `428/intro.md`～`434/intro.md`（皆為 `version: 1`、`status: "review"`，未填 `reviewedBy`／`reviewedAt`）
- 本科 Ch08～Ch13（435～440）：依步驟 1 先產生全科 13 章骨架 JSON，供第 80 節接續製作，本包未編輯正文、導讀與精選題
- 受影響已放行 39 章：**0 章**
- 受影響社區 15 章：**0 章**（詳見第四節 `vital-statistics#infant-causes` 置位說明）
- 開放名單：`content/chapter-reading/approved.json` 未修改；未開 dev server、未部署、未合併

## 一、各章狀態與摘要

| 章號 | 章名 | 版本／revision | 狀態 | `sourceDigest` | 節數 | 共讀節 | 零題子節 | 精選題 | `pending` |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|
| 428 | Ch01 緒論 | v1 / `rev-428-1` | `review` | `103d686e526588bd042aa6d4edb6a7b62daf52d817bf68c6c13aa6af916cb21b` | 14 | 1 | 2 | 16 | 0 |
| 429 | Ch02 生殖系統及受孕 | v1 / `rev-429-1` | `review` | `948d46b8f229e56cbc3630a7e5ab0d975ef8d1d0cd95e44f173f8dfa0f137ad3` | 21 | 0 | 4 | 19 | 0 |
| 430 | Ch03 妊娠期的診斷與評估 | v1 / `rev-430-1` | `review` | `acc8ae5c75c9fe2383a87cb7e749f4b9fbf0060f70a4ef449b6b3e411579edb1` | 21 | 1 | 2 | 37 | 0 |
| 431 | Ch04 妊娠期婦女的生理及心理變化 | v1 / `rev-431-1` | `review` | `415fb0ebf83e6f09a9a322bae2d46d6d7ab02f68d45c84a6d8813e4eb512929e` | 17 | 6 | 2 | 27 | 0 |
| 432 | Ch05 妊娠期之護理 | v1 / `rev-432-1` | `review` | `bf83e703611b19a4cbb4cc5c3a559027cedc6cf12390049c6bc0d931cd6dcb43` | 20 | 2 | 2 | 29 | 0 |
| 433 | Ch06 分娩過程與娩出階段 | v1 / `rev-433-1` | `review` | `32915912c1080ceddd2f10932b564fb12f19b2882e1da5bdf3369dea156bd161` | 18 | 2 | 2 | 22 | 0 |
| 434 | Ch07 待產及分娩期之護理評估及護理 | v1 / `rev-434-1` | `review` | `1c1396d5c6eb37134f81ec51d4cadba13285a28d0db59e1faacffa1e2b89b0bd` | 14 | 0 | 1 | 29 | 0 |
| **合計** | **Ch01～Ch07（7 章）** | — | **全數 `review`** | — | **125** | **12** | **15** | **179** | **0** |

## 二、調序、共讀與導讀摘要

1. **428**：依「定義與發展史 → 以家庭為中心 → 生命統計 → 護理角色與跨文化 → 倫理法律」調整 H2 順序；`t-7744` 共讀 `t-7745-1`（`obstetric-nursing-foundations#history`），`t-7746` 補齊 `gentle-birth`、`childbirth-education` 與跨科 `maternal-child-health#breastfeeding`，`t-7751` 補 `cultural-care`
2. **429**：依「女性生殖系統（外 → 內 → 乳房）→ 生殖內分泌 → 受精與胚胎分化 → 避孕與家庭計畫 → 不孕症與人工生殖」排序；跨科引用 `endocrine-overview#ovary`、`#placenta` 與 `sex-hormones#contraceptive-types`、`#contraceptive-contraindications`、`#emergency-contraception`，同章零重複展開
3. **430**：依「妊娠診斷與評估（徵象 → 驗孕 → GPA → 預產期）→ 產前檢查（時間表 → 實驗室檢查 → 檢查內容）→ 產前胎兒監測與診斷技術（超音波 → NST → CST → BPP → 雌三醇 → 母血篩檢 → CVS → 羊膜穿刺 → 遺傳諮詢）→ 綜合題型」排序；修正骨架誤配：`t-7776`（CVS）改指 `prenatal-assessment#diagnostic-tests`、`t-7779`（母血篩檢）改指 `#screening`、`t-7780`（羊膜穿刺）共讀 `t-7776-1`、`t-7777`（遺傳諮詢題 `112-1_OP_002`）指 `genetic-inheritance#genetic-counseling`；`t-7772` 串接 `perinatal-infections#prenatal-screening`、`hemoglobin-rbc#pregnancy-thalassemia`、`single-gene-disorders#thalassemia`、`hiv-aids#diagnosis`
4. **431**：`t-7793`（乳房）共讀 `t-7786-1`（`#reproductive`）；`t-7789`（泌尿）、`t-7788`（消化）共讀 `t-7794-1`（`#other-systems`）；`t-7791`（骨骼）、`t-7787`（內分泌）共讀 `t-7790-1`（`#skin-msk-endocrine`）；`t-7797` 共讀 `t-7795-1`（`#rubin-tasks`）；`t-7796` 補 `maternal-adaptation#family`
5. **432**：依「第一孕期 → 第二、三孕期不適 → 運動／會陰按摩／性生活／乳房照護／免疫接種 → 營養需求／飲食原則與文化／體重增加 → 生產教育／拉梅茲／疼痛理論／非藥物減痛 → 綜合題型」排序；`t-7809`、`t-7811` 共讀 `t-7810-1`（`#childbirth-preparation`），`t-7812` 指 `labor-pain-relief#theories`，`t-7801` 指 `perinatal-infections#pregnancy-vaccines`
6. **433**：依「影響分娩因素（產道 → 娩出物 → 力量 → 姿勢 → 精神）→ 分娩開始與產兆（學說 → 產兆與真假陣痛／破水檢查）→ 分娩機轉 → 分娩與娩出階段（第一～第四產程）→ 母體與胎兒反應」排序；`t-7819` 共讀 `t-7817-1`、`t-7821` 共讀 `t-7820-1`；`t-7823` 指新補 `labor-process#labor-onset-theories`
7. **434**：`t-7829`（母親評估）收 `#admission` 與 `#maternal-behavior`；`t-7828`（產程評估）收 `#vaginal-exam`、`#station`、`#contractions`；`t-7827`（胎兒評估）完整展開 `intrapartum-fetal-monitoring` 8 子段；`t-7832`（何時住院）指 `intrapartum-care#when-to-go`；`t-7831` 收實證照護與破水處理；`t-7830` 收第一～四產程、會陰切開／裂傷與陪產支持；`t-6206` 依疼痛因素 → 非藥物 → 全身性用藥 → 產科麻醉（`anesthetics`）→ 合併症（`#pdph`）排序
8. **導讀**：7 份 `intro.md` 均為 5 行，全以 `{{slug#summary|唯一行首}}` 引用知識頁原摘要，無情境故事與轉場語句

## 三、23 個候選缺口分流結案表

本包 23 個候選缺口**全數結案（0 pending）**：17 個為已有段直連、6 個於唯一知識頁輕量補齊（無需交 Muse＋Gemini 大篇幅起稿）。

| 章號 | 節鍵 | 題庫位置 | 主＋跨 | 分流結果 | 落點（唯一來源） |
|---:|---|---|---:|---|---|
| 428 | `t-7745` | 產科史的發展>定義 | 0＋0 | 概念類（已補） | `obstetric-nursing-foundations#history`（補產科／周產期護理定義與範圍） |
| 428 | `t-7750` | 母親及嬰兒生命統計>嬰兒死亡主因 | 0＋0 | 數字法規類（已補，標待核對） | `vital-statistics#infant-causes`（見第六節核源單） |
| 429 | `t-7752` | 生殖內分泌機轉>女性月經週期 | 0＋1 | 已有段 | `female-reproductive-system#menstrual-cycle`、`#ovulation-signs` |
| 429 | `t-7753` | 生殖內分泌機轉>荷爾蒙的作用 | 2＋0 | 已有段 | `endocrine-overview#ovary`、`#placenta` |
| 429 | `t-7757` | 受精與胚胎分化>雙胞胎與多胞胎的形成 | 0＋0 | 已有段 | `fertilization-embryology#twins` |
| 429 | `t-7759` | 女性生殖系統>外生殖器官 | 0＋0 | 已有段 | `female-reproductive-system#vulva` |
| 429 | `t-7764` | 避孕與家庭計畫>阻隔法 | 0＋0 | 已有段 | `family-planning#barrier` |
| 429 | `t-7765` | 避孕與家庭計畫>事後避孕 | 0＋2 | 已有段 | `sex-hormones#emergency-contraception` |
| 430 | `t-7772` | 產前檢查>產前實驗室檢查（血液、尿液） | 10＋0 | 已有段 | `perinatal-infections#prenatal-screening`、`hemoglobin-rbc#pregnancy-thalassemia`、`single-gene-disorders#thalassemia`、`hiv-aids#diagnosis` |
| 430 | `t-7774` | 產前檢查>產前檢查時間表 | 2＋1 | 已有段 | `maternal-child-health#prenatal` |
| 430 | `t-7782` | 產前胎兒監測與診斷技術>子宮收縮壓力試驗 | 0＋0 | 已有段 | `prenatal-assessment#cst` |
| 430 | `t-7783` | 產前胎兒監測與診斷技術>雌三醇測定 | 0＋0 | 概念＋數字類（已補，切點標待核對） | `prenatal-assessment#estriol`（見第六節核源單） |
| 431 | `t-7789` | 懷孕時生理變化>泌尿系統 | 3＋0 | 已有段＋概念補強 | `maternal-adaptation#other-systems`（補生理性葡萄糖尿與微量尿蛋白判讀，共讀 `t-7794-1`） |
| 431 | `t-7793` | 懷孕時生理變化>乳房 | 0＋0 | 已有段 | `maternal-adaptation#reproductive`（共讀 `t-7786-1`） |
| 431 | `t-7794` | 懷孕時生理變化>呼吸系統 | 0＋0 | 已有段 | `maternal-adaptation#other-systems` |
| 432 | `t-7801` | 妊娠期間常見問題及處理>免疫接種 | 0＋3 | 已有段 | `perinatal-infections#pregnancy-vaccines` |
| 432 | `t-7805` | 妊娠期間常見問題及處理>乳房照護 | 0＋0 | 概念類（已補） | `prenatal-care#breast-care`（連回 `[[breastfeeding#nipple-problems]]`） |
| 432 | `t-7812` | 生產準備>生產疼痛理論 | 0＋0 | 已有段 | `labor-pain-relief#theories` |
| 433 | `t-7819` | 影響分娩的因素>精神層面 | 0＋0 | 已有段 | `labor-process#position-psyche`（共讀 `t-7817-1`） |
| 433 | `t-7820` | 母體與胎兒對分娩的反應>母體各系統對分娩的反應 | 1＋0 | 已有段＋概念補強 | `labor-process#responses`（補 Valsalva 閉氣用力生理反應） |
| 433 | `t-7821` | 母體與胎兒對分娩的反應>胎兒對分娩的反應 | 0＋0 | 已有段 | `labor-process#responses`（共讀 `t-7820-1`） |
| 433 | `t-7823` | 分娩開始與產兆>促使分娩開始的學說 | 0＋1 | 概念類（已補） | `labor-process#labor-onset-theories` |
| 434 | `t-7832` | 分娩期護理活動>產婦何時需住院 | 0＋0 | 已有段 | `intrapartum-care#when-to-go` |

## 四、知識頁補寫明細與受影響章號

| 知識頁 | 錨點 | 補寫摘要 | 受影響已放行 39 章／社區 15 章 |
|---|---|---|---|
| `content/knowledge/care/obstetric-nursing-foundations.md` | `#history` | 補 1 行產科（周產期）護理定義與照護範圍 | 無 |
| `content/knowledge/care/vital-statistics.md` | `#infant-causes` | 新增獨立 H2 `嬰兒主要死亡原因`（置於 `## 統計資料從哪裡來` 後、`## 常見錯誤選項` 前，避免改動既有 `#maternal-infant` 與後續 H2 編號） | 無（已驗證 `11_社區/473`、`474`、`479` 均零摘要差異） |
| `content/knowledge/lab/prenatal-assessment.md` | `#estriol` | 新增 H3 `雌三醇測定`（胎兒—胎盤單位、傳統 24 小時尿液測定與現況，並連回 `#screening` 的 uE3） | 無（`11_社區/478` 僅引用 `#screening`、`#diagnostic-tests`） |
| `content/knowledge/physiology/maternal-adaptation.md` | `#other-systems` | 補生理性葡萄糖尿（GFR +50%、腎小管再吸收速率不變、BUN/肌酸酐偏低）與微量尿蛋白(trace)正常生理判讀 | 無 |
| `content/knowledge/care/prenatal-care.md` | `#breast-care` | 新增 H3 `孕期乳房照護`（胸罩、清水清潔避肥皂酒精、初乳處理、扁平凹陷連回 `breastfeeding#nipple-problems`） | 無 |
| `content/knowledge/physiology/labor-process.md` | `#labor-onset-theories`、`#responses` | 擴充 6 大促使分娩開始學說並連 `pituitary-hormones#oxytocin`；於 `#responses` 補第二產程長時間閉氣用力(Valsalva)心血管生理變化 | 無 |

## 五、驗收結果

| 檢查項目 | 結果 |
|---|---|
| `node scripts/build-knowledge.mjs` | 通過（434 篇、6,335 個知識點、4,666 條連結、162/162 章涵蓋、9,210 題一致） |
| `node scripts/chapter-skeleton.mjs 08_產科 --dry-run --report` | 通過（`08_產科 共 13 章，候選缺口 46 節`，原 69 → 46，428～434 全數歸零） |
| `node scripts/build-chapter-reading.mjs` | 通過（公開 39、預覽 2） |
| `node --test scripts/chapter-skeleton.test.mjs` | 通過（7/7 pass，0 fail） |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過（12-20 核帳 26 章通過、放行 39 章；428～434 **0 警告 0 空區塊**；其餘 3 筆空區塊警告皆屬未編輯之第 80 節骨架 `435`、`439`、`440`） |
| `collect(project)` 嚴格警告檢查 | 通過（`ZERO WARNINGS`，7 章 `status: "review"` 摘要全符） |
| 精選題稽核（同章去重、歸屬範圍、無重複展開） | 通過（179 題，0 重複、0 越界、0 重複展開） |
| `python3 scripts/source-scan.py` | 通過（`無重疊: 434`；本機無 `相關資源/` UpToDate 匯出檔，僅查形似字元） |
| `python3 scripts/normalize-punctuation.py`（6 篇修改頁） | 通過（0 個檔、0 行變動、0 個括號內含括號） |
| `npx tsc --noEmit` | 通過（0 error） |
| `pnpm lint` | 通過（0 error；既有 5 筆 warning 皆在未改動之 `scripts/e3-zero-check.mjs`、`scripts/table-merge.mjs`） |

### Muse＋Gemini 起稿清單

無（本包 23 個候選缺口均為已有段或可精簡補齊的概念／單段指標，無需大型新頁起稿）。

## 六、逐行核源單（交 Neon high 複核）

以下僅列出本包**新補寫**涉及數字、切點、統計排序或「待核對」之句子（共 4 行）：

| # | 知識頁 | 錨點 | 原句 | 目前來源／狀態 |
|---:|---|---|---|---|
| 1 | `content/knowledge/care/vital-statistics.md` | `#infant-causes` | 臺灣嬰兒（未滿 1 歲）死亡主要原因常見前幾類如下（確切年度占比、人數與排序異動待核對衛福部統計處最新死因統計年報「嬰兒主要死亡原因」）：1. 源於周產期的特定病況 2. 先天性畸形、變形與染色體異常 3. 事故傷害 4. 嬰兒猝死症候群(SIDS)與心臟疾病、肺炎等 | **待核對**（需核衛福部統計處最新死因統計年報表 2「嬰兒主要死亡原因」直連 URL 與確切年度排序／占比） |
| 2 | `content/knowledge/care/vital-statistics.md` | `#infant-causes` | 衛福部近年針對 6 歲以下兒童死亡原因進行回溯分析，並宣導安全睡眠環境（仰睡、不用枕、不鬆軟、不同床、不悶熱）以降低可預防之嬰兒死亡風險 | **待核對**（需核國健署／衛福部兒少死亡回溯與嬰兒安全睡眠宣導直連 URL） |
| 3 | `content/knowledge/lab/prenatal-assessment.md` | `#estriol` | 傳統判讀：隨妊娠週數增加而上升，若短期內大幅下降可能提示胎盤功能不良（具體絕對切點如 ≥ 12 mg/24 h 與降幅百分比待核對） | **待核對**（傳統 24 小時尿液雌三醇絕對切點與降幅百分比） |
| 4 | `content/knowledge/physiology/maternal-adaptation.md` | `#other-systems` | 妊娠期 GFR 增加約 50%，但腎小管對葡萄糖的再吸收速率不變 → 糖分腎閾值降低，易出現尿糖；同時血液 BUN、肌酸酐因過濾清除增加與稀釋而偏低（待核對：BUN、肌酸酐具體孕期參考值） | **待核對**（`GFR 約 50%` 為既有頁內容；新補之 BUN、肌酸酐變化趨勢與孕期參考值待核權威來源） |
