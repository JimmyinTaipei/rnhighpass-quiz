# 製作回報：`notes-table-ui-polish`

- 分支：`neon-notes-table-ui-polish`（從 `main` 建立，worktree `../rnhighpass-quiz-d`）
- 日期：2026-12-14
- 狀態：待 A 審核（不合併、不部署；未改資料庫、未開 `AI_PUBLIC`、未改 `CSP_ENFORCE`）

## 1. 改了哪些檔

- `src/lib/ai/prompt.ts`：放寬 system prompt 原「不使用表格」限制，允許比較多個選項、藥物、疾病或機轉時使用簡潔的 Markdown 表格，仍禁用程式碼框與圖片。
- `src/lib/notes/format.ts`：新增 `parseNoteBlocks` 支援標準 Markdown 表格解析（對齊、行內粗斜體／字色／`<br>`／`\|`、圍欄與單行管線排除）；放寬 `blockPattern` 至最多 4 層縮排（0～8 空白），並抽離 `MAX_INDENT_LEVEL`、`listPrefixInfo`、`indentPrefix`、`nextListPrefix`。
- `src/components/notes/NoteBody.tsx`：閱讀端改以 `parseNoteBlocks` 渲染標準 Markdown 表格（淺／深色 token 樣式與窄螢幕水平捲動外框，不爆版），並將 `block()` 擴充為 5 階視覺縮排（0～4 層）。
- `src/components/notes/Editor.tsx`：補齊 ProseMirror `paragraph` 與 `bold`/`italic`/`color` 的 `parseDOM`（修正中文 IME／DOM 回讀導致 `2. ` 合併到下一行與 `1. `/`2. ` 按 Enter 編號消失）；新增 `Tab`／`Shift+Tab` 多層縮排命令與工具列雙向縮排鈕；改進 `nextLine` 遞增與空項退出；底部「取消／儲存」列改為 sticky 並隨 `visualViewport` 調整避開 iPad 虛擬鍵盤。
- `src/lib/notes/repo.ts`：新增 `restore()`（含單一原子 `INSERT ... SELECT ... WHERE used + size <= quota` 與欄位白名單驗證），完整還原刪除筆記的內容、標題、科目、置頂、背景色與 AI 標記。
- `src/lib/notes/actions.ts`：新增 `restoreNote()` server action（經 `withNotes` 驗證身分、`expectedUserId` 防跨帳號與範圍權限）。
- `src/components/notes/SavedNote.tsx`：刪除確認框文字更新為「刪除後可在數秒內點「復原」救回，之後將無法復原」。
- `src/components/notes/NotesBook.tsx`：收藏本刪除筆記後跳出附「復原」按鈕的 toast，點擊可跨帳號核對並即時呼叫 `restoreNote` 救回完整筆記與屬性。
- `src/components/notes/QuestionNotes.tsx`：題目筆記與知識庫／表格筆記抽屜刪除筆記後跳出附「復原」按鈕的 toast（含預覽模式與正式模式，關抽屜後仍可透過 `store` 還原並刷新計數）。
- `src/components/notes/TargetNotesDrawer.tsx`：知識頁內表格筆記鈕（`TableNoteButton`）改為恆常顯示純 icon（無「筆記」文字、無筆記灰色、有筆記深藍＋圓點）；放大 `NoteButton`、`SectionNoteButton`、`TableNoteButton` 的有筆記藍色小點（`size-2.5 bg-blue-deep` 並加 `ring-2 ring-card`）。
- `src/components/notes/NotesProvider.tsx`：放大題目「筆記」分頁旁有筆記藍色小點（改用 `size-2.5 rounded-full bg-blue-deep`＋`sr-only` 標籤取代字元 `•`）。
- `src/components/notes/sample.ts`：開發預覽範例補上 4 層縮排清單與標準 Markdown 比較表，供 `/dev/notes` 淺／深色與窄版驗證。
- `src/components/ui/overlays.tsx`：`Sheet` 監聽 `window.visualViewport`，虛擬鍵盤彈出時依可視高度動態縮放抽屜高度與位置，避免 iPad 橫式比較表筆記抽屜底部按鈕被遮住。
- `src/components/reading/ReadingFrame.tsx`：常駐兩欄／三欄閱讀框斷點對齊 `lg`（`lg:@3xl`、`lg:@6xl`），`< 1024px`（含 768px 直式 iPad）統一收合常駐目錄並移除 `md` 重複返回鍵。
- `src/components/reading/ReadingSidebar.tsx`：章節常駐左側目錄斷點由 `@3xl` 改為 `lg:@3xl`／`lg:@6xl`。
- `src/components/reading/DiseaseSidebar.tsx`：疾病側欄常駐斷點與手機切換收合區對齊 `lg:@3xl`／`lg:@6xl`。
- `src/components/shell/TocDrawer.tsx`：`container` 模式隱藏斷點改為 `lg:@3xl:hidden`，讓 768px 直式 iPad 顯示右下角浮動「目錄」按鈕與底部抽屜。
- `src/app/(site)/diseases/page.tsx`：疾病索引頁的窄版／寬版切換對齊 `lg:@3xl`。
- `src/components/learn/ArticleShell.tsx`：移除 `< 1024px` 與 `MobileTopBar` 重複的 `md:block lg:hidden` 返回鍵。
- `src/app/(site)/learn/(browse)/system/[id]/page.tsx`、`src/app/(site)/learn/(browse)/type/[type]/page.tsx`、`src/app/(site)/learn/(browse)/peds/page.tsx`：移除 768px 與 `MobileTopBar` 重複的 `md:block lg:hidden` 返回鍵。
- `src/components/ui/page.tsx`：`PageHeader` 在 `sm`（640px）以上採 `sm:flex-nowrap`＋`h1 sm:flex-1`，讓比較表等頁的「匯出 PDF」、回報、筆記、星星操作列在 768px 以上統一靠右排列，僅 `< 640px` 折到下一排。
- `src/components/ui/primitives.tsx`：`IconButton` 與 `SearchField` 清除鈕圓角由 `rounded-full` 改為 `rounded-btn`（微圓角正方形焦點框，與收藏星號一致），不動膠囊文字按鈕。
- `src/components/favorites/FavoriteButton.tsx`：補齊共用 `FOCUS` 樣式，與 `IconButton` 焦點框完全統一。
- `src/components/search/SearchBox.tsx`、`src/components/search/SearchApp.tsx`、`src/components/reading/ChapterPicker.tsx`：純 icon 清除／關閉鈕改用 `rounded-btn` 焦點框。
- `src/components/learn/ZoomableFigureImage.tsx`：燈箱縮放／關閉純 icon 鈕（已為 `rounded-btn`）補齊清楚的 `focus-visible` 外框。
- `src/components/quiz/ChapterQuizRunner.tsx`：修正「不確定」膠囊鈕外層 44px 過大焦點框，改用與 `Button size="md"` 一致的 `::after` 外擴熱區。
- `src/app/(site)/stats/page.tsx`、`src/app/(site)/dev/stats/page.tsx`、`src/components/dashboard/StatsToc.tsx`、`src/components/dashboard/Dashboard.tsx`：做題統計頁改採與 `ReadingFrame` 一致的三欄對稱外框（`@container`＋`lg:@6xl:grid-cols-[minmax(240px,1fr)_minmax(0,54rem)_minmax(0,1fr)]`），移除 768px 重複返回鍵，並對齊錨點 `lg:scroll-mt`。
- `scripts/test-ai.ts`、`scripts/test-notes-format.mjs`、`scripts/test-notes-targets.mjs`：補齊 AI 允許 Markdown 表格、多層縮排／有序清單／表格解析與防 XSS、`restoreNote` 復原與跨帳號保護單元測試。
- `docs/網站/收藏/個人筆記.md`、`docs/網站/UI/設計規範.md`、`docs/specs/checklist.md`：同步文件說明與填寫本包待審狀態行（未打勾）。

