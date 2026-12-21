# 逐行核源報告（Antigravity Neon high）

- 執行者：Antigravity Neon high
- 分支：`neon-source-check`（基於 `main`）
- 範圍：只核對四份 Helium 報告文末「逐行核源單」（含第 67 包「既有高風險抽核」6 行）共 16 行，加上交辦補列之 `nurse-staffing-policy.md#two-ratios`（`infection-control.md#reservoir-control` 已涵蓋於第 1 包逐行核源單，合計 **17 行**）；未讀整頁、未改動其他段落，亦未改動 `content/chapter-reading/`（摘要重算留交 A 處理）。
- 總結（17 行）：
  - **改正並附權威來源**：3 行（`infection-control.md#reservoir-control`、`schizophrenia.md#medical-violence`、`nurse-staffing-policy.md#two-ratios`）
  - **確認正確，補權威來源網址／精準條號並移除「待核對」**：12 行
  - **原句與來源皆完全正確，無須改動**：2 行（`medication-administration-principles.md#high-alert-controlled`、`schizophrenia.md#legal-responsibility`）
  - **仍留「待核對」註記**：僅 1 處（`infection-control.md#reservoir-control` 之「外用／沖洗用生理食鹽水 24 小時」疾管署公開直連條文——原《侵入性醫療感染管制作業基準》已停止展售，國考 `113-3_FA_003` 答案保留於主文；同句美國 CDC 單次劑量瓶網址已核對有效並拆清用途）。

## 受影響章號清單（供 A 重算摘要）

本次修改共涉及 9 篇知識頁、**12 個既有章節**的 `sourceDigest` 變動（均未直接改寫章節 JSON，供 A 審核重算與重新放行）：

### 已放行章（`approved`）— 2 章

| 章號 | 科目／檔案 | 目前版本 | 變動來源錨點 | 原 `sourceDigest` → 新 `sourceDigest` |
|---|---|---|---|---|
| **406** | `admin/406.json` | v2 (`approved`) | `nurse-staffing-policy#two-ratios` | `e2ceca736243...` → `3a961178e7ff...` |
| **410** | `admin/410.json` | v3 (`approved`) | `end-of-life-care#patient-autonomy-act`（經 `#law` `includeChildren: true`） | `23455944362a...` → `ea5e4f74bc7d...` |

### 已凍結審閱章（`review`）— 10 章

| 章號 | 科目／檔案 | 目前版本 | 變動來源錨點 | 原 `sourceDigest` → 新 `sourceDigest` |
|---|---|---|---|---|
| **389** | `fundamentals/389.json` | v3 (`review`) | `infection-control#reservoir-control` | `c890d5ac783a...` → `9aa4fe77dd27...` |
| **397** | `fundamentals/397.json` | v2 (`review`) | `medication-administration-principles#storage` | `97f9aea4eb92...` → `20785ad8669a...` |
| **398** | `fundamentals/398.json` | v2 (`review`) | `iv-therapy#equipment` | `13c43b988f40...` → `6a33fe304de4...` |
| **399** | `fundamentals/399.json` | v2 (`review`) | `bowel-elimination#colonic-irrigation` | `7b3a8426d751...` → `d63426ef94aa...` |
| **401** | `fundamentals/401.json` | v1 (`review`) | `end-of-life-care#patient-autonomy-act`（經 `#law` `includeChildren: true`） | `8e851df6e93e...` → `5332db11d088...` |
| **459** | `10_精神/459.json` | v2 (`review`) | `psychiatric-nursing-foundations#taiwan-system`、`#taiwan-policy` | `8bbf57d2da67...` → `8c346ea53e6b...` |
| **460** | `10_精神/460.json` | v2 (`review`) | `schizophrenia#voluntary-vs-involuntary` | `5c9a0339283b...` → `b3bc66aa2935...` |
| **461** | `10_精神/461.json` | v2 (`review`) | `schizophrenia#dsm5-classification` | `8b1cf1ccb936...` → `d8c4bfc9c760...` |
| **463** | `10_精神/463.json` | v2 (`review`) | `depressive-disorder#other-somatic-therapies` | `9ff548c492cc...` → `6ac59fe5940c...` |
| **471** | `10_精神/471.json` | v2 (`review`) | `schizophrenia#medical-violence` | `e3f665bfe91b...` → `441b40134e63...` |

