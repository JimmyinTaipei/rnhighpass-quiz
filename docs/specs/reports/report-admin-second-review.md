# 06_行政 整科第二審報告（Helium xhigh）

- **日期**：2026-12-20
- **分支**：`helium-admin-review`（從 `main` `bfcec8aa` 建立）
- **依據**：[chapter-production.md](../chapter-production.md) 第八節「Helium xhigh 整科第二審」＋第三節「補缺口分流」第 4 點
- **原則**：只審不改（未更動章節檔、導讀、知識頁、題庫、程式、設定與開放清單；未部署、未合併）
- **整體結論**：**整科暫留待審** — **5 章通過**（`404`、`405`、`407`、`408`、`409`）、**3 章退回**（`403`、`406`、`410`），共 **5 項阻擋問題**（編排 2 項退 Helium、內容／法規統計 3 項退 Neon），另有全科共性「捷徑」課本出處殘留 9 檔 11 處（建議一併清除）及若干次要觀察。**程式線無阻擋缺陷**。

---

## 一、整科盤點與核帳總表

機械驗證結果（2026-12-20 執行，未觸碰追蹤檔案）：

- `node --test scripts/chapter-skeleton.test.mjs`：**7／7 通過**
- `node scripts/check-chapter-reading.mjs --baseline`：**通過**（放行 0 章，未列入清單警告 0 筆）
- `collect(project)`：**0 警告**；`reviewedBy`／`reviewedAt`：8 章皆未填
- `public/chapter-reading/`：**不存在**（未開放章無公開產物）；`approved.json` 為 `{}`；`preview.json` 僅含 `390`、`403`
- `meta.chapters` 科目 `06_行政` 共 **8 章**（403～410），與 `content/chapter-reading/admin/` 現稿及編譯產物完全對應；`meta.chapter_question_counts` 與各章 `chapters/<id>.json`、`manifest` H2 合計全數一致

| 章號 | 章名 | 版本／revision | 狀態 | 摘要 (`sourceDigest`) | 摘要一致 | 主＋跨（H2 合計＝章聯集） | 零題節 | 主展開 | 共讀（含 `row`） | 延伸 | 表格 | 精選（含跨章） | `practice-only` | `pending` | 導讀行數 | 二審判定 |
|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 403 | Ch01 緒論與管理理論 | v1 / `rev-403-1` | review | `0d296a4e4e66c9fb7ba9d913fb68601e75c31ede3bca5f73c04ae5b091b483a6` | OK | 43＋1＝44 | 4 | 12 | 8（8） | 1 | 11 | 16（0） | 2 | 0 | 5 | **退回**（R-403-1、R-403-2） |
| 404 | Ch02 規劃與營運決策 | v1 / `rev-404-1` | review | `0c0844111d99205be442421d69a1498351b8f67fef60f3de8f5657e83a40d347` | OK | 73＋0＝73 | 1 | 14 | 2（2） | 0 | 14 | 14（0） | 0 | 0 | 5 | **通過**（含非阻擋清理） |
| 405 | Ch03 組織結構與照護模式 | v1 / `rev-405-1` | review | `f2bc4d4eb4f9b2162622a38992b8bfee16fa6618685ad1534a0424ce69c7b3e3` | OK | 61＋2＝63 | 0 | 12 | 4（3） | 1 | 10 | 27（1） | 0 | 0 | 5 | **通過**（含非阻擋清理） |
| 406 | Ch04 人力資源管理與排班 | v1 / `rev-406-1` | review | `d935a73a158d053aa61d5abe698a5bf1fbf03528cb576b4c9677fcd52eea48c5` | OK | 123＋3＝126 | 2※ | 33 | 4（0） | 3 | 29 | 44（3） | 2 | 0 | 5 | **退回**（R-406-1） |
| 407 | Ch05 領導統御與溝通激勵 | v1 / `rev-407-1` | review | `1c1a9c54d6725b9c716a541f9c1e0b138ab985e21a16e5e5a7d9320dd08a7db6` | OK | 99＋1＝100 | 4 | 32 | 1（0） | 2 | 24 | 36（1） | 0 | 0 | 5 | **通過**（含非阻擋清理） |
| 408 | Ch06 財務預算與成本控制 | v1 / `rev-408-1` | review | `e83422352e8863b864100afc97c47723e98cddaa6687d06f6fe710c666fea7b9` | OK | 42＋1＝43 | 1 | 12 | 0（0） | 1 | 11 | 16（1） | 0 | 0 | 5 | **通過**（含非阻擋清理） |
| 409 | Ch07 護理品質管理與護理資訊 | v1 / `rev-409-1` | review | `0f39a8a57499ca4f1327b2eddb0a0e784e6b6c5f79a48fd54eb405e27b7d1af4` | OK | 62＋4＝66 | 1 | 23 | 5（0） | 2 | 15 | 30（1） | 2 | 0 | 5 | **通過**（含非阻擋清理） |
| 410 | Ch08 倫理法律與醫院安全環境 | v1 / `rev-410-1` | review | `f51654da81d7806e1f4ee00e5b36751a47c868582e0dba8902ed283905c26419` | OK | 61＋51＝112 | 2 | 41 | 1（0） | 4 | 25 | 30（12） | 0 | 0 | 5 | **退回**（R-410-1、R-410-2） |
| **合計** | **8 章** | — | 全部 review | 8／8 OK | 8／8 | **564＋63＝627** | 15 | 179 | 25（13） | 14 | 139 | **213（19）** | 6（3 對） | **0** | 皆 5 | **5 通過／3 退回** |

