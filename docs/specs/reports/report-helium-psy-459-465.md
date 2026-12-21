# 精神科章節頁第 1 包報告：Ch01～Ch07（459～465）

- 執行者：Antigravity Helium high
- 分支：`helium-psy-459-465`（基於 `helium-fa-397-402` `5599d893`）
- 狀態：**7 章全部 0 pending，已凍結為 `review` v1**，未填入 `reviewedBy`／`reviewedAt`
- 範圍：新建 `10_精神` 全科骨架（`459.json`～`471.json` 與 `docs/specs/reports/chapter-gaps-10_精神.md`）、完稿 `459～465` 與導讀、補齊 6 篇知識頁缺口段落與重建產物、撰寫本報告與 `checklist.md` 第 16 項；未改題庫、元件、資料庫、設定、`approved.json`、`preview.json`、行政 8 章與基護 18 章（`385～402`）

## 總覽

| 章 | 章名 | 版本／狀態 | sourceDigest | 節數（葉節） | 精選題數（去重） | pending | 共讀 (`sharedAt`) | 導讀 |
|---|---|---|---|---:|---:|---:|---:|---|
| 459 | 精神 Ch01 精神醫學與護理的發展史及基本概念 | v1 / `review` | `569007cd8303301f8ca083f0562b16c14e7e9f4562343762466b2774b7352af9` | 28（22） | 22 | 0 | 4 | 5 行 |
| 460 | 精神 Ch02 精神科護理的倫理與法律觀 | v1 / `review` | `dd2817df2a2a46d4b75d691346f732938d47a5beae6a69614dfc2c49a66b71d4` | 15（11） | 22 | 0 | 3 | 4 行 |
| 461 | 精神 Ch03 精神疾病的病因、症狀、診斷與分類 | v1 / `review` | `6829e13de23e936657c1d9792bbfdd96cfc87da907c446022fdd52a96fd88086` | 24（19） | 27 | 0 | 4 | 4 行 |
| 462 | 精神 Ch04 治療性溝通與人際關係 | v1 / `review` | `5680eb117ba231c97219f11d244163b5da4c718c87def0ff5ed4b47aa29667a6` | 23（17） | 28 | 0 | 7 | 5 行 |
| 463 | 精神 Ch05 肌體治療 | v1 / `review` | `71acf1ae19a1396e00b8138306b6b7a3b7290fb12ff66194ccc508201be2acd6` | 19（14） | 26 | 0 | 5 | 5 行 |
| 464 | 精神 Ch06 精神科常用的治療方法 | v1 / `review` | `a1ae5bb0e0f6804c7596072fda91133d7a24424f0b9a633a0dcfc74583e4bd93` | 31（24） | 56 | 0 | 4 | 5 行 |
| 465 | 精神 Ch07 思考障礙病人的護理 | v1 / `review` | `be2bf03c3cc97b35d43874d5aa4098a4312df3c6e9ba191e7e66b1e2f6cc6b08` | 18（13） | 27 | 0 | 3 | 5 行 |

合計：208 題精選（各章內零重複、排除附圖題／承前題／送分與雙解爭議題及 `extra_notes` 具 `爭議核心` 標記者）、7 章共 30 處 `sharedAt` 共讀、0 pending。

## Muse 起稿清單

無。原骨架初篩 47 處候選缺口（`459` 15、`460` 6、`461` 10、`462` 6、`463` 3、`464` 4、`465` 3），經逐段核對後大多屬「已有段」可直指既有錨點，每章實際需補寫段落均 ≤ 5 處（遠低於上限 8 處），因此 7 章全數完成 `0 pending` 並凍結為 `review`。

## 審閱單調整

對照 `工作文件/精神-13章審閱單-2026-12-20.md`，所有大節教學順序皆沿用審閱單建議（含 `461` Ch03 改為 `1→5→2→3→4`）。以下記錄子節主讀錨點較審閱單／骨架起點之實質調整：

