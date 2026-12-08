# H-13 回報：目錄抽屜改用 Sheet（backlog P9）

分支：`h-13-toc-sheet`（從 `h-12-privacy-local` 開）

## 1. 改了哪些檔

- `src/components/shell/TocDrawer.tsx`：確認章節頁（`ReadingSidebar`）與知識頁（`ArticleShell`）共用 `TocDrawer`，原本仍是手刻 `<div role="dialog">`＋`motion.div`；改為使用 `src/components/ui/overlays.tsx` 的 `Sheet`（原生 `<dialog>.showModal()`），並為觸發按鈕補 `aria-haspopup="dialog"` 與 `aria-expanded`
- `src/components/reading/ReadingSidebar.tsx`：傳入 `title="章節目錄"`，並在傳給 `TocDrawer` 的內容外包 `<div data-group={subjectGroup(subject)}>`，讓 portal 到 `[data-ui="apple"]` 下的 `Sheet` 保留該考科的 `subj-*` 色系

## 2. 驗收逐項結果

- 鍵盤與無障礙行為（由 `Sheet` / `useNativeDialog` 提供，於 Chrome headless 實測確認）：
  - 點擊右下角「目錄」按鈕（或鍵盤 Enter / Space 觸發）後，開啟原生 `<dialog class="ui-sheet" open>`
  - 開啟時焦點自動移入 `<dialog>` 內部（實測 `dlg.contains(document.activeElement) === true`）並由瀏覽器原生 modal 鎖定在抽屜內
  - 開啟時背景捲動鎖定（實測 `document.documentElement.style.overflow === "hidden"`）
  - 按 `Esc`（觸發原生 `cancel` 事件，且 `stopPropagation` 不會傳到知識面板）或點背景／關閉鈕後，播放 200ms 出場動畫並卸載，焦點還原到原本的「目錄」按鈕，並解除背景捲動鎖定
- 截圖（`scripts/shot.mjs --base http://localhost:3400 --out docs/specs/reports`），`consoleErrors: []`、`exceptions: []`：
  - `h13-chapter-toc-390-light.png`（章節頁 `/chapters/412` 390px 手機底部 Sheet）
  - `h13-chapter-toc-900-light.png`（章節頁 `/chapters/412` 900px 平板右側 Sheet）
  - `h13-learn-toc-390-light.png`（知識頁 `/learn/heart-failure` 390px 淺色）
  - `h13-learn-toc-390-dark.png`（知識頁 `/learn/heart-failure` 390px 深色）

## 3. 檢查指令結果

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs`）
- `npx tsc --noEmit`：通過（0 errors）
- `node scripts/check-ui.mjs`：通過（沒有增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增查詢）

## 4. 3,000 人時的讀寫量

- 純前端 UI 元件替換，無新增任何資料庫或 API 讀寫（0 讀 / 0 寫）

## 5. 跟規格不同的地方與原因

- 無；另在 `ReadingSidebar` 補上 `data-group` 包裹層，避免 `Sheet` portal 之後失去考科色

## 6. 需要 Opus 或使用者決定的事

- 無
