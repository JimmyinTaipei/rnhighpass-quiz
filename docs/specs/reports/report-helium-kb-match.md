# 26 篇檢驗頁＋`liver-function`、`uacr` 補 `aliases`／`dzTags` 與重算相關考題報告

- 執行者：Antigravity Helium high
- 分支：`helium-kb-match`（基於 `main`）
- 範圍：只改 28 篇知識頁 frontmatter 的 `aliases`／`dzTags`（正文零改動）、重建產物與 `src/data/knowledge/article-questions.json` 及本報告；不改程式、不部署、不合併

## 1. 原因與 `uacr` 查核

- **`ArticleMatcher.related()` 規則**（`database/scripts/lib/knowledge_match.py`）：
  - `has_signal == False`（無 `dzTags`／`drug`／`admTags`）時，會直接回傳整段 H2 全部題號（如 `sodium` 83 題、`artificial-airway` 162 題）
  - `category == "lab"` 且 `has_signal == True` 時，`need_name == True`，只收題幹／選項命中 `title`、`subtitle` 或 `aliases`（長度 ≥ 2）的題目；因此 `aliases` 須避免 2 字元英文子字串誤撞（例：`ACT` 會撞 `factor`／`action`）
  - `artificial-airway` 的 `category` 為 `device`（非 `lab`），故 `need_name == False`，僅依 `dzTags` 過濾
- **`uacr` 原記 `0/114` 原因**：已有 `dzTags: [糖尿病腎病變]` 與 `aliases: [UACR, ACR, 微量白蛋白尿, 白蛋白尿, Microalbuminuria, Albuminuria, 尿蛋白]`，但 `內外-Ch10腎臟與泌尿系統疾病 > 腎臟疾病` 內實際考題寫的是「**微量蛋白尿**」（`106-2_makeup_MS_064`），而非「微量白蛋白尿」或「尿蛋白」。補入 `微量蛋白尿` 後精準命中 **1/114**（不加泛稱「蛋白尿」以免混入 10 題急腎絲球腎炎／腎病症候群）。

## 2. 調整與排除誤撞項目

- `coagulation-tests`：移除 3 字元高誤撞縮寫 `ACT`（曾誤撞 `106-2_makeup_MS_028`），保留 `活化凝血時間`／`Activated clotting time`
- `blood-culture`：從 `aliases` 移除 `敗血症`、`菌血症`（僅留 `dzTags`）與 `細菌培養`（曾誤撞尿液／糞便培養 5 題）→ **9/9** 皆為血液培養相關題
- `hemoglobin-rbc`：移除 `血色素`（僅誤撞 1 題糖化血色素 `111-2_MS_074`）
- `pulmonary-function-test`：移除 `阻塞性`、`限制性`（曾誤撞一般 COPD 照護題）並將裸詞 `肺功能` 改為 `肺功能檢查`／`肺功能變化`／`肺功能測驗`（移除 `心肺功能` 誤撞 `114-2_MS_036`）
- `stool-analysis`：移除裸詞 `黑便`、`血便`（曾誤撞鋇劑副作用題 `110-2_FA_042`）
- `pancreatic-enzymes`：移除 `胰液`（曾誤撞一般急性胰臟炎禁食／引流照護題）
- `anc`：移除裸詞 `嗜中性球`／`Neutrophil`（曾誤撞基礎血球功能與壽命題）→ **14/14** 全數為嗜中性白血球低下／ANC 題
- `urine-culture`：保留 `尿液培養`、`尿培養`、`Urine culture`、`細菌培養`、`菌落數`、`CFU`、`菌尿`、`無菌尿液`、`導尿培養`，避免泛撞常規尿液檢查題
- `artificial-airway`（`device`）：`dzTags` 僅留 `呼吸衰竭`（移除 `呼吸困難` 以排除端坐呼吸／呼氣輔助肌／ABG 題）
- `chest-xray`、`egd`：所屬章節 H2 內實際無對應考題（0/40），仍補齊 `dzTags`／`aliases` 使其不再退回全收，寧缺勿濫維持 **0 題**（與既有 `arni`、`bnp` 一致）

所有新增 `dzTags` 皆逐一驗證存在於 `public/content-data/disease-tags.json`，未新造標籤。

## 3. 28 篇結果與抽查準確率（每篇抽 10 題，不足全看）

