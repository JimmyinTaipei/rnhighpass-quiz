# B2 逐頁套用：分組、分工與交辦 prompt

> 建立：2026-12-04（Opus 規劃）｜上層：[ui-system](ui-system.md) 第七節、[launch-plan](../launch-plan.md) 工作包 B2
> 之後順序（使用者 2026-12-04）：**B2 → D1 作答紀錄瘦身 → C2 表格**
>
> **B2 全部完成（2026-12-04）**：8 組都已 commit（最後 318bb30）並部署；下一步 D1，見第七節
> 分工原則：規格明確、可用截圖與 `check:ui` 逐項驗收的組交 Antigravity Neon；動到作答流程、知識頁排版、資料層的由 Opus 做。一次交一組，Opus 審過再交下一組

## 一、開工前要先完成的事（A、B1 收尾）

| # | 項目 | 狀態 | 誰 |
|---|---|---|---|
| 1 | B1（token、元件、`/dev/ui`、規範、護欄） | ✅ 已 commit（14ac981、f4ac2a9） | — |
| 2 | 規格 A（題數口徑、科目頁方案 A、章節頁跨章收錄、左側目錄改版） | 已實作、**未 commit**，等使用者看截圖挑退回項 | 使用者看截圖 → Opus commit |
| 3 | 規格 A 第二節單題來源寫法（`question-label.ts`） | ✅ 2026-12-04：`sourceLabel`、`sourceFromId`、`sittingLabel`、`groupLabel`；question-ref、sitting-filter 改從這裡取；我的回報改顯示 Source；模擬考 labels 刻意不併（整包可搬走）；承上題尚未實作（備忘錄 24） | Opus，B2 第 4 組前做完 |
| 4 | `check:ui` 基準更新（目前各項都比基準少） | 未做 | Opus，隨第 2 項一起 commit |
| 5 | 部署：f4ac2a9 之後的 UI 改動都還沒上線 | 未部署 | Opus，第 2 項 commit 後一起部署 |

**第 2 項沒 commit 前不要交出任何一組**：工作區有 38 個已改檔，交辦的 AI 會把兩批改動混在一起，審核時分不出來

## 二、各組狀態與分工

| 組 | 頁面 | 現況 | 交給 | 順序 |
|---|---|---|---|---|
| 1 | 外框 | ✅ 完成（55283a3） | — | — |
| 2 | 首頁、我的、統計、隱私、回報 | ✅ Neon 做完、Opus 審過、使用者登入確認（2026-12-04 commit） | **Neon** | 第 1 批 |
| 3 | 科目、章節、考點地圖、側欄樹 | ✅ 2026-12-04 Opus 收尾（SubjectGrid、ChapterMap、TopicSection、章節頁、疾病頁、DiseaseSidebar）；目錄類（TopicTree、ChapterPicker、TocDrawer、ReadingSidebar）跟知識頁目錄 ArticleToc 一起在 6b 改 | Opus | — |
| 4 | 題卡、刷題設定、作答、結果 | 作答頁與刷題頁 2026-12-03 已仿後醫；2026-12-04 Opus 收尾：結果頁成績卡（使用者選 A）、作答頁與題卡剩下的舊字級、灰按鈕維持 `buttonClass gray` 外觀不變 | Opus（作答流程改什麼要先問使用者） | 使用者決定後 |
| 5 | 知識庫列表、系統頁、類型頁 | ✅ Neon 做完、Opus 審過（五之三）、使用者確認（2026-12-04 commit） | **Neon** | 第 2 批 |
| 6a | 比較表清單、表格頁、表格彈窗 | ✅ Neon 做完、Opus 審過（五之五），兩處修正併第 4 批 | **Neon** | 第 3 批 |
| 6b | 知識頁、知識面板、延伸學習、`.kb-*` | ✅ 2026-12-04 Opus 完成：21 個檔換 token、目錄 15px、知識頁內文 17px（P2）、使用者確認 | Opus（核心閱讀頁；`LabeledFigure` 標籤位置不能動） | 第 3 批同時 |
| 7 | 搜尋 | ✅ 搜尋整合已用新元件重寫（6bb00ef） | — | — |
| 8 | 我的題本、收藏、列印頁 | ✅ Neon 做完、Opus 審過（五之七） | **Neon**（列印頁要附 PDF 預覽截圖） | 第 4 批 |
| — | 管理者頁（`/admin`、編輯表單） | 只有管理者看得到 | 不做，發布後再說 | — |

