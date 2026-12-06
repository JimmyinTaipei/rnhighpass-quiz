# H-12 回報：隱私頁補「存在這台裝置的資料」

分支：`h-12-privacy-local`（從 `h-11-viewer-ready` 開）

## 1. 改了哪些檔

- `src/app/(site)/privacy/page.tsx`：新增「存在這台裝置的資料」段落，以白話列點說明本機暫存的類別與用途（不列鍵名），並於「刪除資料」段落載明「刪除我的所有紀錄」不會清除瀏覽器本機的設定、搜尋與暫存項目，本機資料請清除瀏覽器網站資料（未更動刪除流程）

## 2. 驗收逐項結果

- 截圖（`node scripts/shot.mjs --base http://localhost:3400 --out docs/specs/reports --urls h12-privacy=/privacy --theme both --width 1440 --full`），`consoleErrors: []`、`exceptions: []`：
  - `h12-privacy-light-1440.png`
  - `h12-privacy-dark-1440.png`
- 本機 `localStorage` 鍵完整盤點（規格表之外額外查到的鍵）：
  - `reading:position`（`src/lib/reading-position.ts`：閱讀位置；規格表已有用途說明、未列鍵名）
  - `kb:basics-mode`（`src/lib/basics-mode.ts`：知識頁「基礎觀念」顯示模式偏好；已併入「偏好設定」說明）
  - `mock-exam:v1:<scope>:<paper>:<group>`（`src/lib/mock-exam/session.ts`：國考模擬進行中的作答與標記暫存；已補入「模擬考進度」說明）
  - `mock-exam:recorded:<scope>:<paper>:<group>:<startedAt>`（`src/components/mock-exam/MockExamSession.tsx`：國考模擬交卷後避免重複送出的旗標；已併入「模擬考進度」說明）
  - 備註：`DeleteMyData.tsx` 目前只清除 `guest-plan:v1`、`guest-archived-national-plans:v1`、`guest-school-plans:v1`、`plan:ended-prompt:v1`，其餘本機項目不會隨刪除帳號紀錄清除，已照實寫在隱私頁

## 3. 檢查指令結果

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs`）
- `npx tsc --noEmit`：通過（0 errors）
- `node scripts/check-ui.mjs`：通過（沒有增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增查詢）

## 4. 3,000 人時的讀寫量

- 純文案補充，無新增任何資料庫或 API 讀寫（0 讀 / 0 寫）

## 5. 跟規格不同的地方與原因

- 無；另依規格第 3 點把盤點到的國考模擬本機暫存與知識頁顯示模式也納入白話列點並記在回報

## 6. 需要 Opus 或使用者決定的事

- 無
