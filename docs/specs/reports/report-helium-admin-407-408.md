# 行政章節頁製作報告｜Ch05＋Ch06（407、408）、Ch08 `t-7533`（410）與 Ch01 導讀收尾（403）

分支 `helium-admin-407-408`（接自 `helium-admin-409-410`，`abc739ea`；已含第 54 節 `neon-admin-gaps` 合併 `52ea0b35`），交付 `408`、`410` 待審稿（`status: "review"`）、`407` 草稿（`status: "draft"`，因 `t-7496` 保留 `pending`）與 `407`、`408`、`403` 各 5 行導讀。依指示未開 dev server、未截圖，未改知識正文、題庫、元件、資料庫、設定、預覽及開放清單，未部署、未合併

## 407 領導統御與溝通激勵（Ch05）

- **版本／狀態**：`version: 1`、`revision: rev-407-1`、`status: draft`（因 `t-7496` 保留 `pending`，依製作流程第七節第 3 步維持 `draft`）
- **來源摘要 (`sourceDigest`，供參考)**：`fb7c6866b74041575e38297220ee222bd01ede10922688399318aca8b606c9fc`
- **結構與題數**：5 大節、16 子節，主章 99＋跨章 1＝100 題（已逐題讀完 100 題題幹、選項、答案與解析）
- **導讀**：`407/intro.md`，5 行（全取原摘要唯一定位行首：`leadership-theories#summary`、`leadership-power-styles#summary`、`organizational-communication#summary`、`motivation-theories#summary`、`conflict-change-management#summary` 各 1 行）
- **編譯結果**：32 個正文錨點、24 張表、1 個共讀回跳（0 表列回跳）、2 個延伸閱讀 (`extensions`)
- **精選題數**：36 題（12 個有題子節各 3 題，零題節 `t-7493`、`t-7495`、`t-7499` 與 `pending` 節 `t-7496` 為 0 題，同章去重，0 附圖題、0 承前題、0 答案異常題）
  - `t-7492` 納入跨章題 `111-2_FA_073`（Spreitzer 心理賦權四構面），並於 `extensions` 掛 `delegation-empowerment#empowerment`
  - 刻意避開：
    - `110-1_FA_074`（`t-7504`，依賴前題 `[承上題（110-1-基護行政-73）]`）
    - `111-2_FA_077`（`t-7503`，官方答案為 `C or D`）
- **骨架補強、缺口處理與調序、共讀理由**：
  - `t-6078`（領導理論）：只留 `#concept` 在父節，其餘下移子節；子節依理論演進調序為 `t-7493`（特質，零題）→ `t-7491`（行為）→ `t-7490`（情勢：補 `#situational`、`#hersey`、`#fiedler`、`#path-goal`，`includeChildren: false` 避免重疊）→ `t-7492`（現代＋延伸閱讀 `delegation-empowerment#empowerment`）
  - `t-6079`（領導型態與護理管理者角色）：父節保留 `leadership-power-styles#roles`（Mintzberg、Quinn CVF、Stevens 1974 定位），讓學生在 `t-7496` 待補期間仍可閱讀既有角色內容；`t-7494` 下移 `#authority`、`#power-bases`、`#styles`、`#manager-leader`（`includeChildren: false`）
  - **缺口轉 `primary`**：`t-7495`（護理管理者的資格與特質，0＋0 題）驗讀後改為 `primary`，指向 `leadership-power-styles#manager-qualifications-traits`（已完整區分法定資格與 Katz／AONL 勝任能力，並與特質論區隔）
  - `t-6080`（溝通）：清空父節，下移子節；`t-7498` 補 `#social-media`（直接承接主章題 `108-1_FA_066` 社群網站溝通原則）；`t-7499`（交流分析與周哈里窗，零題）共讀回跳 `comm-skills`
  - `t-6081`（激勵理論）：清空父節，子節調序為 `t-7501`（Maslow）→ `t-7502`（Herzberg，並掛 `management-theories#neoclassical` 延伸閱讀對應 X、Y 理論）→ `t-7500`（激勵技巧與懲戒，補 `#classification`、`#jaques`、`#others`、`#techniques` 完整承接 Jaques C-W-P 與公平理論）
  - `t-6082`（衝突處理與變革管理）：清空父節，子節調序為 `t-7504`（問題解決與衝突處理，補 `#concept`、`#types`、`#process`、`#thomas`、`#frustration` 完整承接挫折反應）→ `t-7505`（組織變革）→ `t-7503`（危機處理）