| 章／節 | 原建議起點 | 改為 | 理由 |
|---|---|---|---|
| 459 `t-8160` 世界精神醫學觀 | 骨架 pending（建議 `psychiatric-nursing-foundations#ancient`） | `community-mental-health#history-west` | WHO 強調病人有權在社區而非機構接受照護已寫在 `#history-west`，直接對應 `108-1_PC_001` |
| 459 `t-8166` 精神衛生法之頒布與實施 | 骨架 pending（建議 `psychiatric-nursing-foundations#taiwan`） | `schizophrenia#law` | 法規修正時程與新舊制對照完整收錄於 `schizophrenia#law` |
| 460 `t-8182` 精神衛生護理倫理的衝突與困境 | 骨架 pending（建議 `nursing-ethics-principles#four-principles`） | `schizophrenia#ethical-dilemmas` | 避免改動已放行 `admin/410` 與 `fundamentals/385` 引用之 `nursing-ethics-principles#four-principles`，並補上自殺防範／保密例外／青少年雙重評估 |
| 460 `t-8191` 護理人員本身的法律權利與責任 | 骨架共讀 `schizophrenia#patient-rights` | `nursing-personnel-act#duties`、`nursing-personnel-act#penalties` | 對應審閱單第 4 大節，直接對讀護理人員業務責任與罰則 |
| 461 `t-8192`～`t-8210`、`t-8197`～`t-8206` | 骨架多處自動誤配至 `#holistic-assessment` 或 `#insight` | 依子節內容分別對齊 `#mental-status`、`#psychological-tests`、`#perception`、`#delusions`、`#thought-form`、`#memory-cognition`、`#affect-behavior`、`#dsm5-classification`、`#psychiatric-nursing-diagnoses`、`#freud`、`#defense-mechanisms`、`#dopamine-pathways`、`#biopsychosocial`、`#behavior-theory`、`#family-concepts` | 修正自動配對錯位 |
| 462 `t-8214`～`t-8227` | 骨架多數子節共讀 `schizophrenia#communication-extra` | 依子節分別對齊 `observation-communication` 各精準錨點與 `schizophrenia#communication-theories`、`#communication-techniques`、`#non-therapeutic` | 消除過度集中於補充段，對齊審閱單建議主讀原段 |
| 463 `t-8236`～`t-8238` 其他肌體治療 | 審閱單以 `depressive-disorder#treatment-principles` 為查找起點 | `depressive-disorder#other-somatic-therapies` | 新增表格整合光照療法、rTMS、VNS、睡眠剝削、快速安神法與精神外科手術（含 DBS） |
| 465 `t-8266`～`t-8276` | 骨架多處自動誤配至 `#delusional-disorder`、`#insight`、`#drugs` | 依子節分別對齊 `#course`、`#diagnostic-criteria`、`#spectrum`、`#symptom-domains`、`#etiology`、`#prognosis`、`#drugs`、`#schizoaffective-care`、`#delusional-disorder`、`#delusions`、`#nursing-priorities`、`#nursing-hallucination`、`#nursing-delusion`、`#nursing-negative`、`#nursing-community`、`#nursing-self-esteem` | 修正自動配對錯位並補齊兩處「病因與治療原則」與「增進自尊」 |

## 知識頁補齊與相容性確認

刻意避開與已放行／已審章節重疊的 4 篇知識頁（`nursing-ethics-principles`、`nursing-personnel-act`、`nursing-process`、`observation-communication`），所有新增段落皆落在 `10_精神` 專屬或未重疊頁面：

