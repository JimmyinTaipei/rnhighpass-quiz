# 11_社區 第二審編排阻擋項修正報告（H-1～H-9）

- 執行者：Antigravity Helium high
- 日期：2026-12-21
- 工作區與分支：`/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h`／`helium-fix-comm`（基於 `main` `778e0d46`）
- 對應審核報告：[report-comm-second-review.md](report-comm-second-review.md)
- 範圍說明：修正全部編排阻擋項 **H-1～H-9**（共 9 章升版 `v1 → v2`、`rev-<id>-2`），補寫 1 段純概念「老化學說」（置於 `older-adult-chronic-disease.md` 的 `## 綜合考題 {#questions}` 之前，**零連動影響**）；未更動 `approved.json`、`preview.json`、題庫、元件、設定與任何已放行 39 章或精神科已放行知識頁。

---

## 一、H-1～H-9 逐項修正明細

| 編號 | 章號／節鍵 | 原問題 | 修正方式 | 備註 |
|---|---|---|---|---|
| **H-1** | **480～486** | 7 章 JSON 漏填 `"intro"`，編譯 `manifest.intro` 為 `[]` | 七章皆補填 `"intro": "<id>/intro.md"` | 編譯後 `manifest.intro` 皆為 **5 行非空** |
| **H-2** | **485** `t-8526`、`t-8527`、`t-8528` | 漏連既有原段（淋病、狂犬病、漢他病毒、流感、SARS、MERS） | ① `t-8526` 新增 `t-8526-6` → `sexually-transmitted-infections#neisseria-gonorrhoeae`；② `t-8527` 新增 `t-8527-4` → `rna-viruses#rabies-virus`、`t-8527-5` → `rna-viruses#rabies-pep`、`t-8527-6` → `rna-viruses#hantavirus`；③ `t-8528` 新增 `t-8528-4` → `respiratory-viral-infections#influenza-virus`、`t-8528-5` → `respiratory-viral-infections#sars-cov`、`t-8528-6` → `respiratory-viral-infections#mers-cov` | 全數唯讀引用，依節名順序安插，未改知識頁 |
| **H-3** | **480** `t-8467`、`t-8470` | `t-8467` 精選 `112-1_PC_078`（HbA1c `< 7%`）缺 `#labs`；`t-8470` 精選 `112-2_PC_078`（每週 150 分鐘中強度有氧）缺運動量段 | ① `t-8467` 新增 `t-8467-5` → `diabetes#labs`（`sharedAt: null`）；② `t-8470` 新增 `t-8470-3` → `older-adult-chronic-disease#lifestyle`（`sharedAt: "t-8466-1"`） | `#lifestyle` 含「每週 ≥ 150 分鐘中度；減重以有氧運動為主，不必高強度」；採 `sharedAt` 避免同章重複展開 |
| **H-4** | **481** `t-8483` | 精選 `114-3_PC_048` 考喘息服務部分負擔比率（16%/5%/0%），未連 `#copayment` | `t-8483` 新增 `t-8483-7` → `long-term-care-services#copayment`（`sharedAt: null`） | 置於 `#respite` 後 |
| **H-5** | **482** `t-8498` | 精選 `105-1_PC_030`（不可隨意停藥）僅在 `#exam-points`，未見於 `#prevention-levels` | 經查 `community-mental-health.md` 無其他非 `#exam-points` 正文段涵蓋該句；**不改動精神科已放行知識頁**，將 `t-8498` 精選 `105-1_PC_030` 改換為 **`108-2_PC_034`**（次級預防＝對自殺者給予危機處置，直接命中 `#prevention-levels` 表列「次級」） | 與同節既有 `106-2_makeup_PC_002`、`113-1_PC_022`（皆考三級預防）互補且章內無重複 |
| **H-6** | **483** `t-8506` | 漏連既有 `environmental-food-hygiene#school-environment` | `t-8506` 新增 `t-8506-6` → `environmental-food-hygiene#school-environment`（`sharedAt: null`） | 原本全庫章節稿皆未展開此段，無重複展開 |
| **H-7** | **486** `t-8532` | 跨章題 `108-1_PC_073`、`110-2_PC_069` 考校園環境標準，漏連 `environmental-food-hygiene#school-environment` | `t-8532` 新增 `t-8532-3` → `environmental-food-hygiene#school-environment`（`sharedAt: null`） | 同章零重複展開；備註 `t-8532` 原為 `0+2` 跨章有題節（非零題） |
| **H-8** | **479** `t-8456`（連動 `t-8457`） | 漏連 `#dependency`、`#aging`，且全庫查無「老化學說」專段 | ① `t-8456` 新增 `t-8456-2` → `vital-statistics#dependency`、`t-8456-3` → `older-adult-chronic-disease#aging`（`sharedAt: null`）、`t-8456-4` → `older-adult-chronic-disease#aging-theories`（`sharedAt: null`）；② 將 `t-8457-1` 改為 `sharedAt: "t-8456-3"`、`coverage: "shared"` 維持同章零重複展開；③ 搜尋全庫確認無「老化學說」專段後，於 `content/knowledge/care/older-adult-chronic-disease.md` 新增純概念 `## 老化學說 {#aging-theories}`（程式化／磨損／自由基／交錯聯結＋撤離／活動／連續理論＋Erikson 統整 vs. 絕望並連 `[[psychodynamic-theories#erikson]]`） | **重要細節**：初放於 `#aging` 與 `#frailty` 之間時導致 `#frailty`～`#pitfalls` 節號後移（連動影響已放行 `386`、`475`、`478` 摘要）；已改置於 `## 綜合考題 {#questions}` 之前，確保已放行 39 章與未改動章節 `sourceDigest` **完全不變** |
| **H-9** | **474** `t-8406` | 精選 `107-1_PC_055`（臺灣總人口性比 2013 低於 100）屬 `t-8397` 範疇，不在 `#data-sources`／`#taiwan-now` | 將 `107-1_PC_055` 移出 `t-8406.practiceIds`（改為 `[]`） | `t-8406` 本章僅此 1 題主章題（另 2 題為跨章題）；維持整科「跨章精選 0 題」一致性 |

