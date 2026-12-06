# C-2 修正回報（12-06 審後）

> 日期：2026-12-06｜分支：`c-2-dark`（接續 `e93ca32`）｜工作目錄：`../rnhighpass-quiz-c`
> 資料庫：0 新增／修改查詢，不跑 `pnpm build`／`cf:deploy`；收尾已關閉 port 3500 dev server 並刪除 `.next`

---

## 一、改了哪些檔

- `src/lib/theme.ts`：`syncThemeColorMeta(theme, pathname?)` 新增選填 `pathname` 參數，讓 `ThemeColorSync` 可直接傳入 `usePathname()` 最新路由，不依賴呼叫時機與 `window.location.pathname` 的競態。
- `src/components/shell/ThemeColorSync.tsx`（新增）：放在 root `src/app/layout.tsx` 的小 client 元件；於 `pathname` 變動時呼叫 `syncThemeColorMeta(readPreferences().theme, pathname)`，並於 `theme === "system"` 時監聽 `matchMedia("(prefers-color-scheme: dark)")` 的 `change` 事件同步狀態列顏色，同時以 `<head>` `MutationObserver`（`childList: true`）攔截 Next.js 換頁或串流時晚於 `useEffect` 插入的 `<meta name="theme-color">`，確保所有 `<meta name="theme-color">` 節點皆即時更新。
- `src/app/layout.tsx`：於 `<body>` 內掛載 `<ThemeColorSync />`，涵蓋 `(site)`、`(exam)`、`(print)` 三個 route group（未讀 `cookies()`／`headers()`，不影響靜態頁）。
- `scripts/check-ui.mjs`：新增 `checkDarkThemeParity()`，解析 `src/app/globals.css` 內 `[data-theme="dark"]` 與 `@media (prefers-color-scheme: dark)` 搭配 `:root:not([data-theme="light"])` 兩組（含 `@media (prefers-contrast: more)` 變體），去掉前綴後逐選擇器與逐宣告比對是否完全一致，不一致即列出差異並 `exit 1`。

---

## 二、驗收逐項結果

實測環境：本機 `pnpm dev -p 3500` ＋ macOS Google Chrome 158（`--headless=new`，CDP，1440×900），Console 錯誤 **0**。

### 1. 換頁時 `<meta name="theme-color">` 同步

- **前置**：於 `/settings` 點擊「深色」（`<html data-theme="dark">`），確認 `/` 上所有 `meta[name="theme-color"]` 皆為 `#101217`。
- **本機未登入限制與驗證方式**：未登入狀態下點擊側欄「歷年考題模擬」（`<Link href="/mock-exam">`）會觸發重導向至 `/?next=%2Fmock-exam%2Fselect`（實測點擊前瞬間及重導回 `/` 後皆為 `#101217`）。因此依規格改以同屬淺色隔離區的 `/print/questions?source=chapter&chapter=412` 與 `history.pushState` / `history.back()` 等價 client 換頁流程實測：
  1. **Client 換頁（深色 `/` → `/mock-exam` → `history.back()` 回 `/`）**：
     - `/`：`["#101217", "#101217", "#101217"]`
     - `history.pushState({}, "", "/mock-exam")`：`["#F7F8FB", "#F7F8FB", "#F7F8FB"]`
     - `history.back()` 回 `/`：`["#101217", "#101217", "#101217"]`
  2. **Client 換頁（深色 `/` → `/print/questions?source=chapter&chapter=412` → `history.back()` 回 `/`）**：
     - `history.pushState({}, "", "/print/questions?source=chapter&chapter=412")`：`["#F7F8FB", "#F7F8FB", "#F7F8FB"]`
     - `history.back()` 回 `/`：`["#101217", "#101217", "#101217"]`
  3. **直接開啟淺色隔離頁**：直接載入 `/print/questions?source=chapter&chapter=412`，`meta[name="theme-color"]` 為 `["#F7F8FB", "#F7F8FB", "#F7F8FB"]`。
  4. **跟隨系統切換**：切回「跟隨系統」後透過 CDP `Emulation.setEmulatedMedia` 切換 `prefers-color-scheme: dark`／`light`，帶 `media` 屬性之 `<meta name="theme-color">` 維持 light=`#F7F8FB`、dark=`#101217`。

### 2. `check-ui.mjs` 兩組深色宣告防走鐘驗證

- **故意改壞測試**：暫時將 `src/app/globals.css` 內 `[data-theme="dark"] [data-ui="apple"]` 的 `--color-page` 改為 `#101218` 後執行 `node scripts/check-ui.mjs`，回傳 **exit code 1** 並精確報錯：
  ```text
  globals.css 兩組深色模式宣告不一致（[data-theme="dark"] vs @media (prefers-color-scheme: dark)）：
    ✗ [data-ui="apple"] → --color-page：[data-theme="dark"]=#101218 ≠ prefers-color-scheme: dark=#101217
  ```
- **改回後複驗**：還原 `#101217` 後通過，輸出 `深色模式兩組宣告一致（[data-theme="dark"] === @media (prefers-color-scheme: dark)）`。

---

## 三、靜態檢查結果

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit
node scripts/check-ui.mjs
pnpm lint
```

- **`npx next typegen && npx tsc --noEmit`**：通過（**0 errors**）
- **`node scripts/check-ui.mjs`**：通過（全數護欄 0 增加 + 深色模式兩組宣告一致）
- **`pnpm lint`**：通過（**0 errors**；僅餘既有 `scripts/table-merge.mjs` line 34 unused warning）

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫：0 次／人**（純前端 `usePathname()`、`matchMedia` 與 `MutationObserver` 同步 `<meta name="theme-color">`，不發送任何網路或資料庫請求）。

---

## 五、跟本文件不同的地方與原因

1. **`ThemeColorSync` 額外加上 `<head>` `MutationObserver`（`childList: true`）**：
   - 初次實測時發現 Next.js App Router 換頁後可能在 `useEffect([pathname])` 執行之後才往 `<head>` 插入新的 `<meta name="theme-color">` 節點，導致殘留舊值。加上只監聽 `<head>` 子節點新增的 `MutationObserver` 後，晚到的 `<meta name="theme-color">` 也會立即同步，且不會因修改 `content` 屬性造成無限迴圈。

---

## 六、需要 Opus 或使用者決定的事

- 無；可進行合併與部署，並依計畫書於上線後以真實登入帳號順手確認 `/stats`、`/mistakes`、`/mock-exam/select` 與 iPhone／iPad Safari 狀態列銜接。
