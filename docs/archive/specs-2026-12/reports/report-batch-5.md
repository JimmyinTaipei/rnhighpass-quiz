# 批次 5 修正回報（F-1～F-13）

- **工作目錄與分支**：`../rnhighpass-quiz-h`，分支 `f-batch5-fixes`（基於 `main`，每項各自一個 commit，待審核，未合併、未部署）
- **整體檢查結果**：
  - `pnpm lint`：0 errors（僅既有 `scripts/table-merge.mjs` unused warning）
  - `npx tsc --noEmit`：0 errors
  - `node scripts/check-ui.mjs`：0 新增項目（Tailwind 預設字級由 90 降至 89），深色模式兩組宣告一致
  - `node scripts/supabase-usage-audit.mjs --strict`：通過，0 新增查詢（總計維持 59 處、內容表 0 處）
  - **3,000 位使用者讀寫量**：本次全數為前端排版、無障礙對比、靜態文案與 `metadata` 修正，**0 新增 Supabase 讀寫**

---

## F-1　統計頁「弱點章節」在手機寬度撐破卡片

- **Commit**：`F-1：統計頁 Dashboard 格線子層加 min-w-0 避免窄螢幕撐破卡片`
- **改了什麼**：
  - `src/components/dashboard/Dashboard.tsx`：`Section` 與 `Tile` 容器補上 `min-w-0`，防止 CSS Grid 子層在 390px 寬度下被長章名撐寬而突破外層 `Card`，讓內部的 `flex-1 truncate` 正常截斷並完整保留右側「錯 N 題」「正確率 %」；1440px 兩欄版面不變。
  - 共用檢查：`Dashboard` 用於 `/stats` 與 `/dev/stats`，兩頁版面皆正常。
- **對照截圖**：
  - `f1-stats-390-light-before.png` → `f1-stats-390-light-after.png`
  - `f1-stats-390-dark-before.png` → `f1-stats-390-dark-after.png`
  - `f1-stats-1440-light-before.png` → `f1-stats-1440-light-after.png`
- **跟規格不同處**：無（順手替同檔 `Tile` 也補上 `min-w-0` 防溢位）。

---

## F-2　「先讀這幾篇」標題被擠成直排

- **Commit**：`F-2：WeakArticles 窄螢幕改上下兩行避免標題直排`
- **改了什麼**：
  - `src/components/learn/WeakArticles.tsx`：列表每列改為 `flex-col sm:flex-row`，窄螢幕（< 640px）分為「序號＋知識頁標題」一行、「錯 N 題 / 共 M 題＋練這篇的錯題鈕」一行（右側統計與按鈕皆 `shrink-0`），不再把標題擠成單字直排；寬螢幕維持單列橫排。
  - 共用檢查：`WeakArticles` 共用於 `/mistakes`（`/dev/mistakes`）與 `/stats`（`/dev/stats`），皆正常顯示。
- **對照截圖**：
  - `f2-mistakes-390-light-before.png` → `f2-mistakes-390-light-after.png`
  - `f2-mistakes-390-dark-before.png` → `f2-mistakes-390-dark-after.png`
- **跟規格不同處**：無。

---

## F-3　分頁列多出捲軸

- **Commit**：`F-3：Tabs 與搜尋頁橫向列消除多餘捲軸並隱藏捲軸外觀`
- **改了什麼**：
  - `src/app/globals.css`：新增 `.no-scrollbar` 工具類（`scrollbar-width: none` 與 `::-webkit-scrollbar { display: none }`），保留水平捲動但隱藏捲軸軌道外觀。
  - `src/components/ui/controls.tsx`：`Tabs` 將 `border-b border-line` 移至外層容器，內層 `role="tablist"` 套用 `no-scrollbar -mb-px overflow-x-auto overflow-y-hidden` 並移除個別頁籤的 `-mb-px`（補上 `shrink-0`），根治 `overflow-x-auto`＋`-mb-px` 造成 1px 垂直溢位捲軸的問題。
  - `src/components/search/SearchApp.tsx`：搜尋頁科目膠囊列與內容種類頁籤列同步套用 `.no-scrollbar` 與 `overflow-y-hidden`，消除 1440px 水平捲軸軌道與 390px 蓋住「表格 98」的垂直捲軸。
  - 共用檢查：`Tabs` 用於 `/tables`、`/favorites`（`/dev/favorites`）、`/plan`、`UiGallery`，皆檢查無多餘捲軸。
- **對照截圖**：
  - `f3-search-1440-light-before.png` → `f3-search-1440-light-after.png`
  - `f3-search-1440-dark-before.png` → `f3-search-1440-dark-after.png`
  - `f3-search-390-light-before.png` → `f3-search-390-light-after.png`
  - `f3-search-390-dark-before.png` → `f3-search-390-dark-after.png`
  - `f3-favorites-1440-light-before.png` → `f3-favorites-1440-light-after.png`
