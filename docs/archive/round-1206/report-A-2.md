# A-2 回報：首次進站三選一（N1）

> 日期：2026-12-06｜分支：`a-2-first-visit`（起自 `main` `0dd2924`）｜工作目錄：`../rnhighpass-quiz-d`
> 資料庫：不寫 migration、不改正式庫結構；開發與驗收全程未寫入正式 Supabase

---

## 一、改了哪些檔

- `src/components/home/FirstVisitCard.tsx`：新增首次進站三選一 client 卡片（`home:first-visit-dismissed:v1` 透過 `useSyncExternalStore` 存於 `localStorage` 並支援跨分頁同步），顯示「準備國考」（`/plan/new?kind=national`）、「準備學校考試」（`/plan/new?kind=school`）、「先逛逛」與右上關閉鈕，僅使用 UI system token 與非彈窗 `Card`，並自動偵測已有本機暫存目標或 `ViewerProvider` 進行中目標時隱藏
- `src/components/home/HomeFirstVisit.tsx`：新增 server 包裝元件；未登入時零資料庫查詢，已登入時共用 `getUserPlans()` 的 `React.cache()`（與首頁 `HomePlanCard` 共用同一次查詢）檢查是否已有進行中目標或資料表不可用，有目標時直接不渲染
- `src/app/(site)/page.tsx`：在首頁內容區最上方掛上 `<HomeFirstVisit>`（被導回登入 `wasRedirected` 或本機 `?demo-plan=active|mixed` 預覽有目標時不顯示；`?demo-plan=empty` 可預覽無目標狀態）
- `docs/specs/round-1206/a2-first-visit-light.png`：1440×900 電腦版淺色模式首次進站首頁截圖
- `docs/specs/round-1206/a2-first-visit-dark.png`：1440×900 電腦版深色模式首次進站首頁截圖
- `docs/specs/round-1206/report-A-2.md`：本回報文件

---

## 二、驗收逐項結果

實測環境：Node 22.19.0 ＋本機 `pnpm dev -p 3200` ＋ 1440×900 Headless Chrome（CDP），全程 Console 錯誤 **0**、Uncaught 錯誤 **0**。

| 驗收項 | 實測方式 | 結果 | 輸出摘要與截圖 |
|---|---|---|---|
| 1. 清 `localStorage` 後首頁最上方出現卡片（非彈窗、不擋內容） | Chrome CDP（`localStorage.clear()` → `/`） | 通過 | 卡片顯示於 `<h1>多保命 護理國考題庫</h1>` 上方（`cardTop: 131px`、`cardBottom: 249px`、`h1Top: 273px`），無開啟 `<dialog>`，不擋住首頁其他內容。截圖：`a2-first-visit-light.png` |
| 2. 電腦版 1440 淺色與深色截圖 | Chrome CDP（`1440×900`，淺色與 `prefs:v1.theme = "dark"`＋`theme=dark` cookie） | 通過 | 淺深色皆採 UI system token（`Card`、`IconButton`、`LinkButton variant="soft"`、`Button variant="gray"`），無寫死色碼、對比清楚，且未增加第二顆 `primary` 主按鈕。截圖：`a2-first-visit-light.png`、`a2-first-visit-dark.png` |
| 3. 選項一「準備國考」→ `/plan/new?kind=national` 且重整不再出現 | Chrome CDP（清 `localStorage` → 點「準備國考」→ 回 `/` 重整） | 通過 | 導向 `/plan/new?kind=national`，頁面標題 `設定國考目標`、分段切換預選 `護理師國考`，`localStorage["home:first-visit-dismissed:v1"] = "national"`；回 `/` 重整後不再顯示 |
| 4. 選項二「準備學校考試」→ `/plan/new?kind=school` 且重整不再出現 | Chrome CDP（清 `localStorage` → 點「準備學校考試」→ 回 `/` 重整） | 通過 | 導向 `/plan/new?kind=school`，頁面標題 `新增學校考試`、分段切換預選 `學校考試`，`localStorage["home:first-visit-dismissed:v1"] = "school"`；回 `/` 重整後不再顯示 |
| 5. 選項三「先逛逛」→ 卡片消失且重整不再出現 | Chrome CDP（清 `localStorage` → 點「先逛逛」→ 重整 `/`） | 通過 | 點擊後卡片立即消失、停留在 `/`，`localStorage["home:first-visit-dismissed:v1"] = "browse"`；重整後不再顯示 |
| 6. 右上關閉鈕（×）→ 卡片消失且重整不再出現 | Chrome CDP（清 `localStorage` → 點 `關閉首次進站提示` → 重整 `/`） | 通過 | 點擊後卡片立即消失，`localStorage["home:first-visit-dismissed:v1"] = "close"`；重整後不再顯示 |
| 7. 已有未登入暫存目標（國考／學校考試）時不出現 | Chrome CDP（清 `localStorage` 僅寫入 `guest-plan:v1`，再改僅寫入 `guest-school-plans:v1`，皆不寫 dismissed 鍵） | 通過 | 首頁顯示「我的目標」卡片，首次進站卡片皆不出現 |
| 8. 已有登入目標時不出現 | Chrome CDP（清 `localStorage` → `/?demo-plan=active` 與 `/?demo-plan=mixed`）＋程式碼檢核 `HomeFirstVisit.tsx`（`getUserPlans()`）與 `FirstVisitCard.tsx`（`useViewer()`）；真實 OAuth 帳號**待上線後實測覆驗** | 通過（真實登入**待線上覆驗**） | 伺服器端 `HomeFirstVisit` 讀 `getUserPlans()` 偵測到 `national !== null || activeSchool.length > 0` 直接回 `null`，且 client 端亦以 `viewer.activePlan`／`viewer.activeSchoolPlans` 雙重防護；`?demo-plan=active` 與 `?demo-plan=mixed` 皆確認不出現 |

