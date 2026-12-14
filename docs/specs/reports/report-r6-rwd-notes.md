# 製作回報：`r6-rwd-notes`（全站手機橫向捲軸根治、個人筆記公開收尾與 768／1024 平板 RWD）

> 日期：2026-12-14
> 製作者：Antigravity Neon（B 製作）
> 分支：`r6-rwd-notes`（從 `main` `67aa8223` 開出）
> 審查要求：本包開啟個人筆記公開開關（`NOTES_PUBLIC` 與四種來源），**必由 A 獨立審查**；**未更動 `src/lib/ai/config.ts`**（AI 問答維持關閉），未改資料庫 schema，未 build、未 deploy。

---

## 一、改了哪些檔

### 程式修改（18 檔）
- `src/components/shell/MobileTopBar.tsx`：根治 R5-08（`<header>` 加 `overflow-x-clip`，`DEV` 標籤點擊熱區由 `after:-inset-2.5` 改為 `after:-inset-y-2.5 after:-left-2.5 after:-right-2` 不再向右突出 `px-2` 邊界）；並依 R6-06 將隱藏斷點從 `md:hidden` 調為 `lg:hidden`
- `src/components/ui/overlays.tsx`：R5-01 讓 `Menu` 在 `useLayoutEffect` 量測視窗上下剩餘空間，靠近底部時自動切換為往上展開（`bottom-full mb-1`）；R6-06 將 `ToastProvider` 底部安全距斷點由 `md:` 調為 `lg:`
- `src/components/notes/NotesBook.tsx`：R5-11 匯出 Markdown 成功後顯示輕量 toast「已下載 Markdown 筆記」
- `src/app/(site)/favorites/page.tsx`：R6-03 修復 `NOTES_PUBLIC = false` 時的防禦機制——改為不限 `rawTab === "notes"` 皆先以 `getNoteUsage()` 檢查本人是否已有舊筆記，有舊筆記即顯示唯讀「筆記」分頁與說明
- `src/lib/notes/config.ts`：正式開啟個人筆記公開（`NOTES_PUBLIC = true`，`NOTES_SCOPE_PUBLIC` 的 `question`、`kb`、`table`、`free` 皆改為 `true`，`highlight` 維持 `false`）；不碰 `src/lib/ai/config.ts`
- `src/components/shell/AppSidebar.tsx`：R6-06 側欄與浮層斷點從 `md:block` 調為 `lg:block`，`≥ 1024px` 非閱讀頁預設展開；R6-14 收緊側欄垂直間距與連結 padding（`py-1.5`、`mt-2` 等），讓 1024×768 展開時不自出垂直捲軸
- `src/components/shell/MobileTabBar.tsx`：R6-06 底部導覽斷點由 `md:hidden` 調為 `lg:hidden`
- `src/app/(site)/layout.tsx`：R6-06 主內容區底部安全距斷點由 `md:pb-0` 調為 `lg:pb-0`
- `src/components/shell/TitleBack.tsx`：R6-06 電腦版標題返回鍵斷點由 `hidden md:block` 調為 `hidden lg:block`，避免 768px 與 `MobileTopBar` 出現重複返回鍵
- `src/components/shell/ScrollTopButton.tsx`：R6-06 回到頂端鈕位置斷點由 `md:` 調為 `lg:`，讓 768px 停在底部導覽上方不被遮擋
- `src/components/shell/AnswerOutboxSync.tsx`：R6-06 同步提示條位置斷點由 `md:bottom-4` 調為 `lg:bottom-4`
- `src/components/shell/TocDrawer.tsx`：R6-06 浮動目錄鈕位置斷點由 `md:` 調為 `lg:`
- `src/components/notebook/NotebookList.tsx`：R6-06 選取工具列 sticky 頂距由 `md:top-(--desk-bar)` 調為 `lg:top-(--desk-bar)`
- `src/components/home/HomeDashboardView.tsx`：R6-06 首頁標題列與底部安全距對齊 `lg` 斷點；R6-07 將 768px 首頁目標與「今天做這些」改為單欄呈現（`lg:` 起才兩欄並排）
- `src/components/home/HomeTodayCard.tsx`：R6-06 日期標籤對齊 `lg:hidden`；R6-07 標題與副標由單行 `truncate` 改為 `line-clamp-2 break-words`，避免文字被截成「繼…」「到期複…」「Ch1…」
- `src/app/globals.css`：R6-06 將 `--chrome-bottom`、`--desk-bar`、`.safe-top-strip`、`.home-backdrop` 頂距與作答列隱藏底欄規則的斷點統一對齊 1024px（`64rem`／`63.99rem`）；R6-15 在 `< 1024px` 隱藏 `.hb-cloud--b` 與 `.hb-cloud--c`，避免在 768px 目標卡下方露出成空框
- `src/app/(site)/mistakes/page.tsx`：R5-09 移除 `[&_h1]:max-md:sr-only`，補回手機與桌機皆可見的主標題 `h1`
- `src/app/(site)/tables/page.tsx`：R5-09 移除 `[&_h1]:max-md:sr-only`，補回手機與桌機皆可見的主標題 `h1`

