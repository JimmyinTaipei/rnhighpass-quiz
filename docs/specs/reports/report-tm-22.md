# 表格合併收尾補做回報（TM-22：延後 22 張表）

> 日期：2026-12-14｜執行者：Antigravity Neon high（B 製作）
> 規格：[table-merge-wrapup.md](../table-merge-wrapup.md)、上次延後清單（`c7933e97^2:docs/specs/reports/report-tm.md` 第四節）
> 網站 worktree／分支：`../rnhighpass-quiz-c`／`neon-tm-22`
> 分章 repo（`多保命護理分章`）：開工前 `git status --short` 為空；前置同步 `650a648`、TM-22 `ec8d19b`
> 成果總覽：
> - 先同步 C-2 知識頁修正後之 **17 張**既有 `primary: kb` 已合併表副本，使基線 `table-merge check` 歸零全綠
> - 完成上次因 C-2 撞檔延後之全部 **22 張表格**（TM-2 一對二 8 張、TM-3 不合併複看 14 張）
> - 對照表由 **389 筆（merged 320／rejected 66／keep 3）** 更新為 **395 筆（merged 338／rejected 54／keep 3）**，淨增 **+18 對合併**（TM-2：M2 2 張＋M3 6→12 對；TM-3：改合併 4 張；複看維持 10 張），延後清單歸零

## 一、改了哪些檔

### 網站 repo（`rnhighpass-quiz-c`，分支 `neon-tm-22`）

- `content/knowledge/physiology/autonomic-nervous-system.md`：TM-2 M2，於受體表補第 4 欄「代表藥（致效／拮抗）」成 4 欄 11 列
- `content/knowledge/physiology/labor-process.md`：TM-2 M2，併入 `#fetal-skull` 顱縫囟門與胎頭徑線兩張表為 3 欄 11 列總表並補脫水／IICP 考點
- `content/knowledge/care/epidemiology.md`：TM-2 M3，微調四種觀察性研究表（補不隨時間改變危險因子與回溯性世代說明）
- `content/knowledge/care/asepsis-sterilization.md`：TM-2 M3，將表下低溫滅菌（EO、過氧化氫電漿）兩點併入物理滅菌表成 9 列 3 欄，並補 UV 253.7 nm 與戊二醛浸泡時間、來舒機轉
- `content/knowledge/physiology/brain-anatomy.md`：TM-2 M3 補去皮質／去大腦「常見受損位置（非單一對應）」與 GCS M3／M2；TM-3 改合併，於硬腦膜血腫表擴充第 4 欄蛛網膜下腔出血(SAH)成 4 欄 6 列
- `content/knowledge/lab/prenatal-assessment.md`：TM-2 M3，於篩檢表補高風險切點 ≥ 1/270 與四指標方向、診斷表補 CVS 國考常見 10–12 週（維持 C-2 核對之 10–13 週）
- `content/knowledge/drug/gi-drugs.md`：TM-2 M3，於瀉劑表補 lactulose 降血氨／含鎂致腹瀉／神經損傷臥床考點，止瀉劑表補次水楊酸鉍中譯與舌苔變黑
- `content/knowledge/physiology/skin.md`：TM-2 M3，於表皮分層表基底層與棘狀層補無血管擴散、黑色素細胞抗紫外線與蘭氏細胞抗原呈現
- `content/knowledge/disease/diabetes.md`：TM-3 改合併，將 DKA vs. HHS 表擴充第 4 欄「急性低血糖」成 4 欄 11 列（維持 ADA 2024 共識數值與 `#dka-vs-hhs` 錨點）
- `content/knowledge/care/immunization.md`：TM-3 改合併，於疫苗種類表新增第 4 欄「特殊族群接種原則與禁忌」並併入「目前尚無有效疫苗」列（4 欄 7 列，刪重複列點）
- `content/knowledge/disease/osteoarthritis.md`：TM-3 改合併，將 OA vs. RA 表擴充第 4 欄「痛風性關節炎(Gout)」成 4 欄 8 列
- `src/data/table-pairs.json`：由 `table-merge.mjs pairs` 更新為 338 對合併配對
- `public/content-data/**`、`public/knowledge-data/**`、`public/search-data/tables.json`、`src/data/knowledge/**`、`src/data/search-index-version.ts`：由 `export_all_static.sh` 與 `build-knowledge.mjs` 重新匯出靜態題庫、知識頁與索引
- `docs/specs/reports/report-tm-22.md`：本批逐張處理與驗收報告
- `docs/specs/checklist.md`：於第二節第 8 項補記「待審」狀態行（未打勾）

