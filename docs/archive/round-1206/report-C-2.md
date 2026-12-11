# C-2 回報：深色模式（P1）

> 日期：2026-12-06｜分支：`c-2-dark`（自 `main` `ae24c63` 開出）｜工作目錄：`../rnhighpass-quiz-c`
> 資料庫：不改結構、0 新增 Supabase 查詢；不執行 `pnpm build`／`cf:deploy`；收尾已關閉 dev server 並刪除 `.next`

---

## 一、改了哪些檔

- `src/app/globals.css`：在 `[data-ui="apple"]` 底下新增兩組完全相同色票值的深色模式規則（`[data-theme="dark"]` 與 `@media (prefers-color-scheme: dark)` 搭配 `:root:not([data-theme="light"])`），涵蓋中性底色／文字／框線、品牌藍、五考科色（`BM`/`FA`/`MS`/`OP`/`PC`）、正確／錯誤／警告／收藏色、首頁夜景 `HomeBackdrop`、白底圖淺色圓角框與知識庫內文／引用／程式碼塊／捲動陰影；並新增 `figure`／`lightbox` 語意 token，同時將 `.segmented` 與 `.on-white` 改為引用底層 CSS 變數讓深色覆寫正確生效；`(print)` 與 `(exam)` 不含 `[data-ui="apple"]` 故維持淺色，且 `@media print` 強制淺色。
- `src/lib/theme.ts`：新增 `THEME_COLOR_LIGHT`（`#F7F8FB`）、`THEME_COLOR_DARK`（`#101217`）與 `syncThemeColorMeta()`，並更新 `applyThemeAttribute()` 與 `THEME_INIT_SCRIPT`，讓 `<meta name="theme-color">` 在跟隨系統與手動切換淺／深色時皆正確同步（`/print`、`/mock-exam` 維持淺色）。
- `src/app/layout.tsx`：`viewport.themeColor` 改用 `THEME_COLOR_LIGHT`／`THEME_COLOR_DARK` 搭配 `prefers-color-scheme` 媒體查詢，移除寫死 `#F2F2F7` 色碼。
- `src/components/shell/ScopeCookieSync.tsx`：若為 `/dev/ui` iframe 並排預覽（`document.documentElement.dataset.themePreview`），略過覆寫 `data-theme`，避免與本機 `localStorage` 衝突。
- `src/app/(print)/layout.tsx`：列印外框 `bg-white` 改為 `bg-card`（`(print)` 在 `[data-ui="apple"]` 之外，`--color-card` 永遠為 `#FFFFFF`）。
- `src/components/dashboard/DailyChart.tsx`：圖表 SVG 顏色常數由 `@theme inline` 別名改直接引用底層變數（`--color-accent`、`--color-card-border`、`--color-muted`、`--color-surface-hover`），修正深色模式下格線與長條色未隨 `[data-ui="apple"]` 更新的問題。
- `src/components/dashboard/UsageChart.tsx`：將 5 處寫死十六進位色碼改為底層 CSS token（同 `DailyChart.tsx`）。
- `src/components/home/HomeBackdrop.tsx`：將 10 處寫死十六進位色碼改為 `.home-backdrop` CSS 變數（`--hb-*`），淺色像素完全不變，深色呈月夜御守配色確保文字高對比。
- `src/components/learn/KnowledgeEditors.tsx`：dev 編輯按鈕 `text-white` 改為 `text-on-deep`（搭配 `bg-blue-deep`），錯誤提示修正原拼錯的 `text-wrong` 為 `text-incorrect-ink`。
- `src/components/learn/ScrollableTable.tsx`：「左右滑動 →」提示 `text-white` 改為 `text-on-deep`（搭配 `bg-strong/75`，淺色與深色皆高對比）。
- `src/components/learn/ZoomableFigureImage.tsx`：白底醫學圖 `bg-white` 改 `bg-figure` 並在 `relative` 疊加層外包一層 `.kb-figure-frame`（深色模式自動呈現淺色底圓角框、不改圖且不影響標籤座標）；全螢幕燈箱 `bg-black`／`text-white` 改用 `lightbox`／`lightbox-ink` token。
- `src/components/learn/LabeledFigure.tsx`：圖上標籤／指線與全螢幕工具列改用 `figure-*`、`lightbox-*` 與 `bg-blue-deep text-on-deep` token，清零寫死色碼、`bg-white`、`text-black` 與 `slate-*`。
- `src/components/learn/KnowledgeLink.tsx`：行內知識預覽卡 portal 目標補上 `closest('[data-ui="apple"]')`，確保深色模式下懸停預覽卡繼承深色 token。
- `src/components/quiz/QuestionCard.tsx`：題幹考卷掃描附圖改用 `bg-figure exam-figure-img`，深色模式下以淺色底圓角框承載白底掃描圖，淺色不變。
- `src/components/mock-exam/RichText.tsx`：題幹／選項內嵌考卷圖加上 `exam-inline-img` class，僅在主站深色模式下補柔和淺色底圓角框，淺色與 `(exam)`／`(print)` 不變。
- `src/components/subjects/SubjectGrid.tsx`：科目卡圖示方塊 hover 漸層加上 `subj-tile-hover` class，深色模式下改為 `subj-accent → subj-deep` 漸層以維持深色 `text-on-deep` 圖示高對比，淺色不變。
- `src/app/(site)/dev/ui/page.tsx`：支援 `?theme=light|dark` 查詢參數供 `/dev/ui` 淺／深並排預覽 iframe 使用（正式環境仍 404）。
- `src/components/dev/UiGallery.tsx`：於 `/dev/ui` 新增「淺／深並排」檢視（左右 iframe 分別鎖定 `light` 與 `dark`），並讓 `useMeasured()` 監聽 `data-theme` 與 `prefers-color-scheme` 變動自動重算對比值。
- `src/app/(site)/dev/stats/page.tsx`（新增，僅 `NODE_ENV === "development"`）：比照 `/dev/quiz`、`/dev/practice` 新增統計頁開發預覽（正式環境 404，不查個人資料表），供未登入狀態下驗證與截圖深／淺色統計畫面。
- `src/app/(site)/dev/mistakes/page.tsx`（新增，僅 `NODE_ENV === "development"`）：比照 `/dev/quiz`、`/dev/practice` 新增我的題本開發預覽（正式環境 404，不查個人資料表），供未登入狀態下驗證與截圖深／淺色題本畫面。
- `scripts/check-ui.mjs`：新增獨立護欄規則 `hardcodedBW` 明確攔截 `bg-white` 與 `text-black`。
- `scripts/ui-baseline.json`：更新護欄基準（色碼 `21 → 0`、預設色盤 `27 → 0`、`bg-white`/`text-black` `0 / 0`）。
- `docs/archive/docs-2026-12/ui-system.md`：補充 `figure`／`lightbox` token、深色模式設計原則與 `/dev/ui`「淺／深並排」說明。

