# B2 逐頁套用：分組、分工與交辦 prompt

> 建立：2026-12-04（Opus 規劃）｜上層：[ui-system](ui-system.md) 第七節、[launch-plan](../launch-plan.md) 工作包 B2
> 之後順序（使用者 2026-12-04）：**B2 → D1 作答紀錄瘦身 → C2 表格**
> 分工原則：規格明確、可用截圖與 `check:ui` 逐項驗收的組交 Antigravity Neon；動到作答流程、知識頁排版、資料層的由 Opus 做。一次交一組，Opus 審過再交下一組

## 一、開工前要先完成的事（A、B1 收尾）

| # | 項目 | 狀態 | 誰 |
|---|---|---|---|
| 1 | B1（token、元件、`/dev/ui`、規範、護欄） | ✅ 已 commit（14ac981、f4ac2a9） | — |
| 2 | 規格 A（題數口徑、科目頁方案 A、章節頁跨章收錄、左側目錄改版） | 已實作、**未 commit**，等使用者看截圖挑退回項 | 使用者看截圖 → Opus commit |
| 3 | 規格 A 第二節單題來源寫法（`question-label.ts`） | 未做，原定下一輪 | Opus，B2 第 4 組前做完 |
| 4 | `check:ui` 基準更新（目前各項都比基準少） | 未做 | Opus，隨第 2 項一起 commit |
| 5 | 部署：f4ac2a9 之後的 UI 改動都還沒上線 | 未部署 | Opus，第 2 項 commit 後一起部署 |

**第 2 項沒 commit 前不要交出任何一組**：工作區有 38 個已改檔，交辦的 AI 會把兩批改動混在一起，審核時分不出來

## 二、各組狀態與分工

| 組 | 頁面 | 現況 | 交給 | 順序 |
|---|---|---|---|---|
| 1 | 外框 | ✅ 完成（55283a3） | — | — |
| 2 | 首頁、我的、統計、隱私、回報 | 未做 | **Neon** | 第 1 批 |
| 3 | 科目、章節、考點地圖、側欄樹 | 規格 A 那一輪已大部分改完；`ChapterMap`、`TopicSection` 還有舊字級 | Opus（併在第 2 項 commit 後順手收） | 第 1 批同時 |
| 4 | 題卡、刷題設定、作答、結果 | 作答頁與刷題頁 2026-12-03 已仿後醫；**作答頁工具列、下方按鈕、結果頁還在討論** | Opus（作答流程改什麼要先問使用者） | 使用者決定後 |
| 5 | 知識庫列表、系統頁、類型頁 | 未做 | **Neon** | 第 2 批 |
| 6a | 比較表清單、表格頁、表格彈窗 | 未做 | **Neon** | 第 3 批 |
| 6b | 知識頁、知識面板、延伸學習、`.kb-*` | 未做 | Opus（核心閱讀頁；`LabeledFigure` 標籤位置不能動） | 第 3 批同時 |
| 7 | 搜尋 | ✅ 搜尋整合已用新元件重寫（6bb00ef） | — | — |
| 8 | 我的題本、收藏、列印頁 | 未做 | **Neon**（列印頁要附 PDF 預覽截圖） | 第 4 批 |
| — | 管理者頁（`/admin`、編輯表單） | 只有管理者看得到 | 不做，發布後再說 | — |

估計工作量：Neon 四批各約半天到一天；Opus 審核每批約 30 分鐘

## 三、每批交辦的共同規則（寫進每個 prompt）

1. 先讀 `AGENTS.md`、`docs/ui-system.md`（全文）、`docs/specs/ui-system.md` 第三、五、七節、`docs/specs/question-sources.md` 第〇節
2. **只換皮，不換骨**：不改路由、資料查詢、server action、網址參數、localStorage 鍵、元件的 props 介面（除非只是內部用）
3. 只改指定檔案；需要動共用元件（`src/components/ui/`）時停下來在回報裡寫「需要新增或修改的元件」，不要自己改
4. 已決定的元件對照（`docs/ui-system.md` 第十一節「元件對照決定」）照做；**沒決定的不要自己決定**，維持原樣並列在回報：
   1. 次要灰按鈕（`pillGray`）外觀還在討論：換成 `Button variant="gray"`，外觀要和現在一樣，不要改顏色
   2. 選單、Toast、骨架、頂欄、側欄不改
