# 批次 27 回報：首頁數字卡改版、手機重複標題、長條數字、章節頁、承上題選項順序

- 製作：Sonnet 5.5（worktree `../rnhighpass-quiz-h`，分支 `b27-home-polish`，從 main 6907467a 開）
- commit：`f8aa6199`（27a–c）、`7ef3f0e4`（27d）、`27d lint 修正`、27e 與收尾（見 `git log`）
- 沒有合併、沒有部署、沒有碰 Supabase；dev server 與 `.next` 已關閉、刪除
- 截圖在 `docs/specs/reports/screens-27/`（iPhone 13 390×844、電腦 1440×900、iPad 820×1180、1180×820）

## 一、改了哪些檔

| 檔 | 為什麼 |
|---|---|
| `src/components/home/HomeDashboardView.tsx` | 手機標題列只留 sr-only h1、日期手機隱藏；拿掉三張數字卡，改「這週」整列（md 以上）；弱點章節與快速前往並排 |
| `src/components/home/HomeStats.tsx` | 重寫：`HomeWeekCard`（近 7 天長條＋作答題數、正確率與上週對照）取代 `HomeStatTile`、`HomeMiniBars` |
| `src/components/home/HomeLoggedIn.tsx` | 用 `computeWeekCompare(dash.activity)` 算這週與上週；骨架同步（手機不放數字骨架） |
| `src/components/home/HomeTodayCard.tsx` | 新 `dateLabel`：手機日期顯示在卡片標題右邊（已登入「今天做這些」、未登入「開始讀書」） |
| `src/lib/dashboard.ts` | 新 `computeWeekCompare`：只用 `user_activity.days`（再前 7 天算上週），不新增查詢 |
| `src/lib/nav-items.ts` | `titleOf("/")` 改「多保命護理測驗」 |
| `src/lib/bar-chart.ts`、`src/components/ui/bar-chart.tsx` | 27c：長條數字放置規則與共用元件 `BarColumn` |
| `src/components/reading/ChapterTrendBar.tsx` | 逐年小長條改用 `BarColumn` |
| `src/components/exams/ExamsGridView.tsx`、`src/app/(site)/quiz/page.tsx`、`src/components/search/SearchApp.tsx`、`src/app/(site)/me/page.tsx` | 27a 盤點：手機大標題改 `sr-only` |
| `src/components/shell/BackOverride.tsx`（新）、`src/app/(site)/layout.tsx`、`src/lib/use-back-link.ts`、`TitleBack.tsx`、`MobileTopBar.tsx` | 27d：返回鍵固定去處機制（context） |
| `src/components/reading/ReadingSidebar.tsx`、`ChapterPicker.tsx`、`src/app/(site)/chapters/[chapterId]/page.tsx` | 27d：登記固定去處；◎期中考從下拉鈕移到章標題右側 |
| `src/lib/quiz-utils.ts`、`src/lib/chain-store.ts`、`src/components/quiz/QuestionCard.tsx` | 27e：種子洗牌（題號＋造訪種子）、種子存 sessionStorage |
| `scripts/test-bar-chart.ts`（新）、`scripts/test-quiz-utils.ts`、`scripts/shot.mjs` | 測試；shot.mjs 新增 `evalOnLoad`（載入前注入腳本，拿來假裝登入拍期中考標記） |
| `docs/archive/docs-2026-12/ui-system.md` | 第十六節更新；新增第十七節「圖表」、第十八節「返回鍵」 |

## 二、驗收逐項

### 27a 手機首頁

- 三張數字卡手機不顯示；頂欄「多保命護理測驗」，大標題只剩 sr-only h1；日期在「今天做這些」標題右邊
- **iPhone 13 不用捲就看到「快速前往」整張卡**（已登入、含 2 個學校考試的目標卡的最壞情況）：快速前往卡下緣 742px，底部頁籤上緣約 788px，還剩約 46px；沒有學校考試時下緣約 572px（`h-home-mixed-m.png`、`home-m-light-390.png`）
- **未登入首頁沒做到**：快速前往卡下緣 811px，比頁籤上緣（約 788）多 **23px**（`h-home-guest-m.png`）。原因是未登入有「開始讀書」大卡、首次進站三選一、目標說明三張卡。建議（未做，等決定）：手機隱藏「開始讀書」卡裡那句兩行的介紹（約 46px，電腦版保留），或首次進站三選一在手機改單行
- **全站重複標題盤點**（手機；電腦版沒動）：

