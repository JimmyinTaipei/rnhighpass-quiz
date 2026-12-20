# 第 63 節｜章節頁開放前程式條件

分支 `astra-cr-open-links`，基準 `main@bfcec8aa`，待 A 審。未合併、未發布。指定工作區的章節稿、知識正文、題庫和 `approved.json` 均未改動，公開清單為空。全程使用本機 Auth、Supabase、D1 替身，未連正式資料庫。

## 本節重點與章首

- `chapter-sources.mjs` 編譯每章時，從已核對題庫的編排節取 primary、shared，按 key 取回同次編譯的錨點和節名。對照不參與來源摘要。建置腳本只把已放行或列入預覽的章寫到伺服器端 `src/lib/chapter-reading/generated/section-links.json`，避免未開放稿件進入公開靜態檔。執行 `node scripts/build-chapter-reading.mjs` 可重建。
- 考題頁重用 `getChapterReadingAccess` 與 `resolveChapterReadingRoute`。按章號、natural_key 查表並遞迴傳給子節，未增加 Supabase 或 D1 查詢。即使原來沒有知識膠囊，有對照仍可讀本章。既有膠囊收進預設關閉的「原文出處 N 段」。未開放、無對照、pending 及 practice-only 維持原呈現。
- 連結使用 `/chapters/<id>#cr-<id>-section-<key>`，DEV 加上既有預覽參數。停用 Next 自動捲動及預抓，由 ChapterReader 的 focusHash 逐大節載入、展開、聚焦和捲動。公開章頁首隱藏「考點總覽」，DEV 保留，舊考點路由與分段失敗退路均保留。
- 403 假放行測試涵蓋 15 個 primary、8 個 shared、2 個 practice-only（mixed、mixed-quiz），並驗證鄰章、空清單、DEV 與頁首。

## 整科放行

`node scripts/approve-chapters.mjs 06_行政 --dry-run` 只檢查，移除 `--dry-run` 才寫入。題庫 meta 決定應有章號，collect 驗證編排及凍結摘要。整科需齊稿、全為 review、零 pending。通過後填審核角色「章節審核者」與臺北日期 YYYY-MM-DD，保留原摘要、版本與 revision。最後把 version 和 revision 加入清單，保留其他科。建置時才把摘要帶入執行期索引。寫檔例外會嘗試還原原檔。

本工作區只試跑，403～410 共 8 章通過。實際寫入只在獨立暫存副本，重建及 baseline 回報公開 8 章、零警告。正式放行仍待 A 審核及另行操作，沒有排程。

## 驗收紀錄

- Node 22.19.0。依第八節執行 build-knowledge（434 篇、9,210 題）、build-chapter-reading（公開 0、預覽 2）、chapter-skeleton.test（7/7）、check-chapter-reading --baseline（26 章、聯集 2,182 題、零警告），另以 collect 逐一讀取 385～410 的 manifest.sourceDigest，全部存在、無警告。
- 首次編譯相對本機舊快取新增 24 章紀錄，390 不變，403 摘要改為 `0d296a4e4e66c9fb7ba9d913fb68601e75c31ede3bca5f73c04ae5b091b483a6`。403 的 26 個差異鍵經 reverse.json 反查涉及 385、402、403、405～410。這是舊快取與目前稿件的差異，暫存副本切換核准狀態後摘要異動 0 章。
- `node --test scripts/test-chapter-reading{,-access,-r4,-r6,-r7}.mjs scripts/test-chapter-answers.mjs` 共 79/79。放行測試在暫存資料夾驗證試跑、寫入、拒絕重跑和末章異常不部分寫入。
- `pnpm lint` 0 錯誤，5 個原有警告（e3-zero-check 4、table-merge 1）。`npx tsc --noEmit`、check-ui、supabase-usage-audit --strict 通過。docs-sync-check 退出碼 0，列出 3 個既有缺少程式對應的文件（docs/知識庫 下的 c3-30-gemini、c3-community-gemini、c3-gemini-技能），本次同步更新網站的章節頁說明。

## 開關與 HTTP 比對

「開關打開」單獨提交，僅將 `config.ts` 的 CHAPTER_READING_PUBLIC、CHAPTER_READING_RENDERER_READY 設為 true。使用本機 Next 正式建置與 next start，未開 dev server。三次建置均成功，CSS 最佳化有既有的 8 則 `::highlight` 警告。

| 版本 | 驗證內容 |
|---|---|
| main 基準、雙開關關閉、空清單 | 在暫存副本留存訪客與會員的頁面 HTML 摘要 |
| 分支雙開關開啟、空清單 | 每種身分比對 11 科總覽及 162 章各三種網址（預設、看考題、legacy 考點），各 497 頁，共 994 筆一致。比對 body，略過串流腳本、link 和 HTML 註解。範圍為開關涉及的科目與章節頁 |
| 暫存副本、雙開關開啟、行政全科 | `node scripts/test-chapter-reading-http.mjs --admin-only` 逐科核對章節卡，逐章檢查預設與考題頁。訪客和一般會員均只開放 403～410，其他 154 章維持舊版。公開章查驗摘要、頁首、考題連結及末組分段 API |

重跑空清單比較時，先用本次 HTTP 腳本對關閉版建置執行 `--save-html <暫存檔>`，再對開啟版執行 `--compare-html <同一檔>`。基準副本取自本次改動前，當時只加入擷取摘要的函式。原有測試使用本機假 token，proxy 的 getClaims 會記錄降級警告。章頁由 auth.getUser 判斷身分，測試逐章檢查考題頁回應確實含會員 ID，訪客則不含。初次共用測試替身時，瀏覽器背景請求混入唯讀斷言。分開重跑後兩組 HTTP 測試都退出 0，390／403 的 HTML、RSC、分段、精選、定位與預覽拒絕驗證全過，替身只收到 GET。

## DEV 實測與截圖

`node scripts/test-chapter-reading-http.mjs --links-shots`，本機管理員替身，1440 × 900、淺色。兩次實點都選首組以外的子節，確認焦點、視窗位置及 DEV 標記，瀏覽器 consoleErrors 與 exceptions 皆空。

- 390 的原文 2 段預設收合。點擊後定位 `#cr-390-section-assessment`，頂端距視窗約 96 px

![390 基護看考題](astra-cr-open-390.png)

- 403 的原文 6 段預設收合。點擊後定位 `#cr-403-section-systems`，頂端距視窗約 304 px

![403 行政看考題](astra-cr-open-403.png)