- ※ `406` 的 2 個零題節為 `綜合題型` 父子（`t-6077`、`t-7489`，`practice-only`）。
- **整科題號聯集**：主章聯集 **564 題**、跨章聯集 **62 題**（跨章放置 63 筆，因 `109-1_FA_078` 主章在 `408`，同時跨收於 `406` 與 `409`）、主＋跨全科聯集 **606 題**（主跨重疊 **20 題**）。
- **精選題檢查**：8 章全數 **213 題**均已逐題對照題幹、選項、正解、詳解與對應原段；**同章重複 0 筆**、每節 ≤3 題、皆在該節主／跨題庫內、0 附圖／選項圖示題、0 承上題、0 送分或複選爭議題（`406` 的 `110-2_FA_065` 正解為 `"A(原為C)"`，已確認 `src/lib/quiz-utils.ts` 之 `isAnswerCorrect`／`formatDisplayCorrectAnswer` 與 `ChapterPractice`／`QuestionCard` 皆正確支援）。
- **結構與編譯**：0 缺節、0 多餘鍵、0 同節重複展開、0 `includeChildren` 祖先子孫重疊、13／13 `sharedAt` 含 `row` 鍵全部唯一命中 1 列。
- **導讀與自動編號**：8 章 `intro.md` 全數 5 行、皆引用 `#summary` 唯一定位行首、無情境故事或轉場語氣；`TopicSection`／`TopicTree` 共用 `topic-number.ts` 自動產生 `一、（一）` 編號，JSON 標題無手動重編。

---

## 二、阻擋問題清單（退回必改，共 5 項）

