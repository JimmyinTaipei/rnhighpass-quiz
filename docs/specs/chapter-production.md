# 章節頁製作流程（量產版）

2026-12-20 晚 Opus 寫第一版，Astra medium 當晚展開並試跑。使用者 12-20 定案：分工、整科開放、科目順序。

相關文件：[基礎規格](chapter-reading-foundation.md)、[逐章分析](章節閱讀-分析-astra-2026-12-19.md)、專案上層 `工作文件/基護與行政-26章定案審閱單-2026-12-20.md`、[決定紀錄](../decisions.md)

## 一、定案事項

| 項目 | 決定 |
|---|---|
| 開放單位 | **整科**：一科所有章都通過，才一次加進 `approved.json`；使用者特別指定時才單章開放 |
| 科目順序 | 行政（8 章）→ 基護（18）→ 精神（13）→ 社區（15）→ 產科（13）→ 兒科（18）→ 內外（17）→ 生解、病理、藥理、微免 |
| 目標 | 行政 12/23 前上預覽；基護 12/31 前，1/1 公開時兩科完整；其餘 1 月起逐科 |
| 各科缺口數 | [全科總表與逐科清單](../archive/reports-2026-12/chapter-gaps-summary.md)（分 0 題與有題小節） |
| 主製作 | **Helium high**（選段、章節檔、精選題、導讀、跑檢查） |
| 補缺口 | **混合版（12-20 定）**：Helium high 分流並補概念類；缺口多的科由 Muse＋Gemini 起稿、Helium high 審稿放入；**Neon high 只核數字、劑量、切點、法規與現行指引的行**；Helium xhigh 每科抽查約 2 成。見第三節「補缺口分流」 |
| 工具與試跑 | **Astra medium**（腳本、行政試跑與格式維護） |
| 第二審 | **Helium xhigh**，每科一次 |
| 收尾 | **Opus 5.6 high** 審（不必 max）→ 預覽站 → 使用者看過 → 整科加入開放名單 |

## 二、每章交付

1. `content/chapter-reading/<科目資料夾>/<chapterId>.json`：格式照 390.json、403.json（schemaVersion 1）
   - 每個題庫小節一個 section（`natural_key` 對題庫，順序可依教學調整，保留原位置對應）
   - `items[].source` 一律指知識庫原段 `slug#anchor`；同一段在章內只出現一次，其他位置用 `sharedAt` 指回
   - `practiceIds`：每節 0～3 題精選，同章不重複
   - `coverage`：`primary`（主讀或由子節承接）／`shared`（全節共讀）／`practice-only`（綜合題型）／`pending`（缺口，等補）；**整科開放前不能有 pending**
2. `<chapterId>/intro.md`：導讀 3～5 行，簡潔複習，不用情境故事開頭（[簡潔原則](../decisions.md)）
3. 缺口清單：哪些小節在知識庫找不到合適原段、建議補在哪一頁哪一段
4. 檢查全過：`node scripts/check-chapter-reading.mjs`（含 baseline）、`node scripts/build-knowledge.mjs`

## 三、流程

| 步驟 | 誰 | 產出 |
|---|---|---|
| 0 骨架 | 腳本（Astra 寫） | 輸入科目，依題庫小節樹＋知識頁 frontmatter `chapters` 對照，自動產生每章 JSON 骨架與缺口清單 |
| 1 選段排序 | Helium high | 修骨架：選段、排序、sharedAt、精選題、導讀 |
| 2 補缺口 | Helium high＋（Muse＋Gemini）＋Neon high 核源 | 分流後補在知識頁（一個內容一個來源），章節檔改成 primary |
| 3 第二審 | Helium xhigh | 整科抽查：漏節、重複、題目與段落對不上、導讀語氣 |
| 4 收尾 | Opus 5.6 high | 審 diff、跑檢查、上預覽 |
| 5 開放 | 使用者 | 預覽站看過 → 整科加入 `approved.json` |

流水線：A 科在步驟 1 時，B 科可先跑步驟 0、2；但 B 科不會先開放。

### 補缺口分流（12-20 使用者定：混合版，為了省 Neon 額度又能早點跑完）

1. **分流**（Helium high，做該科章節頁時一起做）：每個候選缺口標成三種之一
   1. **已有段**：找到原段，章節檔直接指回，改 primary
   2. **概念類**：定義、分類、理論、沿革、護理過程、照護措施，不含需權威來源的數字
   3. **數字法規類**：數字、劑量、診斷切點、法規條文、統計、現行指引
