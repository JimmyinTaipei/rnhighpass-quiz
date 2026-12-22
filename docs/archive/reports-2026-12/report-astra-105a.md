# 105a 閱讀介面與焦點

12-21 Astra，分支 `astra-reader-105a`，待 Neon／A 審核。指定規格見 `git show e972cd1a:docs/specs/交辦提示詞.md` 第 105 節。開工時工作樹乾淨，main 在 e972cd1a，與 259f740b 比較仍缺白底、提示及相關測試，另有後續章稿和知識索引更新。本包直接接 259f740b，請先整合該前置，保留主線新稿與放行清單。

## 實測

用 Node 22.19.0 和 pnpm dev -p 3500。截圖一律透過 scripts/shot.mjs 的 runShots，參數 `--base http://localhost:3500 --out docs/specs/reports`，獨立 Chrome profile。390×844 以觸控模擬，另兩種寬度高 900。兩次均清空偏好，頁首預設展開狀態相同，未關閉切章提示。計算清單容器內上下邊界均可見的連結。

| 路徑 | 寬度 | 控制區高，px | 完整列數 |
|---|---|---|---|
| /learn/schizophrenia | 1440、1024 | 92 → 34 | 16 → 22（共 43） |
| /learn/nursing-process | 1440 | 92 → 34 | 16 → 22（共 27） |
| /chapters/385 | 1440 | 132 → 68 | 15 → 17（全部） |
| /chapters/390 | 1440、1024 | 132 → 68 | 13 → 13（全部） |
| /chapters/390?view=quiz | 1440 | 132 → 68 | 10 → 10（全部） |

- 章節高度含第一次提示，按鈕本身 34px。長文會換行，長章名可由 title、無障礙名稱和選單讀取。[第 402 章切章](astra-105a-picker-after.png)
- SVG 以 getBoundingClientRect 的 x + width / 2 量測。1440 知識頁頁首／正文／表格的筆記由 1093／1129／1133 統一至 1113，星號由 1141／1167／1165 統一至 1157。旗子 1069。讀本章 385 的 Bevis、第四節與 390 章首依序為旗子 1077、筆記 1121、星號 1165。390 寬兩類頁面均為 254／302／350。看考題章首同讀本，題卡有獨立內距，未更動題卡。各正文欄偏差 0px，圖示 18px，熱區 44／48px。桌機段落旗子沿用滑過或聚焦才顯示。
- 公開第 385 章驗 t-5987（無引用）、t-7245（單引用）、t-7247（三引用）。章稿標題用 chapter-385#節點鍵，引用仍用 slug#anchor，整章仍用 chapter-385。同名單引用原本借用標題的操作移到回原篇旁，原筆記和收藏鍵未變。[訪客點子節筆記](astra-105a-section-after.png)。正式新增只認公開 manifest，撤下的收藏可取消，預覽沿用記憶體。測試用本機 SQLite 存取、帳號隔離與匯出，沒有寫正式帳號。
- [摘要落點](astra-105a-hash-after.png)的正文、目錄均為「重點摘要」，hash 保持 #summary。編號僅改呈現，面板與文章共用。測試含無摘要、子節與原物件不變。
- 執行 test-reader-header.mjs 的 change、range、source、quiz-441、dark、login。390 看考題可同列點答案、匯出、刷本章。改從 110-1、含跨章後[切到 391](astra-105a-header-change.png)，保留 view=quiz、from 與 xchap。匯出路徑 /print/questions?source=chapter&chapter=390&xchap=1&from=110-1，刷題 /chapters/390/quiz?xchap=1&from=110-1。[切回讀本](astra-105a-header-range.png)保留 110-1～115-1 與跨章。[來源返回](astra-105a-header-source.png)到 #cr-390-section-t-6006-questions，top 477.41px。[441](astra-105a-header-quiz-441.png)可往返舊考點。[模擬登入](astra-105a-header-login.png)與[深色考題](astra-105a-header-dark.png)只用本機瀏覽器替身。
- 實際指標點按、觸控開關筆記抽屜、全部展收及選第三列均未見殘框。桌機／觸控選節後 top 15.73／65.05px，選中列和短暫定位提示仍在。Chrome 觸控原生選單會符合 :focus-visible，分類的外層另有 focus-within。兩處點按可見描邊從 solid 2px 變為 none，保留原焦點。[Esc、Tab、Shift+Tab 再回起點](astra-105a-selectkey-after.png)恢復 2px。抽屜以鍵盤關閉同樣回焦。其他按鈕未重現，沒有改全站 outline、輸入框或選取狀態。