| 知識頁 | 錨點 | 類型 | 對應章節 | 說明 |
|---|---|---|---|---|
| `content/knowledge/care/psychiatric-nursing-foundations.md` | `#chinese-history`、`#taiwan-system`、`#taiwan-policy` | 概念＋數字政策類 | 459 `t-8161`、`t-8164`、`t-8165`、`t-8167` | 補中國精神醫學簡史、臺灣精神醫療發展與體系人力、強化社會安全網第二期計畫（部分網址待核源） |
| `content/knowledge/care/community-mental-health.md` | `#psychiatric-emergency` | 概念類 | 459 `t-8180` | 補精神科急診常見情境與處置優先順序 |
| `content/knowledge/disease/schizophrenia.md` | `#memory-cognition`、`#psychological-tests`、`#schizoaffective-care`、`#delusional-disorder`（增補病因治療）、`#dsm5-classification`、`#psychiatric-nursing-diagnoses`、`#communication-theories`（增補 NLP）、`#nursing-self-esteem`、`#voluntary-vs-involuntary`、`#legal-responsibility`、`#ethical-dilemmas` | 概念＋數字法規類 | 460 `t-8182`、`t-8188`、`t-8189`；461 `t-8194`、`t-8200`、`t-8201`、`t-8208`；462 `t-8223`；465 `t-8271`、`t-8273`、`t-8277` | 補記憶障礙與虛談、心理測驗、DSM-5 取消五軸與 GAF、精神科護理診斷、NLP、情感思覺失調症與妄想症病因治療、增進自尊、自願／非自願住院比較、刑法第 19 條與民法第 14／15-1 條、倫理衝突與困境 |
| `content/knowledge/disease/depressive-disorder.md` | `#other-somatic-therapies` | 概念＋臨床指引類 | 463 `t-8236`、`t-8237`、`t-8238` | 補光照療法、rTMS、VNS、睡眠剝削、快速安神法與精神外科手術（含 DBS） |
| `content/knowledge/care/individual-cognitive-behavioral-therapy.md` | `#cross-cultural-therapy` | 概念類 | 464 `t-8245` | 補跨文化心理治療原則與實務要點 |
| `content/knowledge/care/group-family-therapy.md` | `#marital-conflict` | 概念類 | 464 `t-8254` | 補婚姻衝突本質與建設性解決方法 |

> **相容性確認**：經 `node scripts/build-chapter-reading.mjs` 實測，行政 `403～410` 與基護 `385～402` 全數 **0 筆來源異動**；凍結後重跑顯示 `來源異動 []`。

## 逐章說明

### 459　精神 Ch01 精神醫學與護理的發展史及基本概念

- **版本／摘要**：v1 `review`，`569007cd8303301f8ca083f0562b16c14e7e9f4562343762466b2774b7352af9`
- **調序與共讀理由**：維持審閱單 1→6 順序；共讀 4 處（`psychiatric-nursing-foundations#models`、`psychodynamic-theories#nursing-models`、`psychiatric-nursing-foundations#scope`、`community-mental-health#resources` 跨子節共用）。
- **精選題（22 題）**：`t-8159` 3、`t-8160` 1、`t-8162` 1、`t-8169` 3（排除承前 `105-2_PC_004`）、`t-8170` 1、`t-8174` 3（排除雙解送分 `112-1_PC_001`）、`t-8175` 3、`t-8178` 3、`t-8179` 3、`t-8180` 1；其餘 12 葉節零題照讀。
- **缺口分流結果**：15 處候選缺口中 10 處屬「已有段」（`t-8160`、`t-8163`、`t-8166`、`t-8168`、`t-8171`、`t-8172`、`t-8173`、`t-8175`、`t-8176`、`t-8177`），5 處補寫（`t-8161`、`t-8164`、`t-8165`、`t-8167`、`t-8180` 精神科急診）。
- **導讀（5 行）**：引用 `psychiatric-nursing-foundations#summary`（`四次革新：`、`基本認識：`、`角色：`）及 `community-mental-health#summary`（`三級預防：`、`資源選擇：`）。

### 460　精神 Ch02 精神科護理的倫理與法律觀

- **版本／摘要**：v1 `review`，`dd2817df2a2a46d4b75d691346f732938d47a5beae6a69614dfc2c49a66b71d4`
- **調序與共讀理由**：維持審閱單 1→4 順序；共讀 3 處（`schizophrenia#compulsory-treatment` 跨 `t-8184`/`t-8186`/`t-8187` 共用、`schizophrenia#voluntary-vs-involuntary` 跨 `t-8187`/`t-8188` 共用）。
- **精選題（22 題）**：`t-8181` 3、`t-8182` 2、`t-8184` 3、`t-8185` 3、`t-8186` 3、`t-8187` 3（排除承前 `106-2_makeup_PC_004`）、`t-8190` 3（排除承前 `115-1_PC_022`）、`t-8191` 2；`t-8183`、`t-8188`、`t-8189` 零題照讀。
- **缺口分流結果**：6 處候選缺口中 3 處屬「已有段」（`t-8181`、`t-8183`、`t-8190`），3 處補寫（`t-8182` 倫理衝突、`t-8188` 自願住院、`t-8189` 法律責任能力）。
- **導讀（4 行）**：引用 `nursing-ethics-principles#summary`（`倫理四原則：`、`解題先找關鍵字`、`台灣護理倫理規範`）及 `schizophrenia#summary`（`暴力處理：`）。

