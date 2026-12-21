# 05_基護 整科第二審報告（Helium xhigh）

- **日期**：2026-12-21
- **分支**：`helium-fa-review`（從 `main` `e00d7512` 建立）
- **依據**：[chapter-production.md](../chapter-production.md) 第八節「Helium xhigh 整科第二審」＋第三節「補缺口分流」第 4 點
- **原則**：只審不改（未更動章節檔、導讀、知識頁、題庫、程式、設定與開放清單；未開 dev server、未部署、未合併）
- **整體結論**：**整科暫留待審** — **12 章通過**（`385`、`386`、`387`、`388`、`390`、`392`、`393`、`396`、`398`、`400`、`401`、`402`）、**6 章退回**（`389`、`391`、`394`、`395`、`397`、`399`），共 **10 項阻擋問題**（編排 8 項退 Helium、內容／指引與法規年份 2 項退 Neon），另有 **26 檔 120 行（123 處）「課本／教科書」與 1 檔 1 處「（同上）」殘留**（建議交知識庫線依 12-20 決定分批清理）、**6 項併入第 71 節交 Neon 核源**及若干次要觀察。**程式線無阻擋缺陷**。

---

## 一、整科盤點與核帳總表

機械驗證結果（2026-12-21 執行，工作樹零異動）：

- `npx next typegen`：**通過**（`✓ Types generated successfully`）
- `node --test scripts/chapter-skeleton.test.mjs`：**7／7 通過**
- `node scripts/check-chapter-reading.mjs --baseline`：**通過**（12-20 核帳 26 章，放行 8 章，未列入清單警告 0 筆）
- `collect(project)`：**0 警告**；編譯產物共 39 章，`385`～`402` **18／18 皆存在**；`reviewedBy`／`reviewedAt`：18 章皆未填
- `npm run lint`（本機無 `pnpm`）：**通過**（0 錯誤、5 既有腳本警告）；`npx tsc --noEmit`：**0 錯誤**
- `public/chapter-reading/`：僅含 `403`～`410`（**基護無任何公開產物**）；`approved.json` 僅 `403`～`410`；`preview.json` 為 `390`、`403`
- `meta.chapters` 科目 `05_基護` 共 **18 章**（385～402），與 `content/chapter-reading/fundamentals/` 現稿及 `chapter-gaps-fundamentals.md` 題數完全一致

