# 精神科章節頁第 2 包報告：Ch08～Ch13（466～471）

- 執行者：Antigravity Helium high
- 分支：`helium-psy-466-471`（基於 `helium-psy-459-465` `06fe4f74`）
- 狀態：**6 章全部 0 pending，已凍結為 `review` v1**，未填入 `reviewedBy`／`reviewedAt`
- 範圍：只改 `content/chapter-reading/10_精神/466～471` 與導讀、補齊 2 篇知識頁共 4 個新段落與重建產物、撰寫本報告與 `checklist.md` 第 16 項；未改題庫、元件、資料庫、設定、`approved.json`、`preview.json`、行政 `403～410`、基護 `385～402` 與精神 `459～465`

## 總覽

| 章 | 章名 | 版本／狀態 | sourceDigest | 節數（葉節） | 精選題數（去重） | pending | 共讀 (`sharedAt`) | 導讀 |
|---|---|---|---|---:|---:|---:|---:|---|
| 466 | 精神 Ch08 雙相情緒障礙症病人的護理 | v1 / `review` | `c5e23eb7c313e64fefc747bc7f7fb9e8e59b2a31dea479ce5836424ba3fcf593` | 15（11） | 29 | 0 | 1 | 5 行 |
| 467 | 精神 Ch09 焦慮障礙、強迫症和創傷及壓力相關障礙病人的護理 | v1 / `review` | `6a9aa888a1282c1a47b1b6b650c5ff969a5a8a9552388560fb9a2a1779a9a7f0` | 18（12） | 29 | 0 | 0 | 5 行 |
| 468 | 精神 Ch10 身體症狀障礙症與解離症病人的護理 | v1 / `review` | `936c38313f721b151dc973b031ee67f4c59229cf7cb9c45a1cf89e5a9df799bc` | 16（12） | 14 | 0 | 6 | 5 行 |
| 469 | 精神 Ch11 人格障礙病人的護理 | v1 / `review` | `cbfd4e3334f540a218089659f64032f96a963f4c784e1d6a42e8d702d0544ece` | 24（18） | 19 | 0 | 14 | 5 行 |
| 470 | 精神 Ch12 其他精神科疾病的護理 | v1 / `review` | `0beb4da90354c916a631373c14f2ee620c1918496295abd3eb044d8b5f61e505` | 23（19） | 49 | 0 | 1 | 5 行 |
| 471 | 精神 Ch13 危機處理與意外事件的護理 | v1 / `review` | `3f628d199b1e81df4c559a3ce52f46039cf73b0a5e4ee132a08a1cd3428b7b2f` | 21（16） | 36 | 0 | 2 | 5 行 |

合計：176 題精選（各章內零重複、排除附圖題／承前題／送分與雙解爭議題及 `extra_notes` 具 `爭議核心` 標記者）、6 章共 24 處 `sharedAt` 共讀、0 pending。

## Muse 起稿清單

無。原骨架初篩 19 處候選缺口（`466` 0、`467` 0、`468` 5、`469` 7、`470` 3、`471` 4），經逐段核對後 15 處屬「已有段」可直指既有錨點，僅 `471` 4 處補寫（`schizophrenia.md` 3 段＋`family-violence.md` 1 段，遠低於單章上限 8 處），因此 6 章全數完成 `0 pending` 並凍結為 `review`。

## 審閱單調整

對照 `工作文件/精神-13章審閱單-2026-12-20.md`，所有大節教學順序皆沿用審閱單建議（含 `470` Ch12 依教學順序重排為 `1 認知類障礙症 → 4 老年精神衛生問題 → 2 物質相關及成癮障礙症 → 3 兒童及青少年精神疾病`）。以下記錄子節主讀錨點較審閱單／骨架起點之實質調整：