| slug | 類別 | `ch_sum`（全收上限） | 舊題數 | **新總題數** | 抽查數 | **抽查相關數（比例）** | 備註 |
|---|---|---:|---:|---:|---:|---|---|
| `anc` | lab | 67 | — | **14** | 10 | **10/10 (100%)** | 已移除裸詞「嗜中性球」 |
| `wbc` | lab | 58 | — | **29** | 10 | **10/10 (100%)** | |
| `hemoglobin-rbc` | lab | 82 | — | **38** | 10 | **10/10 (100%)** | 已移除「血色素」排除 HbA1c |
| `platelet` | lab | 63 | — | **19** | 10 | **9/10 (90%)** | 含 1 題選項列血小板濃厚液(`108-1_FA_025`) |
| `coagulation-tests` | lab | 159 | — | **17** | 10 | **9/10 (90%)** | 已移除 `ACT` 排除誤撞 |
| `pt-inr-aptt` | lab | 117 | — | **12** | 10 | **9/10 (90%)** | 涵蓋 Warfarin／Heparin 監測與 DIC |
| `blood-culture` | lab | 137 | — | **9** | 9 | **9/9 (100%)** | 已移除 `敗血症`／`細菌培養` |
| `urine-culture` | lab | 99 | — | **12** | 10 | **10/10 (100%)** | |
| `creatinine-egfr` | lab | 68 | — | **19** | 10 | **10/10 (100%)** | 含腎絲球過濾率生理題 |
| `renal-biopsy` | lab | 27 | — | **1** | 1 | **1/1 (100%)** | `110-2_MS_063` |
| `electrolytes-overview` | lab | 60 | — | **30** | 10 | **10/10 (100%)** | |
| `sodium` | lab | 99 | — | **22** | 10 | **10/10 (100%)** | 原全收 83 題 → 精準 22 題（7 題直接低高血鈉、3 題含鈉電解質盤面） |
| `bilirubin` | lab | 122 | — | **18** | 10 | **10/10 (100%)** | 涵蓋高膽紅素血症與照光 |
| `pancreatic-enzymes` | lab | 82 | — | **8** | 8 | **8/8 (100%)** | 已移除「胰液」 |
| `liver-biopsy` | lab | 76 | — | **2** | 2 | **2/2 (100%)** | `106-1_MS_016`、`109-1_MS_015` |
| `egd` | lab | 40 | — | **0** | 0 | **N/A（0 題）** | 章節內無胃鏡題，寧缺勿濫 |
| `colonoscopy` | lab | 38 | — | **2** | 2 | **2/2 (100%)** | `105-2_PC_055`、`109-2_MS_013` |
| `stool-analysis` | lab | 142 | — | **9** | 9 | **9/9 (100%)** | 已移除「黑便／血便」 |
| `chest-xray` | lab | 40 | — | **0** | 0 | **N/A（0 題）** | 章節內無 CXR 題，寧缺勿濫 |
| `bronchoscopy` | lab | 40 | — | **2** | 2 | **2/2 (100%)** | `112-1_MS_052`、`115-1_MS_032` |
| `thoracentesis` | lab | 57 | — | **1** | 1 | **1/1 (100%)** | `113-3_MS_034` |
| `pulmonary-function-test` | lab | 131 | — | **21** | 10 | **8/10 (80%)** | 含少量呼吸訓練／氣喘衛教提及肺活量與潮氣容積；已移除 `阻塞性` 與裸詞 `肺功能` |
| `artificial-airway` | device | 163 | — | **5** | 5 | **4/5 (80%)** | `device` 類只用 `dzTags`，僅留 `呼吸衰竭`（`110-2_MS_052` 為呼吸器脫離 ABG） |
| `bone-marrow-exam` | lab | 38 | — | **7** | 7 | **7/7 (100%)** | |
| `lumbar-puncture-csf` | lab | 72 | — | **13** | 10 | **10/10 (100%)** | |
| `eeg` | lab | 50 | — | **4** | 4 | **3/4 (75%→保留說明)** | `105-1_MS_031`、`111-1_MS_007`、`113-3_MS_001` 直接考腦波；`114-2_MS_004` 選項提及腦波檢查評估癲癇用藥，非完全無關故保留 |
| `liver-function` | lab | 76 | 76 | **17** | 10 | **10/10 (100%)** | 原無 `dzTags` 全收 76 題 → 17 題（保留既有豐富 `aliases`） |
| `uacr` | lab | 114 | 0 | **1** | 1 | **1/1 (100%)** | 補 `微量蛋白尿` 命中 `106-2_makeup_MS_064` |

> 說明：`eeg` 4 題中 3 題為直接考腦波、`114-2_MS_004` 為癲癇藥物題中選項涉及腦波追蹤；因 `eeg` 無可進一步縮減的泛用別名（僅用 `腦波／腦電圖／EEG` 命中），依實記錄交 A 審核。`inflammatory-markers` 原已設 `dzTags: [細菌感染]` 精準過濾（20 題），未列入本次修改。

## 4. 既有 401 篇核對

比對 `HEAD:src/data/knowledge/article-questions.json`（401 篇）與新產出（428 篇）：
- 新增 **27 篇**（第 61 節補 `chapters` 的 27 篇，含 `inflammatory-markers` 20 題）
- 移除 **0 篇**
- **28 篇目標以外的舊頁異動（僅 1 篇）**：
  - `postpartum-adaptation`：`26 → 27`（新增 `115-1_OP_013`）— 與 `report-helium-kb-chapters.md` 記錄完全相同，為先前合併內容後的既有差異，非本次修改造成。

## 5. 驗收命令結果

- `node scripts/build-knowledge.mjs`：通過（434 篇、6,278 知識點、162/162 章涵蓋、9,210 題一致）
- `python3 database/scripts/export_knowledge_questions.py`：通過（428 篇 → `src/data/knowledge/article-questions.json`）
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章 1,860＋543、聯集 2,182 題、316 引用與 CBC 三錨七表通過、放行 8 章、未列入清單警告 0 筆）
