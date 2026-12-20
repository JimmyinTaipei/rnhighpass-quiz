# 行政章節頁製作報告｜Ch03＋Ch04（405、406）

分支 `helium-admin-405-406`（由 `main` 建立），交付 405、406 待審稿（`status: "review"`）與 5 行導讀。依指示未開 dev server、未截圖，未改知識正文、題庫、元件、資料庫、設定、預覽及開放清單，未部署、未合併

## 405 組織結構與照護模式（Ch03）

- **版本／狀態**：`version: 1`、`revision: rev-405-1`、`status: review`
- **來源摘要 (`sourceDigest`)**：`f2bc4d4eb4f9b2162622a38992b8bfee16fa6618685ad1534a0424ce69c7b3e3`
- **結構與題數**：3 大節、11 子節，主章 61＋跨章 2＝63 題，0 零題子節（H2 父節只當標題，選段全下移至 H3）
- **導讀**：`405/intro.md`，5 行（全取原摘要唯一定位行首：`organization-structure#summary` 2 行、`delegation-empowerment#summary` 2 行、`nursing-care-models#summary` 1 行）
- **編譯結果**：12 個正文錨點、10 張表、4 個共讀回跳（含 3 個唯一表列 `row` 回跳）
- **精選題數**：27 題（各子節 1～3 題，同章去重，0 附圖題、0 承前題）
  - 刻意避開 `112-1_FA_076`（控制幅度考選部公告答案與一般原則有爭議）及 `114-3_FA_039`（題幹問分權式組織、官方答案敘述偏高聳式）
  - `t-7472` 納入跨章題 `107-1_PC_078`（個案管理適用對象 vs 臨床路徑），直接對應 `nursing-care-models#case-management`
- **調序與共讀理由**：
  - `t-6069`（組織理論與結構）子節改排 `t-7462`（正式/非正式與結構類型）→ `t-7465`（層級與管理幅度）→ `t-7464`（組織理念與原則＋文化）→ `t-7463`（科層式結構與分權式組織），貼齊審閱單主線（`formal-informal → types → span → principles → culture`），並以 `centralization` 自然銜接下一大節「授權、賦權與分權」
  - 共讀回跳：`t-7463` 回跳 `types` 的「科層式」表列、`t-7467` 回跳 `centralization` 完整段落、`t-7470` 回跳 `models` 的「成組護理」表列、`t-7471` 回跳 `models` 的「技術混合」表列
  - 受限於編譯器表列 DOM ID 規則（`prefix + sharedAt + "--row-" + s.key`），同一小節對同一 `sharedAt` 僅保留一個最具代表性的 `row` 回跳
  - `t-7464` 另掛 `extensions: ["nursing-administration-overview#process"]`，供題庫落於該節的 `112-2_FA_060`（管理過程之組織功能）延伸閱讀
- **剩餘缺口**：0 pending
  - 備註（非阻礙，供二審參考）：`t-7465` 標題含「組織結構圖」，`organization-structure#span` 著重層級數與幅度而未專談畫法（本節 5 題皆未考判讀結構圖）

## 406 人力資源管理與排班（Ch04）

- **版本／狀態**：`version: 1`、`revision: rev-406-1`、`status: review`
- **來源摘要 (`sourceDigest`)**：`d935a73a158d053aa61d5abe698a5bf1fbf03528cb576b4c9677fcd52eea48c5`
- **結構與題數**：6 大節（含綜合題型父子 `practice-only`）、17 子節，主章 123＋跨章 3＝126 題（已逐題讀完 126 題題幹、選項、答案與完整解析）
- **導讀**：`406/intro.md`，5 行（全取原摘要唯一定位行首：`hr-management-recruitment#summary`、`nursing-workload-productivity#summary`、`nurse-scheduling#summary`、`performance-appraisal#summary`、`turnover-absenteeism#summary`）
- **編譯結果**：35 個正文錨點、29 張表、4 個共讀回跳（0 表列回跳）
- **精選題數**：44 題（一般子節 1～3 題，綜合題型 0 題，同章去重，0 附圖題、0 承前題）
  - `t-7477` 精選含官方更正題 `110-2_FA_065`（兩班制 12 小時＝35 人，誤用 8 小時為 52 人，解析清楚點出常見計算陷阱）
  - 納入跨章題 `109-1_FA_078`（提升生產力錯誤策略）、`112-3_FA_044`（進階制度屬 Herzberg 激勵因素）、`112-2_FA_056`（臨終主護耗竭調整人力）