估計工作量：Neon 四批各約半天到一天；Opus 審核每批約 30 分鐘

## 三、每批交辦的共同規則（寫進每個 prompt）

1. 先讀 `AGENTS.md`、`docs/archive/docs-2026-12/ui-system.md`（全文）、`docs/specs/ui-system.md` 第三、五、七節、`docs/specs/question-sources.md` 第〇節
2. **只換皮，不換骨**：不改路由、資料查詢、server action、網址參數、localStorage 鍵、元件的 props 介面（除非只是內部用）
3. 只改指定檔案；需要動共用元件（`src/components/ui/`）時停下來在回報裡寫「需要新增或修改的元件」，不要自己改
4. 已決定的元件對照（`docs/archive/docs-2026-12/ui-system.md` 第十一節「元件對照決定」）照做；**沒決定的不要自己決定**，維持原樣並列在回報：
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
2. docs/archive/docs-2026-12/ui-system.md 全文：硬性規則、token 表、元件表、第十一節「元件對照決定」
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

## 五之一、第 1 批審核紀錄（2026-12-04，Opus）

結果：**通過**，14 檔都在範圍內；`check:ui` 七項減少（預設字級 369→295、色碼 30→24、圓角 37→30）；邏輯沒動（`deleteMyData`、`submitReport`、統計資料、網址都相同）；`ReportButton` 換成 `Sheet` 後題卡與表格頁的旗子外觀與原本相同（Opus 實測截圖）

回報第 4 點的決定：

| # | Neon 的問題 | 決定 |
|---|---|---|
| 1 | 多行輸入沒有元件 | 第 2 批先補 `Textarea`（允許改 `primitives.tsx` 這一處），`ReportForm` 改用 |
| 2 | 對不到集合的題數文字 | 維持原樣；「今天該複習 N 題」是 P3 的長寫法，之後在 `question-sets.ts` 補常數 |
| 3 | 我的頁名稱 20px、隱私 h2 20px 藍字 | 照 Neon 的做法 |
| 3 | 我的頁四色圖示方塊 | 保留（iOS 設定的慣例，不是答對答錯的語意） |
| 3 | 首頁兩顆 primary | 保留（改之前就是兩顆深藍，不是這批造成的） |
| 3 | 回報改 `Sheet` | 保留（12-03 已決定作答頁的面板換 Sheet／Dialog） |
| — | 統計時間範圍用 `Chip`（選中變深藍） | 保留：那是連結（`?range=`）、server 元件，改 `Segmented` 要改成 client 導頁，超出「只換皮」 |

使用者 2026-12-04 登入看過首頁、統計、我的、隱私、回報，全部沒問題，已 commit

## 五之二、第 2 批 prompt：Textarea＋B2 第 5 組（給 Antigravity Neon）

