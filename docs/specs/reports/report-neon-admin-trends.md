# report-neon-admin-trends

> 分支：`neon-admin-trends`（從 `main` 開）｜製作與自審：Antigravity Neon（high）｜日期：2026-12-20
> 範圍：只改知識頁內容、一個章節閱讀編排檔、建置產物、清單、截圖與本報告；不改程式、不部署、不合併

## 1. 改了哪些檔

- `content/knowledge/admin/nursing-administration-overview.md`：
  - 新增 `## 護理行政管理現況與未來趨勢 {#trends}`（置於 `#image` 之後、`#health-admin` 之前，與 Ch01 章節閱讀順序一致），採分層列點、簡潔複習格式，不標課本出處
  - 依「一個內容一個來源」原則，將原 `#process` 段落內重複的「護理行政管理的趨勢」單列移併至 `#trends`（`#process` 改留連結指向 `#trends`），原 `#image` 段完全不動
  - `## 重點摘要 {#summary}` 與 `### 國考常考點 {#exam-points}` 各補 1 條現況與趨勢要點（保留既有的「管理過程」「最高衛生行政機關」兩列不變，確保 `403/intro.md` 摘要參照一致）
  - 更新 frontmatter `updated: 2026-12-20` 與 `references` 官方來源清單
- `content/chapter-reading/admin/403.json`：
  - `trends` 節（`護理行政緒論>護理行政管理現況與未來趨勢`）由 `coverage: "pending"`＋回指 `nursing-administration-overview#image`（`sharedAt: "image-main"`）改為 `coverage: "primary"`、`readingItemId: "trends-main"`、`source: "nursing-administration-overview#trends"`、`sharedAt: null`；原 `image` 節完全不動
- 建置產物（`node scripts/build-knowledge.mjs`）：
  - `public/knowledge-data/articles/nursing-administration-overview.json`
  - `public/knowledge-data/search.json`
  - `src/data/knowledge/index.json`
- 紀錄與截圖：
  - `docs/specs/reports/report-neon-admin-trends.md`
  - `docs/specs/reports/neon-admin-trends-403-light-1440.png`
  - `docs/specs/reports/neon-admin-trends-kb-light-1440.png`
  - `docs/specs/checklist.md`（第一節第 16 項下新增狀態行，不打勾）

## 2. 新增內容摘要（`nursing-administration-overview#trends`）

### 考題盤點結果
- 查核 `public/content-data/chapters/403.json`：`護理行政緒論>護理行政管理現況與未來趨勢`（topic `7435`）目前為 0 題（`is_empty: true`），故 `403.json` 的 `practiceIds` 維持 `[]`
- 盤點全站護理行政（`_FA_`）相近考題，納入高頻考點：`112-2_FA_001`（台灣護理專業趨勢：管理式照護漸增、進階角色、實證與資訊化；產兒照護人口增加為錯）、`113-2_FA_001`（護理教育趨勢：因應政策與新科技、重倫理與社會正義，非走回師徒制）、`115-2_FA_036`（衛福部 2024 年 7 月護理人力政策整備 12 項策略：友善職場典範獎勵、教考用整合平臺、新手臨床導師；非即刻強制實施三班護病比）、`115-1_FA_046`（ICN 正向執業環境 PPE）、`106-1_FA_063`（專科護理師不可獨立開立醫療處方）

### 六大主題與單一來源對照

