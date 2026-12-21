# 基護章節頁第 2 包報告：Ch07～Ch12（391～396）

- 執行者：Antigravity Helium high
- 分支：`helium-fa-391-396`（基於 `main`）
- 狀態：**6 章全部 0 pending，已凍結為 `review` v1**，未填入 `reviewedBy`／`reviewedAt`
- 範圍：只改 `content/chapter-reading/fundamentals/391～396`、本包分流補齊的 5 篇知識頁概念類段落與重建產物、本報告與 `checklist.md` 第 16 項；未改題庫、元件、資料庫、設定、`approved.json`、`preview.json`、行政 8 章與基護第 1 包（385～390）

## 總覽

| 章 | 章名 | 版本／狀態 | sourceDigest | 節數（葉節） | 精選題數（去重） | pending | 共讀 (`sharedAt`) | 導讀 |
|---|---|---|---|---:|---:|---:|---:|---|
| 391 | 基護 Ch07 舒適的需要 | v1 / `review` | `ef308a03fd2c398472cd7eeb7f46ad6e1e3cd511e90b0d8f06d662bdcb3beee1` | 18（14） | 34 | 0 | 1 | 5 行 |
| 392 | 基護 Ch08 活動與運動 | v1 / `review` | `e0909b6430df257bf00a61a0fc0d4f2f7546bbd6c8ab7212f643edf0fd91af74` | 11（8） | 18 | 0 | 2 | 5 行 |
| 393 | 基護 Ch09 休息與睡眠 | v1 / `review` | `9ae40234c8395963e671ddc660996ec2a984eada2920a11b4a950c043e1a95e0` | 12（9） | 8 | 0 | 1 | 5 行 |
| 394 | 基護 Ch10 生命徵象 | v1 / `review` | `d9ebe7b5416b65669efc125f2e2a31fd57e228515ebc9ff1e77ca439e6f87b84` | 21（15） | 37 | 0 | 0 | 5 行 |
| 395 | 基護 Ch11 冷熱療法 | v1 / `review` | `77a01feaa4f36e568a94c8c19b33af95b3efedda633886d6d8c5834876f0709a` | 14（10） | 21 | 0 | 0 | 5 行 |
| 396 | 基護 Ch12 營養的需要 | v1 / `review` | `205a301445682ed157eecd52b22596d78ad7ce44116799f6a6bc8a6df2c3e9c7` | 13（9） | 17 | 0 | 0 | 5 行 |

合計：135 題精選（各章內零重複、排除附圖題／承前題／送分與雙解爭議題）、6 章共 4 處 `sharedAt` 共讀、0 pending。

## 知識頁補齊與相容性確認

本包 9 處缺口皆為 **0＋0 題的純概念類**（定義、理論架構、護理診斷與評值框架），未新增任何數字、劑量、切點、統計或法規條文，亦未標註課本出處：

| 知識頁 | 錨點 | 類型 | 對應章節 | 說明 |
|---|---|---|---|---|
| `content/knowledge/procedure/hygiene-comfort-care.md` | `#comfort-concept` | 概念類（新增 `##`） | 391 `t-7304` | 補「舒適的概念」（主觀感受定義、Kolcaba 三層次：舒緩／安逸／超越、四面向：身體／心理精神／環境／社會文化、跨段連結） |
| `content/knowledge/care/activity-immobility.md` | `#nursing-diagnosis-evaluation`、`#nursing-diagnoses`、`#evaluation` | 概念類（新增 `##`＋2 `###`） | 392 `t-7319`、`t-7320` | 補「護理診斷與健康問題」與「護理評值」（整合肌力／ROM／安全／皮膚併發症／自我照顧指標） |
| `content/knowledge/care/sleep-rest.md` | `#nursing-diagnosis-evaluation`、`#nursing-diagnoses`、`#evaluation` | 概念類（新增 `##`＋2 `###`） | 393 `t-7329`、`t-7330` | 補「護理診斷與健康問題」與「護理評值」（睡眠質與量、日間表現、行為改變、環境與安全指標） |
| `content/knowledge/procedure/heat-cold-therapy.md` | `#nursing-process`、`#assessment-diagnosis`、`#evaluation` | 概念類（新增 `##`＋2 `###`） | 395 `t-7352`、`t-7353` | 補「護理評估與護理診斷」與「護理評值」（醫囑／皮膚循環感覺／高危險群評估、常見診斷、療效與燙凍傷安全性評值） |
| `content/knowledge/care/nutrition-assessment-diets.md` | `#nursing-diagnosis-evaluation`、`#nursing-diagnoses`、`#evaluation` | 概念類（新增 `##`＋2 `###`） | 396 `t-7363`、`t-7364` | 補「護理診斷與健康問題」與「護理評值」（進食耐受、體位與生化趨勢、功能修復與衛教指標；統一用詞為「便秘」） |

