# 11c 回報：鍵盤操作、浮層焦點、刷題頁與手機體驗（F-1、D-4、G-1、G-2、F-2、E-2 前兩點）

- **分支**：`r2-fix-11c`（自 `r2-fix-11b` `e63987b` 開出）
- **對應問題**：`docs/specs/reports/report-R2-2026-12-07.md` F-1、D-4、G-1、G-2、F-2、E-2（第 1、2 項）
- **日期**：2026-12-07

## 1. 改了哪些檔

- `src/components/quiz/ChapterQuizRunner.tsx`：
  - F-1：全域 `keydown` 監聽中，當焦點落在 `button`、`a`、`summary`、`[role="button"]`、`[role="radio"]`、`[role="checkbox"]`、`[role="tab"]` 時，`Enter` 與 `Space` 一律直接 `return`，交給元素本身執行，不再跳題或誤交卷。
  - G-1：作答列跳題透明 `<select>` 加上 `text-base`（16px），避免 iOS Safari 點擊放大。
  - E-2（第 1 項）：手機小卡操作提示改為「點下方「1 / N」可跳題」，與實際底部按鈕文字對齊。
- `src/components/quiz/PracticeSetup.tsx`：
  - D-4：保留 `listAnswerStatus()` 回傳的 `loggedIn`，當 `loggedIn === false` 且選取「沒做過／曾答錯」時於「做題狀態」區顯示登入提示與「前往登入」連結（`/?next=/quiz`）；題數選「自訂」且值 `< 1` 或空白時透過 `TextField` 的 `error` 顯示「請輸入 1 以上的題數」。
  - G-2：掛載時於 `document.documentElement` 設定計數式 `data-has-practice-bar="true"`（比照 `TocDrawer` 的 `data-has-toc-drawer`），卸載時清除。
- `src/components/search/SearchApp.tsx`：G-1：「更多篩選」的 `FilterSelect`（3 個 `<select>`）由 `text-ui` 改為 `text-base`（16px）。
- `src/components/reading/SittingControls.tsx`：G-1：梯次起訖 `<select>` 移除 `md:text-sm` 改維持 `text-base`（16px），確保所有視窗與觸控裝置皆 ≥ 16px。
- `src/components/ui/overlays.tsx`：匯出既有的 `portalRoot()` 與計數式 `lockScroll()`，供燈箱、比較表彈窗與側邊欄浮層共用同一套捲動鎖。
- `src/components/learn/ZoomableFigureImage.tsx`：F-2：圖片燈箱改用原生 `<dialog>.showModal()`（透過 `portalRoot()` 掛載、內建焦點鎖定與 `onCancel` Esc 關閉、阻止 Esc 冒泡到知識面板、共用 `lockScroll()` 與關閉後焦點還原）。
- `src/components/tables/TableModalLink.tsx`：F-2：比較表彈窗改用原生 `<dialog>.showModal()`（透過 `portalRoot()` 掛載並繼承 `data-group` 考科色、內建焦點鎖定與 Esc 關閉、點背景關閉、共用 `lockScroll()` 與焦點還原，保留 11a 載入失敗重試流程）。
- `src/components/shell/AppSidebar.tsx`：F-2：iPad 浮層模式補上 `role="dialog"`、`aria-modal="true"`、`aria-label="主選單"`、`lockScroll()`、`Escape` 鍵關閉、焦點移入收合鈕及手動關閉後焦點還原至觸發鈕。
- `src/components/learn/KnowledgePanel.tsx`：F-2：手機版面板補上 `aria-modal={!wide || undefined}` 與 `Escape` 關閉保護（`!e.defaultPrevented`），未改動任何手勢與動畫參數。
- `src/components/plan/NationalPlanForm.tsx`：E-2（第 2 項）：移除資料表未套用提示中的內部編號「（0018）」。
- `src/app/globals.css`：新增 `:root[data-has-practice-bar] { --scroll-top-mobile-offset: 5rem; }` 與 `.ui-table-modal`、`.kb-lightbox-dialog` 原生 `<dialog>` 基礎樣式。
- `docs/specs/reports/11c-practice-390-light.png`：390×844 淺色刷題頁捲動後截圖，確認回到頂端鈕與底部黏性「開始（50 題）」列無重疊。
- `docs/specs/reports/report-11c.md`：本回報文件。

