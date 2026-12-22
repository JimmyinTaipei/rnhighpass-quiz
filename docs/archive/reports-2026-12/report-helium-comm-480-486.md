# 社區衛生護理章節頁第 2 包報告：Ch09～Ch15（480～486）

- 執行者：Antigravity Helium high
- 分支：`helium-comm-480-486`（基於 `helium-comm-472-479`）
- 狀態：**7 章全部 0 pending、0 警告、0 空區塊，已凍結為 `review` v1**，未填入 `reviewedBy`／`reviewedAt`
- `11_社區` 全科 15 章（`472～486`）現況：**15/15 章皆為 `review` v1、0 pending、0 警告、0 空區塊**，合計精選 **365 題**、共讀 **27 處 `sharedAt`**
- 範圍：完稿 `480～486` 與導讀、補齊 3 篇非已放行之 `11_社區` 專屬知識頁缺口段落並重建知識庫與章節產物、撰寫本報告；未改題庫、元件、資料庫、設定、`approved.json`、`preview.json` 與已放行 39 章（`385～402`、`403～410`、`459～471`）

## 總覽

| 章 | 章名 | 版本／狀態 | sourceDigest | 節數（葉節） | 精選題數（去重） | pending | 共讀 (`sharedAt`) | 導讀 |
|---|---|---|---|---:|---:|---:|---:|---|
| 480 | 社區 Ch09 慢性疾病的護理 | v1 / `review` | `02b9297b84ded24ccf0fb73f06e23e4ee2f1b7abbb56c2577e813c0c5daac9b2` | 14（11） | 28 | 0 | 3 | 5 行 |
| 481 | 社區 Ch10 長期照護 | v1 / `review` | `9074f6d46f9ae187b4e5df99ed5ceb7b5934acf067f9a57cbdcd428389619bf2` | 24（16） | 35 | 0 | 3 | 5 行 |
| 482 | 社區 Ch11 社區心理衛生與護理 | v1 / `review` | `6fda60af7100ae65ce67572810b18c6933c3b0aeb14d5cf0691431ecccb8c376` | 17（11） | 21 | 0 | 2 | 5 行 |
| 483 | 社區 Ch12 學校衛生與護理 | v1 / `review` | `70020e3279e01e085e928141d37f01b14a3e8f403cf3f7f3e2721d8a8d092782` | 14（9） | 12 | 0 | 2 | 5 行 |
| 484 | 社區 Ch13 職業衛生與護理 | v1 / `review` | `cfab5ee11b1231059f66f57dbb345fbf1b1ad7e3f9420b3954f965d289b66796` | 17（11） | 22 | 0 | 1 | 5 行 |
| 485 | 社區 Ch14 傳染病防治與護理 | v1 / `review` | `1e385973dc21fd9742c788eeda00d46d576a309d298eea346c65d056e8daff61` | 12（8） | 19 | 0 | 1 | 5 行 |
| 486 | 社區 Ch15 環境衛生與食品衛生 | v1 / `review` | `3ac75014222fc4522be4832514762a4e86b9092f90dafd58d32f81df56bf76c0` | 17（12） | 19 | 0 | 4 | 5 行 |

本包合計：**156 題精選**（各章內零重複、每節 0～3 題，排除附圖題、承前題、送分／雙解爭議題與過時舊制題）、**16 處 `sharedAt` 共讀**、**0 pending**、**0 空區塊**。

### `11_社區` 全科 15 章彙總（472～486）

- 第 1 包（`472～479`）：8 章 v1 `review`，精選 209 題、`sharedAt` 11 處、0 pending、0 警告、0 空區塊
- 第 2 包（`480～486`）：7 章 v1 `review`，精選 156 題、`sharedAt` 16 處、0 pending、0 警告、0 空區塊
- 全科合計：**15 章全部 v1 `review`、精選 365 題、`sharedAt` 27 處、0 pending、0 警告、0 空區塊、0 受影響已放行章號**

## 缺口分流與知識頁補齊

原骨架 `480～486` 共 13 處 `pending` 節，依 `chapter-production.md` 第三節混合版分流：

### 一、已有段（7 節，直接指回原段，改 `primary`／`shared`）