- **骨架補強與調序、共讀理由**：
  - 大節依審閱單維持 `t-6072`（規劃與甄選）→ `t-6074`（PCS 與生產力）→ `t-6073`（排班與配置）→ `t-6075`（績效考核）→ `t-6076`（教育、進階與流動）→ `t-6077`（綜合題型）
  - 大節 `t-6074` 內改排 `t-7482`（PCS 優點）→ `t-7483`（原型與因素型）→ `t-7481`（工作衡量與生產力計算），貼齊審閱單 `pcs → formulas → productivity`
  - 大節 `t-6073` 內改排 `t-7478`（原則與類型）→ `t-7479`（上班時數、因素與勞基法）→ `t-7480`（方法與交叉訓練）→ `t-7477`（人力配置模式），貼齊審閱單
  - 大節 `t-6076` 內將 `t-7487`（臨床進階制度 N1–N4）提前到 `t-7486`（Benner、在職訓練與生涯規劃）之前，讓到職訓練排除「個案書寫」的判斷更有依據
  - 補齊骨架遺漏原段：`t-7475` 補 `#job-design`、`#nurse-practitioner`；`t-7476` 補 `#two-ratios`、`#law`、`#timeline`；`t-7481` 開啟 `#formulas` 的 `includeChildren: true`（納入 `#examples`、`#hppd-examples`）並補 `#work-measurement`、`#productivity`；`t-7478` 補 `#principles`；`t-7479` 補 `#shift-length`、`#factors`；`t-7484` 補 `#purpose`、`#standards`；`t-7486` 補 `#career`；`t-7488` 補 `#absenteeism-concept`、`#ideal-turnover`、`#burnout-management`、`#labor-law`
  - 共讀回跳：`t-7483` 回跳 `pcs`（原比較表首欄為「比較」，故不掛 `row`）、`t-7480` 回跳 `sched-types`（交叉訓練位於該段表後列點）、`t-7477` 回跳 `two-ratios` 與 `workload-formulas`
  - 延伸閱讀 (`extensions`)：`t-7484` 掛 `motivation-theories#techniques`（涵蓋 `114-1_FA_046` 移轉策略對照表）、`t-7487` 掛 `motivation-theories#herzberg`（對應跨章題 `112-3_FA_044`）、`t-7486` 掛 `nursing-administration-overview#image`（對應 `107-1_FA_062` 專業形象選項）
- **剩餘缺口**：0 pending
  - 備註（非阻礙）：`t-7477` 的 `106-2_FA_064`（跌倒夜間如廁無人扶持 → 人力問題）與 `t-7478` 的 `107-2_FA_069`（護理人員法較無直接關係）皆可從該節與常識判讀；`t-7480` 交叉訓練為 `nurse-scheduling#types` 內列點，二審可視需要確認呈現清晰度

## 驗收結果（製作流程第八節「每章」）

- `node scripts/build-knowledge.mjs`：通過（434 篇、6,278 個知識點、4,630 條連結、62 個嵌入、3,206 個考題欄位；章節對照 401 篇、9,210 題）
- `node scripts/build-chapter-reading.mjs`：通過（公開 0、預覽 2，二次編譯來源異動 `[]`）
- `node --test scripts/chapter-skeleton.test.mjs`：7／7 通過
- `node scripts/check-chapter-reading.mjs --baseline`：通過（12-20 核帳 26 章 1,860＋543，聯集 2,182 題，316 引用及 CBC 三錨七表通過；放行 0 章，警告 0 筆）
- `sourceDigest` 核對：405、406 皆與 `status: "review"` 內欄位完全一致，0 警告
- `pnpm lint`（NVM Node 22.19.0）：通過（0 錯誤，5 個既有警告：`e3-zero-check.mjs` 4、`table-merge.mjs` 1）
- `npx next typegen && npx tsc --noEmit`：通過（0 錯誤）
- 未啟動 dev server、未截圖；待接續完成第 56 節（409、410）後一併交 A 審核

## 耗時

- 2026-12-20 23:14:35 CST 開工 → 2026-12-20 23:20:03 CST 完成全部編譯與驗收（含逐題閱讀 405 的 63 題與 406 的 126 題解析），約 6 分鐘