| 章／節 | 原建議起點 | 改為 | 理由 |
|---|---|---|---|
| 466 `t-8280`、`t-8282`、`t-8284`、`t-8285`～`t-8288` | 骨架多數子節共讀單一錨點或誤配 `#defense-mechanisms`、`#assessment-tools`、`#nursing-discharge` | 依子節分別對齊 `bipolar-disorder`（`#diagnostic-criteria`、`#types`、`#etiology`、`#acute-mania`、`#bipolar-depression`、`#maintenance`、`#mania`、`#hypomania-depression`、`#nursing-priorities`、`#nursing-environment`、`#nursing-physical`、`#nursing-activity`、`#nursing-communication`、`#nursing-discharge`）與 `depressive-disorder`（`#biological`、`#psychological`、`#social`、`#treatment-principles`、`#manifestations`、`#diagnostic-criteria`、`#other-depressive`、`#nursing-priorities`、`#nursing-physical`、`#nursing-activity`、`#nursing-communication`、`#nursing-family`、`#nursing-discharge`） | 修正骨架自動配對錯位，並將侵擾性情緒失調症／PMDD 準確導向 `#other-depressive` |
| 467 `t-8290`～`t-8300` | 骨架全部共用單一錨點，未展開治療與衛教段 | 依子節分別對齊 `anxiety-disorders`、`obsessive-compulsive-disorder`、`somatic-dissociative-disorders#somatic-mechanism`、`trauma-stress-disorders` 各精準錨點 | 消除過度共讀與漏掛治療／衛教段 |
| 468 `t-8302`～`t-8312` | 骨架 5 處 pending、其餘共讀 `#somatic-mechanism`／`#dissociative` | 5 處候選缺口全數指回 `somatic-dissociative-disorders` 既有精準錨點（`#somatic-comparison`、`#dissociative-comparison`、`#somatic-treatment`、`#somatic-nursing-principles`、`#somatic-goals`、`#dissociative-nursing`） | 既有比較表與護理原則已完整覆蓋 |
| 469 `t-8316`～`t-8330` | 骨架 7 處 pending、多節誤指 `#borderline`／`#nursing`／`#types`／`#treatment` | `t-8316`→`psychodynamic-theories#topographic`＋`#structure`、`t-8317`→`#erikson`＋`#piaget`；A/B/C 群各節同時涵蓋 `#types` 比較表與對應重點錨點；`t-8327`～`t-8330` 對齊 `#manipulation`、`#self-harm`、`#nursing-by-cluster`、`#treatment`、`#nursing-principles`、`#family` | `#cluster-a` 與 `#cluster-c` 正文簡短，完整三群比較表在 `#types`，併用更完整 |
| 470 `t-8332`～`t-8350` | 骨架 3 處 pending、`t-8333`/`t-8337`/`t-8340`/`t-8341`/`t-8342` 誤掛粗錨點 | 依審閱單重排大節 `1→4→2→3`；3 處候選缺口指回 `dementia#memory`＋`#geriatric-mental-health`、`substance-use-disorders#behavioral-addictions`、`child-adolescent-mental-health#youth-depression`；其餘各子節展開至精準錨點 | 修正粗錨點與自動配對缺漏 |
| 471 `t-8351`～`t-8365` | 骨架多數共讀 `#disaster`／`#suicide-death`／`#restraint`，4 處 pending | `t-8351`～`t-8358` 分別對齊危機與自殺精準錨點；`t-8359`→`#violence-risk`、`t-8360`→`#violence-cycle`＋`#restraint`；4 處缺口補入 `schizophrenia#staff-reactions`、`#medical-violence`、`#psychiatric-accidents` 與 `family-violence#child-dv-impact` | 消除骨架誤配至 `#disaster`／`#suicide-death` 並補齊 4 處實質缺口 |

## 知識頁補齊與相容性確認

刻意避開已放行／已審章節引用的重疊錨點（`hospital-safety-environment#hazard-types`、`patient-safety-environment#injury-types` 與 `schizophrenia` 既有被 `459～465` 引用的各子節），將新段置於不影響既有錨點 `children`／`number` 的安全位置：