## 2. 驗收逐項結果

### 單元測試與互動 E2E 驗證
- `node scripts/test-notes-format.mjs`：通過（4 層縮排 round-trip、`indentPrefix`/`nextListPrefix`、標準 Markdown 表格含對齊／行內字色 `{紅|...}`／`<br>`／`\|`／XSS 原字／圍欄與單行排除、對比度全過）。
- `node scripts/test-notes-contrast.mjs`：通過（四色背景淺／深色全部 ≥ 4.5:1）。
- `node scripts/test-notes-targets.mjs`：15/15 通過（含新增 #15 `restoreNote` 完整還原與跨帳號／無效背景色阻擋）。
- `node scripts/test-notes-titles.mjs`：4/4 通過。
- `scripts/test-ai.ts`：17/17 通過（含 Markdown 表格 prompt 驗證）。
- `scripts/test-notes-book.ts`：5/5 通過；`scripts/test-notes-access.ts`：10/10 通過。
- Headless Chrome CDP 互動實測（port 3200）：
  - `/dev/notes?state=editing`：切換 `Aa／MD` 完整保留原始 Markdown 表格與 4 層縮排；互動輸入 `1. 第一項` → Enter → `第二項` → Enter → `Tab × 3` + `Shift+Tab` → `縮排子項` → Enter → 空項 Enter → `普通段落`，正確序列化為 `1. 第一項\n2. 第二項\n    3. 縮排子項\n普通段落`。
  - `/dev/notes?state=saved`：刪除筆記後顯示「已刪除筆記」＋「復原」toast，點擊「復原」筆數立即由 2 還原回 3。
  - `/chapters/325`：768px 左側 `aside` 隱藏、右下角浮動「目錄」鈕顯示、可見「返回」僅 1 顆、無水平溢出；1024px 左側目錄顯示、浮動「目錄」鈕隱藏。
  - `/tables/tbl_virology_hepatitis_comparison`：768px `h1` 與「匯出 PDF」頂端對齊同排（`top: 106px`，`pdfLeft: 453 >= h1Right: 437`）。
  - `/dev/ui`：`IconButton` 與 `FavoriteButton` 圓角皆為 `8px`（`rounded-btn`）。
  - `/dev/stats`：1440px 主內容寬 `864px`（`54rem`），與 `ReadingFrame` 完全對齊。

