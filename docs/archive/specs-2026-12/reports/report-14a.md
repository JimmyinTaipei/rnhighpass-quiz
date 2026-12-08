# 14a 回報：Google 登入切換帳號、模擬考回首頁左上角、側欄精簡進設定頁、版本更新通知橫條

- **日期**：2026-12-07
- **分支**：`r3-fix-14a`（從 `main` `56de14f` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

## 1. 改了哪些檔

- `src/components/ui/GoogleLoginButton.tsx`：`signInWithOAuth` 的 `options` 補上 `queryParams: { prompt: 'select_account' }`，確保手機與電腦重登一律顯示 Google 帳號選擇畫面
- `src/app/(exam)/mock-exam/layout.tsx`：主站模擬考頁首返回按鈕改為「回首頁」（連至 `/`）並移至左上角；考場站（`isMockOnly()`）版面與行為維持原樣不動
- `src/lib/nav-items.ts`：從側邊欄 `NAV_SECTIONS` 的「我的」群組移除「問題回報」(`/report`) 與「隱私與資料」(`/privacy`)，並在 `sectionOf` 與 `titleOf` 補回兩條路由的所屬分區與標題
- `src/app/(site)/settings/page.tsx`：設定頁「說明」區擴充為「說明與支援」，加入「問題回報」(`/report`) 與「隱私與資料」(`/privacy`) 清楚入口（既有 `/report`、`/privacy` 路由與功能完整保留）
- `src/data/changelog.ts`：`ChangelogEntry` 補上選填 `id`、新增 `changelogEntryKey()` 與 `latestChangelogEntry()` 輔助函式，並在最上方補一筆最新更新紀錄（`id: "2026-12-07-b14"`）供橫條驗收
- `src/app/(site)/changelog/page.tsx`：各區塊 key 改用 `changelogEntryKey(entry)`，支援同日多筆更新紀錄
- `src/components/shell/ChangelogBanner.tsx`：新增主站頂端版本更新通知橫條元件（採 `ui-system.md` token，以 `localStorage` 鍵 `rnhighpass:changelog-dismissed` 記錄已讀版本，點擊連結跳轉 `/changelog` 並標記已讀，右側 `×` 按鈕可關閉）
- `src/app/(site)/layout.tsx`：於主站外框頂端掛載 `<ChangelogBanner />`

## 2. 驗收逐項結果

- **路由 HTTP 狀態檢查（port 3200）**：
  - `/`、`/report`、`/privacy`、`/settings`、`/changelog`、`/mock-exam/select` 均回傳 `200`
- **Headless Chrome 實測（`node scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports`）**：
  - **版本更新通知橫條顯示（淺色／深色）**：清空 `localStorage` 開啟 `/`，確認 `aside[aria-label="版本更新通知"]` 正常顯示、側欄已無 `/report` 與 `/privacy`；截圖見 [14a-home-banner-1440-light.png](14a-home-banner-1440-light.png)、[14a-home-banner-1440-dark.png](14a-home-banner-1440-dark.png)
  - **橫條右側 `×` 關閉**：點擊 `button[aria-label="關閉版本更新通知"]` 後橫條立即消失，`localStorage['rnhighpass:changelog-dismissed'] === "2026-12-07-b14"`；截圖見 [14a-home-banner-dismissed-1440-light.png](14a-home-banner-dismissed-1440-light.png)
  - **點擊橫條文字跳轉 `/changelog`**：點擊橫條連結後跳轉至 `/changelog`，同時寫入 `rnhighpass:changelog-dismissed = "2026-12-07-b14"` 且橫條不再出現；截圖見 [14a-changelog-from-banner-1440-light.png](14a-changelog-from-banner-1440-light.png)
  - **設定頁入口與側欄精簡**：`/settings` 顯示「使用說明」「問題回報」「隱私與資料」三項入口，側欄僅保留「考試目標、收藏本、統計、設定」；截圖見 [14a-settings-1440-light.png](14a-settings-1440-light.png)
  - **模擬考左上角「回首頁」**：`/mock-exam/select` 頁首確認「回首頁」按鈕指向 `/` 且位於左上角（`aLeft: 152.5 < brandLeft: 254.5`）；截圖見 [14a-mock-exam-header-1440-light.png](14a-mock-exam-header-1440-light.png)
  - **Console / Runtime 例外**：`consoleErrors: []`、`exceptions: []`

## 3. 靜態檢查結果

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs` `normalizeCell`）
- `npx tsc --noEmit`：0 errors
- `node scripts/check-ui.mjs`：通過（全項目未增加；Tailwind 預設字級 88 / 90、深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增查詢）

## 4. 3,000 人時的讀寫量

- **0 新增 Supabase 讀寫**：版本更新通知橫條僅讀取靜態 `src/data/changelog.ts` 並於瀏覽器 `localStorage` 存取單一字串；Google OAuth `prompt=select_account`、模擬考頁首連結位置與側欄／設定頁入口皆無任何額外後端或資料庫請求。

## 5. 跟規格不同的地方與原因

- `src/data/changelog.ts` 的 `ChangelogEntry` 補了選填 `id?: string`（本次新條目用 `id: "2026-12-07-b14"`、`date: "2026-12-07"`），讓同一天發佈多筆更新紀錄時版本鍵仍唯一且 `/changelog` React key 不衝突；若未來條目省略 `id`，仍自動退回以 `date` 當版本鍵。

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項；`src/data/changelog.ts` 頂端補入的 `2026-12-07-b14` 條目可於批次 14 合併部署時視需要微調文案或併入正式發版紀錄。
