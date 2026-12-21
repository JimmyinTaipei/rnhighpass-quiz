# 基護與精神第二審編排修正與課本出處清理報告（Helium high）

- **日期**：2026-12-21
- **分支**：`helium-fix-fa-psy`（從 `main` `6af94ee0` 建立）
- **依據**：[report-fa-second-review.md](report-fa-second-review.md) 第二、三、七節、[report-psy-second-review.md](report-psy-second-review.md) 第二、七節、[chapter-production.md](../chapter-production.md) 第八節
- **範圍限制**：未改題庫、元件、程式、資料庫、`approved.json`、`preview.json` 與行政 `403`～`410`；未部署、未合併
- **整體結果**：
  - 基護「退 Helium」**8 項全部結清**（`R-395-1`、`R-397-2` 僅做編排掛載與回跳，缺的機轉與切點留 Neon 第 74 節）
  - 精神「退 Helium」**13 項全部結清**（11 個空區塊全數修復，`10_精神` 編譯後非共讀空區塊＝**0**）
  - 課本出處殘留清理完成：**25 檔 117 處**（含 `fluid-electrolytes.md` 2 處「（同上）」與 `patient-safety-environment.md` 1 處「（同上）」；另有 `iv-therapy#drip-rate` 計算更正 1 處，合計 118 處）
  - **重要保留項（待 A 決定）**：**2 檔 5 行**因位於已放行行政章 `410` 的 `sourceDigest` 雜湊範圍內（`infection-control.md` L165、`patient-safety-environment.md` L108／L141–143），為遵守「不改行政章」而暫不更動（詳見第三節）
  - `lab/urinalysis.md` L54（「不同教科書參考值略有差異」）依二審報告屬允許之內容敘述，保留
  - 共升版 **24 章**（基護 16 章＋精神 8 章），皆已完成 `version + 1`、`revision` 更新、`draft` 重算 `sourceDigest` 後回 `review`；`reviewedBy`／`reviewedAt` 皆未填

---

## 一、基護編排修正（8 項）

| 編號 | 章號／節鍵 | 改了什麼 | 改後依據段／處理說明 |
|---|---|---|---|
| **R-391-1** | `391` / `t-7307`（皮膚護理） | `practiceIds` 將 `109-1_FA_033` 換為 `107-1_FA_030` | `hygiene-comfort-care#bed-bath` L166（臥床癱瘓老人以肥皂清水擦澡，不用 50% 酒精按摩） |
| **R-391-2** | `391` / `t-7311`（頭髮護理） | `extensions` 新增 `patient-safety-environment#patient-unit` | `patient-safety-environment#patient-unit` 汙漬表列「新血漬 → 冷水或氨水」，支撐 `105-1_FA_008` |
| **R-394-1** | `394` / `t-7340`（呼吸作用與特性） | `extensions` 新增 `gas-exchange-transport#chemoreceptors` | `gas-exchange-transport#chemoreceptors` L206（調節呼吸化學物質：CO₂、H⁺、O₂；一氧化氮不是），支撐 `113-1_FA_026` |
| **R-395-1** | `395` / `t-7357`（冷熱應用之禁忌症與合併症） | 以 `sharedAt` 補掛 `cold-indications-ref`、`heat-indications-ref` | 回指同章 `t-7355` 之 `heat-cold-therapy#cold-indications`、`heat-cold-therapy#heat-indications`（依指示只掛兩段，頭部熱療機轉交 Neon 第 74 節） |
| **R-397-1** | `397` / `t-7371`（影響藥物作用的相關因素） | `extensions` 新增 `non-parenteral-medication#oral` | 回連同章 `t-7377` 已展開之 `non-parenteral-medication#oral`（咳嗽糖漿、胃乳最後吃不配水），支撐 `112-2_FA_018` |
| **R-397-2** | `397` / `t-7368`（給藥的護理過程）、`t-7384`（給藥安全與職責） | `t-7368` `extensions` 新增 `opioids#dependence-terms`、`loop-diuretics#education`；`t-7384` `extensions` 新增 `medication-administration-principles#nursing-process` | `opioids#dependence-terms`（重新評估疼痛、不因怕成癮少給）支撐 `105-1_FA_021`；`loop-diuretics#education`（適量攝取高鉀食物）支撐 `112-3_FA_008`；`t-7384` 回跳 `medication-administration-principles#nursing-process` 支撐 `110-1_FA_021`（Digoxin 成人 `< 60 次／分` 暫停切點交 Neon 第 74 節） |
| **R-397-3** | `397` / `t-7380`（高警訊與管制藥物的管理） | `extensions` 新增 `patient-safety-environment#medical-waste`、`hospital-safety-environment#medical-waste`；`practiceIds` 移除 `106-1_MS_034` | 兩頁 `#medical-waste`（基因毒性廢棄物）支撐 `113-3_MS_021`；全知識庫無「化療 vial 負壓抽藥」段落，依規則將 `106-1_MS_034` 移出精選 |
| **R-399-1** | `399` / `t-7396`（腸道排泄需要的護理過程） | `practiceIds` 將 `108-1_FA_033` 換為 `110-2_FA_042` | `bowel-elimination#factors` 藥物表列「抗生素腹瀉」 |