### 461　精神 Ch03 精神疾病的病因、症狀、診斷與分類

- **版本／摘要**：v1 `review`，`6829e13de23e936657c1d9792bbfdd96cfc87da907c446022fdd52a96fd88086`
- **調序與共讀理由**：依審閱單教學順序重排大節為 **精神狀態評估(`t-6327`) → 精神疾病的臨床症狀(`t-6331`) → 精神科護理評估(`t-6328`) → 精神疾病的診斷與分類(`t-6329`) → 精神疾病的相關因素與致病理論(`t-6330`)**；共讀 4 處（`schizophrenia#mental-status` 2、`schizophrenia#holistic-assessment` 2）。
- **精選題（27 題）**：`t-8192` 3（排除爭議題 `106-2_PC_007`）、`t-8193` 1、`t-8194` 1、`t-8207` 3、`t-8208` 2、`t-8209` 1、`t-8210` 2、`t-8197` 2、`t-8200` 3、`t-8202` 3（排除爭議題 `105-1_PC_024`）、`t-8203` 3（排除附圖題 `113-1_PC_002`）、`t-8204` 3；其餘 7 葉節零題照讀。
- **缺口分流結果**：10 處候選缺口中 6 處屬「已有段」（`t-8195`、`t-8196`、`t-8198`、`t-8199`、`t-8205`、`t-8206`），4 處補寫（`t-8194` 心理測驗、`t-8208` 記憶障礙與虛談、`t-8200` DSM-5 分類、`t-8201` 精神科護理診斷）。
- **導讀（4 行）**：引用 `psychodynamic-theories#summary`（`病因用`、`防衛機轉是自我`）、`schizophrenia#summary`（`正性：`）及 `observation-communication#summary`（`觀察種類：`）。

### 462　精神 Ch04 治療性溝通與人際關係

- **版本／摘要**：v1 `review`，`5680eb117ba231c97219f11d244163b5da4c718c87def0ff5ed4b47aa29667a6`
- **調序與共讀理由**：維持審閱單 1→6 順序；共讀 7 處（`observation-communication#models`、`schizophrenia#therapeutic-relationship`、`observation-communication#phases`、`schizophrenia#communication-theories` 2、`schizophrenia#communication-extra`、`observation-communication#interview` 跨節共用）。
- **精選題（28 題）**：`t-8214` 3、`t-8215` 3（排除承前 `105-2_PC_004`）、`t-8216` 3、`t-8217` 3（排除承前 `107-2_PC_024`）、`t-8218` 3（排除承前 `111-1_PC_007`）、`t-8219` 1、`t-8221` 1（排除附圖 `114-3_FA_007`）、`t-8222` 3、`t-8224` 3（排除承前 `114-1_PC_013`、`108-1_PC_020`）、`t-8225` 3（排除承前 `106-2_makeup_PC_024`）、`t-8227` 2；其餘 6 葉節零題照讀。
- **缺口分流結果**：6 處候選缺口中 5 處屬「已有段」（`t-8211`、`t-8212`、`t-8213`、`t-8220`、`t-8226`），1 處補寫（`t-8223` 神經語言理論 NLP）。
- **導讀（5 行）**：引用 `observation-communication#summary`（`治療性溝通：`、`好的回應：`、`重述＝`、`同理心：`、`護病關係四期：`）。

### 463　精神 Ch05 肌體治療