| 主題 | 本段摘要重點 | 完整內容主頁連結（不重複撰寫） |
| --- | --- | --- |
| 總論方向 | 管理人性化、文書資訊化、人員專業化、經營企業化與效益合理化、決定科學化、工作人員成組化；管理式照護漸增、進階角色、實證護理；非考評專制化、文書人工化或產兒照護人口增加 | `[[nursing-concepts-health#profession]]` |
| 1. 台灣護理人力現況與留任 | 2026-11 領證 320,759 人、執業 201,696 人（執業率約 62.9%）、平均年齡 39.4 歲、每萬人口 86.9 人、男性 5.1%；醫院離職率 12.61%／空缺率 9.05%（2023 年）；行政院 2024-07 核定 2025–2028 年 275 億元 12 項策略（獎勵先行、非即刻強制三班護病比）；ICN 正向執業環境與彈性運用 | `[[turnover-absenteeism]]`、`[[nurse-staffing-policy#shortage]]`、`[[hr-management-recruitment#concepts]]` |
| 2. 護病比與相關法規 | 雙軌現況：現行《醫療機構設置標準》第 12-1 條全日平均護病比（9／12／15）與 2024-03 推動、2026-05 入《醫療法》第 12 條與第 102-1 條的三班護病比 | `[[nurse-staffing-policy]]`、`[[nursing-personnel-act]]` |
| 3. 護理職涯與進階角色 | 專科護理師（NP，現行 7 科，2006–2025 年累計甄審及格 15,911 人，醫師監督下執行醫療業務、不可獨立開處方）、臨床進階制度（N1–N4）、多元長照／社區路徑與護理教育轉型 | `[[nursing-personnel-act#nurse-practitioner]]`、`[[hr-management-recruitment#nurse-practitioner]]`、`[[clinical-ladder-training#clinical-ladder]]`、`[[home-care-discharge-planning#roles|護理人員在長照的角色]]` |
| 4. 長期照護與社區 | 2025 年 12 月底 65 歲以上人口 4,673,155 人（20.06%），正式邁入超高齡社會；少子化與高齡化帶動在地老化、社區照護與 2026–2035 年長照 3.0 醫照整合 | `[[long-term-care]]`、`[[long-term-care-services#ltc-3]]`、`[[home-care-discharge-planning#discharge-planning]]`、`[[community-health-nursing-intro]]` |
| 5. 智慧醫療與資訊化 | 衛福部次世代數位醫療平台計畫（資料、規則、應用程式三大統一與 FHIR 標準）與照護司推動 AI 語音紀錄／交班摘要／智慧監測（聰明工作）；臨床原則為減少間接護理時間、不可取代親自評估與三讀五對、落實資安與個資保密 | `[[nursing-information-systems]]` |
| 6. 病人安全與品質 | 品質管理演進（TQM／CQI）與醫院評鑑簡化／優化（PFM）／日常化；非懲罰性通報（TPR）與 RCA／FMEA；2024-01-01 施行《醫療事故預防及爭議處理法》；每兩年更新醫院病安工作目標（115–116 年度強化員工韌性、醫療暴力預警與儀器警報管理） | `[[quality-management-concepts]]`、`[[accreditation-evaluation#pfm]]`、`[[patient-safety-reporting]]`、`[[patient-safety-reporting#national-goals]]`、`[[legal-liability-disputes#dispute-act]]` |

## 3. 來源清單（皆已於當行標注官方網址，無課本內文出處）

1. 中華民國護理師護士公會全國聯合會〈各縣市護理執業人數統計-115年1~11月〉（2026-11-12 公告，引述衛福部護助 e 起來）：`https://www.nurse.org.tw/publicUI/H/H10201.aspx?arg=8DE6567DB436F1D053`（核對 2026 年 11 月領證 320,759 人、執業 201,696 人、平均年齡 39.4 歲、每萬人口 86.9 人、男性 5.1%）
2. 立法院預算中心〈115 年度中央政府總預算案整體評估報告〉第 103 節（2025 年 9 月，引述衛福部統計）：`https://www.ly.gov.tw/Pages/Detail.aspx?nodeid=56112&pid=255170`（核對 107／108 年度離職率 10.04%／11.12%、空缺率 4.48%／4.52%；112 年度離職率 12.61%、空缺率 9.05%）
3. 衛生福利部〈落實總統健康臺灣政策 投資護理人力永續〉新聞稿（2024-09-30）：`https://www.mohw.gov.tw/cp-16-80120-1.html`（核對行政院 2024 年 7 月核定 2025–2028 年護理人力政策整備中長程計畫、4 年 275 億元、12 項策略、夜班直接獎勵、友善職場認證、新進臨床指導制度）
4. 衛生福利部〈三班護病比入法 用制度支持護理人員〉新聞稿（2026-05-09）：`https://www.mohw.gov.tw/cp-7399-86309-1.html`（核對 12 項策略三大方向與三班護病比法制化進度）
5. 全國法規資料庫《醫療機構設置標準》（第 12-1 條）：`https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020025`
6. 全國法規資料庫《醫療法》（第 12 條、第 28 條、第 102-1 條）：`https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020021`
7. 全國法規資料庫《護理人員法》（第 7-1 條、第 24 條）：`https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020166`
8. 衛生福利部護理及健康照護司〈95 年至 114 年專科護理師分科甄審及格人數一覽表〉（2026-02-11 更新，下載 PDF 核對總計 15,911 人、7 科）：`https://dep.mohw.gov.tw/DONAHC/cp-1044-85066-104.html`
9. 內政部戶政司〈114 年 12 月戶口統計資料分析〉新聞稿（2026-01-09）：`https://www.moi.gov.tw/News_Content.aspx?n=2&s=335870`（核對 2025 年 12 月底 65 歲以上人口 4,673,155 人、占總人口 20.06%）
10. 全國法規資料庫《長期照顧服務法》：`https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0070040`
11. 衛生福利部長照專區〈長期照顧十年計畫 3.0〉：`https://1966.gov.tw/LTC/cp-6572-85008-207.html`
12. 衛生福利部〈次世代數位醫療平台計畫〉：`https://medstandard.mohw.gov.tw/dhp-project`
13. 衛生福利部護理及健康照護司〈AI 輔助照護減輕護理工作負擔 衛福部與奇美醫院合作導入居家護理所、一般護理之家〉新聞稿（2026-02-03）：`https://dep.mohw.gov.tw/donahc/cp-1083-85320-104.html`
14. 全國法規資料庫《醫療事故預防及爭議處理法》：`https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020227`
15. 台灣病人安全資訊網（衛福部／醫策會，115–116 年度醫院醫療品質及病人安全工作目標）：`https://www.patientsafety.mohw.gov.tw/`