| 章號 | 章名 | 版本／revision | 狀態 | 摘要 (`sourceDigest`) | 摘要一致 | 主＋跨（＝章合計） | 零題節※ | 主展開 | 共讀（含 `row`） | 延伸 | 表格 | 精選（含跨章） | `practice-only` | `pending` | 導讀行數 | 二審判定 |
|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 385 | Ch01 緒論 | v1 / `rev-385-1` | review | `6eb3343040f365297477e5790e729685b2e8dc156a4f2af8499007aa01da0102` | OK | 57＋4＝61 | 1 | 26 | 1（0） | 0 | 15 | 30（2） | 0 | 0 | 5 | **通過** |
| 386 | Ch02 醫療環境 | **v2** / `rev-386-2`† | review | `4a95a38712e9aa7bb0ad24373207b1be614d410a24c04fe259d975fedf53eb97` | OK | 51＋5＝56 | 3 | 17 | 0（0） | 3 | 10 | 15（0） | 2 | 0 | 5 | **通過**（非阻擋清理） |
| 387 | Ch03 觀察與溝通 | v1 / `rev-387-1` | review | `dded3992a350c8266925cc6859e0e2098b7c250c0479a41f391d62db5898f509` | OK | 61＋7＝68 | 1（PO） | 16 | 1（0） | 0 | 11 | 21（0） | 2 | 0 | 5 | **通過** |
| 388 | Ch04 護理記錄 | v1 / `rev-388-1` | review | `3a70171b5aa7029e9193fdadcc5f8e00407cbc64a740a8b033508f0743d0c6f7` | OK | 49＋4＝53 | 2 | 18 | 0（0） | 1 | 9 | 25（2） | 0 | 0 | 5 | **通過** |
| 389 | Ch05 感染控制 | v1 / `rev-389-1` | review | `e3a305def089e5f01c345ce97f3bbdc9900a9a5988dc07c412428a4874001e23` | OK | 39＋87＝126 | 5（含 1 PO） | 18 | 2（1） | 4 | 10 | 23（6） | 2 | 0 | 5 | **退回**（R-389-1） |
| 390 | Ch06 護理過程 | v1 / `rev-390-1` | review | `4c3eff70d89a2366fb847e51c20679725b80284dc900570c74ea5c751b94a262` | OK | 62＋8＝70 | 3 | 22 | 1（0） | 0 | 10 | 18（1） | 0 | 0 | 5 | **通過** |
| 391 | Ch07 舒適的需要 | v1 / `rev-391-1` | review | `ef308a03fd2c398472cd7eeb7f46ad6e1e3cd511e90b0d8f06d662bdcb3beee1` | OK | 129＋21＝150 | 1 | 21 | 1（0） | 0 | 13 | 34（0） | 2 | 0 | 5 | **退回**（R-391-1、R-391-2） |
| 392 | Ch08 活動與運動 | v1 / `rev-392-1` | review | `e0909b6430df257bf00a61a0fc0d4f2f7546bbd6c8ab7212f643edf0fd91af74` | OK | 18＋57＝75 | 5 | 18 | 2（0） | 1 | 14 | 18（11） | 0 | 0 | 5 | **通過**（非阻擋觀察） |
| 393 | Ch09 休息與睡眠 | v1 / `rev-393-1` | review | `9ae40234c8395963e671ddc660996ec2a984eada2920a11b4a950c043e1a95e0` | OK | 18＋3＝21 | 5 | 10 | 1（0） | 0 | 6 | 8（1） | 0 | 0 | 5 | **通過**（非阻擋觀察） |
| 394 | Ch10 生命徵象 | v1 / `rev-394-1` | review | `d9ebe7b5416b65669efc125f2e2a31fd57e228515ebc9ff1e77ca439e6f87b84` | OK | 133＋38＝171 | 3 | 35 | 0（0） | 1 | 24 | 37（7） | 2 | 0 | 5 | **退回**（R-394-1、R-394-2） |
| 395 | Ch11 冷熱療法 | v1 / `rev-395-1` | review | `77a01feaa4f36e568a94c8c19b33af95b3efedda633886d6d8c5834876f0709a` | OK | 84＋14＝98 | 3（含 1 PO） | 14 | 0（0） | 0 | 12 | 21（0） | 2 | 0 | 5 | **退回**（R-395-1） |
| 396 | Ch12 營養的需要 | v1 / `rev-396-1` | review | `205a301445682ed157eecd52b22596d78ad7ce44116799f6a6bc8a6df2c3e9c7` | OK | 68＋56＝124 | 2 | 21 | 0（0） | 0 | 16 | 17（0） | 2 | 0 | 5 | **通過** |
| 397 | Ch13 給藥法 | v1 / `rev-397-1` | review | `700c85fe09e400ed76caf8b9b2d838c96d28375c0a07b3ee10a18126fc6b004d` | OK | 159＋81＝240 | 5（含 1 PO） | 40 | 1（0） | 0 | 20 | 41（2） | 2 | 0 | 5 | **退回**（R-397-1、R-397-2、R-397-3） |
| 398 | Ch14 體液供給 | v1 / `rev-398-1` | review | `3cf394143675ffb563bd5e6964c0df19a1bc3c24c2ce6e7c00efe2b6fc979dc5` | OK | 97＋29＝126 | 3 | 22 | 0（0） | 0 | 14 | 16（0） | 0 | 0 | 5 | **通過**（非阻擋修整＋核源） |
| 399 | Ch15 排泄需要 | v1 / `rev-399-1` | review | `6ebd2179c496594c6f512962a66a9c105bb2c184e77e0fd89981126c7e4bd8d3` | OK | 106＋25＝131 | 0 | 38 | 0（0） | 1 | 19 | 17（0） | 2 | 0 | 5 | **退回**（R-399-1） |
| 400 | Ch16 繃帶束帶的運用 | v1 / `rev-400-1` | review | `de76b24dba3c2c2c45ae3df01a36986d2bea828666c43aa3c586a22cf63c6fa3` | OK | 27＋3＝30 | 3（含 1 PO） | 6 | 2（0） | 0 | 4 | 13（0） | 2 | 0 | 5 | **通過** |
| 401 | Ch17 臨終病人的護理 | v1 / `rev-401-1` | review | `8e851df6e93e0943a10914d4bbebec0f5b776bab08df3de094fc603b3921fb87` | OK | 78＋21＝99 | 1 | 15 | 0（0） | 0 | 8‡ | 22（0） | 0 | 0 | 5 | **通過**（含核源待補） |
| 402 | Ch18 出入院護理與檢體收集 | v1 / `rev-402-1` | review | `054a3d57bbc2e58ff2a07002f7c86a8cf66e6aa2a2d92b4c599702105375ef87` | OK | 60＋17＝77 | 3 | 19 | 2（0） | 0 | 7 | 23（1） | 0 | 0 | 5 | **通過** |
| **合計** | **18 章** | — | 全部 review | 18／18 OK | 18／18 | **1,296＋480＝1,776** | 49（44＋5 PO） | 376 | 14（1） | 11 | 222‡ | **399（33）** | 20（10 對） | **0** | 皆 5 | **12 通過／6 退回** |

- † `386` 於主幹 `f5c07a90` 已升至 **v2 / `rev-386-2`**（鋪床表改台灣基護用語、換掉佔位表 ID），`report-helium-fa-385-390.md` 仍停在 v1 舊摘要，以現稿為準。
- ※ `零題節` 計數為**主章題數＝0 的葉節**（不含跨章題；其中 5 個為 `綜合題型` 葉節 `practice-only`）；`practice-only` 欄為含父子的總節數（10 對）。
- ‡ `401` 的 8 張表含 `end-of-life-care#law` `includeChildren: true` 編譯至 `parts[]` 之 3 張法規表（`hospice-act` 1 張＋`patient-autonomy-act` 2 張）。
- **整科題號聯集**：主章聯集 **1,296 題**、跨章聯集 **453 題**（跨章放置 **480 筆**，重複跨收 **27 題**）、主＋跨全科聯集 **1,626 題**（主跨重疊 **123 題**）。各章 `H2` 主章合計與題庫 `questions` 數量全數一致（跨章 `topic_id` 指向原主章）。
- **結構與編譯**：0 缺節、0 多餘鍵、0 重複 `readingItemId`、0 同節重複展開、0 祖先子孫重疊、14／14 `sharedAt` 目標與來源皆一致（唯一含 `row` 鍵之 `389:t-7292` `row="出口"` 唯一命中 1 列）。`401:t-7413` `end-of-life-care#law` 已確認設 `includeChildren: true`，`parts[]` 完整包含 `#hospice-act` 與 `#patient-autonomy-act`；`390` 全設 `includeChildren: false`，確認 `386` 新增的 `#procedure-goals`／`#procedure-rationale` 未滲入 `390`。
- **精選題總查**：全科 **399 題**全數執行程式對照並擴查所有低命中／錯配候選；**同章重複 0 筆**、每節 ≤3 題、皆在本節主／跨題庫內、0 附圖／選項圖示題、0 承前題、0 送分或複選爭議題。跨章重複精選僅 1 題（`115-3_FA_040`：`386:t-7253`、`389:t-7285`，符合同章不重複原則）。
- **導讀**：18 章 `intro.md` 全數 5 行、皆引用 `#summary` 唯一定位行首、無情境故事或轉場語氣。

