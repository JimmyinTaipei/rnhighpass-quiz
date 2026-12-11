# 批次 21b 報告：全站搜尋統一、章節目錄頂端與收藏本分類

> 2026-12-08｜分支：`b21b-search`（從 `b21a-buttons` `5413532` 開）｜worktree：`../rnhighpass-quiz-d`（port 3200）
> 盤點總表：[report-21-audit.md](report-21-audit.md)｜截圖：`screens-21/21b-*.png`（電腦版淺色 1440 寬）

---

## 一、規則寫入文件

- 已於 `docs/archive/docs-2026-12/ui-system.md` 新增「十四、搜尋框（批次 21b，2026-12-08）」，確立全站搜尋三型規範：
  - **送出型**：放大鏡＋框＋「搜尋」按鈕＋框上方「搜尋範圍：XX」（寬度 < 360px 鈕縮為放大鏡圖示但仍是一顆送出鈕）
  - **篩選型**：漏斗圖示＋框，沒有按鈕、placeholder「篩選…」開頭、框下「共 N 筆」、有字出現 ×
  - **圖示型**：放大鏡鈕，帶入目前範圍前往 `/search`，回來靠 `/search` 標題上方的「← 返回」

---

## 二、全站搜尋入口調整總表

| 頁面（檔案） | 種類 | 改前 | 改後 |
|---|---|---|---|
| 全站搜尋 `/search`（`SearchApp.tsx`、`nav-history.ts`、`AppSidebar.tsx`、`MobileTabBar.tsx`） | 送出型 | 膠囊框＋放大鏡＋×；無「搜尋範圍：」標籤、無「搜尋」鈕、無返回鍵 | 框上方動態顯示「搜尋範圍：…」、右側加「搜尋」按鈕（<360px 縮放大鏡，保留即時搜尋）；從站內其他頁進來時標題上方顯示「← 返回」，直接打網址或點側欄／底部頁籤「搜尋」時不顯示 |
| 知識庫首頁 `/learn` 與比較表考題分頁 `/tables`（`SearchBox.tsx`） | 送出型 | 放大鏡＋框＋「搜尋」鈕（無自訂 ×、窄寬未縮圖示） | 統一 `border-line-strong`、`min-h-(--tap)`、有字出現 ×、寬度 < 360px 鈕縮放大鏡圖示 |
| 知識庫系統頁 `/learn/system/[id]`、類型頁 `/learn/type/[type]`、兒科 `/learn/peds`（`learn/(browse)/layout.tsx`、`LearnSidebar.tsx`、各頁） | 送出型＋返回 | `SearchBox` 在頁面最上方；返回鍵在標題上方（移除 `LearnLayoutSearch.tsx`） | 搜尋框移到標題下方（與 `/learn` 一致）；電腦版 `← 返回` 移到左側目錄「知識庫」上方左上角（`md`–`lg` 側欄收起時保留標題上方返回） |
| 比較表・知識庫表格分頁 `/tables?source=kb`（`KnowledgeTablesBrowser.tsx`、`SearchField`、`SystemDropdown.tsx`） | 篩選型 | 放大鏡圖示＋「搜尋知識庫表格…」＋兩排系統／類型膠囊 | ① `SearchField` 改漏斗圖示（`Filter`）＋「篩選知識庫表格…」＋有字出現 ×；② 第一行改「篩選框＋右邊『系統：全部 ▾』下拉選單（含即時張數、0 張灰掉仍可點選）」；③ 框下顯示「共 N 筆（M 篇知識頁）」；④ 第二行只留類型膠囊；⑤ URL 參數（`source=kb`、`q`、`sys`、`cat`）完全沿用 |
| 疾病索引側欄 `/diseases/[tag]`（`DiseaseSidebar.tsx`） | 篩選型 | 放大鏡圖示＋圓膠囊框「搜尋疾病」 | 改漏斗圖示＋`border-line-strong`＋placeholder 改「篩選疾病」＋有字出現 ×＋篩選時框下顯示「共 N 筆」（**刻意不動同檔下方「科目瀏覽」連結，留給 Sonnet 21c**） |
| 知識頁左側目錄頂端 `/learn/[slug]`（`ArticleToc.tsx`） | 圖示型 | 沒有搜尋入口 | 目錄頂端加放大鏡鈕，前往 `/search?scope=knowledge`，靠 `/search` 的「← 返回」回來 |
| 章節頁左側目錄頂端與工具列 `/chapters/[chapterId]`（`ReadingSidebar.tsx`、`ChapterPicker.tsx`、`ReadingControls.tsx`、`ViewControls.tsx`、`globals.css`） | 圖示型＋目錄頂端 | 放大鏡與展開／收合擠在章名右邊；章名無邊框；「考點總覽／題目瀏覽」選中字是藍色 | ① 展開／收合兩顆鈕移回內容區（「考點總覽／題目瀏覽」右邊、「匯出本章 PDF」左邊，透過既有 `TopicHashOpener` 插入，**完全不碰 `chapters/[chapterId]/page.tsx`**）；② 章名改有邊框下拉鈕（章名＋▾，hover 有底色）；③ 放大鏡移到章名下拉鈕左邊；④ 首次進入顯示小提示「點章名可以切換章節」，按 × 關閉後寫入 `localStorage`（`hint:chapter-picker:v1`）不再出現；⑤ 「考點總覽／題目瀏覽」選中文字改 `var(--subj-deep)` 科目色 |
| 收藏本・知識頁與表格分頁 `/favorites?tab=knowledge|tables`（`KnowledgeFavoriteList.tsx`、`TableFavoriteList.tsx`、`knowledge-favorites.ts`、`favorites/page.tsx`、`dev/favorites/page.tsx`） | 分類下拉 | 知識頁與表格皆平鋪列出、無系統分組 | ① 依靜態資料「主分類」分組（表格跟著所在知識頁走、沒有主分類歸「其他」），每篇只出現一組不重複；② 只顯示有收藏的分組，組名後標示篇數／張數；③ 上方沿用 21b #8 同一個 `SystemDropdown`（「系統：全部 ▾」）；④ 純前端靜態分類，不動資料庫 |

