# 33 篇知識頁補章節對照報告

分支 `helium-kb-chapters`（從 `main` 開，`4adc4309`），只修改知識頁 frontmatter 的 `chapters` 欄位，不改正文、程式或其他 frontmatter 欄位。未部署、未合併。

## 1. 原因確認（`urinalysis` 有 `chapters` vs `sodium` 無 `chapters`）

開本機 dev server（`http://localhost:3400`）以 `scripts/shot.mjs` 實測三個位置，並核對程式與建置產物：

| 位置 | `urinalysis`（有 `chapters`） | `sodium`（無 `chapters`） | 真正原因 |
|---|---|---|---|
| **知識頁頁首**（`/learn/urinalysis` vs `/learn/sodium`） | 顯示灰色 `ExamPresence` 區塊（`相關考題 30 題（依章節對照）`、`刷本篇相關考題`、`出現在` 章節標籤） | **完全沒有 `ExamPresence` 區塊** | `ArticleView.tsx` 讀 `src/data/knowledge/article-questions.json`；`database/scripts/export_knowledge_questions.py` 會跳過 `chapters` 為空的文章 |
| **`/learn/system/renal?type=lab` 列表** | 右側顯示藍色 `30 題` 膠囊並依題數排在第 2 列 | **無題數膠囊**，排到下方無題數區（第 16 列） | 同上（`examCountFor(slug)` 讀 `article-questions.json`） |
| **搜尋結果**（`/search?scope=knowledge`） | 顯示 `篇名`、`泌尿 › 檢驗`、內文摘要、`> 其他 1 個段落` | **版面與欄位完全相同** | `public/knowledge-data/search.json` **不含 `chapters`**；搜尋不受 `chapters` 影響 |

### 一併查出的其他欄位差異

1. **頁首麵包屑兩者皆正常**：`sodium` 已有 `system: renal`、`group: acid-base-labs`、`method: blood`、`bloodGroup: chemistry`，故頁首麵包屑（`知識庫・泌尿・檢驗・酸鹼與電解質檢驗`）兩者皆正常顯示。
2. **無 `group` 欄位（共 6 篇）**：`bronchoscopy`、`chest-xray`、`eeg`、`lumbar-puncture-csf`、`pulmonary-function-test`、`thoracentesis`（麵包屑會少最後一段群組名，列表不受影響）。
3. **無 `aliases` 欄位（共 26 篇，含 `sodium`）**：搜尋同義詞（如 `Na`、`低血鈉`）無法透過別名命中 `sodium`，僅能靠內文比對。
4. **無 `::questions` 段落考題區塊（共 30 篇，含 `sodium`）**：僅 `artificial-airway`、`coagulation-tests`、`inflammatory-markers` 有 `::questions`，其餘 H2 標題旁不會出現 `N 題↓` 小按鈕。
5. **【重要】無 `dzTags` 欄位（共 32 篇，含 `sodium`；僅 `inflammatory-markers` 有填）**：
   - `database/scripts/lib/knowledge_match.py` 的 `ArticleMatcher.related()` 在 `has_signal` 為 `False`（無 `dzTags`／`drug`／`admTags`）時，會直接回傳 **`set(qids)`（整段 H2 100% 全收）**！
   - 因此重跑 `export_knowledge_questions.py` 後，有填 `dzTags` 的 `inflammatory-markers` 能精準過濾（`20/299`），但其餘 26 篇會顯示該 H2 全部題數（例：`sodium` 83 題、`urine-culture` 99 題、`artificial-airway` 162 題），導致在 `/learn/system/renal?type=lab` 排序衝到 `動脈血氣分析`（54 題）、`尿液檢查`（30 題）之前（與既有 `liver-function` 76/76 相同現象）。
   - **本包嚴守「只改 `chapters` 欄位、不改其他欄位與程式」未補 `dzTags`／`aliases`**，建議後續另開一包補齊這 26 篇（以及 `liver-function`）的 `dzTags` 與 `aliases` 再重算 `article-questions.json`。
6. **`uacr`（尿液白蛋白/肌酸酐比值）**：不在本次 33 篇清單中；查核已有 `chapters: [內外-Ch10腎臟與泌尿系統疾病 > 腎臟疾病]`，但 `article-questions.json` 記錄為 `0/114`，故列表一樣沒有題數膠囊。

## 2. 33 篇處理總表

全庫 434 篇中，原本無 `chapters`（含 `artificial-airway` 的 `chapters: []`）剛好就是這 33 篇。依拆分來源commit（`helium-lab-r1`～`r7r8`）、原頁 `chapters`、`::questions` 題號反查與題庫關鍵字掃描，完成 **27 篇**對照；**6 篇跨系統總覽影像頁保留空白不硬配**。

