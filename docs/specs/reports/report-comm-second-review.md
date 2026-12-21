# 11_社區（472～486，15 章）整科第二審報告

- 審核者：Antigravity Helium xhigh
- 審核日期：2026-12-21
- 工作區與分支：`/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h2`／`helium-comm-review`（基於 `main` `e65a7b3a`）
- 審核性質：**只審不改**；未改動任何知識頁、章節檔、導讀、題庫、元件、設定、`approved.json` 與 `preview.json`；未開 dev server、未部署、未合併
- 整科結論：**暫不放行，整科留待審（5 章通過、10 章退回）**
  - **通過（5 章）**：`472`、`473`、`475`、`476`、`477`（`472`、`476` 另附 Neon 核源與一致化事項，開放前須一併結清）
  - **退回（10 章）**：`474`、`478`、`479`、`480`、`481`、`482`、`483`、`484`、`485`、`486`

---

## 一、機械檢查結果

於新 worktree 連結既有 `node_modules` 後依 `docs/specs/chapter-production.md` 第八節順序執行（本機無 `pnpm`，lint 改以 `npm run lint` 執行）：

| 命令 | 結果 | 備註 |
|---|---|---|
| `npx next typegen` | 通過 | `Types generated successfully` |
| `node --test scripts/chapter-skeleton.test.mjs` | 通過 | 7/7 通過 |
| `node scripts/build-knowledge.mjs` | 通過 | 434 篇、6337 知識點、4676 連結、62 嵌入、3209 考題欄位；162/162 章涵蓋；9210 題一致 |
| `node scripts/build-chapter-reading.mjs` | 通過 | 公開 39、預覽 2；`472～486` 均無公開產物（`public/chapter-reading/472..486` 不存在） |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | 12-20 核帳 26 章（1860＋543，聯集 2182 題）、放行 39 章、未列入清單警告 0 筆 |
| `collect(project)` 15 章逐章驗證 | **0 警告、摘要全符，但查出盲點** | `472～486` 的 `sourceDigest` 與編譯產物全符，`reviewedBy`/`reviewedAt` 皆未填；**然 `480～486` 缺少 `intro` 欄位，檢查器未報警（見「程式線」）** |
| `npx tsc --noEmit` | 通過 | 0 錯誤 |
| `npm run lint` | 通過 | 0 錯誤、5 既有腳本警告（`scripts/e3-zero-check.mjs` 4、`scripts/table-merge.mjs` 1） |
| `python3 scripts/normalize-punctuation.py`（6 篇異動知識頁 dry-run） | 通過 | 0 檔、0 行變動、0 括號內有括號 |

---

## 二、整科逐章核帳（472～486）

核帳口徑：`public/content-data/meta.json` `chapter_question_counts` 對 `public/content-data/chapters/<id>.json`、`src/data/cross-placement.json`；H2 題數為子樹聯集，與整章 `M`、`X` 逐章比對完全一致（無兄弟重疊或主跨重疊差異）。