| 章／節 | 題庫名稱 | 指回知識頁錨點 |
|---|---|---|
| 480 `t-8465` | 慢性病概論>慢性病的危險因子 | `health-promotion#applications`、`health-promotion#tobacco-control` |
| 481 `t-8477` | 長期照護需求評估>認知功能評估 | `long-term-care#assessment`（`sharedAt: t-8475-1`）、`dementia#assessment-tools`（唯讀引用，不動已放行 `470`） |
| 481 `t-8487` | 居家照護>居家照護的起源與發展 | `home-care-discharge-planning#home-care-history` |
| 482 `t-8492` | 社區心理衛生與健康的意義與特性>心理衛生與健康的意義 | `community-mental-health#concepts`（唯讀引用，不動已放行 `459`、`460`） |
| 482 `t-8496` | 心理健康促進>社區心理健康促進措施與臺灣實務現況 | `community-mental-health#community-mh-center`、`depressive-disorder#suicide-community`（唯讀引用，不動已放行 `463`、`466`、`470`、`471`）、`community-mental-health#other-topics` |
| 485 `t-8522` | 傳染病防治相關概念>傳染病及其專有名詞之定義 | `notifiable-diseases#epidemiology-terms`、`immunization#immunity-types` |
| 486 `t-8534` | 食品衛生>食品安全衛生之管理與食安五環 | `environmental-food-hygiene#food`（`sharedAt: t-8533-1`） |

### 二、補寫段落（6 節，均落在未受已放行 39 章影響之 3 篇 `11_社區` 專屬知識頁）

| 知識頁 | 新增錨點 | 分流類型 | 對應章／節 | 說明 |
|---|---|---|---|---|
| `content/knowledge/care/school-health.md` | `#school-family-community` | 概念類 | 483 `t-8507` 學校、家庭、社區的連結 | 補家庭層面、社區層面與校園協調（雙向轉介與緊急應變聯絡網）連結方式 |
| `content/knowledge/care/school-health.md` | `#framework-21c` | 概念類（含待核對連結） | 483 `t-8509` 21世紀學校護理實務框架與實作標準 | 補 NASN 五大重疊原則（照護協調、領導、品質改善、社區／公共衛生、實務標準），並註記 2024 更新名稱與待核對官方直連網址 |
| `content/knowledge/care/occupational-health-nursing.md` | `#definition` | 概念類（含待核對連結） | 484 `t-8511` 職業衛生的定義與目的 | 補 Joint ILO/WHO Committee（1950 提出、1995 修訂）四大核心目標與擴充重點；經編譯驗證未影響 `478` 之 `sourceDigest`（因 `478` 僅引用 `#maternal-protection`） |
| `content/knowledge/care/environmental-food-hygiene.md` | `#climate-community` | 概念＋數字類 | 486 `t-8539` 氣候變遷下社區的挑戰 | 補溫度監測與預警（樂活氣象 APP 四級燈號）、社區綠化與避暑空間、弱勢與 6 大高風險族群照護，附國健署預防熱傷害衛教專區網址 |
| `content/knowledge/care/environmental-food-hygiene.md` | `#healthcare-mitigation` | 概念＋數字類 | 486 `t-8540` 醫療照護產業的減緩與調適 | 補 WHO 2023 運作架構之減緩（低碳）與調適（韌性）雙軌策略（標註全球排放約占 4.6% 待核對 WHO 直連網址） |
| `content/knowledge/care/environmental-food-hygiene.md` | `#nurse-roles` | 概念類 | 486 `t-8541` 社區衛生護理人員在環境衛生工作中之職責 | 串連 `community-assessment#community-as-partner` 物理環境次系統，整理評估、監測通報、衛教促進、跨部門協調、弱勢保護與防災應變職責 |

## 受影響已放行章號

**無（0 章）**。經 `git diff --stat content/knowledge/` 確認本包僅修改上述 3 篇 `11_社區` 專屬知識頁，未動到行政 `403～410`、基護 `385～402` 與精神 `459～471` 之任何引用段落；跨科唯讀引用頁（`dementia`、`community-mental-health`、`depressive-disorder`）均僅引用既有錨點未修改正文。且第 1 包 `472～479`（含引用 `occupational-health-nursing#maternal-protection` 之 `478`）之 `sourceDigest` 均未異動。

## 逐章說明（調序、共讀、精選與導讀）

### 480　社區 Ch09 慢性疾病的護理