| 頁 | 狀態 |
|---|---|
| 首頁 | 本批改（h1 sr-only） |
| 學習：知識庫 `/learn`、科目 `/subjects`、比較表 `/tables` | 之前已是 `max-md:sr-only`，確認無誤 |
| 學習：歷年考題瀏覽 `/exams` | **本批改**（說明文字保留） |
| 疾病索引 `/diseases` | 轉址到 `/diseases/<標籤>`，大標題是標籤名，不重複 |
| 刷題：刷題 `/quiz` | **本批改** |
| 刷題：錯題管理 `/mistakes` | 之前已改 |
| 國考模擬 `/mock-exam` | 在 `(exam)` 外框，沒有手機頂欄，不適用 |
| 搜尋 `/search` | **本批改**（頂欄已寫「搜尋」） |
| 我的 `/me` | **本批改**（原本 `hidden` 連 h1 都沒有，現在是 sr-only） |
| 做題統計 `/stats` | 之前已改 |
| 其餘有返回鍵的深層頁 | 頂欄沒有標題，不重複 |

  `/quiz`、`/mistakes`、`/me` 未登入會被導回首頁，截圖看不到本頁；是用程式碼確認的

### 27b 電腦、iPad「這週」卡

- 左：近 7 天長條（數字在長條裡）；右：作答題數、正確率，各附「上週 N」與 ▲ 綠／▼ 紅（有符號與數字，持平不上色）；右上「看統計 ›」；拿掉「答錯題次」
- 上週只用 `user_activity.days`；沒有上週資料只顯示這週；這週與上週都沒作答整張不出現（`test-bar-chart.ts` 4 項）
- 為了 1440×900 不用捲：數字與上週對照放同一行、繪圖區 40px。最壞情況（含 2 個學校考試）頁高 **900px，剛好不用捲**（調整前 910）
- 頁高（`scrollHeight`／視窗高）：

| 視窗 | 已登入（含 2 個學校考試） | 未登入 |
|---|---|---|
| 390×844（手機） | 1046／844（底部有海浪留白） | 1115／844 |
| 1440×900 | 900／900 | 900／900 |
| 820×1180 | 1180／1180 | 1180／1180 |
| 1180×820 | 900／820（要捲 80px） | 820／820 |

  1180×820 的已登入版要捲 80px：iPad 橫向高度太矮，不在規格要求內，若要壓需要動目標卡

### 27c 長條數字

- 規則：數字放長條裡（靠上）；長條實際高度 < 數字 13px＋上下各 2px（17px）才放上方。依 `value/max × 繪圖區 px` 算，不靠數值猜（`test-bar-chart.ts` 6 項）。例：最高 6 題、繪圖區 64px → 2 題（21px）放裡面、1 題（11px）與 0 題（2px 細線）放上方；同一個 1 題在最大值是 2 時（32px）就放裡面
- 套用：`ChapterTrendBar`（考點地圖逐年）、「這週」。**盤點結果**：`DailyChart`、`UsageChart`、管理頁使用統計只有軸上刻度，沒有在長條上標數字，維持原樣
- 對比（全部 ≥ 4.5:1）：數字一律 `text-ink-strong`。淺色模式對灰長條 13.4、各考科與品牌 accent 5.3–7.5；深色模式對灰長條 8.8、各 accent 4.6–4.8。白字在淺色 accent 只有 2.3–3.2，所以不用。深色模式已截圖（`chapter-d-dark-1440.png`）
- 規則寫進 `ui-system.md` 第十七節

### 27d 章節頁