## 前後對照

| 情境 | 修改前 | 修改後 |
|---|---|---|
| 護理過程 1440 | [前](astra-105a-learn-1440-before.png) | [後](astra-105a-learn-1440-after.png) |
| 護理過程 390 | [前](astra-105a-learn-390-before.png) | [後](astra-105a-learn-390-after.png) |
| 思覺失調症 1440 | [前](astra-105a-long-1440-before.png) | [後](astra-105a-long-1440-after.png) |
| 思覺失調症 1024 | [前](astra-105a-long-1024-before.png) | [後](astra-105a-long-1024-after.png) |
| 思覺失調症 390 | [前](astra-105a-long-390-before.png) | [後](astra-105a-long-390-after.png) |
| Bevis 表格 1440 | [前](astra-105a-bevis-1440-before.png) | [後](astra-105a-bevis-1440-after.png) |
| Bevis 表格 390 | [前](astra-105a-bevis-390-before.png) | [後](astra-105a-bevis-390-after.png) |
| 護理的範圍 1440 | [前](astra-105a-scope-1440-before.png) | [後](astra-105a-scope-1440-after.png) |
| 護理的範圍 390 | [前](astra-105a-scope-390-before.png) | [後](astra-105a-scope-390-after.png) |
| 390 讀本 1440 | [前](astra-105a-read-1440-before.png) | [後](astra-105a-read-1440-after.png) |
| 390 讀本 1024 | [前](astra-105a-read-1024-before.png) | [後](astra-105a-read-1024-after.png) |
| 390 讀本 390 | [前](astra-105a-read-390-before.png) | [後](astra-105a-read-390-after.png) |
| 390 看考題 1440 | [前](astra-105a-quiz-1440-before.png) | [後](astra-105a-quiz-1440-after.png) |
| 390 看考題 390 | [前](astra-105a-quiz-390-before.png) | [後](astra-105a-quiz-390-after.png) |
| 441 未公開 1440 | [前](astra-105a-old-1440-before.png) | [後](astra-105a-old-1440-after.png) |
| 441 未公開 390 | [前](astra-105a-old-390-before.png) | [後](astra-105a-old-390-after.png) |
| 深色原篇 1440 | [前](astra-105a-dark-1440-before.png) | [後](astra-105a-dark-1440-after.png) |
| 深色原篇 390 | [前](astra-105a-dark-390-before.png) | [後](astra-105a-dark-390-after.png) |
| 滑鼠選節  | [前](astra-105a-mouse-before.png) | [後](astra-105a-mouse-after.png) |
| 觸控選節  | [前](astra-105a-touch-before.png) | [後](astra-105a-touch-after.png) |
| 鍵盤回焦  | [前](astra-105a-keyboard-before.png) | [後](astra-105a-keyboard-after.png) |
| 觸控範圍  | [前](astra-105a-range-before.png) | [後](astra-105a-range-after.png) |
| 觸控分類  | [前](astra-105a-filter-before.png) | [後](astra-105a-filter-after.png) |

[手機 Bevis 表格含完整標題](astra-105a-mobilebevis-after.png)。前後對照圖固定在引用段起點，手機頂欄會蓋到第一行。開發版可能出現 Next 標記。

## 檢查與界線

