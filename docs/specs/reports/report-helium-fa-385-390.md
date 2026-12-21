# 基護章節頁第 1 包報告：Ch01～Ch06（385～390）

- 執行者：Antigravity Helium high
- 分支：`helium-fa-385-390`（基於 `main`）
- 狀態：**6 章全部 0 pending，已凍結為 `review` v1**，未填入 `reviewedBy`／`reviewedAt`
- 範圍：只改 `content/chapter-reading/fundamentals/385～390`、本包分流補齊的 4 篇知識頁段落與重建產物、本報告與 `checklist.md` 第 16 項；未改題庫、元件、資料庫、設定、`approved.json` 與行政 8 章

## 總覽

| 章 | 章名 | 版本／狀態 | sourceDigest | 節數（葉節） | 精選題數（去重） | pending | 共讀 (`sharedAt`) | 導讀 |
|---|---|---|---|---:|---:|---:|---:|---|
| 385 | 基護 Ch01 緒論 | v1 / `review` | `6eb3343040f365297477e5790e729685b2e8dc156a4f2af8499007aa01da0102` | 16（11） | 30 | 0 | 1 | 5 行 |
| 386 | 基護 Ch02 醫療環境 | v1 / `review` | `c131904d013847a9a1ec995a495bffa6e4574f18a2502051fb2c4a11178c8874` | 13（9） | 15 | 0 | 0 | 5 行 |
| 387 | 基護 Ch03 觀察與溝通 | v1 / `review` | `dded3992a350c8266925cc6859e0e2098b7c250c0479a41f391d62db5898f509` | 15（11） | 21 | 0 | 1 | 5 行 |
| 388 | 基護 Ch04 護理記錄 | v1 / `review` | `3a70171b5aa7029e9193fdadcc5f8e00407cbc64a740a8b033508f0743d0c6f7` | 16（11） | 25 | 0 | 0 | 5 行 |
| 389 | 基護 Ch05 感染控制 | v1 / `review` | `e3a305def089e5f01c345ce97f3bbdc9900a9a5988dc07c412428a4874001e23` | 17（13） | 23 | 0 | 2 | 5 行 |
| 390 | 基護 Ch06 護理過程（重做） | v1 / `review` | `4c3eff70d89a2366fb847e51c20679725b80284dc900570c74ea5c751b94a262` | 12（9） | 18 | 0 | 1 | 5 行 |

合計：132 題精選（各章內零重複、排除附圖題／承前題／送分與雙解爭議題）、6 章共 5 處 `sharedAt` 共讀、0 pending。

## 知識頁補齊與不影響已放行章節處理

| 知識頁 | 錨點 | 類型 | 對應章節 | 說明 |
|---|---|---|---|---|
| `content/knowledge/care/nursing-process.md` | `#procedure-goals` | 概念類（新增 `###`） | 386 `t-7254` | 補「執行護理技術的目標」（安全、舒適、有效達目的、尊重自主與尊嚴、經濟效率） |
| `content/knowledge/care/nursing-process.md` | `#procedure-rationale` | 概念類（新增 `###`） | 386 `t-7255` | 補「執行護理技術的學理考量」（解剖生理、微生物與無菌、物理與身體力學、化學藥理、心理社會與個別化、安全倫理法規） |
| `content/knowledge/care/patient-safety-environment.md` | `#bedmaking` | 概念類（新增 `###`） | 386 `t-7257` | 補「鋪床原則與方法」（感染控制、省力身體力學、舒適安全，以及暫空床／開式床／占床／麻醉床四類比較表） |
| `content/knowledge/care/observation-communication.md` | `#timing-report` | 概念類（微調） | 387 `t-7260` | 於「意識改變」補例「（例如昏迷指數 GCS 明顯下降）」對齊 `108-1_FA_054` |
| `content/knowledge/care/infection-control.md` | `#reservoir-control` | 混合（概念＋1 處數字指引行，新增 `##`） | 389 `t-7290` | 置於 `#mdro-occupational` 之後、`#questions` 之前，補控制傳染源、減少潮濕與有機物孳生、無菌溶液開封管理（含 24 小時國考值與 CDC 單次劑量瓶指引差異）及環境廢棄物連結 |
| `content/knowledge/care/infection-control.md` | `#host-resistance` | 概念類（新增 `##`） | 389 `t-7291` | 置於 `#reservoir-control` 之後、`#questions` 之前，補非特異性防禦、預防接種連結(`[[immunization]]`)、易感宿主監測連結(`[[anc]]`)與保護性環境 |