### 分章 repo（`多保命護理分章`，分支 `main`）

- `tables/**`（`650a648`）：同步 17 張 C-2 更新過知識頁之既有合併表 PDF 副本
- `tables/**`、`tables/merge-ledger.json`（`ec8d19b`）：更新 12 張既有 PDF 表＋新增 6 張 M3 拆表 JSON＋更新對照表至 395 筆
- `01_exam_papers/**`、`02_chaptered/**`（`ec8d19b`）：僅更新 6 處 M3 拆表對應題目之 `table:` 參照欄位（**0 題更動題幹、選項或考選部答案**）
- `analysis/table-merge/snapshots/*.json`、`analysis/table-merge/report-*.html`（`ec8d19b`）：新增 18 份合併前快照與 7 科更新後對照報告 HTML

## 二、前置同步：C-2 知識頁修正後之 17 張已合併表（分章 `650a648`）

開工基線執行 `node scripts/table-merge.mjs check` 檢出 17 筆既有 `primary: kb` 配對不一致，逐筆比對 `diff` 確認全數為 C-2 知識頁修正（法規新制、ADA／ESC／ACOG／DRIs／疾管署數值與考點補強）尚未回寫至 PDF 副本，已全數重跑 `apply --write` 對齊：

`tbl_blood_iron_administration`、`tbl_comm_mental_health_rehab_facilities`、`tbl_comm_notifiable_diseases`、`tbl_cv_valve_replacement`、`tbl_GI_antiemetic_agents`、`tbl_obs_ch01_care_models`、`tbl_OP_pregnancy_nutrition`、`tbl_OP07_deceleration_comparison`、`tbl_pathology_thyroid_carcinoma`、`tbl_pc_ottawa_charter`、`tbl_peds_scoliosis_management`、`tbl_pharm_chemo_extravasation`、`tbl_psy_compulsory_treatment`、`tbl_psy_restraint_isolation`、`tbl_生解_胎兒循環演變`、`tbl_生解Ch02_sensory_receptors`、`tbl_生解Ch05_neuroglia_classification`。

## 三、延後 22 張表逐張處理結果

### 3.1 TM-2 一對二（8 張：M2 2 張、M3 6→12 對、M1 0 張）