---

## 二、升版與新版 `sourceDigest`（11_社區 15 章）

9 個異動章均依規範遞增 `version`（`v1 → v2`）、更新 `revision`（`rev-<id>-2`），先回 `draft` 編譯取得最新 `sourceDigest` 後再改回 `review`（未填 `reviewedBy`／`reviewedAt`）：

| 章 | 版本 | Revision | 狀態 | `intro` 行數 | 新版 `sourceDigest` | 異動 |
|---|---|---|---|---:|---|---|
| 472 | v1 | `rev-472-1` | `review` | 5 | `6c53d361ff07f7aa7f37d0b87dde8c961e0ceedaf5a82c89632670fcf823296a` | 未改 |
| 473 | v1 | `rev-473-1` | `review` | 5 | `1d0f880bf303788125f9d7cf9f3178de8541850dc0214548027d54f016ab7309` | 未改 |
| **474** | **v2** | **`rev-474-2`** | `review` | 5 | `4a6761a0e830c93285c15e3cb1377e75937c4d197b586a1c0ad266a8000ec9c6` | H-9 |
| 475 | v1 | `rev-475-1` | `review` | 5 | `545c7ddac0bcf2f4084c4003750286fa20a9ba5f21de8ce61d47c30c36926af5` | 未改 |
| 476 | v1 | `rev-476-1` | `review` | 5 | `3b55a951e1e5c7eaee39604c2b4be86efa0df7beb2357a1e00101b40284e2c01` | 未改 |
| 477 | v1 | `rev-477-1` | `review` | 5 | `6a4821a61976d692821d3829e956cbc474d869c4a8d9704f084af18335569ff4` | 未改 |
| 478 | v1 | `rev-478-1` | `review` | 5 | `c14bed002b9719a27796a5e32c19680dde998683f011f9618b11a903b46c72b2` | 未改 |
| **479** | **v2** | **`rev-479-2`** | `review` | 5 | `012996c61bb656d4534add2a3646fb6e0bc26159e13abf25be3f7fc5d78c19a4` | H-8 |
| **480** | **v2** | **`rev-480-2`** | `review` | 5 | `9300216b2ab5ef70ab4b60171249bd556577d55476b28c3d533870c2b6763faf` | H-1、H-3 |
| **481** | **v2** | **`rev-481-2`** | `review` | 5 | `3ee4b0ba22f4d6e1e4a9195ba86e65373a18b259cff9dfce930a2ea48d3ac126` | H-1、H-4 |
| **482** | **v2** | **`rev-482-2`** | `review` | 5 | `61c737572b088b42e7e941425e02b22455a5c7f38943db18ff31c236b4868f88` | H-1、H-5 |
| **483** | **v2** | **`rev-483-2`** | `review` | 5 | `b83a9e6a8636ce9c2d34c84dcffb3c49e18a2e0422283cd5deb53c341dfe2a72` | H-1、H-6 |
| **484** | **v2** | **`rev-484-2`** | `review` | 5 | `7b834589bf8ac83309ddd9841c42f9900d7c42c2ebdc5f6823c3513e0878c9e8` | H-1 |
| **485** | **v2** | **`rev-485-2`** | `review` | 5 | `2f88ddddd2a99257b34265835b28ea59912108c30f749267d650d4c374d8d6ac` | H-1、H-2 |
| **486** | **v2** | **`rev-486-2`** | `review` | 5 | `d627f6567e7585027373edb605cfbd9c3cd4e5f285fff12aefb51c648b9646b8` | H-1、H-7 |

---

## 三、完整驗收結果

| 指令 | 結果 | 備註 |
|---|---|---|
| `python3 scripts/normalize-punctuation.py content/knowledge/care/older-adult-chronic-disease.md` | 通過 | 0 檔、0 行變動、0 括號內有括號（已將英文專用括號改半形） |
| `node scripts/build-knowledge.mjs` | 通過 | 434 篇、6338 知識點（+1）、4677 條連結（+1）、62 嵌入、3209 考題欄位；162/162 章涵蓋；9210 題一致 |
| `python3 scripts/source-scan.py` | 通過 | `{'無重疊': 434}`（本機無 `相關資源/` 匯出檔，僅查形似字元，0 命中） |
| `node scripts/build-chapter-reading.mjs` | 通過 | 公開 39、預覽 2、來源異動僅 `['474','479','480','481','482','483','484','485','486']` |
| `node --test scripts/chapter-skeleton.test.mjs` | 通過 | 7/7 通過 |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | 12-20 核帳 26 章 1860＋543，聯集 2182 題，放行 39 章，警告 0 筆 |
| 嚴格 `collect(project)`（含空區塊、`intro` 與公開產物檢查） | 通過 | **0 警告、0 空區塊**、15/15 `manifest.intro` 皆為 5 行非空、`472～486` 均無公開產物、摘要全符 |
| `npx tsc --noEmit` | 通過 | 0 錯誤 |
| `npm run lint` | 通過 | 0 錯誤、5 既有腳本警告（`e3-zero-check.mjs` 4、`table-merge.mjs` 1） |

---

## 四、後續移交

- 編排阻擋項 **H-1～H-9** 已全部結清，停等 A 複驗。
- 內容與核源項目（**N-1～N-8**，詳見二審報告）及程式線項目 **C-1** 依既定分工另案處理；全數結清前 `11_社區` 維持 `review` 待審、不進 `approved.json`。
