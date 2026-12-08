# 15b 回報：版本更新橫條不對第一次來的人顯示

- **日期**：2026-12-08
- **分支**：`b15b-changelog-banner`（自 `b15a-guest-adopt` `a1abdf2` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

---

## 1. 改了哪些檔

- `src/components/shell/ChangelogBanner.tsx`：`useSyncExternalStore` 維持純讀取、不改寫 storage；當 `dismissedKey === null`（首次造訪或清過資料，或無法讀取 localStorage）時直接不渲染（避免首幀閃出橫條），並由 `useEffect` 將最新版本鍵寫入 `localStorage`（`rnhighpass:changelog-dismissed`）。回訪者已有舊版本鍵時仍照常顯示；在 `/changelog` 不顯示並自動標已讀、點擊連結或關閉按鈕標已讀等既有行為不變；未動 `src/data/changelog.ts` 內容
- `docs/specs/reports/15b-home-first-visit-no-banner-1440-light.png`（新增）：首次造訪首頁無版本更新橫條（1440 淺色）
- `docs/specs/reports/15b-home-returning-with-banner-1440-light.png`（新增）：回訪者持有舊版本鍵（`2026-12-06`）時於首頁顯示版本更新橫條（1440 淺色）

---

## 2. 驗收逐項結果

1. **本機 dev server（port 3200）實測與截圖（`scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports`）**：
   - **首次造訪首頁（清空 localStorage）**：不顯示橫條（`hasBanner: false`），且 `useEffect` 已寫入最新版本鍵 `rnhighpass:changelog-dismissed = "2026-12-07-b14"`；重新整理後仍不顯示（`hasBannerAfterReload: false`）。截圖：[15b-home-first-visit-no-banner-1440-light.png](15b-home-first-visit-no-banner-1440-light.png)
   - **回訪者（將 key 改為舊值 `2026-12-06` 後重整）**：顯示橫條（`hasBanner: true`，文字「網站更新（2026-12-07）：Google 登入改為每次顯示帳號選擇畫面，手機與電腦切換帳號更方便 查看更新」）；點擊關閉鈕後橫條消失（`bannerGoneAfterClose: true`）且 key 更新為 `"2026-12-07-b14"`。截圖：[15b-home-returning-with-banner-1440-light.png](15b-home-returning-with-banner-1440-light.png)
   - `consoleErrors: []`、`exceptions: []`

---

## 3. 靜態檢查

- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `npx tsc --noEmit`：**0 errors**（先執行 `npx next typegen`）
- `node scripts/check-ui.mjs`：**通過**（0 項增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（59 處呼叫，白名單外 0 新增查詢）

---

## 4. 3,000 人時的讀寫量

- **Supabase 讀寫新增量：0**（`supabase-usage-audit.mjs --strict` 確認 0 新增查詢）。
- 僅讀寫瀏覽器 `localStorage` 的單一鍵 `rnhighpass:changelog-dismissed`。

---

## 5. 跟規格不同的地方與原因

- 無偏離規格。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項。