> **相容性確認**：以上 5 篇（及本包引用的其他 10 篇知識頁）皆未被已放行的行政 403～410 與已 review 的基護 385～390 引用；新增段落皆置於 `## 常見錯誤 {#pitfalls}` 之前、不更動既有錨點。最終執行 `node scripts/build-chapter-reading.mjs` 時 `來源異動 []`；首次執行出現 `386` 係主幹 `f5c07a90` 更新 `386` 至 v2（`4a95a387...`）後本地 `.review` 同步所致，與本包修改無關。

## 逐章說明

### 391　基護 Ch07 舒適的需要

- **版本／摘要**：v1 `review`，`ef308a03fd2c398472cd7eeb7f46ad6e1e3cd511e90b0d8f06d662bdcb3beee1`
- **調序與結構理由**：維持課綱大節 1→4（含 `t-6012` 綜合題型 `practice-only`）。所有父節 H2 改為乾淨容器（`items: []`），原掛父節的子錨點下放至對應子節，消除骨架子樹重疊警告：
  - `t-7303`（影響舒適的因素）：收 `pain-management#assessment`、`#pqrst`、`#scales` 與 `patient-safety-environment#restraint`（涵蓋該節 5 題約束題）
  - `t-7305`（口腔護理）：收 `#oral-assessment`、`#oral-solutions`、`#special-oral-care`、`#dentures`
  - `t-7306`（身體清潔的重要性）：收 `#purpose`、`#dressing`（涵蓋該節 7 題更衣題）
  - `t-7307`（皮膚護理）：收 `#bed-bath`、`#adhesive`
  - `t-7313`（擺位及翻身）：收 `#turning` 與 `#body-mechanics`
- **共讀理由**：`t-7314`（一般臥位）`general-positions-ref` → `general-positions`（`t-7312` 已展開 `positioning-body-mechanics#general-positions` 完整一般與檢查臥位表，不重複展開）
- **精選題（34 題）**：`t-7303` 3（107-2_FA_033、113-3_FA_009、106-2_FA_046）、`t-7305` 3（107-1_FA_033、112-1_FA_034、115-1_FA_020；排除承前題 106-2_makeup_FA_034）、`t-7306` 3（108-1_FA_035、110-1_FA_027、115-3_FA_023）、`t-7307` 3（109-1_FA_033、109-2_FA_036、114-1_FA_023）、`t-7308` 3（105-2_FA_031、109-1_FA_012、111-2_FA_033）、`t-7309` 2（110-2_FA_040、115-2_FA_022；排除承前題 106-2_makeup_FA_035）、`t-7310` 3（106-1_FA_034、107-2_FA_030、111-2_FA_035）、`t-7311` 2（105-1_FA_008、110-2_FA_039）、`t-7312` 3（111-1_FA_035、112-2_FA_034、115-3_FA_020）、`t-7313` 3（107-1_FA_046、111-1_FA_033、112-3_FA_020；排除送分題 110-1_FA_045）、`t-7314` 3（106-2_FA_035、111-2_FA_046、115-1_FA_023）、`t-7315` 3（107-1_FA_029、111-2_FA_036、112-2_FA_036；排除附圖題 113-3_FA_008）；`t-7304` 零題照讀
- **缺口分流結果**：`舒適的重要性>舒適的概念`（0＋0）：**概念類** → 補於 `hygiene-comfort-care#comfort-concept`，改 `primary`
- **導讀（5 行）**：引用 `pain-management#summary` 之 `疼痛是`、`hygiene-comfort-care#summary` 之 `口腔清潔溶液`、`更衣`、`背部按摩`，及 `positioning-body-mechanics#summary` 之 `擺位原則`

### 392　基護 Ch08 活動與運動