### 已補對照（27 篇）

| slug | 補上的 `chapters` | 依據與 `article-questions.json` 題數 |
|---|---|---|
| `anc` | `生解-Ch07血液、心血管與淋巴系統 > 血液`、`內外-Ch03癌症護理 > 癌症常見問題照護 > 骨髓抑制與感染`、`兒科-Ch18兒童癌症 > 癌症兒童及其家庭之護理` | 拆自 CBC＋題庫化療嗜中性球低下（66 題，無 `dzTags` 全收） |
| `wbc` | `生解-Ch07血液、心血管與淋巴系統 > 血液`、`內外-Ch03癌症護理 > 癌症常見問題照護 > 骨髓抑制與感染` | 拆自 CBC（58 題，無 `dzTags` 全收） |
| `hemoglobin-rbc` | `生解-Ch07血液、心血管與淋巴系統 > 血液`、`內外-Ch14血液系統疾病 > 紅血球疾病`、`病理-Ch10血液、造血與淋巴系統疾病 > 貧血` | 拆自 CBC＋貧血（76 題，無 `dzTags` 全收） |
| `platelet` | `生解-Ch07血液、心血管與淋巴系統 > 血液`、`內外-Ch14血液系統疾病 > 血小板與凝血疾病`、`兒科-Ch10兒童血液疾病 > 凝血功能障礙` | 拆自 CBC＋`bleeding-disorders`（60 題，無 `dzTags` 全收） |
| `coagulation-tests` | `內外-Ch14血液系統疾病 > 血小板與凝血疾病`、`兒科-Ch10兒童血液疾病 > 凝血功能障礙`、`內外-Ch07消化系統疾病 > 肝膽胰疾病`、`內外-Ch13心血管系統疾病 > 周圍血管疾病` | 15 個 `::questions` 題號反查＋`bleeding-disorders`（158 題，無 `dzTags` 全收） |
| `pt-inr-aptt` | `內外-Ch14血液系統疾病 > 血小板與凝血疾病`、`兒科-Ch10兒童血液疾病 > 凝血功能障礙`、`內外-Ch13心血管系統疾病 > 周圍血管疾病`、`藥理-Ch09血液系統藥物 > 抗血栓症藥物 > 抗凝血劑` | 拆自 `coagulation-tests`＋抗凝血劑監測（107 題，無 `dzTags` 全收） |
| `blood-culture` | `基護-Ch18出入院護理與檢體收集 > 入院之常規檢體收集`、`內外-Ch06急重症與疼痛護理 > 急症護理 > 常見急症處置（休克、敗血症、急性創傷、中毒、咬傷、環境傷害）` | 拆自 `culture-and-sensitivity`＋`sepsis`（136 題，無 `dzTags` 全收） |
| `urine-culture` | `基護-Ch18出入院護理與檢體收集 > 入院之常規檢體收集 > 尿液檢體收集法（含培養、24小時尿液檢體收集）`、`內外-Ch10腎臟與泌尿系統疾病 > 泌尿道疾病` | 拆自 `urinalysis`／`culture-and-sensitivity`（99 題，無 `dzTags` 全收） |
| `inflammatory-markers` | `內外-Ch10腎臟與泌尿系統疾病 > 腎臟疾病`、`內外-Ch02免疫系統疾病 > 過敏反應疾病 > 第三型過敏反應（全身性紅斑性狼瘡、類風濕性關節炎）`、`內外-Ch05傳染病 > 傳染病基本概念`、`內外-Ch06急重症與疼痛護理 > 急症護理 > 常見急症處置（休克、敗血症、急性創傷、中毒、咬傷、環境傷害）`、`內外-Ch16肌肉骨骼系統疾病 > 特定肌肉骨骼疾病` | 21 個 `::questions` 題號反查（**20 題，已由 `dzTags` 精準篩選**） |
| `creatinine-egfr` | `內外-Ch10腎臟與泌尿系統疾病 > 腎臟疾病 > 腎臟與泌尿系統評估及檢查`、`生解-Ch10泌尿系統 > 腎臟生理學` | 拆自 `renal-function-tests`（60 題，無 `dzTags` 全收） |
| `renal-biopsy` | `內外-Ch10腎臟與泌尿系統疾病 > 腎臟疾病 > 腎臟與泌尿系統評估及檢查` | 同 `urologic-diagnostic-procedures`（27 題，無 `dzTags` 全收） |
| `electrolytes-overview` | `生解-Ch11體液、電解質與酸鹼平衡 > 電解質`、`內外-Ch04體液、電解質與酸鹼不平衡之護理 > 體液與電解質不平衡 > 電解質不平衡（鈉、鉀、鈣、鎂、磷）`、`基護-Ch14體液供給 > 體液不平衡之常見問題` | 拆自 `fluid-electrolytes`（48 題，無 `dzTags` 全收） |
| `sodium` | `生解-Ch11體液、電解質與酸鹼平衡 > 電解質`、`內外-Ch04體液、電解質與酸鹼不平衡之護理 > 體液與電解質不平衡 > 電解質不平衡（鈉、鉀、鈣、鎂、磷）`、`基護-Ch14體液供給 > 體液不平衡之常見問題`、`內外-Ch08內分泌系統疾病 > 腦下垂體與下視丘疾病` | 拆自 `fluid-electrolytes`＋SIADH／DI 7 題命中（83 題，無 `dzTags` 全收） |
| `bilirubin` | `內外-Ch07消化系統疾病 > 肝膽胰疾病`、`兒科-Ch04高危險新生兒之護理 > 常見之高危險性新生兒疾病`、`產科-Ch09新生兒的評估與護理 > 生理的調適` | 拆自 `liver-function`＋新生兒黃疸（121 題，無 `dzTags` 全收） |
| `pancreatic-enzymes` | `內外-Ch07消化系統疾病 > 肝膽胰疾病`、`生解-Ch09消化系統 > 胰臟` | 拆自 `liver-function`（80 題，無 `dzTags` 全收） |
| `liver-biopsy` | `內外-Ch07消化系統疾病 > 肝膽胰疾病` | 拆自 `gi-diagnostic-procedures`（76 題，無 `dzTags` 全收） |
| `egd` | `內外-Ch07消化系統疾病 > 胃與十二指腸疾病` | 拆自 `gi-diagnostic-procedures`（40 題，無 `dzTags` 全收） |
| `colonoscopy` | `內外-Ch07消化系統疾病 > 腸道疾病 > 腸胃道息肉與大腸癌`、`病理-Ch12消化道疾病 > 大腸疾病` | 拆自 `gi-diagnostic-procedures`＋`colorectal-cancer`（35 題，無 `dzTags` 全收） |
| `stool-analysis` | `基護-Ch18出入院護理與檢體收集 > 入院之常規檢體收集`、`基護-Ch15排泄需要 > 腸道排泄需要`、`內外-Ch07消化系統疾病 > 腸道疾病 > 腸胃道息肉與大腸癌` | 拆自 `bowel-elimination`＋`colorectal-cancer`＋潛血篩檢（139 題，無 `dzTags` 全收） |
| `chest-xray` | `內外-Ch09呼吸系統疾病 > 呼吸系統評估與診療處置` | 拆自 `respiratory-assessment`（40 題，無 `dzTags` 全收） |
| `bronchoscopy` | `內外-Ch09呼吸系統疾病 > 呼吸系統評估與診療處置` | 拆自 `respiratory-assessment`（40 題，無 `dzTags` 全收） |
| `thoracentesis` | `內外-Ch09呼吸系統疾病 > 呼吸系統評估與診療處置`、`內外-Ch09呼吸系統疾病 > 胸廓與肋膜病變 > 肋膜炎、肋膜積水、膿胸、氣胸與血胸` | 拆自 `respiratory-assessment`＋肋膜積水（57 題，無 `dzTags` 全收） |
| `pulmonary-function-test` | `內外-Ch09呼吸系統疾病 > 呼吸系統評估與診療處置`、`內外-Ch09呼吸系統疾病 > 下呼吸道通道病變`、`生解-Ch08呼吸系統 > 呼吸作用` | 拆自 `respiratory-assessment`＋`asthma`（123 題，無 `dzTags` 全收） |
| `artificial-airway` | `內外-Ch09呼吸系統疾病 > 呼吸系統評估與診療處置`、`內外-Ch06急重症與疼痛護理 > 急症護理`、`內外-Ch06急重症與疼痛護理 > 重症護理` | 17 個 `::questions` 題號反查＋比照 `icu-devices`（162 題，無 `dzTags` 全收） |
| `bone-marrow-exam` | `內外-Ch14血液系統疾病 > 血液系統基本概念`、`病理-Ch10血液、造血與淋巴系統疾病 > 血液系統之惡性腫瘤`、`兒科-Ch10兒童血液疾病 > 兒童血液系統之解剖生理與評估` | 題庫 5 題直接命中＋`leukemia`（38 題，無 `dzTags` 全收） |
| `lumbar-puncture-csf` | `內外-Ch15神經系統疾病 > 神經系統基本概念與評估`、`兒科-Ch13兒童神經系統疾病 > 兒童神經系統之解剖生理與評估`、`兒科-Ch13兒童神經系統疾病 > 常見神經系統疾病及其護理 > 熱性痙攣、腦膜炎、雷氏症候群`、`病理-Ch18感官與神經系統疾病 > 中樞神經系統感染與代謝性疾病` | 拆自 `neuro-assessment`＋`cns-infections`（68 題，無 `dzTags` 全收） |
| `eeg` | `內外-Ch15神經系統疾病 > 神經系統基本概念與評估`、`內外-Ch15神經系統疾病 > 其他腦神經疾病與特殊問題` | 拆自 `neuro-assessment`＋`epilepsy`（50 題，無 `dzTags` 全收） |

