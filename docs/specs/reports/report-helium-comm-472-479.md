# 社區衛生護理章節頁第 1 包報告：Ch01～Ch08（472～479）

- 執行者：Antigravity Helium high
- 分支：`helium-comm-472-479`（基於 `main`）
- 狀態：**8 章全部 0 pending、0 警告、0 空區塊，已凍結為 `review` v1**，未填入 `reviewedBy`／`reviewedAt`
- 範圍：新建 `11_社區` 全科 15 章骨架（`472.json`～`486.json` 與 `docs/specs/reports/chapter-gaps-11_社區.md`）、完稿 `472～479` 與導讀、補齊 3 篇 `11_社區` 專屬知識頁缺口段落並重建知識庫與章節產物、撰寫本報告；未改題庫、元件、資料庫、設定、`approved.json`、`preview.json` 與已放行 39 章（`385～402`、`403～410`、`459～471`）

## 總覽

| 章 | 章名 | 版本／狀態 | sourceDigest | 節數（葉節） | 精選題數（去重） | pending | 共讀 (`sharedAt`) | 導讀 |
|---|---|---|---|---:|---:|---:|---:|---|
| 472 | 社區 Ch01 緒論與衛生行政體系 | v1 / `review` | `6c53d361ff07f7aa7f37d0b87dde8c961e0ceedaf5a82c89632670fcf823296a` | 28（21） | 44 | 0 | 4 | 5 行 |
| 473 | 社區 Ch02 流行病學 | v1 / `review` | `1d0f880bf303788125f9d7cf9f3178de8541850dc0214548027d54f016ab7309` | 13（9） | 24 | 0 | 1 | 5 行 |
| 474 | 社區 Ch03 生命統計 | v1 / `review` | `837c0b5ac88f7288118150d7bc86e76285c5d88da963fd2cf1bab4b3eadf6a09` | 15（10） | 19 | 0 | 1 | 5 行 |
| 475 | 社區 Ch04 衛生教育與健康促進 | v1 / `review` | `545c7ddac0bcf2f4084c4003750286fa20a9ba5f21de8ce61d47c30c36926af5` | 21（14） | 38 | 0 | 0 | 5 行 |
| 476 | 社區 Ch05 社區評估與社區健康營造 | v1 / `review` | `3b55a951e1e5c7eaee39604c2b4be86efa0df7beb2357a1e00101b40284e2c01` | 17（12） | 21 | 0 | 0 | 5 行 |
| 477 | 社區 Ch06 家庭評估與護理 | v1 / `review` | `6a4821a61976d692821d3829e956cbc474d869c4a8d9704f084af18335569ff4` | 13（9） | 21 | 0 | 2 | 5 行 |
| 478 | 社區 Ch07 婦幼衛生 | v1 / `review` | `c14bed002b9719a27796a5e32c19680dde998683f011f9618b11a903b46c72b2` | 19（14） | 23 | 0 | 1 | 5 行 |
| 479 | 社區 Ch08 中老年人的護理 | v1 / `review` | `1bc07e208725659c7d63456b1643c5d38110185bb3de3d42766e137ac35c25ef` | 12（8） | 19 | 0 | 2 | 5 行 |

合計：**209 題精選**（各章內零重複、每節 0～3 題，排除附圖題、承前題、送分／雙解爭議題）、**11 處 `sharedAt` 共讀**、**0 pending**、**0 空區塊**。

## 缺口分流與知識頁補齊

原骨架 `472～479` 共 13 處 `pending` 節，依 `chapter-production.md` 第三節混合版分流：

### 一、已有段（10 節，直接指回原段，改 `primary`／`shared`）