- **版本／摘要**：v1 `review`，`e0909b6430df257bf00a61a0fc0d4f2f7546bbd6c8ab7212f643edf0fd91af74`
- **調序與結構理由**：依審閱單重排大節為 **活動及運動(`t-6014`) → 身體對制動的反應(`t-6015`) → 滿足活動及運動需要的護理過程(`t-6013`)**。父節 `items: []`，細拆子節錨點：
  - `t-7321`（活動及運動的基本概念）：`#joint-exercise`、`#isometric-isotonic`、`#rom-terms`、`#rom-joints`、`#rom-practice`
  - `t-7322`（促進及維持適宜的活動）：`#crutches`、`#cane-walker`、`#cast-care`、`positioning-body-mechanics#body-mechanics`
  - `t-7324`（制動對人體各系統的影響）：`activity-immobility#immobility-effects`、`pressure-injury#causes`、`#sites`
  - `t-7317`（護理評估）：`activity-immobility#muscle-strength`、`pressure-injury#braden`
  - `t-7318`（護理措施）：`activity-immobility#interventions`、`pressure-injury#prevention`，並掛 `extensions: ["patient-safety-environment#restraint"]`
- **共讀理由**：`t-7323`（促進活動及預防制動）`rom-practice-ref` → `rom-practice`、`isometric-isotonic-ref` → `isometric-isotonic`（已於 `t-7321` 展開，不重複）
- **精選題（18 題，含跨章題）**：`t-7321` 3（114-2_FA_029、113-2_FA_030、114-2_FA_031，皆跨章）、`t-7322` 3（114-1_FA_029、106-2_makeup_FA_004、105-2_FA_044，皆跨章；排除附圖題 112-3_FA_029）、`t-7323` 3（113-3_FA_028、113-1_FA_031、108-2_FA_046，皆跨章）、`t-7324` 3（108-2_FA_042、111-1_FA_046、115-3_FA_030）、`t-7317` 3（112-2_FA_046 主章、112-2_FA_048／109-2_FA_042 跨章）、`t-7318` 3（109-1_FA_017、111-1_FA_047、114-3_FA_027；排除承前題 107-2_FA_042）；`t-7319`、`t-7320` 零題照讀
- **缺口分流結果**：
  - `滿足活動及運動需要的護理過程>護理診斷與健康問題`（0＋0）：**概念類** → 補於 `activity-immobility#nursing-diagnoses`，改 `primary`
  - `滿足活動及運動需要的護理過程>護理評值`（0＋0）：**概念類** → 補於 `activity-immobility#evaluation`，改 `primary`
- **導讀（5 行）**：引用 `activity-immobility#summary` 之 `依肌力選運動`、`等長運動`、`拐杖`、`長期臥床的影響`，及 `pressure-injury#summary` 之 `Braden 量表`

### 393　基護 Ch09 休息與睡眠

- **版本／摘要**：v1 `review`，`9ae40234c8395963e671ddc660996ec2a984eada2920a11b4a950c043e1a95e0`
- **調序與結構理由**：依審閱單重排大節為 **基本概念(`t-6016`) → 睡眠紊亂／障礙(`t-6018`) → 護理過程(`t-6017`)**；並在 `t-6017` 內調為 **評估(`t-7328`, 1) → 診斷(`t-7329`, 2) → 措施(`t-7327`, 3) → 評值(`t-7330`, 4)**。父節 `items: []`，消除子樹重疊警告。
- **共讀理由**：`t-7333`（嗜睡）`hypersomnia-deprivation-ref` → `hypersomnia-deprivation`（與 `t-7332` 同源，不重複展開）
- **精選題（8 題）**：`t-7325` 3（109-1_FA_043、109-2_FA_044、115-1_FA_030；排除附圖題 106-1_FA_026）、`t-7331` 1（110-2_FA_047）、`t-7332` 1（111-2_FA_048）、`t-7327` 3（108-1_FA_045、108-1_FA_055、112-1_PC_031 跨章；排除承前題 106-2_FA_050）；`t-7326`、`t-7333`、`t-7328`、`t-7329`、`t-7330` 零題照讀
- **缺口分流結果**：
  - `滿足睡眠需要的護理過程>護理診斷與健康問題`（0＋0）：**概念類** → 補於 `sleep-rest#nursing-diagnoses`，改 `primary`
  - `滿足睡眠需要的護理過程>護理評值`（0＋0）：**概念類** → 補於 `sleep-rest#evaluation`，改 `primary`