- **剩餘缺口**：1 pending
  - `t-7496`（`領導型態與護理管理者角色>護理長的角色（史蒂芬、明茲伯格、競爭價值模型）`，0＋0 題）：**依指示保留 `pending`**。`leadership-power-styles#roles` 已補 Mintzberg 例子與 Quinn 四象限八角色，惟「史蒂芬」（Barbara J. Stevens, 1974）中文分類細目與譯名對照仍在待核對，待確認後再轉 `primary` 並將 `407` 凍結為 `review`

## 408 財務預算與成本控制（Ch06）

- **版本／狀態**：`version: 1`、`revision: rev-408-1`、`status: review`
- **來源摘要 (`sourceDigest`)**：`e83422352e8863b864100afc97c47723e98cddaa6687d06f6fe710c666fea7b9`
- **結構與題數**：3 大節、8 子節，主章 42＋跨章 1＝43 題（已逐題讀完 43 題題幹、選項、答案與解析）
- **導讀**：`408/intro.md`，5 行（全取原摘要唯一定位行首：`quality-management-concepts#summary` 1 行、`nursing-budgeting-drg#summary` 3 行、`nursing-cost-analysis#summary` 1 行）
- **編譯結果**：12 個正文錨點、11 張表、0 個共讀回跳、1 個延伸閱讀 (`extensions`)
- **精選題數**：16 題（7 個有題子節各 1～3 題，零題節 `t-7507` 為 0 題，同章去重，0 附圖題、0 承前題、0 答案異常題）
  - `t-7506` 納入跨章題 `112-1_FA_073`（控制基本概念：預算編列屬事前控制）
  - 刻意避開：
    - `114-1_FA_039`（`t-7513`，含附圖 1 張）
    - `107-2_FA_058`（`t-7513`，依賴前題 `[承上題（107-2-基護行政-57）]`）
    - `115-1_FA_047`（`t-7512`，官方公布送分）
- **骨架補強、缺口處理與調序理由**：
  - `t-6083`（控制的基本概念）：清空父節；`t-7506` 改 `primary` 接 `quality-management-concepts#control`（`includeChildren: false`）
  - **缺口轉 `primary`**：`t-7507`（控制的技巧，0＋0 題）驗讀後改為 `primary`，指向 `quality-management-concepts#control-techniques`（已補財務與預算、作業與進度、品質／稽核與資訊三大類及甘特圖 vs PERT 差異）
  - `t-6084`（財務與預算管理制度）：清空父節，子節依教學順序調序為 `t-7510`（財務管理與預算意義，補 `#purpose`、`#content`、`#terms`）→ `t-7509`（預算制度與零基預算）→ `t-7508`（診斷關聯群 DRG）
  - `t-6085`（成本分析與控制）：清空父節，子節依 `nursing-cost-analysis.md` 順序為 `t-7511`（成本概念、分類與控制）→ `t-7512`（人力成本管理與護理生產力，並掛 `nursing-workload-productivity#productivity` 延伸閱讀對應生產力題）→ `t-7513`（損益平衡分析）
- **剩餘缺口**：0 pending

## 410 倫理法律與醫院安全環境（Ch08，接續第 56 節完成缺口替換與凍結）

- **版本／狀態**：`version: 1`、`revision: rev-410-1`、`status: review`（由第 56 節 `draft` 升級凍結為 `review`）
- **來源摘要 (`sourceDigest`)**：`f51654da81d7806e1f4ee00e5b36751a47c868582e0dba8902ed283905c26419`
- **異動內容**：僅將缺口節 `t-7533`（`醫療糾紛的預防及處理>台灣醫療糾紛案件類別`，0＋0 題）由 `pending` 改為 `primary`，指向 Neon 補好的 `legal-liability-disputes#dispute-categories`（涵蓋司法訴訟性質、醫事鑑定結果、診療專科別、地方陳情事由與非訴訟調解五大維度官方統計，並與三種法律責任及重大醫療事故病安通報區隔）；其餘章節編排與 30 題精選維持第 56 節版本
- **編譯結果**：41 個正文錨點、25 張表、1 個共讀回跳、4 個延伸閱讀、30 題精選、5 行導讀
- **剩餘缺口**：0 pending

## 403 緒論與管理理論（Ch01 導讀收尾）