| 知識頁 | 錨點 | 類型 | 對應章節 | 說明 |
|---|---|---|---|---|
| `content/knowledge/disease/schizophrenia.md` | `#staff-reactions` | 概念類（`####` 新增於 `#restraint` 之後） | 471 `t-8361` | 補護理人員對暴力與自殺行為的心理反應、專業態度與受暴輔導支持 |
| `content/knowledge/disease/schizophrenia.md` | `#medical-violence` | 法規數字類（`####` 新增於 `#restraint` 之後） | 471 `t-8362` | 補 2026-09-23 修正公布之《醫療法》第 24、106 條禁止妨害醫療業務、安全維護義務與罰責摘要（列逐行核源單） |
| `content/knowledge/disease/schizophrenia.md` | `#psychiatric-accidents` | 概念類（`####` 新增於 `#restraint` 之後） | 471 `t-8365` | 補精神科病房常見意外事件（跌倒、噎到／異物吸入、燙傷、吞食異物／自傷自殺、擅離走失、藥物誤服／囤藥）評估與防範表及高危險時段 |
| `content/knowledge/care/family-violence.md` | `#child-dv-impact` | 概念類（`###` 新增於 `#child-abuse-nursing` 之後） | 471 `t-8364` | 補家庭暴力（含直接受虐與目睹家暴）對兒童生理、情緒、行為學習與人際之影響及三級預防措施 |

> **相容性確認**：經 `node scripts/build-chapter-reading.mjs` 實測，行政 `403～410`、基護 `385～402` 與精神 `459～465` 全數 **0 筆來源異動**；凍結後重跑顯示 `來源異動 []`。

## 逐章說明

### 466　精神 Ch08 雙相情緒障礙症病人的護理

- **版本／摘要**：v1 `review`，`c5e23eb7c313e64fefc747bc7f7fb9e8e59b2a31dea479ce5836424ba3fcf593`
- **調序與共讀理由**：維持審閱單 1→4 順序（含 `t-6358` 綜合題型 `practice-only`）；共讀 1 處（`depressive-disorder#other-depressive` 跨 `t-8283`/`t-8284` 共用）。
- **精選題（29 題）**：`t-8279` 1（排除附圖 `107-2_PC_012`）、`t-8280` 3、`t-8281` 3、`t-8282` 3、`t-8283` 3、`t-8284` 1、`t-8285` 3（排除承前 `106-2_PC_016`、`109-2_PC_024`、`114-3_PC_012`）、`t-8286` 3（排除承前 `105-1_PC_019`）、`t-8287` 3（排除 `爭議核心` `115-1_PC_013`、`115-3_PC_011`）、`t-8288` 3（排除承前 `108-1_PC_020`）、`t-8289` 3；無零題節。
- **缺口分流結果**：0 缺口。
- **導讀（5 行）**：引用 `bipolar-disorder#summary`（`躁症至少`、`躁症表現：`、`急性躁期護理最優先：`）及 `depressive-disorder#summary`（`憂鬱症以`、`護理最優先永遠是`）。

### 467　精神 Ch09 焦慮障礙、強迫症和創傷及壓力相關障礙病人的護理

- **版本／摘要**：v1 `review`，`6a9aa888a1282c1a47b1b6b650c5ff969a5a8a9552388560fb9a2a1779a9a7f0`
- **調序與共讀理由**：維持審閱單 1→6 順序（含 `t-6364` 綜合題型 `practice-only`）；無共讀。
- **精選題（29 題）**：`t-8290` 3（排除承前 `105-1_PC_040`）、`t-8291` 3、`t-8292` 2、`t-8293` 3（排除 `爭議核心` `106-2_PC_027`）、`t-8294` 1、`t-8295` 3、`t-8296` 2、`t-8297` 3（排除附圖 `108-2_PC_037`）、`t-8298` 3、`t-8299` 3（排除承前 `106-2_PC_030`）、`t-8300` 3；`t-8301` 零題。
- **缺口分流結果**：0 缺口。
- **導讀（5 行）**：引用 `anxiety-disorders#summary`（`焦慮依 Peplau`、`恐慌症：`）、`obsessive-compulsive-disorder#summary`（`強迫思考：`、`護理：`）及 `trauma-stress-disorders#summary`（`時間：`）。

### 468　精神 Ch10 身體症狀障礙症與解離症病人的護理