---

## 二、精神編排修正（13 項）

| 編號 | 章號／節鍵 | 改了什麼 | 改後依據段／處理說明 |
|---|---|---|---|
| **R-459-1** | `459` / `t-8169` | `t-8169-1`（`psychodynamic-theories#freud`）改 `includeChildren: true`；`practiceIds` 移除 `115-3_PC_001` | 展開 `#topographic`、`#structure`、`#psychosexual`、`#transference`（支撐 `113-1_PC_013`）；`115-3_PC_001`（聯繫照會工作期，主章 `t-8216`）不在本節，移出精選 |
| **R-459-2** | `459` / `t-8170`、`t-8178`（並調整 `t-8179`、`t-8180` 共讀方向） | `t-8170-2` `#case-management` 拆為 `#case-management-process`＋`#visit-levels`（主展，`t-8179-1` 改 `sharedAt: "t-8170-3"`）；`t-8178-2` `#resources` 拆為 `#resource-selection`、`#community-mh-center`、`#facilities`（主展，`t-8180-2` 改 `sharedAt: "t-8178-4"`）、`#barriers`（`sharedAt: "t-8168-1"`）、`#psychiatric-emergency`（主展，`t-8180-1` 改 `sharedAt: "t-8178-6"`） | 依閱讀順序由先出現者主展、後出現者共讀回指，無空區塊且無重複展開 |
| **R-460-1** | `460` / `t-8191` | 新增 `t-8191-3`（`schizophrenia#patient-rights`，`sharedAt: "t-8185-1"`）；`extensions` 新增 `family-violence#nursing-principles` | `#patient-rights` L813（社群媒體不得公開可辨識病人資訊）支撐 `107-1_PC_001`；`family-violence#nursing-principles`（確保安全與隱私）支撐 `108-2_PC_039` |
| **R-461-1** | `461` / `t-8202` | `t-8202-1`（`psychodynamic-theories#freud`）改 `includeChildren: true` | 展開 `#topographic`、`#structure`、`#psychosexual`、`#transference`（章內無子節重複） |
| **R-461-2** | `461` / `t-8203` | `extensions` 新增 `psychodynamic-theories#biopsychosocial`、`family-violence#causes` | `#biopsychosocial` 涵蓋生物／心理／社會三面向；`family-violence#causes` L108（幼年受虐或目睹家暴、暴力代間傳遞）支撐 `113-2_PC_024` |
| **R-462-1** | `462` / `t-8214`、`t-8216` | `t-8214` `extensions` 新增 `psychodynamic-theories#sullivan`；`t-8216` `extensions` 新增 `psychodynamic-theories#transference` | 分別支撐 `112-1_PC_002`（沙利文人際關係不良帶來焦慮）與 `114-3_PC_002`（正向情感轉移） |
| **R-463-1** | `463` / `t-8229`、`t-8230`、`t-8231` | `t-8229-1`（`antipsychotics#agents`）改 `includeChildren: true`；`t-8230-2`（`mood-stabilizers#lithium`）拆為 6 個未展開子節（保留原 `t-8230-3` `#lithium-nursing` 不動以免斷既有共讀）；`t-8231-2`（`antidepressants#adverse-effects`）改 `includeChildren: true` | `antipsychotics#agents`（`#fga`、`#sga`）、`mood-stabilizers`（`#lithium-pharmacokinetics`、`#lithium-levels`、`#lithium-adverse-effects`、`#lithium-toxicity`、`#lithium-interactions`、`#lithium-monitoring`）、`antidepressants#adverse-effects`（6 個 H3 含子層）全部展開且零重複 |
| **R-465-1** | `465` / `t-8268` | `t-8268-1`（`schizophrenia#etiology`）改 `includeChildren: true` | 展開 `#stress-vulnerability`、`#biological`、`#psychosocial`（章內無子節重複） |
| **R-465-2** | `465` / `t-8276` | 新增 `t-8276-2`（`schizophrenia#nursing-delusion`，`sharedAt: "t-8274-3"`） | 回指同章 `t-8274-3`（拒藥藏藥、懷疑下毒提供密封罐裝食物），支撐 `110-2_PC_014` 與 `109-2_PC_020` |
| **R-470-1** | `470` / `t-8332`、`t-8336` | `t-8332-3`（`dementia#manifestations`）改 `includeChildren: true`；`t-8336-5`（`substance-use-disorders#substances`）拆為 6 個未展開子節 | `#manifestations` 展開 `#cognitive-symptoms`、`#bpsd-symptoms`、`#stages`；`#substances` 展開 `#opioids`、`#sedatives`、`#stimulants`、`#dissociatives`、`#hallucinogens`、`#nps`（`#behavioral-addictions` 保留於 `t-8338` 不重複） |
| **R-471-1** | `471` / `t-8364` | `t-8364-4`（`family-violence#reporting`）改 `includeChildren: true` | 展開 `#mandatory-reporting`、`#protection-order`（章內無子節重複） |
| **R-471-2** | `471` / `t-8358` | `extensions` 新增 `neurotransmitters-psychiatry#serotonin-clinical` | 支撐 `106-2_PC_033`（血清素不足而非過多） |
| **R-471-3** | `471` / `t-8363` | 新增 `t-8363-4`（`family-violence#domestic-violence`，主展，`sharedAt: null`） | 涵蓋家庭暴力定義與疏忽／遺棄，支撐 `111-1_PC_034` 與 `114-3_PC_021` |