- **版本／摘要**：v1 `review`，`02b9297b84ded24ccf0fb73f06e23e4ee2f1b7abbb56c2577e813c0c5daac9b2`
- **調序與共讀**：維持 `1→3` 大節順序；消除父節 H2 掛段，拆指各具正文之 H3／H4。`t-8465` 補 `health-promotion#applications` 與 `#tobacco-control`；`t-8467` 補齊 `diabetes#diagnosis`、`#prevention`、`#foot-care`、`lipid-profile#metabolic-syndrome`；`t-8468` 補 `chronic-kidney-disease#nursing-community`、`#diet`、`lipid-profile#targets`；`t-8469` 補 `hypertension#prevention`、`#home-bp`、`stroke#acute-treatment`、`coronary-artery-disease#primary-prevention`；`t-8470` 補 `cancer#screening` 與 `hypertension#weight-alcohol`；`t-8471` 補 `copd#nursing-community`；`t-8472` 補 `gout-drugs#uric-acid-stones`。共讀 3 處：`older-adult-chronic-disease#lifestyle`（`t-8472-2` 指回 `t-8466-1`）、`older-adult-chronic-disease#chronic-disease`（`t-8473-1`、`t-8474-1` 指回 `t-8464-1`）。
- **精選題（28 題）**：`t-8464` 3、`t-8465` 2、`t-8466` 3、`t-8467` 3（排除承前 `107-1_PC_080`、雙解更正 `110-1_PC_078`）、`t-8468` 3、`t-8469` 3、`t-8470` 3（避開舊四癌與 2025 前篩檢規定題）、`t-8471` 2、`t-8472` 1、`t-8473` 3、`t-8474` 2。
- **導讀（5 行）**：`older-adult-chronic-disease#summary`（`慢性病：`、`衛教數字：`）、`diabetes#summary`（`診斷（任一項，`）、`hypertension#summary`（`新指引`）、`chronic-kidney-disease#summary`（`分期：`）。

### 481　社區 Ch10 長期照護

- **版本／摘要**：v1 `review`，`9074f6d46f9ae187b4e5df99ed5ceb7b5934acf067f9a57cbdcd428389619bf2`
- **調序與共讀**：大節調整為 **概論(`t-6429`) → 需求評估(`t-6428`) → 服務模式及類型(`t-6430`) → 現行長期照護服務(`t-6431`) → 居家照護(`t-6432`) → 出院準備服務(`t-6434`) → 護理人員角色(`t-6433`) → 綜合題型(`t-6435`)**；`t-6432` 子節調整為 **起源與發展(`t-8487`) → 型態與範圍(`t-8485`) → 財務與未來發展(`t-8486`)**。消除原骨架 3 處空區塊（`long-term-care#concepts` → `#definition`/`#features`/`#development`、`home-care-discharge-planning#home-care` → `#home-care-history`/`#home-care-agencies`/`#home-nursing`/`#home-nurse-role`、`#discharge-planning` → `#discharge-concepts`/`#discharge-process`/`#discharge-support`）。共讀 3 處：`long-term-care#assessment`（`t-8476-1`、`t-8477-1` 指回 `t-8475-1`）、`home-care-discharge-planning#home-nursing`（`t-8486-1` 指回 `t-8485-2`）。
- **精選題（35 題）**：`t-8478` 3、`t-8479` 2、`t-8475` 2、`t-8476` 1、`t-8480` 3、`t-8481` 3、`t-8482` 3（排除承前 `112-2_PC_076`）、`t-8483` 3（排除承前 `108-2_PC_078`）、`t-8484` 3、`t-8485` 3、`t-8486` 2、`t-8489` 3、`t-8488` 3（排除送分 `109-2_PC_074`）、`t-8490` 1；`t-8477`、`t-8487` 零題照讀。
- **導讀（5 行）**：`long-term-care#summary`（`定義：`、`服務方式（長照服務法第 9 條）：`）、`long-term-care-services#summary`（`四包錢（給付辦法第 7 條）：`、`ABC：`）、`home-care-discharge-planning#summary`（`出院準備：`）。

### 482　社區 Ch11 社區心理衛生與護理

