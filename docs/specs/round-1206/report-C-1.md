# C-1 回報：設定頁 `/settings` 與外觀切換

- 分支：`c-dark-mode`（worktree：`../rnhighpass-quiz-c`，基於 `main` `cf48e30`）
- 範圍：只做設定頁整合與 `<html data-theme>` 切換機制；深色模式配色 token 留給 C-2。

---

## 一、改了哪些檔

- `src/lib/theme.ts`（新增）：定義外觀偏好型別 `ThemePreference`（`system`／`light`／`dark`）、cookie 名稱 `theme`、`applyThemeAttribute` 與首繪前執行的 `THEME_INIT_SCRIPT`。
- `src/lib/preferences.ts`：在 `prefs:v1` 新增 `theme` 欄位（預設 `system`，無值時退回讀 `theme` cookie），切換時同步寫入／清除 `theme` cookie 並即時更新 `<html data-theme>`，跨分頁 `storage` 事件也會同步套用屬性。
- `src/app/layout.tsx`：於 `<head>` 插入 `THEME_INIT_SCRIPT` inline script，並在 `<html>` 加上 `suppressHydrationWarning`，讓 `data-theme` 在第一次繪製前即生效且不破壞 SSG。
- `src/components/shell/ScopeCookieSync.tsx`：掛載時一併檢查並自我修復 `theme` cookie 與 `<html data-theme>`（與既有 `qscope` cookie 修復邏輯一致）。
- `src/components/settings/ThemeSetting.tsx`（新增）：使用 `Segmented` 元件實作「深淺模式」（跟隨系統／淺色／深色）三選一分段控制，全部採用 UI system token。
- `src/components/settings/MeScopeRedirect.tsx`（新增）：舊連結相容元件，在 `/me` 偵測到 `#scope` 時以 `router.replace("/settings#scope")` 導向（含 `hashchange` 監聽）。
- `src/app/(site)/settings/page.tsx`（新增）：獨立設定頁 `/settings`，依序包含「外觀」（`ThemeSetting`）、「題目範圍」（`GlobalScopeSetting`，錨點 `#scope`）、「閱讀」（`BasicsModeSetting`），未登入也能使用。
- `src/app/(site)/me/page.tsx`：移除原「設定（題目範圍）」與「閱讀」兩區，於「學習紀錄」前新增一列「設定」連向 `/settings`，並掛載 `MeScopeRedirect`。
- `src/lib/nav-items.ts`：在「我的」側欄群組的「隱私與資料」前新增「設定」（`/settings`），並在 `parentOf` 補上 `settings` 回 `/me`（供手機頂欄與電腦版標題左側 `←` 返回鍵使用）。
- `src/components/reading/SittingFilterBar.tsx`：「改範圍」連結由 `/me#scope` 改為 `/settings#scope`。
- `src/components/learn/ScopedQuestionBlock.tsx`：「改範圍」連結由 `/me#scope` 改為 `/settings#scope`。
- `src/components/learn/ExamPresenceHeader.tsx`：兩處「改範圍」連結由 `/me#scope` 改為 `/settings#scope`。
- `src/components/quiz/PracticeSetup.tsx`：「改範圍」連結由 `/me#scope` 改為 `/settings#scope`。
- `src/components/settings/GlobalScopeSetting.tsx`：更新註解中的頁面路徑為 `/settings`。
- `src/components/learn/BasicsModeSetting.tsx`：更新註解中的頁面路徑為 `/settings`。
- `src/lib/basics-mode.ts`：更新註解中的頁面路徑為 `/settings`。

---

## 二、驗收逐項結果

以下皆以**未登入**狀態，於本機 `http://localhost:3500` 以無頭 Chrome（電腦版 1440×900 寬）透過 CDP 腳本實測完成：