> **備註（非本分支造成）**：檢測時發現 `admin/409.json` 與 `fundamentals/385.json` 亦有 `sourceDigest` 差異，經比對兩章均未引用本次修改之 9 篇知識頁，屬 `main` 既有未重算狀態，一併提示供 A 確認。

## 逐行核源結果（共 17 行）

| # | 頁 | 錨點 | 原句 | 結論 | 來源 |
|---|---|---|---|---|---|
| 1 | `content/knowledge/care/infection-control.md` | `#reservoir-control` | **無菌溶液開封管理**：開封時註記日期與時間；國考(113-3_FA_003)採 **24 小時內**用完或丟棄（不可放置長達 7 天）；現行美國 CDC 注射安全指引則建議不含防腐劑的單次劑量瓶(single-dose vial)開封穿刺後應**立即丟棄、不可留存**，臨床依各院感染管制規範執行 | **原並列寫法易混淆，已改正並拆清用途**：國考 `113-3_FA_003` 考的是**外用／沖洗用瓶裝無菌溶液**（生理食鹽水、蒸餾水，開封 24 小時內用完或丟棄、不可放 7 天、倒出不可倒回）；美國 CDC Injection Safety 規範的是**注射用單次劑量瓶**(single-dose vial)穿刺後立即丟棄，兩者適用對象不同，不可寫成同一品項之新舊對立。疾管署舊版《侵入性醫療感染管制作業基準》已停止展售、官網無 24 小時單一公開條文直連，故 24 小時保留國考題號並標「待核對：疾管署現行公開指引直連網址」；CDC 網址確認有效對應單次劑量瓶條文 | 國考 `113-3_FA_003`；[CDC Clinical Safety: Injection Safety](https://www.cdc.gov/injection-safety/hcp/clinical-safety/index.html) |
| 2 | `content/knowledge/procedure/medication-administration-principles.md` | `#storage` | 開封後：分裝口服藥與外用藥膏最多 **6 個月**（原鋁箔排裝依外盒效期）；**眼藥水、眼藥膏最多 1 個月（28–30 天）**；口服糖漿當次療程未用完即丟棄（至多 1 個月），抗生素泡製懸液依仿單（多為 7–14 天） | **內容基本正確，微調對齊食藥署原文並補具體網址**：對照食藥署《藥物食品安全週報》第 988 期與本署新聞稿，口服錠劑／膠囊開封或調劑日起 6 個月、外用藥膏室溫至多 6 個月且不建議分裝、眼用藥開封 1 個月丟棄、糖漿室溫保存且當次療程未用完即丟棄（移除食藥署未明寫之「至多 1 個月」）、粉泡藥水依包裝／仿單 | [衛福部食藥署《藥物食品安全週報》第 988 期](https://www.fda.gov.tw/TC/PublishOtherEpaperContent.aspx?id=1523&tid=4860)、[食藥署新聞稿](https://www.fda.gov.tw/tc/newsContent.aspx?cid=4&id=t601511) |
| 3 | `content/knowledge/procedure/medication-administration-principles.md` | `#storage` | **栓劑**、油質藥物、**疫苗**、**開封後的肝素**（國考 105-1_FA_020 考點；實務依仿單，未開封室溫 20–25 ℃ 且不可冷凍，單劑量瓶開封即棄、多劑量瓶開封後 28 天內用畢）、**稀釋後**的藥物 | **正確，補上 FDA 核准肝素仿單網址與 USP `<797>` 說明**：DailyMed Heparin Sodium Injection 仿單明定貯存於 20–25 ℃（USP 控制室溫）、不可冷凍，不含防腐劑單劑量瓶「Discard unused portion」；含 benzyl alcohol 防腐劑多劑量瓶依 USP `<797>` 穿刺後預設 28 天用畢。保留國考 `105-1_FA_020` 考點 | 國考 `105-1_FA_020`；[DailyMed: Heparin Sodium Injection](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=56dc3074-f1c5-45a3-b923-f1d14858e06d)（併參 USP `<797>`） |
| 4 | `content/knowledge/procedure/medication-administration-principles.md` | `#high-alert-controlled` | 院內移轉發藥人與領藥人都簽名，簿冊、單據及專用處方箋均應保存 **5 年**（第 32 條） | **完全正確，無須修改**：核對全國法規資料庫《管制藥品管理條例》（106-06-14 修正現行條文）第 28 條（每日收支、銷燬、減損、結存簿冊）與第 32 條（簿冊、單據及管制藥品專用處方箋均應保存 5 年），條號、年限與網址均相符 | [全國法規資料庫《管制藥品管理條例》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0030010) |
| 5 | `content/knowledge/procedure/iv-therapy.md` | `#equipment` | 現行實證依敷料區分：**紗布每 48 小時**更換，**透明半透膜至少每 7 天**更換，**潮濕、鬆脫、髒汙或破損時立即更換** | **正確，補上 INS 2024 9th ed. 與台灣疾管署網址**：INS 2024 第 9 版與台灣疾管署導管相關感染預防指引規定一致（無菌紗布每 2 天／48 小時更換、透明半透膜至少每 7 天更換，潮濕鬆脫髒汙破損立即更換），兩者無差異 | [INS Infusion Therapy Standards of Practice 9th ed. 2024 (PubMed 38211609)](https://pubmed.ncbi.nlm.nih.gov/38211609/)、[衛福部疾管署組合式照護資源](https://www.cdc.gov.tw/Category/MPage/K20wqCzSTz_eSz3Yyk0m9w) |
| 6 | `content/knowledge/care/end-of-life-care.md` | `#patient-autonomy-act` | **健保給付**：113 年 7 月起納入住院特定對象終身 1 次 3,000 點，**114 年 5 月 1 日**起擴大至**醫院門診與基層診所** | **正確，補具體新聞稿網址並補齊漏列對象**：核對衛福部健保署 114-04-30 新聞稿，113 年 7 月 1 日起住院特定對象終身一次 3,000 點，114 年 5 月 1 日起擴大至醫院門診與基層診所；補齊原句漏列之「符合安寧療護收案條件者」及「地區醫院全人全社區照護計畫」全稱 | [衛福部健保署新聞稿：強化自主醫療決策 健保擴大預立醫療照護諮商給付](https://www.mohw.gov.tw/cp-16-82352-1.html) |
| 7 | `content/knowledge/procedure/bowel-elimination.md` | `#colonic-irrigation` | **乙狀結腸造口灌洗**：一種寫法為清水約 41 ℃、高度 45–60 cm、約 10 分鐘內灌完；`[[colorectal-cancer#irrigation]]` 整理的是溫開水約 37–38 ℃、灌洗袋約與肩同高，兩處數字不同，作答看題目情境 | **已依權威臨床衛教統一主軸並附來源**：國際造口護理指引與醫學中心衛教（MSKCC、中國醫大附醫等）一致建議使用**微溫水（近體溫約 37–38 ℃，忌過冷引起腸痙攣或過熱燙傷黏膜）**、灌洗袋底**與肩同高（約離造口 45 cm）**，與 `colorectal-cancer#irrigation` 一致；原「41 ℃、45–60 cm」改註為部分傳統基護考題寫法，避免混淆且不誤刪考點 | [MSKCC: Irrigating Your Sigmoid or Descending Colostomy](https://www.mskcc.org/cancer-care/patient-education/colostomy-irrigation-instructions-sigmoid-descending-colostomy)、[中國醫大附醫衛教](https://www.cmuh.cmu.edu.tw/HealthEdus/Detail_EN?no=6847) |
| 8 | `content/knowledge/care/psychiatric-nursing-foundations.md` | `#taiwan-system` | 發展脈絡：早期以收容隔離為主，民國 75 年度起推動**精神醫療網**，依區域劃分並指定各區核心醫院協調精神醫療與防治工作（待核對：衛福部原專頁網址） | **正確，補衛福部所屬核心醫院官方專頁網址、7 大分區並移除「待核對」**：核對衛福部桃園療養院、嘉南療養院轉載之精神醫療網區域輔導計畫說明，確自民國 75 年度起推動並指定核心醫院，現行劃分為 7 大區域（台北、新北、北、中、南、高屏、東區） | [衛福部桃園療養院北區精神醫療網簡介](https://www.typc.mohw.gov.tw/?aid=52&pid=88&iid=1)、[衛福部嘉南療養院本網沿革](https://www.cnpc.mohw.gov.tw/?aid=60&pid=53) |
| 9 | `content/knowledge/care/psychiatric-nursing-foundations.md` | `#taiwan-policy` | **強化社會安全網第二期計畫（110–114 年）**：聚焦前端預防與社區支持，規劃全國布建**社區心理衛生中心 71 處**、精神障礙者協作模式服務據點 49 處、司法精神病房，並擴增心衛社工與關懷訪視人力（待核對：行政院核定本直連網址） | **數字完全正確，補行政院直連網址並補記已銜接「社安網計畫 2.0」**：核對行政院重要政策專頁，第二期計畫（110–114 年）確為社區心理衛生中心 71 處、協作模式據點 49 處、司法精神病房 6 處及司法精神醫院 1 處；115–119 年已銜接推動「強化社會安全網計畫 2.0」，預計至 119 年累計布建社區心理衛生中心 101 處，移除「待核對」 | [行政院重要政策：強化社會安全網第二期計畫](https://www.ey.gov.tw/Page/5A8A0CB5B41DA11E/9be4fd7e-3ee5-48d9-b1fa-50c6973e0e98)、[行政院重要政策：強化社會安全網計畫 2.0](https://www.ey.gov.tw/Page/5A8A0CB5B41DA11E/22d17374-5fc6-4d58-ac94-7a1099fd8eb3) |
| 10 | `content/knowledge/disease/schizophrenia.md` | `#dsm5-classification` | **取消整體功能評估量表**(GAF)，改建議以世界衛生組織失能評估表(WHODAS 2.0)等方式評估功能，並加入**層面**(dimensional)概念（待核對：APA DSM-5 官網更新說明網址） | **正確，補 APA 官網直連網址並移除「待核對」**：核對 APA DSM-5-TR Online Assessment Measures 專頁，DSM-5／DSM-5-TR 取消多軸與 GAF，於 Section III 收錄跨診斷層面評估與 WHODAS 2.0 作為功能失能評估工具 | [APA DSM-5-TR Online Assessment Measures](https://www.psychiatry.org/psychiatrists/practice/dsm/educational-resources/assessment-measures) |
| 11 | `content/knowledge/disease/schizophrenia.md` | `#voluntary-vs-involuntary` | 自願住院與非自願（強制）住院比較表 | **正確，已逐項補上 111 年全文修正《精神衛生法》精準條號**：本法未另立「自願住院」專條，一般全日住院見第 20 條、病情穩定或康復應協助出院不得無故留置見第 33 條、緊急安置中同意全日住院應即停止緊急安置見第 60 條、隱私與通訊會客權見第 40 條；強制住院見第 59、60、62、63、64、66、67、71 條（第五章於 115 年 8 月 1 日施行） | [全國法規資料庫《精神衛生法》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020030) |
| 12 | `content/knowledge/disease/schizophrenia.md` | `#legal-responsibility` | 刑法第 19 條責任能力與民法第 14 條／第 15-1 條監護與輔助宣告 | **完全正確，無須修改**：核對全國法規資料庫《中華民國刑法》第 19 條（115-11-20 修正版條文無變動）與《民法》第 14 條、第 15-1 條（115-08-17 修正版條文無變動），原文與原句及網址皆完全相符 | [全國法規資料庫《中華民國刑法》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=C0000001)、[《民法》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0000001) |
| 13 | `content/knowledge/disease/depressive-disorder.md` | `#other-somatic-therapies` | **睡眠剝削治療法**：短期全夜或後半夜限制睡眠以短暫改變節律與情緒狀態｜輔助或短期改善重鬱情緒，恢復正常睡眠後症狀易復發，需搭配後續治療（待核對：權威臨床指引網址） | **正確，補 CANMAT 2023 指引網址、第三線定位與雙相轉躁風險並移除「待核對」**：CANMAT 2023 成人重鬱症臨床指引更新（2024 刊出）將睡眠剝削列為第三線輔助選項，具快速短暫抗鬱效果、恢復睡眠後易復發，並警示易誘發雙相轉躁 | [CANMAT 2023 MDD Guidelines (PubMed 38711351)](https://pubmed.ncbi.nlm.nih.gov/38711351/) |
| 14 | `content/knowledge/disease/depressive-disorder.md` | `#other-somatic-therapies` | **快速安神法（快速鎮靜）**：針對急性激躁或嚴重暴力風險者，依醫囑給予短效抗精神病藥或苯二氮平類針劑快速降溫｜須密切監測生命徵象、血壓、呼吸道與錐體外徑副作用（待核對：權威臨床指引網址） | **正確，補 NICE NG10 指引直連網址與監測頻率並移除「待核對」**：NICE NG10（Rapid tranquillisation 1.4.37–1.4.43 等）建議無法口服且須緊急鎮靜時採 IM lorazepam 或 haloperidol 併用 promethazine，給藥後至少每小時（高風險或鎮靜狀態至少每 15 分鐘）監測脈搏、血壓、呼吸、體溫、意識程度與副作用 | [NICE NG10: Rapid tranquillisation](https://www.nice.org.uk/guidance/ng10/chapter/Recommendations#rapid-tranquillisation-2) |
| 15 | `content/knowledge/disease/depressive-disorder.md` | `#other-somatic-therapies` | rTMS、VNS（纏繞左側迷走神經）、DBS | **連結有效（HTTP 200）且與 NIMH 專頁一致，微調 DBS 補註試驗性定位**：rTMS（FDA 核准用於難治型憂鬱症等）、VNS（植入皮下、刺激左側迷走神經，用於癲癇與難治型憂鬱症）與 NIMH 完全相符；DBS 在 NIMH 專頁列為試驗性療法，僅用於多重標準治療無效之重度強迫症或憂鬱症，已於該格補註 | [NIMH Brain Stimulation Therapies](https://www.nimh.nih.gov/health/topics/brain-stimulation-therapies/brain-stimulation-therapies) |
| 16 | `content/knowledge/disease/schizophrenia.md` | `#medical-violence` | 依 2026 年 9 月 23 日總統令修正公布之《醫療法》第 24 條與第 106 條……（含第 24 條「致生危害醫療安全或其設施」、執業人員，及第 106 條罰責摘要「待核對現行全文細節」） | **多處漏列或與全國法規資料庫原文不符，已逐項改正並移除「待核對」**：① 公布與施行日：115 年 9 月 23 日總統華總一義字第 11500093311 號令修正公布，依第 123 條自公布日施行（115 年 9 月 25 日生效）；② 第 24 條第 2 項已**刪除舊法「致生危害醫療安全或其設施」**要件；警察到場排除制止與移送偵辦屬**第 4 項**；新增**第 5 項**中央主管機關通報公告義務；第 3 項保護對象為「**所屬人員**」；③ 第 106 條第 1 項 5–25 萬元、第 2 項機構未採必要措施 3–15 萬元均符；第 3 項補「**、拘役，得併科新臺幣 30 萬元以下罰金**」；第 4 項對象改正為「**醫事人員、緊急醫療救護人員或其他相關人員**」（原誤寫為醫療機構所屬人員）並補「**或其他非法之方法**」及「**得併科新臺幣 30 萬元以下罰金**」；第 5 項公然侮辱補「**得併科新臺幣 20 萬元以下罰金**」；第 6 項致死無期或 10 年以上、致重傷 5–12 年相符 | [全國法規資料庫《醫療法》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020021)（[第 24 條](https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=L0020021&flno=24)、[第 106 條](https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=L0020021&flno=106)、[第 123 條](https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=L0020021&flno=123)） |
| 17 | `content/knowledge/admin/nurse-staffing-policy.md` | `#two-ratios` | 補正期限（新聞報導為 90 日）待核對；另依醫療法第 102-1 條處罰（見下） | **已核對條文原文確認為 90 日內補正，改為確定寫法並附雙官方網址**：全國法規資料庫《醫療機構設置標準》第 12-1 條（民國 115 年 12 月 11 日修正發布）第 3 項明定「醫院因護產人員離職、育嬰或其他原因異動，致不符前二項護病比規定者，應自事實發生之日起**九十日內補正**；屆期未補正者，依本法第一百零二條、第一百零二條之一規定處理。但因突發事故或其他不可抗力事件致不符合護病比者，不在此限」。同步於左欄註記 2019 年舊制 30 日已於 2026-12-11 修正統一調整為 90 日，避免同列新舊矛盾 | [全國法規資料庫《醫療機構設置標準》第 12-1 條](https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=L0020025&flno=12-1)、[衛福部公告新聞稿](https://www.mohw.gov.tw/cp-16-88751-1.html) |

## 驗收命令結果

- `node scripts/build-knowledge.mjs`：通過（434 篇、6322 個知識點、4654 條連結、62 個嵌入、3209 個考題欄位、162/162 章涵蓋、9210 題一致）
- `python3 scripts/normalize-punctuation.py`（9 篇修改檔 dry-run）：本次修改行 **0 變動**（唯一檢出為既有未改動之 `schizophrenia.md:446` DOI 網址括號）
- `python3 scripts/source-scan.py`：`{'無重疊': 434}`（本機無 `相關資源/` 匯出檔，僅檢查形似字元）
- 未改動任何 `content/chapter-reading/` 檔案（含 `approved.json` 與行政 `403～410`），摘要重算留交 A 處理