### 文件與截圖
- `docs/網站/收藏/個人筆記.md`：同步更新個人筆記四種來源正式公開、AI 維持關閉、匯出 toast、選單往上展開與關閉防禦說明
- `docs/網站/收藏/收藏本.md`：同步更新個人筆記公開狀態與關閉防禦說明
- `docs/網站/導覽/側欄與底部頁籤.md`：同步更新導覽斷點調至 `lg`（1024px）與 1024 側欄緊湊間距
- `docs/網站/複習/今天做這些.md`：同步更新 768px 單欄與兩行換行規則
- `docs/specs/checklist.md`：第八節第 2 包補寫待審狀態行（不打勾）
- `docs/specs/reports/r6-*.png`：8 張 500／768／1024／1440（涵蓋淺深色）驗收截圖

---

## 二、驗收逐項結果

### 1. R5-08（全站手機 500px 橫向捲軸根治）
- **根因定位**：實測發現 `MobileTopBar.tsx` 的 `DEV` 徽章使用 `after:-inset-2.5`（外擴 10px），而容器右內距為 `px-2`（8px），在開啟 `devMode` 時向右凸出 2px，造成全站所有頁面在 500px 寬度下皆出現 `scrollWidth: 501 > innerWidth: 500`（桌機縮窄為 `486 > 485`）。
- **修復驗證**：以 `scripts/shot.mjs` 在 `390×844` 與 `500×844`（含 `devMode: true`）實測 6 頁（`/`、`/settings`、`/favorites`、`/quiz`、`/subjects`、`/search`），**12/12 頁全數通過**：
  - 390px 6 頁皆 `scrollWidth: 390 <= innerWidth: 390`
  - 500px（含 `devMode: true`）6 頁皆 `scrollWidth: 500 <= innerWidth: 500`

### 2. 個人筆記收尾與正式公開（R5-01／R5-11／R6-03＋公開開關）
- **R5-01**：`Menu` 透過 `useLayoutEffect` 計算視窗上下剩餘空間（`< 1024px` 另計入底欄 68px 安全空間），靠近視窗底部時自動切 `bottom-full mb-1` 往上展開。
- **R5-11**：`NotesBook.tsx` `download()` 成功觸發下載後呼叫 `toast("已下載 Markdown 筆記")`。
- **R6-03**：`favorites/page.tsx` 在 `open === false` 時不再限 `rawTab === "notes"`，直接查 `getNoteUsage()`，有舊筆記者進入 `/favorites` 即顯示唯讀「筆記」分頁，進入後顯示「…目前未開放，已存的內容仍可查看、匯出或刪除」。
- **公開開關與安全邊界**：
  - `src/lib/notes/config.ts`：`NOTES_PUBLIC = true`、`question/kb/table/free = true`、`highlight = false`。
  - `src/lib/ai/config.ts`：**完全未動**（`AI_PUBLIC` 維持 `false`）。
  - 關聯單元測試全部通過：
    - `npx --yes tsx scripts/test-notes-access.ts`：10/10 通過（含主站／考場 5 種身分 × 1024 種公開設定組合，確認訪客僅 `showLogin`、不可寫入，且 `AI_PUBLIC = false` 時學生不可用 AI）
    - `npx --yes tsx scripts/test-notes-book.ts`：5/5 通過
    - `npx --yes tsx scripts/test-notes-collection.ts`：通過
    - `node scripts/test-notes-contrast.mjs`：四種底色淺／深色全數 ≥ 4.5:1 通過
    - `npx --yes tsx scripts/test-ai.ts`：16/16 通過

### 3. 768／1024 平板 RWD（R6-06 方案 A／R6-07／R6-14／R6-15）
- **R6-06（方案 A）**：768px 實測 `sidebarHidden: true`、`tabBarVisible: true`，顯示 `MobileTopBar` 與 `MobileTabBar`；1024px 顯示 240px 展開 `AppSidebar`。
- **R6-07**：768px 首頁單欄呈現「今天做這些」，「繼續刷題｜兒科 Ch09 兒童循環系統之解剖生理與評估・第 4 / 20 題」「弱點加強：藥理 Ch03 自主神經藥物」完整顯示不截字；1024px 兩欄下長標題自動兩行換行不截字。
- **R6-15**：768px 首頁隱藏 `.hb-cloud--b` 與 `.hb-cloud--c`，目標卡下方無露出的雲底空框。
- **R6-14**：1024×768 左側欄展開（`asideW: 240`）實測 `scrollH: 667 === clientH: 667`（`noSidebarScroll: true`），無垂直捲軸。

