# 回報：電腦版內容區寬度統一與返回／回到頂端對齊（desktop-layout）

> 分支：`neon-desktop-layout`（worktree：`../rnhighpass-quiz-d`）
> 製作：Antigravity Neon medium（2026-12-14）
> 類型：純版面樣式、浮動按鈕定位、文件規範與測試更新（不碰資料庫、不改公開開關、不改資料查詢）

## 一、改了哪些檔

### 1. 寬度統一為 2 階標準（`max-w-4xl` 標準寬 ／ `max-w-6xl` 寬版）
- `src/app/(site)/me/page.tsx`：外層 `<main>` 由 `max-w-xl` 統一為標準寬 `max-w-4xl`
- `src/app/(site)/settings/page.tsx`：外層 `<main>` 由 `max-w-xl` 統一為標準寬 `max-w-4xl`
- `src/app/(site)/learn/page.tsx`：外層由 `<div className="... max-w-6xl ... xl:max-w-[54rem]">` 統一改為語意化 `<main className="... max-w-4xl ... py-8">`（扣 `px-4` 後內欄精準對齊 `54rem`）
- `src/app/(site)/changelog/page.tsx`：外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/guide/page.tsx`：外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/guide/ai-key/page.tsx`：外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/guide/home-screen/page.tsx`：外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/privacy/page.tsx`：外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/report/page.tsx`：外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/support/page.tsx`：外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/components/plan/PlanNewView.tsx`：外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/exams/[paper]/[group]/page.tsx`：外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`（與章節題卡 `54rem` 同寬）
- `src/app/(site)/exams/[paper]/[group]/loading.tsx`：同步由 `max-w-3xl` 改為 `max-w-4xl`
- `src/app/(site)/chapters/[chapterId]/quiz/page.tsx`：作答外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/diseases/[tag]/quiz/page.tsx`：作答外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/learn/[slug]/quiz/page.tsx`：作答外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/quiz/[subjectId]/run/page.tsx`：作答外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/quiz/paper/[paper]/[group]/page.tsx`：作答外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/quiz/review/page.tsx`：複習作答外層 `<main>` 由 `max-w-3xl` 統一為 `max-w-4xl`
- `src/app/(site)/dev/notes/page.tsx`、`src/app/(site)/dev/quiz/page.tsx`、`src/app/(site)/dev/report/page.tsx`：同步由 `max-w-3xl` 改為 `max-w-4xl`
- `src/app/(site)/exams/page.tsx`、`src/app/(site)/exams/loading.tsx`：外層 `<main>` 由 `max-w-5xl` 統一為寬版 `max-w-6xl`
- `src/app/(site)/plan/page.tsx`、`src/components/plan/PlanHubView.tsx`、`src/components/plan/PlanLifecycle.tsx`：外層由 `max-w-5xl` 統一為寬版 `max-w-6xl`
- `src/app/(site)/stats/page.tsx`：空狀態 `<main>` 由 `max-w-5xl` 統一為 `max-w-6xl`；有目錄時 `PageHeader` 改傳 `hideBack`（交由 `StatsToc` 呈現返回鍵）
- `src/app/(site)/dev/stats/page.tsx`：同步 `PageHeader` 傳 `hideBack`
- `src/components/home/HomeDashboardView.tsx`：在 `max-w-6xl` 容器掛上 `data-content-frame`，讓超寬螢幕下浮動按鈕能對齊儀表板內容區右緣

### 2. 電腦版「返回」與「回到最頂端」對齊
- `src/components/shell/ScrollTopButton.tsx`：電腦版（`≥ 1024px`）依 `document.documentElement.clientWidth` 與 `[data-content-frame]`／`<main>` 實際右緣動態計算並寫入 `--desktop-float-right`，右側留白 ≥ 76px 時貼齊白色主內容區右緣外側 16px，留白不足或 1024px iPad 退回 `24px`（`1.5rem`），手機（390px）維持原本觸控位置
- `src/components/chain/ChainReturnPill.tsx`：主站模式改吃 `md:right-(--desktop-float-right,1.5rem)`，與「回到頂端」維持同一垂直對齊線
- `src/components/quiz/WrongQuestionList.tsx`：浮動「答案表」改吃 `md:right-(--desktop-float-right,1.5rem)`，與「回到頂端」維持同一垂直對齊線
- `src/components/dashboard/StatsToc.tsx`：比照知識頁／章節頁，在左側常駐目錄頂端加入 `BackButton`（隨目錄 sticky），並在 `md`–`lg` 抽屜模式於上方補上 `BackButton`，避免舊版 `TitleBack` 捲動後浮蓋在左側目錄上