> **相容性確認**：最初將 `reservoir-control` 與 `host-resistance` 放於 `chain-of-infection` 下或 `#hai` 前時，會改變已放行 `admin/410.json` 所引用 `infection-control` 段落的 `children` 或 `number` 欄位，導致 `410.json` `sourceDigest` 變動；移至 `#mdro-occupational` 後、`#questions` 前後，`admin/403～410` 全部 `sourceDigest` 保持 100% 不變、`來源異動 []`。

## 逐章說明

### 385　基護 Ch01 緒論

- **版本／摘要**：v1 `review`，`6eb3343040f365297477e5790e729685b2e8dc156a4f2af8499007aa01da0102`
- **調序與結構理由**：維持課綱大節 1→5；將原本放在父節且無直接內文（`directLines=0`）的 H2 改為乾淨父容器（`items: []`），改將具體 H3 錨點分派給對應子節，消除骨架原本的子樹重疊警告。
  - `t-7240`（執業法規）：補齊 `#license-vs-certificate`、`#duties`、`#penalties`，涵蓋題庫中的證書／執照 6 年更新(`115-2_FA_002`)與租借證照罰則(`114-3_FA_024`)
  - `t-7241`（倫理原則）：補入 `#confidentiality`、`medical-records-consent#informed-consent` 與 `#patient-rights`，涵蓋同意書簽署順序與病人權利
  - `t-7242`（倫理規範）：補入 `nursing-ethics-principles#code`，對齊 `112-3_FA_004`
  - `t-7248`（護理工作模式）：補入 `nursing-care-models#case-management`，對齊跨章題 `107-1_PC_036`
- **共讀理由**：`t-7246` `five-levels-ref` → `five-levels`（`t-7243` 已展開三段五級，`t-7246` 談疾病自然史與連續線回指同一張表，不重複展開）
- **精選題（30 題）**：`t-7239` 3（115-1_FA_003、114-2_FA_003、112-1_FA_001）、`t-7240` 3（115-2_FA_002、113-1_FA_004、114-3_FA_024）、`t-7241` 3（114-3_FA_004、112-2_FA_002、110-1_FA_055）、`t-7242` 2（108-2_FA_020、112-3_FA_004）、`t-7243` 3（113-3_FA_004、112-1_FA_004、105-1_FA_006；排除附圖題 111-1_FA_001）、`t-7244` 3（110-2_FA_016、112-3_FA_003、115-2_FA_003）、`t-7245` 3（113-3_FA_001、109-1_FA_002、109-2_FA_001；排除附圖題 114-3_FA_002）、`t-7246` 3（106-2_FA_006、111-2_FA_001、114-1_FA_001）、`t-7247` 3（113-3_FA_002、114-2_FA_002、106-2_OP_002）、`t-7248` 1（107-1_PC_036）、`t-7249` 3（105-1_FA_005、112-2_FA_001、113-2_FA_001）
- **缺口分流結果**：0 缺口（無待補）
- **導讀（5 行）**：引用 `nursing-concepts-health#summary` 之 `WHO`、`健康與疾病是`、`Maslow`、`三段五級`、`護理功能`

### 386　基護 Ch02 醫療環境

