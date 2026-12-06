# H-9 回報：Dev mode 改成側欄區塊

## 1. 改了哪些檔

- [src/app/(site)/layout.tsx](file:///Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h/src/app/(site)/layout.tsx)：移除頂端 `DevBanner` 元件與 import
- [src/components/admin/DevBanner.tsx](file:///Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h/src/components/admin/DevBanner.tsx)：刪除已停用的頂端橫條元件
- [src/components/shell/AppSidebar.tsx](file:///Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h/src/components/shell/AppSidebar.tsx)：讀取 `useViewer().devMode`，於「我的」區塊下方條件渲染 `Dev mode` 群組（`text-warning-ink` 標題、`title` 與小字提醒「編輯會直接寫入正式資料庫」，以及「使用統計」`/admin/analytics`、「回報管理」`/admin/reports` 兩列與目前所在頁亮起狀態）
- [src/components/shell/MobileTopBar.tsx](file:///Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h/src/components/shell/MobileTopBar.tsx)：讀取 `useViewer().devMode`，於手機頂部標題列右側加上連到 `/me` 的「DEV」警示色標記（`border-warning bg-warning-bg text-warning-ink`，`after:-inset-2.5` 確保點擊範圍 ≥ 44px）
- [src/components/dev/UiGallery.tsx](file:///Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h/src/components/dev/UiGallery.tsx)：在「文字 ≥ 4.5:1」對比表補入 `text-warning-ink on bg-sidebar` 與 `text-incorrect-ink on bg-sidebar` 兩列

## 2. 驗收逐項結果

### 靜態檢查

- `pnpm lint`：通過（0 errors；僅既有 `scripts/table-merge.mjs` unused variable warning）
- `npx next typegen && npx tsc --noEmit`：通過（0 errors）
- `node scripts/check-ui.mjs`：通過（所有指標皆未增加，深色模式兩組宣告一致）

### WCAG AA 對比量測（依 `src/app/globals.css` 色碼計算）

- `text-warning-ink` on `bg-sidebar`：淺色 `#6B4406` / `#F1F3F8` = **7.71:1**；深色 `#FDE0A8` / `#14171E` = **14.01:1**（皆通過 WCAG AA ≥ 4.5:1）
- `text-warning-ink` on `bg-warning-bg`（手機 `DEV` 標記）：淺色 `#6B4406` / `#FCF1DC` = **7.64:1**；深色 `#FDE0A8` / `#332512` = **11.60:1**（皆通過 WCAG AA ≥ 4.5:1）
- `text-incorrect-ink` on `bg-sidebar`（對照參考）：淺色 `#791F1F` / `#F1F3F8` = **9.32:1**；深色 `#FFD6D8` / `#14171E` = **13.55:1**
- 選用 `text-warning-ink`：淺深色對比皆遠高於 4.5:1，且語意與既有 `DevToggle` 一致。

### 瀏覽器／截圖驗收

以本機 `pnpm dev -p 3400` 搭配 Headless Chrome CDP 補拍完成（全程 Console 錯誤 **0**、Uncaught 例外 **0**）：
- **Dev mode 關閉（淺／深色，電腦版 1440×900）**：使用 `shot.mjs` 擷取，側欄僅顯示公開分區，「Dev mode」區塊完全不出現（截圖：`h9-desktop-off-light.png`、`h9-desktop-off-dark.png`）。
- **Dev mode 開啟（淺／深色，電腦版 1440×900）**：透過 CDP `Page.addScriptToEvaluateOnNewDocument` 在瀏覽器端攔截 `/api/me` 回傳 `{ loggedIn: true, admin: true, devMode: true, ... }`（不修改任何應用程式碼），確認側欄「我的」下方顯示 `Dev mode`（`text-warning-ink`）、提醒字「編輯會直接寫入正式資料庫」與「使用統計」「回報管理」兩列，淺／深色皆清晰可讀（截圖：`h9-desktop-on-light.png`、`h9-desktop-on-dark.png`）。
- **手機版頂欄 DEV 標記（390×844，淺色）**：同上模擬 `/api/me` 回傳 `devMode: true`，頂部標題列右側顯示 `DEV` 警示色膠囊標記（截圖：`h9-mobile-on-light.png`）。

#### 截圖清單（皆位於 `docs/specs/round-1206/`）

- `h9-desktop-off-light.png`：1440×900 淺色・dev mode 關閉
- `h9-desktop-off-dark.png`：1440×900 深色・dev mode 關閉
- `h9-desktop-on-light.png`：1440×900 淺色・dev mode 開啟（側欄 `Dev mode` 區塊）
- `h9-desktop-on-dark.png`：1440×900 深色・dev mode 開啟（側欄 `Dev mode` 區塊）
- `h9-mobile-on-light.png`：390×844 手機淺色・頂欄右側 `DEV` 標記

## 3. 檢查指令輸出摘要

- `pnpm lint`：`✖ 1 problem (0 errors, 1 warning)`（`scripts/table-merge.mjs`）
- `npx next typegen && npx tsc --noEmit`：exit code 0
- `node scripts/check-ui.mjs`：exit code 0（無任何指標增加）

## 4. 3,000 人時的讀寫量

- **額外資料庫讀取**：0（`AppSidebar` 與 `MobileTopBar` 直接讀取既有 `ViewerProvider` 的 `devMode` 狀態，未增加 `/api/me` 請求或資料庫查詢）
- **額外資料庫寫入**：0（僅導覽連結，無寫入動作）

## 5. 跟本文件不同的地方與原因

- **刪除 `src/components/admin/DevBanner.tsx`**：規格寫「拿掉 `DevBanner`（`(site)/layout.tsx` 不再掛）」，因全站已無其他處引用，一併刪除避免殘留死碼。
- **`UiGallery.tsx` 新增對比列**：於 `/dev/ui` 對比表補上 `text-warning-ink on bg-sidebar` 與 `text-incorrect-ink on bg-sidebar`，方便日後在 `/dev/ui` 直接檢視側欄警示色對比。

## 6. 需要 Opus 或使用者決定的事

- 無程式規格歧義；所有電腦版／手機版截圖已完成補拍（`devMode: true` 狀態透過 Chrome CDP 攔截 `/api/me` 呈現，未改動任何應用程式碼）。
