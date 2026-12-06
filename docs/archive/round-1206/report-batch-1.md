# 批次 1 總回報：A-5 → A-6 → B-4

- 審核分支鏈：`main` (`2bac8b4`) → `a-5-favorites` (`581d25c`) → `a-6-archived-plan` (`18b932f`) → `b-4-table-canonical`（最新 commit）
- 日期：2026-12-06
- 共同護欄：全程 **0 migration**、**0 資料庫結構改動**、`npx tsc --noEmit` 0 errors、`pnpm lint` 0 errors（僅既有 `scripts/table-merge.mjs:34` warning）、`node scripts/check-ui.mjs` 0 新增＋深色宣告一致、`node scripts/supabase-usage-audit.mjs --strict` 內容表 0 處（總計 59 處，各頁載入皆 0 新增查詢）。

---

## 1. A-5：我的題本拆成「錯題管理」與「收藏本」（`581d25c`）

詳見 [`report-A-5.md`](report-A-5.md)。

- **改了什麼**：將原 `/mistakes` 四分頁拆為「錯題管理」（`/mistakes`，側欄歸「刷題」，只留錯題＋今日複習）與「收藏本」（`/favorites`，側欄歸「我的」，含題目／知識頁／表格三分頁）；`reviewSchedule()` 不再納入未做過的收藏題；`proxy.ts` 與 `/mistakes` 頁同步把 `/mistakes?tab=favorites|knowledge|tables` 307 轉往 `/favorites?tab=…`；全站文案清除「我的題本」，補上開發預覽頁 `/dev/favorites`。
- **驗收結果**：`scripts/test-spaced-review.ts`、`scripts/lib/auth-redirects.test.mjs`、`test-login-hints.ts`、`test-answer-outbox.ts` 全過；本機 `curl -sI` 驗證三種舊網址 307 轉址；7 張淺／深色與手機 390px 截圖完成（`a5-*.png`）。
- **跟規格不同處**：`/mistakes?tab=favorites` 轉成 `/favorites?tab=questions`（同時容許 `tab=favorites` 落到題目分頁）；舊網址轉址同時放進 `proxy.ts` 讓未登入使用者登入後直接落到新頁；新增僅 dev 可用的 `/dev/favorites`。
- **要決定的事**：(1) 收藏本「題目」分頁是否維持顯示「錯 N 次」徽章（目前沿用 `getAnswerData()`，不影響 0 新增查詢）；(2) 若日後要把未做過收藏題加回今日複習，恢復傳入 `favoriteIds` 即可；(3) 上線後真人登入走一次三分頁與重做收藏題返回路徑。

---

## 2. A-6：目標——看得到已封存的國考目標、可以刪除（`18b932f`）

詳見 [`report-A-6.md`](report-A-6.md)。

- **改了什麼**：`getUserPlans()` 於同一次 `user_plans` 讀取保留已封存國考目標（0 新增查詢）；新增 `reactivateNationalPlan()`（檢查無進行中國考＋`23505` 防護）與 `deleteNationalPlan()`（只刪該筆 `user_plans`）；未登入新增 `guest-archived-national-plans:v1`；`/plan` 分頁下方以 `ArchivedPlansSection` 合併顯示已封存國考與已結束學校考試（依日期新到舊）；進行中國考補上確認 `Dialog` 的「刪除目標」；`DeleteMyData` 一併清除本機已封存清單。
- **驗收結果**：`scripts/test-archived-plan.ts` 3/3 通過；SSR 檢查 `/plan?demo-plan=archived`、`/plan?demo-plan=mixed&tab=national` 皆 200。**本批已於 `b-4-table-canonical` 補齊先前因 Headless Chrome CDP 逾時缺漏的 4 張 1440px 截圖**：`a6-plan-archived-light-1440.png`、`a6-plan-archived-dark-1440.png`、`a6-plan-mixed-light-1440.png`、`a6-plan-mixed-dark-1440.png`（0 consoleErrors、0 exceptions）。
- **跟規格不同處**：將「已結束」抽到 `PlanHubView` 分頁下方，不論在國考或學校分頁都能看到合併清單；封存進行中國考後留在 `/plan` 刷新並展開「已結束」，方便立即確認。
- **要決定的事**：上線後用真人登入帳號走一次「建國考 → 封存 → 重新啟用 → 有進行中時重新啟用被擋 → 刪除」。

---

## 3. B-4：比較表收藏與「開啟獨立頁面」正式頁收斂（`b-4-table-canonical`）

詳見 [`report-B-4.md`](report-B-4.md)。

- **改了什麼**：沿用建置期 `src/data/table-pairs.json`（294 筆 `merged` 與 `merge-ledger.json` 0 差異，執行時不讀題庫 repo），在 `src/lib/table-pairs.ts` 提供正式頁網址、收藏 ID 與轉址／收藏本解析函式；`proxy.ts` 將已合併 `/tables/knowledge/<kb-…>` 307 轉址至 `/tables/<tbl_…>`（保留 query）；抽共用元件 `TableDetailLayout` 統一比較表頁與僅知識頁表格頁版面；已合併的 294 張比較表於獨立頁與題目彈窗顯示收藏星號（綁同一 `kb-…` ID 同步不重複），僅 PDF 的 90 張不放星號；知識頁「開啟獨立頁面」、搜尋 worker 去重、以及收藏本表格分頁皆全面收斂至正式頁。
- **驗收結果**：`scripts/test-table-canonical.ts` 5/5 通過、`scripts/lib/auth-redirects.test.mjs` 9/9 通過；本機 port 3300 驗證 3 對已合併表（`tbl_acid_base_disorders`、`tbl_admin_nursing_care_models`、`tbl_endo_thyroid_hyper_vs_hypo`）的知識頁放大閱讀連結與 307 轉址、1 張僅知識頁表（`kb-heart-failure-cardiac-output-9d344b47`）統一版面、1 張僅 PDF 表（`tbl_ms_arthritis_differential`）無星號、搜尋無重複且直連正式頁、收藏本表格分頁用正式頁標題與連結；13 張 1440px 淺／深色截圖完成（`b4-*.png`，0 consoleErrors、0 exceptions）。
- **跟規格不同處**：沿用既有 `src/data/table-pairs.json` 不另造重複 JSON；順手在題目比較表彈窗（`TableModalLink`）為已合併表補上同步星號（僅 PDF 表仍不放）。
- **要決定的事**：(1) 上線後真人登入驗證知識頁 ↔ 比較表頁 ↔ 收藏本三處星號同步；(2) 確認是否保留 `TableModalLink` 彈窗內的收藏星號。