---

## 三、課本出處殘留清理與 `iv-therapy#drip-rate` 修正

### 3.1 逐檔修改筆數（25 檔，共 118 處修改：117 處課本／同上清理＋1 處滴速計算更正）

| 檔案 | 改動處數 | 說明 |
|---|---:|---|
| `care/patient-safety-environment.md` | 12 | 含 1 處 L265「（同上）」；**L108、L141–143（4 行）暫留待 A**（位於 `admin/410` 雜湊的 `#falls` 子節） |
| `procedure/hygiene-comfort-care.md` | 10 | 移除 `課本 314`、`課本第 9 版`、`課本 311–312`、`課本 322` 等頁碼／版次 |
| `procedure/enteral-parenteral-nutrition.md` | 9 | 含表題與欄名改「傳統與國考」、`引鄭金賓 2004`、`課本引衛福部` → `衛福部` |
| `procedure/body-temperature.md` | 8 | L147 `（課本：環保署 2012 年起）` → `（環保署）`（年份由 Neon 第 74 節修）；L256 移除 `內外課本`／`舊基護課本` |
| `disease/pressure-injury.md` | 8 | 移除課本出處，保留傳統說法與現行建議差異 |
| `procedure/pulse-blood-pressure.md` | 7 | 含表題與欄名去「課本」、`課本引食藥署` → `食藥署` |
| `procedure/iv-therapy.md` | 7 | 6 處課本出處清理＋**1 處 `#drip-rate` 更正**：`2,000 mL／24 小時，普通(15)` 答案 `**約 20 滴**` → `**約 21 滴**`（2,000 × 15 ÷ 1,440＝20.83） |
| `procedure/medication-administration-principles.md` | 6 | 保留 L249 表格內正常引用之「同上」 |
| `procedure/urinary-elimination.md` | 6 | 移除課本出處與表欄「課本」 |
| `disease/hypertension.md` | 6 | 移除 6 處「教科書／舊教科書／傳統教科書」；保留 5 處正常「同上來源」 |
| `procedure/injections.md` | 5 | 移除課本出處 |
| `care/nutrition-assessment-diets.md` | 5 | 含 `課本引國健署 2018`、`課本引 BAPEN`、`課本引馬偕營養課` |
| `procedure/admission-discharge-specimens.md` | 4 | 含 CBC 表題與欄名去「課本」 |
| `procedure/positioning-body-mechanics.md` | 4 | 含 `課本引研究` → `研究顯示` |
| `procedure/bandaging.md` | 3 | 移除課本出處 |
| `procedure/bowel-elimination.md` | 3 | 含 `基護課本` → `一種寫法` |
| `procedure/non-parenteral-medication.md` | 3 | 移除課本出處 |
| `care/activity-immobility.md` | 2 | 移除課本出處 |
| `care/documentation-orders.md` | 2 | 移除課本出處 |
| `care/sleep-rest.md` | 2 | 移除課本出處 |
| `care/asepsis-sterilization.md` | 1 | 移除課本出處 |
| `procedure/heat-cold-therapy.md` | 1 | `課本引國健署` → `（國健署）`；保留 L236 表格內正常「同上」 |
| `care/nursing-concepts-health.md` | 1 | 移除課本出處 |
| `care/observation-communication.md` | 1 | `課本轉引 Birdwhistell` → `Birdwhistell` |
| `physiology/fluid-electrolytes.md` | 2 | 移除 L75 與 L122 兩處「（同上）」 |
| **合計** | **118** | 含 117 處課本／同上清理＋1 處滴速計算更正；frontmatter `sources` 皆未動 |