| 章／節 | 題庫名稱 | 指回知識頁錨點 |
|---|---|---|
| 472 `t-8370` | 社區衛生護理緒論>定義與學門名稱演進 | `community-health-nursing-intro#definition` |
| 472 `t-8376` | 臺灣健康照護體系>長期照顧與精神疾病照護體系 | `health-administration-system#subsystems`（`sharedAt: t-8374-2`） |
| 474 `t-8398` | 生命統計基本概念>時間介入計量的概念 | `vital-statistics#person-year` |
| 474 `t-8405` | 其他常用生命統計指標>老化指數 | `vital-statistics#dependency`（`sharedAt: t-8404-1`） |
| 476 `t-8425` | 以社區為對象之護理過程>社區衛生護理的概念架構 | `community-nursing-process#models` |
| 476 `t-8429` | 社區健康營造>社區健康營造之歷史緣起與組織類型 | `community-nursing-process#history` |
| 478 `t-8443` | 婦幼衛生概論>婦幼衛生的意義、工作對象與範圍 | `maternal-child-health#overview` |
| 478 `t-8446` | 婦女健康保健>家庭暴力與職場健康維護 | `family-violence#domestic-violence`（唯讀引用）、`occupational-health-nursing#maternal-protection` |
| 478 `t-8452` | 兒童及青少年健康照護>兒童預防保健與各項篩檢、預防接種 | `pediatric-nursing-foundations#policy`、`immunization#childhood-schedule`、`intellectual-disability#early-intervention`（唯讀引用） |
| 478 `t-8454` | 兒童及青少年健康照護>物質濫用、吸菸與憂鬱自殺問題防制 | `health-promotion#tobacco-control`、`substance-use-disorders#harm-reduction`（唯讀引用）、`depressive-disorder#youth`（唯讀引用） |

### 二、補寫段落（3 節，均落在未受已放行 39 章影響之 `11_社區` 專屬知識頁）

| 知識頁 | 新增錨點 | 分流類型 | 對應章／節 | 說明 |
|---|---|---|---|---|
| `content/knowledge/care/national-health-insurance.md` | `#economic-evaluation` | 概念類 | 472 `t-8382` 成本效益分析與成本效果分析 | 補 CBA、CEA、CUA（QALY）與 CMA 比較表與判斷關鍵字；連結既有 `nursing-cost-analysis#cost-control`，不動已放行 `408` 引用頁 |
| `content/knowledge/care/community-nursing-process.md` | `#standards` | 概念類 | 476 `t-8426` 護理過程與社區衛生護理業務標準 | 補「專業照護標準（對應護理過程 5 項）」與「專業表現標準（5 大執業素養）」架構（標註待核對台灣護理學會最新手冊直連網址） |
| `content/knowledge/care/maternal-child-health.md` | `#rare-disease-prevention` | 數字法規類 | 478 `t-8447` 產前遺傳診斷、新生兒篩檢與罕見疾病防治 | 串連既有 `prenatal-assessment#genetic-screening`、`pediatric-endocrine#newborn-screening`、`single-gene-disorders#g6pd`，並補《罕見疾病防治及藥物法》第 3 條「萬分之一以下」公告標準與三項認定原則（附全國法規資料庫 `pcode=L0030003`） |

## 受影響已放行章號

**無（0 章）**。經 `git diff --stat content/knowledge/` 確認本包僅修改上述 3 篇 `11_社區` 專屬知識頁，未動到行政 `403～410`、基護 `385～402` 與精神 `459～471` 之任何引用段落；對於跨科唯讀引用頁（`family-violence`、`substance-use-disorders`、`depressive-disorder`、`intellectual-disability`、`nursing-cost-analysis`），均僅引用既有錨點未修改正文。凍結後重跑 `build-chapter-reading.mjs` 確認 `來源異動 []`。

## 逐章說明（調序、共讀、精選與導讀）

### 472　社區 Ch01 緒論與衛生行政體系

- **版本／摘要**：v1 `review`，`6c53d361ff07f7aa7f37d0b87dde8c961e0ceedaf5a82c89632670fcf823296a`
- **調序與共讀**：大節維持 `1→7` 順序；`t-6384` 子節調整為 **定義與學門名稱演進(`t-8370`) → 發展史(`t-8369`) → 特性與分科(`t-8368`) → 角色與應具備條件(`t-8367`)**，符合從名詞定義到角色功能的教學順序；原骨架多數掛於空父節 H2，均拆指至具正文的 H3。共讀 4 處：`health-administration-system#subsystems`（`t-8375`、`t-8376` 指回 `t-8374-2`）、`national-health-insurance#premium-calc`（`t-8380` 對應 `108-2_PC_059` 二代健保費率，指回 `t-8377-3`）、`community-health-nursing-intro#roles`（`t-8384` 指回 `t-8367-1`）。
- **精選題（44 題）**：`t-8369` 3、`t-8368` 3、`t-8367` 3、`t-8371` 3、`t-8372` 3、`t-8373` 3、`t-8374` 2、`t-8375` 1、`t-8377` 3、`t-8378` 3、`t-8380` 1、`t-8381` 2、`t-8383` 3、`t-8384` 2、`t-8385` 3、`t-8386` 3、`t-8387` 3；`t-8370`、`t-8376`、`t-8379`、`t-8382` 零題照讀。
- **導讀（5 行）**：`community-health-nursing-intro#summary`（`特性：`、`角色判斷關鍵字：`）、`health-administration-system#summary`（`職掌口訣：`）、`national-health-insurance#summary`（`性質：`）、`health-equity#summary`（`SDGs 第 3 項`）。

