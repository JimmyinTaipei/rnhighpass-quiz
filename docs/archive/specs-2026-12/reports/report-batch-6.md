# 批次 6 總回報（H-14、G-1、F-14）

- Worktree：`../rnhighpass-quiz-h`
- 分支鏈：`main` → `h-14-standalone-top`（H-14）→ `g-1-guide`（G-1）→ `f-14-perf`（F-14，目前所在分支）
- 狀態：已完成並全部通過 `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`；已停止本機伺服器並刪除 `.next`，等待 Opus 審核，未合併、未部署

---

## H-14：iPad 加入主畫面的頂端霧化帶（`h-14-standalone-top`）

- **改了什麼**：
  - `globals.css` 新增 `--chrome-top`（`@media (display-mode: standalone) and (hover: none)` 時加 24px 霧化帶高度）與開發模擬 `[data-sim-standalone]`（`calc(20px + 24px)`＋頂端可點穿霧化層），新增 `StandaloneSimSync` 支援 `?sim=standalone`（存 `localStorage` 跨頁持續）與 `?sim=off`。
  - 盤點全站 `sticky`／`fixed` 元件，將 `MobileTopBar`、`AppSidebar`、`.safe-top-strip`、`TitleBack`、`ChapterQuizRunner` 工具列、`Sheet`、`Dialog`、`.kb-table-reader-*`、`TableModalLink`、`ZoomableFigureImage`、`KnowledgePanel`、`PrintToolbar`、`NotebookList` 與模擬考頁首改用 `--chrome-top`（或 `md` 以上 `--desk-bar`）並鋪實心底色。
  - 更新 `docs/archive/docs-2026-12/ui-system.md`（補第十二節）與 `docs/test-walkthrough.md`（補 `T9-10`）。
- **驗收**：`?sim=standalone` 下 `1180×820` 與 `820×1180` 共拍 12 張截圖（首頁、章節捲動、知識頁捲動含浮動返回鍵、作答頁、目錄／設定 Sheet、表格閱讀器），所有貼頂元件均清楚落在 44px 霧化帶下方，0 console error；詳見 [report-H-14.md](report-H-14.md)。
- **跟規格不同處**：主站 `/mock-exam/*` 需登入，未登入 headless Chrome 會導回首頁，故未附模擬考截圖（頁首已套用 `pt-(--chrome-top)` 與實心 `bg-card`）；`1180×820` 知識頁無目錄抽屜鈕，改拍作答設定 Sheet（同元件），`820×1180` 拍知識頁目錄 Sheet。
- **需要決定的事**：無（部署後依 `T9-10` 於實機 iPad 主畫面複驗）。

---

## G-1：使用說明區＋加入主畫面教學（`g-1-guide`）

- **改了什麼**：
  - 新增靜態頁（`force-static`）`/guide`「使用說明」與 `/guide/home-screen`「把網站加入主畫面」，含保留登入與避免 Safari 7 天清除本機資料說明，以及 iPhone（Safari）、iPad（Safari）、Android（Chrome）各 4 步自繪 CSS token／SVG 示意圖（不含官方截圖或圖示）。
  - 更新 `src/lib/nav-items.ts`（`sectionOf`、`parentOf`、`titleOf`），並於「我的」頁與設定頁底部加入「使用說明」入口（首頁未加）。
- **驗收**：`1440` 淺深色、`390` 手機版與 `/me`、`/settings` 入口共 8 張截圖，0 console error，靜態建置通過；詳見 [report-G-1.md](report-G-1.md)。
- **跟規格不同處**：無。
- **需要決定的事**：無。

---

## F-14：知識頁與首頁的 JS 負擔（`f-14-perf`）

- **改了什麼**：
  - 基準盤點前 5 大 chunk，找出兩大可低風險移除的首屏負擔：`@supabase/supabase-js`（252.8 KB）由外框登入／登出鈕與 `ViewerProvider` 全站同步載入、`motion/react`（142.6 KB）由 `(site)/loading.tsx`（`MorphingSquare`）及多個輕量元件帶入全站；另發現知識頁預設收合的 `<details>` 提早水合全部 51 張 `QuestionCard` 與 20+ 個 `ReportForm`。
  - 改為：點擊登入／登出或已登入後才動態 `import("@/lib/supabase")`；`MorphingSquare`、`FavoriteButton`、`EmbedBadge`、`ChapterPicker`、`TableModalLink`、`ZoomableFigureImage` 改用純 CSS 動畫移除 `motion/react`；`ScopedQuestionBlock` 的 `QuestionList` 與 `ReportButton` 的 `ReportForm` 改用 `next/dynamic` 且展開／點擊時才掛載。
- **驗收**：同機 `pnpm build` + `next start` + Lighthouse 行動版 3 次中位數改前／改後全面超越 10% 門檻：
  - 首頁 `/`：Total JS `304 → 190 KB`（**-37.5%**）、Unused JS `124 → 23 KB`（**-81.5%**）、Bootup `834 → 626 ms`（**-24.9%**）、TBT `213 → 157 ms`（**-26.3%**）、Perf `91 → 93`
  - 心衰竭知識頁 `/learn/heart-failure`：HTML `1,072.5 → 607.3 KB`（**-43.4%**）、Total JS `336 → 209 KB`（**-37.8%**）、Unused JS `116 → 23 KB`（**-80.2%**）、Bootup `1,404 → 759 ms`（**-45.9%**）、TBT `1,338 → 990 ms`（**-26.0%**）、Perf `70 → 73`
  - 考點地圖 `/chapters/423`：Total JS `319 → 202 KB`（**-36.7%**）、Unused JS `115 → 23 KB`（**-80.0%**）、Bootup `1,233 → 868 ms`（**-29.6%**）、TBT `591 → 504 ms`（**-14.7%**）、Perf `82 → 84`
  - 詳見 [report-F-14.md](report-F-14.md)（含後續大改建議）。
- **跟規格不同處**：無。
- **需要決定的事**：無。