2. **概念類**：缺口少的科 Helium high 直接補在知識頁；缺口多的科（精神、產科、兒科、生解等）先由 Muse＋Gemini 起稿，Helium high 審稿並照網站規則放入。不經 Neon
3. **數字法規類**：由 Helium 或 Gemini 先寫好，當行附來源；整理成**逐行核源單**（頁、錨點、原句、來源網址）交 Neon high，Neon 只核這些行，不讀整頁。查不到權威來源就標「待核對」、該節保留 pending
4. **第二審**：Helium xhigh 與整科章節稿第二審一起，抽查約 2 成概念類補寫
5. 各科比重參考：藥理核源比例最高；社區、行政法規統計多；基護、精神、兒科、生解多為概念類；產科、內外、病理照分流結果

## 四、品質規則（全部沿用 12-20 決定）

- 主檔一律在知識庫，章節頁只排順序、挑題、串連結；正文要改就改知識頁那唯一一份
- 不標課本出處；國考答案主文、現行指引加註
- 清單同前綴分層；大節「一、」、子節「（一）」編號與考題頁一致
- 零題小節照讀；綜合題型不當教材

## 五、開放前程式條件

`src/lib/chapter-reading/config.ts` 目前 `CHAPTER_READING_PUBLIC=false`、`CHAPTER_READING_RENDERER_READY=false`。第一科開放前，第 48 節（章節頁照知識頁統一）要合併並經使用者看過，再由程式線把兩個開關打開；之後每科只改 `approved.json`。

**第一科（行政）加進 `approved.json` 之前，下面兩項要先上線（12-20 使用者定，交辦第 63 節）：**

1. **考題瀏覽頁「本節重點」優先連章節頁**：已開放的章，若該小節在章節頁有內容（coverage 為 primary 或 shared），「本節重點」第一顆改成「讀本章：節名」，點了切到讀本章並捲到該節；原本的知識頁段落收進預設收合的「原文出處 N 段」。該節沒有內容（practice-only）或該章未開放時，維持知識頁段落。對照表在建置時從章節檔產生（題庫小節 → 章節頁位置），不新增資料庫查詢；「已開放」讀 `approved.json`，與章節頁同一套判斷；管理員預覽模式可先看到
2. **拿掉頁首「考點總覽」連結**：已開放的章，章節頁頁首不再顯示「考點總覽」（未開放的章與管理員預覽保留）

## 六、從題庫產生骨架

在 repo 根目錄執行。先更新知識索引，確認本次科目及輸出資料夾，再由一位製作者產生整科骨架。多人分章後由收尾者統一更新缺口清單。

```sh
node scripts/build-knowledge.mjs
node scripts/chapter-skeleton.mjs 05_基護 --dry-run --practice
node scripts/chapter-skeleton.mjs 10_精神 --dry-run --report
node scripts/chapter-skeleton.mjs 06_行政 --dry-run
node scripts/chapter-skeleton.mjs 06_行政
node --test scripts/chapter-skeleton.test.mjs
node scripts/check-chapter-reading.mjs --baseline
```

