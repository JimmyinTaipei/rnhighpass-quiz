# H-10 回報：Dev mode 開啟時側欄放不下

分支：`h-10-sidebar-scroll`（從 `main` 開）

## 1. 改了哪些檔

- `src/components/shell/AppSidebar.tsx`：將 `SidebarBody` 改為頂端標題列（`shrink-0`）＋可捲動導覽區（`min-h-0 flex-1 overflow-y-auto`）＋底部固定帳號區（`shrink-0`），移除原本 `<nav>` 外層的 `overflow-y-auto` 與帳號區的 `mt-auto`

## 2. 驗收逐項結果

- 使用 `scripts/shot.mjs --base http://localhost:3400 --out docs/specs/reports` 實拍（Dev mode 開啟狀態因無本機登入 session，於 `evalAfter` 注入與 `AppSidebar`、`UserStatus` 一致的 Dev mode 區塊與管理者帳號區驗證捲動與高度配置），`consoleErrors: []`、`exceptions: []`：
  - `h10-normal-1440x900-light.png` / `h10-normal-1440x900-dark.png`（dev mode 關）：導覽區 `scrollH=779 / clientH=779` 不出現捲軸，版面與原先一致，帳號區底部 `888px`（視窗 `900px`）
  - `h10-dev-1440x900-light.png` / `h10-dev-1440x900-dark.png`（dev mode 開，1440×900）：導覽區 `scrollH=886 > clientH=755` 內部捲動，底部帳號區完整可見（`footerBottom=888 <= 900`）
  - `h10-dev-1440x760-light.png` / `h10-dev-1440x760-dark.png`（dev mode 開，1440×760）：導覽區 `scrollH=886 > clientH=615` 內部捲動，底部帳號區完整可見（`footerBottom=748 <= 760`）

## 3. 檢查指令結果

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs`）
- `npx tsc --noEmit`：通過（0 errors）
- `node scripts/check-ui.mjs`：通過（沒有增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增查詢）

## 4. 3,000 人時的讀寫量

- 純前端版面樣式調整，無新增任何資料庫或 API 讀寫（0 讀 / 0 寫）

## 5. 跟規格不同的地方與原因

- 無；完全照規格實作（頂端 logo／切換鈕一併 `shrink-0` 固定在導覽區上方，避免捲動時找不到收合按鈕；dev mode 關閉時不捲動、視覺版面不變）

## 6. 需要 Opus 或使用者決定的事

- 無