### 未硬配（6 篇，皆屬 `system: fundamentals`、`group: diagnostic-imaging` 跨系統影像頁）

| slug | 原因 |
|---|---|
| `imaging-overview` | 橫跨 6+ 系統的五大影像總覽，無單一基護／系統 H2 可對應 |
| `ct-scan` | 通用 CT 原理與顯影劑安全（涵蓋腦、胸、腹、腎、血管），無單一對應 H2 |
| `mri` | 通用 MRI 原理與金屬篩檢（涵蓋腦、脊髓、軟組織、關節），無單一對應 H2 |
| `nuclear-medicine` | 橫跨腫瘤 PET、呼吸 V/Q、骨骼掃描、甲狀腺掃描與神經 SPECT，無單一對應 H2 |
| `ultrasound` | 通用超音波頁（涵蓋腹部、腎臟、甲狀腺與產科）；雖題庫在 `產科-Ch03 > 產前胎兒監測與診斷技術` 有 11 筆提及，但 `prenatal-assessment` 已覆蓋產科超音波，硬配會把通用頁誤限於產科 |
| `xray-common-sites` | 同時涵蓋 KUB（泌尿）、腹部（消化）、骨骼（肌骨），無單一對應 H2 |

## 3. 驗證結果

- `node scripts/build-knowledge.mjs`：通過
  - 知識庫：434 篇、6,278 個知識點、4,630 條連結、62 個嵌入、3,206 個考題欄位
  - **章節對照：`401 篇` → `428 篇`有寫**（涵蓋 660/660 個有題目的 H2、162/162 章全部涵蓋）
  - 靜態內容檢查：9,210 題一致
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章 1,860＋543，聯集 2,182 題，316 引用及 CBC 三錨七表通過；放行 0 章，未列入清單警告 0 筆）
- `database/scripts/export_knowledge_questions.py`（使用主倉 `.venv/bin/python` 執行）：輸出 428 篇 → `src/data/knowledge/article-questions.json`
  - 附帶異動 1 篇既有頁：`postpartum-adaptation` `26 → 27` 題（反映先前合併內容後的既有差異）