| 章 | 章名 | 版本／狀態 | `sourceDigest` | `intro` 欄位／編譯行數 | `meta M`／`bank M`（H2 加總／聯集） | 跨章 `X`（原始／去重） | 節數（葉節） | 真零題節（`M+X=0`） | 共讀 `sharedAt` | 精選（去重） | `pending` | 空區塊 | 結論 |
|---|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| 472 | 緒論與衛生行政體系 | v1 / `review` | `6c53d361…3296a`（符） | `472/intro.md`／5 | 79／79（79／79） | 5／5 | 28（21） | **3**（報告誤寫 4） | 4 | 44（44） | 0 | 0 | **通過**（附核源） |
| 473 | 流行病學 | v1 / `review` | `1d0f880b…b7309`（符） | `473/intro.md`／5 | 73／73（73／73） | 16／16 | 13（9） | 0 | 1 | 24（24） | 0 | 0 | **通過** |
| 474 | 生命統計 | v1 / `review` | `837c0b5a…f6a09`（符） | `474/intro.md`／5 | 35／35（35／35） | 15／15 | 15（10） | 2 | 1 | 19（19） | 0 | 0 | **退回** |
| 475 | 衛生教育與健康促進 | v1 / `review` | `545c7dda…26af5`（符） | `475/intro.md`／5 | 111／111（111／111） | 27／27 | 21（14） | 0 | 0 | 38（38） | 0 | 0 | **通過** |
| 476 | 社區評估與社區健康營造 | v1 / `review` | `3b55a951…e2c01`（符） | `476/intro.md`／5 | 97／97（97／97） | 2／2 | 17（12） | 3 | 0 | 21（21） | 0 | 0 | **通過**（附核源） |
| 477 | 家庭評估與護理 | v1 / `review` | `6a4821a6…69ff4`（符） | `477/intro.md`／5 | 63／63（63／63） | 6／6 | 13（9） | 0 | 2 | 21（21） | 0 | 0 | **通過** |
| 478 | 婦幼衛生 | v1 / `review` | `c14bed00…c72b2`（符） | `478/intro.md`／5 | 42／42（42／42） | 41／41 | 19（14） | **2**（報告誤寫 4） | 1 | 23（23） | 0 | 0 | **退回** |
| 479 | 中老年人的護理 | v1 / `review` | `1bc07e20…c25ef`（符） | `479/intro.md`／5 | 50／50（50／50） | 16／16 | 12（8） | 0 | 2 | 19（19） | 0 | 0 | **退回** |
| 480 | 慢性疾病的護理 | v1 / `review` | `02b9297b…ac9b2`（符） | **缺漏**／**0**（磁碟有 5 行） | 68／68（68／68） | 7／7 | 14（11） | 0 | 3 | 28（28） | 0 | 0 | **退回** |
| 481 | 長期照護 | v1 / `review` | `9074f6d4…619bf2`（符） | **缺漏**／**0**（磁碟有 5 行） | 91／91（91／91） | 14／14 | 24（16） | 2 | 3 | 35（35） | 0 | 0 | **退回** |
| 482 | 社區心理衛生與護理 | v1 / `review` | `6fda60af…cb8c376`（符） | **缺漏**／**0**（磁碟有 5 行） | 40／40（40／40） | 53／53 | 17（11） | 1 | 2 | 21（21） | 0 | 0 | **退回** |
| 483 | 學校衛生與護理 | v1 / `review` | `70020e32…92782`（符） | **缺漏**／**0**（磁碟有 5 行） | 49／49（49／49） | 5／5 | 14（9） | 2 | 2 | 12（12） | 0 | 0 | **退回** |
| 484 | 職業衛生與護理 | v1 / `review` | `cfab5ee1…66796`（符） | **缺漏**／**0**（磁碟有 5 行） | 42／42（42／42） | 11／11 | 17（11） | 1 | 1 | 22（22） | 0 | 0 | **退回** |
| 485 | 傳染病防治與護理 | v1 / `review` | `1e385973…aff61`（符） | **缺漏**／**0**（磁碟有 5 行） | 47／47（47／47） | 59／59 | 12（8） | 0 | 1 | 19（19） | 0 | 0 | **退回** |
| 486 | 環境衛生與食品衛生 | v1 / `review` | `3ac75014…f76c0`（符） | **缺漏**／**0**（磁碟有 5 行） | 80／80（80／80） | 11／11 | 17（12） | **2**（報告誤寫 4） | 4 | 19（19） | 0 | 0 | **退回** |

- **全科彙總**：
  - 主章題數 `M` 加總 = **967**，聯集 = **967**
  - 跨章題數 `X` 加總（各章扣除本章 `M` 後）= **288**
  - 全科 15 章 `M ∪ X` 聯集 = **1,135 題**
  - 精選題 `practiceIds` = **365 題**（整科去重 365 題、每節 0～3 題、無同章重複、**跨章精選 0 題**）
  - 共讀 `sharedAt` = **27 處**（全數指回同章較前位置且來源一致，無循環、無 `row` 欄）
  - 待補 `pending` = **0**；真零題節 = **18 節**；同節重複展開 = **0**；`natural_key`／父子／同層 `order` 完整性 = **全過**

### 兩包報告「零題照讀」勘誤（5 節實為 `0+X` 跨章有題節）

