# N8 回報：更新紀錄頁

分支：`n8-changelog`（從 `h-13-toc-sheet` 開）

## 1. 改了哪些檔

- `src/data/changelog.ts`：新增更新紀錄資料陣列（`{ date, items: [{ text, href? }] }`），整理 2026-12-04～2026-12-06 學生看得到的新功能與使用改善（新到舊，無內部代號、版本號與技術名詞，對應頁面附連結）
- `src/app/(site)/changelog/page.tsx`：新增靜態頁 `/changelog`（`export const dynamic = "force-static"`，不查資料庫），使用 `PageHeader`、`SectionTitle`、`ListCard`、`ListRow` 呈現，`metadata.title` 為 `更新紀錄`（套用根 layout template 產生 `更新紀錄｜多保命護理測驗`）
- `src/app/(site)/me/page.tsx`：在「我的」頁「協助」群組加入「更新紀錄」入口列
- `src/app/(site)/page.tsx`：首頁底部「隱私說明」旁邊加入「更新紀錄」連結
- `src/lib/nav-items.ts`：`parentOf("/changelog")` 回傳 `{ href: "/me", label: "我的" }`，`sectionOf` 歸類為 `"me"`、`titleOf` 回傳 `"更新紀錄"`；不放側欄（未更動 `NAV_SECTIONS`）

## 2. 驗收逐項結果

- 頁面與導覽檢查（`scripts/shot.mjs --base http://localhost:3400 --out docs/specs/reports`），`consoleErrors: []`、`exceptions: []`：
  - `<title>` 實測為 `更新紀錄｜多保命護理測驗`、`h1` 為 `更新紀錄`
  - 側欄不含 `/changelog`（`sidebarHasChangelog: false`）
  - 手機頂欄返回鍵指向 `/me`（`backHref: "/me"`）
  - 首頁與「我的」頁皆有 `/changelog` 入口（`homeHasChangelog: true`、`meHasChangelog: true`）
- 截圖：
  - `n8-changelog-1440-light.png`（電腦版 1440 淺色）
  - `n8-changelog-1440-dark.png`（電腦版 1440 深色）
  - `n8-changelog-390-light.png`（手機版 390 淺色）
  - `n8-home-entry-1440-light.png`（首頁底部入口）
  - `n8-me-entry-390-light.png`（「我的」頁入口）

## 3. 檢查指令結果

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs`）
- `npx tsc --noEmit`：通過（0 errors）
- `node scripts/check-ui.mjs`：通過（沒有增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增查詢）

## 4. 3,000 人時的讀寫量

- 靜態頁（`force-static`，不讀 cookie、不查 Supabase），3,000 人瀏覽時為 **0 讀 / 0 寫**

## 5. 跟規格不同的地方與原因

- 無；`docs/agent-workflow.md` 第五節第 4 點已包含「`src/data/changelog.ts` 補一筆學生看得懂的更新紀錄（N8 上線後）」，故不重複修改

## 6. 需要 Opus 或使用者決定的事

- 無