5. 題數文字只用 `src/lib/question-sets.ts` 的函式；看到手拼的「N 題」對照 `question-sources.md` 第〇節，對不到集合的維持原樣並列出
6. 不新增 `"use client"`；server 元件維持 server
7. 每改一個檔案就跑 `pnpm check:ui`，數字只能減少；最後跑 `pnpm lint` 與 `pnpm build`
8. 截圖存在 `.review/b2-gN/`（已在 .gitignore），檔名 `頁面-寬度-前或後.png`；寬度 390 與 1440，涵蓋有內容、空狀態（未登入或沒資料）、載入中
9. 不 commit、不部署、不跑資料庫指令；做完停下來交回報
10. 回報格式（中文）：
   1. 改了哪些檔、每個檔換了哪些元件
   2. `check:ui` 前後數字
   3. 可見變化清單（每一條寫在哪一頁、原本怎樣、現在怎樣）
   4. 沒改、要使用者或 Opus 決定的地方
   5. 聲明：沒有改路由、資料查詢、server action、網址參數
   6. 鍵盤走一遍的結果（Tab 順序、焦點框、Esc）

## 四、Opus 審核清單（每批）

1. `git diff --stat` 只有指定檔案；沒有動到 `src/lib/` 的資料函式、`src/app/**/actions.ts`、`route.ts`
2. `git diff` 逐檔看：沒有改條件判斷、資料欄位、`href`、`searchParams`
3. `pnpm check:ui`、`pnpm lint`、`pnpm build` 自己重跑
4. 截圖逐張對照回報的可見變化；回報沒寫但截圖看得出的差異要追問
5. 抽兩頁用自己的截圖工具（390／1440）再看一次
6. 通過後整理成使用者看的截圖並排，使用者確認才 commit

## 五、第 1 批 prompt：B2 第 2 組（給 Antigravity Neon）

建議模式：Neon High（量不大、規則明確；Extra High 不必要）

