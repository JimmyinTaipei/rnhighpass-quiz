# 社區與產科逐行核源報告（37 行）

- 執行者：Antigravity Neon high
- 分支：`neon-source-check-comm-ob`（基於 `main`）
- 核對範圍：僅核對下列 4 份報告之「逐行核源單」共 **37 行**（社區 24 行、產科 13 行），不讀整頁、不改其他內容、不修改 `content/chapter-reading/` 與 `approved.json`
  - `docs/specs/reports/report-helium-comm-472-479.md`（12 行）
  - `docs/specs/reports/report-helium-comm-480-486.md`（12 行）
  - `docs/specs/reports/report-helium-ob-428-434.md`（4 行）
  - `docs/specs/reports/report-helium-ob-435-440.md`（9 行）
- 核對摘要：
  - **正確（補來源網址／微調條文日期細節）**：33 行
  - **原句與來源皆已正確（不改正文）**：2 行（社區 #7 B、C 肝篩檢；社區 #20 國民體適能檢測實施辦法）
  - **補漏／更新現行新制**：2 行（社區 #6 補 2026 年起公費胃癌幽門桿菌糞便抗原篩檢；社區 #8 更新行政院 115-12-16 發布定自 116-01-01 施行令）
  - **保留「待核對」（主文保留國考答案／古典文獻）**：2 行（社區 #3 台灣護理學會未公開同名獨立業務標準免費手冊；產科 #3 傳統 24 小時尿液雌三醇 ≥ 12 mg/24 h 切點已非現行指引標準，僅就驟降 ≥ 50% 補 PubMed 古典研究）

---

## 一、社區衛生護理（24 行）