### 4. R5-09（補回可見 `h1` 標題）
- `/tables` 與 `/mistakes` 移除 `[&_h1]:max-md:sr-only`；500px 實測 `/tables` `h1: "比較表"` 尺寸 `71×29px` 完整可見。

### 5. 驗收截圖（皆位於 `docs/specs/reports/`，Console 0 錯誤）
- `r6-home-500-light.png`（500×844 淺色首頁，零橫向捲軸）
- `r6-tables-500-light.png`（500×844 淺色比較表，可見 `h1`「比較表」）
- `r6-home-768-light.png`、`r6-home-768-dark.png`（768×1024 淺／深色首頁，底部導覽、單欄不截字、無空框裝飾）
- `r6-home-1024-light.png`、`r6-home-1024-dark.png`（1024×768 淺／深色首頁，展開左側欄 0 捲軸）
- `r6-home-1440-light.png`、`r6-home-1440-dark.png`（1440×900 淺／深色首頁）

---

## 三、靜態檢查結果

- `npx next typegen && npx tsc --noEmit`：通過（0 錯誤）
- `npx eslint <17 個修改的 ts/tsx 檔>`：通過（0 error、0 warning）
- `node scripts/check-ui.mjs`：通過（所有項目 0 新增，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 64 處，0 新增 Supabase 查詢，內容表 0 處）

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫量**：本次改動對 Supabase **新增 0 次讀寫**（`supabase-usage-audit --strict` 驗證通過）。
- **Cloudflare D1（個人筆記公開後）**：與 `docs/網站/收藏/個人筆記.md` 第四節原估算一致（題號與用量每日約 60,000 次、知識頁／表格摘要 45,000 次、收藏本筆記 6,000 次、增修刪合計約 24,000 次）。R6-03 防禦邏輯僅在未來緊急將 `NOTES_PUBLIC` 切回 `false` 時，才會在 `/favorites` 多做 1 次輕量 D1 `note_usage` 單列讀取；平時 `NOTES_PUBLIC = true` 時不觸發額外查詢。

---

## 五、跟規格不同的地方與原因

- 無偏離規格處。
- 額外一併對齊的殼層元件：配合 R6-06 方案 A（`< 1024px` 統一走 `MobileTopBar`＋`MobileTabBar`），同步將 `TitleBack`、`ScrollTopButton`、`AnswerOutboxSync`、`TocDrawer`、`ToastProvider`、`NotebookList` 選取列與 `globals.css` 內 `--chrome-bottom`／`--desk-bar`／`.safe-top-strip`／作答列隱藏底欄規則由 `md`（768px）對齊至 `lg`（1024px），確保 768px 下不出現重複返回鍵或浮動元件與底欄重疊。

---

## 六、需要 Opus（A）或使用者決定的事

- 本包涉及開啟個人筆記正式公開開關（`NOTES_PUBLIC = true` 與四種來源），請 A 獨立審查 diff、確認 `src/lib/ai/config.ts` 維持關閉後，再行合併與部署。

---

## 七、`docs-sync-check` 輸出與已更新的說明頁

- 已同步更新 4 份說明頁：
  - `docs/網站/收藏/個人筆記.md`
  - `docs/網站/收藏/收藏本.md`
  - `docs/網站/導覽/側欄與底部頁籤.md`
  - `docs/網站/複習/今天做這些.md`
- 執行 `node scripts/docs-sync-check.mjs`：上述 4 份核心說明頁皆標記為「已更新」；其餘連帶列出之檔案（如 `docs/網站/UI/元件.md`、`docs/網站/導覽/目錄.md`、`docs/網站/複習/錯題管理.md`、`docs/網站/閱讀/比較表.md`、`docs/知識庫/c2-*.md` 等）本次未改變其核心資料模型或既有文件已涵蓋。

---

## 審查

- **審查人**：A（2026-12-14，獨立審查）
- **結論**：**通過，已合併 `main`（`22f20b6c`）**
- **逐項結果**：
  1. **公開開關與安全邊界**：通過。`src/lib/notes/config.ts` 開啟 `NOTES_PUBLIC = true` 與 `question/kb/table/free = true`、`highlight = false`；確認 `src/lib/ai/` 0 異動（`AI_PUBLIC` 維持關閉）；`favorites/page.tsx` 的 R6-03 唯讀防禦僅在 `open === false` 執行且加 `.catch()`，開啟時 0 額外 D1 查詢。
  2. **R5-08（500px 6 頁橫向捲軸）**：通過。精準定位 `MobileTopBar` `DEV` 徽章 `after:-inset-2.5` 溢寬根因並修正，390／500px 12/12 頁實測 0 橫捲。
  3. **R5-01／R5-11（筆記選單往上開＋匯出 toast）**：通過。
  4. **R6-06 方案 A／R6-07／R6-14／R6-15／R5-09**：通過。已抽查 768／1024／500 截圖，768 底部導覽＋單欄不截字無空框、1024 左側展開 0 捲軸、比較表 `h1` 可見。
