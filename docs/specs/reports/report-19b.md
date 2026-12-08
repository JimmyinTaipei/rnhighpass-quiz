# 報告 19b：回上頁統一

> 分支 `b19b-back-unify`（從 `b19a-home-labels` 開）；做完日期 2026-12-08

## 1. 改了哪些檔

1. `src/components/shell/TitleBack.tsx`：重寫。新增 `BackButton`（「← 返回」文字鈕，`title`／`aria-label` 都是「回到上一頁」，可選 `float` 浮出、`show` 控制顯示範圍）；`TitleBack` 變成 `BackButton float` 的包裝，給 `PageHeader` 用
2. `src/lib/use-back-link.ts`：`onClick` 加 `returnTo` 處理（見第 2 節第 3 點）
3. `src/components/reading/ReadingFrame.tsx`：目錄欄放不下時，在內容外面左上角放一顆返回鍵；新增 `bare` 屬性（內容不包白色面板）
4. `src/components/reading/ReadingSidebar.tsx`：章節頁目錄最上面加返回鍵，改成「返回鍵固定、下面目錄自己捲動」的 sticky 結構
5. `src/components/learn/ArticleShell.tsx`：知識頁同上（目錄欄 lg 以上在目錄上方，不夠寬時在文章外面左上角）
6. `src/components/reading/DiseaseSidebar.tsx`：改成和章節頁同一套結構（`aside` ＋ 容器查詢 `@3xl`／`@6xl`）；目錄上方加返回鍵；手機／窄版的切換清單改用 `@3xl:hidden`
7. `src/app/(site)/diseases/layout.tsx`：改用 `ReadingFrame`（`bare`），欄寬與章節、知識頁完全相同（240 目錄＋54rem 內容，夠寬時三欄置中）
8. `src/components/learn/ArticleView.tsx`、`src/app/(site)/chapters/[chapterId]/page.tsx`、`src/app/(site)/diseases/[tag]/page.tsx`：拿掉標題左邊的 `TitleBack`
9. `src/components/tables/TableDetailLayout.tsx`：返回鍵放在內容卡外面左上角（保留浮出）；`PageHeader` 加 `hideBack`；不再用 `TableBackLink`
10. `src/components/ui/page.tsx`：`PageHeader` 加 `hideBack` 屬性（預設仍顯示「← 返回」在標題左邊）
11. `src/components/shell/MobileTopBar.tsx`：返回鍵補上 `title`／`aria-label`「回到上一頁」，文字本來就是「返回」
12. `src/components/search/TableBackLink.tsx`：刪除（功能併入同一顆）

## 2. 驗收逐項

### 位置

1. 有目錄的頁面（章節、知識頁、疾病）：返回鍵在左欄最上面、目錄上方，左緣和目錄切齊，跟目錄一起 sticky；目錄很長時只有下面那塊捲動，返回鍵不會捲走。沒有浮出的圓形按鈕（`19b-chapter-scrolled-1440.png` 可見：捲到中段只有目錄頂端的返回鍵）
2. 目錄收成抽屜（內容區太窄）時：返回鍵在內容外面的左上角，和寬版同一條水平線（兩者 y 座標相同，約 49px；用 820 寬的章節、疾病頁，900 寬的知識頁確認，不放進交付截圖）
3. 沒有目錄的頁面（比較表）：返回鍵在內容卡外面的左上角（`19b-table-light-1440.png`），保留浮出行為
4. 1920 寬章節頁（`19b-chapter-1920.png`）：三欄置中，返回鍵在目錄上方、和目錄左緣切齊
5. 疾病頁換成同一套欄寬後，左欄位置和章節頁一致（`19b-disease-light-1440.png`）；內容維持沒有外層白色面板（題目卡直接放背景上），和改版前相同

### 文字與行為