- **跟規格不同處**：無。

---

## F-4　手機分區切換列折成兩行、從詞中間斷

- **Commit**：`F-4：手機分區切換列改單行水平捲動、右側淡出與自動捲入目前分頁`
- **改了什麼**：
  - `src/components/shell/MobileTopBar.tsx`：抽出 `MobileSegmentBar`，每個分頁改 `shrink-0 whitespace-nowrap` 維持單行不折字，外層以 `no-scrollbar overflow-x-auto overflow-y-hidden` 水平捲動；偵測右側尚有內容時顯示 `bg-gradient-to-l from-hover to-transparent` 右側淡出提示；切換路由時以 `scrollIntoView({ inline: "center", block: "nearest", behavior: "instant" })` 自動將目前分頁捲進畫面。
- **對照截圖**：
  - `f4-learn-390-light-before.png` → `f4-learn-390-light-after.png`
  - `f4-learn-390-dark-before.png` → `f4-learn-390-dark-after.png`
  - `f4-tables-390-light-before.png` → `f4-tables-390-light-after.png`（驗證最右側「比較表」自動捲入畫面）
  - `f4-tables-390-dark-before.png` → `f4-tables-390-dark-after.png`
- **跟規格不同處**：無。

---

## F-5　比較表頁顯示原始科目代碼、窄表沒有滑動提示

- **Commit**：`F-5：比較表說明改顯示科目名稱、窄表格加右側淡出與滑動提示`
- **改了什麼**：
  - `src/lib/subject-groups.ts`：新增 `SUBJECT_DISPLAY_NAMES`（11 科代碼對照名稱）與 `formatSubjectCodes()`，將說明文字中的 `01_生解 + 07_內外` 等原始代碼轉為「生理解剖、內外科護理」（涵蓋 `tables.json` 內全部 46 張跨科合併表）。
  - `src/components/ui/HorizontalScrollHint.tsx`：新增共用水平捲動外框（供 F-5 與 F-9 共用）；當內容溢位時顯示右側淡出陰影與「左右滑動看更多 →」小字提示，開始滑動後自動隱藏提示、捲至最右端時隱藏淡出；寬螢幕放得下時不顯示。
  - `src/components/tables/ComparisonTableView.tsx`：套用 `formatSubjectCodes(table.reason)` 與 `HorizontalScrollHint`。
- **對照截圖**：
  - `f5-table-1440-light-before.png` → `f5-table-1440-light-after.png`
  - `f5-table-1440-dark-before.png` → `f5-table-1440-dark-after.png`
  - `f5-table-390-light-before.png` → `f5-table-390-light-after.png`
  - `f5-table-390-dark-before.png` → `f5-table-390-dark-after.png`
- **跟規格不同處**：無。

---

## F-6　疾病頁選擇鈕看不出能點

- **Commit**：`F-6：疾病頁手機切換鈕補上 ChevronDown 與切換疾病無障礙標籤`
- **改了什麼**：
  - `src/components/reading/DiseaseSidebar.tsx`：手機版 `<details>` 改為白卡外框（`rounded-card border border-line bg-card`），與 `/learn`「瀏覽分類」下拉一致；`<summary>` 加上 `ChevronDown`（展開旋轉 180°）、可見的「切換疾病」輔助字與 `aria-label="切換疾病，目前為 …"`，並維持 `min-h-(--tap)` 可點高度。
- **對照截圖**：
  - `f6-disease-390-light-before.png` → `f6-disease-390-light-after.png`
  - `f6-disease-390-dark-before.png` → `f6-disease-390-dark-after.png`
- **跟規格不同處**：無。

---

## F-7　學校考試卡副標的「|」單獨一行

- **Commit**：`F-7：學校考試卡副標改 flex-wrap 並於窄螢幕隱藏孤立分隔符號`
- **改了什麼**：
  - `src/components/plan/SchoolPlanSection.tsx`：學校考試卡副標改用 `flex-wrap items-center gap-x-2.5 gap-y-1`，日期倒數欄加 `whitespace-nowrap` 避免「還有 9／天」拆行，分隔符號改為 `hidden sm:inline` 的「・」，窄螢幕折行時不再出現單獨一行的 `｜`。
- **對照截圖**：
  - `f7-plan-390-light-before.png` → `f7-plan-390-light-after.png`
  - `f7-plan-390-dark-before.png` → `f7-plan-390-dark-after.png`
- **跟規格不同處**：無。

---

## F-8　首頁裝飾雲朵壓到標題