| 編號 | 章號／節鍵／錨點或題號 | 等級 | 問題與依據 | 建議退給 | 複驗結果 |
|---|---|---|---|---|---|
| **R-403-1** | `403` / `新進發展理論>權變理論（費德勒）`（`t-7448`）/ `leadership-theories#fiedler`／精選 `109-2_FA_061` | 阻擋 | **精選題與本節正文錯配**：`109-2_FA_061` 考組織權變理論通則（「調整組織的內部結構時，必須同時考慮組織的外在因素」），對應正解原句位於父節 `t-6063`（`management-theories#modern` 表列「權變理論」），而子節 `t-7448` 僅展開 `leadership-theories#fiedler`（領導風格與情境有利度三變數），未設回跳。比照同父節 `t-7446`、`t-7447`，應在 `t-7448` 補 `management-theories#modern` 的 `sharedAt: "modern-main"`、`row: "權變理論"`。 | **Helium**（編排） | 待修 |
| **R-403-2** | `403` / `醫療組織系統>我國的衛生行政組織`（`t-7437`）/ `nursing-administration-overview#health-admin`／精選 `115-3_FA_037` | 阻擋 | **缺正解依據**：`t-7437` 唯一精選題 `115-3_FA_037` 問「我國現行最高**護理**行政單位」（正解 `衛生福利部護理及健康照護司`），但 `#health-admin` 全段只寫「衛生福利部：我國最高**衛生**行政機關」，完全未出現「護理及健康照護司」。建議在知識頁 `#health-admin` 補一句說明。 | **Neon**（內容） | 待修 |
| **R-406-1** | `406` / `人力資源規劃與甄選>護理人力政策與人力短缺因應策略`（`t-7476`）/ `nurse-staffing-policy#timeline`、`#two-ratios` | 阻擋 | **已正式修正法規過時**：衛福部已於 **2026-12-11** 發布修正《醫療機構設置標準》第 12 條之 1 及第 23 條，正式明定三班護病比實施日期（醫學中心 **2027-05-01**、區域醫院 **2028-01-01**、地區醫院與花東／離島／原民／醫療資源不足地區 **2028-05-01**）與異動不符補正期限 **90 日**。現稿 `#timeline` 仍停在 2026-05-09「擬 2028-05-01」及「正式日期待衛福部公告」；`#two-ratios` 補正欄亦僅列舊制「30 日內補正」，未與新制 90 日區分。請更新並附 2026-12-11 官方公告來源。 | **Neon**（內容） | 待修 |
| **R-410-1** | `410` / `護理行政管理之倫理考量>護理倫理原則與應用（含安寧緩和醫療、臨終照護）`（`t-7527`）/ `end-of-life-care#law`（`eol-law`）／精選 `113-2_FA_033` | 阻擋 | **重大漏段（空區塊）**：`end-of-life-care#law`（L224–L225）是只有標題的 H2，兩個子節 `### 安寧緩和醫療條例 {#hospice-act}`、`### 病人自主權利法 {#patient-autonomy-act}` 在下層；`410.json` 未開 `includeChildren: true`，編譯產物 `chunks["t-6091"]` 的 `cr-410-eol-law--law` 實為 **`"content":{"type":"root","children":[]}`（完全空白）**。但本節精選題 `113-2_FA_033`（及 4 題跨章題）正考《病人自主權利法》與《安寧緩和醫療條例》。請將 `end-of-life-care#law` 改設 `includeChildren: true`（`#brain-death` 為兄弟 H2，不會重疊）或明列 `#hospice-act`、`#patient-autonomy-act`。（註：跨科順查發現基護 `401.json` 亦引 `end-of-life-care#law`，留作基護線 FYI。） | **Helium**（編排） | 待修 |
| **R-410-2** | `410` / `醫療糾紛的預防及處理>台灣醫療糾紛案件類別`（`t-7533`，曾 pending）/ `legal-liability-disputes#dispute-categories` | 阻擋 | **官方統計表加總差 1 件**：表格「醫事鑑定結果」列各細項加總為 `9,399＋1,026＋638＋843＋436＋476＋63＝12,881`，但同列與內文均寫總計 **12,882 件**（對照上一列「司法訴訟性質」`9,470＋2,975＋437＝12,882`）。請 Neon 重核衛福部醫審會原始統計檔，修正差 1 件之欄位或加註原表差異原因（並複核百分比）。 | **Neon**（內容） | 待修 |

---

## 三、全科共性非阻擋項：「捷徑」課本出處殘留與 OpenStax 確認

依 12-20 決定與製作流程第四節「不標課本出處」，[report-helium-textbook-sources.md](report-helium-textbook-sources.md) 清理時漏抓「**捷徑**」（共 **9 檔 11 處**），建議一併交 Neon／知識庫線統一改寫或移除：

| 檔案（受影響章） | 行號 | 原文片段 | 負責人 |
|---|---|---|---|
| `content/knowledge/admin/objectives-time-management.md`（404 `t-7454`） | L56 | `**程序**（捷徑）：` | Neon |
| `content/knowledge/admin/decision-making.md`（404 `t-7459`、`t-7460`） | L38、L89 | `**捷徑的版本**`；`（依捷徑的定義）：` | Neon |
| `content/knowledge/admin/delegation-empowerment.md`（405 `t-7466`） | L39 | `**授權的七項原則**（捷徑）` | Neon |
| `content/knowledge/admin/nurse-scheduling.md`（406 `t-7479`） | L119 | `捷徑說明護理工作可採 2 週或 4 週彈性工時…` | Neon |
| `content/knowledge/admin/leadership-power-styles.md`（407 `t-7494`） | L105 | `捷徑提醒放任式通常不適用於健康照護機構…` | Neon |
| `content/knowledge/admin/motivation-theories.md`（407 `t-7502`） | L85 | `（…；捷徑把上司的領導方式列在激勵因素…）` | Neon |
| `content/knowledge/admin/conflict-change-management.md`（407 `t-7504`） | L72 | `\| 捷徑的五期 \|` | Neon |
| `content/knowledge/admin/nursing-budgeting-drg.md`（408 `t-7509`） | L78 | `捷徑把計畫預算與績效預算視為同一種…` | Neon |
| `content/knowledge/admin/accreditation-evaluation.md`（409 `t-7521`） | L39、L81 | `（捷徑）：`；`捷徑與舊題所說的評鑑結果「合格、不合格」` | Neon |