- 第一參數用 `public/content-data/meta.json` 的 `subject_id`。第二參數可指定審閱單 Markdown，預設找 `../工作文件/基護與行政-26章定案審閱單-2026-12-20.md`。精神預設改讀同目錄的 `精神-13章審閱單-2026-12-20.md`。「補強候選」後空一個全形空格，各標題用頓號分隔，名稱本身有頓號時用「」包住。標題沿用「### 行政 Ch02 規劃與營運決策　73＋0 題」，各列第一欄為原序、全形空格及大節名，末欄用含 `/learn/slug#anchor` 的連結。無對照時清單會標明，基護與行政量產前先核對是否讀到審閱單。
- `--dry-run` 編譯整科候選、列總數，不寫檔。搭配 `--report` 只更新該科 Markdown，不寫章節 JSON。正式跑只新增缺的 `content/chapter-reading/<folder>/<id>.json`，行政用 admin、基護用 fundamentals，其餘用 subject_id。現稿只列與骨架不同的節名。編譯器會掃同層所有 JSON，勿把備份放進去。
- `--practice` 在終端列出精選候選的章節、題號、題解考點與命中的原段表列。先收子節再收父節，排除同章已選、綜合題型、附圖及題幹或選項帶圖示、承前語句或題號連結的題目。原題數不變，不代填 `practiceIds`。考點缺漏時取題解首行或正解理由。以考點和正解理由比對本節、父節選段及已展開子段的表列行首詞，未命中標「表列待核」。人工再核上下文、選項、正解與行首唯一性。
- 工具會在標準錯誤列出同頁祖先與另列子段的兩個 readingItemId、來源和 `includeChildren`。true 表示已重疊，false 提醒開啟後會重疊。純共讀不另算一次展開。先核子樹，再決定保留逐段選讀或整組展開。
- 產生 `docs/specs/reports/chapter-gaps-<folder>.md`，每章列題量、審閱單使用狀態、缺口數，每筆列 natural_key、主＋跨、建議位置、核對重點。重跑會重建清單，人工結案證據另記包報告。現稿採 pending，已安排的舊候選另註複核。未建章依骨架估計。
- 用 `catalogue.bank` 核對題庫與跨章位置。H2 題數已含 H3，核帳只加 H2。保留零題、綜合父子與原 natural_key。審閱單決定大節閱讀順序，其餘依題庫 order_index。不得改題庫位置。
- 優先採審閱單主讀段與逐節分析「連」。其餘從逐節交集、chapter-section-map、題號欄位找候選，先比對審閱單錨點，再比對建置索引中 frontmatter `chapters` 指向頁的同名段或相關頁題號交集。排除摘要、考題區。重複來源指回首次展開。無合適段或標「補」保留 pending，建議位置可能只是鄰段，無頁時提議新頁。跨科先查原頁。
- **骨架 primary 僅表示有候選**。大節可由子節承接。逐項核對題庫標題中的每一個概念、原段內文、表與題解，學生能從本節或明確回跳找到判斷依據，才可保留。題號交集、同名與部分涵蓋都不能單獨證明完整。漏概念退 pending，記缺哪一句判斷依據。綜合題型只核題數。

## 七、交接提示詞

### Helium high 每章製作

```text
你是 Helium high。製作 06_行政 Ch03（405），資料夾 admin。交付可審章節稿、導讀與包報告，停等 A 審核。只改指定章與報告，不改知識正文、題庫、元件、資料庫、設定、預覽及開放清單，不部署、不合併。
先讀 AGENTS.md、docs/specs/chapter-production.md、chapter-reading-foundation.md 第四五節、docs/decisions.md 的 12-20 決定，對照同科缺口清單、12-19 逐節分析、上層工作文件的審閱單與 admin/404.json。若整科還沒有骨架，先按第六節產生一次。
1. 逐節比對 meta.topics、章題與原文。依主線把大節候選分到合適子節，保留原鍵和父子，調 order。查前後文、表、圖、嵌入與跨科來源。includeChildren 預設 false，逐一看完才開。重複段只展開一次，共讀指向先前同來源 readingItemId，必要時用唯一表列行首 row。
2. 逐題讀題幹、選項、答案與解析，每節選 0～3 題，取能驗證不同易混點者。只用本節主或跨章題號，避開需圖片、依賴前題、答案有疑義的題。同章去重，零題仍排正文。導讀 3～5 行條列，優先引用原摘要唯一行首，不寫故事或轉場。
3. 找不到完整原段就依第三節「補缺口分流」標類：已有段直接指回；概念類照分流補在知識頁（或等 Gemini 草稿審稿放入）；數字法規類寫好後列進逐行核源單交 Neon。報告列 natural_key、主＋跨、分類、缺的概念、查過的錨點與落點。未補齊留 draft。齊稿依第八節凍結 review，不自批。
4. 跑第八節驗收。docs/specs/reports 下交本包報告，列章號、版本、摘要、調序與共讀理由、精選數、剩餘缺口、檢查結果及耗時。只提交本包檔案，回報 commit。
```

### Neon high 補缺口

