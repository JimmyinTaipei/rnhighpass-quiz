# 11_社區與 08_產科第二審內容項修正報告（N-1～N-8／N-1～N-6）

- 執行者：Antigravity Neon high
- 日期：2026-12-21
- 工作區與分支：`/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-d`／`neon-fix-comm-ob`（基於 `main` `aad55ee9`）
- 題庫 repo：`/Users/jimmy/Projects/多保命護理分章`（開工前 `git status --short` 乾淨，已提交修正 commit `ef1a2a3`）
- 核對依據：
  - `docs/specs/reports/report-comm-second-review.md`（社區 N-1～N-8）
  - `docs/specs/reports/report-ob-second-review.md`（產科 N-1～N-6）
  - `docs/specs/reports/report-neon-source-check-comm-ob.md`（第 82 節核源單 37 行）
  - `docs/agent-workflow.md` 第二節第 7 點（改題規則）
- 邊界說明：未修改任何 `content/chapter-reading/`、`approved.json`、`preview.json` 或程式元件；未開 dev server、未合併、未部署。

---

## 一、11_社區第二審內容項逐項處理（N-1～N-8）

| 編號 | 項目 | 狀態 | 處理內容與依據 |
|---|---|---|---|
| **N-1** | 題庫 `106-2_PC_055` 產檢次數三處矛盾（與產科 N-1 共用阻擋） | **已修結** | 於題庫 repo（`ef1a2a3`）同步修正 `01_exam_papers/15_psych_comm/106-2_psych_comm.md`、`02_chaptered/11_社區/Ch07_婦幼衛生.md`、`02_chaptered/08_產科/Ch03_妊娠期的診斷與評估.md` 之 `sol:`：主文「正解為何對」對齊 106 年舊制 10 次（2＋2＋6，第三期 6 次，正解 C）；「⚠️ 最新法規補充」維持 110 年 7 月起新制 14 次（2＋4＋8，第三期 8 次）；「其餘選項為何錯」釐清 D 為新制次數；「延伸提醒」刪除錯誤之「2＋6＋6」並與 `maternal-child-health#prenatal` 完全統一。修改後只跑 `database/scripts/export_all_static.sh`（未用 `sync_all`），同步產出 `430.json`、`478.json`、`106-2_PC.json`、`version.json`、`q-11.json`、`search-index-version.ts`（註：還原 `apply.py` 順帶自動改動的 16 篇無關知識頁 `::questions` 題槽，避免波及已放行章 `sourceDigest`） |
| **N-2** | 胃癌公費篩檢跨頁一致化（`health-administration-system#subsystems`、`national-health-insurance#preventive-services`） | **已修結** | ① `health-administration-system.md` `#subsystems` 首句移除舊稱「四癌篩檢」改為「公費癌症篩檢（早期推動四癌，後續納入肺癌與胃癌）」，次句補齊 **2026 年（115 年）1 月起新增胃癌公費篩檢（45–74 歲終身 1 次糞便抗原檢測胃幽門螺旋桿菌）**，附[衛福部新聞稿](https://www.mohw.gov.tw/cp-16-85266-1.html)與[國健署胃癌防治專區](https://www.hpa.gov.tw/Pages/List.aspx?nodeid=5006)直連，並互連 `[[cancer#screening]]`、`[[national-health-insurance#preventive-services]]`；同頁 `#departments` 國健署欄同步微調；② `national-health-insurance.md` `#preventive-services`（**82 已補胃癌篩檢列**）再補齊衛福部新聞稿直連與 `[[cancer#screening]]` 交叉連結 |
| **N-3** | `school-health#framework-21c` NASN 2024 框架 | **已修結** | 核對 NASN 2024 官方發布直連（HTTP 200：`https://www.nasn.org/blogs/nasn-inc/2024/04/26/nasn-releases-updated-framework`），區分 2016 舊版（五大重疊原則）與 **2024 年 4 月新版 *School Nursing Practice Framework***：以「支持學生健康、安全並做好學習準備」為核心標語、以學生／家庭／學校社區為中心，由 **4 大非層級、相互重疊的核心原則**（Care Coordination、Leadership、Quality Improvement、Community/Public Health）構成，並以 **Standards of Practice（實務標準）** 作為包覆支撐全架構之基底原則 |
| **N-4** | `national-health-insurance.md` 替換 `workstem.com` | **82 已結** | 第 82 節（社區 #5）已移除 frontmatter 與正文之 `workstem.com`，替換為衛福部費率公告（`cp-4624-57420-1.html`）與全民健康保險會（`cp-4039-76744-116.html`）官方直連 |
| **N-5** | 核源單直連網址與 `vital-statistics#infant-causes` | **82 已結（1 處保留）** | 第 82 節已結清：`maternal-child-health#rare-disease-prevention`（社區 #1、#2）、`occupational-health-nursing#definition`（社區 #14）、`environmental-food-hygiene#healthcare-mitigation`（社區 #16）、`vital-statistics#infant-causes`（產科 #1、#2）。`community-nursing-process#standards`（社區 #3）因台灣護理學會未公開同名免費業務標準手冊，維持第 82 節結論（已註明 ANA 架構與台灣護理學會官網）；`prenatal-assessment#estriol`（產科 #3）維持第 82 節結論（已補 PubMed 古典研究 PMID 841387，絕對切點保留已淘汰說明） |
| **N-6** | `maternal-child-health#overview` 性平法施行日 | **82 已結** | 第 82 節（社區 #8）已更新行政院 115-12-16 發布定自 **116 年 1 月 1 日**施行令，並附全國法規資料庫、臺北市法規查詢系統與勞動部新制 Q&A 直連 |
| **N-7** | 台灣慣用詞與 `school-environment` 表頭去「課本」 | **已修結** | ① `community-nursing-process.md:43,208` 將「資源質量」「質量與持續性」改為台灣慣用之「資源品質與數量」「品質、數量與持續性」；② `environmental-food-hygiene.md#school-environment:184,186` 將表標與表頭「課本（教育部）」改為「教育部基準（教材常見）」，該段已完全不出現「課本」二字 |
| **N-8** | 479 老化學說、484 `t-8512` 職護演進（低優先） | **已確認／部分 91 已結** | ① **479 老化學說**：Helium 91 已於 `older-adult-chronic-disease#aging-theories` 補建完整專段（生理 4 理論＋心理社會 4 理論含 Erikson）並連入 `479.json` `t-8456-4`，內容核對正確，無須重寫；② **484 `t-8512` 職護演進**：現有 `#health-management` 可解該節考題 `111-1_PC_071`，屬非阻擋厚度建議，本次維持不新增以控制異動範圍 |

---

## 二、08_產科第二審內容項逐項處理（N-1～N-6）

| 編號 | 項目 | 狀態 | 處理內容與依據 |
|---|---|---|---|
| **N-1** | `430` `t-7774` 題庫 `106-2_PC_055` 詳解矛盾 | **已修結** | 與社區 N-1 併案結清，詳見上節；已確認 `public/content-data/chapters/430.json`（`cross_questions`）與 `478.json`（`questions`）同步更新 |
| **N-2** | `436` 心尖脈位置與第 1 天尿量數值 | **已補入新生兒頁** | 雖 Helium 93 已於 `436.json` 更換精選題，惟 `110-2_OP_028`（心尖脈位置）與 `105-2_OP_025`（第 1 天尿量）仍屬該二節歷屆考題，故核實權威資料後補入原段：① `newborn-assessment.md` `#vital-signs` 與 `#chest-abdomen` 補註新生兒心尖脈聽診位置為**左鎖骨中線第 3–4 肋間**（數滿 1 分鐘；成人為第 5 肋間）；② `newborn-adaptation.md` `#renal` 補註第 1 天尿量偏少、約 **15–60 mL/day**（出生 24 小時內常 `< 1 mL/kg/h`，24–48 小時後增至 `≥ 1–2 mL/kg/h`，並註 `105-2_OP_025` 考「第 1 天 25 mL/kg/day」過高為錯） |
| **N-3** | `labor-complications.md` 兩處原段錯置搬正 | **已修結（給獨立錨點）** | ① 將原誤入 `#multiple-pregnancy` 的水腦兒／無腦兒移出，於 `## 胎位與胎產式異常 {#malpresentation}` 下（`#shoulder-dystocia` 之後、`#multiple-pregnancy` 之前）獨立設為 **`### 胎兒構造異常：水腦兒與無腦兒 {#fetal-anomalies}`**；② 將原誤入 `#uterine-inversion` 的妊娠與分娩合併子宮肌瘤移出，於 `## 子宮破裂與子宮內翻 {#uterine-problems}` 下（`#uterine-inversion` 之後）獨立設為 **`### 妊娠與分娩合併子宮肌瘤 {#uterine-fibroids-in-labor}`**。`437`、`438` 原連之 `#multiple-pregnancy`、`#uterine-inversion` 均不再混雜無關內容；後續若 Helium 欲於 `438` `t-7906`／`t-7914` 補連，可直接掛載此兩新錨點 |
| **N-4** | `hypertension.md:425` 產後子癇時間窗對齊 | **已修結** | 將 `hypertension#pregnancy` 產後段改為「子癇前症與子癇仍可發生在**產後 48 小時內，甚至延遲至產後 6 週**（詳見 `[[postpartum-complications#postpartum-hypertension]]`）」，與 `postpartum-complications.md:263` 完全對齊 |
| **N-5** | 82 未結之產科直連網址與切點對齊 | **82 多數已結＋補清 2 處** | ① **82 已結**：`vital-statistics#infant-causes`（產科 #1、#2）、`maternal-adaptation#other-systems`（產科 #4）、`high-risk-pregnancy#risk-factors`（產科 #5）與 `#hyperemesis`（產科 #13）、`newborn-assessment#apgar`（產科 #6）、`newborn-care#screening`（產科 #7）、`postpartum-complications#pph-definition`/`#postpartum-hypertension`（產科 #8、#9）、`hypertension#pregnancy`（產科 #10）、`perinatal-infections#prenatal-screening`（產科 #12）；`prenatal-assessment#estriol`（產科 #3）維持 82 結論；② **本次補結**：`hemoglobin-rbc.md#pregnancy-cutoffs:116` 補齊全國法規資料庫[《優生保健措施減免或補助費用辦法》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0070007)（HTTP 200）第 4 條附表一直連，釐清國健署衛教 `MCV ≤ 80 fL` 與補助辦法條文「均少於 80（`< 80 fL`）」之邊界差異並移除「待核對」；③ **微調對齊**：`hiv-aids.md#vertical-transmission:241` 依產科報告 N-5 建議調整為「出生後儘快於 **6–12 小時內**（愈早愈好，建議 6 小時內；國考 111-2 題為 8–12 小時內）」，保留低風險 ZDV 4 週／高風險多藥 6 週分級 |
| **N-6** | 台灣慣用詞微調與裸「課本」字樣 | **已修結（本次異動頁）** | ① `labor-complications.md:466` 「粘連」改「**沾黏**」，同頁 line 160「課本另有膝胸臥式」改「傳統教材另有膝胸臥式」；② `benign-gynecologic-disorders.md:94,105` 「尿瀦留」兩處改「**尿滯留**」，同頁 line 175「分度（課本）」改「傳統三度分類」。（註：`intrapartum-fetal-monitoring.md` 與 `postpartum-care.md` 之既有裸「課本」字樣屬非阻擋且未涉本批其他修訂，為避免無謂擴大 434/435 摘要重算而保留後續整批清詞處理） |

---

## 三、修改檔案清單

### 題庫 repo（`/Users/jimmy/Projects/多保命護理分章`，commit `ef1a2a3`）

- `01_exam_papers/15_psych_comm/106-2_psych_comm.md`：修正 `106-2_PC_055` 產檢次數詳解三處矛盾
- `02_chaptered/11_社區/Ch07_婦幼衛生.md`：同步修正 `106-2_PC_055` 詳解
- `02_chaptered/08_產科/Ch03_妊娠期的診斷與評估.md`：同步修正 `106-2_PC_055` 詳解

### 網站 repo（`neon-fix-comm-ob`）

**知識頁（12 篇）**
- `content/knowledge/care/health-administration-system.md`：N-2 補 115 年胃癌公費篩檢與官方來源、去除首句舊稱四癌
- `content/knowledge/care/national-health-insurance.md`：N-2 補胃癌篩檢衛福部新聞稿直連與 `cancer#screening` 互連
- `content/knowledge/care/school-health.md`：N-3 修正 NASN 2024 框架為 4 大核心原則＋Standards of Practice 基底並附官方直連
- `content/knowledge/care/community-nursing-process.md`：N-7 修正兩處「質量」為「品質與數量／品質、數量」
- `content/knowledge/care/environmental-food-hygiene.md`：N-7 修正 `#school-environment` 表標與表頭移除「課本」二字
- `content/knowledge/disease/labor-complications.md`：N-3 搬正水腦／無腦（`#fetal-anomalies`）與妊娠合併肌瘤（`#uterine-fibroids-in-labor`）獨立錨點；N-6 「粘連」改「沾黏」、移除「課本」字樣
- `content/knowledge/disease/hypertension.md`：N-4 產後子癇時間窗對齊至「產後 48 小時內，甚至延遲至產後 6 週」
- `content/knowledge/care/newborn-assessment.md`：N-2 補新生兒心尖脈聽診位置（左鎖骨中線第 3–4 肋間）
- `content/knowledge/physiology/newborn-adaptation.md`：N-2 補新生兒第 1 天尿量數值（約 15–60 mL/day）
- `content/knowledge/lab/hemoglobin-rbc.md`：N-5 補《優生保健措施減免或補助費用辦法》直連並釐清 MCV ≤ 80 vs < 80 差異
- `content/knowledge/disease/hiv-aids.md`：N-5 統一新生兒抗病毒藥起始時間為「6–12 小時內（建議 6 小時內）」
- `content/knowledge/disease/benign-gynecologic-disorders.md`：N-6 兩處「尿瀦留」改「尿滯留」、移除「分度（課本）」之「課本」字樣

**靜態匯出與知識庫建置產物**
- `public/content-data/chapters/430.json`、`public/content-data/chapters/478.json`、`public/content-data/papers/106-2_PC.json`、`public/content-data/version.json`、`public/search-data/q-11.json`、`src/data/search-index-version.ts`（`export_all_static.sh` 匯出 `106-2_PC_055` 修正）
- `public/knowledge-data/articles/*.json`（12 篇對應 JSON）、`public/knowledge-data/search.json`、`public/knowledge-data/table-index.json`、`src/data/knowledge/index.json`（`build-knowledge.mjs` 產物）

---

## 四、受影響章號（供 A 重算摘要）

經以 `scripts/lib/chapter-sources.mjs` 逐章掃描全站 **67 章**（未改動任何章節 JSON 與 `approved.json`）：

- **已放行章（`approved`）受影響：0 章**（全站 39 個已放行章 `sourceDigest` 均未異動）
- **已 `review` 章受影響：13 章**（`08_產科` 7 章、`11_社區` 6 章）

| 章號 | 科目 | 目前版本／狀態 | 觸發原因（摘要異動） |
|---:|---|---|---|
| **429** | `08_產科` | v2 / `review` | 經 `fertilization-embryology#twins` 內文連結相依 `labor-complications#multiple-pregnancy` |
| **430** | `08_產科` | v2 / `review` | 題庫 `106-2_PC_055` 詳解更新（`cross_questions`）＋ `hemoglobin-rbc#pregnancy-cutoffs` |
| **436** | `08_產科` | v3 / `review` | `newborn-assessment#vital-signs`、`#chest-abdomen`、`newborn-adaptation#renal` |
| **437** | `08_產科` | v3 / `review` | `labor-complications#multiple-pregnancy`、`hypertension#pregnancy`、`hiv-aids#vertical-transmission` |
| **438** | `08_產科` | v3 / `review` | `labor-complications#breech`、`#multiple-pregnancy`、`#uterine-inversion`、`#placental-anomalies`（註：新拆出獨立錨點 `#fetal-anomalies`、`#uterine-fibroids-in-labor` 供後續選用） |
| **439** | `08_產科` | v3 / `review` | 經 `postpartum-complications` 內文連結相依 `labor-complications#uterine-inversion` 與 `hypertension#pregnancy` |
| **440** | `08_產科` | v2 / `review` | `benign-gynecologic-disorders#hysterectomy`、`#prolapse`、`hiv-aids#vertical-transmission` |
| **472** | `11_社區` | v2 / `review` | `health-administration-system#departments`、`#subsystems`、`national-health-insurance#preventive-services` |
| **476** | `11_社區` | v2 / `review` | `community-nursing-process#strategies`（用詞「質量」改「品質、數量」） |
| **478** | `11_社區` | v2 / `review` | 題庫 `106-2_PC_055` 詳解更新（`questions`） |
| **483** | `11_社區` | v3 / `review` | `school-health#framework-21c`、`environmental-food-hygiene#school-environment` |
| **484** | `11_社區` | v3 / `review` | 經 `occupational-health-nursing#health-exam` 內文連結相依 `national-health-insurance#preventive-services` |
| **486** | `11_社區` | v3 / `review` | `environmental-food-hygiene#school-environment` |

---

## 五、收尾驗證結果

| 命令 | 結果 | 輸出摘要 |
|---|---|---|
| 官方直連網址 HTTP 驗證（`curl -sL -o /dev/null -w "%{http_code}"`） | **通過** | 4/4 回傳 `200`（`law.moj.gov.tw` L0070007、`mohw.gov.tw` cp-16-85266-1、`hpa.gov.tw` nodeid=5006、`nasn.org` 2024 framework） |
| `bash database/scripts/export_all_static.sh` | **通過** | 10/10 步驟完成，9,210 題一致；確認 `430.json`、`478.json`、`106-2_PC.json` 詳解已更新（無關 16 篇知識頁題槽自動改動已還原以保護已放行章） |
| `python3 scripts/normalize-punctuation.py`（12 篇修訂知識頁） | **通過** | `dry-run：0 個檔、0 行有變動`、`括號裡有括號(全部)(0)` |
| `node scripts/build-knowledge.mjs` | **通過** | 434 篇、6,340 個知識點、4,680 條連結、62 個嵌入、3,209 個考題欄位；162/162 章涵蓋；9,210 題一致 |
| `python3 scripts/source-scan.py` | **通過** | `{'無重疊': 434}`（本機無 `相關資源/` UpToDate 匯出檔，僅查形似字元） |
| 全站 67 章 `sourceDigest` 掃描 | **通過** | 已放行章異動 **0 章**；已 `review` 章異動 **13 章**（上表列明） |