- **版本／摘要**：v1 `review`，`6fda60af7100ae65ce67572810b18c6933c3b0aeb14d5cf0691431ecccb8c376`
- **調序與共讀**：**零修改已放行精神科共用知識頁**（`community-mental-health`、`depressive-disorder` 唯讀引用）。`t-6436` 子節重排為 **意義(`t-8492`) → 特性(`t-8491`)**；`t-6437` 重排為 **西方(`t-8494`) → 臺灣(`t-8493`)**；`t-6439` 重排為 **目的與策略(`t-8498`) → 臺灣實務現況(`t-8497`)**。消除原骨架 2 處空區塊（`#history` → `#history-west`/`#deinstitutionalization`、`#resources` → `#case-management-process`/`#recovery`）。共讀 2 處：`community-mental-health#concepts`（`t-8491-1` 指回 `t-8492-1`）、`community-mental-health#prevention-levels`（`t-8498-1` 指回 `t-8495-1`）。
- **精選題（21 題）**：`t-8491` 2、`t-8494` 1、`t-8493` 1、`t-8495` 3、`t-8496` 3、`t-8498` 3、`t-8497` 3、`t-8499` 2、`t-8500` 3；`t-8492` 零題照讀；`t-8501` 綜合題型不精選（唯一題 `107-2_PC_071` 屬舊制癌篩）。
- **導讀（5 行）**：`community-mental-health#summary`（`特性：`、`去機構化`、`三級預防：`、`資源選擇：`、`復元：`）。

### 483　社區 Ch12 學校衛生與護理

- **版本／摘要**：v1 `review`，`70020e3279e01e085e928141d37f01b14a3e8f403cf3f7f3e2721d8a8d092782`
- **調序與共讀**：`t-6442` 子節重排為 **中央與地方主管機關(`t-8503`) → 學校衛生委員會與各級學校職責(`t-8502`)**；`t-6445` 重排為 **21 世紀實務框架(`t-8509`) → 角色功能與展望(`t-8508`)**。補齊 `school-health#school-family-community` 與 `#framework-21c` 兩處缺口段，並將 `t-8506` 拆指具正文之 `#health-center`、`#health-exam`、`#physical-defects`、`#vision`、`#fitness`。共讀 2 處：`school-health#administration`（`t-8502-1` 指回 `t-8503-1`）、`school-health#models`（`t-8505-1` 指回 `t-8504-1`）。
- **精選題（12 題）**：`t-8503` 2、`t-8502` 2、`t-8504` 1、`t-8505` 2、`t-8506` 3、`t-8508` 2；`t-8507`、`t-8509` 零題照讀；`t-8510` 綜合題型不精選（題目分別屬職安與照專）。
- **導讀（5 行）**：`school-health#summary`（`主管機關：`、`護理人員（第 7 條）：`、`健康中心`、`常見體格缺點（第 11 條）：`、`健康體適能四要素：`）。

### 484　社區 Ch13 職業衛生與護理

- **版本／摘要**：v1 `review`，`cfab5ee11b1231059f66f57dbb345fbf1b1ad7e3f9420b3954f965d289b66796`
- **調序與共讀**：維持 `1→6` 大節順序；消除 `occupational-health-nursing#work` 空區塊（原掛於 `t-6449`），改指 `#disease`／`#injury`／`#health-exam`／`#hazards`／`#health-management`／`#maternal-protection`／`#admin`。補齊 `occupational-health-nursing#definition` 缺口段。共讀 1 處：`occupational-health-nursing#health-management`（`t-8518-1` 指回 `t-8512-1`）。
- **精選題（22 題）**：`t-8512` 1、`t-8513` 3、`t-8514` 3、`t-8515` 2、`t-8516` 3、`t-8517` 3、`t-8518` 3、`t-8519` 1、`t-8520` 3（排除更正答案 `106-2_makeup_PC_074`）；`t-8511` 零題照讀；`t-8521` 綜合題型不精選（唯一題屬長照機構品質指標）。
- **導讀（5 行）**：`occupational-health-nursing#summary`（`主管機關：`、`紀錄保存：`、`特殊健康檢查：`、`五類危害：`、`噪音：`）。

### 485　社區 Ch14 傳染病防治與護理