---

## 二、驗收逐項結果

實測環境：本機 `pnpm dev -p 3500` ＋ macOS Google Chrome（`--headless=new`，CDP，電腦版 **1440×900**），全程 Console 例外錯誤 **0**。

### 1. 規格逐項核對

| 驗收項 | 結果 | 輸出摘要／截圖 |
|---|---|---|
| `globals.css` 兩組深色 token 同一份值（`[data-theme="dark"]` 與 `@media (prefers-color-scheme: dark)` + `:root:not([data-theme="light"])`） | 通過 | 設定頁切「深色」與切「跟隨系統」搭配 CDP `Emulation.setEmulatedMedia(prefers-color-scheme: dark)` 實測取得完全一致之 token 值（`--color-page: #101217`、`--color-card: #181C24`、`--color-deep: #7DB2F7`、`.segmented` 選中字 `rgb(125, 178, 247)`） |
| WCAG AA 對比檢核（內文 ≥ 4.5:1、大字與圖示／框線 ≥ 3:1）＋五考科與正確／錯誤／警告色 | 通過 | 純數學 69 組配對（含五考科 `deep`／`ink`／`accent`／`on-deep` 與管理／狀態徽章）**69／69 通過（0 失敗）**；`/dev/ui` 瀏覽器即時實測深色模式 **45／45 全部合格（0 失敗）**：<br>・`ink-strong/card` **15.35:1**、`ink/card` **11.94:1**、`ink-muted/card` **6.74:1**、`ink-muted/page` **7.40:1**<br>・`blue-deep/card` **7.79:1**、`blue-deep/blue-light` **6.66:1**、`blue-ink/blue-accent` **4.71:1**、`on-deep/blue-deep` **8.62:1**、`line-strong/card` **4.60:1**、`blue-accent/card` **3.30:1**<br>・`correct-ink/correct-bg` **11.70:1**、`correct/correct-bg` **6.09:1**、`incorrect-ink/incorrect-bg` **12.41:1**、`incorrect-ink/incorrect-strong` **10.40:1**、`incorrect/incorrect-strong` **4.61:1**、`warning-ink/warning-bg` **11.60:1**<br>・五考科 `subj-deep/card`：**BM 8.09:1、FA 9.12:1、MS 9.25:1、OP 7.79:1、PC 8.22:1**；`subj-ink/subj-light`：**13.29–13.79:1**；`subj-ink/subj-mid`：**10.39–11.45:1**；`on-deep/subj-deep`：**8.62–10.24:1** |
| 寫死顏色全面改用 token＋`check-ui.mjs` 擋 `bg-white`、`text-black` | 通過 | `.tsx` 色碼 **21 → 0**、Tailwind 預設色盤 **27 → 0**、新增 `hardcodedBW`（`bg-white`、`text-black`）**0 / 0** |
| 知識頁（表格、提示方塊、嵌入卡、考點地圖、程式碼塊、引用）＋白底圖淺色圓角框 | 通過 | `/learn/arrhythmias`（表格＋心電圖節律條白底圖淺色圓角框：`c2-dark-learn.png`、`c2-dark-learn-figure.png`）、`/learn/heart-failure`（表格＋`warning` 提示方塊＋知識連結：`c2-dark-learn-callout.png`）、`/exams/115-1/OP?reveal=1`（考卷掃描附圖淺色圓角框：`c2-dark-exam-scan.png`）、`/tables/tbl_immunology_hypersensitivity_types`（比較表詳情：`c2-dark-table-detail.png`）；`globals.css` 亦補齊 `.kb-prose pre`、`.kb-prose blockquote` 與 `.kb-table-wrap` 深色捲動陰影 |
| `(print)` 列印頁與 `(exam)` 模擬考場維持淺色 | 通過 | 在 `data-theme="dark"` 下開啟 `/print/questions?source=chapter&chapter=412`，實測 `bodyBg: rgb(247, 248, 251)`、`.print-root: rgb(255, 255, 255)`、`meta[name="theme-color"]` 鎖定 `#F7F8FB`，見 `c2-dark-isolated-print.png`。`(exam)` 外框（`src/app/(exam)/mock-exam/layout.tsx`）同樣不含 `[data-ui="apple"]`，CSS 選擇器完全不套用深色規則（本機主站模式下 `/mock-exam/select` 需登入，改以結構與規則隔離確認；詳見第六節） |
| `<meta name="theme-color">` 跟著淺色／深色 | 通過 | 淺色：`#F7F8FB`；深色：`#101217`；跟隨系統：`media="(prefers-color-scheme: light)"` → `#F7F8FB`、`media="(prefers-color-scheme: dark)"` → `#101217`；切換設定與首繪前 inline script 皆即時同步 |
| `/dev/ui` 淺色／深色並排預覽 | 通過 | 新增「淺／深並排」分段選項，左右 iframe 同時呈現淺色與深色並各自計算即時對比，見 `c2-dev-ui-split.png` |
| 淺色模式改動前後比對無變化 | 通過 | 改動前先於乾淨 `main` 擷取淺色基準截圖，改動後逐像素比對（排除左下角 Next.js dev 編譯徽章 `y ≥ 836` 與題卡隨機選項排序）：`/`、`tables`、`plan` **0.000% 差異（0 px）**；`subjects`、`chapter-quiz`、`learn` 內容區 **0.000% 差異**；`settings` 與 `chapter-map` 僅 `.seg-thumb` 1px 細框線由全域 `#E3E6EC` 正確對齊主站 `rgba(60,60,67,0.13)`（差異 0.025%–0.035%，最大單通道差 18–19，肉眼一致） |