| 章／節 | 題庫位置 | 實際 `M+X` | 跨章題號 | 原報告誤記 |
|---|---|---:|---|---|
| 472 `t-8379` | 全民健康保險制度>健保給付制度與藥品支付 | `0+1` | `105-2_PC_072` | 誤列零題照讀 |
| 478 `t-8443` | 婦幼衛生概論>婦幼衛生的意義、工作對象與範圍 | `0+4` | `115-1_PC_029`、`110-1_PC_053`、`108-2_PC_042`、`107-1_PC_067` | 誤列零題照讀 |
| 478 `t-8445` | 婦女健康保健>更年期保健 | `0+1` | `110-1_OP_036` | 誤列零題照讀 |
| 486 `t-8532` | 環境衛生涵蓋的內容>病媒管制與房屋衛生 | `0+2` | `110-2_PC_069`、`108-1_PC_073` | 誤列零題照讀 |
| 486 `t-8541` | 社區衛生護理人員在環境衛生工作中之職責 | `0+1` | `105-1_PC_050` | 誤列零題照讀 |

---

## 三、阻擋項與退回問題明細（按責任線分類）

### A. 退 Helium（編排、缺欄、精選錯配、漏連既有原段）

| 編號 | 章／節／題號或錨點 | 嚴重度 | 問題與依據 | 建議修正 |
|---|---|---|---|---|
| H-1 | **480～486** `content/chapter-reading/11_社區/480.json`～`486.json` | **阻擋** | 7 章皆**漏填 `"intro": "48x/intro.md"`**；雖磁碟上 `480/intro.md`～`486/intro.md` 各有 5 行且報告宣稱「導讀 5 行」，但編譯產物 `manifest.intro` 全為空陣列 `[]`（0 行）。另以腳本剝除粗體核對磁碟 7 份導讀前綴皆可唯一命中（`485` 的 `第一類` 行首命中唯一） | 補齊 `"intro"` 欄位、遞增 `version`／`revision`、重算 `sourceDigest` 並驗編譯 `manifest.intro.length === 5` |
| H-2 | **485** `t-8526`、`t-8527`、`t-8528` | **阻擋** | 標題明列卻漏連知識庫**既有原段**：① `t-8526` 漏 **淋病**（`sexually-transmitted-infections#neisseria-gonorrhoeae`）；② `t-8527` 漏 **狂犬病**（`rna-viruses#rabies-virus`、`#rabies-pep`）與 **漢他病毒症候群**（`rna-viruses#hantavirus`）；③ `t-8528` 漏 **流感**（`respiratory-viral-infections#influenza-virus`）、**SARS**（`respiratory-viral-infections#sars-cov`）、**MERS**（`respiratory-viral-infections#mers-cov`） | 將上述既有錨點補入對應節 `items`，重編譯與驗摘要 |
| H-3 | **480** `t-8467`（`112-1_PC_078`）、`t-8470`（`112-2_PC_078`） | **阻擋** | 抽查並擴查全章 28 題精選後發現 2 處精選解題段不在本節：① `t-8467` 精選 `112-1_PC_078` 考 **HbA1c 控制目標 `< 7.0%`**，但本節未含 `diabetes#labs`；② `t-8470` 精選 `112-2_PC_078` 考**每週 150 分鐘中強度有氧運動減重**，但 `hypertension#weight-alcohol` 未寫運動量（位於 `older-adult-chronic-disease#lifestyle` 或 `hypertension#exercise`） | `t-8467` 補連 `diabetes#labs`；`t-8470` 補 `sharedAt` 指回 `t-8466-1`（`older-adult-chronic-disease#lifestyle`）或改選本節段內可解題 |
| H-4 | **481** `t-8483`（`114-3_PC_048`） | **阻擋** | 抽查並擴查全章 35 題精選：`114-3_PC_048` 考**喘息服務部分負擔（一般戶 16%、中低收 5%、低收 0%）**，但本節只連 `#respite`（未寫比率），未連 `long-term-care-services#copayment` | `t-8483` 補連 `long-term-care-services#copayment` |
| H-5 | **482** `t-8498`（`105-1_PC_030`） | **阻擋** | 抽查並擴查全章 21 題精選：`105-1_PC_030` 考**慢性精神病人不可隨意停藥／不做停藥準備**，該句僅在 `community-mental-health#exam-points`（不進章節頁），未見於 `t-8498` 所指的 `#prevention-levels` | 改選本節段內可解題，或請 Neon 將該原則補入 `community-mental-health` 正文段 |
| H-6 | **483** `t-8506` | **阻擋** | 節名「健康教學、健康服務與健康環境」，但 `items` 未連既有 `environmental-food-hygiene#school-environment`（校園照度／噪音／窗戶／課桌椅標準缺漏） | 補連 `environmental-food-hygiene#school-environment`（若同時補入 `486` 則注意跨章引用一致） |
| H-7 | **486** `t-8532` | **阻擋** | `t-8532`「病媒管制與房屋衛生」的 2 題跨章題（`108-1_PC_073`、`110-2_PC_069`）皆考**校園環境**標準，本節卻漏連 `environmental-food-hygiene#school-environment` | 補連 `environmental-food-hygiene#school-environment`（並修正報告中誤稱零題的統計） |
| H-8 | **479** `t-8456` | **阻擋** | 節名「老年人的定義與老化學說」（10 題含 3 題扶養比 `109-1_PC_051`/`111-2_PC_041`/`113-3_PC_028`、1 題人口成長因素 `108-1_PC_075`、1 題 Erikson `109-1_PC_007`），但只連 `vital-statistics#aging-society`；全知識庫查無「老化學說」專段 | 補連 `vital-statistics#dependency`、`older-adult-chronic-disease#aging`，並評估請 Neon 補「老化學說」概念段 |
| H-9 | **474** `t-8406`（`107-1_PC_055`） | **阻擋** | 抽查並擴查全章 19 題精選：`107-1_PC_055` 考**臺灣總人口性比於 2013 年低於 100**，該句在 `vital-statistics#ratio-proportion-rate`（`t-8397`），不在 `t-8406` 的 `#data-sources`／`#taiwan-now` | `t-8406` 補 `sharedAt: t-8397-1` 或改選 `#taiwan-now` 可解題 |