## 4. 待核對

- **0 項待核對**：本次新增段落之所有數字、年份、法規條號與政策內容皆已直接開啟上述官方網頁與 PDF 核對確認
- **備註（非待核對）**：全國醫院護理人員離職率與空缺率之衛福部「護助 e 起來」平台 113 年度（2024 年）以後數據依照護司 2024-11-29 公告下架而尚未公布，因此依立法院預算中心報告採用官方最新完整公布年度（2023 年／112 年度：離職率 12.61%、空缺率 9.05%）；未來衛福部重啟公布時可再更新

## 5. 驗收與截圖

| 檢查項目 | 結果 | 輸出摘要 |
| --- | --- | --- |
| `python3 scripts/normalize-punctuation.py content/knowledge/admin/nursing-administration-overview.md` | 通過 | `dry-run：0 個檔、0 行有變動`，括號裡有括號 0 處 |
| `node scripts/build-knowledge.mjs` | 通過 | 知識庫 415 篇、6,073 個知識點、4,285 條連結、62 個嵌入、3,206 個考題欄位；章節對照 660/660 H2、162/162 章涵蓋；靜態題數 9,210 題一致 |
| `node scripts/build-chapter-reading.mjs` | 通過 | 公開 0、預覽 2、來源異動 `['403']` |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | 26 章 1,860＋543、聯集 2,182 題、316 引用與 CBC 三錨七表通過；放行 0 章、未列入清單警告 0 筆 |
| `node scripts/test-chapter-reading.mjs` | 通過 | 36/36 全數通過 |
| `python3 scripts/source-scan.py` | 通過 | `{'無重疊': 415}`（本機無 `相關資源/` 匯出檔，僅執行形似字元檢查） |
| DEV 預覽與 1440px 截圖（port 3200） | 通過 | `scripts/shot.mjs` 擷取 2 張，`consoleErrors: []`、`exceptions: []`、`overflow: false`；測後已關閉 dev server 並刪除 `.next` |

### 截圖（1440px 淺色，位於 `docs/specs/reports/`）
- [neon-admin-trends-403-light-1440.png](neon-admin-trends-403-light-1440.png)：`/chapters/403`（DEV 模式）「護理行政管理現況與未來趨勢」節，左欄目錄標示目前小節、1–6 分層列點與站內連結顯示正常，原「護理專業形象」節維持不動
- [neon-admin-trends-kb-light-1440.png](neon-admin-trends-kb-light-1440.png)：`/learn/nursing-administration-overview#trends`，原知識頁「六、護理行政管理現況與未來趨勢」完整呈現，目錄定位、分層編號（1. → a.）與站內連結顯示正常

## 6. 審查

- **自審（2026-12-20 Antigravity Neon high）**：僅改知識庫內容、1 個章節閱讀草稿編排檔、建置產物、報告、截圖與清單，未改程式、未碰資料讀寫與權限；六大主題皆依單一來源原則精簡並連結既有主頁、當行標注官方網址、無課本出處、無待核對項，建置／章節閱讀檢查／source-scan／兩張 1440px 截圖全數通過。dev server 已關閉、`.next` 已刪除，停等 A 審核合併