### 截圖驗證（`scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports`，0 consoleErrors / 0 exceptions）
- `notes-table-light-1440.png`：1440 淺色，筆記 Markdown 表格、4 層縮排清單、放大後「筆記」分頁藍點清晰。
- `notes-table-dark-1440.png`：1440 深色，表格底色／表頭／框線／字色與放大藍點皆高對比清晰。
- `notes-table-light-390.png`：390 手機窄版，筆記表格水平捲動不爆版、英文藥名不拆字。
- `notes-undo-toast-1440.png`：1440 淺色，刪除筆記後右下角顯示「已刪除筆記｜復原」toast。
- `kb-table-note-btn-1440.png`：1440 淺色，知識頁內嵌表格右上角恆常顯示灰色筆記純 icon（無「筆記」字樣），與星號對齊。
- `chapter-ipad-768.png`、`chapter-ipad-scrolled-768.png`：768 直式 iPad，無左側目錄、無上方重複返回／白條遮擋，右下角浮動「目錄」鈕清晰可見。
- `table-ipad-768.png`：768 直式 iPad，長標題自動折行在左，「匯出 PDF」、旗子、筆記、星星統一靠右排列於同列。
- `table-mobile-390.png`：390 手機窄版，操作列自然折到標題下一排。
- `icon-focus-ring-1440.png`：1440 淺色，`IconButton` 焦點框為 `rounded-btn` 微圓角正方形，膠囊文字按鈕維持圓角膠囊。
- `stats-centered-light-1440.png`、`stats-centered-dark-1440.png`：1440 淺／深色，做題統計頁套用與章節頁相同的三欄對稱 `54rem` 外框。

## 3. 靜態檢查結果

- `npx tsc --noEmit`：通過（0 錯誤）。
- `pnpm lint`：通過（0 錯誤；僅既有 `scripts/table-merge.mjs:34` unused-vars warning）。
- `node scripts/check-ui.mjs`：通過（全部項目 0 增加，深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增 Supabase 查詢，總計維持 64 處）。

## 4. 3,000 人時的讀寫量

- **Supabase**：0 新增查詢（本包所有筆記讀寫均在 Cloudflare D1）。
- **Cloudflare D1**：新增 `restoreNote`（使用者刪除後點「復原」才觸發）。以 3,000 人每日刪除 3,000 則、其中約 5% 誤刪點復原估算：每日約 **150 次** `restoreNote`，每次 1 筆批次交易（`INSERT INTO notes`＋觸發器更新 `note_usage`＋查詢 `note_usage`），約寫 2 列、讀 4 列（額度與用量），每日總增量約 300 寫入列／600 讀取列，遠低於既有筆記寫入量。

## 5. 跟規格不同的地方與原因