### B. 退 Neon（內容證據、跨頁一致、題庫詳解矛盾、待核對直連網址）

| 編號 | 檔案／錨點／題號 | 嚴重度 | 問題與查核結果 | 建議處理 |
|---|---|---|---|---|
| N-1 | **478** 題庫 `106-2_PC_055`（`t-8449` 精選題） | **阻擋** | `explanation_text` **三處自相矛盾**：①「正解為何對」寫「現行常規 14 次…第三期 6 次」；②「⚠️ 最新法規補充」寫「第一期 2 次、第二期 4 次、第三期 8 次」（符合國健署 14 次時程）；③「延伸提醒」卻寫「第一期 2 次、第二期 6 次、第三期 6 次」（錯）。知識頁 `maternal-child-health#prenatal` 本身正確（2+4+8=14） | 修正題庫詳解：主文對齊舊制 10 次（2+2+6）解答 `C`（6 次），新制補充統一為 14 次（2+4+8），刪錯誤延伸提醒 |
| N-2 | `health-administration-system#subsystems:170`、`national-health-insurance#preventive-services` | **中（跨頁不一致）** | `cancer#screening` 已列 **115 年 1 月起新增胃癌（45–74 歲終身 1 次糞便抗原檢測幽門螺旋桿菌）**；`national-health-insurance#preventive-services` 漏列 2026 胃癌篩檢；`health-administration-system#subsystems:170` 首句仍寫「四癌篩檢」且漏列 2026 胃癌 | 依「一個內容一個來源」統一改指 `cancer#screening` 或同步補齊 2026 胃癌篩檢與去除舊開頭 |
| N-3 | `school-health#framework-21c:177` | **中（待核對）** | 該段寫「2024 年更新稱 School Nursing Practice Framework…包含**五大**重疊原則」，經查 NASN 2024 新版框架主架構為 **4 大核心原則**（Care Coordination、Leadership、Quality Improvement、Community/Public Health）置於 Standards of Practice 基底上（5 項並行是 2016 舊版表述） | 核對 `nasn.org` 官方 2024 原圖與定義，釐清 4 原則＋基底與 2016 版差異並補直連網址 |
| N-4 | `national-health-insurance.md:34`（frontmatter `sources`） | **低～中** | `5.17% / 2.11%` 數字經查 2026 確實維持不變，但引用來源為二手商業部落格 `workstem.com` | 改替換為衛福部／健保署官方費率公告直連網址 |
| N-5 | 6 篇補寫與引用頁的「待核對」網址與數字（含兩包核源單） | **待核源** | 全科 `待核對` 共 8 處（皆為網址／統計更新／實驗室切點，**0 處國考答案被降成待核對**）：① `maternal-child-health#rare-disease-prevention`（《罕病法》第 3 條「萬分之一以下」**已查證屬實**，缺公告原函直連網址）；② `community-nursing-process#standards`（缺台灣護理學會官方手冊直連網址）；③ `occupational-health-nursing#definition`（缺 ILO/WHO 1950/1995 官方直連網址）；④ `environmental-food-hygiene#healthcare-mitigation`（4.6% 排放佔比概念屬實，缺 WHO 2023 及 BMJ/Lancet 數據直連網址）；⑤ `vital-statistics#infant-causes:360,365`（未見於本次核源單，缺最新死因年報與安全睡眠直連網址）；⑥ `prenatal-assessment#estriol:295`（既有產科頁切點，與本包無直接衝突） | 交 Neon 依核源單逐行補直連網址並結清；另 33 處僅連官網首頁（`hpa.gov.tw/`、`fda.gov.tw/`、`moenv.gov.tw/`、`nhi.gov.tw/`、`mohw.gov.tw/`、`endo-dm.org.tw/` 等）建議後續逐步收斂為公告專頁 |
| N-6 | `maternal-child-health#overview:68` | **低（最新施行日）** | 115 年 12 月 2 日總統令（華總一義字第 11500119061 號）**已查證屬實**，行政院已配合定於 **2027-01-01 施行**（產假 14 週、陪產檢及陪產假 14 日、育兒留職停薪至滿 9 歲） | 可將「施行日期由行政院定之（勞動部規劃 116 年 1 月 1 日上路）」更新為確認施行日期 |
| N-7 | `community-nursing-process:43,208`、`environmental-food-hygiene#school-environment:184,186` | **低（用詞與課本標籤）** | ① `資源質量` 較偏向大陸用語，台灣建議改「品質」或「質與量」；② `school-environment` 表標／表頭寫「課本（教育部）」，建議改「教育部舊標準／現行基準」以符合 12-20 不標課本原則 | 併入下輪修飾（無實質版權違規：未列書名、章頁、表號或「同書」） |
| N-8 | **479** 老化學說、**484** `t-8512` 演進 | **低（內容厚度）** | `479` `t-8456` 缺「老化學說」專段；`484` `t-8512` 題目（`111-1_PC_071`）確在 `#health-management` 可解，惟「職業衛生與職業健康護理的演進」目前僅有衛福部職場健康促進 1 列，缺國內外職護演進簡史 | 視需求由 Neon 補寫概念段 |