```text
你在 rnhighpass-quiz。上一批（B2 第 2 組）已經審過、通過，改動還在工作區（不要動那 14 個檔案，除了下面第 0 部分指定的 ReportForm.tsx）。
這次做兩件事：第 0 部分補一個元件，第 1 部分是「UI system B2 第 5 組」：知識庫列表、系統頁、類型頁。只換皮，不換骨。

## 開工前必讀
同上一批：AGENTS.md、docs/archive/docs-2026-12/ui-system.md、docs/specs/ui-system.md 第三、五、七節、docs/specs/b2-plan.md 第三節（全部照做）、docs/specs/question-sources.md 第〇節「知識庫」表

## 第 0 部分：Textarea（這次允許改 src/components/ui/primitives.tsx，只能加這個元件）
1. 在 primitives.tsx 的 TextField 旁新增 Textarea：props 與 TextField 對齊（label 必填、hideLabel、hint、error、rows），外觀與 TextField 相同（16px text-base、border-line-strong、bg-card、FOCUS、rounded-btn），錯誤時與 TextField 同樣的紅框與說明
2. src/components/dev/UiGallery.tsx 的表單區塊加 Textarea 的一般、有提示、錯誤、停用四種狀態
3. docs/archive/docs-2026-12/ui-system.md 元件表 TextField 那一列加上 Textarea
4. src/components/report/ReportForm.tsx 的原生 <textarea> 換成 Textarea，送出流程不動

## 第 1 部分：範圍（只改這些檔）
- src/app/(site)/learn/(browse)/layout.tsx、page.tsx、peds/page.tsx、system/[id]/page.tsx、type/[type]/page.tsx
- src/components/learn/LearnSidebar.tsx、ArticleRow.tsx、ArticleRowLabel.tsx、ArticleCard.tsx、ExamPill.tsx、OrganGroups.tsx、ReferenceArticles.tsx、WeakArticles.tsx
不要改：知識頁本身（src/app/(site)/learn/[slug]/、ArticleView、ArticleRenderer、ArticleShell、CollapsibleSection、KnowledgePanel、.kb-* CSS）、SeeAlso.tsx、CitingReferenceRow.tsx、搜尋相關元件、src/components/ui/（第 0 部分除外）

## 要做的事
1. 跟上一批同樣的替換原則：按鈕 → Button／LinkButton；清單 → ListCard／ListRow（若 ListRow 放不下現有的「中文標題＋英文副標＋小標籤＋題數膠囊」排版，就保留原本的列結構，只換 token，並在回報說明）；標題列 → PageHeader（頁面大標 text-display）；區塊標題 → SectionTitle；空狀態 → EmptyState；預設字級、色盤、色碼、圓角 → token
2. 不能壞的排版（a87b364、1f17cef 決定的）：
   1. 列表的中文標題固定一行；英文放不下時自動換到第二行，小標籤跟英文同一行
   2. 電腦版英文放在中文右側
   3. 小兒標籤（`小兒`）的位置與顏色維持
3. 題數：知識庫首頁、系統頁用 unionCountText（已經是），文章的題數膠囊用 ExamPill（滑過提示「相關考題 N 題」）；不要新增其他寫法
4. WeakArticles 也出現在統計頁與我的題本：只換 token，不改結構
5. LearnSidebar 與章節頁左側目錄（src/components/reading/TopicTree.tsx）現在是不同樣式；這批不要統一，只換 token，差異寫進回報

## 驗收
- pnpm check:ui 每一項不高於現在（列前後數字）；pnpm lint 只允許 ViewerProvider.tsx 那個既有錯誤；pnpm build 通過
- 截圖存 .review/b2-g5/：/learn、/learn/system/ 任一系統、/learn/type/ 任一類型、/learn/peds，各 390 與 1440、改前與改後；/dev/ui 的 Textarea 區塊一張；回報頁（/report）390 一張
- 鍵盤走一遍：側欄、列表、題數膠囊
- 照 docs/specs/b2-plan.md 第三節第 10 點格式寫中文回報，做完停下，不要 commit
```

## 五之三、第 2 批審核紀錄（2026-12-04，Opus）

結果：**通過**。16 檔都在範圍內，`primitives.tsx` 只加了 `Textarea`；`/learn?q=` 轉搜尋頁、系統頁 `isNursing` 判斷、排序與篩選網址都保留（`Segmented`、`Chip` 本來就支援 `href`，沒有改成 client）；`check:ui` 預設字級 295→258、圓角 30→27、pill 字串 7→6；中文標題一行、英文換行、小兒標籤位置都對（Opus 看過 1440、390 截圖）

可見變化裡要使用者看一眼的：知識庫首頁系統名稱由藍字改深色、白卡加框；系統頁類型分組標題（「疾病 16」）由藍色大字加底線改成灰色小標；「只看小兒」選中改深藍底白字

Neon 回報第 4 點的決定：

| # | 問題 | 決定 |
|---|---|---|
| 1 | LearnSidebar 與章節頁目錄樣式不同 | 這輪不統一（一個是分類清單、一個是章內目錄，用途不同）；發布後再看 |
| 2 | 「只看小兒」選中色 | 照 Chip 預設（深藍），與其他篩選一致 |
| 3 | 範圍外的 SoonBadge、FilterSheet、ComingSoon、PediatricBadge、ContinueLastVisit | 併進第 3 批 |

