# 第二階段筆記交接｜2026-12-13

B 製作完成，**待 A 審查**。請先審 U1-b0 與 U1-b5，兩包涉及本人資料、權限與寫入，須由非製作者審查。未合併、未部署、未開放。起點為 main `112a8581`，分支依下表依序相接，交接文件與截圖集中放在 `codex-u1-b5` 最後一筆文件提交

## 分包與審查重點

| 包與報告 | 分支 | 程式提交 | 驗收與判斷 |
| --- | --- | --- | --- |
| [U1-b0](report-U1-b0.md) | codex-u1-b0 | 7e14d853 | 驗證靜態 ID 與科目、限制本人及來源、共用額度。A 請連同 b5 的授權整理一起看 |
| [U1-b1](report-U1-b1.md) | codex-u1-b1 | 652a9de0 | 頁首一顆按鈕，整篇與段落總覽共用 Sheet，Esc 後焦點回原入口 |
| [U1-b2](report-U1-b2.md) | codex-u1-b2 | c12af39c | 段落單一圖示，觸控模擬量得 48px。引用不重掛，合併常考點歸父段 |
| [U1-b3](report-U1-b3.md) | codex-u1-b3 | 8750d6f5 | 工具列與放大閱讀內文共用，巢狀 Sheet 掛在 reader 的 dialog 內 |
| [U1-b4](report-U1-b4.md) | codex-u1-b4 | 55a03a92 | 兩類獨立表格均可用，沒有星號的純 PDF 表也有入口 |
| [U1-b5](report-U1-b5.md) | codex-u1-b5 | 7bb0bbd0 | 多來源與科目篩選、搜尋、就地編刪、定位及匯出。A 請核對來源關閉後的權利、返回白名單與輸出轉義 |

## 環境與限制

- 獨立 worktree `../rnhighpass-quiz-h`，開工時乾淨，依指定方式連結兩個環境檔、獨立安裝套件。Node 22.19.0，pnpm install --frozen-lockfile --prefer-offline 成功，未執行 build
- 只開一台 127.0.0.1:3400。未修改公開開關，筆記及 AI 全部 false。未改 0001、D1 結構、正式 Supabase 或正式資料。未執行 migration
- 本機 Chrome 獨立 profile，使用 `scripts/shot.mjs` 的暫存副本，增加 CDP Network 事件記錄，輸出目錄 `--out docs/specs/reports`。知識頁與表格使用實際路由。收藏本以 `/dev/favorites?tab=notes` 掛載實際 BookSection，測試身分與本機 SQLite 替代外部驗證及 D1 binding，沿用 0001 與觸發器。瀏覽器和伺服器使用假帳號，Supabase URL 指向本機，未實測正式 OAuth、遠端 D1 或實體手機。測試替身已移除，最後檢查使用提交版程式
- 320 對表均有效且鍵值唯一。389 張比較表扣除配對後是 69 張純 PDF，規格中的 90 為舊數量。接受清單中含中文的 ID。跨科文章以第一個章節所屬科目為主，無對應歸未分類。配對表優先使用比較表指定科目，否則取來源文章。請 A 核對這項科目選擇
- 維持資料關閉後的管理權。內容頁讀寫與 AI 依來源驗證。收藏本可查本人既有資料，已關閉來源可唯讀、匯出和刪除，不能修改。未實作自由筆記、螢光筆或知識庫與表格 AI

## DevTools Network 與資料庫查詢

[原始欄位、請求 ID、回應狀態、伺服器對照與互動結果](u1-batch-network.json) · [對應測試頁](u1-network-light-1440.png)

在 `/learn/transfusion-reactions` 計算 DOM 得 10 個段落標題、3 個表格工具列。首屏 3 個 POST 中只有 1 個是筆記摘要，沒有內文請求。Next 開發伺服器記錄一次 getPageNoteTargets，本機 SQL 計數一次。另以單元測試攔截 prepare 執行，確認單一陳述式且未選取 body_gz

| 時機 | CDP requestId | Next 動作 | HTTP |
| --- | --- | --- | --- |
| 首屏 | 71748.157 | recordLastVisit，既有閱讀紀錄 | 200 |
| 首屏 | 71748.158 | getPageNoteTargets，整頁摘要與額度 | 200 |
| 首屏 | 71748.159 | listFavoriteIds，既有收藏 | 200 |
| 點「血品種類與時效」後 | 71748.164 | getTargetNotes，僅讀 transfusion-reactions#products | 200 |

摘要使用索引比對本人、來源、完整 slug、段落前綴範圍與正規化表格 ID 集合。空頁透過 LEFT JOIN 仍能拿到總額度。17 次知識頁和表格頁截圖載入逐次檢查，均只有 1 次摘要、開目標後才有 1 次內文請求。此為本機 SQL 次數與 HTTP 觀測，未量測正式 D1 計費讀列

## 操作驗收