### C. 程式線

| 編號 | 檔案／行號 | 問題 | 建議修正 |
|---|---|---|---|
| C-1 | `scripts/check-chapter-reading.mjs:52-58` | `markdown(data.intro)` 遇 `undefined` 直接返回，且未檢查磁碟是否已有 `<chapterId>/intro.md` 卻漏填於 JSON，導致 `480～486` 全數零警告卻編譯出空導讀 `[]` | 對 `review`／`approved` 章（或磁碟存在 `<id>/intro.md` 時）強制要求 JSON 填入有效 `intro` 路徑並驗證檔案存在 |

---

## 四、法規與高風險數字查核摘要（截至 2026-12-21）

| 項目 | 知識頁位置 | 本次 `search_web` 複核結果 |
|---|---|---|
| 《衛生福利部組織法》2026-09-30 修正公布 | `health-administration-system#reorganization-2026` | **一致**：華總一義字第 11500094191 號令公布；增設社會發展及長期照顧署、兒少及家庭支持署；施行日期由行政院另定（截至目前未發布） |
| 健保一般 5.17%／補充 2.11%（2026） | `national-health-insurance#premium-calc` | **一致**（2026 年仍維持，但來源 URL 需由 `workstem.com` 換為官方） |
| 114 年擴大癌篩＋115 年胃癌篩檢 | `cancer#screening`、`national-health-insurance#preventive-services`、`health-administration-system#subsystems` | **政策正確**：抹片 25–29 歲每 3 年、HPV 35/45/65 歲各 1 次、乳攝 40–74 歲、糞潛血 45–74 歲、115 年起胃癌 45–74 歲終身 1 次。**惟後兩頁漏列 2026 胃癌**（見 N-2） |
| 《罕見疾病防治及藥物法》第 3 條「萬分之一以下」 | `maternal-child-health#rare-disease-prevention` | **一致**（缺衛福部公告原函直連網址） |
| 兒童公費塗氟 115-09-01 放寬至入國小當年度 8/31 | `maternal-child-health#oral-health` | **一致** |
| 新生兒篩檢 2026-07-01 納入 SMA 增為 22 項／全額 750 元 | `maternal-child-health#rare-disease-prevention`、`pediatric-endocrine#newborn-screening` | **一致** |
| 性別平等工作法 115-12-02 總統令（育兒留停 9 歲、產假 14 週、陪產 14 日） | `maternal-child-health#overview` | **一致**（行政院定 2027-01-01 施行，建議更新備註） |
| 公費產檢 14 次時程（2+4+8） | `maternal-child-health#prenatal`（正確）、題庫 `106-2_PC_055`（**矛盾**） | 知識頁**一致**；題庫詳解退 Neon（見 N-1） |
| 《學校衛生法》2026-09-23 修正（第 5、6、11、16、17、19、24 條） | `school-health#administration` | **一致**（華總一義字第 11500093331 號令） |
| 《國民體適能檢測實施辦法》2026-05-21 修正全文 10 條 | `school-health#fitness` | **一致**（運授全部字第 1150400120A 號令，納入科技檢測） |
| 《勞工健康保護規則》2026-06-26 修正／第 17 條 2028-01-01 施行 | `occupational-health-nursing#health-exam` | **一致**（60 歲以上每年、40–59 歲每 2 年、未滿 40 歲每 3 年） |
| 長照 3.0（2026–2035，行政院 2025-12-31 核定） | `long-term-care-services#ltc-3` | **一致** |
| AQI PM2.5 2025-01-01 門檻（12.4／30.4／50.4／125.4） | `environmental-food-hygiene#air-quality-index` | **一致**（2024-09-30 修正空氣品質標準） |
| COVID-19 更名「新冠併發重症」第四類、1 週內通報 | `notifiable-diseases#categories` | **一致**（2024-09-01 生效） |
| 輪狀病毒疫苗 2027-01-01 納入公費、PCV20/PCV21 | `immunization#childhood-schedule`、`#adult-vaccination` | **一致**（輪狀對象為 2026-06-01 起出生，PCV20 115-01-15、PCV21 115-08-10） |