## 五之四、第 3 批 prompt：B2 第 6a 組（比較表）＋知識庫零件（給 Antigravity Neon）

```text
你在 rnhighpass-quiz。前兩批（B2 第 2、5 組）已審過；第 5 組可能還在工作區沒 commit，不要動那些檔案。
這次是「UI system B2 第 6a 組」：比較表清單、表格頁，加上上一批剩下的知識庫小零件。只換皮，不換骨。

## 開工前必讀
同前兩批：AGENTS.md、docs/archive/docs-2026-12/ui-system.md、docs/specs/ui-system.md 第三、五、七節、docs/specs/b2-plan.md 第三節（全部照做）與五之一、五之三（前兩批的決定，照同樣原則）、docs/specs/question-sources.md 第〇節「其他」表

## 範圍（只改這些檔）
- src/app/(site)/tables/page.tsx、tables/[tableId]/page.tsx、tables/knowledge/[tableId]/page.tsx
- src/components/tables/TablesBrowser.tsx、TableModalLink.tsx、ComparisonTableView.tsx
- src/components/learn/SoonBadge.tsx、FilterSheet.tsx、ComingSoon.tsx、PediatricBadge.tsx、ContinueLastVisit.tsx
不要改：src/components/learn/ScrollableTable.tsx（知識頁表格的橫捲與欄寬邏輯）、知識頁本身、globals.css 的 .kb-* 與表格樣式、src/components/ui/、ReportButton（上一批已改）

## 要做的事
1. 替換原則同前兩批：按鈕 → Button／LinkButton；清單 → ListCard／ListRow（放不下就保留結構只換 token）；標題列 → PageHeader（text-display）；區塊標題 → SectionTitle；篩選膠囊 → Chip；空狀態 → EmptyState；小標籤 → Badge；預設字級、色盤、色碼、圓角、shadow → token
2. 題數：比較表清單每張表 `N 題`（滑過提示用 questionCountText("S8", n)）、表格頁題目區「用到這張表的題 N 題・各章分佈」照現在，不新增寫法；表格頁各章分佈裡的 `{count} 題`（tables/[tableId]/page.tsx 約第 93 行）如果是 S8 的子集合，改用 questionCountText 並在回報說明
3. 比較表內容（ComparisonTableView）只換外框、標題、按鈕、標籤的 token；表格本身的欄寬、凍結第一欄、手機橫捲、字級都不動
4. TableModalLink 是彈出看表的入口：浮層若是手寫的，改用 src/components/ui/overlays.tsx 的 Dialog 或 Sheet（照上一批 ReportButton 的做法，Esc、焦點回到觸發鈕），沒把握就保留並在回報說明
5. FilterSheet 若已經是浮層，比照第 4 點；它的 text-[16px] 換 text-base
6. SoonBadge 的 text-[0.6875rem]：換成 Badge（或 text-meta），在回報寫出前後字級

## 驗收
- pnpm check:ui 每一項不高於現在（列前後數字）；pnpm lint 只允許 ViewerProvider.tsx 既有錯誤；pnpm build 通過
- 截圖存 .review/b2-g6a/：/tables（清單）、/tables/tbl_immune_sle_vs_ra（表格頁，捲到題目區再一張）、任一 /tables/knowledge/... 表格頁、知識頁裡點開一張表的彈窗、/learn/system/cardiovascular 手機版篩選，各 390 與 1440、改前與改後；表格頁 390 要有一張橫捲到右側的
- 鍵盤：清單、表格彈窗（Esc 關閉、焦點回到觸發處）
- 照 docs/specs/b2-plan.md 第三節第 10 點格式寫中文回報，做完停下，不要 commit
```

## 五之五、第 3 批審核紀錄（2026-12-04，Opus）

結果：**通過，附兩個小修正（併進第 4 批第 0 部分）**。11 檔都在範圍內；`TableModalLink` 只換 token 並補 Esc 不冒泡、焦點回到觸發鈕，載入邏輯不動；表格本體欄寬與手機橫捲不變（原本就沒有凍結第一欄，prompt 寫錯）；`check:ui` 預設字級 258→227、任意字級 15→13