### 3.2 保留未改（保護已放行行政章 `410`）

經 `compile()` 與 `admin/410` 雜湊實測，以下 **2 檔 5 行**若修改會變更已放行 `admin/410.json` 的 `sourceDigest`，依指示「行政 403～410 已放行，若『來源異動』不是空的，先停下來回報 A，不要改行政章」，本次**保留未改**，待 A 另排 `admin/410` v3 批次一併清理：

1. `content/knowledge/care/infection-control.md` L165（位於 `#transmission-based-precautions`，`admin/410` 直接展開）
2. `content/knowledge/care/patient-safety-environment.md` L108（`#fall-risk`）、L141–143（`#fall-prevention`）（皆為 `#falls` 子節，`admin/410` 透過連結雜湊整棵 `#falls` 子樹）

另：`content/knowledge/lab/urinalysis.md` L54（「不同教科書參考值略有差異」）二審已註允許保留。

---

## 四、升版章清單（共 24 章，皆回 `review`、`reviewedBy`/`reviewedAt` 未填）

行政 `403`～`410`：**0 章異動**（全部維持原摘要）。
基護未異動：`390`、`401`。
精神未異動：`464`、`466`、`467`、`468`、`469`。

| 科目／章號 | 版本／revision | 舊摘要（前 12 碼） | 新 `sourceDigest` |
|---|---|---|---|
| 基護 `385` | v1 → **v2**（`rev-385-2`） | `6eb3343040f3` | `9b70d9a510c8` |
| 基護 `386` | v2 → **v3**（`rev-386-3`） | `4a95a38712e9` | `992c07b11410` |
| 基護 `387` | v1 → **v2**（`rev-387-2`） | `dded3992a350` | `7ed980642616` |
| 基護 `388` | v1 → **v2**（`rev-388-2`） | `3a70171b5aa7` | `2f4c1858e0d7` |
| 基護 `389` | v1 → **v2**（`rev-389-2`） | `e3a305def089` | `deb6f538932c` |
| 基護 `391` | v1 → **v2**（`rev-391-2`） | `ef308a03fd2c` | `ca8bbd58c6cd` |
| 基護 `392` | v1 → **v2**（`rev-392-2`） | `e0909b6430df` | `16403ec1bf6a` |
| 基護 `393` | v1 → **v2**（`rev-393-2`） | `9ae40234c839` | `6a0c9f4d8aaa` |
| 基護 `394` | v1 → **v2**（`rev-394-2`） | `d9ebe7b5416b` | `ae94af3db333` |
| 基護 `395` | v1 → **v2**（`rev-395-2`） | `77a01feaa4f3` | `22fd03de665a` |
| 基護 `396` | v1 → **v2**（`rev-396-2`） | `205a30144568` | `502818624bb2` |
| 基護 `397` | v1 → **v2**（`rev-397-2`） | `700c85fe09e4` | `97f9aea4eb92` |
| 基護 `398` | v1 → **v2**（`rev-398-2`） | `3cf394143675` | `13c43b988f40` |
| 基護 `399` | v1 → **v2**（`rev-399-2`） | `6ebd2179c496` | `7b3a8426d751` |
| 基護 `400` | v1 → **v2**（`rev-400-2`） | `de76b24dba3c` | `de66d95ffeb1` |
| 基護 `402` | v1 → **v2**（`rev-402-2`） | `054a3d57bbc2` | `d92f7842eadb` |
| 精神 `459` | v1 → **v2**（`rev-459-2`） | `569007cd8303` | `8bbf57d2da67` |
| 精神 `460` | v1 → **v2**（`rev-460-2`） | `dd2817df2a2a` | `5c9a0339283b` |
| 精神 `461` | v1 → **v2**（`rev-461-2`） | `6829e13de23e` | `8b1cf1ccb936` |
| 精神 `462` | v1 → **v2**（`rev-462-2`） | `5680eb117ba2` | `896bbf773b0a` |
| 精神 `463` | v1 → **v2**（`rev-463-2`） | `71acf1ae19a1` | `9ff548c492cc` |
| 精神 `465` | v1 → **v2**（`rev-465-2`） | `be2bf03c3cc9` | `b6ca68847d5b` |
| 精神 `470` | v1 → **v2**（`rev-470-2`） | `0beb4da90354` | `d0d2a0504ada` |
| 精神 `471` | v1 → **v2**（`rev-471-2`） | `3f628d199b1e` | `e3f665bfe91b` |