---

## 五、概念類補寫抽查（全查 6 篇異動知識頁、9 個新增錨點，100% 覆蓋）

本次兩包共新增 9 個錨點，已逐行閱讀全部 diff（超出 2 成抽查下限）：

| 知識頁與錨點 | 類型 | 台灣慣用詞／標點 | 課本出處外洩 | 國考答案降待核對 | 備註 |
|---|---|---|---|---|---|
| `national-health-insurance#economic-evaluation` | 概念類 | 通過（CBA/CEA/CUA/QALY/CMA 正確、標點 0 變動） | 無 | 無 | 表 id `1a2b3c4d` 為手填樣式但全域唯一，無衝突 |
| `community-nursing-process#standards` | 概念類 | 通過（評值、計畫、倡導、跨領域合作） | 無 | 無 | 標註缺台灣護理學會官方直連網址（交 Neon） |
| `maternal-child-health#rare-disease-prevention` | 數字法規 | 通過（蠶豆症、脊髓性肌肉萎縮症、萬分之一以下） | 無 | 無 | 缺衛福部公告原函直連網址（交 Neon） |
| `school-health#school-family-community` | 概念類 | 通過（衛生保健組、衛生所、轉介） | 無 | 無 | 乾淨 |
| `school-health#framework-21c` | 概念＋架構 | 通過 | 無 | 無 | 「五大重疊原則」vs NASN 2024「4 原則＋基底」待 Neon 修正（N-3） |
| `occupational-health-nursing#definition` | 概念類 | 通過（適性配置、職業傷病） | 無 | 無 | 缺 ILO/WHO 官方直連網址（交 Neon） |
| `environmental-food-hygiene#climate-community` | 概念＋數字 | 通過（樂活氣象 APP、熱傷害、高風險族群） | 無 | 無 | 附國健署熱傷害專區網址 |
| `environmental-food-hygiene#healthcare-mitigation` | 概念＋數字 | 通過（減緩、調適） | 無 | 無 | 4.6% 排放佔比待補 WHO/Lancet 直連網址（交 Neon） |
| `environmental-food-hygiene#nurse-roles` | 概念類 | 通過（巡、倒、清、刷、社區發展協會） | 無 | 無 | 串連 `community-assessment#community-as-partner` |