- **版本／摘要**：v1 `review`，`c131904d013847a9a1ec995a495bffa6e4574f18a2502051fb2c4a11178c8874`
- **調序與結構理由**：維持課綱大節 1→4（含 `t-5992` 綜合題型 `practice-only`）。`t-7250` 細拆 `#injury-types`、`#fall-risk`、`#fall-prevention`、`#restraint`、`#fire`、`#race`、`#radiation`、`#earthquake` 並掛 `extensions: ["patient-safety-reporting#reporting-principles"]`；`t-7252` 掛 `extensions: ["hospital-safety-environment#medical-waste"]`；`t-7253` 補入 `asepsis-sterilization#sterile-field` 與 `infection-control#hand-hygiene` 以承接 19 題；`t-7256` 掛 `extensions: ["asepsis-sterilization#terminal-disinfection"]`
- **共讀理由**：無（各錨點僅展開一次）
- **精選題（15 題）**：`t-7250` 3（110-1_FA_006、115-2_FA_001、110-2_FA_014；避開有選項爭議註記之 109-1_FA_016）、`t-7251` 3（108-2_FA_016、110-2_FA_017、112-1_FA_006）、`t-7252` 3（105-1_FA_003、105-2_FA_006、105-2_FA_007）、`t-7253` 3（107-1_FA_004、107-2_FA_001、115-3_FA_040；排除承前題 108-1_FA_002 與附圖題 114-2_FA_001）、`t-7256` 3（110-1_FA_002、110-2_FA_052、114-2_FA_033）；`t-7254`、`t-7255`、`t-7257` 為零題小節，照讀不選題
- **缺口分流結果**：
  - `護理技術之概念>執行護理技術的目標`（0＋0）：**概念類** → 已補於 `nursing-process#procedure-goals`，改 `primary`
  - `護理技術之概念>執行護理技術的學理考量`（0＋0）：**概念類** → 已補於 `nursing-process#procedure-rationale`，改 `primary`
  - `病人的環境－病人單位>鋪床原則與方法`（0＋0）：**概念類** → 已補於 `patient-safety-environment#bedmaking`，改 `primary`
- **導讀（5 行）**：引用 `patient-safety-environment#summary` 之 `一般舒適室溫`、`傷害分類`、`跌倒好發`、`約束`、`火災`

### 387　基護 Ch03 觀察與溝通

- **版本／摘要**：v1 `review`，`dded3992a350c8266925cc6859e0e2098b7c250c0479a41f391d62db5898f509`
- **調序與結構理由**：維持課綱大節 1→4（含零題綜合題型 `practice-only`）。`t-5993` 保留 `#observation` 前言 2 行；`t-7259` 細拆 `#observation-types`、`#observation-methods`、`#symptoms-signs`、`#process-recording`；`t-7261` 細拆 `#therapeutic-communication`、`#therapeutic-techniques`、`#non-therapeutic`
- **共讀理由**：`t-7262`（會談技巧）`process-recording-ref` → `process-recording`（`t-7259` 已展開行為過程記錄，會談節只共讀回指）
- **精選題（21 題）**：`t-7259` 3（111-2_FA_010、108-2_FA_027、108-2_FA_026）、`t-7260` 1（108-1_FA_054）、`t-7261` 3（107-1_FA_007、112-3_FA_005、114-1_FA_009；排除承前題 108-1_FA_003、112-2_FA_008）、`t-7262` 3（107-2_FA_010、115-3_FA_009、106-2_FA_010）、`t-7263` 3（114-3_FA_009、112-2_FA_006、111-1_FA_008）、`t-7264` 0（唯一題 114-3_FA_007 含附圖，依規則不選）、`t-7265` 1（112-2_FA_007）、`t-7266` 3（108-2_FA_028、105-1_FA_009、106-1_FA_010）、`t-7267` 2（112-1_FA_007、109-1_FA_005）、`t-7268` 2（107-1_FA_009、107-2_FA_009）
- **缺口分流結果**：
  - `觀察>護理師於觀察之角色要點`（1＋0）：**已有段** → 直接指回 `observation-communication#timing-report`（並微調補 GCS 明顯下降舉例），改 `primary`
- **導讀（5 行）**：引用 `observation-communication#summary` 之 `觀察種類`、`症狀`、`治療性溝通`、`同理心`、`護病關係四期`

### 388　基護 Ch04 護理記錄

- **版本／摘要**：v1 `review`，`3a70171b5aa7029e9193fdadcc5f8e00407cbc64a740a8b033508f0743d0c6f7`
- **調序與結構理由**：維持課綱大節 1→5（含零題 `t-7280` 交班報告照讀）。`t-6000` 保留 `#orders` 前言 2 行；`t-7270` 細拆 `#principles`、`#corrections`、`#report`；`t-7275` 補入 `#other-records`；`t-7276` 補入 `medical-records-consent#custody-privacy`；`t-7277`（電子病歷）補入 `nursing-information-systems#security` 以承接跨章題 `105-1_FA_079`；`t-7278` 補入 `#verbal-orders`；`t-7279` 掛 `extensions: ["medication-administration-principles#abbreviations"]`
- **共讀理由**：無（各錨點僅展開一次）
- **精選題（25 題）**：`t-7270` 3（111-1_FA_009、109-1_FA_006、110-2_FA_002）、`t-7271` 1（107-2_FA_011）、`t-7272` 3（108-1_FA_013、106-2_makeup_FA_015、107-2_FA_014）、`t-7273` 3（105-2_FA_014、109-2_FA_007、111-2_FA_013）、`t-7274` 1（105-2_FA_015）、`t-7275` 3（109-1_FA_004、109-2_FA_006、111-2_FA_011）、`t-7276` 3（112-1_FA_009、109-2_FA_014、113-2_FA_007；排除送分題 106-2_makeup_FA_009）、`t-7277` 2（115-3_FA_047、105-1_FA_079）、`t-7278` 3（105-1_FA_027、110-1_FA_013、110-2_FA_021）、`t-7279` 3（106-1_FA_014、106-2_makeup_FA_012、110-1_FA_014）；`t-7280` 零題照讀
- **缺口分流結果**：0 缺口（無待補）
- **導讀（5 行）**：引用 `documentation-orders#summary` 之 `記錄目的`、`時間欄寫`、`寫錯`、`S.O.S.`、`order renew`