| # | 原 PDF 表（科別／原題數） | 做法與配對目標 | 原因與內容摘要 |
|---|---|---|---|
| 1 | `tbl_autonomic_receptors`（03_藥理，6 題） | **M2 融合至網頁表** → `kb-autonomic-nervous-system-receptor-types-bae3f4ff` | 網頁受體表原僅 3 欄，增列第 4 欄「代表藥（致效／拮抗）」成 4 欄 11 列即可完整涵蓋 6 題，並維持頁尾藥物跨頁導覽表獨立 |
| 2 | `tbl_生解Ch03_fetal_skull_and_diameters`（01_生解，4 題） | **M2 知識頁併表** → `kb-labor-process-fetal-skull-6ddecff1` | 網頁原兩表同在 `#fetal-skull` 且共用題槽（如 `114-3_OP_009` 同時考顱縫、後囟門與 BPD），併成 3 欄 11 列（移除原 `da2fe260`）並補脫水／IICP 考點 |
| 3 | `tbl_epidem_study_designs`（11_社區，17→16 題）＋新表 `tbl_epidem_experimental_designs`（3 題） | **M3 PDF 拆成兩張** → `kb-epidemiology-study-designs-bd3d9000` 與 `kb-epidemiology-experimental-cc1ba542` | 網頁觀察性與實驗性研究分屬不同 H2（中隔研究偏差節）；`108-2_PC_061` 移入實驗表，`112-1_PC_046`、`113-1_PC_029` 兼考兩類故兼掛兩表 |
| 4 | `tbl_micro_sterilization_disinfection`（04_微免，8→6 題）＋新表 `tbl_micro_chemical_disinfectants`（4 題） | **M3 PDF 拆成兩張** → `kb-asepsis-sterilization-physical-methods-d27ba1e4` 與 `kb-asepsis-sterilization-chemical-disinfectants-bb3c8398` | 物理與化學在網頁分屬兩個 H2 且合計逾 18 列；物理表併入表下 EO 與過氧化氫電漿（9 列 3 欄），化學表補戊二醛浸泡時間與來舒機轉，`111-1_BM_067`、`109-2_BM_070` 跨類兼掛兩表 |
| 5 | `tbl_生解Ch05_motor_neuron_and_posture`（01_生解，3→2 題）＋新表 `tbl_生解Ch05_decorticate_decerebrate`（1 題） | **M3 PDF 拆成兩張** → `kb-spinal-cord-spinal-nerves-umn-lmn-d6d1de02` 與 `kb-brain-anatomy-brainstem-lesions-d558aad2` | 兩主題分屬脊髓與腦構造兩篇不同知識頁；`106-1_OP_077` 移入新表並於網頁補入「常見受損位置（非單一對應）」與 GCS M3／M2 |
| 6 | `tbl_obs_prenatal_chromosomal_tests`（08_產科，10→8 題）＋新表 `tbl_obs_prenatal_screening_tests`（6 題） | **M3 PDF 拆成兩張** → `kb-prenatal-assessment-diagnostic-tests-76a0a7ad` 與 `kb-prenatal-assessment-screening-0b58b4f6` | 網頁篩檢與診斷分節且各有補助與護理說明，保留清晰區分；2 題純篩檢移新表、4 題跨篩檢與診斷兼掛兩表，維持 C-2 核對之 ACOG／國健署數據 |
| 7 | `tbl_GI_laxatives_antidiarrheal`（03_藥理，9→5 題）＋新表 `tbl_GI_antidiarrheals`（4 題） | **M3 PDF 拆成兩張** → `kb-gi-drugs-laxatives-c6b3a6bc` 與 `kb-gi-drugs-antidiarrheals-51335de8` | 網頁瀉劑與止瀉劑分屬兩個 H2 且原 9 題完全無重疊（5 題純瀉劑、4 題純止瀉劑），拆表最清楚 |
| 8 | `tbl_生解Ch02_epidermis_vs_dermis`（01_生解，6→5 題）＋新表 `tbl_生解Ch02_dermis_subcutaneous`（1 題） | **M3 PDF 拆成兩張** → `kb-skin-epidermal-layers-992cda70` 與 `kb-skin-dermis-6fa86364` | 表皮與真皮分屬兩個 H2（中隔表皮細胞表）；表皮表補黑色素／蘭氏細胞與無血管擴散涵蓋 5 題表皮題，`115-2_BM_002` 真皮題移入新表 |

### 3.2 TM-3 不合併表格複看（14 張：改合併 4 張、複看維持 10 張）