- 另抽查既有引用頁之簡繁體與台灣慣用詞：無簡體字外洩；發現 `community-nursing-process:43,208` `資源質量`（非阻擋，見 N-7）；其餘命中的 `病例`、`巴金森`、`手足口病`、`健康教育老師`、`訪視頻率`（子字串）皆屬台灣正確用法或誤中。

---

## 六、跨章與跨科共用原段橫向比對

- **與 `05_基護`（385～402）、`06_行政`（403～410）**：精確錨點重疊 **0**、篇級重疊 **0**（僅內文超連結，如 `nursing-cost-analysis#cost-control`）。兩包異動 6 篇知識頁未影響基護與行政任何已放行章 `sourceDigest`。
- **與 `10_精神`（459～471）**：精確錨點重疊 **14 處**（`community-mental-health` 10 個錨點、`dementia#assessment-tools`、`depressive-disorder#suicide-community`、`family-violence#domestic-violence`、`substance-use-disorders#harm-reduction`）；全為唯讀引用，單一來源一致、無矛盾。
- **與 `08_產科`（428～440）**：精確錨點重疊 **13 處**（`breast-cancer#risk-factors`/`#screening`、`gynecologic-cancers#cervical-*`/`#hpv-vaccine`、`maternal-child-health#breastfeeding`/`#overview`/`#prenatal`、`prenatal-assessment#diagnostic-tests`/`#screening`、`sexually-transmitted-infections#treponema-pallidum`、`vital-statistics#fertility`/`#maternal-infant`）；婦癌篩檢年齡與 `cancer#screening` 一致（乳攝 40–74、抹片 25–29 每 3 年、HPV 35/45/65）；唯讀引用，無衝突。
- **`11_社區` 內部多章共用錨點（9 處）**：`community-health-nursing-intro#roles`（472/475）、`health-promotion#applications`（475/480）、`#healthy-cities`（475/479）、`#tobacco-control`（475/478/480）、`immunization#childhood-schedule`（478/485）、`occupational-health-nursing#maternal-protection`（478/484）、`older-adult-chronic-disease#chronic-disease`（479/480）、`#osteoporosis`（478/479）、`vital-statistics#aging-society`（474/479）— 單一來源清晰、適用條件無矛盾。
- **導讀與長表檢查**：15 份 `intro.md` 均為 5 行條列、引用 `#summary` 唯一行首、無故事與轉場語氣（惟 `480～486` 漏連 JSON）。長表 ≥ 14 列共 16 張（多為 `#pitfalls` 13–17 列，另 `community-health-nursing-intro#roles`、`family-nursing#family-types`、`health-administration-system#departments`、`immunization#childhood-schedule` 各 13 列），構造正確但手機閱讀較長，屬非阻擋資訊。

---

## 七、逐章結論與依據