- **Commit**：`F-8：首頁窄螢幕裝飾雲朵改固定頂端像素定位避免壓到標題`
- **改了什麼**：
  - `src/app/globals.css`：手機版（`< 768px`）`.hb-cloud--a` 與 `.hb-cloud--b` 由百分比 `top: 3%` 改為固定頂端像素定位（`top: 6px`／`4px`）並略為縮小、調低透明度，避免有考試目標卡片使首頁變高時雲朵下移壓到「多保命 護理國考題庫」標題。
- **對照截圖**：
  - `f8-home-plan-390-light-before.png` → `f8-home-plan-390-light-after.png`
  - `f8-home-plan-390-dark-before.png` → `f8-home-plan-390-dark-after.png`
- **跟規格不同處**：無。

---

## F-9　歷年考題方格手機沒有滑動提示

- **Commit**：`F-9：歷年考題方格窄螢幕套用右側淡出與左右滑動提示`
- **改了什麼**：
  - `src/components/plan/PaperGrid.tsx`：方格表格容器改包共用元件 `HorizontalScrollHint`（與 F-5 同寫法），保留電腦版 `md:overflow-visible` 避免浮層選單被截斷，手機版顯示右側淡出與「左右滑動看更多 →」提示（`/exams` 與 `/plan` 共用生效）。
- **對照截圖**：
  - `f9-exams-390-light-before.png` → `f9-exams-390-light-after.png`
  - `f9-exams-390-dark-before.png` → `f9-exams-390-dark-after.png`
- **跟規格不同處**：無。

---

## F-10　目錄底端被切、手機「目錄」鈕蓋到內容

- **Commit**：`F-10：補齊桌面目錄捲動區底距與小節間距、調整手機浮動目錄鈕位置`
- **改了什麼**：
  - `src/components/reading/ReadingSidebar.tsx`、`src/components/learn/LearnSidebar.tsx`、`src/components/learn/ArticleShell.tsx`：桌面左側目錄捲動區加上 `pb-10` 底部留白，並統一改用 `100dvh`。
  - `src/components/reading/TopicTree.tsx`：小節名稱與右側「N 題」間距由 `gap-1` 調寬為 `gap-2`。
  - `src/components/shell/TocDrawer.tsx`、`src/components/shell/ScrollTopButton.tsx`：手機版將「目錄」鈕下移至貼近底部頁籤列上方（`bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)]`），並將捲動後才出現的「回到頂端」鈕改疊在「目錄」鈕上方，避免頁面頂端未捲動時「目錄」鈕懸浮在畫面上方蓋住第一張卡片右側「相關 N 題」。
- **對照截圖**：
  - `f10-chapter-1440-light-before.png` → `f10-chapter-1440-light-after.png`
  - `f10-chapter-1440-dark-before.png` → `f10-chapter-1440-dark-after.png`
  - `f10-chapter-390-light-before.png` → `f10-chapter-390-light-after.png`
  - `f10-chapter-390-dark-before.png` → `f10-chapter-390-dark-after.png`
  - `f10-learn-1440-light-before.png` → `f10-learn-1440-light-after.png`
- **跟規格不同處**：無。

---

## F-11　低對比文字（E-3 無障礙）

- **Commit**：`F-11：修正知識頁連結、展開鈕、圖片放大標籤與開發預覽條低對比並補進 /dev/ui`
- **改了什麼**：
  - 知識頁系列元件（`ArticleView.tsx`、`ExamPlaceList.tsx`、`KnowledgeLink.tsx`、`BasicsBox.tsx`、`CitingReferenceRow.tsx`、`TableReader.tsx`、`ExpandableSummary.tsx`、`KnowledgePanel.tsx`）：將作為文字連結／展開鈕的 `text-accent`（3.02–3.2:1）全面改為 `text-blue-deep`（淺色／深色於 `bg-card` 與 `bg-page` 皆 ≥ 4.5:1）。
  - `src/components/learn/ZoomableFigureImage.tsx`：圖片右下角「點擊放大」標籤由 `bg-lightbox/60 opacity-80`（3.69:1）改為 `bg-lightbox/85 text-lightbox-ink`（移除整體 `opacity-80` 並改 `text-meta`，對比達 WCAG AAA）。
  - `src/app/(site)/dev/quiz/page.tsx`：開發預覽提示條由 `bg-warning/10 text-warning`（1.9:1）改為 `bg-warning-bg text-warning-ink`（`text-meta`），與 `/dev/practice` 一致。
  - `src/components/dev/UiGallery.tsx`：於 `/dev/ui`「文字 ≥ 4.5:1」對比表補入「知識頁連結（`text-blue-deep on bg-card`）」「知識頁展開鈕（`text-blue-deep on bg-page`）」「圖片放大標籤（`text-lightbox-ink on bg-lightbox/85`）」，淺深色皆通過 ≥ 4.5:1。
