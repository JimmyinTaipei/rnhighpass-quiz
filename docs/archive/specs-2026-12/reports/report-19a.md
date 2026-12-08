# 報告 19a：首頁未登入按鈕、側欄改名

> 分支 `b19a-home-labels`（從 main `2a7f2d9` 開）；做完日期 2026-12-08

## 1. 改了哪些檔

1. `src/app/(site)/page.tsx`：刪掉首頁副標（metadata description 沒動）
2. `src/components/home/HomeHeroActionsView.tsx`：新增 `LoggedOutHeroActions`（未登入兩列版）；已登入分支原封不動；`HomeHeroActionsFallback` 的未登入也走同一個版面（實際上 Fallback 只給已登入用）
3. `src/components/ui/GoogleLoginButton.tsx`：加選填 `fill` 屬性，放進格線時填滿欄寬、不套固定 220px；其他呼叫點行為不變
4. `src/lib/nav-items.ts`：「統計」→「做題統計」、「設定」→「更多＆設定」（手機頂部標題 `titleOf` 讀同一份，自動跟著改）
5. `src/app/(site)/me/page.tsx`：統計入口、設定 ListCard 標題與入口改名
6. `src/app/(site)/stats/page.tsx`：`title`、`PageHeader` 改「做題統計」
7. `src/app/(site)/dev/stats/page.tsx`：開發預覽頁的 `PageHeader` 一併改名（只在 next dev 存在）
8. `src/app/(site)/settings/page.tsx`：`title`、`PageHeader` 改「更多＆設定」；最下面加「其他網站」區塊
9. `scripts/test-spaced-review.ts`：導覽項目名稱的斷言跟著改名

## 2. 驗收逐項

### 首頁

1. 副標已刪（畫面上看不到）
2. 未登入有「繼續」時（`19a-home-continue-light-1440.png`）：第一列「開始讀書」（灰）＋「使用 Google 登入」並排各 220px；第二列「繼續：XXX」主按鈕 452px，和上一列合起來同寬；「繼續」名稱過長會 truncate，`title` 有完整名稱
3. 未登入沒有可繼續內容時（`19a-home-nocontinue-light-1440.png`）：只有第一列，「開始讀書」是主按鈕色，第二列不出現
4. 「登入後才會記錄作答與錯題」小字：放在整組按鈕下方（兩列之後）。理由：放在兩列之間會把「繼續」和「開始讀書」拆開，放最後整組都在它上面，視覺上仍緊貼登入按鈕
5. 已登入：`HomeHeroActionsView` 的已登入 JSX 沒動；下方「設定考試目標」「繼續上次」兩張卡沒動
6. 手機（390 寬，只看了不截圖交付）：兩顆按鈕上下排同寬、再下一列繼續，沒有橫向捲動、沒有跑版。不並排的原因是 390 寬時一顆只有約 175px，「使用 Google 登入」會太擠

### 改名

1. 側欄（`19a-settings-light-1440.png`、`19a-me-light-1440.png`）：「更多＆設定」放得下，沒有折行、字級沒縮
2. 「其他網站」區塊（`19a-settings-full-light-1440.png`）：放在最下面，是一張只有一行字的卡片。看起來不空、也不突兀，所以保留；如果使用者覺得不好看，刪掉 `settings/page.tsx` 最後那個 `<section id="sites">` 即可

### 改名範圍（`grep '統計\|設定' src`）

已改：

1. 導覽：`nav-items.ts` 兩項
2. 我的頁：統計入口、設定入口與 ListCard 標題
3. 統計頁：`title`、`PageHeader`（含 `dev/stats`）
4. 設定頁：`title`、`PageHeader`

刻意沒改：

1. 「使用統計」（`AppSidebar.tsx`、`me/page.tsx` 的管理群組、`admin/analytics`）：管理員頁面
2. 「刷題設定」「回到刷題設定」「作答設定」「設定考試目標」「設定國考目標」等：不同功能的動詞或名詞，不是這兩個入口
3. metadata description 內的「作答統計」「偏好設定」等一般用語、隱私說明頁、guide 頁文案
4. 設定頁內文裡「設定只存在這台裝置」這類說明句
5. `src/data/changelog.ts` 過去的更新紀錄文字（歷史紀錄不改）
6. 網址 `/stats`、`/settings` 不變

## 3. 指令

1. `pnpm lint`：0 錯誤（只有 `scripts/table-merge.mjs` 舊 warning）
2. `npx next typegen && npx tsc --noEmit`：通過
3. `node scripts/check-ui.mjs`：沒有新增違規；有一項「Tailwind 預設字級」從 90 降到 88（刪副標與調整按鈕的副作用），沒有跑 `--update`，基準檔不動
4. `scripts/test-spaced-review.ts`（含導覽斷言）：通過

## 4. 3,000 人用量

沒有新增任何查詢或請求，純畫面與文案改動

## 5. 跟規格不同的地方

沒有

## 6. 需要使用者決定的事

1. **「繼續：XXX」主按鈕和下方「繼續上次」卡重複**：未登入且有閱讀紀錄時，兩者指向同一個目的地（截圖 `19a-home-continue` 可見）。按規格都沒刪。補充：主按鈕會依最近活動挑「閱讀、做到一半的考卷、章節測驗」三者最新的，「繼續上次」卡只看閱讀位置，所以兩者不一定同一個目的地，但最常見的情況（最近在讀章節）會重複。要不要刪卡或只在目的地不同時顯示，請使用者決定
2. 「其他網站」區塊目前是一張單行卡片，內容等使用者提供