| 章 | 結論 | 依據摘要 |
|---|---|---|
| 472 | **通過**（附 Neon 核源／一致化） | 編排、44 題精選、4 共讀、5 行導讀、3 真零題節皆過。附 N-2（`#subsystems`／`#preventive-services` 補胃癌篩檢）、N-4（`workstem.com` 換官方）、報告勘誤 `t-8379` 為 `0+1` |
| 473 | **通過** | 首尾、最高題量、共讀 `t-8391` 及敏感度／特異度／PPV／NPV 公式全數核對無誤 |
| 474 | **退回** | **H-9**：`t-8406` 精選 `107-1_PC_055`（性比 2013 低於 100）不在本節來源段（位於 `t-8397`） |
| 475 | **通過** | 首尾、最高題量、`t-8412` 與 38 題精選核對無誤（小提醒：`t-8407` 可考慮補述安適狀態概念） |
| 476 | **通過**（附 Neon 核源） | 首尾、最高題量、3 零題節皆過。附 N-5（`#standards` 補台灣護理學會直連網址）、N-7（`資源質量`） |
| 477 | **通過** | 首尾、最高題量、`t-8434`/`t-8437` 核對無誤（小提醒：`t-8434` 標題列 FAMLIS/SCREEEM 可加 `sharedAt: t-8433-6`） |
| 478 | **退回** | **N-1**：`t-8449` 精選題 `106-2_PC_055` 題庫詳解三處自相矛盾；報告誤列 `t-8443`/`t-8445` 為零題；附 N-5（罕病原函網址）、N-6（性平法施行日） |
| 479 | **退回** | **H-8**：`t-8456`「老年人的定義與老化學說」（10 題含扶養比、人口成長、Erikson）僅連 `vital-statistics#aging-society`，漏連 `#dependency`／`#aging` 且全庫缺老化學說專段（併 N-8） |
| 480 | **退回** | **H-1**：漏填 `"intro"`（編譯 0 行）；**H-3**：`t-8467` 漏連 `diabetes#labs`（`112-1_PC_078`）、`t-8470` 漏連運動量段（`112-2_PC_078`） |
| 481 | **退回** | **H-1**：漏填 `"intro"`（編譯 0 行）；**H-4**：`t-8483` 漏連 `long-term-care-services#copayment`（`114-3_PC_048` 考部分負擔 16%/5%/0%） |
| 482 | **退回** | **H-1**：漏填 `"intro"`（編譯 0 行）；**H-5**：`t-8498` 精選 `105-1_PC_030`（不可隨意停藥）僅在 `#exam-points`，不在 `#prevention-levels` |
| 483 | **退回** | **H-1**：漏填 `"intro"`（編譯 0 行）；**H-6**：`t-8506` 漏連 `environmental-food-hygiene#school-environment`；**N-3**：`#framework-21c` NASN 2024 結構（4 原則＋基底）待 Neon 核對修正 |
| 484 | **退回** | **H-1**：漏填 `"intro"`（編譯 0 行）；另備註 `t-8512` 僅涵蓋衛福部職場促進歷程（可解該題，演進簡史屬非阻擋 N-8） |
| 485 | **退回** | **H-1**：漏填 `"intro"`（編譯 0 行）；**H-2**：`t-8526` 漏淋病、`t-8527` 漏狂犬病與漢他病毒、`t-8528` 漏流感／SARS／MERS 等既有原段 |
| 486 | **退回** | **H-1**：漏填 `"intro"`（編譯 0 行）；**H-7**：`t-8532` 漏連 `environmental-food-hygiene#school-environment`；報告誤列 `t-8532`/`t-8541` 為零題；附 N-5（WHO 4.6% 網址）、N-7（`課本（教育部）` 表頭） |

---

## 八、移交順序建議（停等 A 拍板）

1. **程式線**：先修 **C-1**（`scripts/check-chapter-reading.mjs` 檢查孤兒 `intro.md` 與 `review` 章必有 `intro`），避免後續產科／兒科再漏。
2. **Helium high**：依 **H-1～H-9** 一次修完 `474`、`479`、`480～486`（補 `intro`、補齊既有錨點、調整錯配精選），遞增版號回 `draft` 重算摘要後送複驗，並勘誤兩包報告零題統計。
3. **Neon high**：處理 **N-1**（`106-2_PC_055` 詳解）、**N-2**（胃癌篩檢跨頁一致化）、**N-3**（NASN 2024 框架）、**N-4**（`workstem.com` 換官方）、**N-5**（核源單直連網址與 `vital-statistics#infant-causes`）、**N-6～N-8**（性平法施行日、用詞與老化學說評估）。
4. 全數結清並重跑機械檢查與複驗後，再交 Opus 與預覽站驗收；在此之前 `11_社區` 維持**待審**、不進 `approved.json`。
