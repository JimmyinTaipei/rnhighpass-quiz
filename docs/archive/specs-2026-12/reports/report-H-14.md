# H-14 回報：iPad 加入主畫面的頂端霧化帶

## 1. 改了哪些檔

- `src/app/globals.css`：新增 `--chrome-top`（`@media (display-mode: standalone) and (hover: none)` 時為 `calc(env(safe-area-inset-top, 0px) + 24px)`）、開發模擬 `[data-sim-standalone]`（`calc(20px + 24px)`＋頂端可點穿霧化層），並更新 `.ui-dialog`、`.ui-sheet`、`.kb-table-reader-*` 讓開 `--chrome-top`
- `src/components/shell/StandaloneSimSync.tsx`（新增）：開發環境支援 `?sim=standalone`（存入 `localStorage`，站內跳頁持續）與 `?sim=off` 關閉；正式環境不執行
- `src/app/layout.tsx`：掛載 `<StandaloneSimSync />`
- `src/app/(site)/layout.tsx`：`.safe-top-strip` 改用 `h-(--chrome-top)` 與實心 `bg-page`（移除半透明與 backdrop-blur）
- `src/components/shell/MobileTopBar.tsx`：改用實心 `bg-card` 與 `pt-(--chrome-top)`
- `src/components/shell/AppSidebar.tsx`：頂端內距改用 `var(--chrome-top)`
- `src/components/shell/TitleBack.tsx`：浮動返回鈕 `top` 改用 `calc(var(--chrome-top) + 8px)`
- `src/components/quiz/ChapterQuizRunner.tsx`：作答頁頂端工具列改用實心 `bg-page` 與 `top-[calc(3rem+var(--chrome-top))]`（`md` 以上沿用 `--desk-bar`）
- `src/app/(exam)/mock-exam/layout.tsx`：模擬考頁首改為 `sticky top-0 z-30` 實心 `bg-card` 並加 `pt-(--chrome-top)`
- `src/components/tables/TableModalLink.tsx`：對話框外層頂端內距改用 `var(--chrome-top)`
- `src/components/learn/ZoomableFigureImage.tsx`：全螢幕圖片燈箱改實心 `bg-lightbox` 並用 `pt-(--chrome-top)`
- `src/components/learn/KnowledgePanel.tsx`：手機底部抽屜最大高度扣除 `--chrome-top`，`md` 以上右側面板改用 `md:pt-(--chrome-top)`
- `src/components/print/PrintToolbar.tsx`：列印工具列改實心 `bg-card` 並讓開 `--chrome-top`
- `src/components/notebook/NotebookList.tsx`：選取模式黏性列手機改為 `top-[calc(3rem+var(--chrome-top))]`
- `docs/archive/docs-2026-12/ui-system.md`：更新頂端安全區表格並補第十二節「頂端霧化帶（`--chrome-top`）」
- `docs/test-walkthrough.md`：T9 補上 `T9-10`（iPad 主畫面實機霧化帶驗收）

## 2. 驗收逐項結果

- `grep -rn "sticky\|fixed" src/` 逐一盤點：
  - 貼頂元件（`MobileTopBar`、`AppSidebar`、`.safe-top-strip`、`TitleBack`、`ChapterQuizRunner` 工具列、`Sheet`、`Dialog`、`.kb-table-reader-*`、`TableModalLink`、`ZoomableFigureImage`、`KnowledgePanel`、`PrintToolbar`、`NotebookList`、模擬考頁首）皆已套用 `--chrome-top`（或 `md` 以上透過 `--desk-bar` 對應 `--chrome-top`）並鋪實心底色
  - 底部固定元件（`MobileTabBar`、`TocDrawer` 浮動鈕、`ScrollTopButton`、`ToastProvider`、`ChapterQuizRunner` 底部作答列、`PracticeSetup` 底部列）與容器內捲動表頭（`admin/analytics`）維持原定位
- `?sim=standalone` 模擬與跳頁持續：首頁帶 `?sim=standalone` 後 `data-sim-standalone` 為 `true`、`--chrome-top` 為 `calc(20px + 24px)`，後續不帶參數跳頁至 `/`、`/chapters/423`、`/learn/heart-failure`、`/dev/quiz` 持續生效，console 0 錯誤
- 截圖（`node scripts/shot.mjs --base http://localhost:3400 --out docs/specs/reports`，皆在 `?sim=standalone` 下拍攝，目視確認所有工具列、按鈕與標題列都在 44px 霧化帶下方且捲動文字不透出）：
  - 首頁：`h14-home-1180.png`、`h14-home-820.png`
  - 章節頁捲動：`h14-chapter-scroll-1180.png`、`h14-chapter-scroll-820.png`
  - 知識頁捲動（含浮動返回鍵）：`h14-learn-scroll-1180.png`、`h14-learn-scroll-820.png`
  - 作答頁（`/dev/quiz`）：`h14-quiz-1180.png`、`h14-quiz-820.png`
  - 打開目錄／設定 Sheet：`h14-sheet-820.png`（知識頁目錄 Sheet）、`h14-sheet-1180.png`（作答設定 Sheet）
  - 表格閱讀器：`h14-table-reader-1180.png`、`h14-table-reader-820.png`

## 3. 檢查指令結果

- `pnpm lint`：0 errors（僅既有的 `scripts/table-merge.mjs` 1 warning）
- `npx next typegen && npx tsc --noEmit`：0 errors
- `node scripts/check-ui.mjs`：全部 9 項無增加，深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過（內容表 0、無新增查詢）

## 4. 3,000 人時的讀寫量

- Supabase 讀寫量：新增 **0 次**（純 CSS token、既有元件版面調整與開發環境專用 `localStorage` 模擬）

## 5. 跟規格不同的地方與原因

- **國考模擬截圖**：主站 `/mock-exam/select` 與 `/mock-exam/[paper]/[group]` 皆有 `requireUser()` 需登入，未登入的 headless Chrome 會轉回首頁，因此未附未登入截圖；`src/app/(exam)/mock-exam/layout.tsx` 頁首已比照其他貼頂元件加上 `sticky top-0 z-30 bg-card pt-(--chrome-top)`，待部署後隨 `T9-10` 實機複驗
- **1180×820 Sheet 截圖**：1180 寬時知識頁目錄採左側固定欄（不顯示「目錄」抽屜鈕），故 `1180×820` 改拍作答設定 Sheet（同用 `Sheet` 元件），`820×1180` 拍知識頁目錄 Sheet

## 6. 需要 Opus 或使用者決定的事

- 無；部署後請於 iPad 主畫面依 `docs/test-walkthrough.md` 的 `T9-10` 實機複驗