- node --test --test-concurrency=1 跑 test-chapter-reading、access、r4、r6、r7、chapter-answers、reader-entry、notes-targets 共 111 項通過。pnpm lint 為 0 錯誤、13 既有警告。npx tsc --noEmit、node scripts/check-ui.mjs、node scripts/supabase-usage-audit.mjs --strict、node scripts/docs-sync-check.mjs --base main 均退出 0。文件 85 頁，既有 c3-30-gemini、c3-community-gemini、c3-gemini-技能缺對應程式。同步文件見下表。
- 3,000 人瀏覽新增 Supabase／D1 自動讀寫均為 0。登入讀本沿用每人一次 D1 筆記摘要，共約 3,000 次。每人另開一節筆記約 3,000 次內容讀取，各存一筆為 3,000 次既有儲存流程，各點一次星號為 3,000 次 Supabase 寫入。公開節點驗證讀靜態 manifest，沒有新增資料表查詢。
- 本機 D1 原先缺 comments 表，getCommentCounts 500，未驗留言數，未建表。未驗真機、正式登入、真實收藏寫入、管理員私稿、完整 PDF 檔或正式交卷。匯出與刷題本包核對連結。深色和長文用 Chrome，未逐篇覆蓋。請 A 複核新目標與前置整合，無其他待決事項。

## 異動

截圖逐張列於上方。本報告記錄驗收結果。

- `docs/specs/checklist.md`　登記待審
- `docs/網站/UI/元件橫向比較.md`　分段切換適用範圍
- `docs/網站/UI/設計規範.md`　尺寸與焦點規則
- `docs/網站/導覽/目錄.md`　目錄桌機與觸控差異
- `docs/網站/收藏/個人筆記.md`　節點筆記與讀回
- `docs/網站/收藏/收藏知識頁.md`　收藏鍵及失效處理
- `docs/網站/閱讀/知識頁.md`　摘要編號與定位
- `docs/網站/閱讀/章節頁.md`　章首、操作列與節點行為
- `scripts/test-notes-targets.mjs`　SQLite 目標讀寫與權限
- `scripts/test-reader-entry.mjs`　分組和摘要回歸
- `scripts/test-reader-header.mjs`　瀏覽器入口及同列驗證
- `src/app/(site)/chapters/[chapterId]/page.tsx`　章首入口與匯出位置
- `src/app/(site)/favorites/page.tsx`　補上節點收藏連結
- `src/app/globals.css`　目錄與工具列共用樣式
- `src/components/learn/ArticleShell.tsx`　固定目錄篇名
- `src/components/learn/ArticleView.tsx`　正文顯示編號
- `src/components/learn/CollapsibleSection.tsx`　略過空編號間距
- `src/components/learn/FilterSheet.tsx`　分類下拉焦點
- `src/components/learn/KnowledgeToolbars.tsx`　共用工具列與空欄
- `src/components/learn/ScrollableTable.tsx`　表格移除額外右距
- `src/components/learn/toc.ts`　呈現層編號函式
- `src/components/notebook/KnowledgeFavoriteList.tsx`　節點取消收藏名稱
- `src/components/reading/ChapterActions.tsx`　刷題靠右及匯出短標
- `src/components/reading/ChapterPassage.tsx`　同名引用保留原操作
- `src/components/reading/ChapterPicker.tsx`　全名提示與選單寬度
- `src/components/reading/ChapterReader.tsx`　大節子節獨立目標
- `src/components/reading/ChapterTools.tsx`　回報、筆記與收藏分流
- `src/components/reading/ReadingSidebar.tsx`　常駐目錄作用域
- `src/components/reading/SittingControls.tsx`　範圍選單指標焦點
- `src/components/reading/ViewControls.tsx`　章節題目操作排列
- `src/components/shell/TocHeader.tsx`　固定控制列類別
- `src/components/ui/select-focus.ts`　選單鍵盤焦點恢復
- `src/lib/actions.ts`　新增收藏驗證
- `src/lib/chapter-reading/section-target.ts`　公開 manifest 驗證
- `src/lib/knowledge-favorites.ts`　解析節點與分組
- `src/lib/notes/actions.ts`　限制 AI 來源
- `src/lib/notes/origins.ts`　收藏本及匯出定位
- `src/lib/notes/targets.ts`　核對筆記所屬章節