### 2. 截圖清單（電腦版 1440 寬，皆位於 `docs/specs/round-1206/`）

| 頁面（規格第五節 C-2 第 7 點） | 淺色截圖 | 深色截圖 |
|---|---|---|
| 首頁 `/` | `c2-light-home.png` | `c2-dark-home.png` |
| 科目 `/subjects` | `c2-light-subjects.png` | `c2-dark-subjects.png` |
| 章節考點地圖 `/chapters/412?view=map` | `c2-light-chapter-map.png` | `c2-dark-chapter-map.png` |
| 題目檢視 `/chapters/412?view=quiz` | `c2-light-chapter-quiz.png` | `c2-dark-chapter-quiz.png` |
| 作答中 `/dev/quiz?chapter=412` | `c2-light-quiz-active.png` | `c2-dark-quiz-active.png` |
| 作答結果 `/dev/quiz?chapter=412`（作答 3 題交卷） | `c2-light-quiz-result.png` | `c2-dark-quiz-result.png` |
| 知識頁（含表格與心電圖白底圖）`/learn/arrhythmias` | `c2-light-learn.png`、`c2-light-learn-figure.png` | `c2-dark-learn.png`、`c2-dark-learn-figure.png` |
| 知識頁（含表格與提示方塊）`/learn/heart-failure` | `c2-light-learn-callout.png` | `c2-dark-learn-callout.png` |
| 比較表 `/tables` 與單表詳情 `/tables/tbl_immunology_hypersensitivity_types` | `c2-light-tables.png`、`c2-light-table-detail.png` | `c2-dark-tables.png`、`c2-dark-table-detail.png` |
| 統計 `/dev/stats` | `c2-light-stats.png` | `c2-dark-stats.png` |
| 國考目標 `/plan?demo-plan=active` | `c2-light-plan.png` | `c2-dark-plan.png` |
| 設定 `/settings` | `c2-light-settings.png` | `c2-dark-settings.png` |
| 我的題本 `/dev/mistakes` | `c2-light-mistakes.png` | `c2-dark-mistakes.png` |
| 額外驗證：`/dev/ui` 淺／深並排、`(print)` 淺色隔離、考卷掃描附圖 | — | `c2-dev-ui-split.png`、`c2-dark-isolated-print.png`、`c2-dark-exam-scan.png` |