---

## 三、實測與驗證

- **互動實測（Headless Chrome 1440×900）**：
  - `/chapters/325`：「考點總覽」實測字色 `rgb(180, 72, 92)`（`#B4485C` 基礎醫學科目色）；首次進入顯示「點章名可以切換章節」，按 × 後立即消失並寫入 `localStorage['hint:chapter-picker:v1'] = "1"`
  - 從 `/chapters/325` 點左側目錄放大鏡進入 `/search?subject=01_生解`：標題上方顯示 `← 返回`，範圍顯示「搜尋範圍：生解的題目與表格」
  - 從 `/chapters/325` 點左側側欄「搜尋」進入 `/search`：不顯示 `← 返回`；直接打網址開 `/search` 亦不顯示 `← 返回`
- **靜態檢查與單元測試**：
  - `npx eslint`：0 錯誤（既有 `scripts/table-merge.mjs` 1 warning）
  - `npx next typegen && npx tsc --noEmit`：通過
  - `node scripts/check-ui.mjs`：通過（無新增違規，Tailwind 預設字級 88／90）
  - `node scripts/supabase-usage-audit.mjs --strict`：通過（60 處呼叫，0 內容表，無新增讀寫）
  - `scripts/test-*.ts`（14 支）與 `scripts/lib/*.test.mjs`（52 項）：全數通過
- **截圖（電腦版淺色 1440 寬，0 console error／0 exception）**：
  - `21b-before-search-light-1440.png` → `21b-after-search-light-1440.png`（直接進入）＆ `21b-after-search-from-chapter-light-1440.png`（從章節頁放大鏡進入，含 `← 返回`）
  - `21b-before-learn-neuro-light-1440.png` → `21b-after-learn-neuro-light-1440.png`
  - `21b-before-tables-kb-light-1440.png` → `21b-after-tables-kb-light-1440.png` ＆ `21b-after-tables-kb-dropdown-light-1440.png`
  - `21b-after-chapter-light-1440.png`（生解 Ch01 `/chapters/325`，含科目色切換鈕、展開／收合鈕、放大鏡在左、章名下拉框與首次提示）
  - `21b-before-disease-light-1440.png` → `21b-after-disease-light-1440.png`
  - `21b-before-learn-article-light-1440.png` → `21b-after-learn-article-light-1440.png`
  - `21b-before-fav-kb-light-1440.png` → `21b-after-fav-kb-light-1440.png`
  - `21b-before-fav-tables-light-1440.png` → `21b-after-fav-tables-light-1440.png`
- **手機 390 寬橫向捲動檢查**：`/search`、`/learn`、`/learn/system/neuro`、`/learn/type/drug`、`/tables?source=kb`、`/chapters/325`、`/diseases/便秘`、`/learn/arrhythmias`、`/dev/favorites?tab=knowledge`、`/dev/favorites?tab=tables` 皆無橫向捲動（`scrollWidth === 390`）。