| # | 頁 | 錨點 | 原句 | 結論 | 來源 |
|---:|---|---|---|---|---|
| 1 | `content/knowledge/care/maternal-child-health.md` | `#rare-disease-prevention` | 盛行率標準：依中央主管機關公告，為疾病盛行率在**萬分之一以下**（待核對：衛福部公告標準原函直連網址） | **正確，補來源網址並移除「待核對」**（《罕見疾病防治及藥物法》第 3 條授權中央主管機關公告基準；國健署官方專頁明載盛行率基準為萬分之一以下） | [《罕見疾病防治及藥物法》第 3 條](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0030003)；[衛福部國健署〈什麼是罕見疾病？〉](https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4984&pid=19242) |
| 2 | `content/knowledge/care/maternal-child-health.md` | `#rare-disease-prevention` | 防治範圍：涵蓋罕見疾病藥物之專案供應、罕病醫療費用與維持生命所需特殊營養食品補助，以及國際醫療合作、防治宣導與研究發展 | **正確，依現行條文補齊項目與條號**（補列第 1、33 條涵蓋之預防、篩檢、支持性與緩和性照護及居家醫療照護器材補助） | [《罕見疾病防治及藥物法》第 1、33 條](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0030003) |
| 3 | `content/knowledge/care/community-nursing-process.md` | `#standards` | 參考台灣護理學會社區衛生護理專業規範與公共衛生護理實務標準架構（待核對官方最新手冊直連網址） | **查無台灣護理學會同名公開手冊直連，保留「待核對」並保留主文國考架構**（台灣護理學會網站現行以「社區衛生護理師認證辦法」與核心實務能力規範；主文兩大構面源自 ANA 公共衛生護理實務範疇與標準，改以註明出處脈絡並附台灣護理學會官網） | [台灣護理學會](https://www.twna.org.tw/)（ANA *Public Health Nursing: Scope and Standards of Practice* 架構；官方業務標準手冊直連待核對） |
| 4 | `content/knowledge/care/health-administration-system.md` | `#reorganization-2026` | 衛生福利部組織法 **2026-09-30 修正公布**（第 2、5、8 條），**施行日期由行政院以命令定**；截至 2026-10 未見施行命令 | **正確，更新核對時點並補來源網址**（115-08-25 三讀、115-09-30 華總一義字第 11500094191 號令公布；截至 2026-12 全國法規資料庫沿革仍顯示「最後生效日期：未定」，行政院尚未發布施行令） | [《衛生福利部組織法》第 2、5、8 條](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0000055) |
| 5 | `content/knowledge/care/national-health-insurance.md` | `#premium-calc` | **2021 年起一般費率 5.17%、補充保費 2.11%**，2026 年仍維持 | **正確，補官方直連並替換 frontmatter 二手網站連結**（Workstem 已移除；確認 2021-01-01 起調整且 2026–2027 年均維持一般費率 5.17%、補充保險費率 2.11%） | [衛福部費率公告](https://www.mohw.gov.tw/cp-4624-57420-1.html)；[衛福部全民健康保險會](https://dep.mohw.gov.tw/NHIC/cp-4039-76744-116.html) |
| 6 | `content/knowledge/care/national-health-insurance.md` | `#preventive-services` | 2025 年起：乳房攝影 **40–74 歲**每 2 年；糞便潛血 **45–74 歲**每 2 年；子宮頸抹片 **25–29 歲每 3 年**、**HPV 檢測 35、45、65 歲**各 1 次 | **原五癌擴大條件正確，補來源網址並增補 2026 年胃癌公費篩檢新制**（115 年起國健署正式新增第 6 項「胃癌篩檢（胃幽門螺旋桿菌糞便抗原）」，45–74 歲終身 1 次；表頭更新為截至 2026-12） | [國健署 114 年擴大癌篩公告](https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4809&pid=18712)；[國健署胃癌防治專區](https://www.hpa.gov.tw/Pages/List.aspx?nodeid=5006) |
| 7 | `content/knowledge/care/national-health-insurance.md` | `#preventive-services` | 2025-08-01 起 B、C 型肝炎篩檢全面擴大為**民國 75 年（含）以前出生至 79 歲**終身 1 次，不再區分原住民 | **正確，原網址有效（HTTP 200），不改正文** | [國健署〈民國 75 年以前出生民眾終身一次 B、C 肝篩檢〉](https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4878&pid=19609) |
| 8 | `content/knowledge/care/maternal-child-health.md` | `#overview` | 115 年 12 月 2 日總統令（華總一義字第 11500119061 號）公布修法，更名「育兒留職停薪」並放寬至子女**滿 9 歲前（8 歲以下）**，最長仍為 2 年 | **條文正確，更新行政院施行令狀態**（行政院已於 **115 年 12 月 16 日**以院臺勞字第 1151033284 號令發布定自 **116 年 1 月 1 日**施行，取代原「施行日期由行政院定之（勞動部規劃…）」敘述） | [《性別平等工作法》第 16、40 條](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0030014)；[臺北市法規查詢系統 FL015149](https://laws.gov.taipei/Law/LawSearch/LawInformation/FL015149)；[勞動部新制 Q&A](https://www.mol.gov.tw/1607/28162/28166/90735/100097/post) |
| 9 | `content/knowledge/care/maternal-child-health.md` | `#oral-health` | 一般兒童公費塗氟自 **115 年 9 月 1 日**起由未滿 6 歲放寬至**入國小當年度 8 月 31 日止**，每半年 1 次 | **正確，補衛福部官方注意事項直連文件網址**（取代原衛福部首頁連結） | [衛福部《醫事服務機構辦理口腔預防保健服務注意事項》](https://www.mohw.gov.tw/dl-100667-d8085d50-2cd4-4692-9dbe-fa2d6c42482e.html) |
| 10 | `content/knowledge/care/pediatric-nursing-foundations.md` | `#policy` | 國健署未滿 7 歲**兒童預防保健服務共 7 次**；自 **2024 年 7 月 1 日**起全面新增 **6 次兒童發展篩檢服務** | **正確，補國健署專頁直連網址**（取代原國健署首頁連結；6 個年齡階段與四大發展面向皆吻合） | [衛福部國健署兒童發展篩檢服務方案](https://www.hpa.gov.tw/Pages/List.aspx?nodeid=4824) |
| 11 | `content/knowledge/disease/pediatric-endocrine.md` | `#newborn-screening` | 台灣公費篩檢：2019-10 起 **21 項**；**2026-07-01 起 22 項**，新增**脊髓性肌肉萎縮症(SMA)**，並改為全額公費 | **正確，原新聞稿網址有效（HTTP 200），補「檢驗費全額公費補助 750 元」與連結格式**（2026-07-01 如期上路，民眾僅負擔院所採檢與運送行政費） | [衛福部國健署新聞稿](https://www.mohw.gov.tw/cp-16-87007-1.html)；[國健署專頁](https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=5020&pid=20161) |
| 12 | `content/knowledge/care/older-adult-chronic-disease.md` | `#policy` | **獨居老人的界定**：前提為年滿 **65 歲以上**且非住全日型機構；同住者無照顧能力視同獨居 | **正確，補衛福部／行政院／臺北市政府社會局官方直連網址**（社家署官網未設單獨界定專頁，以衛福部與行政院擴大推動獨居老人關懷專頁及臺北市社會局列冊界定專頁為出處） | [衛福部擴大推動獨居老人關懷](https://www.mohw.gov.tw/cp-7173-83786-1.html)；[行政院擴大推動獨居老人服務](https://www.ey.gov.tw/Page/5A8A0CB5B41DA11E/5dac7676-4dcc-4ff2-8340-01df3bbc0044)；[臺北市政府社會局](https://dosw.gov.taipei/cp.aspx?n=E15926774D45D8A6) |
| 13 | `content/knowledge/care/school-health.md` | `#framework-21c` | 美國學校護理師協會(NASN)提出之「21 世紀學校護理實務框架」（Framework for 21st Century School Nursing Practice；2024 年更新稱 School Nursing Practice Framework…待核對：NASN 官方最新框架專頁直連網址） | **正確，補 NASN 2024 官方發布直連並移除「待核對」**（五大原則：Care Coordination、Leadership、Quality Improvement、Community/Public Health 及底層 Standards of Practice 均正確） | [NASN 2024 官方發布](https://www.nasn.org/blogs/nasn-inc/2024/04/26/nasn-releases-updated-framework) |
| 14 | `content/knowledge/care/occupational-health-nursing.md` | `#definition` | 依國際勞工組織與世界衛生組織聯合職業衛生委員會（Joint ILO/WHO Committee on Occupational Health，1950 年提出、1995 年第 12 屆會議修訂擴充；待核對：ILO／WHO 官方文件直連網址） | **正確，補 PubMed ILO 聯合定義文獻直連並移除「待核對」**（1950 年第 1 屆提出、1995 年 11 月日內瓦第 12 屆會議修訂擴充，四大核心目標與「使工作適應勞工」均正確） | [Coppée GH (ILO), *Med Lav* 2001 (PubMed)](https://pubmed.ncbi.nlm.nih.gov/11428252/) |
| 15 | `content/knowledge/care/environmental-food-hygiene.md` | `#climate-community` | 國健署與氣象署合作之「樂活氣象 APP－健康氣象服務」，以黃燈注意、橘燈警戒、紅燈危險、紫燈高危險四級提示熱傷害風險 | **正確，原國健署專區有效，加補衛福部樂活氣象官方新聞稿直連**（四級燈號與 6 大高風險族群皆吻合） | [衛福部國健署預防熱傷害衛教專區](https://www.hpa.gov.tw/Pages/List.aspx?nodeid=440)；[衛福部樂活氣象公告](https://www.mohw.gov.tw/cp-5270-70596-1.html) |
| 16 | `content/knowledge/care/environmental-food-hygiene.md` | `#healthcare-mitigation` | 依世界衛生組織 2023 年《建立氣候韌性與低碳醫療系統運作架構》（待核對 WHO 官方專頁直連網址；全球醫療照護淨溫室氣體排放約占 4.6%） | **正確，補 WHO 2023 官方出版專頁直連並移除「待核對」**（註明 4.6% 數據引述 Lancet Countdown 與 WHO 報告） | [WHO 2023 *Operational framework for building climate resilient and low carbon health systems*](https://www.who.int/publications/i/item/9789240081888) |
| 17 | `content/knowledge/care/environmental-food-hygiene.md` | `#food` | 台灣自 **2018 年 7 月 1 日**起全面禁止食品使用不完全氫化油（衛福部食藥署《食用氫化油之使用限制》） | **正確，補衛福部食藥署正式公告直連與食安法第 22 條法規直連**（105-04-22 發布、107-07-01 施行；另核對同段食安法第 22 條標示項目與食安五環敘述均正確） | [衛福部食藥署《食用氫化油之使用限制》公告](https://www.mohw.gov.tw/fp-16-42768-1.html)；[《食品安全衛生管理法》第 22 條](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0040001) |
| 18 | `content/knowledge/care/environmental-food-hygiene.md` | `#air-quality-index` | 環境部自 **2025-01-01 起同步下修 AQI 對應 PM2.5（24 小時平均）濃度門檻**：良好 0.0–12.4、普通 12.5–30.4、橘 30.5–50.4、紅 50.5–125.4 | **正確，補環境部空氣品質指標對照表直連網址**（逐級核對 0.0–12.4、12.5–30.4、30.5–50.4、50.5–125.4、125.5–225.4、≥ 225.5 μg/m³ 全數一致） | [環境部空氣品質指標對照表](https://air.moenv.gov.tw/envtopics/AirQuality_1.aspx) |
| 19 | `content/knowledge/care/school-health.md` | `#administration` | 第 6 條協助備置**生理用品**、推動**月經教育**（2026-09-23 新增）；第 16–17 條新增**心理健康教育**；第 24 條全面禁菸、電子煙及新型態菸品 | **正確，補充「自公布日施行」**（全國法規資料庫核對 115-09-23 修正公布第 6、16、17、19、24 條條文與第 29 條自公布日施行，已生效） | [《學校衛生法》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=H0020050) |
| 20 | `content/knowledge/care/school-health.md` | `#fitness` | 《國民體適能檢測實施辦法》（2023-11-20 修正、2024-08-01 施行新制，2026-05-21 修正全文 10 條並納入科技檢測） | **正確，原句與法規直連皆完整無誤，不改正文**（核對 115-05-21 修正全文 10 條、第 2 條科技檢測、第 3 條仰臥捲腹／跑走或漸速耐力折返跑、第 4 條國小 800 公尺／國中以上男 1,600 公尺女 800 公尺與 20 公尺折返跑） | [《國民體適能檢測實施辦法》](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=H0120013) |
| 21 | `content/knowledge/care/occupational-health-nursing.md` | `#health-exam` | **2028-01-01 起**（勞工健康保護規則第 17 條）：**60 歲以上每年**、**40–59 歲每 2 年**、**未滿 40 歲每 3 年** | **正確，補 2026-06-26 修正日期、第 29 條施行日與全國法規資料庫直連**（115-06-26 修正發布，第 29 條明定第 17、18、20、21 條自 117-01-01 施行） | [《勞工健康保護規則》第 17、29 條](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0060022) |
| 22 | `content/knowledge/care/long-term-care-services.md` | `#ltc-3` | 長照 3.0 期間 **2026–2035**；行政院 **2025-12-31 核定**；2026-01-01 起納入全年齡失智與急性後期整合照護對象 | **正確，補給付辦法第 2、22 條法規直連與衛福部長照專區直連**（114-06-19 衛部顧字第 1141961114 號令修正，第 22 條明定第 2 條第 1 項第 3、4 款自 115-01-01 施行） | [《長期照顧服務申請及給付辦法》第 2、22 條](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0070059)；[衛福部長照專區](https://1966.gov.tw/LTC/cp-6572-85008-207.html) |
| 23 | `content/knowledge/care/home-care-discharge-planning.md` | `#home-nursing` | 醫師訪視：**至少每 3 個月 1 次，每 2 個月申報 1 次為限**（健保支付標準 `05307C`） | **正確，補健保支付標準代碼表與健保署居家醫療照護整合計畫直連 PDF**（核對 `05307C` 為醫師訪視費；整合計畫護理人員每月上限 100 人次、單純安寧居家護理上限 45 人次均吻合） | [衛福部健保支付標準代碼表](https://twcore.mohw.gov.tw/ig/twcore/CodeSystem-medical-service-payment-tw.html)；[健保署居家醫療照護整合計畫 PDF](https://www.nhi.gov.tw/ch/dl-44075-002e1d64ae654114a3e67ae61d8d10ed-1.pdf) |
| 24 | `content/knowledge/care/notifiable-diseases.md` | `#categories` | COVID-19 於 2023 年 5 月降為第四類，**2024 年 9 月起**更名「新冠併發重症」並改為 **1 週內**通報 | **正確，補新冠併發重症專頁直連並註明 2026-04-02 新增立百病毒感染症**（即時核對疾管署現行一至五類傳染病清單，表內全數一致） | [疾管署法定傳染病清單](https://www.cdc.gov.tw/Disease/Index)；[疾管署新冠併發重症專頁](https://www.cdc.gov.tw/Disease/SubIndex/N6XvFa1YP9CXYdB0kNSA9A) |

---

## 二、產科護理（13 行）

| # | 頁 | 錨點 | 原句 | 結論 | 來源 |
|---:|---|---|---|---|---|
| 1 | `content/knowledge/care/vital-statistics.md` | `#infant-causes` | 臺灣嬰兒（未滿 1 歲）死亡主要原因常見前幾類如下（確切年度占比、人數與排序異動待核對衛福部統計處最新死因統計年報「嬰兒主要死亡原因」） | **排序正確，補衛福部統計處歷年死因統計專頁直連並移除「待核對」**（核對 113–114 年統計：源於周產期特定病況居首、先天性畸形變形與染色體異常居次，其後為事故傷害、SIDS／心臟疾病等） | [衛福部統計處歷年死因統計](https://dep.mohw.gov.tw/dos/lp-5069-113.html) |
| 2 | `content/knowledge/care/vital-statistics.md` | `#infant-causes` | 衛福部近年針對 6 歲以下兒童死亡原因進行回溯分析，並宣導安全睡眠環境（仰睡、不用枕、不鬆軟、不同床、不悶熱）以降低可預防之嬰兒死亡風險 | **正確，補國健署安全睡眠宣導直連並移除「待核對」**（五守則為不趴睡〔仰睡〕、不用枕、不鬆軟、不同床、不悶熱） | [衛福部國健署嬰兒安全睡眠宣導](https://www.hpa.gov.tw/Pages/Detail.aspx?nodeid=4878&pid=19020) |
| 3 | `content/knowledge/lab/prenatal-assessment.md` | `#estriol` | 傳統判讀：隨妊娠週數增加而上升，若短期內大幅下降可能提示胎盤功能不良（具體絕對切點如 ≥ 12 mg/24 h 與降幅百分比待核對） | **部分核實、絕對切點保留「待核對」**（古典產科研究證實連續測定**驟降 ≥ 50%** 提示胎盤功能不良與胎兒窘迫；絕對值如 ≥ 12 mg/24 h 隨孕週變動且現行 ACOG 等指引已淘汰此法，故保留說明並標待核對） | [PubMed 古典研究 (PMID 841387)](https://pubmed.ncbi.nlm.nih.gov/841387/) |
| 4 | `content/knowledge/physiology/maternal-adaptation.md` | `#other-systems` | 妊娠期 GFR 增加約 50%，但腎小管對葡萄糖的再吸收速率不變 → 糖分腎閾值降低，易出現尿糖；同時血液 BUN、肌酸酐因過濾清除增加與稀釋而偏低（待核對：BUN、肌酸酐具體孕期參考值） | **正確，補妊娠腎臟生理綜述與 2025 前瞻研究直連及孕期肌酸酐參考值，移除「待核對」**（GFR +50%、生理性尿糖、BUN 與 Cr 下降皆吻合；健康孕婦第一至三孕期 Cr 參考值約 0.38–0.75 mg/dL） | [Cheung & Lafayette (PMC4089195)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4089195/)；[AKID UK 2025 (PMID 40235627)](https://pubmed.ncbi.nlm.nih.gov/40235627/) |
| 5 | `content/knowledge/disease/high-risk-pregnancy.md` | `#risk-factors` | 胎兒生長遲滯(FGR／IUGR)：超音波預估胎兒體重低於同妊娠週數**第 10 百分位**（待核對） | **正確，補 ACOG PB No. 227 來源並補列「或腹圍(AC)」，移除「待核對」**（ACOG 定義為 EFW 或 AC 低於同妊娠週數第 10 百分位） | [ACOG Practice Bulletin No. 227 (PMID 33481528)](https://pubmed.ncbi.nlm.nih.gov/33481528/) |
| 6 | `content/knowledge/care/newborn-assessment.md` | `#apgar` | 出生後 1 分鐘與 5 分鐘評估；5 分鐘 < 7 分時每 5 分鐘再評直到 20 分鐘；7–10 分正常、4–6 分中度抑制、0–3 分重度抑制 | **正確，補 AAP/ACOG Committee Opinion No. 644 與 2025 AHA/AAP 新生兒復甦指引直連**（確認 5 分鐘 < 7 分每 5 分鐘續評至 20 分鐘，且不以 Apgar 決定是否啟動復甦） | [AAP/ACOG Committee Opinion No. 644 (PMID 26416932)](https://pubmed.ncbi.nlm.nih.gov/26416932/)；[2025 AHA/AAP 新生兒復甦指引 (PMID 41122887)](https://pubmed.ncbi.nlm.nih.gov/41122887/) |
| 7 | `content/knowledge/care/newborn-care.md` | `#screening` | 台灣先天代謝異常篩檢 2026-07-01 起 **22 項**；出生滿 **48 小時**或進食滿 **24 小時**採足跟兩側血 | **正確，補衛福部國健署 2026-07 擴增 22 項（含 SMA、檢驗費全額補助 750 元）新聞稿直連** | [衛福部國健署新聞稿](https://www.mohw.gov.tw/cp-16-87007-1.html) |
| 8 | `content/knowledge/disease/postpartum-complications.md` | `#pph-definition` | 傳統定義陰道產 24 小時內 ≥ 500 mL、剖腹產 ≥ 1,000 mL；ACOG 2017 累積失血 ≥ 1,000 mL 或合併低血容徵象；tranexamic acid 1 g IV 產後 3 小時內 | **正確，補 WHO 2023 失血評估與組合處置官方專頁直連並於 TXA 行補註「10 分鐘內輸注」**（與 ACOG PB 183、WOMAN Trial 及 WHO 2023 E-MOTIVE 第一線組合處置完全吻合） | [WHO 2023 產後出血失血評估與組合處置建議](https://www.who.int/publications/i/item/9789240085398) |
| 9 | `content/knowledge/disease/postpartum-complications.md` | `#postpartum-hypertension` | 產後 **48 小時到 6 週**內血壓 **≥ 140/90 mmHg**（間隔 4 小時兩次）；硫酸鎂產後通常再用 **24 小時**；麥角鹼禁用 | **正確，補 ACOG PB No. 222 來源網址**（產後遲發至 6 週、MgSO₄ 產後常規續用 24 小時、高血壓禁用麥角鹼均吻合） | [ACOG Practice Bulletin No. 222 (PMID 32443079)](https://pubmed.ncbi.nlm.nih.gov/32443079/) |
| 10 | `content/knowledge/disease/hypertension.md` | `#pregnancy` | 台灣 2022 高血壓指引急症門檻 > 170/> 110 vs 2025 AHA/ACC **≥ 160 或 ≥ 110**（15 分鐘內複測、30–60 分鐘內降壓） | **正確，於硫酸鎂毒性監測行補 ACOG PB No. 222 來源**（兩大指引門檻並列無誤，呼吸 ≥ 12 次/分與尿量 ≥ 30 mL/h 監測標準正確） | [2022 台灣高血壓治療指引](https://doi.org/10.6515/ACS.202205_38%283%29.20220321A)；[2025 AHA/ACC 高血壓指引](https://doi.org/10.1161/CIR.0000000000001356)；[ACOG Practice Bulletin No. 222](https://pubmed.ncbi.nlm.nih.gov/32443079/) |
| 11 | `content/knowledge/disease/hiv-aids.md` | `#vertical-transmission` | 病毒量 > 1,000 copies/mL 或未知建議擇期剖腹產；111-2 題解析新生兒 8–12 小時內 AZT 持續 6 週 | **正確，補疾管署指引專頁直連並明確並列現行風險分級療程與國考寫法**（病毒量 > 1,000 擇期剖腹產正確；現行台灣愛滋病學會指引第 6 章依感染風險分級：低風險口服 ZDV 4 週、高風險多藥推定治療 6 週，並保留 111-2 國考「8–12 小時內 AZT 持續 6 週」敘述） | [衛福部疾管署《愛滋病檢驗及治療指引》](https://www.cdc.gov.tw/Category/MPage/Zz9yglWGHewdUrqnozQcFQ)；[疾管署預防母子垂直感染專頁](https://www.cdc.gov.tw/Category/MPage/gNNbeV3RF6cJNHhDBOOxrQ) |
| 12 | `content/knowledge/disease/perinatal-infections.md` | `#prenatal-screening` | GBS **35–37 週**篩檢、待產前 ≥ 4 小時 IV 青黴素；梅毒第一及第三孕期（約 32 週）、生產前 30 天完成治療；B 肝病毒量 ≥ 10⁶ IU/mL 抗病毒藥 | **正確，補國健署孕產兒關懷網直連並加註 ACOG No. 797 週數差異**（台灣國健署公費維持 35–37 週；ACOG No. 797 為 36⁰⁄₇–37⁶⁄₇ 週，待產前理想 ≥ 4 小時 IV 青黴素） | [國健署孕產兒關懷網](https://mammy.hpa.gov.tw/Articles/18/502)；[ACOG Committee Opinion No. 797 (PMID 31977795)](https://pubmed.ncbi.nlm.nih.gov/31977795/) |
| 13 | `content/knowledge/disease/high-risk-pregnancy.md` | `#hyperemesis` | 妊娠劇吐體重下降 > 5%；懷孕 Hb **< 11 g/dL**（第二孕期 < 10.5 g/dL）；105-2_OP_029 缺鐵性貧血 serum ferritin < 12 μg/L | **正確，補 ACOG PB 189、WHO 2024、ACOG PB 233 來源並並列鐵蛋白切點**（已確認 `anemias#iron-deficiency` 已並列國考 < 12 μg/L、WHO 2024 Hb、WHO 2020 ferritin < 15 μg/L，本段補齊對應出處與臨床指引常用 < 30 μg/L 註記） | [ACOG Practice Bulletin No. 189 (PMID 29266076)](https://pubmed.ncbi.nlm.nih.gov/29266076/)；[WHO 2024 血紅素切點指引](https://www.who.int/publications/i/item/9789240088542)；[ACOG Practice Bulletin No. 233 (PMID 34293770)](https://pubmed.ncbi.nlm.nih.gov/34293770/) |

---

## 三、受影響章號（供 A 重算摘要）

經以 `scripts/lib/chapter-sources.mjs` 之 `compile()` 逐章比對全站 67 章之 `sourceDigest`（未修改任何章節檔與 `approved.json`），本次核源修訂共影響 **20 章**：

### 已放行章（2 章）

| 章號 | 科目 | 狀態 | 觸發原因（摘要異動） |
|---:|---|---|---|
| **403** | `06_行政` | `approved` | 經內文連結相依 `long-term-care-services#ltc-3` |
| **410** | `06_行政` | `approved` | 經內文連結相依 `notifiable-diseases#categories` |

### 已 review 章（18 章）

- **`08_產科`（9 章）**：**428、430、431、432、434、436、437、438、439**
  - 其中 `432` 經連結相依 `perinatal-infections#prenatal-screening`、`434` 經 `intrapartum-care` 嵌入／連結相依 `newborn-assessment#apgar`、`438` 經連結相依 `hypertension#pregnancy` 與 `postpartum-complications#uterine-atony`，其餘為直接引用本批修訂段落
- **`11_社區`（9 章）**：**472、476、478、479、481、483、484、485、486**

---

## 四、收尾驗證命令結果

- `node scripts/build-knowledge.mjs`：通過（434 篇、6,337 個知識點、4,676 條連結、62 個嵌入、3,209 個考題欄位、162/162 章涵蓋、9,210 題一致）
- `python3 scripts/source-scan.py`：通過（`{'無重疊': 434}`；本機無 `相關資源/` UpToDate 匯出檔，僅檢查形似字元）
- `python3 scripts/normalize-punctuation.py`（針對 23 篇修訂知識頁）：通過（0 個檔、0 行有變動、0 括號裡有括號）
- 本分支僅修改 23 篇目標知識頁之核源行、重建知識庫靜態產物及撰寫本報告，未修改 `content/chapter-reading/`、`approved.json`、題庫或程式元件。