| # | 問題 | 決定 |
|---|---|---|
| 1 | 表格彈窗沒改用 Dialog（太窄） | 同意保留寬版浮層；之後若要收斂再給 `Dialog` 加 `size="wide"`（Opus 做） |
| 2 | 表格本體 2 處 `text-sm` | 保留 |
| 3 | 比較表單頁、知識表格頁大標變中性深色 | **改回**：比較表單頁用考科色（同章節頁、科目總覽），知識表格頁用知識庫藍（同知識頁標題） |
| 3 | 清單頁「匯出本科比較表 PDF」手機版跑到說明上方 | **改回**說明下方（不要放 PageHeader actions，放在說明之後） |
| 4 | TableBackLink、SubjectPicker | 併進第 4 批 |

## 五之六、第 4 批 prompt：第 3 批修正＋B2 第 8 組（給 Antigravity Neon）

```text
你在 rnhighpass-quiz。前三批（B2 第 2、5、6a 組）已審過；第 6a 組還在工作區沒 commit，這次第 0 部分要在那幾個檔上小修。
這次做兩件事：第 0 部分修第 3 批的兩處，第 1 部分是「UI system B2 第 8 組」：我的題本、收藏、列印頁。只換皮，不換骨。

## 開工前必讀
同前幾批：AGENTS.md、docs/archive/docs-2026-12/ui-system.md、docs/specs/ui-system.md 第三、五、七節、docs/specs/b2-plan.md 第三節（全部照做）與五之一、五之三、五之五（前幾批的決定）、docs/specs/question-sources.md 第〇節

## 第 0 部分：第 3 批修正
1. src/app/(site)/tables/[tableId]/page.tsx：PageHeader 的 title 包一層 <span className="text-subj-deep">（照 src/components/subjects/ChapterGrid.tsx 的寫法），大標恢復考科色
2. src/app/(site)/tables/knowledge/[tableId]/page.tsx：大標恢復知識庫藍（用與知識頁標題相同的 token，先看 src/components/learn/ArticleView.tsx 的 h1 用哪個色，照用）
3. src/app/(site)/tables/page.tsx：「匯出本科比較表 PDF」移出 PageHeader 的 actions，放在說明文字之後（手機與電腦都在說明下方），仍用 LinkButton variant="gray"
4. 這三處各補一張 390 與 1440 的改後截圖到 .review/b2-g6a/，檔名加「-修」

## 第 1 部分：範圍（只改這些檔）
- src/app/(site)/mistakes/page.tsx（我的題本，含錯題、收藏、知識頁、表格各分頁）
- src/components/notebook/NotebookList.tsx、KnowledgeFavoriteList.tsx、TableFavoriteList.tsx
- src/app/(print)/print/questions/page.tsx、print/tables/page.tsx、print/tables/[tableId]/page.tsx、src/components/print/PrintQuestion.tsx、PrintToolbar.tsx
- src/components/search/TableBackLink.tsx、src/components/subjects/SubjectPicker.tsx
不要改：src/components/notes/NoteCard.tsx（考點筆記網頁之後要下架，見 C1）、作答頁與刷題相關（src/components/quiz/、/quiz 底下的頁面，作答流程要使用者先決定）、src/components/ui/、globals.css 的 @media print 規則、上一批以前已改過的檔案（第 0 部分除外）

## 要做的事
1. 替換原則同前幾批：按鈕 → Button／LinkButton；分頁 → Tabs（若是連結切換就用帶 href 的寫法，不要改成 client）；清單 → ListCard／ListRow（放不下就保留結構只換 token）；標題列 → PageHeader；區塊標題 → SectionTitle；空狀態 → EmptyState（要給下一步按鈕）；提示 → Notice；小標籤 → Badge；勾選 → Checkbox；字級、色盤、色碼、圓角、shadow → token
2. 題數：錯題、收藏、待複習用 questionCountText("P1"/"P2"/"P3", n)；「今天該複習 N 題」維持原字串；其他對不到集合的維持原樣並列出
3. 列印頁（print/）是給瀏覽器列印成 PDF 用的：
   1. 只換畫面上的工具列（PrintToolbar）與頁首的 token；題目本體（PrintQuestion）只換色碼與字級 token，**列印時的字級、行距、分頁、欄寬不能變**
   2. 不要拿掉任何 print: 前綴的 class
   3. 驗收要附 Chrome「列印預覽」或 CDP Page.printToPDF 產出的 PDF 前兩頁截圖，改前改後各一（/print/questions?ids=任選 5 題、/print/tables/tbl_immune_sle_vs_ra）
4. 我的題本要登入才看得到內容：未登入狀態截圖即可，登入後的畫面在回報裡列出「哪些元件換了、預期長什麼樣」，由使用者登入確認
5. 備忘錄 21（收藏庫整理）不在這批，不要改分頁結構或排序

## 驗收
- pnpm check:ui 每一項不高於現在（列前後數字）；pnpm lint 只允許 ViewerProvider.tsx 既有錯誤；pnpm build 通過
- 截圖存 .review/b2-g8/：/mistakes（未登入）、/print/questions、/print/tables、/print/tables/tbl_immune_sle_vs_ra、搜尋結果點進表格頁的「返回搜尋結果」、出現 SubjectPicker 的頁面，各 390 與 1440、改前與改後；加上第 3 點的 PDF 截圖
- 鍵盤：我的題本分頁、列印工具列
- 照 docs/specs/b2-plan.md 第三節第 10 點格式寫中文回報，做完停下，不要 commit
```