- **版本／摘要**：v1 `review`，`71acf1ae19a1396e00b8138306b6b7a3b7290fb12ff66194ccc508201be2acd6`
- **調序與共讀理由**：維持審閱單 1→5 順序（含 `t-6342` 綜合題型 `practice-only`）；共讀 5 處（`depressive-disorder#ect` 3、`depressive-disorder#other-somatic-therapies` 2）。
- **精選題（26 題）**：`t-8228` 1、`t-8229` 3（排除承前 `112-2_PC_040`）、`t-8230` 3、`t-8231` 3、`t-8232` 3、`t-8233` 1、`t-8234` 2、`t-8235` 1、`t-8236` 1、`t-8239` 3（排除承前 `111-1_PC_039`、爭議題 `107-1_PC_006`）、`t-8240` 3、`t-8241` 2；`t-8237`、`t-8238` 零題照讀。
- **缺口分流結果**：3 處缺口統一補寫至 `depressive-disorder#other-somatic-therapies`（光照療法、rTMS、VNS、睡眠剝削、快速安神法、精神外科手術／DBS）。
- **導讀（5 行）**：引用 `antipsychotics#summary`（`第一代`、`危急副作用：`）、`mood-stabilizers#summary`（`鋰鹽：`）、`antidepressants#summary`（`第一線：`）及 `anxiolytics-hypnotics#summary`（`風險：`）。

### 464　精神 Ch06 精神科常用的治療方法

- **版本／摘要**：v1 `review`，`a1ae5bb0e0f6804c7596072fda91133d7a24424f0b9a633a0dcfc74583e4bd93`
- **調序與共讀理由**：維持審閱單 1→7 順序（含 `t-6349` 綜合題型 `practice-only`）；共讀 4 處（`individual-cognitive-behavioral-therapy#types`、`behavior-theory`、`beck`、`group-family-therapy#schools`）。
- **精選題（56 題）**：`t-8242` 3、`t-8243` 3、`t-8244` 3、`t-8246` 3、`t-8247` 3、`t-8248` 3（排除雙解送分 `111-1_PC_012`）、`t-8250` 3、`t-8251` 3、`t-8252` 3（排除承前 `107-1_PC_027`）、`t-8253` 1、`t-8255` 3（排除承前 `105-2_PC_014`、爭議題 `108-2_PC_011`）、`t-8256` 3、`t-8257` 3、`t-8258` 3、`t-8259` 3、`t-8260` 3、`t-8261` 3、`t-8262` 3、`t-8263` 1、`t-8265` 3；`t-8245`、`t-8249`、`t-8254`、`t-8264` 零題照讀。
- **缺口分流結果**：4 處候選缺口中 2 處屬「已有段」（`t-8249` 古典與操作制約、`t-8264` 遊戲治療），2 處補寫（`t-8245` 跨文化心理治療、`t-8254` 婚姻衝突本質與解決）。
- **導讀（5 行）**：引用 `individual-cognitive-behavioral-therapy#summary`（`個別心理治療：`、`行為治療針對`、`認知治療：`）、`group-family-therapy#summary`（`團體治療的療效`）及 `milieu-therapy#summary`（`環境治療＝`）。

### 465　精神 Ch07 思考障礙病人的護理

- **版本／摘要**：v1 `review`，`be2bf03c3cc97b35d43874d5aa4098a4312df3c6e9ba191e7e66b1e2f6cc6b08`
- **調序與共讀理由**：維持審閱單 1→5 順序（含 `t-6354` 綜合題型 `practice-only`）；共讀 3 處（`schizophrenia#spectrum`、`delusional-disorder`、`nursing-negative`）。
- **精選題（27 題）**：`t-8266` 3、`t-8267` 3（排除爭議題 `108-1_PC_015`）、`t-8268` 3（排除附圖 `113-1_PC_002`）、`t-8269` 3、`t-8270` 1、`t-8272` 3、`t-8274` 3（排除承前 `106-2_makeup_PC_024`、`111-1_PC_020`、`114-1_PC_013`）、`t-8275` 3（排除承前 `112-2_PC_022`）、`t-8276` 3、`t-8277` 1、`t-8278` 1；`t-8271`、`t-8273` 零題照讀。
- **缺口分流結果**：3 處候選缺口全部補齊（`t-8271` 情感思覺失調症病因治療、`t-8273` 妄想症病因治療、`t-8277` 增進自尊與自我價值感）。
- **導讀（5 行）**：引用 `schizophrenia#summary`（`思覺失調症以`、`與多巴胺`、`正性：`、`治療以`、`暴力處理：`）。

## 驗收命令結果