---

## 二、阻擋問題清單（退回必改，共 10 項）

| 編號 | 章號／節鍵／錨點或題號 | 等級 | 問題與依據 | 建議退給 | 複驗結果 |
|---|---|---|---|---|---|
| **R-389-1** | `389` / `控制醫療照護相關感染的方法>清除或控制傳染窩`（`t-7290`，曾 pending）/ `infection-control#reservoir-control` L248 / 精選 `113-3_FA_003` | 阻擋 | **混同兩類不同容器與感染管制指引**：現文將國考 `113-3_FA_003`「**瓶裝**無菌生理食鹽水（沖洗用大瓶）開封後 24 小時內用完或丟棄，不可放 7 天」與美國 CDC Injection Safety「不含防腐劑的**單次劑量注射瓶(single-dose vial)**穿刺後立即丟棄」並列，未區分外用／沖洗大瓶與注射用單次劑量小瓶，易誤導學生。請拆清兩種容器用途並補台灣疾管署對無菌沖洗溶液開封時限的官方來源。 | **Neon**（內容／指引） | 待修 |
| **R-391-1** | `391` / `身體清潔的重要性與清潔方法>皮膚護理`（`t-7307`）/ `hygiene-comfort-care#bed-bath`、`#adhesive` / 精選 `109-1_FA_033` | 阻擋 | **精選題與本節正文錯配**：`109-1_FA_033` 正解 `(A)` 為「先脫靠近護理師側之衣袖，再脫遠側衣袖」，但 `t-7307` 僅展開 `#bed-bath` 與 `#adhesive`，完全未提脫衣袖順序（且連 `t-7306` `#dressing` 正文亦未寫「先近後遠」，該考點僅在未展開的 `#exam-points` L45）。請 Helium 改選真正考床上擦澡水溫／方向／乳液之題（或於 `#dressing`／`#bed-bath` 補句後調整題目歸屬）。 | **Helium**（編排；若補句則協 **Neon**） | 待修 |
| **R-391-2** | `391` / `身體清潔的重要性與清潔方法>頭髮護理`（`t-7311`）/ `hygiene-comfort-care#hair-care` / 精選 `105-1_FA_008` | 阻擋 | **精選題正解在本節無依據**：`105-1_FA_008` 問「新鮮血漬沾污頭髮時用何種清洗劑較合適？」正解 `(D)` 冷水，但 `#hair-care` 全段未提血漬清洗（實際依據位於 `386` 的 `patient-safety-environment#patient-unit` 表列「新血漬 → 冷水或氨水」）。請在 `t-7311` 補 `extensions: ["patient-safety-environment#patient-unit"]`（或改選本節已涵蓋之洗頭禁忌／梳髮／放療頭皮照護題）。 | **Helium**（編排） | 待修 |
| **R-394-1** | `394` / `呼吸>呼吸作用與特性`（`t-7340`）/ `respiratory-assessment#factors`、`#patterns` / 精選 `113-1_FA_026` | 阻擋 | **精選題正解在本節無依據**：`113-1_FA_026` 問「調節呼吸的重要化學物質不包括下列哪一項？」正解 `(D)` 一氧化氮；但 `#factors` 與 `#patterns` 未列化學調節物質（`CO₂、H⁺、O₂`），正解位於跨頁 `gas-exchange-transport.md` L206（`#other-factors` 上方），本節未展開亦未掛 `extensions`。請補掛對應段落或改選本節已涵蓋的呼吸速率／型態題目。 | **Helium**（編排） | 待修 |
| **R-394-2** | `394` / `體溫>體溫測量`（`t-7336`）/ `body-temperature#measurement` L147 | 阻擋 | **法規禁止年份錯誤**：現文寫「水銀體溫計已禁止使用（課本：環保署 **2012 年**起）」，但依環境部（原環保署）「限制水銀體溫計輸入及販賣」公告，正確為 **2008 年 7 月 1 日**起禁止輸入與售予一般民眾、**2011 年 7 月 1 日**起全面禁止販賣（含醫療機構）；2012 年實為《醫療法》第 56 條第 2 項安全針具五年推動起算年，請 Neon 更正年份、補官方來源並移除「課本：」。 | **Neon**（內容／法規） | 待修 |
| **R-395-1** | `395` / `冷熱應用>冷熱應用之禁忌症與合併症`（`t-7357`）/ `heat-cold-therapy#complications` / 精選 `105-2_FA_024`、`107-1_FA_025` | 阻擋 | **漏掛禁忌症原段、精選 2 題皆無依據**：`t-7357` 標題為「禁忌症與合併症」，但僅展開 `#complications`（燙傷與凍傷），漏掛已於前節展開的 `#cold-indications`（含「用冷的禁忌：開放性傷口」，L201）與 `#heat-indications`（含「用熱的禁忌：頭部」，L218）。請以 `sharedAt` 回指該兩段，並請 Neon 補充頭部用熱禁忌機轉「血管擴張、顱內壓上升／腦充血」以完整支撐 `107-1_FA_025`。 | **Helium**（編排）＋ **Neon**（補機轉） | 待修 |
| **R-397-1** | `397` / `藥物治療基本概述>影響藥物作用的相關因素`（`t-7371`）/ `medication-administration-principles#dose-factors` / 精選 `112-2_FA_018` | 阻擋 | **精選題與本節正文錯配**：`112-2_FA_018` 正解 `(C)` 為「同時服用多種藥物時順序為：錠劑→胃乳→咳嗽糖漿」，但 `#dose-factors` 全段未提口服多藥先後順序（依據位於同章 `t-7377` 的 `non-parenteral-medication#oral`）。請改選真正考年齡／體重／兒童劑量計算公式之題，或補回跳連結至 `t-7377`。 | **Helium**（編排） | 待修 |
| **R-397-2** | `397` / `給藥的護理過程>給藥的護理過程`（`t-7368`）及 `給藥安全`（`t-7384`）/ `medication-administration-principles#nursing-process`、`#safety-role` / 精選 `105-1_FA_021`、`112-3_FA_008`、`110-1_FA_021` | 阻擋 | **精選 3 題錯位或缺正解依據**：`t-7368` 僅 5 行（僅舉硫酸鎂），完全無 Morphine 突破性疼痛處方調整（`105-1_FA_021`）與 Lasix 排鉀利尿劑補鉀衛教（`112-3_FA_008`）；且 `t-7384` 的 `110-1_FA_021`（Digoxin 心率 64 次／分可續給）錯放 `#safety-role`（該段僅有兒童漏服補服表，「給 digoxin 前量心尖脈」在 `t-7368`，且未寫成人 `< 60 次／分` 暫停切點）。請調整題目歸屬／補 `extensions`，並請 Neon 在 `#nursing-process` 補 Digoxin 心率切點。 | **Helium**（編排）＋ **Neon**（補切點） | 待修 |
| **R-397-3** | `397` / `給藥系統與藥物管理>高警訊與管制藥物的管理`（`t-7380`）/ `medication-administration-principles#high-alert-controlled` / 精選 `113-3_MS_021`、`106-1_MS_034` | 阻擋 | **精選 2 題（皆跨章）缺正解依據**：`113-3_MS_021` 考 vincristine 化療廢棄物應丟專用容器（不可混感染性垃圾桶；依據在 `medical-waste` 基因毒性廢棄物）、`106-1_MS_034` 考化療配藥抽 vial 應保持負壓（非正壓）；但 `#high-alert-controlled` 僅列「化學治療藥」名稱，未含廢棄物分類與負壓抽藥。請改選高警訊／KCl／管制藥品題，或補 `extensions`。 | **Helium**（編排） | 待修 |
| **R-399-1** | `399` / `腸道排泄需要>腸道排泄需要的護理過程`（`t-7396`）/ `bowel-elimination#history-exam`～`#factors` / 精選 `108-1_FA_033` | 阻擋 | **精選題正解在本節無依據**：`108-1_FA_033` 問「心肌梗塞急性期病人使用便盆 → 先溫暖便盆減少冷刺激」，`t-7396` 展開的四段均未提便盆護理或預熱便盆（此考點僅在未展開的 `#exam-points` L43）。請 Neon 在 `#factors` 或 `#constipation` 正文補入「心血管／心肌梗塞病人使用便盆先溫熱、避免伐氏操作」，或由 Helium 改選本節已涵蓋題目。 | **Helium**（編排；若補句則協 **Neon**） | 待修 |