```text
你是 Neon high。處理 docs/archive/reports-2026-12/chapter-gaps-admin.md 的 407、408、410 待補列。先讀 AGENTS.md 指定的四份知識庫文件、12-20 決定與章節製作流程。按建議位置搜尋整庫、同義詞、嵌入與前後段。逐列判斷已有可連、原段需補、確無適合頁。已有就回報精確錨點，缺才補在唯一知識頁，其他頁連結或 ::embed。保留舊錨和表鍵，不在章節稿另寫正文。
只處理清單概念。資格與特質分開核，史蒂芬先核譯名，控制技巧要能區別類型與做法，台灣案件分類須有本地資料。找不到可靠證據就標待核對、保留 pending。不可用推測填完。
用自己的結構重寫，不複製或逐句翻譯，不重製整表。事實當行附篇名與可查網址，數字、劑量、切點至少一個權威來源。法規核對官方條文、適用地與施行日期。國考答案置主文、題號保留，現行指引差異加註年份與來源。課本僅內部參考，頁面不列書名、章頁、表號或同書。重複前綴改巢狀清單。
每篇更新進度，依 AGENTS.md 跑來源掃描，重建知識庫，再跑章節編譯、baseline 與第八節檢查。交報告列修改頁、錨點、依據、受影響章版、需確認清單。交回 Helium 驗讀再換 coverage 及重算摘要。不要改已審版、清單、元件、開關或資料庫，不合併、不部署。
```

## 八、驗收與第二審

### 每章

- [ ] 機械檢查按下列順序執行。新工作區若缺 PageProps 等型別，先跑 `npx next typegen`。檢查器會將非公開稿錯誤降為警告，必須核對零警告及指定章確有 artifact。baseline 是固定 26 章樣本，其他科仍要按題庫逐章核帳。
- [ ] 人工從首節讀到末節，查父子排序、標題、零題正文、跨章歸屬、原文上下文、共讀回跳、表列、圖說和連結。逐題能指出解題段，檢視重複考點及舊制差異。導讀短且無故事。補寫後再讀所有受影響節。
- [ ] 齊稿以 draft 編譯，取 manifest.sourceDigest 填回同章 JSON，改 review 再驗。未經審核不填 reviewedBy、reviewedAt。後續改版遞增 version、換唯一 revision，回 draft 後重算再送審。已放行稿由收尾者另排換版。

```sh
node scripts/build-knowledge.mjs
node scripts/build-chapter-reading.mjs
node --test scripts/chapter-skeleton.test.mjs
node scripts/check-chapter-reading.mjs --baseline
node --input-type=module -e 'import {collect,project} from "./scripts/check-chapter-reading.mjs"; const {artifacts,warnings}=collect(project); if(warnings.length) throw Error(warnings.join("\n")); console.log(artifacts.get("404").manifest.sourceDigest)'
pnpm lint
npx tsc --noEmit
```

摘要指令的 404 換成送審章號。編譯會重建本機章節產物，先看 `.review/chapter-reading/diff.json`，按 reverse.json 找同段、同表、同題受影響章。先記錄差異再重跑。

### Helium xhigh 整科第二審

- [ ] 用 meta 的科目章號逐一對現稿與編譯產物。每章列版本、摘要、主跨題數、零題節、共讀、精選與待補數。逐章核 H2 合計及跨章 placement，整科題號聯集另計。
- [ ] 每章抽首尾、最高題量節、跨科段與易混題。全查零題、曾 pending、共讀表列、跨章精選、法規和高風險數字。對照實際原段及題解，抽中錯配就擴查該章全部精選。
- [ ] 橫向比對多章共用原段，確認單一來源、無相互矛盾或漏掉適用條件。檢查導讀語氣、目錄編號、同節重複展開與長表。記錄章號／節鍵／錨點或題號、問題、負責人及複驗結果。
- [ ] 編排退 Helium，內容證據退 Neon，程式問題交程式線。逐章寫通過或退回及依據，任何阻擋未清整科留待審。

### 每科交 Opus

- [ ] 機械重跑每章命令及骨架清單，對照整科章數，逐章確認齊稿、摘要一致、零 pending、零警告，核查異動反查表和 Git diff。確認未開放章沒有公開產物。
- [ ] 人工確認第二審問題結清。由預覽負責人分批看實際網頁，私有預覽清單上限四章。手機、桌面查長短章、目錄跳轉、表格、共讀返回、精選收合與看考題、預覽零寫入。未看項目標未驗。
- [ ] 確認第五節「開放前程式條件」兩項已上線（第一科時），並抽 3 章實際點：有內容的節「本節重點」連到章節頁且捲到正確位置、practice-only 的節仍連知識頁、未開放的章完全維持原樣
- [ ] Opus 核對使用者看過的版本及第 48 節條件，取得使用者同意後另案整科開放。本流程交付到待審為止。

## 九、行政試跑

見[試跑報告](reports/report-astra-chapter-pipeline.md)與[缺口清單](../archive/reports-2026-12/chapter-gaps-admin.md)。404 為 review 範例，405～410 僅供起稿。403 原樣保留，原導讀六行，整科複核時依新規格縮至五行內。