- **導讀（5 行）**：引用 `sleep-rest#summary` 之 `週期順序`、`REM`、`年齡`、`失眠`、`護理`

### 394　基護 Ch10 生命徵象

- **版本／摘要**：v1 `review`，`d9ebe7b5416b65669efc125f2e2a31fd57e228515ebc9ff1e77ca439e6f87b84`
- **調序與結構理由**：依審閱單重排大節為 **體溫(`t-6019`) → 脈搏(`t-6020`) → 呼吸(`t-6021`) → 血壓(`t-6023`) → 氧氣治療與呼吸道清潔技術(`t-6022`)**（含 `t-6024` 綜合題型 `practice-only`）。父節 `items: []`，將含直接內文的 H2（如 `body-temperature#fever`、`oxygen-therapy#indications`、`airway-clearance#chest-physiotherapy`）與對應 H3 一併下放子節。`t-7345` 改以 `pulse-blood-pressure#bp-basics`、`#bp-factors` 為主讀，並以 `extensions` 連 `hypertension#influencing-factors`。
- **共讀理由**：無（各錨點僅展開一次）
- **精選題（37 題）**：`t-7334` 3（107-1_FA_036、107-2_FA_038、114-2_FA_023；排除雙解題 107-2_FA_036）、`t-7335` 3（111-2_FA_037、114-2_FA_025、115-3_FA_025）、`t-7336` 3（105-2_FA_004、108-2_FA_033、110-1_FA_039）、`t-7337` 3（105-1_FA_042、109-1_FA_037、115-3_FA_026）、`t-7338` 3（105-2_FA_039、107-1_FA_041、111-2_FA_040）、`t-7339` 3（105-2_FA_041、112-2_FA_041、115-1_FA_024）、`t-7340` 3（107-2_FA_037、112-2_FA_039、113-1_FA_026；排除附圖題 109-1_FA_039 與承前題 110-2_FA_006／007）、`t-7341` 2（112-3_FA_023、114-3_FA_026）、`t-7345` 3（106-1_FA_042、106-2_FA_040、113-3_FA_024）、`t-7346` 3（106-2_FA_045、109-2_FA_040、111-2_FA_042）、`t-7347` 1（106-1_FA_039）、`t-7342` 3（114-1_MS_035、110-1_MS_054、105-1_MS_056，皆跨章）、`t-7343` 3（112-3_MS_036、113-2_OP_038、108-2_OP_069，皆跨章）、`t-7344` 1（105-2_OP_059，跨章）
- **缺口分流結果**：0 缺口（無待補）
- **導讀（5 行）**：引用 `body-temperature#summary` 之 `各部位`、`發燒護理：`（避開原行首含 `>` 觸發 HTML 檢查），`pulse-blood-pressure#summary` 之 `脈搏短絀`，`respiratory-assessment#summary` 之 `庫斯毛耳氏`，及 `oxygen-therapy#summary` 之 `低流量`

### 395　基護 Ch11 冷熱療法

- **版本／摘要**：v1 `review`，`77a01feaa4f36e568a94c8c19b33af95b3efedda633886d6d8c5834876f0709a`
- **調序與結構理由**：維持課綱大節 1→4（含 `t-6028` 綜合題型 `practice-only`）；`t-6026` 內依護理過程調為 **評估與診斷(`t-7352`, 1) → 措施(`t-7351`, 2) → 評值(`t-7353`, 3)**。父節 `items: []`，將原散落父節之 `cold-methods`、`cold-indications`、`heat-indications`、`precautions`、`factors`、`complications` 下放至對應子節。
- **共讀理由**：無（各錨點僅展開一次）
- **精選題（21 題）**：`t-7349` 3（106-2_FA_022、109-2_FA_026、111-2_FA_025；排除附圖題 113-1_FA_014）、`t-7350` 3（110-1_FA_030、112-2_FA_026、114-2_FA_015）、`t-7351` 3（105-2_FA_002、111-2_FA_028、115-3_FA_016）、`t-7354` 3（107-1_FA_024、112-2_FA_027、115-3_FA_018）、`t-7355` 3（106-2_FA_027、107-2_FA_024、115-2_FA_015）、`t-7356` 3（106-1_FA_027、107-2_FA_023、114-3_FA_014）、`t-7357` 3（105-2_FA_024、107-1_FA_025、112-1_FA_021）；`t-7352`、`t-7353` 零題照讀
- **缺口分流結果**：
  - `冷熱療法的護理過程>護理評估與護理診斷`（0＋0）：**概念類** → 補於 `heat-cold-therapy#assessment-diagnosis`，改 `primary`
  - `冷熱療法的護理過程>護理評值`（0＋0）：**概念類** → 補於 `heat-cold-therapy#evaluation`，改 `primary`
