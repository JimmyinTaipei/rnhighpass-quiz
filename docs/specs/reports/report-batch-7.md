# 批次 7 修正總回報（F-15～F-18）

- 分支：`f-batch7-fixes`（從 `main` `621d8df` 開出）
- Worktree：`../rnhighpass-quiz-h`
- 日期：2026-12-07

---

## 各項修正摘要

### F-15　切回分頁時重讀 `/api/me` 的次數（commit `15b5322`）

1. **改了哪些檔**
   - `src/components/viewer/ViewerProvider.tsx`：將 `onAuthStateChange` 獨立成只在 `viewer.loggedIn` 為 `true` 時掛載的 effect；`visibilitychange` 監聽改為只在「已完成首次讀取且目前未登入（`!loading && !viewer.loggedIn`）」時掛載，並加上 60 秒節流（`VISIBILITY_REFRESH_COOLDOWN_MS = 60_000`，以 `lastFetchAtRef` 記錄每次呼叫 `/api/me` 的時間）。
2. **驗收**
   - 已登入者：完全不掛載 `visibilitychange` 監聽，切回分頁 0 次額外 `/api/me`；登入／登出狀態變更由既有 `onAuthStateChange` 處理。
   - 未登入者：切回分頁且距上次讀 `/api/me` ≥ 60 秒時才會重讀；若偵測到在別的分頁已登入，`viewer.loggedIn` 轉為 `true` 後會自動卸載 `visibilitychange` 並掛載 `onAuthStateChange`。
   - `node scripts/supabase-usage-audit.mjs --strict`：通過，0 新增查詢。
3. **3,000 人時的讀寫量估算**
   - 修改前：3,000 位已登入者 × 每天切回分頁約 30 次 ≈ **90,000 次／天**額外 `/api/me`（每次含 Supabase Auth 驗證 + 讀考試目標 + 1 次 Worker 請求）。
   - 修改後：
     - 已登入者切回分頁：**0 次／天**（降幅 100%）。
     - 未登入訪客切回分頁：假設日活未登入約 500～1,000 人、每人每天切回且間隔 ≥ 60 秒約 2～5 次，約 **1,000～5,000 次／天**（且未登入時 `/api/me` 不會查詢 `user_plans` 等個人資料表，僅檢查 session cookie）。
     - 總計每天減少約 8.5～9 萬次 Worker 請求與 Supabase 驗證／查詢。
4. **跟規格不同的地方**
   - 無；另外將 `onAuthStateChange` 抽成依 `viewer.loggedIn` 控制的獨立 effect，確保「未登入 → 別的分頁登入 → 切回此分頁更新為已登入」後也能正確接上 `onAuthStateChange` 監聽。

---

### F-16　比較表頁 meta description 還有原始科目代碼（commit `34d308f`）

1. **改了哪些檔**
   - `src/app/(site)/tables/[tableId]/page.tsx`：`generateMetadata` 改用 `table.reason ? formatSubjectCodes(table.reason) : ...`。
2. **驗收**
   - `grep -rn "\.reason" src/` 與 `grep -rn "reason" src/app/ src/components/tables/` 確認全站除了此處外，表格呈現（`ComparisonTableView.tsx`）已用 `formatSubjectCodes`，後台編輯器（`TableEditForm.tsx`）保留原始值供編輯，其餘皆為 action 錯誤原因欄位，無其他地方直接輸出原始科目代碼。
   - 實測 `http://localhost:3400/tables/tbl_acid_base_disorders` HTML 輸出：
     `<meta name="description" content="動脈血氣體分析（ABG）與酸鹼失衡為跨生解、基護、內外、產兒科出題率最高的考點，將數值判讀、原發病因、呼吸/腎臟代償機制（含未代償/部分代償/完全代償 pH 範圍）及典型症狀統整於單一表格以利快速鑑別。（跨科合併：生理解剖、內外科護理）"/>`
3. **3,000 人時的讀寫量**：無新增讀寫（純字串轉換）。
4. **跟規格不同的地方**：無。

---

### F-17　手機「回到頂端」鈕位置（commit `6f709f7`）

1. **改了哪些檔**
   - `src/components/shell/TocDrawer.tsx`：掛載時在 `document.documentElement` 設定 `data-has-toc-drawer="true"`（以 module-level 參考計數避免路由切換時序誤刪），卸載時清除。
   - `src/app/globals.css`：在 `:root` 設 `--scroll-top-mobile-offset: 1rem`，於 `:root[data-has-toc-drawer]` 覆寫為 `3.75rem`。
   - `src/components/shell/ScrollTopButton.tsx`：手機端 `bottom` 改用 `bottom-[calc(3.5rem+env(safe-area-inset-bottom)+var(--scroll-top-mobile-offset,1rem))]`，`md:` 以上維持 `md:bottom-6`。
2. **驗收（`shot.mjs`，390×844 捲到一半並微往上捲觸發顯示）**
   - 有目錄頁（`/learn/heart-failure`，`data-has-toc-drawer="true"`、`scrollY: 19343`）：[`f17-with-toc-light-390.png`](f17-with-toc-light-390.png) — 回到頂端鈕上移疊在「目錄」鈕上方，兩顆不重疊。
   - 無目錄頁（`/tables`，`data-has-toc-drawer=null`、`scrollY: 9858`）：[`f17-without-toc-light-390.png`](f17-without-toc-light-390.png) — 回到頂端鈕回到 `bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)]`，底部無多餘空白。
   - 兩張截圖 consoleErrors 皆為 0、exceptions 皆為 0。
3. **3,000 人時的讀寫量**：無新增讀寫（純前端 DOM／CSS）。
4. **跟規格不同的地方**：無。

---

### F-18　`types.ts` 括號後的半形逗號與介面字串掃描（commit `6a4588f`）

1. **改了哪些檔**
   - `src/lib/knowledge/types.ts`：修正第 222 行「…傷口護理），依用途」與第 228 行「…ECMO），每頁」兩處半形逗號。
   - `src/components/learn/ArticleView.tsx`：全站掃描另找到兩處介面字串中的半形逗號並一併改為全形：
     - 第 274 行 `title="內容由 AI 協助整理，尚待人工審閱"`
     - 第 336 行「本頁內容依上列指引與教科書重新整理撰寫，僅供國考複習，不可取代臨床判斷與最新指引。」
2. **驗收**
   - 掃描整個 `src/`（排除註解與正規式字元集）後，已無殘留於中文介面字串中的半形逗號。
3. **3,000 人時的讀寫量**：無新增讀寫（純文案修正）。
4. **跟規格不同的地方**：無。

---

## 整體檢查結果

| 指令 | 結果 |
|---|---|
| `pnpm lint` | 0 errors，1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` 未使用） |
| `npx next typegen && npx tsc --noEmit` | 0 errors |
| `node scripts/check-ui.mjs` | 通過（各項 ≤ 基準，深色模式宣告一致） |
| `node scripts/supabase-usage-audit.mjs --strict` | 通過（59 處呼叫，白名單外 0 新增查詢） |

---

## 需要 Opus 或使用者決定的事

- 無。待審核確認後再由 Opus 合併與部署。