---

## 三、全科共性非阻擋項：「課本／教科書／同上」出處殘留與用語一致性

### 3.1 「課本／教科書／同上」殘留（26 檔 120 行／123 處＋1 檔 1 處「（同上）」）

依 12-20 決定與 [knowledge-remove-textbook-sources.md](../knowledge-remove-textbook-sources.md)（不顯示課本書名、頁碼、版次及「課本引…」等出處），全掃基護引用的 **48 篇**知識頁正文（排除 frontmatter 與 `::questions`），共發現 **26 檔 120 行（123 處；下列 3 行各含 2 處：`body-temperature.md` L256、`nutrition-assessment-diets.md` L74、`patient-safety-environment.md` L331）**含「課本／教科書」，另目測抓出 `fluid-electrolytes.md` L78 殘留「**（同上）**」1 處。其中**頁碼／版次／明確出處類**（如 `hygiene-comfort-care.md` L61 `課本 314`、L91 `課本第 9 版`、L115 `課本 311–312`、L121 `課本`、L213 `課本 322`；`enteral-parenteral-nutrition.md` L72 `課本流程（引鄭金賓 2004）`、L213 `課本引衛福部`；`nutrition-assessment-diets.md` L157 `課本引 BAPEN`、L228 `課本引馬偕營養課`；`heat-cold-therapy.md` L247 `課本引國健署`；`pulse-blood-pressure.md` L222 `課本引食藥署`；`positioning-body-mechanics.md` L98 `課本引研究`；`fluid-electrolytes.md` L78 `（同上）`）建議優先清理；其餘多為與現行指引／國考答案對照的「課本：／課本寫／基護課本」（下表列**行數**），建議一併改寫為「傳統說法／舊考點」或移除：