## 五之七、第 4 批審核紀錄（2026-12-04，Opus）

結果：**通過**。第 0 部分三處修正確認（考科色大標、知識庫藍大標、手機版匯出鈕回到說明下方）；第 8 組 11 檔都在範圍內，我的題本的分頁、科目篩選、空狀態文字、WeakArticles 都保留；列印 PDF 前後逐頁比對：有墨的列數相同、版面重疊 96–99.9%，差異只在顏色與頁首 1–2px，分頁不變；`check:ui` 預設字級 227→189

| # | 問題 | 決定 |
|---|---|---|
| 1 | 列印本體保留 text-sm／text-xs 共 10 處 | 保留（列印字級不能動）；之後可在 check-ui 排除 (print) |
| 2 | 對不到集合的題數 | 維持原樣 |
| 3 | PrintToolbar 的 Chip 由 replace 變 push | 接受（列印頁在新分頁開） |

## 六、之後各批的重點（交出前 Opus 再補成完整 prompt）

| 批 | 組 | 範圍提示 | 特別注意 |
|---|---|---|---|
| 2 | 5 | `learn/(browse)/page.tsx`、`system/[id]`、`type/[type]`、`ArticleCard`、`ArticleRowLabel`、`ExamPill`、`LearnSidebar`、`WeakArticles` | 列表中文標題一行、英文自動換行的規則（a87b364）不能壞；題數膠囊用 S6 |
| 3 | 6a | `tables/page.tsx`、`tables/[tableId]`、`tables/knowledge/[tableId]`、`TablesBrowser`、`TableModalLink`、`ComparisonTableView` | `ScrollableTable` 不動；表格手機橫捲要再截一次；C2 之後會再動入口，這批只換皮 |
| 4 | 8 | `mistakes/page.tsx`、`NotebookList`、`TableFavoriteList`、`NoteCard`、`print/questions/page.tsx`、`PrintQuestion`、`PrintToolbar` | 列印頁要附瀏覽器「列印預覽」截圖，分頁、字級不能變；備忘錄 21 收藏庫整理不在這批 |

## 七、B2 之後（摘要，細節開工時再寫）

1. **D1 作答紀錄瘦身**：Opus 自己做（資料層），見 [study-modes](study-modes.md) 第六節；用量假設見 launch-plan 第五節「使用者規模假設（2026-12-04）」
2. **C2 表格**（使用者 2026-12-04）：共用機制、入口合併、一科試辦由 Opus 做，使用者看試辦品質；通過後**全量合併外包給 Codex 6.2 sol**（預計幾天到一週），做完交回 Opus 審核品質。所以試辦那一科要同時產出「給 Codex 的步驟書＋驗收腳本」，讓外包照做、Opus 用腳本加抽查審，見 [table-merge](table-merge.md)