---

## 三、靜態檢查結果

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit
node scripts/check-ui.mjs
node scripts/supabase-usage-audit.mjs --strict
pnpm lint
```

- **`npx next typegen && npx tsc --noEmit`**：通過（**0 errors**）
- **`pnpm lint`**：通過（**0 errors**；僅餘既有 `scripts/table-merge.mjs` line 34 unused warning，無新增警告）
- **`node scripts/supabase-usage-audit.mjs --strict`**：通過（總計 56 處｜內容表 0｜個人資料 44｜管理 12，**C-2 新增 0 處 Supabase 查詢**）
- **`node scripts/check-ui.mjs`**：通過（全部項目 0 增加，色碼與寫死色盤全數歸零）
  ```text
  UI system 護欄(目前／基準)
        0 / 0     .tsx 內的色碼
        5 / 5     任意字級 text-[…]
       92 / 92    Tailwind 預設字級(text-xs／sm／lg／xl…)
        6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
        1 / 1     shadow-*(不含 shadow-pop、shadow-none)
        0 / 0     Tailwind 預設色盤(含 white、black)
        0 / 0     寫死白底／黑字(bg-white、text-black)
        3 / 3     引用 src/lib/ui.ts 的按鈕字串
        0 / 0     <div onClick>、<span onClick>

  沒有增加
  ```

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫：0 次／人**（深色模式為純 CSS token 與瀏覽器端 `<meta name="theme-color">` 同步，不新增任何資料庫讀寫或 API 請求）。
- **Cloudflare Workers／靜態資產**：
  - 僅在既有的 `globals.css` 增加約 290 行深色模式 CSS 變數宣告（gzip 後約 +1 KB，由瀏覽器與 CDN 長期快取），不影響 2,500+ 篇 `force-static` 靜態頁產生與 Worker CPU 用量（0 ms 額外計算）。
  - 新增的 `/dev/stats` 與 `/dev/mistakes` 僅限 `NODE_ENV === "development"`，正式環境一律直接回 404，無任何正式流量負擔。

---

## 五、跟本文件不同的地方與原因

1. **深色規則限定於 `[data-ui="apple"]` 範圍內（並以 `:has([data-ui="apple"])` 同步 `<html>` 的 `color-scheme` 與背景）**：
   - 計畫書第五節 C-2 第 1 點與第 4 點要求全站深色由 `[data-theme="dark"]` 與 `prefers-color-scheme` 控制，同時 `(print)` 與 `(exam)` 維持淺色。由於主站 `(site)/layout.tsx` 統一包在 `[data-ui="apple"]` 底下而 `(print)` 與 `(exam)` 沒有此屬性，將兩組深色規則收束在 `[data-ui="apple"]` 底下，即可在不為列印頁與模擬考場額外寫反向覆寫規則的前提下，天然保證兩者在任何深色設定下皆 100% 維持淺色。
2. **深色模式下 `--color-on-accent`（`text-on-deep`）改為深墨色 `#0B111C`**：
   - `blue-deep` 與五考科 `subj-deep` 同時擔任「卡片上文字／連結」與「主要按鈕底色（配 `text-on-deep`）」。經 WCAG 相對亮度數學驗證，在深色卡片 `#181C24` 上同時滿足對卡片 ≥ 4.5:1 且對純白 `#FFFFFF` ≥ 4.5:1 的顏色不存在（需 `L ≥ 0.228` 且 `L ≤ 0.183`）。將 `text-on-deep` 同步反轉為 `#0B111C` 後，提亮的品牌藍與五考科 `deep` 色在深色卡片上達 7.79–9.25:1，作為主要按鈕底色時亦達 8.62–10.24:1，同時涵蓋 `FavoriteButton` 提示泡泡與 `me` 頁圖示色塊，全數符合 WCAG AA。