| 檔案 | 行數 | 備註（優先清理代表行） |
|---|---:|---|
| `care/patient-safety-environment.md` | 15 處 | L41、L45–46、L70–71、L81、L108、L141–143、L162、L168、L237、L249、L331 |
| `procedure/hygiene-comfort-care.md` | 10 處 | **含頁碼／版次**：L61 `課本 314`、L91 `課本第 9 版`、L115 `課本 311–312`、L213 `課本 322` |
| `procedure/enteral-parenteral-nutrition.md` | 9 處 | **含引文**：L72 `引鄭金賓 2004`、L213 `課本引衛福部`；L102–109 表題與欄名含「課本」 |
| `procedure/body-temperature.md` | 8 處 | L147 另涉錯誤年份（見 **R-394-2**）、L256 `內外課本／舊基護課本` |
| `disease/pressure-injury.md` | 8 處 | L36、L41、L67–68、L140、L180、L182、L190 |
| `procedure/pulse-blood-pressure.md` | 7 處 | L76–78 表題含「課本」、L222 `課本引食藥署` |
| `procedure/iv-therapy.md` | 6 處 | L40、L147、L176、L236、L264、L277 |
| `procedure/medication-administration-principles.md` | 6 處 | L142、L168、L291、L313、L420、L464 |
| `procedure/urinary-elimination.md` | 6 處 | L51、L237、L297、L335、L337、L343 |
| `disease/hypertension.md` | 6 處 | 皆寫「教科書」（對照 2022／2025 指引） |
| `procedure/injections.md` | 5 處 | L147、L174、L242、L249、L261 |
| `care/nutrition-assessment-diets.md` | 5 處 | L74×2、L90、L129、L157 `課本引 BAPEN`、L228 `課本引馬偕營養課` |
| `procedure/admission-discharge-specimens.md` | 4 處 | L53、L157、L163–165 CBC 表題欄名「課本」 |
| `procedure/positioning-body-mechanics.md` | 4 處 | L85、L98 `課本引研究`、L99、L134 |
| `procedure/bandaging.md` | 3 處 | L43、L148–149 |
| `procedure/bowel-elimination.md` | 3 處 | L177、L254、L373 `基護課本` |
| `procedure/non-parenteral-medication.md` | 3 處 | L142、L146、L158 |
| `care/activity-immobility.md` | 2 處 | L35、L196 |
| `care/documentation-orders.md` | 2 處 | L50、L242 |
| `care/sleep-rest.md` | 2 處 | L29、L69 |
| `care/asepsis-sterilization.md` | 1 處 | L69 |
| `procedure/heat-cold-therapy.md` | 1 處 | L247 `課本引國健署` |
| `care/infection-control.md` | 1 處 | L165 |
| `care/nursing-concepts-health.md` | 1 處 | L172 |
| `care/observation-communication.md` | 1 處 | L174 |
| `lab/urinalysis.md` | 1 處 | L54（`不同教科書參考值`屬允許之內容敘述，可留） |
| `physiology/fluid-electrolytes.md` | 1 處（「同上」） | L78 `正常成人尿量每天 1–2 L，約每小時每公斤 1 mL（同上）`（漏清殘留） |

- **形似字元掃描**：48 篇知識頁中**西里爾／亞美尼亞形似字元 0 筆**。
- **「待核對」掃描**：僅出現於 `lab/anc.md`（`389:t-7291` 的延伸連結頁，屬非國考主答的 CTCAE v6、工程參數與暫緩例說明），**未發現任何基護國考答案被降級成「待核對」**。

### 3.2 台灣護理用語與異體字一致性（非阻擋，建議統一）

- **鋪床床型（`386` `patient-safety-environment#bedmaking`，主幹 `f5c07a90` 已修）**：已改用台灣基護標準用語 **密閉床（備用床）／暫空床（開放床）／臥有病人床（占床）／麻醉床（手術後床）**，合格；惟跨頁仍有 **壓傷／壓力性損傷／壓瘡** 混用（`activity-immobility.md` 同頁 L25/36/218 寫「壓力性損傷」、L252 寫「壓傷」；`patient-safety-environment.md` L300 寫「壓力性損傷」；`documentation-orders.md` 與 `pressure-injury.md` 另有「壓瘡」）。
- **異體字混用**：`濕度`（`hospital-safety-environment.md`、`oxygen-therapy.md`）vs `溼度`（`hygiene-comfort-care.md` L252 新補寫、`patient-safety-environment.md`）；`污染` vs `汙染`（跨頁及同頁如 `asepsis-sterilization.md` 混用）；`污衣`（`asepsis-sterilization.md`、`infection-control.md`）vs `汙衣`（`patient-safety-environment.md` L292／L298）。建議日後統一採教育部標準字形（`濕`、`污`）。

---

## 四、20 節補缺口全查（100% 抽核，遠超 2 成門檻）與次要觀察

### 4.1 20 節補缺口全查結果

基護共 20 處候選缺口（1 處已有段 `387:t-7260`、18 處純概念類、1 處混合類 `389:t-7290`），本次 **20／20 全數檢核**：