### 3. 設計規範、說明與測試更新
- `docs/網站/UI/設計規範.md`：新增第十八節「電腦版內容區寬度與浮動按鈕對齊」，更新第四節範例與最後核對日期
- `docs/網站/導覽/返回規則.md`：對應程式補列 `StatsToc.tsx` 並更新最後核對日期
- `scripts/test-table-canonical.ts`：依目前 TM-22 實際結構（338 對／57 張純 PDF，共 395 張）更新舊寫死數字 294／90，未更動任何表格資料

## 二、盤點前後寬度對照表（1440px 電腦版）

| 頁面／路由 | 改前外層寬度 | 改後階級與寬度 | 備註 |
|---|---|---|---|
| `/`（首頁 Dashboard） | `max-w-6xl` (1152px) | **寬版 `max-w-6xl`** | 加 `data-content-frame` 供超寬對齊 |
| `/subjects`、`/subjects/[subjectId]` | `max-w-6xl` (1152px) | **寬版 `max-w-6xl`** | 維持不變 |
| `/quiz`（刷題設定） | `max-w-6xl` (1152px) | **寬版 `max-w-6xl`** | 維持不變 |
| `/exams`（歷年考題總覽） | `max-w-5xl` (1024px) | **寬版 `max-w-6xl`** | 與科目／刷題／趨勢對齊 |
| `/exams/trends`（國考章節趨勢） | `max-w-6xl` (1152px) | **寬版 `max-w-6xl`** | 維持不變 |
| `/plan`（考試目標） | `max-w-5xl` (1024px) | **寬版 `max-w-6xl`** | 含多欄考卷格線與生命週期橫幅 |
| `/tables`、`/tables/[id]`、`/tables/knowledge/[id]` | `max-w-6xl` (1152px) | **寬版 `max-w-6xl`** | 寬表維持不變 |
| `/stats`（做題統計） | `max-w-6xl`（空狀態 `max-w-5xl`） | **寬版 `max-w-6xl`** | 左側 220px 目錄（頂端納入返回鍵）＋數據主欄 |
| `/admin/analytics` | `max-w-6xl` (1152px) | **寬版 `max-w-6xl`** | 維持不變 |
| `/learn/[slug]`、`/learn/(browse)`、`/chapters/[id]`、`/diseases/[tag]` | `max-w-6xl` 兩欄／超寬三欄 `54rem` 置中 | **含左側目錄閱讀框（內欄 `54rem`）** | 閱讀白卡 864px，與標準寬內欄完全一致 |
| `/learn`（知識庫首頁） | `max-w-6xl xl:max-w-[54rem]` | **標準寬 `max-w-4xl`** (896px) | 扣 `px-4` 後內欄精準 54rem (864px) |
| `/favorites`、`/mistakes`、`/search`、`/admin/reports` | `max-w-4xl` (896px) | **標準寬 `max-w-4xl`** (896px) | 維持不變 |
| `/me`、`/settings` | `max-w-xl` (576px) | **標準寬 `max-w-4xl`** (896px) | 消除切頁時大幅縮窄的跳動 |
| `/changelog`、`/guide`（含子頁）、`/privacy`、`/report`、`/support`、`/plan/new` | `max-w-3xl` (768px) | **標準寬 `max-w-4xl`** (896px) | 與收藏／錯題／搜尋白卡同寬 |
| `/exams/[paper]/[group]` 與所有作答頁（`quiz`／`run`／`review`） | `max-w-3xl` (768px) | **標準寬 `max-w-4xl`** (896px) | 題卡內欄 54rem，與章節／疾病題目頁完全一致 |
| `error.tsx`、`not-found.tsx` | `max-w-md` (448px) | `max-w-md`（例外保留） | 居中錯誤狀態卡 |

