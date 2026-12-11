# 報告：Sonnet 批次 C（錯題管理、做題統計，checklist 第 40、41 節）

> 2026-12-11｜分支 `bsC-stats`（從 `bsB-mobile` 開）｜Sonnet high｜截圖：`screens-sBCD/c-stats-m-light-390.png`、`c-mistakes-m-light-390.png`（用 `/dev/stats`、`/dev/mistakes` 假資料頁，手機 390）

## 一、改了哪些檔

| 項目 | 檔案 | 做了什麼 |
|---|---|---|
| 40-1 | `learn/WeakArticles.tsx` | 改成 client 元件，先顯示 5 篇、其餘「展開其餘 N 篇」；錯題管理與統計頁共用，手機電腦一樣（`WEAK_ARTICLES_LIMIT`） |
| 40-2 | `notebook/NotebookList.tsx` | 錯因篩選 6 個選項、一次一個 → 下拉選單（全部／4 個錯因／未標記／錯 2 次以上，選項後帶題數）；舊的膠囊拿掉 |
| 40-2 | `mistakes/page.tsx`、`dev/mistakes/page.tsx` | 錯題管理的科目膠囊 → 下拉（`SubjectPicker asSelect`，optgroup 依五大類、選項帶題數） |
| 40-3 | `notebook/NotebookList.tsx` | 分科工具列「選取 → 匯出 → 重做」，重做用 `variant="subject"`（該科深底色）；手機短字（選取、匯出、重做），全名在 aria-label／title。**這段已在批次 B（35-16）一起做完**，錯題本與收藏本共用同一處 |
| 40-4 | `notebook/NotebookList.tsx` | 「錯 2 次以上」與其他項目互斥：因為改成單選下拉，選了就取代其他；舊的 `?reason=`＋`?min=2` 並用網址，進頁時以 `min` 為優先 |
| 40-5 | `mistakes/page.tsx` | 「今天該複習 N 題」副標整個放到標題下一行（`block`），不再在中間斷行 |
| 41-1 | `dashboard/Dashboard.tsx` | 數字卡重寫：標題在左上、粗體（`text-ui font-semibold`）；「題次（近 30 天）」「正確率（近 30 天）」；期間字樣跟著切換（全部／自訂日期） |
| 41-2 | 同上 | 「去錯題管理 →」移到「目前錯題」卡右上；手機寫「管理 →」，卡太窄時自動換到下一行 |
| 41-3 | 同上 | 期間選「全部」時不顯示「沒有可比較的前期資料」 |
| 41-4 | 同上 | 作答秒數改成三個小格（平均每題、答對題、答錯題），標題左上、下面寫「有記秒數 N 題」；手機數字縮成 `text-title` 避免「1 分 2 秒」斷行 |
| 41-5 | `lib/dashboard.ts`、`Dashboard.tsx` | 連續學習換色：1–6 天原色、7–29 天橘（`text-warning-ink`）、30 天以上紅（`text-incorrect-ink`）；門檻是常數 `STREAK_WARM_DAYS = 7`、`STREAK_HOT_DAYS = 30`，`streakTone()` 回傳級別。數字與火焰圖示一起換色 |
| 41-6 | `Dashboard.tsx` | `DeltaText`：變好 `text-correct-ink` ＋ ▲、變差 `text-incorrect-ink` ＋ ▼、持平灰「－ 持平」；一定帶符號與數字（色盲也看得出）。原本的箭頭圖示拿掉 |
| 41-7 | `dashboard/StatsToc.tsx`（新）、`stats/page.tsx`、`dev/stats/page.tsx` | 頁首一排膠囊目錄：作答秒數、每日作答、弱點章節、弱點標籤、各科目前錯題、（有資料才有）錯在哪、各章正確率。手機可左右滑、電腦換行。用 `scrollIntoView`（不新增瀏覽紀錄，返回鍵行為不變）；各卡 `scroll-mt-[calc(3.5rem+var(--chrome-top))] md:scroll-mt-[calc(var(--desk-bar)+1rem)]` 讓開頂列 |
| 41-8 | （沒改） | 每日作答長條圖手機可左右滑，批次 30 已做在 `DailyChart.tsx`（`ScrollableChart`，載入時停在今天、左側淡出遮罩、「往左滑看更早」提示）；`/dev/stats` 截圖看得到提示。沒有其他需要補的「近 XX 天作答」圖；管理頁使用統計屬 42-8 |
| 41-9 | `Dashboard.tsx` | 弱點標籤膠囊 `text-meta`→`text-ui`、高 24→36px、圖示 12→14 |
| 41-10 | `Dashboard.tsx`、`stats/page.tsx` | `Dashboard` 改成回傳多張獨立 `Card`（fragment，外層 `flex gap-6`）：第一張＝頁標題＋目錄＋期間＋四個數字；之後作答秒數、每日作答、弱點章節、弱點標籤、各科目前錯題各一張，跟「錯在哪」「各章正確率」同樣的白卡。原本弱點章節／標籤並排兩欄，現在各一張上下排 |

## 二、驗收

- 手機 390 截圖（`/dev/stats`、`/dev/mistakes`）：卡片切開、數字卡標題左上、秒數三格不斷行、連續 9 天橘色、▲ 比上期 +4 綠；錯題管理科目與錯因都是下拉、工具列「選取｜匯出｜重做（深綠）」
- 在 `/dev/stats` 與真實頁面都沒有 console error／exception
- `npx tsc --noEmit` 通過；`pnpm lint` 0 error（只有舊的 `table-merge.mjs` warning）；`check-ui` 沒有增加；`supabase-usage-audit --strict` 通過
- 沒有實際登入，真實 `/stats`、`/mistakes` 只能在 `/dev/*` 用假資料驗證；40-5「今天該複習」卡只在真實頁面，`/dev/mistakes` 有自己的複本沒有同步，已用程式碼確認結構（兩個 block span 疊起來）

## 三、3,000 人用量

沒有新增查詢或寫入（`loadDashboard`、`computeMistakeReasons` 等一律不變），都是版面與樣式。`StatsToc` 只在前端 scrollIntoView

## 四、跟規格不同的地方

1. **40-2** 錯因篩選我改成下拉（規格只說「看哪些該換」）；其他單選膠囊還有統計頁、收藏本的科目選擇（`SubjectPicker pill`），這輪沒動，列在第五節給 D 的清單
2. **41-7** 規格寫「頁首一排膠囊」，我放在第一張卡的標題下面、期間切換上面；手機標題只給螢幕閱讀器，所以目錄實際上是畫面第一個東西
3. **41-10** 目錄與各卡 id 由 `Dashboard.tsx` 匯出 `STATS_SECTION_IDS`，`/stats` 與 `/dev/stats` 共用

## 五、需要 Opus 或使用者決定的事

- 錯題管理的科目選擇改成下拉後，一眼看不到「哪科有幾題錯題」（選項裡有數字但要點開）。如果使用者習慣膠囊，可把 `mistakes/page.tsx` 那行 `asSelect` 拿掉就退回
