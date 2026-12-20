# report-neon-admin-gaps

> 分支：`neon-admin-gaps`（從 `main` 開）｜製作：Antigravity Neon（high）｜日期：2026-12-20
> 範圍：處理 [chapter-gaps-admin.md](chapter-gaps-admin.md) 的 407、408、410 共 4 個待補小節。只改知識頁、知識庫建置產物與本報告；未改章節稿（交回 Helium 第 57 節驗讀、換 `coverage` 與重算摘要）、未改清單／元件／開關／資料庫、未開 dev server、未部署、未合併

## 1. 四個待補小節處理總表

| 章與待補小節（鍵／題數） | 判斷 | 修改頁與錨點（舊錨與表鍵保留狀況） | 依據（當行可查來源） | 受影響章（版本與狀態） |
|---|---|---|---|---|
| **407** `領導型態與護理管理者角色>護理管理者的資格與特質`（`t-7495`，0＋0 題） | **原段需補**（資格與特質分開核、區別特質論；已補齊，可交 Helium 轉 `primary`） | `content/knowledge/admin/leadership-power-styles.md` 新增 `### 護理管理者的資格與特質 {#manager-qualifications-traits}`（置於 `#manager-leader` 下；保留舊錨 `#manager-leader` 與舊表 `#kb-leadership-power-styles-manager-leader-4554ac15` 不動） | 資格：《[護理人員法](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020166)》第 7、8、19 條、《[護理人員法施行細則](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020167)》第 9 條、《[護理機構分類設置標準](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020035)》第 7 條、《[衛福部所屬醫療機構醫事主管遴用辦法](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0020168)》第 9–11、15、18 條；特質與能力：[AONL Nurse Leader Core Competencies](https://www.aonl.org/resources/nurse-leader-competencies)、[PMC4820144](https://pmc.ncbi.nlm.nih.gov/articles/PMC4820144/)（Katz 三大管理技能）、[PMC12206683](https://pmc.ncbi.nlm.nih.gov/articles/PMC12206683/) | `407`（draft, v1, `rev-407-1`；待 Helium 將 `t-7495` 連至 `leadership-power-styles#manager-qualifications-traits`）；`406`（draft, v1, `rev-406-1`；頁級關聯）；已審待審章 `404`（review, v1）不受影響 |
| **407** `領導型態與護理管理者角色>護理長的角色（史蒂芬、明茲伯格、競爭價值模型）`（`t-7496`，0＋0 題） | **原段需補＋部分待核對**（明茲伯格與 Quinn 競爭價值模型四象限八角色已補齊；史蒂芬核至 Barbara J. Stevens 1974，但未取得原文全文與國內課綱條列細目，標「待核對」，**建議 `t-7496` 暫保留 `pending` 待 A 確認**） | `content/knowledge/admin/leadership-power-styles.md` 擴充 `## 管理者角色 {#roles}`（保留舊錨 `#roles` 與舊表 `#kb-leadership-power-styles-roles-00cc547a` 並補齊人際角色實例；新增 Quinn 表 `#kb-leadership-power-styles-roles-quinn-cvf`；補入 Barbara J. Stevens 1974 定位並加註待核對） | Mintzberg：[PMC4820144](https://pmc.ncbi.nlm.nih.gov/articles/PMC4820144/)；Quinn CVF：[PMC2690312](https://pmc.ncbi.nlm.nih.gov/articles/PMC2690312/)、[PMC12206683](https://pmc.ncbi.nlm.nih.gov/articles/PMC12206683/)；史蒂芬：[Stevens BJ, 1974, JONA 4(1):36–40](https://doi.org/10.1097/00005110-197401000-00019)（Crossref 核對書目與 DOI） | `407`（draft, v1, `rev-407-1`；`t-6079-5` 直接引用 `#roles`，`t-7496` 建議待確認史蒂芬後再轉 `primary`）；`403`（draft, v1, `rev-403-1`；`nursing-administration-overview#roles` 內文連結至 `#roles`） |
| **408** `控制的基本概念>控制的技巧`（`t-7507`，0＋0 題） | **原段需補**（從控制類型補到實作技巧，並依單一來源原則收斂原散落於 `accreditation-evaluation#nursing-audit` 之重複條目；已補齊，可交 Helium 轉 `primary`） | `content/knowledge/admin/quality-management-concepts.md` 保留舊錨 `#control` 與兩張舊表（`#kb-quality-management-concepts-control-5d9ea131`、`#kb-quality-management-concepts-control-0e967066`），於 `#control` 補控制四步驟並新增 `### 控制的技巧 {#control-techniques}` 與新表 `#kb-quality-management-concepts-control-techniques`；同步改 `content/knowledge/admin/accreditation-evaluation.md` `#nursing-audit` 改連 `[[quality-management-concepts#control-techniques\|控制的技巧]]` | [OpenStax Principles of Management 17.7](https://openstax.org/books/principles-management/pages/17-7-management-by-objectives-a-planning-and-control-technique)（MBO）、[17.8](https://openstax.org/books/principles-management/pages/17-8-the-control-and-involvement-oriented-approaches-to-planning-and-controlling)（控制程序）、[OpenStax Introduction to Business 2e 10.5](https://openstax.org/books/introduction-business-2e/pages/10-5-production-and-operations-control)（Gantt、CPM、PERT）、[PMC3799087](https://pmc.ncbi.nlm.nih.gov/articles/PMC3799087/)（護理稽核）、[台灣病人安全資訊網](https://www.patientsafety.mohw.gov.tw/) | `408`（draft, v1, `rev-408-1`；`t-6083-1` 引用 `#control`，待 Helium 將 `t-7507` 連至 `quality-management-concepts#control-techniques`）；`409`（draft, v1, `rev-409-1`；引用 `accreditation-evaluation#nursing-audit`）；`403`（draft, v1, `rev-403-1`；`#trends` 頁級連結） |
| **410** `醫療糾紛的預防及處理>台灣醫療糾紛案件類別`（`t-7533`，0＋0 題） | **原段需補**（本地官方資料完備，不以三種法律責任代替，改新增獨立 H2 段落；已補齊，可交 Helium 轉 `primary`） | `content/knowledge/admin/legal-liability-disputes.md` 新增 `## 台灣醫療糾紛案件類別 {#dispute-categories}`（置於 `#dispute-act` 後、`#child-protection` 前，新表 `#kb-legal-liability-disputes-dispute-categories`；保留 `#three-liabilities` 等全部舊錨與舊表鍵不動） | 衛福部醫事司[業務專區](https://dep.mohw.gov.tw/DOMA/cp-2712-7681-106.html)（[訴訟性質統計表至 114 年](https://www.mohw.gov.tw/dl-67161-b238a4c6-73c8-4eb5-976e-df9055141daf.html)、[鑑定結果統計表至 114 年](https://www.mohw.gov.tw/dl-67162-0dff04eb-1f24-4853-b49c-ce4959ed16b6.html)、[108–112 年調處統計表](https://www.mohw.gov.tw/dl-67159-facd4797-da38-4b64-9ec8-81ca9346151c.html)）、[醫預法專區](https://dep.mohw.gov.tw/DOMA/cp-2712-78087-106.html)（[113–114 年度調解案件統計表](https://www.mohw.gov.tw/dl-95665-569e5ae0-9296-4ca0-8f16-fd7040146273.html)）、[衛福部 2025-05-01 刑事鑑定新制新聞稿](https://dep.mohw.gov.tw/DOMA/cp-997-82370-106.html)、[衛福部 2017-04-06 立法院書面報告](https://www.mohw.gov.tw/dl-14602-aa8805c7-6a4e-4756-a12c-0133c0326dfa.html)（76–104 年專科別統計）、[衛福部生育事故試辦報告](https://www.mohw.gov.tw/dl-14665-d614ebcf-7149-473b-9acc-8106b1c8eb60.html)、[臺北市衛生局健康 e 手報第 187 期](https://www-ws.gov.taipei/001/Upload/public/epaperHTML/610141351171/news2.htm) | `410`（draft, v1, `rev-410-1`；待 Helium 將 `t-7533` 連至 `legal-liability-disputes#dispute-categories`）；`403`、`409`（皆 draft, v1）僅連結未更動之 `#dispute-act` |

## 2. 內容補強重點與單一來源檢核

1. **407 護理管理者的資格與特質（`leadership-power-styles#manager-qualifications-traits`）**
   - 依核對重點把**資格**（護理人員法基本執業資格、護理機構負責資深護理人員 7 年／護理師 4 年法定門檻、衛福部部立醫院護理長 2–3 年／督導長 5 年／護理科主任 7 年與年度適任性評核、私立醫院依院內規程與評鑑要求並連 [[clinical-ladder-training#clinical-ladder]]）與**特質／能力**（明文區別 [[leadership-theories#trait|領導特質理論]] 的天賦說，以 Katz 技術／人際／概念三大管理技能及 AONL 內在領導力／領導人的藝術／管理事務的科學呈現）清楚拆開
2. **407 護理長的角色（`leadership-power-styles#roles`）**
   - 補齊 Mintzberg 人際角色臨床例子，保留既有表格鍵 `#kb-leadership-power-styles-roles-00cc547a`
   - 補齊 Quinn 競爭價值模型（競合價值架構）兩組對立軸（內部／外部、彈性／控制）、四象限與全部八種角色（保留既有題庫高頻四角色提示）
   - 核對「史蒂芬」：透過 Crossref 驗證 1974 年經典文獻為 **Barbara J. Stevens**（後冠夫姓 Barbara Stevens Barnum）發表於 *JONA* 的 *The Head Nurse as Manager*（4(1):36–40, DOI `10.1097/00005110-197401000-00019`），說明其「連結高階行政與第一線照護、將政策轉譯為單位日常作業」之核心定位；惟未取得原文全文與國內題綱對應分類條目，故於正文誠實標「待核對」
3. **408 控制的技巧（`quality-management-concepts#control`、`#control-techniques`）**
   - 明確區分「控制的類型」（事前／同步／事後、結構／過程／結果）與「控制的技巧」（財務與預算、作業與進度、品質／稽核與資訊三大類實作工具），並對照甘特圖與 PERT（三點估計、活動網絡、要徑）差異
   - 單一來源收斂：將 `accreditation-evaluation#nursing-audit` 原先零星敘述的「控制的技巧」改為連結指向 `[[quality-management-concepts#control-techniques]]`；預算、成本、MBO、品管工具、NIS、績效考核均以站內連結指向既有主頁，不重複撰寫
4. **410 台灣醫療糾紛案件類別（`legal-liability-disputes#dispute-categories`）**
   - 直接開啟並逐筆核對衛福部醫事司官方 PDF 與新聞稿、臺北市衛生局官方電子報，涵蓋五大分類維度：司法訴訟性質（76–114 年 12,882 件，刑事 73.5%、民事 23.1%、其他 3.4%，含 2024 刑訴修法與 2025 醫療專業意見試辦註記）、醫事鑑定結果（無疏失 73.0%、有／可能疏失合計 12.9%）、診療專科別（外科 34.4%、內科 23.3%、婦產科 13.1%、兒科 7.2%、急診科 4.2%）、地方陳情事由（臺北市 5 年 4,744 件：溝通／行政客訴 60.9% vs 醫療過程疑義 39.1%）、非訴訟調解案件（醫預法後 113 年度 840 件／44.6%、114 年度 1,425 件／42.7%），並明確區分《醫預法》重大醫療事故病安通報類別與三種法律責任

## 3. 修改檔案清單

- 知識頁 Markdown（4 檔）：
  - `content/knowledge/admin/leadership-power-styles.md`
  - `content/knowledge/admin/quality-management-concepts.md`
  - `content/knowledge/admin/accreditation-evaluation.md`
  - `content/knowledge/admin/legal-liability-disputes.md`
- 知識庫建置產物（`node scripts/build-knowledge.mjs` 產生，7 檔）：
  - `public/knowledge-data/articles/leadership-power-styles.json`
  - `public/knowledge-data/articles/quality-management-concepts.json`
  - `public/knowledge-data/articles/accreditation-evaluation.json`
  - `public/knowledge-data/articles/legal-liability-disputes.json`
  - `public/knowledge-data/search.json`
  - `public/knowledge-data/table-index.json`
  - `src/data/knowledge/index.json`
- 本報告（1 檔）：
  - `docs/specs/reports/report-neon-admin-gaps.md`

## 4. 需確認清單（待核對）

| 編號 | 章與頁錨 | 需確認項目 | 現況與建議 |
|---|---|---|---|
| 1 | 407 `leadership-power-styles#roles` | **「史蒂芬」護理長角色分類細目與中文譯名對照**：已查核為美國護理行政學者 Barbara J. Stevens（Barbara Stevens Barnum）1974 年 *The Head Nurse as Manager*（*JONA* 4(1):36–40, DOI `10.1097/00005110-197401000-00019`），但本機與公開檢索均無該篇原文全文及中文分章題綱對應課本條目，無法確認國內課綱是否採特定 3 類／4 類／5 類條列或另指譯名相近學者 | 正文已寫入可查證之第一線管理者核心定位並標「待核對」；建議 A 或使用者手邊資料確認後再補條目，**`407.json` 的 `t-7496` 暫保留 `pending`** |

- 其餘 3 個待補小節（407 護理管理者的資格與特質、408 控制的技巧、410 台灣醫療糾紛案件類別）之所有法規條號、官方統計數字與學理架構皆已直接開啟原始網頁或官方 PDF 核對，**0 項待核對**

## 5. 驗收結果（未啟動 dev server）

| 檢查項目 | 結果 | 輸出摘要 |
|---|---|---|
| `python3 scripts/normalize-punctuation.py`（針對 4 篇修改頁 dry-run） | 通過 | `dry-run：0 個檔、0 行有變動`；`括號裡有括號(全部)(0)` |
| `python3 scripts/source-scan.py` | 通過 | `{'無重疊': 434}`（本機無 `相關資源/` 匯出檔，完成形似字元檢查） |
| `node scripts/build-knowledge.mjs` | 通過 | 434 篇、6,278 個知識點、4,630 條連結、62 個嵌入、3,206 個考題欄位；660/660 H2、162/162 章涵蓋；9,210 題一致 |
| `node scripts/build-chapter-reading.mjs` | 通過 | 公開 0、預覽 2、`.review/chapter-reading/reverse.json` 已更新，無警告 |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | 12-20 核帳 26 章 1,860＋543、聯集 2,182 題、316 引用與 CBC 三錨七表通過；放行 0 章、未列入清單警告 0 筆 |
| `node --test scripts/chapter-skeleton.test.mjs scripts/test-chapter-reading.mjs` | 通過 | 40/40 全數通過 |
| 已送審章摘要一致性檢查 | 通過 | `404`（review, v1, `rev-404-1`）`sourceDigest` 完全一致（`0c084411...`），0 警告 |

## 6. 交回 Helium（第 57 節）接續事項

1. **407**：
   - `t-7495`（護理管理者的資格與特質）：可驗讀 `leadership-power-styles#manager-qualifications-traits` 後改為 `coverage: "primary"`
   - `t-7496`（護理長的角色：史蒂芬、明茲伯格、競爭價值模型）：`leadership-power-styles#roles` 已補齊 Mintzberg 例子、Quinn 四象限八角色與 Stevens 1974 定位，惟「史蒂芬」細目仍標「待核對」，請待 A 確認是否保留 `pending` 或定案後再換 `coverage`
2. **408**：
   - `t-7507`（控制的技巧）：可驗讀 `quality-management-concepts#control-techniques` 後改為 `coverage: "primary"`；`t-6083`／`t-7506` 沿用 `quality-management-concepts#control`（已補控制四步驟，舊錨與兩張表鍵均保留）
3. **410**：
   - `t-7533`（台灣醫療糾紛案件類別）：可驗讀 `legal-liability-disputes#dispute-categories` 後改為 `coverage: "primary"`；`t-6092`／`t-7530` 沿用未異動之 `#three-liabilities`
4. **409（連帶確認）**：
   - `accreditation-evaluation#nursing-audit` 僅將重複之「控制的技巧」改為連結 `quality-management-concepts#control-techniques`，Helium 製作 409 時重算摘要即可