| 批包 | 章號／錨點 | 類型 | 台灣用語／無課本出處／不降國考答案／結構檢查 |
|---|---|---|---|
| 第 1 包 | `386` `nursing-process#procedure-goals`、`#procedure-rationale` | 概念 | 用語正確、無課本出處、無數字；`390` `includeChildren: false` 已隔開未滲入 |
| 第 1 包 | `386` `patient-safety-environment#bedmaking` | 概念 | `f5c07a90` 已正名台灣四類床型並換掉佔位表 ID；小建議統一「汙衣／污染」 |
| 第 1 包 | `387` `observation-communication#timing-report` | 已有段微調 | 補 GCS 明顯下降舉例，完全對應 `108-1_FA_054` |
| 第 1 包 | `389` `infection-control#reservoir-control` | 混合 | **退 Neon（R-389-1）**：混同沖洗用大瓶生理食鹽水（24h）與 CDC 注射單次劑量瓶（立即丟棄） |
| 第 1 包 | `389` `infection-control#host-resistance` | 概念＋連結 | 用語正確、無課本出處，正確串聯 `immunization` 與 `anc`；無滲入 `admin/410` |
| 第 2 包 | `391` `hygiene-comfort-care#comfort-concept` | 概念 | Kolcaba 三層次（舒緩／安逸／超越）與四面向正確、無課本出處；L252「溼度」異體字備查 |
| 第 2 包 | `392` `activity-immobility#nursing-diagnoses`、`#evaluation` | 概念 | 用語正確、無課本出處；小建議統一「壓力性損傷／壓傷」 |
| 第 2 包 | `393` `sleep-rest#nursing-diagnoses`、`#evaluation` | 概念 | 用語正確、無課本出處、無數字 |
| 第 2 包 | `395` `heat-cold-therapy#assessment-diagnosis`、`#evaluation` | 概念 | 用語正確、無課本出處、無數字 |
| 第 2 包 | `396` `nutrition-assessment-diets#nursing-diagnoses`、`#evaluation` | 概念 | 用語正確（已統一「便秘」）、無課本出處 |
| 第 3 包 | `397` `medication-administration-principles#purposes` | 概念 | 五大給藥目的清楚區別於藥物作用、用語正確、無課本出處 |
| 第 3 包 | `398` `iv-therapy#nursing-diagnoses`、`#evaluation` | 概念 | 用語正確、無課本出處（註：未更新 `#equipment` 敷料頻率，見核源表） |
| 第 3 包 | `401` `end-of-life-care#nurse-stressors` | 概念 | 獨立置於 `#nurse-self-care` 後，未滲入 `#law` 與 `admin/410`、用語正確 |
| 第 3 包 | `402` `admission-discharge-specimens#discharge-emotions` | 概念 | 含 METHOD 衛教與情緒回應、用語正確、無課本出處 |

### 4.2 次要觀察（非阻擋）

| 章號／節鍵／錨點或題號 | 問題說明 | 建議負責人 |
|---|---|---|
| `391` / `t-7303`（`pain-management#assessment`） | H2 空標題容器（`content.children: []`），下接 `#pqrst`、`#scales`，屬群組標題，不影響閱讀（同行政 `407:t-7490`） | 紀錄備查 |
| `391` / `t-7314` / `111-2_FA_046` | 共讀目標 `t-7312`（`#general-positions`）有寫「粗隆捲軸（腰到膝）」，但「防髖關節外旋」位於 `t-7313`（`#turning`），建議在 `general-positions` 表格補「防髖外旋」三字 | Neon／Helium |
| `392` / `t-7323` / `113-3_FA_028` | `#rom-practice` 未明寫「操作者站在欲運動肢體同側（右側）」；目前雖可由選項 C／D 排除，建議補一句更嚴謹 | Neon |
| `393` / `t-7325` / `109-2_FA_044` | `#drugs` 列會干擾睡眠的藥物，未直接寫「制酸劑不干擾睡眠」（靠排除法可答） | 紀錄備查 |
| `397` / `medication-administration-principles#dose-calculation` | 末列 `Ibuprofen 10 mg 0.5# t.i.d.，5 歲安全量 10–15 mg/day`（對應舊題 `105-1_FA_022` 算式無誤），臨床兒童劑量實為依體重 `mg/kg/dose` 計算，建議加小註避免臨床誤記 | Neon（可選） |
| `398` / `iv-therapy#drip-rate` | 第 2 列「`2,000 mL／24 小時，普通(15)`」`2,000 × 15 ÷ 1,440＝20.833`，四捨五入應為 **約 21 滴**（現寫「約 20 滴」） | Neon |
| `386`、`389` ↔ `410` / `hospital-safety-environment#medical-waste` | 沿行政二審提醒：L106 `0–5℃` 與 L114 `5℃ 以下` 溫度界線建議統一為法規原文「5℃ 以下至 0℃ 以上冷藏 7 日」 | Neon |
| `388` / `t-7277` / `115-3_FA_047` | 沿行政二審提醒：`nursing-information-systems#emr` 未明列「增加病歷交換時效」（`#concept` 有提「減少通報時間」） | Neon |
| `386` / `report-helium-fa-385-390.md` | 報告內 `386` 仍為舊版 v1 摘要，主幹 `f5c07a90` 已升至 v2（`rev-386-2`） | 紀錄備查 |
| `400` / `t-7403` / `106-2_makeup_FA_045` | `bandaging#assessment` 有列緊繃、麻木、刺痛、顏色、蒼白試驗等評估項，可支持檢查是否綁太緊 | 紀錄備查 |
| 題庫文字錯字（非章節稿範圍） | `391` `111-2_FA_046` 英文拼寫 `exterenal`／`inteneral`；`394` `114-1_MS_035` `卞德里面罩`（文氏面罩異譯）；`397` `110-1_FA_021` `選項 A` 正確無誤 | 題庫維護（可選） |

---

## 五、橫向比對：共用原段與高風險法規／數字核對

### 5.1 跨章共用原段（單一來源確認，無正文互相矛盾）