- **OpenStax 規則確認（交 A／Neon）**：`content/knowledge/admin/quality-management-concepts.md` `#control-techniques`（`408` `t-7507`，`neon-admin-gaps` 新增）多處以可點擊網址引用 `OpenStax`。因 [knowledge-remove-textbook-sources.md](../knowledge-remove-textbook-sources.md) 將 `OpenStax` 列於「拿掉」清單、同時允許「有網址或具名機構的來源」，請 A 拍板開放授權教材網址是否例外保留。

---

## 四、次要觀察（非阻擋，建議記錄供後續微調）

| 章號／節鍵／錨點或題號 | 問題說明 | 建議負責人 |
|---|---|---|
| `403` / `t-7433`（`nursing-administration-overview#roles`） | 節名含「病室管理」，但「病室管理」定義放在 `t-7432` `#concept`；精選 `111-1_FA_060` 錯誤選項 B/C/D 判斷表僅在連結目標 `leadership-power-styles#roles`（未在本章展開） | Helium |
| `403` / `t-7438`（`organization-structure#types`，0＋0） | 原補強候選「醫院組織及結構」現僅接組織結構類型與委員會，未專述醫院層級／權屬分類（醫學中心、區域、地區；公立、財團法人等），視需要再補 | Neon／A |
| `403` / `t-7446`（`sharedAt=modern-main`） | 節名含「Z 理論與 L 理論」，`row="Z 理論"` 僅高亮 Z 理論列（單節單 `row` 限制） | 程式線（可選） |
| `404` / `planning-strategy.md#vision` | 原段有兩段連續 `::questions{...}`（僅知識頁排版小瑕疵，不影響章節頁編譯） | Neon |
| `405` / `t-7465`（`organization-structure#span`） | 節名含「組織結構圖」，但 `#span` 未專談結構圖畫法（本節 5 題皆未考，製作報告已註） | Neon（可選） |
| `405` / `t-7471`（`sharedAt=models`） | 節名含「綜合護理與技術混合」，`row="技術混合"` 僅高亮後者（單節單 `row` 限制） | 程式線（可選） |
| `405` / `delegation-empowerment#compare` L92 | 寫「『分權者對分配後的職責負有責任』不正確，責任無法隨權力下放而移轉」，措辭易讓人誤解「分權者」是指主管還是受權者；建議改寫更明確（主管仍負最終責任） | Neon |
| `406` / `t-7475` / `112-1_FA_057` | 精選題考「工作說明書不應含婚姻／家庭背景／經濟能力」，該依據（就業服務法第 5 條）寫在上一節 `t-7474`（`#recruitment`）而非 `#job-analysis`；建議在 `#job-analysis` 加註一句或連結 | Neon／Helium |
| `406` / `t-7480`（`sharedAt=sched-types`） | 「交叉訓練」在 `#types` 表後最後一條，共讀跳至 `#types` 頂端（無專屬錨點） | Helium／Neon |
| `407` / `t-7490`（`leadership-theories#situational`） | H2 空標頭區塊（`content.children: []`），因緊接 `#hersey`、`#fiedler`、`#path-goal` 三子段，屬群組標題，不影響閱讀 | 程式線／Helium（僅目測確認間距） |
| `407` / `t-7496`（`leadership-power-styles#roles`） | 「史蒂芬（Barbara J. Stevens, 1974）」中文分類細目與譯名對照仍標「**待核對**」；依 12-20 決定不再等待，此處留紀錄 | A（已拍板接受） |
| `407` / `t-7499`（零題，交流分析與周哈里窗） | 共讀 `#skills` 內僅 1 行條列涵蓋兩概念，較簡略，但零題節尚可接受 | Neon（可選） |
| `407` / `t-7502`（`赫茲伯格…與 X、Y 理論`） | X、Y 理論放在 `extensions`（`management-theories#neoclassical`）未主展，因主展於 `403` | 紀錄備查 |
| `408` / `intro.md` L1 | 將時間分類（事前）與品質面向分類（過程、結果）寫在同一行；雖對應 `112-1_FA_073` 選項，易混為同一分類軸，建議加註 | Helium |
| `408` / `t-7512` / `109-2_FA_078` | 正解依據（「病人服務滿意度」非生產力指標）在 `extensions` 的 `nursing-workload-productivity#productivity`，且該段未明列「滿意度屬品質結果指標、非生產力比率」 | Neon／Helium |
| `409` / `t-7523` / `115-3_FA_047` | 詳解提及 `HL7／FHIR` 與醫事人員憑證 IC 卡，而 `nursing-information-systems#emr` 未明列「增加交換時效」（`#concept` 有「減少通報時間」，`403` `#trends` 有提 `FHIR`） | Neon |
| `409` / `t-7525` / `110-2_FA_079` | 跨章題正解依據放在 `extensions`（`legal-liability-disputes#prevention`），可讀但需點開延伸 | 紀錄備查 |
| `410` / `hospital-safety-environment#medical-waste` L106 vs L114 | L106 寫 `0–5℃ 冷藏 ≤ 7 日`，L114 寫 `5℃ 以下冷藏：7 日`；法規原文為「**攝氏五度以下至零度以上**冷藏 7 日、攝氏零度以下冷凍 30 日」，建議兩處統一 | Neon |
| `410` / `t-7537` vs `t-7538`（COVID-19 傳播途徑） | `infection-control#transmission-based-precautions` L161 寫「主要經**飛沫與接觸**，產生飛沫微粒的處置時有空氣傳播風險」；`infection-control-administration#reporting-duty` L87 寫「以**飛沫與空氣（氣膠）**為主要途徑」，同章用詞略有落差 | Neon |
| `410` / `t-7538` / `115-2_FA_047` | `#reporting-duty` 有庫賈氏病「第四類、1 個月內通報」，未提「不得深埋、火化 ≥1,000℃ 持續 30 分鐘」（靠分類與時限仍可作答） | Neon（可選） |
| `410` / `t-7530` | 3 題精選全為跨章題（合理：唯一主章題 `115-1_FA_001` 刻意避開「懲戒委員會」敘述落差），其中 `106-2_makeup_FA_059` 解題段落在 `extensions`（`nurse-scheduling#labor-law`） | 紀錄備查 |
| 題庫詳解錯字（不屬章節稿範圍） | `405` `107-2_FA_070` 混用英文 `command`；`406` `114-3_FA_041`「分分給」；`407` `111-1_FA_079`「高度高度的」 | 題庫維護（可選） |

