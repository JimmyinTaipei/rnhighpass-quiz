# G-1 回報：使用說明區＋加入主畫面教學

## 1. 改了哪些檔

- `src/app/(site)/guide/page.tsx`（新增）：靜態頁（`force-static`）`/guide`「使用說明」，列出各篇教學（首篇為「把網站加入主畫面」）
- `src/app/(site)/guide/home-screen/page.tsx`（新增）：靜態頁（`force-static`）`/guide/home-screen`「把網站加入主畫面」，含保留登入與避免 Safari 7 天清除本機資料說明、裝置跳轉膠囊，以及 iPhone（Safari）、iPad（Safari）、Android（Chrome）各 4 步純 CSS token＋簡易幾何 SVG 示意圖
- `src/lib/nav-items.ts`：`sectionOf()`、`parentOf()`（`/guide` 回「我的」、`/guide/*` 回「使用說明」）、`titleOf()` 加入 `/guide` 規則
- `src/app/(site)/me/page.tsx`：「協助」分組加入「使用說明」入口
- `src/app/(site)/settings/page.tsx`：設定頁底部加入「說明 → 使用說明」入口

## 2. 驗收逐項結果

- 路由與 `<title>`：
  - `/guide`：`使用說明｜多保命護理測驗`，靜態頁，`parentOf("/guide")` 回 `/me`
  - `/guide/home-screen`：`把網站加入主畫面｜多保命護理測驗`，靜態頁，`parentOf("/guide/home-screen")` 回 `/guide`
- 內容檢查：三段裝置教學各 4 步，每步一句話＋自繪 SVG／CSS 示意圖（無使用 Apple／Google 官方截圖或圖示），頂部 `Notice` 清楚說明「從主畫面圖示打開登入狀態會保留」「Safari 分頁的本機資料可能 7 天沒開會被清掉，主畫面版本不會」
- 入口檢查：「我的」頁與設定頁底部皆有「使用說明」入口，首頁未新增
- 截圖（`node scripts/shot.mjs --base http://localhost:3400 --out docs/specs/reports`，0 console error）：
  - `/guide`：`g1-guide-light-1440.png`、`g1-guide-dark-1440.png`、`g1-guide-light-390.png`
  - `/guide/home-screen`：`g1-home-screen-light-1440.png`、`g1-home-screen-dark-1440.png`、`g1-home-screen-light-390.png`
  - 入口確認：`g1-me-entry-1440.png`、`g1-settings-entry-1440.png`

## 3. 檢查指令結果

- `pnpm lint`：0 errors（僅既有的 `scripts/table-merge.mjs` 1 warning）
- `npx next typegen && npx tsc --noEmit`：0 errors
- `node scripts/check-ui.mjs`：全部 9 項無增加，深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過（內容表 0、無新增查詢）

## 4. 3,000 人時的讀寫量

- Supabase 讀寫量：新增 **0 次**（兩頁皆為 `force-static` 靜態頁，不查資料庫）

## 5. 跟規格不同的地方與原因

- 無；完全照規格實作，未來其他教學（如 AI 金鑰）保留擴充空間，本次未做

## 6. 需要 Opus 或使用者決定的事

- 無