### 389　基護 Ch05 感染控制

- **版本／摘要**：v1 `review`，`e3a305def089e5f01c345ce97f3bbdc9900a9a5988dc07c412428a4874001e23`
- **調序與結構理由**：維持課綱大節 1→4（含 `t-6005` 綜合題型 `practice-only`）。細拆原掛在父節的 8 顆項目到對應子節：`t-7282` 放 `asepsis-sterilization#medical-surgical-asepsis` 與 `#spaulding`；`t-7285` 放 `#hand-hygiene` 與 `#standard-precautions`；`t-7286` 放 `#transmission-based-precautions`、`#ppe`、`asepsis-sterilization#sterile-field`、`#surgical-scrub`；`t-7287` 放 `#physical-methods`、`#chemical-disinfectants`、`#sterilization-monitoring`、`#terminal-disinfection`；`t-7290` 掛 `extensions` 連 `patient-safety-environment#medical-waste` 與 `hospital-safety-environment#medical-waste`（不重抄廢棄物表）；`t-7291` 掛 `extensions` 連 `immunization#immunity-types` 與 `anc#reference-and-formula`
- **共讀理由**：
  - `t-7284`（HAI 種類）`hai-ref` → `hai`（`t-7283` 已展開內外生性與常見部位，不重複展開）
  - `t-7292`（控制離開傳染窩的門戶）`chain-exit-ref` → `chain-of-infection`（指定 `row: "出口"`）
- **精選題（23 題）**：`t-7281` 3（107-1_FA_006、108-1_FA_070、112-1_FA_003）、`t-7282` 1（112-2_FA_003）、`t-7283` 3（106-1_FA_007、107-1_FA_003、112-3_FA_001）、`t-7284` 1（106-2_FA_001）、`t-7285` 2（106-1_FA_001、115-3_FA_040）、`t-7286` 3（105-2_FA_001、106-2_makeup_FA_005、111-2_FA_004；排除承前題 106-2_FA_003、106-2_makeup_FA_003）、`t-7287` 3（108-2_FA_001、112-2_FA_004、115-2_FA_004）、`t-7288` 2（106-2_makeup_MS_050、111-2_MS_038）、`t-7289` 1（115-2_MS_049）、`t-7290` 3（113-3_FA_003、114-1_FA_003、111-2_FA_064）、`t-7291` 1（111-2_OP_071）；`t-7292` 零題照讀
- **缺口分流結果**：
  - `控制醫療照護相關感染的方法>清除或控制傳染窩`（2＋9）：**混合（概念＋1 處數字指引行＋既有廢棄物頁連結）** → 已補於 `infection-control#reservoir-control` 並以 `extensions` 連兩處廢棄物段，改 `primary`；24 小時／CDC 單次劑量瓶行已列於文末逐行核源單
  - `控制醫療照護相關感染的方法>增加個體的抵抗力`（0＋1）：**概念類＋既有頁連結** → 已補於 `infection-control#host-resistance` 並以 `extensions` 連 `anc#reference-and-formula` 與 `immunization#immunity-types`，改 `primary`
- **導讀（5 行）**：引用 `infection-control#summary` 之 `感染管制核心`、`手部衛生`、`空氣傳染`、`保護性隔離`，及 `asepsis-sterilization#summary` 之 `清潔`

### 390　基護 Ch06 護理過程（照現範本重做）