- **基護內部共用（11 組）**：`patient-safety-environment#restraint`（`386`、`391`、`392 ext`）、`patient-safety-environment#medical-waste`（`386`、`389 ext`）、`hospital-safety-environment#medical-waste`（`386 ext`、`389 ext`）、`asepsis-sterilization#medical-surgical-asepsis`（`386`、`389`）、`asepsis-sterilization#sterile-field`（`386`、`389`）、`infection-control#hand-hygiene`（`386`、`389`）、`asepsis-sterilization#terminal-disinfection`（`386 ext`、`389`）、`documentation-orders#soapier`（`388`、`390`）、`medication-administration-principles#abbreviations`（`388 ext`、`397`）、`positioning-body-mechanics#body-mechanics`（`391`、`392`）、`non-parenteral-medication#rectal`（`397`、`399 ext`）。
- **跨行政共用（15 處主展＋跨科引用）**：`385` 引用 `nursing-personnel-act`（4 段）、`nursing-ethics-principles`（3 段）、`medical-records-consent`（2 段）、`nursing-care-models`（2 段）；`388` 引用 `medical-records-consent`（2 段）、`nursing-information-systems`（2 段）；另 `401` 與 `410` 共用 `end-of-life-care#law`（兩章皆已設 `includeChildren: true`）與 `#brain-death`；`386`／`389` 與 `410` 共用 `medical-waste`、`hand-hygiene`、`ppe`、`transmission-based-precautions`。皆指同一知識庫原檔。
- **跨章重複精選題（1 題）**：`115-3_FA_040`（`386:t-7253`、`389:t-7285`），未違反同章不重複原則。

### 5.2 高風險數字、計算與法規核對（含併入第 71 節 Neon 核源單）

| 核對項目（章號／錨點） | 查核結果 | 依據／後續 |
|---|---|---|
| `385` `nursing-personnel-act`：每 6 年執照更新、租借證照廢止證書（第 30-1 條） | **與考題吻合** | `115-2_FA_002`、`114-3_FA_024` |
| `389` `infection-control#reservoir-control`：24h vs CDC single-dose vial | **阻擋（R-389-1）** | 退 Neon 拆清沖洗大瓶與單次劑量注射瓶並補疾管署來源 |
| `389` `asepsis-sterilization#physical-methods`：121℃ 15–17 psi 30 分、132–135℃、160–170℃ 1–2h、煮沸 2% 碳酸鈉 | **吻合** | 疾管署滅菌監測指引及台灣基護標準 |
| `394` `body-temperature#measurement` L147：環保署禁止水銀體溫計年份 | **錯誤（R-394-2）** | 原寫 2012 年；實為 **2008-07-01**（禁輸／一般販賣）、**2011-07-01**（全面禁售） |
| `394` `pulse-blood-pressure#bp-equipment`、`#bp-steps`：2021-01-01 含汞血壓計禁製、寬 40%／長 80%、放氣 2–4 mmHg/s | **吻合** | 標準測量原則核符 |
| `394` `respiratory-assessment#measurement`：新生兒 30–60、成人 12–20、AAP 呼吸暫停 20 秒 | **吻合** | 國考主文保留＋現行指引加註 |
| `397` `injections#principles` L78：《醫療法》第 56 條第 2 項安全針具 | **吻合** | 2012-01-01 起 5 年內全面完成提供安全針具 |
| `397` `injections#comparison`：ID 5–15°、SC 45–60°／90°、IM 90°、IV 15–30° | **吻合** | 標準注射原則核符 |
| `397` `medication-administration-principles#dose-calculation`：12 列給藥計算 | **算式 12／12 全對** | Ibuprofen 列建議補臨床 mg/kg/dose 小註 |
| `397` `#storage`：開封後效期（僅連食藥署首頁）＋肝素多劑量瓶 28 天 | **待核源（第 71 節）** | 退 Neon 補具體公告／仿單網址 |
| `397` `#high-alert-controlled`：《管制藥品管理條例》第 28、32 條保存 5 年 | **待核源（第 71 節）** | 併 Neon 核對現行條文 |
| `398` `iv-therapy#drip-rate`：11 列滴速計算 | **10／11 準確，1 列捨入差 1** | `2,000 mL/24h (15)`＝20.83 應為約 **21** 滴（現寫 20 滴） |
| `398` `iv-therapy#equipment`：紗布 48h／透明膜 7 天更換 | **待核源（第 71 節）** | 退 Neon 補 INS 2024／CDC 網址 |
| `399` `bowel-elimination#enema-numbers`、`L271` 肥皂水配製 20 mL／100 mL | **吻合** | 算式與溫度／高度／管徑數字一致 |
| `399` `bowel-elimination#colonic-irrigation`：41℃／45–60 cm vs `colorectal-cancer#irrigation` 37–38℃／與肩同高 | **待核源（第 71 節）** | 跨頁數字差異，交 Neon 核對並統一 |
| `401` `end-of-life-care#patient-autonomy-act`：健保 ACP 3,000 點／114-05-01 擴大給付（僅連健保署首頁） | **待核源（第 71 節）** | 退 Neon 補具體公告／新聞稿網址 |

---

## 六、長表與寬表清單（預覽時手機 390px 目測重點）

共 **44 張**（44 張不重複知識表）達到 ≥10 列或 ≥5 欄（重點分布於 `394` 6 張、`396` 6 張、`397` 6 張、`398` 6 張）：