## 2. 驗收逐項結果

### Headless Chrome CDP 實測（port 3200）
1. **F-1 做題頁鍵盤 Enter（`/dev/quiz`）**：
   - 聚焦第 1 題選項（`[role="radio"]`）按 `Enter` → `{ qIndex: 1, checked: 1 }`（正確選取選項，不再跳至第 2 題）。
   - 切到第 2 題後聚焦「上一題」按 `Enter` → `{ qIndex: 1 }`（正確回到第 1 題，不再往前跳題）。
2. **D-4 刷題頁未登入提示與自訂題數錯誤（`/dev/practice`）**：
   - 展開「做題狀態」點「曾答錯」→ 顯示「登入後才能依作答紀錄篩選『沒做過』或『曾答錯』題目」與「前往登入」連結（`a[href="/?next=/quiz"]`）。
   - 題數切「自訂」並清空輸入值 → 欄位顯示「請輸入 1 以上的題數」。
3. **G-1 三處 `<select>` 實測字級 ≥ 16px**：
   - `/dev/quiz` 跳題選單：`16px`
   - `/search?q=心衰竭` 更多篩選 3 個 `<select>`：`16px`、`16px`、`16px`
   - `/dev/practice` `SittingControls`（1440px 下實測）：「從哪一次」`16px`、「到哪一次」`16px`
4. **F-2 原生 `<dialog>` 與 iPad 側邊欄 Esc**：
   - `/learn/heart-failure` `ZoomableFigureImage` 燈箱：`<dialog class="kb-lightbox-dialog">` `open: true, :modal: true`，按 `Esc` 後關閉且焦點回到原觸發按鈕（`放大檢視:Frank–Starling 曲線與心衰竭用藥`）。
   - `/chapters/423` `TableModalLink` 比較表彈窗：`<dialog class="ui-table-modal">` `open: true, :modal: true`，按 `Esc` 後關閉且焦點回到原觸發 `BUTTON`。
   - iPad `820×1180` `/chapters/423` `AppSidebar` 浮層：展開後具 `[role="dialog"][aria-modal="true"]` 且焦點移至「收合側邊欄」；按 `Esc` 後關閉（`stillOpen: false`）且焦點還原至「展開側邊欄」。
5. **G-2 390×844 `/dev/practice` 捲動後不重疊＋截圖**：
   - `document.documentElement.dataset.hasPracticeBar === "true"`、`ScrollTopButton` `opacity: 1`。
   - 座標實測：`ScrollTopButton` `top: 664, bottom: 708`；黏性列頂緣 `barTop: 723`、「開始（50 題）」`top: 734, bottom: 778` → `overlapsStart: false`、`overlapsBar: false`（保留 15px 淨空）。
   - 截圖已存並檢視：`docs/specs/reports/11c-practice-390-light.png`。
6. **E-2（前兩點）**：
   - `/dev/quiz` 手機小卡實測包含「點下方「1 / N」可跳題」；`NationalPlanForm.tsx` 已移除「（0018）」。

### 單元測試
- `node --test scripts/lib/auth-redirects.test.mjs`：**19/19 通過**。

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（無任何項目增加；`defaultText` 由 89 降至 88；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增查詢、內容表 0 處）。

## 4. 3,000 人時的讀寫量

- **0 新增 Supabase 讀寫**。本包皆為前端鍵盤互動、無障礙焦點、字級／排版與文案調整；`PracticeSetup` 的 `listAnswerStatus()` 沿用原本僅在選到「沒做過／曾答錯」時才呼叫之設計，未增加額外查詢。

## 5. 跟規格不同的地方與原因

- `SittingControls.tsx` 選擇維持全裝置 `text-base`（16px）並移除 `md:text-sm`（規格允許「僅在 pointer-fine 縮字或維持 text-base」），同時確保所有裝置／視窗實測皆 ≥ 16px，並順手減少 1 處 `check-ui` 的 `defaultText`。

## 6. 需要 Opus 或使用者決定的事

- 無（`check-ui` 的 `defaultText` 已從基準 90 降至 88，合併後可選擇是否跑 `node scripts/check-ui.mjs --update` 更新基準）。