| # | PDF 表（科別／題數） | 做法與配對目標 | 原因 |
|---|---|---|---|
| 9 | `tbl_endo_dka_vs_hhs_vs_hypoglycemia`（07_內外，25 題） | **改合併（A 併進 B，擴充一欄）** → `kb-diabetes-dka-vs-hhs-40747663` | 網頁 DKA vs. HHS 原為 3 欄表，擴充第 4 欄「急性低血糖」成 4 欄 11 列三急症對照，完整涵蓋 25 題並保留 ADA 2024 新共識數值 |
| 10 | `tbl_patho_intracranial_hemorrhage`（00_共用，8 題） | **改合併（A 併進 B，擴充一欄）** → `kb-brain-anatomy-hematoma-basics-3dcec174` | 網頁 EDH vs. SDH 原為 3 欄表，擴充第 4 欄「蛛網膜下腔出血(SAH)」成 4 欄 6 列三大顱內出血對照，同時解決原 PDF 6 欄過寬問題 |
| 11 | `tbl_vaccines_classification_and_contraindications`（04_微免，22 題） | **改合併（A 併進 B，融合一欄一列）** → `kb-immunization-vaccine-types-dcdd7a42` | 網頁疫苗種類表原為 3 欄，新增第 4 欄「特殊族群接種原則與禁忌」並併入無疫苗病原列成 4 欄 7 列，完整涵蓋 22 題並保留疾管署／HIV／IVIG 規範 |
| 12 | `tbl_ms_arthritis_differential`（07_內外，8 題） | **改合併（A 併進 B，擴充一欄）** → `kb-osteoarthritis-clinical-169e70c9` | 該知識頁本身即涵蓋退化性關節炎與痛風，將 OA vs. RA 原 3 欄表擴充第 4 欄「痛風性關節炎(Gout)」成 4 欄 8 列三關節炎鑑別表 |
| 13 | `tbl_peds_vaccine_immunodeficiency`（09_兒科，8 題） | **維持 rejected** | 複看維持（網頁 `ae1ff869` 為 11 列逐支疫苗禁忌細表，與 PDF 按免疫不全病童情境之 2 列統整結構不同；疫苗總類表已與微免 22 題配對） |
| 14 | `tbl_blood_anemia_comparison`（07_內外，12 題） | **維持 rejected** | 複看維持（網頁依 MCV／機轉分類總覽＋各病專節呈現，PDF 為 6 欄跨四病臨床護理總表） |
| 15 | `tbl_patho_anemia_classification`（02_病理，13 題） | **維持 rejected** | 複看維持（網頁 MCV 分類表涵蓋慢性病、急性失血與溶血等更廣範圍，保留病理四病檢驗對照表） |
| 16 | `tbl_substance_abuse_comparison`（03_藥理，27 題） | **維持 rejected** | 複看維持（跨「酒精使用障礙症」與「物質使用障礙症」兩篇文章及各物質分節，無單一網頁表可取代） |
| 17 | `tbl_psy_substance_intoxication_withdrawal`（10_精神，10 題） | **維持 rejected** | 複看維持（跨酒精專頁與物質障礙分節，保留精神科四類成癮物質中毒戒斷紙本表） |
| 18 | `tbl_peds_bleeding_disorders`（09_兒科，7 題） | **維持 rejected** | 複看維持（網頁 ITP 表為兒／成對照，血友病與再生不良性貧血分屬不同節與不同文章） |
| 19 | `tbl_respiratory_asthma_drugs_classification`（03_藥理，13 題） | **維持 rejected** | 複看維持（網頁已依控制／緩解、SABA／LABA、LTRA、抗膽鹼、生物製劑分設 5 張專表，保留藥理 7 類總覽） |
| 20 | `tbl_ortho_arthritis_diff`（02_病理，8 題） | **維持 rejected** | 複看維持（網頁 RA 專頁僅比對 RA 與 OA，僵直性脊椎炎與痛風分屬他頁，保留病理四病比較表） |
| 21 | `tbl_school_env_vision_standards`（11_社區，7 題） | **維持 rejected** | 複看維持（跨「環境與食品衛生」校園物理環境表與「學校衛生與護理」視力保健兩篇文章） |
| 22 | `tbl_school_health_law_classification`（11_社區，4 題） | **維持 rejected** | 複看維持（網頁已依《學校衛生法》10 條文全覽含 2026-09-23 修法、《學生健康檢查實施辦法》與第 11／12 條分表，保留 4 列精簡比較） |

## 四、建議使用者抽看的 5 張新合併表

| # | 類型 | 比較表頁路徑 | 知識頁對應表 ID |
|---|---|---|---|
| 1 | TM-3 改合併（內外 25 題） | `/tables/tbl_endo_dka_vs_hhs_vs_hypoglycemia` | `kb-diabetes-dka-vs-hhs-40747663` |
| 2 | TM-3 改合併（微免 22 題） | `/tables/tbl_vaccines_classification_and_contraindications` | `kb-immunization-vaccine-types-dcdd7a42` |
| 3 | TM-3 改合併（共用 8 題） | `/tables/tbl_patho_intracranial_hemorrhage` | `kb-brain-anatomy-hematoma-basics-3dcec174` |
| 4 | TM-2 M2（生解 4 題） | `/tables/tbl_生解Ch03_fetal_skull_and_diameters` | `kb-labor-process-fetal-skull-6ddecff1` |
| 5 | TM-2 M3 拆表（產科 6 題） | `/tables/tbl_obs_prenatal_screening_tests` | `kb-prenatal-assessment-screening-0b58b4f6` |