- **版本／摘要**：v1 `review`，`1e385973dc21fd9742c788eeda00d46d576a309d298eea346c65d056e8daff61`
- **調序與共讀**：維持 `1→4` 大節順序；`t-8522` 補 `notifiable-diseases#epidemiology-terms` 與 `immunization#immunity-types`；`t-8525` 補 `#outbreak-response`、`immunization#childhood-schedule`、`#adult-vaccination`；`t-8526` 補齊 `viral-hepatitis#hepatitis-b-virus`、`sexually-transmitted-infections#treponema-pallidum`、`hiv-aids#public-health`、`childhood-infectious-diseases#measles-virus`；`t-8527` 補 `japanese-encephalitis-virus`、`zika-virus`；`t-8528` 補 `immunization#influenza-vaccine`、`respiratory-viral-infections#novel-influenza-a`、`#sars-cov-2`。共讀 1 處：`notifiable-diseases#epidemiology-terms`（`t-8523-1` 指回 `t-8522-1`）。
- **精選題（19 題）**：`t-8522` 1、`t-8523` 3、`t-8524` 3、`t-8525` 3（排除送分 `108-2_PC_064`）、`t-8526` 3（排除雙解 `110-1_PC_045`）、`t-8527` 3、`t-8528` 3；`t-8529` 綜合題型不精選。
- **導讀（5 行）**：`notifiable-diseases#summary`（`第一類`、`24 小時內通報`）、`immunization#summary`（`預防接種是`）、`tuberculosis#summary`（`結核病由`）、`vector-borne-zoonotic#summary`（`登革熱`）。

### 486　社區 Ch15 環境衛生與食品衛生

- **版本／摘要**：v1 `review`，`3ac75014222fc4522be4832514762a4e86b9092f90dafd58d32f81df56bf76c0`
- **調序與共讀**：維持 `1→5` 大節順序；消除 `environmental-food-hygiene#pollution` 空區塊，改指具正文之 `#pollution-types`、`#air-quality-index`、`#water-pollution`；`t-8530` 拆指 `#water-treatment`、`#water-pollution`、`#sewage`、`#waste`；`t-8533` 補 `environmental-food-hygiene#food`、`infectious-diarrhea#food-poisoning`；補齊 `#climate-community`、`#healthcare-mitigation`、`#nurse-roles` 三處缺口段。共讀 4 處：`environmental-food-hygiene#food`（`t-8534-1` 指回 `t-8533-1`）、`#water-pollution`（`t-8535-3` 指回 `t-8530-2`）、`#pollution-types`（`t-8536-1` 指回 `t-8535-1`）、`#global-issues`（`t-8538-1` 指回 `t-8537-1`）。
- **精選題（19 題）**：`t-8530` 3、`t-8531` 3（排除多解 `115-1_PC_038`）、`t-8533` 3、`t-8534` 1、`t-8535` 3、`t-8536` 1（排除送分 `114-2_PC_039`、`115-3_PC_037`）、`t-8537` 2、`t-8538` 3；`t-8532`、`t-8539`、`t-8540`、`t-8541` 零題照讀。
- **導讀（5 行）**：`environmental-food-hygiene#summary`（`自來水處理：`、`垃圾處理：`、`室內空氣：`、`AQI`、`水汙染越嚴重：`）。

## 驗收命令結果

- `node scripts/build-knowledge.mjs`：通過（434 篇、6331 個知識點、4662 條連結、62 個嵌入、3209 個考題欄位、162/162 章涵蓋、9210 題一致）
- `node scripts/build-chapter-reading.mjs`：通過（公開 39、預覽 2；凍結前僅 `480～486` 異動，凍結後 `來源異動 []`）
- `node --test scripts/chapter-skeleton.test.mjs`：7/7 通過
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章、放行 39 章、**未列入清單警告 0 筆、0 空區塊**；`472～486` 全科 15 章零警告）
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 `相關資源/` 匯出檔，僅檢查形似字元）
- `python3 scripts/normalize-punctuation.py`（改動的 3 篇知識頁）：0 個檔、0 行有變動、0 括號裡有括號
- `npx tsc --noEmit` 與 `npm run lint`：通過（0 錯誤、5 個既有腳本警告：`scripts/e3-zero-check.mjs` 4 筆、`scripts/table-merge.mjs` 1 筆；本機無 `pnpm` 指令，改用 `npm run lint`）
- 未開 dev server、未部署、未合併、未改 `approved.json` 與程式元件。

## 逐行核源單（交 Neon high 複核）

以下列出本包新增及引用關鍵之數字／法規／國際架構與待核對行，請 Neon high 逐行核對（不需讀整頁）：