- `385`：`nursing-personnel-act#penalties`（10×2）、`nursing-care-models#models`（6×5）
- `387`：`observation-communication#therapeutic-techniques`（16×2）、`observation-communication#non-therapeutic`（13×2）
- `388`：`documentation-orders#record-abbreviations`（14×3）
- `389`：`infection-control#transmission-based-precautions`（6×5）、`asepsis-sterilization#chemical-disinfectants`（11×4）
- `390`：`nursing-process#writing`（10×3）
- `391`：`hygiene-comfort-care#oral-solutions`（10×2）、`positioning-body-mechanics#general-positions`（11×4）、`positioning-body-mechanics#turning`（10×3）
- `392`：`activity-immobility#rom-terms`（10×2）、`activity-immobility#immobility-effects`（10×3）、`pressure-injury#braden`（6×5）、`pressure-injury#prevention`（12×3）
- `393`：`sleep-rest#measures`（12×3）
- `394`：`pulse-blood-pressure#abnormal-pulse`（10×3）、`respiratory-assessment#factors`（10×2）、`respiratory-assessment#patterns`（10×3）、`pulse-blood-pressure#bp-steps`（12×2）、`pulse-blood-pressure#bp-errors`（13×2）、`airway-clearance#suction-steps`（12×2）
- `395`：`heat-cold-therapy#local-effects`（10×3）
- `396`：`nutrition-assessment-diets#macronutrients`（3×5）、`nutrition-assessment-diets#micronutrients`（13×2）、`enteral-parenteral-nutrition#ng-insertion`（11×3）、`enteral-parenteral-nutrition#bolus-steps`（11×3）、`enteral-parenteral-nutrition#parenteral-nutrition`（10×3）、`nutrition-assessment-diets#composition`（10×3）
- `397`：`medication-administration-principles#dosage-forms`（10×3）、`medication-administration-principles#dose-calculation`（12×3）、`medication-administration-principles#abbreviations`（11×3、15×3）、`injections#comparison`（8×5）、`injections#im-steps`（10×2）
- `398`：`fluid-electrolytes#transport`（5×5）、`fluid-electrolytes#volume-deficit`（3×5）、`fluid-electrolytes#electrolytes`（7×6）、`abg#interpretation`（4×5）、`iv-therapy#tonicity`（3×5）、`iv-therapy#drip-rate`（11×3）
- `399`：`bowel-elimination#enema-numbers`（4×5）、`bowel-elimination#large-volume-steps`（10×2）、`urinary-elimination#female-steps`（10×2）

---

## 七、逐章判定摘要與收尾交辦

| 章號 | 判定 | 依據與後續動作 |
|---|---|---|
| **385**（Ch01） | **通過** | 結構、法規、精選、共讀、導讀合格 |
| **386**（Ch02） | **通過** | v2 鋪床台灣用語已正名、3 處補缺口合格；非阻擋統一「汙衣／溼度／壓力性損傷」與課本字樣 |
| **387**（Ch03） | **通過** | 結構、精選、共讀、微調與導讀合格 |
| **388**（Ch04） | **通過** | 結構、精選、跨科引用與導讀合格（#emr 交換時效留備查） |
| **389**（Ch05） | **退回** | 修 **R-389-1**（Neon：拆清沖洗用大瓶生理食鹽水 24h 與 CDC single-dose vial，補疾管署來源），重算摘要 |
| **390**（Ch06） | **通過** | 結構、調序、精選、`includeChildren: false` 防滲入與導讀合格 |
| **391**（Ch07） | **退回** | 修 **R-391-1**（Helium：處理 `109-1_FA_033` 錯配）、**R-391-2**（Helium：`105-1_FA_008` 補 `patient-unit` 或換題）；併建議補 `t-7314`「防髖外旋」，重算摘要 |
| **392**（Ch08） | **通過** | 結構、精選、共讀、補缺口與導讀合格；次要建議 `#rom-practice` 補「站在患側」 |
| **393**（Ch09） | **通過** | 結構、精選、共讀、補缺口與導讀合格 |
| **394**（Ch10） | **退回** | 修 **R-394-1**（Helium：`113-1_FA_026` 補化學調節連結或換題）、**R-394-2**（Neon：`body-temperature#measurement` L147 水銀體溫計禁售年更正為 2008／2011），重算摘要 |
| **395**（Ch11） | **退回** | 修 **R-395-1**（Helium＋Neon：`t-7357` 補 `sharedAt` 指回 `#cold-indications`／`#heat-indications` 並補頭部熱療機轉），重算摘要 |
| **396**（Ch12） | **通過** | 結構、精選、計算、補缺口與導讀合格 |
| **397**（Ch13） | **退回** | 修 **R-397-1**（`112-2_FA_018`）、**R-397-2**（`105-1_FA_021`、`112-3_FA_008`、`110-1_FA_021`）、**R-397-3**（`113-3_MS_021`、`106-1_MS_034`），併入第 71 節核源 `#storage`、`#high-alert-controlled`，重算摘要 |
| **398**（Ch14） | **通過** | 結構、精選、補缺口與導讀合格；非阻擋修 `#drip-rate` 20→21 滴、清 `fluid-electrolytes.md` L78 `（同上）`，`#equipment` 併入第 71 節核源 |
| **399**（Ch15） | **退回** | 修 **R-399-1**（Helium／Neon：`108-1_FA_033` 溫熱便盆補入正文或換題），`#colonic-irrigation` 跨頁差異併入第 71 節核源，重算摘要 |
| **400**（Ch16） | **通過** | 結構、精選、共讀與導讀合格 |
| **401**（Ch17） | **通過** | `#law` `includeChildren: true` 已驗證 `parts[]` 非空、`#nurse-stressors` 無滲入；`#patient-autonomy-act` 健保公告網址併入第 71 節核源 |
| **402**（Ch18） | **通過** | 結構、精選、共讀、補缺口與導讀合格 |

- **交程式線**：無阻擋問題。
- **交 Helium／Neon／A 複核**：10 項阻擋項結清並重算摘要複驗通過、以及第 71 節核源單結清後，再評估整科開放；26 檔 120 行（123 處）「課本／教科書」＋1 處「（同上）」與異體字統一建議另開知識庫清理單處理。