- **導讀（5 行）**：引用 `heat-cold-therapy#summary` 之 `用冷：`、`用熱：`、`反彈現象`、`濕比乾`、`扭傷`

### 396　基護 Ch12 營養的需要

- **版本／摘要**：v1 `review`，`205a301445682ed157eecd52b22596d78ad7ce44116799f6a6bc8a6df2c3e9c7`
- **調序與結構理由**：維持課綱大節 1→4（含 `t-6032` 綜合題型 `practice-only`）；`t-6030` 內依護理過程調為 **評估(`t-7361`, 1) → 診斷(`t-7363`, 2) → 措施(`t-7362`, 3) → 評值(`t-7364`, 4)**。父節 `items: []`，將營養評估 H2 直接內文(`nutrition-assessment-diets#assessment`)與管灌／靜脈營養各子節錨點完整下放至對應子節。
- **共讀理由**：無（各錨點僅展開一次）
- **精選題（17 題）**：`t-7359` 3（109-1_FA_015、110-1_FA_049、114-1_FA_031）、`t-7360` 2（112-2_FA_044、113-2_FA_031）、`t-7361` 3（105-2_FA_048、111-1_FA_043、115-2_FA_029；排除承前題 105-2_FA_049）、`t-7362` 3（107-2_FA_048、110-2_FA_050、115-2_FA_030；排除附圖題 113-1_FA_027 與雙解題 114-2_FA_028）、`t-7365` 3（106-2_FA_047、109-1_FA_042、115-1_FA_029）、`t-7366` 3（105-1_FA_048、108-2_FA_048、113-1_FA_029）；`t-7363`、`t-7364` 零題照讀
- **缺口分流結果**：
  - `營養需要的護理過程>護理診斷與健康問題`（0＋0）：**概念類** → 補於 `nutrition-assessment-diets#nursing-diagnoses`，改 `primary`
  - `營養需要的護理過程>護理評值`（0＋0）：**概念類** → 補於 `nutrition-assessment-diets#evaluation`，改 `primary`
- **導讀（5 行）**：引用 `nutrition-assessment-diets#summary` 之 `熱量`、`107 年每日飲食指南`、`生化`、`質地飲食進階`，及 `enteral-parenteral-nutrition#summary` 之 `反抽`

## 驗收命令結果

- `node scripts/build-knowledge.mjs`：通過（434 篇、6296 個知識點、4645 條連結、62 個嵌入、3206 個考題欄位、162/162 章涵蓋、9210 題一致）
- `node scripts/build-chapter-reading.mjs`：通過（公開 8、預覽 2、`來源異動 []`）
- `node --test scripts/chapter-skeleton.test.mjs`：7/7 通過
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章、放行 8 章、未列入清單警告 0 筆）
- `collect(project)` 警告與摘要核對：`ALL_WARNINGS=0`，391～396 全部產物存在且 `sourceDigest` 一致
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 `相關資源/` 匯出檔，僅檢查形似字元）
- `python3 scripts/normalize-punctuation.py`（改動的 5 篇知識頁 dry-run）：`0 個檔、0 行有變動`
- `npx next typegen && npx tsc --noEmit`：通過（0 錯誤）
- `npm run lint`（本機環境無 `pnpm`，同上一包改用 `npm run lint`）：通過（0 錯誤、5 個既有腳本警告，非本包修改檔）
- 未開 dev server、未截圖、未部署、未合併（依交辦指示）

## 逐行核源單（交 Neon high 核對）

本包 9 處缺口皆為 **0＋0 題純概念類**（定義、理論架構、護理診斷與評值框架），未新增任何需權威來源核對之數字、劑量、切點、統計或法規行。

**本包無新增逐行核源項目（0 行）**。