| 頁 | 錨點 | 原句 | 來源網址 | 核對重點 |
|---|---|---|---|---|
| `content/knowledge/care/school-health.md` | `#framework-21c` | 美國學校護理師協會(NASN)提出之「21 世紀學校護理實務框架」（Framework for 21st Century School Nursing Practice；2024 年更新稱 School Nursing Practice Framework…待核對：NASN 官方最新框架專頁直連網址） | 待補 NASN 官方直連網址 | 確認 NASN 2024 School Nursing Practice Framework 五大原則名稱與官方直連網址 |
| `content/knowledge/care/occupational-health-nursing.md` | `#definition` | 依國際勞工組織與世界衛生組織聯合職業衛生委員會（Joint ILO/WHO Committee on Occupational Health，1950 年提出、1995 年第 12 屆會議修訂擴充；待核對：ILO／WHO 官方文件直連網址） | 待補 ILO／WHO 官方直連網址 | 確認 1950／1995 ILO-WHO 定義與官方原文件直連網址 |
| `content/knowledge/care/environmental-food-hygiene.md` | `#climate-community` | 國健署與氣象署合作之「樂活氣象 APP－健康氣象服務」，以黃燈注意、橘燈警戒、紅燈危險、紫燈高危險四級提示熱傷害風險 | https://www.hpa.gov.tw/Pages/List.aspx?nodeid=440 | 確認國健署預防熱傷害衛教專區及四級燈號、6 大高風險族群原文 |
| `content/knowledge/care/environmental-food-hygiene.md` | `#healthcare-mitigation` | 依世界衛生組織 2023 年《建立氣候韌性與低碳醫療系統運作架構》（待核對 WHO 官方專頁直連網址；全球醫療照護淨溫室氣體排放約占 4.6%） | 待補 WHO 官方直連網址 | 確認 WHO 2023 運作架構專頁直連網址及「約占 4.6%」數據出處（Lancet Countdown 或 WHO 報告） |
| `content/knowledge/care/environmental-food-hygiene.md` | `#food` | 台灣自 **2018 年 7 月 1 日**起全面禁止食品使用不完全氫化油（衛福部食藥署《食用氫化油之使用限制》） | https://www.fda.gov.tw/ | 補食藥署公告直連網址並核對食安法第 22 條、食安五環現行敘述 |
| `content/knowledge/care/environmental-food-hygiene.md` | `#air-quality-index` | 環境部自 **2025-01-01 起同步下修 AQI 對應 PM2.5（24 小時平均）濃度門檻**：良好 0.0–12.4、普通 12.5–30.4、橘 30.5–50.4、紅 50.5–125.4 | https://www.moenv.gov.tw/ | 補環境部空品標準／AQI 修正公告直連網址並核對分段數值 |
| `content/knowledge/care/school-health.md` | `#administration` | 第 6 條協助備置**生理用品**、推動**月經教育**（2026-09-23 新增）；第 16–17 條新增**心理健康教育**；第 24 條全面禁菸、電子煙及新型態菸品 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=H0020050 | 核對《學校衛生法》2026-09-23 修正公布條文號與施行日期 |
| `content/knowledge/care/school-health.md` | `#fitness` | 《國民體適能檢測實施辦法》（2023-11-20 修正、2024-08-01 施行新制，2026-05-21 修正全文 10 條並納入科技檢測） | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=H0120013 | 核對 2026-05-21 修正日期與折返跑／仰臥捲腹規定 |
| `content/knowledge/care/occupational-health-nursing.md` | `#health-exam` | **2028-01-01 起**（勞工健康保護規則第 17 條）：**60 歲以上每年**、**40–59 歲每 2 年**、**未滿 40 歲每 3 年** | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060022 | 核對 2026-06-26 全文修正日期與第 17 條 2028-01-01 施行日 |
| `content/knowledge/care/long-term-care-services.md` | `#ltc-3` | 長照 3.0 期間 **2026–2035**；行政院 **2025-12-31 核定**；2026-01-01 起納入全年齡失智與急性後期整合照護對象 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0070059 | 核對給付辦法第 2 條施行日與衛福部核定公告直連網址 |
| `content/knowledge/care/home-care-discharge-planning.md` | `#home-nursing` | 醫師訪視：**至少每 3 個月 1 次，每 2 個月申報 1 次為限**（健保支付標準 `05307C`） | https://www.nhi.gov.tw/ | 補健保署支付標準直連網址並核對 `05307C` 與居家醫療整合計畫上限 |
| `content/knowledge/care/notifiable-diseases.md` | `#categories` | COVID-19 於 2023 年 5 月降為第四類，**2024 年 9 月起**更名「新冠併發重症」並改為 **1 週內**通報 | https://www.cdc.gov.tw/Disease/Index | 核對疾管署現行一至五類傳染病清單與通報時限是否有最新異動 |