- **對照截圖**：
  - `f11-article-1440-light-before.png` → `f11-article-1440-light-after.png`
  - `f11-article-1440-dark-before.png` → `f11-article-1440-dark-after.png`
  - `f11-dev-quiz-1440-light-before.png` → `f11-dev-quiz-1440-light-after.png`
  - `f11-dev-quiz-1440-dark-before.png` → `f11-dev-quiz-1440-dark-after.png`
  - `f11-dev-ui-1440-light-after.png`、`f11-dev-ui-1440-dark-after.png`
- **跟規格不同處**：除 E-3 點名的「延伸學習 ↓」「其他 N 個段落」外，一併將同目錄下其餘 7 處使用 `text-accent` 的文字連結／按鈕改為 `text-blue-deep`，避免同類低對比殘留。

---

## F-12　頁面缺 meta description（E-3 SEO）

- **Commit**：`F-12：補齊章節頁、知識頁、首頁與各主站頁面 meta description`
- **改了什麼**：
  - 盤點 `src/app/` 全部 `page.tsx`（排除 `/dev/*`、`/admin/*`、parallel route `@*`、純轉址頁與 `(print)` 列印頁），補齊／調整共 23 頁：
    - `chapters/[chapterId]/page.tsx`：改為規格格式「`〈科目〉〈章名〉：歷年 N 題、考點地圖與相關知識頁`」（以靜態 `getAllChapterQuestionCounts()` 取題數，0 資料庫查詢）
    - `learn/[slug]/page.tsx`：取 frontmatter `summary` 前 80 字，並補無摘要時的預設句
    - `page.tsx`（首頁）、`learn/(browse)/page.tsx`、`learn/(browse)/peds/page.tsx`、`learn/[slug]/quiz/page.tsx`、`chapters/[chapterId]/quiz/page.tsx`、`search/page.tsx`、`tables/page.tsx`、`tables/knowledge/[tableId]/page.tsx`、`quiz/page.tsx`、`quiz/review/page.tsx`、`quiz/paper/[paper]/[group]/page.tsx`、`mistakes/page.tsx`、`favorites/page.tsx`、`stats/page.tsx`、`plan/page.tsx`、`plan/new/page.tsx`、`me/page.tsx`、`settings/page.tsx`、`privacy/page.tsx`、`report/page.tsx`、`mock-exam/(browse)/select/page.tsx` 均補上頁面專屬 `description`。
  - 另驗證：`subjects/page.tsx`、`subjects/[subjectId]/page.tsx`、`diseases/[tag]/page.tsx`、`exams/page.tsx`、`exams/[paper]/[group]/page.tsx`、`tables/[tableId]/page.tsx`、`changelog/page.tsx` 原已具備 `description`。
- **驗收**：`curl` 抽查 `/`、`/chapters/423`、`/learn/heart-failure`、`/subjects`、`/tables`、`/search` 皆輸出正確 `<meta name="description">`。
- **跟規格不同處**：純轉址頁（`/diseases`、`/quiz/[subjectId]`、`/quiz/[subjectId]/run`、`/mock-exam`）與列印頁（`/(print)/*`）不單獨供搜尋索引，維持原狀。

---

## F-13　介面文字的半形括號

- **Commit**：`F-13：將介面中文旁的半形括號統一改為全形括號`
- **改了什麼**：
  - 掃描 `src/`（排除 `src/data/`、`dev/`、`admin/` 與程式碼註解／正規式），將所有介面中文字串旁含中文的半形括號改為全形「（）」，僅英數者（如 `(A)(B)(C)(D)`、`(title)`）維持半形：
    - `src/app/(site)/diseases/[tag]/page.tsx`：`另有 N 篇相關知識頁（藥物、檢驗）`
    - `src/app/(site)/quiz/review/page.tsx`：`今日複習・N 題（共 M 題到期）`
    - `src/components/learn/LabeledFigure.tsx`：`隱藏（自我測驗）`
    - `src/components/learn/KnowledgeEditors.tsx`：`（子段落另外編輯；不能在這裡新增標題）`、`副標題（subtitle，可留空）`
    - `src/lib/knowledge/types.ts`：3 處護理技術／急重症／小兒分類說明舉例改用全形括號
- **對照截圖**：
  - `f6-disease-390-light-before.png` → `f13-disease-390-light-after.png`
  - `f6-disease-390-dark-before.png` → `f13-disease-390-dark-after.png`
- **跟規格不同處**：無（未改動任何題目與知識頁內容）。