1. 電腦版、手機版都是「← 返回」，`title`／`aria-label`「回到上一頁」
2. 行為照 `useBackLink`：站內有上一頁就回上一頁，沒有才走 `parentOf`
3. `returnTo` 併入同一顆：點擊當下才讀網址的 `returnTo`（不用 `useSearchParams`，免得每個放返回鍵的頁面都要包 Suspense）。有站內上一頁時走 `history.back()`，退不回去時 fallback 到 `returnTo`；沒有站內上一頁但有 `returnTo` 時直接去 `returnTo`（經過 `searchReturnHref` 驗證，只接受 `/search` 開頭）。手機頂部列因為用同一個 hook，也自動得到這個行為（原本手機的「← 返回搜尋結果」只在比較表內容裡）
4. 實測（獨立 headless Chrome，真的點按鈕，腳本在 scratchpad，不進 repo）：
   1. 搜尋結果「紅斑性狼瘡」→ 點比較表 → 按返回：回到 `/search?q=…`，捲動位置 868 → 868 沒變
   2. 直接開 `/tables/…?returnTo=/search?q=SLE`（沒有站內上一頁）→ 返回：到 `/search?q=SLE`
   3. 直接開 `/chapters/411`（全新瀏覽器、沒有上一頁）→ 返回：到 `/subjects`

### 其他用 `PageHeader` 的頁面（電腦版標題左邊的返回鍵文字改成「← 返回」，位置沒動）

`changelog`、`favorites`、`guide`、`guide/home-screen`、`learn` 瀏覽頁（`/learn`、`peds`、`system/[id]`、`type/[type]`；只有分區首頁以外的會出現）、`mistakes`、`plan`（含 new）、`privacy`、`report`、`settings`、`stats`、`tables`（列表頁，分區首頁不出現）、`exams/[paper]/[group]`、`subjects`（ChapterGrid）、`dev/*` 預覽頁。「我的」本身是分區首頁，沒有返回鍵。截圖 `19b-settings-light-1440.png` 可見樣子：文字鈕比原本的圓形圖示鈕寬約 40px，標題往右移一點

### 手機（390 寬，只檢查不交付截圖）

章節、疾病、比較表、知識頁：沒有橫向溢出（`scrollWidth` 390／390），電腦版的返回鍵在手機上都是隱藏的，只有 `MobileTopBar` 那一顆

## 3. 指令

1. `pnpm lint`：0 錯誤（只有 `scripts/table-merge.mjs` 舊 warning）
2. `npx tsc --noEmit`：通過
3. `node scripts/check-ui.mjs`：沒有新增違規（和 19a 相同，只有「減少」）

## 4. 3,000 人用量

純前端版面與導覽，沒有新增任何查詢或請求

## 5. 跟規格不同的地方

1. 疾病頁用 `ReadingFrame`（章節頁的外框）但加了 `bare`：只統一欄寬，不加白色外層面板。規格只說欄寬要統一，加面板會讓題目卡變成卡中卡，和原本長相差太多
2. `title`／`aria-label` 照規格都設「回到上一頁」，但畫面上的文字是「返回」。無障礙上，名稱沒有包含可見文字，語音控制的使用者說「返回」可能點不到；若在意可以把 `aria-label` 拿掉（保留 `title`）
3. 疾病側欄裡的「回科目瀏覽」保留，沒有 ←（用書本圖示），但現在它緊貼在「← 返回」下面，兩者看起來相近。要不要把文字改成「科目瀏覽」請使用者決定

## 6. 需要決定的事

1. 上面第 5 節第 2、3 點
2. 規格第 6 點：標題左邊的「← 返回」現在是文字鈕，標題被往右推。若覺得擠，可以改成標題上方一行（要改 `PageHeader` 的版面，這次沒動）
3. 浮出按鈕只在比較表和 `PageHeader` 頁面驗證過程式沒壞（比較表頁面太短捲不動，沒有拍到浮出畫面）；邏輯沒改，只是文字變成「← 返回」