---

## 五、驗收結果

- `node scripts/build-knowledge.mjs`：**通過**（434 篇、6,322 知識點、660/660 H2、162/162 章、9,210 題一致）
- `node scripts/build-chapter-reading.mjs`：**通過**（公開 8、預覽 2；來源異動清單即上表 24 章，**零行政章**）
- `node --test scripts/chapter-skeleton.test.mjs`：**7／7 通過**
- `node scripts/check-chapter-reading.mjs --baseline`：**通過**（放行 8 章、未列入清單警告 **0 筆**）
- `collect(project)`：**0 警告**（編譯產物 39 章）；非共讀空區塊檢查：**`10_精神`＝0**、`05_基護`＝1（`391:t-7303:pain-management#assessment`，為原報告備查之 H2 群組標題）
- `python3 scripts/source-scan.py`：**無重疊 434 篇**（本機無 `相關資源/` 匯出檔，僅檢查形似字元，0 筆）
- `python3 scripts/normalize-punctuation.py`（針對 25 個修改頁 dry-run）：**0 個檔、0 行有變動**，括號裡有括號 **0**
- `npx next typegen`：**通過**（`✓ Types generated successfully`）
- `npx tsc --noEmit`：**通過**（0 錯誤）
- `npm run lint`（本機無 `pnpm`）：**通過**（0 錯誤、5 個既有腳本警告）