### 473　社區 Ch02 流行病學

- **版本／摘要**：v1 `review`，`1d0f880bf303788125f9d7cf9f3178de8541850dc0214548027d54f016ab7309`
- **調序與共讀**：大節維持 `1→4` 順序；`t-6393` 子節調整為 **描述(`t-8393`) → 分析(`t-8392`) → 實驗(`t-8394`)**；`t-6394` 調整為 **因果關係判定(`t-8396`) → 社區衛生應用與篩檢(`t-8395`)**。修正原骨架 `t-8395` 只掛 `#screening-examples` 的缺漏，補齊 `#community-application` 與 `#screening-indices`。共讀 1 處：`epidemiology#causation-models`（`t-8391` 指回 `t-8390-1`）。
- **精選題（24 題）**：`t-8388` 3、`t-8389` 3（排除附圖 `112-1_PC_048`、爭議題 `107-2_PC_054`、`108-2_PC_053`）、`t-8390` 3、`t-8391` 2、`t-8393` 3、`t-8392` 3（排除爭議題 `110-1_PC_044`）、`t-8394` 1、`t-8396` 3、`t-8395` 3（排除附圖 `110-2_PC_049`）。
- **導讀（5 行）**：`epidemiology#summary`（`疾病自然史：`、`三段五級：`、`致病模式：`、`研究設計：`、`因果判定`）。

### 474　社區 Ch03 生命統計

- **版本／摘要**：v1 `review`，`837c0b5ac88f7288118150d7bc86e76285c5d88da963fd2cf1bab4b3eadf6a09`
- **調序與共讀**：大節維持 `1→5` 順序；`t-6396` 調整為 **發生率與盛行率(`t-8400`) → 死亡率與致死率(`t-8399`)**（先了解罹病再進死亡指標）；補回 `t-8398`（`#person-year`）與 `t-8405`（共讀 `#dependency`）。共讀 1 處：`vital-statistics#dependency`（`t-8405` 指回 `t-8404-1`）。
- **精選題（19 題）**：`t-8397` 2（排除題性不符的病例對照題 `108-2_PC_062`）、`t-8400` 3、`t-8399` 3、`t-8401` 3（排除承前 `110-2_PC_046`）、`t-8402` 2、`t-8403` 3、`t-8404` 2、`t-8406` 1；`t-8398`、`t-8405` 零題照讀。
- **導讀（5 行）**：`vital-statistics#summary`（`發生率看新病例`、`死亡率`、`婦嬰指標的分母`、`粗率受`、`扶養比`）。

### 475　社區 Ch04 衛生教育與健康促進

- **版本／摘要**：v1 `review`，`545c7ddac0bcf2f4084c4003750286fa20a9ba5f21de8ce61d47c30c36926af5`
- **調序與共讀**：大節維持 `1→7` 順序（含 `t-6406` 綜合題型 `practice-only`）；`t-6403` 子節調整為 **學習範圍與原則(`t-8417`) → 教學方法(`t-8416`) → 計畫設計與評價(`t-8415`)**，符合教學設計先後順序；補齊原骨架漏列之 `#health-literacy`、`#vs-prevention`、`#determinants`、`#conferences`、`#healthy-cities`、`#reasoned-action`、`#concepts`、`#principles`、`#method-by-purpose`、`#steps`、`#objectives`、`#learning-evaluation`、`#applications`。無須 `sharedAt` 共讀。
- **精選題（38 題）**：`t-8407` 3、`t-8408` 3、`t-8409` 3、`t-8410` 3（排除附圖 `115-2_PC_034`）、`t-8411` 3、`t-8412` 3、`t-8413` 3、`t-8414` 3、`t-8417` 3、`t-8416` 3、`t-8415` 3、`t-8418` 1、`t-8419` 3、`t-8420` 1。
- **導讀（5 行）**：`health-promotion#summary`（`健康促進 vs 疾病預防：`、`渥太華憲章(1986)五大行動綱領：`、`健康信念模式：`、`跨理論模式：`）、`health-education#summary`（`依目的選方法：`）。