- **版本／摘要**：v1 `review`，`936c38313f721b151dc973b031ee67f4c59229cf7cb9c45a1cf89e5a9df799bc`
- **調序與共讀理由**：維持審閱單 1→4 順序（含 `t-6368` 綜合題型 `practice-only`）；共讀 6 處（`#somatic-comparison` 2、`#dissociative-comparison` 3、`#somatic-nursing-principles` 1）。
- **精選題（14 題）**：`t-8302` 2、`t-8303` 3、`t-8304` 2、`t-8306` 1、`t-8310` 3（排除承前 `114-2_PC_017`）、`t-8311` 2、`t-8313` 1；`t-8305`、`t-8307`、`t-8308`、`t-8309`、`t-8312` 零題照讀。
- **缺口分流結果**：5 處候選缺口全部屬「已有段」，直接指回 `somatic-dissociative-disorders` 既有錨點。
- **導讀（5 行）**：引用 `somatic-dissociative-disorders#summary`（`身體症狀障礙症：`、`轉化症（功能性神經症狀障礙症）：`、`原始收穫：`、`護理：`、`解離症：`）。

### 469　精神 Ch11 人格障礙病人的護理

- **版本／摘要**：v1 `review`，`cbfd4e3334f540a218089659f64032f96a963f4c784e1d6a42e8d702d0544ece`
- **調序與共讀理由**：維持審閱單 1→6 順序（含 `t-6374` 綜合題型 `practice-only`）；共讀 14 處（`#types`、`#cluster-a`、`#cluster-c`、`#nursing-by-cluster` 跨子節共用）。
- **精選題（19 題）**：`t-8314` 3、`t-8315` 1、`t-8318` 1、`t-8321` 3、`t-8322` 1、`t-8323` 1、`t-8324` 1、`t-8325` 2、`t-8327` 3、`t-8328` 1（排除承前 `105-2_PC_038`）、`t-8329` 2；`t-8316`、`t-8317`、`t-8319`、`t-8320`、`t-8326`、`t-8330`、`t-8331` 零題照讀。
- **缺口分流結果**：7 處候選缺口全部屬「已有段」，分別指回 `psychodynamic-theories`（`#topographic`、`#structure`、`#erikson`、`#piaget`）與 `personality-disorders`（`#types`、`#cluster-a`、`#cluster-c`、`#nursing-by-cluster`）。
- **導讀（5 行）**：引用 `personality-disorders#summary`（`一般特徵：`、`A 群（古怪）：`、`B 群（戲劇化、情緒化）：`、`C 群（焦慮害怕）：`、`護理：`）。

### 470　精神 Ch12 其他精神科疾病的護理

- **版本／摘要**：v1 `review`，`0beb4da90354c916a631373c14f2ee620c1918496295abd3eb044d8b5f61e505`
- **調序與共讀理由**：依審閱單教學順序重排大節為 **認知類障礙症(`t-6375`) → 老年精神衛生問題(`t-6378`) → 物質相關及成癮障礙症(`t-6376`) → 兒童及青少年精神疾病(`t-6377`)**；共讀 1 處（`dementia#geriatric-mental-health` 跨 `t-8349`/`t-8350` 共用）。
- **精選題（49 題）**：`t-8332` 3（排除 `爭議核心` `114-2_PC_020`）、`t-8333` 3（排除承前 `111-1_PC_032`、`115-3_PC_018` 與 `爭議核心` `106-2_PC_019`）、`t-8334` 3（排除承前 `107-1_PC_016`）、`t-8348` 3、`t-8349` 3、`t-8350` 3、`t-8335` 3（排除承前 `107-1_PC_027`/`028` 與 `爭議核心` `107-1_PC_026`）、`t-8336` 3（排除附圖 `111-1_PC_027` 與雙解 `106-2_PC_026`）、`t-8337` 3（排除 `爭議核心` `107-2_PC_005`）、`t-8339` 3、`t-8340` 3、`t-8341` 3（排除 `爭議核心` `107-1_PC_032`）、`t-8342` 3、`t-8343` 3、`t-8344` 2、`t-8345` 3、`t-8346` 1、`t-8347` 1；`t-8338` 零題照讀。
- **缺口分流結果**：3 處候選缺口全部屬「已有段」（`t-8350`→`dementia#memory`＋`#geriatric-mental-health`、`t-8338`→`substance-use-disorders#behavioral-addictions`、`t-8347`→`child-adolescent-mental-health#youth-depression`）。
- **導讀（5 行）**：引用 `delirium#summary`（`核心：`）、`dementia#summary`（`記憶：`）、`substance-use-disorders#summary`（`鴉片類（海洛因、嗎啡）：`）、`alcohol-use-disorder#summary`（`戒斷時間軸：`）及 `child-adolescent-mental-health#summary`（`照護原則：`）。