> 截圖說明：開工檢查偵測到 `rnhighpass-quiz-h` 正於 port 3400 運行 `next dev`，依 `agent-workflow.md`「一次只開一個 dev server」規範及本次交辦指示，未另啟 port 3500 dev server 截圖。

## 五、驗收逐項結果

- `bash database/scripts/export_all_static.sh`：10/10 步驟全數通過（9,210 題、162 章、395 張比較表、404 篇知識庫）
- `node scripts/build-knowledge.mjs`：`知識庫:404 篇、5867 個知識點、4027 條連結、62 個嵌入、3206 個考題欄位`；`660/660 個有題目的 H2、162/162 章全部涵蓋`；`version.json 與 quiz-index.json 題數一致(9210 題)`
- `node scripts/table-merge.mjs check`：`✓ table-merge check：338 對已合併，全部逐格相同（對照表共 395 筆）`
- `node scripts/table-merge-accept.mjs --all`：`✓ 驗收通過：失敗 0、警告 2`（僅既有 2 筆 △ 提醒：`tbl_electrolyte_imbalances` 6 欄、`tbl_psy_defense_mechanisms` 21 列，本批 0 新增警告）
- `node --test scripts/lib/table-merge.test.mjs`：7/7 pass
- 表格索引與配對鍵值完整性查核：`KB index: 2124 (unique 2124)`、`PDF tables: 395 (unique 395)`、`table-pairs: 338 pairs (unique kb 338)`、`brokenPdf=0, brokenKb=0, dupKb=0`
- 考題與考選部答案零更動查核：`git -C ../../多保命護理分章 diff -U0 01_exam_papers 02_chaptered` 僅含 `table:` 行變更，0 題動到題幹、選項或答案
- `python3 scripts/normalize-punctuation.py`：本批修改的 11 篇知識頁皆 0 變動（僅既有一行未改動之 `schizophrenia.md:387` DOI 網址括號誤報）
- `python3 scripts/source-scan.py --out /tmp/tm22-source-scan.md`：`{'無重疊': 404}`（0 形似字元；本機無 UpToDate 匯出檔故未覆寫 `docs/uptodate-scan.md`）
- `npx next typegen && npx tsc --noEmit`：0 error（驗證後已刪除 `.next`）
- `pnpm lint`（eslint）：0 error、1 warning（僅既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `node scripts/check-ui.mjs`：所有指標 0 新增，深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：總計 64 處（內容表 0、個人資料 42、管理 22），0 新增查詢
- `node scripts/docs-sync-check.mjs`：檢出 `public/content-data/version.json`、`public/knowledge-data/table-index.json`、`src/data/knowledge/question-map.json`、`src/data/knowledge/question-slots.json` 對應之說明頁提示「待檢查」；本批僅為靜態表格內容與對照資料更新，未更動任何頁面路由、元件互動或資料規則，故 `docs/網站/閱讀/比較表.md` 與 `docs/知識庫/表格.md` 無需修改（另有既有 `docs/知識庫/c2-*.md` 14 份無對應程式提示）

## 六、3,000 人時的讀寫量

- 全為靜態知識頁、比較表與索引資料，對 Supabase 讀寫 **0 次**

## 七、跟規格不同的地方與原因

- 開工時檢出 C-2 合併後造成 17 張既有 `primary: kb` 合併表與 PDF 副本不一致，已先於分章 repo 以 `650a648` 重跑 `apply --write` 同步，再處理 22 張延後表
- 因偵測到 port 3400 已有其他 worktree 之 dev server 運行中，未另啟 port 3500 dev server 截圖

## 八、需要 A 或使用者決定的事

- 本批延後 22 張表已全部處理完成（含 +18 對新合併與 10 張複看維持）；請 A 審查 `neon-tm-22` 分支與分章 repo `650a648`／`ec8d19b` 後合併 `main`（不部署）
- 提醒：若日後有使用者收藏過舊獨立表 ID `kb-labor-process-fetal-skull-da2fe260`（併入 `kb-labor-process-fetal-skull-6ddecff1`），站上既有「此表格已移除，可取消收藏」機制會自動處理