```text
你在 rnhighpass-quiz（護理師國考測驗網站，Next.js App Router＋Tailwind v4＋Supabase，部署在 Cloudflare Workers）。
這次的工作是「UI system B2 第 2 組」：把首頁、我的、統計、隱私、回報這五個畫面裡手寫的樣式換成既有的 UI 元件與 token。只換皮，不換骨。

## 開工前必讀
1. AGENTS.md（這個 Next.js 版本和你熟悉的不同，要查 node_modules/next/dist/docs/）
2. docs/ui-system.md 全文：硬性規則、token 表、元件表、第十一節「元件對照決定」
3. docs/specs/ui-system.md 第三、五、七節
4. docs/specs/b2-plan.md 第三節「共同規則」，全部照做
5. docs/specs/question-sources.md 第〇節（題數寫法）
6. 本機開 pnpm dev，看 http://localhost:3000/dev/ui，熟悉每個元件長什麼樣

## 範圍（只改這些檔）
- src/app/(site)/page.tsx（首頁）
- src/components/dashboard/HomeDashboardCard.tsx、HomeReviewCard.tsx
- src/app/(site)/me/page.tsx（我的）
- src/components/ui/DeleteMyData.tsx（只換按鈕與確認框外觀，刪除流程不動）
- src/app/(site)/stats/page.tsx、src/components/dashboard/Dashboard.tsx、DailyChart.tsx
- src/app/(site)/privacy/ 底下的頁面
- src/app/(site)/report/ 底下的頁面、src/components/report/ReportForm.tsx、MyReportList.tsx、ReportButton.tsx、ReportStatusBadge.tsx
不要改：src/components/home/HomeBackdrop.tsx（首頁背景插畫刻意保留）、src/components/dashboard/UsageChart.tsx（管理者用）、src/components/ui/ 裡的任何元件

## 要做的事
1. 手寫的按鈕（pillGray、pillTint、buttonLarge、手寫 bg-deep 按鈕）→ Button／LinkButton。對照：pillTint、buttonLarge → variant="primary"；pillGray → variant="gray"（外觀要與現在相同）
2. 手寫的卡片外框（rounded-card bg-card border…）→ Card；卡片不加陰影
3. 清單列 → ListRow／ListCard；一句話的空狀態 → EmptyState（要給下一步的按鈕）；提示條 → Notice
4. 統計數字 → Stat；區塊標題 → SectionTitle；頁面標題列 → PageHeader（頁面大標用 text-display，首頁維持 text-hero）
5. 進度條 → ProgressBar
6. Tailwind 預設字級（text-xs/sm/lg/xl…）→ token 字級（text-meta 13、text-ui 15、text-body 17、text-title 20、text-display 24）。對照原則：text-xs、text-sm 的輔助字 → text-meta；text-sm 的按鈕、清單 → text-ui；不確定時選和現在最接近的，並列在回報
7. 預設色盤（gray-500、white…）與色碼 → token 色（text-ink-muted、bg-card、border-line…）
8. 圖表（DailyChart）只換顏色 token 與字級，不改畫法、尺寸、互動
9. 回報表單的輸入框 → TextField／Select（16px，iOS 不放大）；送出流程、server action 不動
10. 題數文字：「今天該複習 N 題」等照 question-sources.md 第〇節；對不到的維持原樣並列出

## 驗收
- pnpm check:ui 每一項不高於現在，並列出前後數字
- pnpm lint、pnpm build 通過
- 截圖存 .review/b2-g2/：首頁、我的、統計、隱私、回報，各 390 與 1440、改前與改後；統計與我的加一組未登入（空狀態）
- 同一頁的操作步驟與網址完全不變
- 照 docs/specs/b2-plan.md 第三節第 10 點的格式寫中文回報，做完停下，不要 commit
```

## 六、之後各批的重點（交出前 Opus 再補成完整 prompt）

| 批 | 組 | 範圍提示 | 特別注意 |
|---|---|---|---|
| 2 | 5 | `learn/(browse)/page.tsx`、`system/[id]`、`type/[type]`、`ArticleCard`、`ArticleRowLabel`、`ExamPill`、`LearnSidebar`、`WeakArticles` | 列表中文標題一行、英文自動換行的規則（a87b364）不能壞；題數膠囊用 S6 |
| 3 | 6a | `tables/page.tsx`、`tables/[tableId]`、`tables/knowledge/[tableId]`、`TablesBrowser`、`TableModalLink`、`ComparisonTableView` | `ScrollableTable` 不動；表格手機橫捲要再截一次；C2 之後會再動入口，這批只換皮 |
| 4 | 8 | `mistakes/page.tsx`、`NotebookList`、`TableFavoriteList`、`NoteCard`、`print/questions/page.tsx`、`PrintQuestion`、`PrintToolbar` | 列印頁要附瀏覽器「列印預覽」截圖，分頁、字級不能變；備忘錄 21 收藏庫整理不在這批 |

## 七、B2 之後（摘要，細節開工時再寫）

1. **D1 作答紀錄瘦身**：Opus 自己做（資料層），見 [study-modes](study-modes.md) 第六節；用量假設見 launch-plan 第五節「使用者規模假設（2026-12-04）」
2. **C2 表格**（使用者 2026-12-04）：共用機制、入口合併、一科試辦由 Opus 做，使用者看試辦品質；通過後**全量合併外包給 Codex 6.2 sol**（預計幾天到一週），做完交回 Opus 審核品質。所以試辦那一科要同時產出「給 Codex 的步驟書＋驗收腳本」，讓外包照做、Opus 用腳本加抽查審，見 [table-merge](table-merge.md)