### 476　社區 Ch05 社區評估與社區健康營造

- **版本／摘要**：v1 `review`，`3b55a951e1e5c7eaee39604c2b4be86efa0df7beb2357a1e00101b40284e2c01`
- **調序與共讀**：大節重排為 **社區概說(`t-6409`) → 社區健康評估(`t-6407`) → 以社區為對象之護理過程(`t-6408`) → 社區健康營造(`t-6410`) → 綜合題型(`t-6411`)**；`t-6408` 子節調整為 **概念架構(`t-8425`) → 護理過程步驟(`t-8424`) → 業務標準(`t-8426`)**。消除 `t-6407` 等空父節 H2，改逐一列出具正文之 H3，並補 `community-nursing-process#standards`。無須 `sharedAt` 共讀。
- **精選題（21 題）**：`t-8427` 3、`t-8428` 3、`t-8421` 3（排除附圖 `114-1_PC_033`）、`t-8422` 3、`t-8423` 2、`t-8424` 3（排除爭議題 `106-2_makeup_PC_061`、`107-1_PC_072`）、`t-8430` 3、`t-8431` 1；`t-8425`、`t-8426`、`t-8429` 零題照讀；`t-8432` 綜合題型不精選（唯一題 `107-2_PC_072` 屬舊制乳癌篩檢規定）。
- **導讀（5 行）**：`community-assessment#summary`（`Warren 五項功能：`、`Anderson 與 McFarlane`、`評估方法：`）、`community-nursing-process#summary`（`社區健康問題的優先順序：`、`社區健康營造步驟`）。

### 477　社區 Ch06 家庭評估與護理

- **版本／摘要**：v1 `review`，`6a4821a61976d692821d3829e956cbc474d869c4a8d9704f084af18335569ff4`
- **調序與共讀**：大節重排為 **家庭與家庭護理概論(`t-6414`) → 家庭評估(`t-6412`) → 家庭護理過程(`t-6413`) → 綜合題型(`t-6415`)**；補齊 `#development`、`#roles`、`#power`、`#crisis`、`#resources`、`#tools`、`#genogram`、`#home-visit`。共讀 2 處：`family-nursing#family-definition`（`t-8440` 指回 `t-8439-1`）、`family-nursing#nursing-process`（`t-8437` 指回 `t-8436-1`）。
- **精選題（21 題）**：`t-8439` 3、`t-8440` 1、`t-8433` 3（排除附圖／爭議 `105-2_PC_011`、`108-2_PC_051` 與承前 `113-1_PC_041`）、`t-8434` 3（排除附圖 `112-2_PC_063`）、`t-8435` 1、`t-8436` 3、`t-8437` 3（排除承前 `111-2_PC_075`）、`t-8438` 3（排除承前 `109-1_PC_067`）、`t-8441` 1。
- **導讀（5 行）**：`family-nursing#summary`（`家庭類型：`、`Duvall`、`APGAR：`、`工具：`、`家庭護理：`）。

### 478　社區 Ch07 婦幼衛生