---

## 五、橫向比對：跨章共用原段與跨章重複精選

### 5.1 跨行政多章共用原段（16 組，確認單一來源、無正文互相矛盾）

- `nursing-administration-overview#process`：`403` primary｜`405` extension
- `nursing-administration-overview#image`：`403` primary｜`406` extension
- `organization-structure#types`：`403` primary｜`405` primary＋shared(`科層式`)
- `organization-structure#centralization`：`403` extension｜`405` primary＋shared
- `management-theories#neoclassical`：`403` primary＋shared×3｜`407` extension
- `leadership-theories#fiedler`：`403` primary｜`407` primary（見 `R-403-1`）
- `clinical-ladder-training#career`：`404` primary｜`406` primary
- `delegation-empowerment#empowerment`：`405` primary｜`407` extension
- `nursing-workload-productivity#productivity`：`406` primary｜`408` extension
- `nurse-scheduling#labor-law`：`406` primary｜`410` extension
- `motivation-theories#techniques`：`406` extension｜`407` primary
- `motivation-theories#herzberg`：`406` extension｜`407` primary
- `organizational-communication#social-media`：`407` primary｜`410` extension
- `quality-management-concepts#control`：`408` primary｜`409` primary
- `patient-safety-reporting#reporting-principles`：`409` extension｜`410` primary
- `legal-liability-disputes#prevention`：`409` extension｜`410` primary

（另跨基護共用 10 組：`nursing-care-models#models`、`nursing-information-systems#emr`、`nursing-ethics-principles#four-principles`、`end-of-life-care#law`、`end-of-life-care#brain-death`、`nursing-personnel-act#practice-rules`、`medical-records-consent#retention`、`infection-control#hand-hygiene`、`infection-control#ppe`、`infection-control#transmission-based-precautions`。皆指同一知識庫原檔；唯 `401.json` 亦引用 `end-of-life-care#law`，建議基護線二審時一併確認是否也未開 `includeChildren: true`。）

