# 報告：Sonnet 批次 B（手機排版，checklist 第 35 節）

> 2026-12-11｜分支 `bsB-mobile`（從 main d949ddf7 開）｜Sonnet high｜驗收截圖在 `screens-sBCD/`（手機 390 為主）

## 一、改了哪些檔

| 檔案 | 為什麼 |
|---|---|
| `src/lib/use-hide-on-scroll.ts` | 新增 `useRecentScroll(lingerMs)`：捲動中與停止後 N 毫秒回傳 true（35-1） |
| `src/components/shell/ScrollTopButton.tsx` | 回頂端：捲過一屏且「正在捲動」才出現，停止約 1 秒淡出（35-1）。常數 `SCROLL_TOP_LINGER_MS` |
| `src/components/shell/TocDrawer.tsx` | 目錄鈕：上滑下滑都會出現，停止後多留 2 秒（`TOC_EXTRA_LINGER_MS`）；頁面頂端 80px 內與鍵盤聚焦永遠看得到。不再「往下捲就收起」（35-1） |
| `src/components/reading/ViewControls.tsx` | 手機：「考點｜題目」分段＋右側小按鈕組；新增 `children`（展開、收合）與 `trailing`（匯出）插槽；「答案」短字（35-2） |
| `src/components/reading/ReadingControls.tsx` | `TopicHashOpener` 改成回傳兩顆鈕（Fragment），手機寫「展開、收合」，全名放 aria-label（35-2） |
| `src/components/reading/ChapterActions.tsx` | 匯出鈕手機寫「匯出」，全名放 aria-label／title（35-2） |
| `src/app/(site)/chapters/[chapterId]/page.tsx` | 標題區改 grid：手機 章標題 → 科目・病理 → 「開始測驗」靠右；sm 以上維持右上角（35-3）；工具列改用 ViewControls 的插槽（35-2） |
| `src/components/reading/SittingFilterBar.tsx` | 「改範圍」「看全部」放在「範圍 … 到 …」同一行右側，題數文字換到下一行（35-4） |
| `src/components/reading/TopicSection.tsx`、`TopicTree.tsx`、`ChapterPicker.tsx`、`DiseaseSidebar.tsx`、`tables/TablesBrowser.tsx`、`learn/WeakArticles.tsx`、`subjects/ChapterGrid.tsx` | 「標題＋右側數字」：數字 `whitespace-nowrap shrink-0`，標題 `min-w-0 flex-1` 自己換行；跨章收錄的 summary 同（35-6） |
| `src/components/learn/LearnSidebar.tsx` | 拆成 `LearnSidebar`（lg 左欄）與 `LearnMobileMenu`（手機「瀏覽分類」）；展開後 `max-h-[50dvh] overflow-y-auto overscroll-contain`（35-7、35-8） |
| `src/components/learn/LearnBrowseMenu.tsx`（新） | server 包裝，放在各瀏覽頁搜尋框正上方（35-7） |
| `learn/(browse)/system/[id]/page.tsx`、`type/[type]/page.tsx`、`peds/page.tsx` | 搜尋框上方插入 `LearnBrowseMenu` |
| `src/components/reading/DiseaseSidebar.tsx` | 疾病瀏覽手機展開區同樣限高半個畫面（35-8） |
| `src/components/learn/ExamPresenceHeader.tsx` | 手機：第一行「相關考題 N 題」；第二行左「（依章節對照）」右「練相關考題」；sm 以上維持一行全名（35-9） |
| `src/components/subjects/SubjectSelectNav.tsx`（新）、`SubjectPicker.tsx`、`tables/page.tsx` | 比較表頁科目膠囊 → 下拉選單（`SubjectPicker asSelect`，optgroup 依五大類分組、選項帶張數）（35-10） |
| `src/components/quiz/PracticeSetup.tsx` | 底部黏性「符合 N 題」列加 `-mb-8` 抵銷外層 main 的 `py-8`，捲到最底貼齊頁籤（35-11） |
| `src/components/shell/MobileTopBar.tsx` | 「我的」頁右上「設定」加齒輪圖示（35-12） |
| `src/components/plan/PlanDashboardView.tsx`、`SchoolPlanSection.tsx`、`ArchivedPlansSection.tsx` | 目標卡頁首：手機改直排，日期與範圍各一行（`whitespace-nowrap`），按鈕放到下一排（35-13） |
| `src/app/globals.css` | `input[type=date]` 吃父層寬度、靠左，修 iOS 右側超出（新增學校考試、國考目標、統計自訂期間都受惠）（35-14） |
| `src/components/tables/SystemDropdown.tsx` | 選單改 `left-0`＋`max-w-[calc(100vw-2rem)]`：對齊按鈕左緣、不超出（35-15；收藏本與知識庫表格共用） |
| `src/components/notebook/NotebookList.tsx` | 分科工具列順序「選取 → 匯出 → 重做」，重做用 `variant="subject"`（該科深底色），手機短字（35-16，與 40-3 共用，錯題本與收藏本同一處） |