- **版本／摘要**：v1 `review`，`c14bed002b9719a27796a5e32c19680dde998683f011f9618b11a903b46c72b2`
- **調序與共讀**：大節維持 `1→5` 順序（含 `t-6420` 綜合題型 `practice-only`）；`t-6416` 調整為 **意義對象範圍(`t-8443`) → 現況及未來策略(`t-8442`)**；`t-6418` 調整為 **孕產婦與嬰幼兒健康管理(`t-8449`) → 優生保健(`t-8450`) → 產前遺傳診斷／新生兒篩檢／罕病防治(`t-8447`) → 生育調節／母乳哺育(`t-8448`)**；`t-6419` 調整為 **兒童預防保健與接種(`t-8452`) → 常見健康問題(`t-8451`) → 事故傷害(`t-8453`) → 物質濫用／吸菸／憂鬱防制(`t-8454`)**。`t-8444` 將空父節 `gynecologic-cancers#cervical` 拆列 `#cervical-risk`、`#cervical-screening`、`#hpv-vaccine` 並補 `breast-cancer#risk-factors` 消除空區塊。共讀 1 處：`maternal-child-health#overview`（`t-8442` 指回 `t-8443-1`）。
- **精選題（23 題）**：`t-8442` 3、`t-8444` 3、`t-8449` 3（排除送分 `105-1_PC_046`）、`t-8450` 2、`t-8447` 2、`t-8448` 3、`t-8452` 3、`t-8451` 3、`t-8453` 1；`t-8443`、`t-8445`、`t-8446`、`t-8454` 零題照讀；`t-8455` 綜合題型不精選（唯一題 `107-2_PC_077` 屬老化生理）。
- **導讀（5 行）**：`maternal-child-health#summary`（`家庭計畫：`、`產檢：`、`母嬰親善：`、`優生保健法：`、`兒童口腔：`）。

### 479　社區 Ch08 中老年人的護理

- **版本／摘要**：v1 `review`，`1bc07e208725659c7d63456b1643c5d38110185bb3de3d42766e137ac35c25ef`
- **調序與共讀**：大節維持 `1→4` 順序；`t-8456` 改指 `vital-statistics#aging-society`、`t-8460` 改指 `health-promotion#healthy-cities`、`t-8462` 改指 `family-violence#elder-abuse` 並共讀 `older-adult-chronic-disease#policy`（對應獨居老人界定題 `112-2_PC_066`）。共讀 2 處：`older-adult-chronic-disease#policy`（`t-8462-2`、`t-8463-1` 指回 `t-8461-1`）。
- **精選題（19 題）**：`t-8456` 3、`t-8457` 3、`t-8458` 3、`t-8459` 3（排除更正答案爭議題 `113-3_PC_039`）、`t-8460` 2、`t-8461` 3、`t-8462` 1、`t-8463` 1。
- **導讀（5 行）**：`older-adult-chronic-disease#summary`（`正常老化：`、`衰弱`、`Fried`、`SOF`、`ICOPE`）。

## 驗收命令結果

- `node scripts/build-knowledge.mjs`：通過（434 篇、6325 個知識點、4661 條連結、62 個嵌入、3209 個考題欄位、162/162 章涵蓋、9210 題一致）
- `node scripts/chapter-skeleton.mjs 11_社區`：完成 15 章骨架與 `chapter-gaps-11_社區.md`（原初篩 26 節候選缺口）
- `node scripts/build-chapter-reading.mjs`：通過（公開 39、預覽 2；凍結後 `來源異動 []`）
- `node --test scripts/chapter-skeleton.test.mjs`：7/7 通過
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章、放行 39 章、**472～479 零警告、零空區塊**；其餘 7 筆警告均屬未開始製作的第 78 節 `481`、`482`、`484`、`486` 骨架）
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 `相關資源/` 匯出檔，僅檢查形似字元）
- `python3 scripts/normalize-punctuation.py`（改動的 3 篇知識頁）：0 個檔、0 行有變動、0 括號裡有括號
- `npx tsc --noEmit` 與 lint：通過（0 錯誤、5 個既有腳本警告：`scripts/e3-zero-check.mjs` 4 筆、`scripts/table-merge.mjs` 1 筆；本機無 `pnpm` 指令，改用 `npm run lint`）
- 未開 dev server、未部署、未合併、未改 `approved.json` 與程式元件。

## 逐行核源單（交 Neon high 複核）

以下列出本包新增及引用關鍵之數字／法規／待核對行，請 Neon high 逐行核對（不需讀整頁）：