### 5.2 跨章重複精選題（4 題，皆不違反「同章不重複」規則，留備查）

- `111-2_FA_073`：`405:t-7468`、`407:t-7492`
- `106-2_makeup_FA_059`：`406:t-7479`、`410:t-7530`
- `112-3_FA_044`：`406:t-7487`、`407:t-7502`
- `112-1_FA_073`：`408:t-7506`、`409:t-7514`

---

## 六、補缺口 4 節全查與高風險法規／數字核對

本科 `neon-admin-gaps` 補缺口共 **4 節**（超越 2 成抽查，**100% 檢核完畢**），並交叉查核全科高風險法規、2025–2026 年數據與全部計算例題（`406`、`408` 算式逐一驗算全對）：

| 核對項目（章號／錨點） | 查核結果 | 依據／備註 |
|---|---|---|
| `403` `#trends`：全聯會 2026-11 領證 320,759、執業 201,696、平均 39.4 歲、每萬人口 86.9、男性 5.1% | **吻合** | 中華民國護理師護士公會全聯會 115 年 11 月統計 |
| `403` `#trends`：2025-12 底 65 歲以上 4,673,155 人（20.06%）、超高齡社會 | **吻合** | 內政部 2026-01-09 戶口統計新聞稿 |
| `406` `#law`：《醫療法》第 12、102-1 條（2026-05-08 三讀；罰鍰 5–25／20–100／100–200 萬、連罰 3 次滿 1 年停業） | **吻合** | 立法院三讀內容核符 |
| `406` `#timeline`、`#two-ratios`：《醫療機構設置標準》第 12-1 條三班護病比上路日與補正期限 | **過時（R-406-1）** | 衛福部 **2026-12-11** 公告修正：醫學中心 2027-05-01、區域 2028-01-01、地區與偏鄉 2028-05-01、異動補正 **90 日** |
| `406` `#clinical-ladder`：N1–N4 年資、15＋5 小時與審查報告 | **吻合** | 台灣護理學會指引核符（N1 滿 1 年讀書報告、N2 2 年案例分析、N3 3 年個案報告、N4 4 年專案／研究） |
| `407` `t-7495` `#manager-qualifications-traits`：護理機構 7／4 年、部立醫院遴用辦法第 9–11 條（公 2／私教 3、督導長 5、主任 7、任期 3 年） | **吻合** | 法規全文核符，且資格與特質／Katz／AONL 已清楚拆分 |
| `407` `t-7496` `#roles`：Mintzberg、Quinn 四象限八角色、Stevens 1974 | **通過（含已知待核對）** | 史蒂芬中文分類細目與譯名標「待核對」，依 12-20 決定留存 |
| `408` `t-7507` `#control-techniques`：控制四步驟、三大類實作工具、甘特圖 vs PERT、單一來源收斂 | **吻合** | `accreditation-evaluation#nursing-audit` 已改連本錨；OpenStax URL 原則待 A 確認 |
| `409` `#criteria`：115 年度醫院評鑑基準（區域／地區）2 篇 15 章 124 條 | **吻合** | 衛福部／醫策會 115 年度基準核符 |
| `410` `t-7533` `#dispute-categories`：醫審會 12,882 件（刑事 9,470、無疏失 9,399、有疏失 1,026） | **加總差 1（R-410-2）** | 鑑定結果 7 項加總 `12,881 ≠ 12,882`，退 Neon 複核原始檔 |
| `410` `#dispute-act`：醫預法第 6 條 5 工作日、第 10 條 7 工作日、第 34 條 7 工作日通報／45 日 RCA | **吻合** | 醫預法與子法核符 |
| `410` `#health-exam`：《勞工健康保護規則》第 17 條（2026-06-26 修正／2028-01-01 施行：60 歲每年、40–59 每 2 年、未滿 40 每 3 年） | **吻合** | 勞動部修正公告核符，新舊並列正確 |
| `410` `nursing-personnel-act`：第 37 條（2023-06 修正：密護 3 年徒刑併科 3–15 萬罰金；僱用 1.5–15 萬）、第 33 條（6,000–3 萬）、第 39 條（3,000–3 萬）、第 40 條（3 日繳銷） | **吻合** | 現行條文核符 |
| `410` `#medical-waste`：《事業廢棄物貯存清除處理方法及設施標準》第 8 條（熱處理紅、滅菌黃；5℃ 以上 1 日、5℃ 以下至 0℃ 以上 7 日、0℃ 以下 30 日） | **顏色天數吻合，溫度界線文字建議統一** | 詳見第四節 L106 vs L114 |
| `410` `#hospital-system`：《醫療機構執行感染管制措施及查核辦法》第 17 條（地方至少每 2 年查核一次） | **吻合** | 現行條文核符 |