- `node scripts/chapter-skeleton.mjs 10_精神`：建立 13 章骨架與 `chapter-gaps-10_精神.md`（候選缺口 66 節）
- `node scripts/build-knowledge.mjs`：通過（434 篇、6318 個知識點、4652 條連結、62 個嵌入、3209 個考題欄位、162/162 章涵蓋、9210 題一致）
- `node scripts/build-chapter-reading.mjs`：通過（公開 8、預覽 2；最終確認 `來源異動 []`，行政 `403～410` 與基護 `385～402` 零異動）
- `node --test scripts/chapter-skeleton.test.mjs`：7/7 通過
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章、放行 8 章、未列入清單警告 0 筆）
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 `相關資源/` 匯出檔，僅檢查形似字元）
- `python3 scripts/normalize-punctuation.py`（改動的 6 篇知識頁）：本包新增行 **0 變動**（唯一檢出為既有 `schizophrenia.md:446` DOI 連結內半形括號，避免誤改網址保留原狀）
- `npx next typegen && npx tsc --noEmit && npm run lint`：通過（0 錯誤、5 個既有腳本警告；本機環境無 `pnpm`，同前包改用 `npm run lint`）
- 未開 dev server、未截圖、未部署、未合併（依交辦指示）

## 逐行核源單（交 Neon high 核對）

| 頁 | 錨點 | 原句 | 來源網址 | 核對重點 |
|---|---|---|---|---|
| `content/knowledge/care/psychiatric-nursing-foundations.md` | `#taiwan-system` | 發展脈絡：早期以收容隔離為主，民國 75 年度起推動**精神醫療網**，依區域劃分並指定各區核心醫院協調精神醫療與防治工作（待核對：衛福部原專頁網址） | 待補衛福部精神醫療網直連網址 | 核對精神醫療網起始年度與七大分區核心醫院現行名單 |
| `content/knowledge/care/psychiatric-nursing-foundations.md` | `#taiwan-policy` | **強化社會安全網第二期計畫（110–114 年）**：聚焦前端預防與社區支持，規劃全國布建**社區心理衛生中心 71 處**、精神障礙者協作模式服務據點 49 處、司法精神病房，並擴增心衛社工與關懷訪視人力（待核對：行政院核定本直連網址） | 待補行政院／衛福部核定本直連網址 | 核對 71 處、49 處數字與是否已銜接下一期計畫 |
| `content/knowledge/disease/schizophrenia.md` | `#dsm5-classification` | **取消整體功能評估量表**(GAF)，改建議以世界衛生組織失能評估表(WHODAS 2.0)等方式評估功能，並加入**層面**(dimensional)概念（待核對：APA DSM-5 官網更新說明網址） | 待補 APA DSM-5 官方更新摘要網址 | 核對 DSM-5／DSM-5-TR 對 WHODAS 2.0 與層面評估之官方說明 |
| `content/knowledge/disease/schizophrenia.md` | `#voluntary-vs-involuntary` | 自願住院與非自願（強制）住院比較表 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020030 | 核對 111 年全文修正《精神衛生法》自願住院與申請出院對應條號 |
| `content/knowledge/disease/schizophrenia.md` | `#legal-responsibility` | 刑法第 19 條責任能力與民法第 14 條／第 15-1 條監護與輔助宣告 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=C0000001 ; https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0000001 | 核對現行條文文字是否無變動 |
| `content/knowledge/disease/depressive-disorder.md` | `#other-somatic-therapies` | **睡眠剝削治療法**：短期全夜或後半夜限制睡眠以短暫改變節律與情緒狀態…（待核對：權威臨床指引網址） | 待補 UpToDate／CANMAT 指引網址 | 核對臨床建議等級與禁忌（如雙相轉躁風險） |
| `content/knowledge/disease/depressive-disorder.md` | `#other-somatic-therapies` | **快速安神法（快速鎮靜）**：針對急性激躁或嚴重暴力風險者，依醫囑給予短效抗精神病藥或苯二氮平類針劑快速降溫…（待核對：權威臨床指引網址） | 待補 NICE／APA／UpToDate 急性激躁指引網址 | 核對監測指標與台灣國考常見定義 |
| `content/knowledge/disease/depressive-disorder.md` | `#other-somatic-therapies` | rTMS、VNS（纏繞左側迷走神經）、DBS | https://www.nimh.nih.gov/health/topics/brain-stimulation-therapies/brain-stimulation-therapies | 確認 NIMH 專頁連結有效與 FDA 適應症現況 |