- **版本／摘要**：v1 `review`，`4c3eff70d89a2366fb847e51c20679725b80284dc900570c74ea5c751b94a262`
- **調序與結構理由**（不沿用 12-19 示範稿自訂鍵與 `includeChildren: true`）：
  1. 改用題庫標準鍵 `t-6006`、`t-7294`～`t-7302`、`t-6007`、`t-6008`，與 `385～389` 及行政 `403～410` 一致
  2. 大節 `t-6006` 子節維持 **發展史（零題）→ 與醫療過程區別（零題）→ 特點與功能（3＋2 題）**，先建立背景對照再進特點與練習
  3. 大節 `t-6007` **調序**：原題庫 `order_index` 將 `t-7300` 護理評值排於 `t-7301` 護理執行之前，本章依教學與五步驟流程調為 **評估(1) → 診斷(2) → 計畫(3) → 執行(`t-7301`, 4) → 評值(`t-7300`, 5)**
  4. 所有 `includeChildren` 設為 `false` 並逐一列出子節錨點，**確保 Ch02 新補在 `nursing-process#implementation` 底下的 `#procedure-goals`、`#procedure-rationale` 不會滲入 Ch06 執行節**
- **共讀理由**：`t-7301`（護理執行）`interventions-ref` → `interventions`（`t-7299` 已展開獨立／非獨立／相依與措施分類，執行節題目直接測試該表，回指不重印）
- **精選題（18 題）**：`t-7294` 2（112-2_FA_013、114-2_FA_005）、`t-7297` 3（114-3_FA_006、113-1_FA_006、109-2_FA_019）、`t-7298` 3（112-3_FA_007、109-2_FA_018、112-1_FA_014）、`t-7299` 3（112-1_FA_010、113-2_FA_008、113-1_FA_009；排除雙解題 114-2_FA_009）、`t-7301` 3（112-3_FA_006、112-2_FA_014、108-2_FA_024）、`t-7300` 3（106-1_FA_009、108-1_FA_015、111-2_FA_014；排除附圖題 114-2_FA_008）、`t-7302` 1（105-1_FA_011）；`t-7295`、`t-7296` 零題照讀
- **缺口分流結果**：0 缺口（無待補）
- **導讀（5 行）**：引用 `nursing-process#summary` 之 `五步驟`、`主觀資料`、`護理診斷 PES`、`成果目標`、`評值`（重選 `主觀資料` 取代舊示範稿 `初級`）

## 驗收命令結果

- `node scripts/build-knowledge.mjs`：通過（434 篇、6283 知識點、162/162 章涵蓋、9210 題一致）
- `node scripts/build-chapter-reading.mjs`：通過（公開 8、預覽 2、`來源異動 []`）
- `node --test scripts/chapter-skeleton.test.mjs`：7/7 通過
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章、放行 8 章、未列入清單警告 0 筆）
- `collect(project)` 警告檢查：`ALL_WARNINGS=0`，385～390 全部產物存在且摘要相符
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 `相關資源/` 匯出檔，僅執行形似字元檢查）
- `python3 scripts/normalize-punctuation.py`（改動的 4 篇知識頁 dry-run）：`0 個檔、0 行有變動`
- `npm run lint`：通過（0 錯誤、5 個既有腳本警告，非本包修改檔）
- `npx next typegen && npx tsc --noEmit`：通過（0 錯誤）
- 未開 dev server、未截圖（依交辦指示）

## 逐行核源單（交 Neon high 核對）

本包 6 處缺口中有 5 處為純概念類或已有段，僅 **1 行**涉及數字與現行指引差異，列請 Neon high 核源：

| 頁 | 錨點 | 原句 | 來源網址 | 核對重點 |
|---|---|---|---|---|
| `content/knowledge/care/infection-control.md` | `#reservoir-control` | **無菌溶液開封管理**：開封時註記日期與時間；國考(113-3_FA_003)採 **24 小時內**用完或丟棄（不可放置長達 7 天）；現行美國 CDC 注射安全指引則建議不含防腐劑的單次劑量瓶(single-dose vial)開封穿刺後應**立即丟棄、不可留存**，臨床依各院感染管制規範執行 | https://www.cdc.gov/injection-safety/hcp/clinical-safety/index.html | 核對台灣疾管署是否有針對「大瓶無菌沖洗生理食鹽水開封後 24 小時」的官方指引可併引，以及 CDC URL 是否正確連到單次劑量瓶條文 |