- 無偏離規格。補充兩點實作細節供審核：
  1. **#2 有序清單 bug 根因**：`Editor.tsx` 原 ProseMirror schema 缺少 `paragraph` 與 `marks` 的 `parseDOM` 規則，導致中文 IME 組字／DOM 異動回讀時段落邊界與 `prefix` 遺失（造成合併下一行與編號消失）；本次補齊 `data-prefix`／`data-note-color` 之 `toDOM`＋`parseDOM` 並強化 `nextLine` 與 `InputRule` 防重複前綴。
  2. **#10 統計頁置中**：採與 `ReadingFrame` 完全相同的 `@container` 三欄對稱定義（`minmax(240px,1fr)_minmax(0,54rem)_minmax(0,1fr)`），確保 1440px 展開側欄、收合側欄與更寬螢幕下白卡寬度與位置和章節頁／知識頁像素級一致；空狀態頁同步收斂至 `max-w-4xl`（內欄 `54rem`）。

## 6. 需要 Opus 或使用者決定的事

- 無阻塞決策項。
- 由於本包新增了 `restoreNote`（涉及筆記寫入／還原），依 `agent-workflow.md` 第八節第 4 點，建議由 **A 獨立審查**後再合併與部署（下方先附製作者逐項自檢）。
- iPad 實機虛擬鍵盤定位（#6）已透過 `Sheet` 監聽 `visualViewport` 動態縮放高度與 `Editor` sticky 操作列完成實作，建議上預覽站後以真實 iPad 橫式實測確認手感。

## 7. `docs-sync-check` 輸出與已更新的說明頁

- 執行 `node scripts/docs-sync-check.mjs`：共 68 頁（既有 14 份 `docs/知識庫/c2-*.md` 屬既有報告檔，無新增問題）。
- 已同步更新說明頁：
  - `docs/網站/收藏/個人筆記.md`（補記 AI／閱讀端 Markdown 表格、多層縮排與編號清單、內嵌表格恆常純 icon 鈕、刪除復原 toast、放大藍點與虛擬鍵盤定位）
  - `docs/網站/UI/設計規範.md`（補記 `IconButton` 微圓角正方形焦點框規則、閱讀頁與統計頁目錄斷點對齊 `lg` 與三欄對稱 `54rem` 置中）
- 跨頁面功能未新增或移除支援頁面，「支援的頁面」清單已就內嵌表格入口外觀同步微調文字。

## 審查（製作者自檢，待 A 複核）

- 審查人：Neon（製作者自檢，因含 `restoreNote` 寫入仍須 A 複核）｜日期：2026-12-14
- 1. AI Markdown 表格＋筆記閱讀端表格渲染＋編輯器原文保留：**通過**（`test-ai.ts`、`test-notes-format.mjs`、`notes-table-light/dark-1440.png`、`notes-table-light-390.png`、CDP 原文保留實測）。
- 2. 編輯器 `Tab`/`Shift+Tab` 多層縮排（4 層）與有序清單修正：**通過**（`test-notes-format.mjs`＋CDP 互動輸入實測）。
- 3. 知識頁表格筆記鈕恆常純 icon＋無筆記灰色：**通過**（`kb-table-note-btn-1440.png`）。
- 4. 刪除筆記當下復原 Undo toast（含跨帳號與額度安全）：**通過**（`test-notes-targets.mjs` #15＋`notes-undo-toast-1440.png`＋CDP 實測）。
- 5. 有筆記藍色小點放大（淺／深色皆醒目不歪斜）：**通過**（`notes-table-light-1440.png`、`notes-table-dark-1440.png`）。
- 6. iPad 虛擬鍵盤遮擋改善（`Sheet` `visualViewport`＋`Editor` sticky 操作列）：**附條件通過**（程式與靜態檢查通過，待預覽站真機 iPad 橫式實測確認）。
- 7. iPad 直式 `< 1024px` 閱讀頁目錄對齊 `lg`（覆蓋 `C02+B08`）：**通過**（`chapter-ipad-768.png`、`chapter-ipad-scrolled-768.png`、CDP 768/1024 實測）。
- 8. 比較表 768px 以上操作列靠右統一：**通過**（`table-ipad-768.png`、`table-mobile-390.png`）。
- 9. 全站純 icon 按鈕焦點框統一為 `rounded-btn`（不動膠囊文字鈕）：**通過**（`icon-focus-ring-1440.png`、CDP 實測 8px）。
- 10. 做題統計頁內容三欄對稱置中：**通過**（`stats-centered-light-1440.png`、`stats-centered-dark-1440.png`）。