---

## 七、長表與寬表清單（預覽時手機 390px 目測重點）

共 **20 張次**（19 張不重複知識表）達到 ≥10 列或 ≥5 欄（皆為正常資訊密度，建議上預覽站時重點確認手機橫向捲動與標題欄閱讀性）：

- `403`：`organization-structure#types`（12×4）、`management-theories#periods`（4×5）
- `405`：`organization-structure#types`（12×4）、`nursing-care-models#models`（7×5）
- `406`：`nursing-workload-productivity#formulas`（11×2）、`nurse-scheduling#labor-law`（11×2）、`clinical-ladder-training#clinical-ladder`（6×5）、`clinical-ladder-training#benner`（6×5）
- `407`：`leadership-theories#hersey`（5×5）、`conflict-change-management#types`（10×3）、`conflict-change-management#thomas`（6×5）
- `408`：`quality-management-concepts#control-techniques`（12×4）、`nursing-cost-analysis#classification`（11×4）、`nursing-cost-analysis#cost-control`（12×2）
- `410`：`nursing-personnel-act#penalties`（11×2）、`legal-liability-disputes#dispute-act`（11×2）、`patient-safety-reporting#event-classification`（5×5）、`patient-safety-reporting#tpr-categories`（14×2）、`patient-safety-reporting#national-goals`（10×2）、`infection-control#transmission-based-precautions`（7×5）

---

## 八、逐章判定摘要與收尾交辦

| 章號 | 判定 | 依據與後續動作 |
|---|---|---|
| **403**（Ch01） | **退回** | 修 **R-403-1**（Helium：補 `modern-main` `row="權變理論"` 回跳）＋ **R-403-2**（Neon：補「衛生福利部護理及健康照護司」），重算摘要 |
| **404**（Ch02） | **通過** | 結構、精選、共讀、導讀全數合格；建議隨全科清理「捷徑」3 處 |
| **405**（Ch03） | **通過** | 結構、精選、共讀、導讀全數合格；建議隨全科清理「捷徑」1 處 |
| **406**（Ch04） | **退回** | 修 **R-406-1**（Neon：依 **2026-12-11** 衛福部公告更新 `#timeline` 與 `#two-ratios` 三班護病比實施日／90 日補正），建議併清「捷徑」1 處，重算摘要 |
| **407**（Ch05） | **通過** | 結構、精選、共讀、補缺口與導讀合格；史蒂芬中文細目維持已知「待核對」；建議隨全科清理「捷徑」3 處 |
| **408**（Ch06） | **通過** | 結構、精選、計算、補缺口與導讀合格；建議隨全科清理「捷徑」1 處並請 A 確認 `OpenStax` URL 原則 |
| **409**（Ch07） | **通過** | 結構、精選、共讀、導讀全數合格；建議隨全科清理「捷徑」2 處 |
| **410**（Ch08） | **退回** | 修 **R-410-1**（Helium：`end-of-life-care#law` 改 `includeChildren: true` 或明列兩子法）＋ **R-410-2**（Neon：核對醫審會 12,881 vs 12,882），重算摘要 |

- **交程式線**：無阻擋問題（`110-2_FA_065` `A(原為C)` 已確認正常判分）。可選優化：支援同一小節對同一 `sharedAt` 標記多個 `row`；另製作流程第五節兩項開放前程式條件（交辦第 63 節）及第 48 節驗收，由程式線／Opus 另案確認。
- **交 Opus／A 複核**：5 項阻擋項（`R-403-1`、`R-403-2`、`R-406-1`、`R-410-1`、`R-410-2`）修復並重算摘要複驗通過後，再決定是否併同「捷徑」9 檔 11 處一併進 12-21 晚開放流程。