### 截圖清單（電腦版 1440 寬，位於 `docs/specs/round-1206/`）

- `a2-first-visit-light.png`：淺色模式首頁首次進站三選一卡片
- `a2-first-visit-dark.png`：深色模式首頁首次進站三選一卡片

---

## 三、靜態檢查結果

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit && pnpm lint && node scripts/check-ui.mjs && node scripts/supabase-usage-audit.mjs --strict
```

1. **`npx next typegen && npx tsc --noEmit`**：通過（**0 錯誤**）
2. **`pnpm lint`**：通過（**0 錯誤、0 新增警告**；僅剩既有 `scripts/table-merge.mjs` 第 34 行 1 warning）
3. **`node scripts/check-ui.mjs`**：通過（**全部項目 0 增加**，深色模式兩組宣告一致）
   ```text
   UI system 護欄(目前／基準)
         0 / 0     .tsx 內的色碼
         5 / 5     任意字級 text-[…]
        92 / 92    Tailwind 預設字級(text-xs／sm／lg／xl…)
         6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
         1 / 1     shadow-*(不含 shadow-pop、shadow-none)
         0 / 0     Tailwind 預設色盤(含 white、black)
         0 / 0     寫死白底／黑字(bg-white、text-black)
         3 / 3     引用 src/lib/ui.ts 的按鈕字串
         0 / 0     <div onClick>、<span onClick>
   沒有增加
   深色模式兩組宣告一致（[data-theme="dark"] === @media (prefers-color-scheme: dark)）
   ```
4. **`node scripts/supabase-usage-audit.mjs --strict`**：通過（exit 0；內容表 **0**、未分類 **0**；總計 56 處呼叫無新增）
5. **環境收尾**：已關閉 port 3200 開發伺服器（`lsof -i :3200` 為空）、刪除 `rnhighpass-quiz-d/.next`

---

## 四、3,000 人時的讀寫量

| 項目 | 單次／每人量 | 3,000 人估算 | 說明 |
|---|---|---|---|
| **Supabase 讀取** | **淨新增 0 次** | **0 次／日** | 未登入不呼叫任何 Supabase 查詢；已登入的 `HomeFirstVisit` 共用首頁 `HomePlanCard` 同請求內的 `getUserPlans()`（`React.cache()`），不新增任何資料庫查詢或 Auth 查詢 |
| **Supabase 寫入** | **0 次** | **0 次／日** | 關閉／選過紀錄只寫在本機 `localStorage`（`home:first-visit-dismissed:v1`，約 10 bytes），不進資料庫 |
| **額外流量（Egress）** | **0 KB** | **0 MB／月** | 不增加任何伺服器對資料庫回傳欄位 |

---

## 五、跟本文件不同的地方與原因

- 無偏離規格。實作細節補充兩點：
  1. **按鈕視覺層級**：依 `docs/archive/docs-2026-12/ui-system.md`「一個畫面只有一顆 primary 或 subject」規範，首頁主按鈕維持保留給「開始讀書」，三選一卡片改用兩顆 `LinkButton variant="soft"`（「準備國考」「準備學校考試」）＋一顆 `Button variant="gray"`（「先逛逛」）與右上 `IconButton` 關閉鈕。
  2. **無閃爍呈現**：因 `localStorage` 僅存在於瀏覽器端，元件以 `useIsClient()` ＋ `useSyncExternalStore` 的 SSR 快照（預設不顯示）避免 hydration mismatch 與回訪使用者閃現卡片。

---

## 六、需要 Opus 或使用者決定的事

1. **上線後以真實 Google 帳號補驗**：登入一個「已有進行中目標」的帳號，於無痕視窗（乾淨 `localStorage`）開啟首頁，確認首次進站卡片不出現；另用無目標帳號開啟首頁，確認卡片正常出現。
2. **「已有目標」是否包含已結束（`archived`）的學校考試**：目前與首頁 `HomePlanCard` 一致，僅以「進行中目標」（`national !== null || activeSchool.length > 0`）認定；若希望曾建過但已過期歸檔的學校考試使用者也不再看到首次進站卡，可再微調 `HomeFirstVisit` 條件。