- **實測截圖（`scripts/shot.mjs`，1440×900 light，0 console errors / 0 exceptions，存於本次對話 scratch 目錄）**：
  - 修正前：
    - `before-urinalysis-light-1440.png`（有 `ExamPresence` 30 題）
    - `before-sodium-light-1440.png`（無 `ExamPresence`）
    - `before-renal-light-1440.png`、`before-renal-lab-light-1440.png`（`sodium` 無題數膠囊排後段）
    - `before-search-urinalysis-light-1440.png`、`before-search-sodium-light-1440.png`（搜尋呈現無差異）
  - 修正後：
    - `after-sodium-light-1440.png`（已出現 `相關考題 83 題（依章節對照）` 與 `出現在` 標籤）
    - `after-renal-lab-light-1440.png`（已出現 `83 題` 膠囊，且可見無 `dzTags` 導致全收排序偏高）
- dev server 已關閉並刪除 `.next`。

## 4. 建議後續（供 A 審閱決定）

1. 本次 `article-questions.json` 已隨 `chapters` 同步重算提交，讓頁首與列表即時出現 `ExamPresence` 與題數膠囊；惟因 26 篇缺 `dzTags`（及 `aliases`），題數為整段 H2 全收。若希望合併前避免題數膨脹，可退回單獨 `article-questions.json`，待後續補齊 `dzTags`＋`aliases`（含既有 `liver-function`）後再一次重算。
2. 6 篇 `diagnostic-imaging` 跨系統影像頁維持不硬配，若之後需在 `/learn` 顯示考題數，建議先訂跨系統影像頁的 `chapters` 歸屬規則或改由 `knowledge_match.py` 支援無章節檢索。