- 下拉鈕不再有◎期中考膠囊；改放在右邊章標題右側（`27d-chapter-d.png`）；下拉選單的選項保留◎圖示（`27d-chapter-d-open.png`）；手機（`27d-chapter-m.png`）、iPad（`27d-chapter-ipad.png`）同規則。用 `evalOnLoad` 假裝登入有「藥理 期中考」才看得到
- 返回鍵一律回該科科目頁：實測在藥理 Ch01 用下拉換到 Ch02、再換 Ch03，按返回 → `/subjects/03_藥理`（不是 Ch02）；手機同（抽屜換章後頂欄返回 → 科目頁）。章節測驗頁 `/chapters/<id>/quiz` 不在例外
- **兩種文字都截圖，請使用者選**：「← 回章節頁」（現行，`27d-chapter-d.png`、`27d-chapter-m.png`）；「← 藥理全部章節」（`27d-label-subject-d.png`、`27d-label-subject-m.png`）。選定後改 `ReadingSidebar.tsx` 的 `CHAPTER_BACK_LABEL`（備案寫法在註解）
- 沒有照規格「改 BackButton 加 href／label 參數」：固定去處需要「這章屬於哪一科」，手機頂欄拿不到，所以改成 context 登記（`BackOverride`），電腦版 `BackButton` 與手機頂欄都讀同一個來源。例外與做法寫進 `ui-system.md` 第十八節

### 27e 承上題返回後選項順序

- 選項順序改用「題號＋種子」洗出來（`seededRandom`＋`hashString`），種子是這次造訪頁面的 32 位元亂數；跨頁跳走時存進 `sessionStorage["chain:order-seeds"]`（以路徑為鍵、15 分鐘、返回時用掉就刪），不碰資料庫；從別處用連結重新進同一頁是新造訪、重新洗牌
- 單元測試 3 項（同題同種子永遠同順序、不同種子與題號會不同、選項有空白不打亂）
- 瀏覽器實測（headless Chrome 驅動 `history.back()`，390 寬模擬 iPhone 返回手勢；題目 `108-1_FA_003` 承上題 `108-1_FA_002`，跳到 `/exams/108-1/FA#q-108-1_FA_002` 再返回）：

| 頁 | 結果 |
|---|---|
| 章節頁 `/chapters/387?view=quiz` 電腦／手機 | 返回後選項順序相同 |
| 知識頁 `/learn/observation-communication` 電腦／手機 | 相同 |
| 搜尋頁 `/search?q=…`（搜尋結果內的題卡本來就不洗牌） | 相同，結果展開狀態也還原 |
| 對照組（拿掉種子） | 返回後順序不同，確認修的就是這個問題 |

- 沒測：真正的 iOS Safari 手勢（用 `history.back()` 模擬）；bfcache 還原時頁面不重掛，本來就不會重洗

### 指令

- `pnpm lint`：0 error，1 個舊 warning（`scripts/table-merge.mjs`）
- `next typegen` ＋ `tsc --noEmit`：無輸出（通過）
- `node scripts/check-ui.mjs`：沒有增加；`supabase-usage-audit.mjs --strict`：通過（0 新增查詢）
- `scripts/test-*.ts` 全部 16 支通過（新增 `test-bar-chart.ts` 10 項、`test-quiz-utils.ts` 多 3 項）；`node --test scripts/lib/*.test.mjs`：52 通過（Node 22.19）

## 三、3,000 人時的讀寫量

- 0 新增 Supabase 查詢：「這週」用 `loadDashboard` 已經撈的 `user_activity.days`；返回鍵、洗牌種子都在瀏覽器端（`sessionStorage`、React context）；沒有 migration

## 四、跟規格不同的地方

1. 27d 返回鍵：用 context 登記而不是 `BackButton` 的 `href`／`label` 參數（原因見上）
2. 27c 規格例子「2、1 放進長條、0 放上方」：實作以長條高度為準，「1 題」是否放得進去取決於同一張圖的最大值（最大 6 時 1 題只有 11px，放上方）；截圖裡考點地圖的 2 題在長條裡、首頁「這週」的 9 題（最大 33）與 0 題在上方
3. 「這週」繪圖區 40px、數字與上週同一行：為了 1440×900 不用捲，規格範例是兩行

## 五、需要使用者決定的事

1. 章節頁返回鍵文字：「← 回章節頁」或「← 藥理全部章節」
2. 未登入手機首頁多 23px 才看到完整的快速前往：要不要隱藏手機的兩行介紹（建議做）
3. 1180×820（iPad 橫向）已登入首頁要捲 80px：不處理、或之後縮目標卡

## 六、後續（2026-12-09 使用者回覆）

- 返回鍵文字定案「← 藥理全部章節」（`<科名>全部章節`）
- 未登入手機首頁隱藏「開始讀書」卡的兩行介紹（電腦版保留）