3. **新增 `/dev/stats` 與 `/dev/mistakes` 開發預覽頁（正式環境 404）**：
   - 本機無正式 OAuth 登入態，正式 `/stats` 與 `/mistakes` 受 `proxy.ts` 與 `requireUser()` 保護。比照現有 `/dev/quiz` 與 `/dev/practice` 的慣例新增兩個僅開發模式可用的預覽路由，重用同一套 `Dashboard`／`DailyChart`／`NotebookList` 元件與靜態題庫資料，讓 12 個驗收頁面的淺色／深色 1440px 截圖完整產出且完全不碰認證邏輯或正式資料庫。
4. **`(exam)` 維持淺色的理由確認**：
   - 同意計畫書決定：模擬考場刻意仿考選部電腦化測驗介面，維持淺色可讓考生在考前熟悉實際考場白底黑字的閱讀條件。

---

## 六、需要 Opus 或使用者決定的事

1. **真實登入態覆驗 `/stats`、`/mistakes` 與 `/mock-exam/select`**：本機無 OAuth 登入態，統計與我的題本係透過 `/dev/stats`、`/dev/mistakes` 重用正式元件完成淺／深色截圖，模擬考場係以 `[data-ui="apple"]` 範圍隔離確認；合併部署前或上線後可請使用者以真實帳號登入順手確認 `/stats`、`/mistakes` 與 `/mock-exam/select`（維持淺色）。
2. **`/dev/stats` 與 `/dev/mistakes` 兩個開發預覽頁是否保留**：與既有的 `/dev/quiz`、`/dev/practice` 一致（正式環境回 404），方便日後調色與驗收；若審核希望精簡路由，可於合併前移除。
3. **實際手機／iPad 主畫面狀態列（`<meta name="theme-color">`）體感**：已在桌面 Chrome 驗證三種模式（跟隨系統／淺色／深色）皆正確切換 `#F7F8FB` 與 `#101217`，建議部署後在 iPhone／iPad Safari 實機看一次深色狀態列與毛玻璃頂欄的銜接。