| 頁 | 錨點 | 原句 | 來源網址 | 核對重點 |
|---|---|---|---|---|
| `content/knowledge/care/maternal-child-health.md` | `#rare-disease-prevention` | 盛行率標準：依中央主管機關公告，為疾病盛行率在**萬分之一以下**（待核對：衛福部公告標準原函直連網址） | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0030003 | 核對《罕見疾病防治及藥物法》第 3 條及衛福部公告盛行率「萬分之一以下」標準原函直連網址 |
| `content/knowledge/care/maternal-child-health.md` | `#rare-disease-prevention` | 防治範圍：涵蓋罕見疾病藥物之專案供應、罕病醫療費用與維持生命所需特殊營養食品補助，以及國際醫療合作、防治宣導與研究發展 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0030003 | 核對現行條文涵蓋項目是否完整無誤 |
| `content/knowledge/care/community-nursing-process.md` | `#standards` | 參考台灣護理學會社區衛生護理專業規範與公共衛生護理實務標準架構（待核對官方最新手冊直連網址） | 待補台灣護理學會官方直連網址 | 確認台灣護理學會是否公開最新版社區衛生護理專業範疇／業務標準直連網址 |
| `content/knowledge/care/health-administration-system.md` | `#reorganization-2026` | 衛生福利部組織法 **2026-09-30 修正公布**（第 2、5、8 條），**施行日期由行政院以命令定**；截至 2026-10 未見施行命令 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0000055 | 確認行政院是否已公告施行日期，避免考生混淆現行次級機關名稱 |
| `content/knowledge/care/national-health-insurance.md` | `#premium-calc` | **2021 年起一般費率 5.17%、補充保費 2.11%**，2026 年仍維持 | https://www.workstem.com/tw/blog/2026-labor-insurance-premium-calculation-guide/ | 確認衛福部／健保署官方公告 2026–2027 一般與補充保險費率（替換二手網站連結） |
| `content/knowledge/care/national-health-insurance.md` | `#preventive-services` | 2025 年起：乳房攝影 **40–74 歲**每 2 年；糞便潛血 **45–74 歲**每 2 年；子宮頸抹片 **25–29 歲每 3 年**、**HPV 檢測 35、45、65 歲**各 1 次 | https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4809&pid=18712 | 確認 114 年擴大癌症篩檢現行官方年齡條件與胃癌幽門桿菌篩檢最新公告 |
| `content/knowledge/care/national-health-insurance.md` | `#preventive-services` | 2025-08-01 起 B、C 型肝炎篩檢全面擴大為**民國 75 年（含）以前出生至 79 歲**終身 1 次，不再區分原住民 | https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4878&pid=19609 | 核對國健署原網址有效與現行資格 |
| `content/knowledge/care/maternal-child-health.md` | `#overview` | 115 年 12 月 2 日總統令（華總一義字第 11500119061 號）公布修法，更名「育兒留職停薪」並放寬至子女**滿 9 歲前（8 歲以下）**，最長仍為 2 年 | https://www.mol.gov.tw/1607/28162/28166/90735/100097/post | 核對總統令條文與行政院施行日是否已發布 |
| `content/knowledge/care/maternal-child-health.md` | `#oral-health` | 一般兒童公費塗氟自 **115 年 9 月 1 日**起由未滿 6 歲放寬至**入國小當年度 8 月 31 日止**，每半年 1 次 | https://health.tainan.gov.tw/warehouse/1735AE9A-0821-4D02-BDE4-CEC48461019F/未滿6歲兒童及未滿12歲弱勢兒童牙齒塗氟保健服務常見問題0601_0048303002.pdf | 確認衛福部口腔健康司官方原公告直連網址與實施情形 |
| `content/knowledge/care/pediatric-nursing-foundations.md` | `#policy` | 國健署未滿 7 歲**兒童預防保健服務共 7 次**；自 **2024 年 7 月 1 日**起全面新增 **6 次兒童發展篩檢服務** | https://www.hpa.gov.tw/ | 補國健署兒童發展篩檢服務專頁直連網址（目前僅連首頁） |
| `content/knowledge/disease/pediatric-endocrine.md` | `#newborn-screening` | 台灣公費篩檢：2019-10 起 **21 項**；**2026-07-01 起 22 項**，新增**脊髓性肌肉萎縮症(SMA)**，並改為全額公費 | https://www.mohw.gov.tw/cp-16-87007-1.html | 核對衛福部新聞稿是否如期於 2026-07-01 上路與全額 750 元補助 |
| `content/knowledge/care/older-adult-chronic-disease.md` | `#policy` | **獨居老人的界定**：前提為年滿 **65 歲以上**且非住全日型機構；同住者無照顧能力視同獨居 | 待補衛福部社家署直連網址 | 補社家署獨居老人關懷服務官方直連網址 |