### 471　精神 Ch13 危機處理與意外事件的護理

- **版本／摘要**：v1 `review`，`3f628d199b1e81df4c559a3ce52f46039cf73b0a5e4ee132a08a1cd3428b7b2f`
- **調序與結構理由**：維持審閱單 1→5 順序（含 `t-6383` 綜合題型 `practice-only`）；共讀 2 處（`depressive-disorder#caplan`、`depressive-disorder#disaster` 跨 `t-8352`/`t-8353`/`t-8354` 共用）。
- **精選題（36 題）**：`t-8351` 1、`t-8352` 3（排除承前 `113-1_PC_019`）、`t-8353` 3（排除承前 `106-2_PC_037`）、`t-8354` 3、`t-8355` 3（排除 `爭議核心` `107-2_PC_031`）、`t-8356` 3、`t-8357` 3、`t-8358` 2（排除 `爭議核心` `105-2_PC_031`）、`t-8359` 3、`t-8360` 3（排除承前 `109-2_PC_039`、`110-1_PC_040` 與 `爭議核心` `105-2_PC_039`）、`t-8361` 3、`t-8363` 3、`t-8366` 3；`t-8362`、`t-8364`、`t-8365` 零題照讀。
- **缺口分流結果**：4 處候選缺口全數補齊（`t-8361`→`schizophrenia#staff-reactions`、`t-8362`→`schizophrenia#medical-violence`、`t-8364`→`family-violence#child-dv-impact`、`t-8365`→`schizophrenia#psychiatric-accidents`）。
- **導讀（5 行）**：引用 `depressive-disorder#summary`（`護理最優先永遠是`）、`schizophrenia#summary`（`暴力處理：`）及 `family-violence#summary`（`型態：`、`責任通報：`、`護理：`）。

## 驗收命令結果

- `node scripts/build-knowledge.mjs`：通過（434 篇、6322 個知識點、4654 條連結、62 個嵌入、3209 個考題欄位、162/162 章涵蓋、9210 題一致）
- `node scripts/build-chapter-reading.mjs`：通過（公開 8、預覽 2；最終 `來源異動 []`，行政 `403～410`、基護 `385～402` 與精神 `459～465` 全數零異動）
- `node --test scripts/chapter-skeleton.test.mjs`：7/7 通過
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章、放行 8 章、未列入清單警告 0 筆）
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 `相關資源/` 匯出檔，僅檢查形似字元）
- `python3 scripts/normalize-punctuation.py`（改動的 2 篇知識頁）：本包新增行 **0 變動**（唯一檢出為既有 `schizophrenia.md:446` DOI 連結內半形括號，避免誤改網址保留原狀）
- 禁用課本出處掃描（`git diff content/knowledge/` 新增行）：`NO_FORBIDDEN_CITATIONS`
- `npx next typegen && npx tsc --noEmit && npm run lint`：通過（0 錯誤、5 個既有腳本警告；本機環境無 `pnpm`，同前包改用 `npm run lint`）
- 未開 dev server、未截圖、未部署、未合併（依交辦指示）

## 逐行核源單（交 Neon high 核對）

| 頁 | 錨點 | 原句 | 來源網址 | 核對重點 |
|---|---|---|---|---|
| `content/knowledge/disease/schizophrenia.md` | `#medical-violence` | 依 2026 年 9 月 23 日總統令修正公布之《醫療法》第 24 條與第 106 條：妨害醫療業務執行處行政罰鍰（新臺幣 5 萬元以上 25 萬元以下），機構未採必要防護措施處新臺幣 3 萬元以上 15 萬元以下罰鍰；毀損保護生命設備致生危險者處 3 年以下有期徒刑；對醫事人員、緊急醫療救護人員或醫療機構所屬人員施以強暴、脅迫或恐嚇妨害業務者處 6 個月以上 5 年以下有期徒刑，公然侮辱者處 2 年以下有期徒刑，致死者處無期徒刑或 10 年以上有期徒刑、致重傷者處 5 年以上 12 年以下有期徒刑 | https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020021 | 核對 2026-09-23 修正公布之《醫療法》第 24、106 條官方全文各款項罰鍰金額、刑期、併科罰金上限及保護對象文字是否完全相符 |