| 驗收項目 | 結果 | 輸出摘要／截圖 |
|---|---|---|
| 三個入口都到得了 `/settings` | 通過 | 1) `/me` 點「設定」列 → `/settings`（標題 `設定｜多保命護理測驗`、側欄高亮 `/settings`、顯示 `←` 返回鍵）<br>2) 首頁點側欄「我的 › 設定」→ `/settings`<br>3) 設全域範圍後於知識頁 `/learn/heart-failure` 點「改範圍」→ `/settings#scope` |
| `/me` 版面與側欄位置 | 通過 | `sections: ["尚未登入","設定","學習紀錄","協助"]`；原 `#scope` 與「基礎補充段落」已移除；側欄「我的」依序為國考目標、統計、回報問題、**設定**、隱私與資料。截圖：[c1-me.png](c1-me.png) |
| `/settings` 三區排版 | 通過 | 三區標題依序為 `["外觀","題目範圍","閱讀"]`。截圖：[c1-settings.png](c1-settings.png) |
| 改題目範圍後各頁照舊生效 | 通過 | 於 `/settings` 選「最近 3 年」→ `prefs:v1.scope = {"from":"113-1","to":"115-3"}`、`cookie = qscope=113-1..115-3`；知識頁 `/learn/heart-failure` 與章節題目檢視 `/chapters/325?view=quiz` 皆正確縮小範圍並顯示 `href="/settings#scope"`（無殘留 `/me#scope`） |
| `/me#scope` 舊連結相容導向 | 通過 | 直接造訪 `http://localhost:3500/me#scope` → 自動導向至 `/settings#scope` |
| 切外觀後重新整理 `<html>` 屬性正確且無閃爍 | 通過 | 預設：`hasAttribute("data-theme") === false`<br>切「深色」：`data-theme="dark"`、`cookie` 含 `theme=dark`，截圖 [c1-settings-dark-selected.png](c1-settings-dark-selected.png)；重整後維持 `data-theme="dark"` 且選中「深色」<br>切「淺色」：`data-theme="light"`、`cookie` 含 `theme=light`，重整後維持 `data-theme="light"`<br>切「跟隨系統」：移除 `data-theme` 屬性並清除 `theme` cookie，重整後維持無屬性<br>SSR 原始 HTML 確認 `<head>` 於 `<body>` 之前包含 `THEME_INIT_SCRIPT`；`/me`、`/settings`、`/me#scope` 實測 console errors／warnings／hydration 警告皆為 0 |
| 全站 `/me#scope` 連結清查 | 通過 | `grep -rn '/me#scope' src/ --exclude-dir=data` 僅剩 `MeScopeRedirect.tsx` 註解 |
| 手機寬度（390px）不溢版 | 通過 | `/settings` 於 390×844 量測 `scrollWidth: 390, clientWidth: 390` |

截圖檔案（同一資料夾，皆為電腦版 1440px 寬）：
- `c1-me.png`：`/me` 改版後畫面與側欄「設定」位置
- `c1-settings.png`：`/settings` 預設狀態（「跟隨系統」）
- `c1-settings-dark-selected.png`：`/settings` 切換至「深色」後的分段控制狀態

---

## 三、指令檢查

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit
node scripts/check-ui.mjs
pnpm lint
```

- `npx next typegen && npx tsc --noEmit`：通過（0 errors）
- `node scripts/check-ui.mjs`：通過（**沒有增加**；色碼 21/21、任意字級 7/7、預設字級 94/94、圓角 6/6、shadow 1/1、預設色盤 27/27、pill 3/3、clickDiv 0/0）
- `pnpm lint`：通過（0 errors；僅既有 `scripts/table-merge.mjs` line 34 warning）

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫：0 次／人**（外觀、題目範圍、閱讀設定全部存在使用者瀏覽器 `localStorage` 與 cookie，不進資料庫；`/settings` 頁本身亦不查詢 Supabase）。
- **Cloudflare Workers／靜態資產**：
  - `/settings` 為純前端互動頁（無資料庫查詢、無 `cookies()` 讀取），可由邊緣快取或極低 CPU 回應。
  - 首繪前防閃爍採 `<head>` inline script 而非在 `RootLayout` 呼叫 `cookies()`，因此既有的 2,500+ 篇靜態知識頁與表格頁（`force-static`）維持靜態資產回應，不增加 Worker CPU 負擔。
  - 每次請求多帶最多 10 bytes 的 `theme=dark` cookie（選「跟隨系統」時無此 cookie），對頻寬與配額影響可忽略。

---

## 五、跟本文件不同的地方與原因

1. **首繪前設定 `data-theme` 採 `<head>` inline script（不於 `layout.tsx` 讀 `cookies()`）**：
   - 計畫書第五節 C-1 第 4 點列出兩種可行作法（「`layout.tsx` 讀 cookie 設屬性，或 `<head>` 內一小段 inline script」）。
   - 經檢查 `src/app/(site)/layout.tsx`、`src/app/(site)/learn/[slug]/page.tsx` 與 `src/app/(site)/tables/knowledge/[tableId]/page.tsx`，全站知識頁與表格頁明確宣告 `export const dynamic = "force-static"`，且既有註解特別強調外框不得讀 `cookies()`（否則會破壞靜態產生與各頁 `loading.tsx`）。因此選用 `<head>` inline script 搭配 `suppressHydrationWarning`，同時達成首繪前生效（不閃白）與保留全站 SSG。
2. **`/me` 的「設定」列加上簡短副標「外觀、題目範圍與閱讀」**：
   - 原本「題目範圍」與「閱讀」直接展開在 `/me`，搬到 `/settings` 後加上 `meta` 說明，方便既有使用者一眼找到原來設定的位置。

---

## 六、需要 Opus 或使用者決定的事

目前無阻塞決策事項。若審核通過，C-2 即可直接以 `html[data-theme="dark"]` 與 `@media (prefers-color-scheme: dark)` 搭配 `:root:not([data-theme="light"])` 接續實作深色模式色票。