## 二、驗收

- 截圖（手機 390）：`b-chapter-m`（考點）、`b-chapter-quiz-m`（題目）、`b-tables-m`、`b-learn-system-m`，在 `screens-sBCD/`
  - 章節頁：標題 → 科目・病理 → 靠右的「開始測驗」；第一排「考點｜題目」＋「展開、收合、（答案）、匯出」；範圍列「範圍 105-1 到 115-3」；小節題數在右側不換行
  - 比較表頁：科目是下拉選單（內外（63張））
  - 知識庫系統頁：「瀏覽分類：心臟血管」在標題下、搜尋框上
- 電腦 1440 未逐頁截圖；改動的 class 都用 `max-sm:`／`sm:` 成對，sm 以上維持原本全名與排法
- `npx tsc --noEmit` 通過；`pnpm lint` 0 error（只有舊的 `table-merge.mjs` warning）；`check-ui` 沒有增加；`supabase-usage-audit --strict` 通過

## 三、3,000 人用量

沒有新增任何查詢或寫入，全是前端排版與 class。唯一新增事件是 scroll 監聽（`useRecentScroll`，passive，只 setState 布林值，值沒變時 React 不重繪）

## 四、跟規格不同的地方

1. **35-1** 目錄鈕在頁面頂端 80px 內一律顯示（剛進頁面還沒捲動就找得到）；其餘時間只在捲動中＋停止後 3 秒內出現。使用者若希望「不捲動就不出現」，把 `TocDrawer` 的 `nearTop` 拿掉即可
2. **35-5** 起點預設最舊、終點預設最新：`SittingRangeSelect` 在沒有網址參數與全域範圍時本來就是 `first`／`last`，沒有要改。原生 `<select>` 打開時會停在「目前選中的值」，無法指定打開時捲到哪裡（iOS 選單做不到），所以沒處理；有全域範圍時預設是全域範圍的起訖，是設計
3. **35-7**：`/learn` 首頁本來就沒有「瀏覽分類」（批次 30 拿掉），所以只動系統頁、類型頁、速查（peds）頁。我把「瀏覽分類」理解成放在標題下、搜尋框正上方；如果原意是別的位置請告訴我
4. **35-9** 手機按鈕寫「練相關考題」（規格允許擠的時候縮短），sm 以上仍是「練本篇相關考題」
5. **35-10** 下拉在手機與電腦都用（不分寬度），避免兩套外觀；選項顯示「科目名（N張）」
6. **35-11** 沒有登入的 Chrome，`/quiz` 需登入，所以底部列沒有截圖驗證；修法是已知的 sticky 容器問題（main 的 py-8），請 Opus 或使用者在手機實測捲到底
7. **35-1 的捲動時間行為**同樣無法用靜態截圖驗證，請在手機實測

## 五、需要 Opus 或使用者決定的事

- 40-3 的「重做」改成深考科色後，選取模式的橫條裡也有一顆深考科色「重做這幾題」，畫面上同時有兩顆 subject 按鈕（規格要求如此）