- 從「產科護理概論」內嵌表新增測試筆記，在[放大閱讀修改](u1-flow-create.png)，再至[獨立比較表確認刪除](u1-flow-delete.png)。三處鍵值均為 `kb-obstetric-nursing-foundations-care-models-comparison`，正式頁為 `/tables/tbl_obs_ch01_care_models`。同頁切至閱讀器及重開只讀一次內文，焦點回到觸發鈕，刪除確認預設聚焦取消。另驗 [純知識表](u1-flow-kb.png) 和 [純 PDF 表](u1-flow-pdf.png)
- [段落總覽](u1-flow-overview.png) 只列標題與則數。[Esc 實測](u1-flow-esc.png) 後焦點回到文章筆記。[觸控模擬](u1-flow-touch.png) 無 hover 時圖示可見、點擊高度 48px
- [收藏本](u1-flow-book.png) 先選知識庫再搜尋「時間軸」，只留一組，原文連結帶 returnTo 和 #history。點入後標題距視窗頂端約 16px，[站內返回](u1-flow-return.png) 回到筆記分頁並保留 kb。第一次實測發現返回重用舊 props，已修正並重測。搜尋字詞不進網址
- 本機擷取下載檔名及 Blob，檔名為「多保命筆記-20261213.md」，五組皆在，依科目分組並標明來源與正式網址。[就地編輯與刪除](u1-flow-bookedit.png) 後 5 組降為 4 組，單頁無額外清單查詢
- Chrome 測試批次無 console error 或頁面例外。截圖的 DEV 預覽外框、測試帳號和內容不代表正式資料

## 1440 與 390 淺深色截圖

| 功能 | 1440 淺色 | 1440 深色 | 390 淺色 | 390 深色 |
| --- | --- | --- | --- | --- |
| 整篇 | [查看](u1-b1-light-1440.png) | [查看](u1-b1-dark-1440.png) | [查看](u1-b1-light-390.png) | [查看](u1-b1-dark-390.png) |
| 段落 | [查看](u1-b2-light-1440.png) | [查看](u1-b2-dark-1440.png) | [查看](u1-b2-light-390.png) | [查看](u1-b2-dark-390.png) |
| 放大閱讀／手機內嵌 | [查看](u1-b3-light-1440.png) | [查看](u1-b3-dark-1440.png) | [查看](u1-b3-light-390.png) | [查看](u1-b3-dark-390.png) |
| 獨立比較表 | [查看](u1-b4-light-1440.png) | [查看](u1-b4-dark-1440.png) | [查看](u1-b4-light-390.png) | [查看](u1-b4-dark-390.png) |
| 收藏本 | [查看](u1-b5-light-1440.png) | [查看](u1-b5-dark-1440.png) | [查看](u1-b5-light-390.png) | [查看](u1-b5-dark-390.png) |

## 3,000 人用量估算

| 來源 | 假設 | 每日操作 | 每日資料列 |
| --- | --- | ---: | --- |
| 摘要 | 每人 10 篇、5 張獨立表，每頁 0–20 列筆記及最多 4 列額度資料 | 45,000 | 筆記約 90 萬讀列以內，額度最多 18 萬讀列 |
| 內文 | 每人打開 8 個不同目標，每次約 1–5 列 | 24,000 | 約 2.4–12 萬讀列 |
| 異動 | 每人新增、修改或刪除共 3 次，含觸發器 | 9,000 | 約 18,000 寫列，另有設定、額度與目標讀取 |
| 收藏本 | 每人 300 則，額外一次搜尋、篩選、翻頁或匯出 | 每項 3,000 | 每項約 90 萬讀列。編刪跨頁重排需另讀 |

摘要與內文合計按上述高值約 120 萬讀列／日。此處列的是情境估算，未計索引維護、實際掃描、重試或原有題卡流量。共用 gzip 1 MiB，單則未壓縮 8 KiB。沿用既有登入與 DEV 驗證，新增 Supabase 資料表查詢 0

## 指令結果

| 指令 | 結果 |
| --- | --- |
| pnpm lint | 0 錯，只有 scripts/table-merge.mjs:34 舊有 normalizeCell 未使用警告 |
| npx tsc --noEmit | 通過。乾淨 worktree 先以 pnpm exec next typegen 生成路由型別 |
| node scripts/check-ui.mjs | 無增加，深色兩組宣告一致 |
| node scripts/supabase-usage-audit.mjs --strict | 通過，白名單外內容表和未分類呼叫 0 |
| node scripts/docs-sync-check.mjs | 結束碼 0。68 頁，14 項需修正。與 main 比對相同，均是 docs/知識庫/c2-*.md 缺少對應程式，未改其他批次文件 |
| node scripts/test-notes-targets.mjs | 5/5，含來源權限、非法目標、隔離、匯出轉義、全部比較表清單 |
| 鎖檔內 esbuild 打包 scripts/test-notes-access.ts、test-notes-book.ts 後 node --test | 14/14，含 10,240 組權限與跨來源重名、分頁及局部更新 |
| node scripts/test-notes-format.mjs 與 node scripts/test-notes-titles.mjs | 格式、純文字、對比及題目標題 4 項通過 |
| scripts/test-notes-d1.ts、test-notes-collection.ts | 暫存 SQLite 測試介面執行通過。超額、縮小、刪除、清除及 300 則搜尋分頁，5 次搜尋 39–73 ms，僅供本機參考 |
| git diff --check | 通過 |

同步更新個人筆記支援表、收藏本、收藏知識頁、收藏表格、知識頁、知識面板、比較表、知識庫表格、返回規則、UI 元件、帳號同步、額度與容量、刪除我的資料。其餘命中的題目對照、動態、通知、後台改題與跨裝置數字規則未變

## 收工

3400 已關閉，lsof 查無監聽。僅移除本 worktree 的 .next。保留分支與 worktree 供 A 檢查，無需使用者另做操作。請 A 在各包報告補審查紀錄後決定後續