## 三、驗收逐項結果

1. **`node --experimental-strip-types scripts/test-table-canonical.ts`**：全部 5 項測試通過（338 對合併表、57 張純 PDF、共 395 張）。
2. **`npx tsc --noEmit`**：0 error。
3. **`npx eslint`（所有修改之 `.ts`/`.tsx`）**：0 error、0 warning。
4. **`node scripts/check-ui.mjs`**：0 新增違規，深色模式兩組宣告一致。
5. **`node scripts/supabase-usage-audit.mjs --strict`**：總計 64 處呼叫（內容表 0｜個人資料 42｜管理 22），0 新增查詢。
6. **`node scripts/docs-sync-check.mjs`**：檢查完成，已同步更新 `docs/網站/UI/設計規範.md` 與 `docs/網站/導覽/返回規則.md`（其餘僅調整外層 `max-w-*` 寬度之頁面未改變功能邏輯）。
7. **多頁截圖驗證（`scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports`，0 console error、0 exception）**：
   - 1440px 淺／深色對照：
     - `dl-home-light-1440.png`、`dl-home-dark-1440.png`
     - `dl-favorites-light-1440.png`、`dl-favorites-dark-1440.png`
     - `dl-quiz-light-1440.png`、`dl-quiz-dark-1440.png`
     - `dl-search-light-1440.png`、`dl-search-dark-1440.png`
     - `dl-settings-light-1440.png`、`dl-settings-dark-1440.png`
     - `dl-stats-light-1440.png`、`dl-stats-dark-1440.png`
     - `dl-trends-light-1440.png`、`dl-trends-dark-1440.png`
     - `dl-learn-light-1440.png`、`dl-learn-dark-1440.png`
   - 1440px 捲動對齊驗證：
     - `dl-changelog-scrolled-light.png`（標準寬 `max-w-4xl`：左上浮動「← 返回」與右下浮動「↑」對稱貼齊白卡左右緣外側 16px）
     - `dl-learn-scrolled-light.png`（知識頁 `54rem` 閱讀欄：左側目錄頂端「← 返回」與右下浮動「↑」貼齊白卡右緣外側 16px）
   - 390px 手機版不遮擋驗證：
     - `dl-mobile-learn-scrolled.png`（`ScrollTopButton` top 696–740、`目錄` top 742–780、底欄 788–844，零重疊）
     - `dl-mobile-stats-scrolled.png`（同上，零重疊）
     - `dl-mobile-settings.png`（手機版設定頁排版正常）

## 四、3,000 人時的讀寫量

- 本次為純版面寬度、浮動按鈕定位與測試修正，對 Supabase 讀寫 **0 次新增**。

## 五、跟規格不同的地方與原因

- 無偏離。額外順手修正做題統計頁（`/stats`）在電腦版捲動時，`PageHeader` 內建 `TitleBack` 會浮蓋在左側常駐目錄上的小問題，將其統一改放於 `StatsToc` 頂端（與知識頁、章節頁、疾病頁一致）。

## 六、需要 Opus／A 或使用者決定的事

- 無阻塞項目，停下來等 A 抽查合併。

## 審查

- **審查方式**：自審（本包僅改樣式、版面寬度、浮動按鈕定位、文件與既有測試計數，不碰資料庫與權限／寫入）
- **審查人與日期**：Antigravity Neon medium（2026-12-14）
- **逐項結果**：
  1. 電腦版 2 階標準寬度收斂（`max-w-4xl`／`max-w-6xl`）與閱讀欄維持 `54rem`：**通過**（已核對全站路由與 1440px 淺深色截圖，並寫入 `docs/網站/UI/設計規範.md`）
  2. 電腦版「返回」與「回到最頂端」對齊白色主內容區邊緣、手機／iPad 不遮擋：**通過**（已驗證 1440px 捲動後 `ScrollTopButton` 與白卡右緣間距 16px、390px 手機與「目錄」鈕／底欄零重疊）
  3. `scripts/test-table-canonical.ts` 更新為 338／57（共 395 張）：**通過**（5/5 全綠，未改任何表格資料）
  4. `tsc`、`eslint`、`check-ui`、`supabase-usage-audit --strict`、`docs-sync-check`：**通過**