- **異動內容**：將 `403/intro.md` 由原本 6 行縮減為 5 行（依製作流程第九節），移除最後一行 `{{management-theories#summary|現代}}`（`三個時期` 行已涵蓋古典、新古典與現代三大時期）；`403.json` 維持原 `draft` 狀態未動
- **來源摘要 (`sourceDigest`)**：`0d296a4e4e66c9fb7ba9d913fb68601e75c31ede3bca5f73c04ae5b091b483a6`
- **編譯結果**：12 個正文錨點、11 張表、8 個共讀回跳（含 8 個表列回跳）、16 題精選、5 行導讀

## 驗收結果（製作流程第八節「每章」）

- `node scripts/build-knowledge.mjs`：通過（434 篇、6,278 個知識點、4,630 條連結、62 個嵌入、3,206 個考題欄位；660/660 H2、162/162 章涵蓋；9,210 題一致）
- `node scripts/build-chapter-reading.mjs`：通過（公開 0、預覽 2，二次編譯來源異動 `[]`）
- `node --test scripts/chapter-skeleton.test.mjs`：7／7 通過
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章 1,860＋543，聯集 2,182 題，316 引用及 CBC 三錨七表通過；放行 0 章，未列入清單警告 0 筆）
- `sourceDigest` 核對：`403`（`draft`）、`407`（`draft`）、`408`（`review`）、`410`（`review`）皆 0 警告、與編譯輸出一致
- `pnpm lint`（NVM Node 22.19.0）：通過（0 錯誤，5 個既有警告：`e3-zero-check.mjs` 4、`table-merge.mjs` 1）
- `npx tsc --noEmit`（NVM Node 22.19.0）：通過（0 錯誤）
- 未啟動 dev server、未截圖；停等 A 審核

## 耗時

- 2026-12-20 23:27:17 CST 開工 → 2026-12-20 23:31:15 CST 完成全部編譯與驗收（含逐題閱讀 407 的 100 題與 408 的 43 題解析），約 4 分鐘

## 12-20 補：403、407 送審

分支 `helium-admin-403-407`（從 `main` 開），依使用者 12-20 同意定案送審，只改 `content/chapter-reading/admin/403.json`、`407.json`、本報告與 `docs/specs/checklist.md`，未動其他 6 章。

- **407 `t-7496` 轉 `primary`**：將 `leadership-power-styles#roles`（`readingItemId: "manager-roles"`）從父節 `t-6079`（清空為 `items: []`，與同章 `t-6080`、`t-6081`、`t-6082` 及 `408` 各父節編排一致）移至子節 `t-7496`（`護理長的角色（史蒂芬、明茲伯格、競爭價值模型）`，0＋0 題），`coverage` 由 `pending` 改為 `primary`、`includeChildren: false`、`sharedAt: null`；整章維持 `#roles` 僅展開一次、零重複。頁上已標「待核對」的僅餘史蒂芬中文分類細目，依決定不再等
- **403、407 凍結為 `review`**：
  - `403`：`version: 1`、`revision: rev-403-1`、`status: review`、`sourceDigest`: `0d296a4e4e66c9fb7ba9d913fb68601e75c31ede3bca5f73c04ae5b091b483a6`（導讀 5 行未動，16 題精選、0 pending）
  - `407`：`version: 1`、`revision: rev-407-1`、`status: review`、`sourceDigest`: `1c1a9c54d6725b9c716a541f9c1e0b138ab985e21a16e5e5a7d9320dd08a7db6`（導讀 5 行未動，36 題精選、0 pending）
  - 兩章均未填 `reviewedBy`、`reviewedAt`
- **行政 8 章盤點**：`403`～`410` 全部 `status: review`、合計 **0 pending**
- **驗收結果（製作流程第八節「每章」）**：
  - `node scripts/build-knowledge.mjs`：通過（434 篇、6,278 個知識點、4,630 條連結、62 個嵌入、3,206 個考題欄位；章節對照 401 篇、660/660 H2、162/162 章；9,210 題一致）
  - `node scripts/build-chapter-reading.mjs`：通過（公開 0、預覽 2，二次編譯來源異動 `[]`）
  - `node --test scripts/chapter-skeleton.test.mjs`：7／7 通過
  - `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章 1,860＋543，聯集 2,182 題，316 引用及 CBC 三錨七表通過；放行 0 章，未列入清單警告 0 筆）
  - `sourceDigest` 核對：行政 8 章 `403`～`410` 全部 0 警告且與編譯產物一致
  - `pnpm lint`（NVM Node 22.19.0）：通過（0 錯誤，5 個既有警告：`e3-zero-check.mjs` 4、`table-merge.mjs` 1）
  - `npx tsc --noEmit`（NVM Node 22.19.0）：通過（0 錯誤）
