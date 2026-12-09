# 批次 30 回報：UI 檢查第 1 輪修改（17 項）

分支 `b30-ui-review-1`（從 main 0412cd4a 開），worktree `../rnhighpass-quiz-h`（沿用原目錄，用 `git checkout -B` 切分支，沒有刪掉重建，所以 node_modules 還在）。沒有合併、沒有部署、沒有碰 Supabase。dev server 已關、`.next` 已刪。

**沒跑 `next build`**：硬碟可用只有 4.5 GB（< 10 GB）。驗收用 `next dev` ＋ tsc ＋ lint ＋ 截圖。

## 一、改了哪些檔（依項目）

| # | 檔案 | 改什麼 |
|---|---|---|
| 1 | `src/app/globals.css`、`src/components/ui/dash-card.tsx`、`home/HomeLoggedIn.tsx`、`home/HomeDashboardView.tsx` | 新 token `--shadow-dash`（淺色細陰影、深色 `none`）；DashCard 改 `bg-card`＋`border-line`＋`shadow-(--shadow-dash)`，拿掉 `backdrop-blur`；skeleton、頁尾日期膠囊同樣改實心 |
| 2 | `home/HomeQuickLinks.tsx`、`home/HomeDashboardView.tsx`、`home/HomeTodayCard.tsx` | 快速前往 `md:hidden`（側欄在 md 出現）；弱點章節卡改整列（原本和快速前往並排）；只有「繼續上次」一列時縮成「上次讀到／科目名（`text-title` 粗體）｜繼續讀 ›」，卡片不再 `h-full` 撐高 |
| 3 | `shell/BackOverride.tsx`、`shell/MobileTopBar.tsx`、`quiz/ChapterQuizRunner.tsx` | 新 `useHideMobileTopBar`：作答中（未交卷）隱藏手機頂欄，結果頁恢復；作答列改 `sticky top-(--chrome-top)`。模擬考不走這個元件，沒動 |
| 4＋12 | `quiz/QuestionCard.tsx`、`quiz/ChapterQuizRunner.tsx` | 「不確定」小標移到題號膠囊右邊（`gap-2`）；作答前、答對橘色，答錯灰色（新 prop `unsureMuted`）。見第四節 |
| 5 | `notebook/NotebookList.tsx` | 手機（<sm）每題兩行：題號＋錯 N 次靠左、「改原因／補標原因」絕對定位在右上；題目一行 `truncate`。電腦維持一行。收藏本、不確定分頁同一元件一起套 |
| 6 | `dashboard/DailyChart.tsx` | 手機另畫一份可捲動長條圖（每天 20px：長條 14＋間距 6）；y 軸數字固定在左、載入時 `scrollLeft = scrollWidth`（直接跳、沒有平滑捲動）、左側淡出、下方「‹ 往左滑看更早」（捲動後收起）；「全部」每週同一份。兩份用 CSS（`sm:hidden`／`hidden sm:block`）切換。沒用 `HorizontalScrollHint`（它只處理「往右」的提示） |
| 7 | `dashboard/Dashboard.tsx` | `Section` 拿掉灰底圓角，改 `border-t border-line pt-4`；數字 4 格維持灰底；秒數字級沒動（`Stat`）；進度條底色、弱點標籤底色跟著改（原本在灰底上，白底會看不見） |
| 8 | `learn/(browse)/page.tsx` → `learn/page.tsx` | 把 `/learn` 首頁搬出 `(browse)` 路由群組（左欄在 layout，不能只在首頁拿掉），自己包欄寬（xl 以上 54rem 置中，和系統頁一致）。系統頁、速查頁、文章頁的左欄不動 |
| 9 | `plan/PaperGrid.tsx` | browse 模式（只有 `/exams`）手機加 `SittingCard`：卡頭梯次、考科 3×2 小格（科名＋題數／完成比例、顏色沿用考科色、可點進該卷）；表格手機隱藏。範圍外梯次同樣有卡。`/plan` 的 plan 模式沒動 |
| 10 | `quiz/ChapterQuizRunner.tsx` | 沒選答案時「送出」灰色（`bg-fill text-ink-muted`，`aria-disabled`，不是 `disabled`，才點得到）、點了不動作、左邊小字「先選一個答案」出現 2 秒 |
| 11 | `quiz/ChapterQuizRunner.tsx` | 手機：一行小字＋×，不再是整張卡；電腦維持小卡。**關閉記 localStorage 原本就有**（`QUIZ_TIP_STORAGE_KEY`），這次沒改 |
| 13 | `lib/nav-items.ts`、`quiz/page.tsx` | `/mistakes` 從 practice 移到 me（prefixes 不變）；`parentOf` 加 `mistakes`（回「我的」）；刷題頁的卡片改顯示「今天該複習 N 題（錯題共 M 題）」，沒有待複習時維持原文字（用 `loadReviewSchedule`，和 `loadNotebookIndex` 共用 `getAnswerData` 快取，0 新增查詢） |
| 14 | `me/page.tsx`、`shell/MobileTopBar.tsx` | 手機（<md）另排：未登入時登入卡在最上面→學習紀錄（考試目標、收藏本、錯題管理、做題統計，各有 `meta` 小字）→協助→管理（含 DEV 開關）→已登入的帳號卡放最下面；拿掉「更多＆設定」卡；頂欄右上「設定」文字按鈕只在 `/me`。平板、電腦（md 以上）完全沒動 |
| 15 | `settings/page.tsx` | 標題手機「設定」、電腦「更多＆設定」；「說明與支援」`hidden md:block` |
| 16 | `lib/dashboard.ts`、`dashboard/Dashboard.tsx`、`dashboard/MistakeReasonsCard.tsx`、`stats/page.tsx` | `DashboardData.stubborn`（清單）改成 `stubbornCount`（數字）；「頑固題」只剩一行連結「錯 2 次以上、還沒訂正：N 題 ›」→ `/mistakes?min=2`；「各科目前錯題」底部按鈕改文字連結「看錯題本 ›」；「先讀這幾篇」整張卡從統計頁拿掉，「錯在哪」卡底部加「去錯題本看建議先讀的文章 ›」。錯題本頁的「先讀這幾篇」沒動 |
| 17 | `notebook/NotebookList.tsx`、`mistakes/page.tsx` | 網址 `min=2`（只認 2，其他值當沒篩）；篩選列原因後面加膠囊「錯 2 次以上（N）」，和 `reason`、`subject` 並用，`replaceState` 同步網址；空結果時「顯示全部錯題」會把兩個篩選都清掉；登入轉址保留 `min` |
| 預覽頁 | `dev/stats`、`dev/mistakes`、`dev/quiz` | 只在 `next dev` 存在：stats 加 `?days=30`（補到 30 天看捲動）、mistakes 讀 `?min=2`、quiz 加 `?demo-login=1`（假裝已登入才看得到不確定按鈕；沒有真的 session，離開時的寫入會被伺服器拒絕） |

## 二、驗收

1. `pnpm lint`：0 error（只有舊的 `scripts/table-merge.mjs` warning）
2. `next typegen && tsc --noEmit`：通過
3. `scripts/lib/*.test.mjs` 5 個測試檔全過（23＋5＋6＋11＋7）；`check-ui` 沒有增加；`supabase-usage-audit --strict` 通過
4. 截圖（電腦 1440×900、手機 390×844，`scripts/shot.mjs`）都在 `docs/specs/reports/screens-30/`：
   - 改後：`desktop/`、`mobile/`（首頁、統計、錯題本、歷年考題、設定、我的、知識庫首頁與系統頁、作答頁各狀態；首頁／統計／錯題本都有 `-dark-`）
   - 改前：`before/` 12 張，是 UI 檢查第 1 輪（main）的截圖直接複製過來，只有淺色
   - 首頁夜晚、白天、黃昏三種天空：`desktop/home-light-1440.png`（夜）、`home-day-light-1440.png`、`home-dusk-light-1440.png`；文字對比都清楚，沒有透底
   - 長條圖：`mobile/chart-initial.png`（載入時停在今天，`scrollLeft 308 = scrollWidth 604 − clientWidth 296`）、`chart-scrolled-left.png`（捲到最左看得到 30 天前）。沒有任何 `scroll-behavior: smooth`，`prefers-reduced-motion` 不受影響
   - 作答頁：`mobile/quiz-initial.png`（沒有網站返回列、一行提示、灰色送出）、`quiz-send-hint.png`（先選一個答案）、`quiz-unsure-opt0.png`（答錯＋灰色不確定）、`quiz-unsure-opt2.png`（答對＋橘色不確定）；opt1、opt3 也是答錯，選項每次隨機排列，哪個編號對哪個結果以畫面為準
5. 3,000 人用量：沒有新增查詢（`quiz/page.tsx` 多讀的 `loadReviewSchedule` 走同一個 `getAnswerData()` cache；`stubbornCount` 取代清單，運算量更小）

## 三、跟規格不同或要注意的地方

- 第 9 項規格寫「6 科 3×2」，實際只有 5 個考科（基礎醫學、基護與行政、內外科、產科兒科、精神社區），所以 3×2 的最後一格是空的
- 第 2 項「開始讀書卡」：我把「只有繼續上次一列」的情況縮緊，不論已登入（「今天做這些」卡）或未登入（「開始讀書」卡）。有 2 列以上待辦時維持原本的清單。未登入縮緊時，「開始讀書」按鈕拿掉（「繼續讀」已是主要按鈕），登入按鈕保留
- 第 11 項：關閉後不再出現本來就做了，所以只改了手機版面
- 第 17 項：從統計頁「頑固題」連過來的 `/mistakes?min=2` 沒有帶科目，錯題本一次只顯示一科，會落在題數最多的那一科，所以統計頁的 N 題（全科）和錯題本顯示的題數可能不同，要切科目看。要不要改成帶最多的那一科（像「錯在哪」那樣）請決定
- 手機錯題本在 `/dev/mistakes` 預覽頁，底部頁籤不會亮「我的」（預覽頁不在導覽路徑裡）；正式 `/mistakes` 走 `sectionOf` 會亮，沒有登入沒辦法截
- 手機點灰色送出時，小字讓「不確定／先選一個答案／送出」那一排換行，畫面會跳一下（寬度不夠放同一行）。沒有再處理，要的話可以改成浮在按鈕上方

## 四、「不確定」小標的實作細節（第 4、12 項）

規格說「標記其實有存、只是沒顯示」，但程式裡送出答錯時會把 `MARK_UNSURE` 位元清掉（答錯本來就進錯題本）。所以光改顯示條件不夠，答錯後小標還是沒有資料可顯示。我在畫面用的 `AnswerState` 加了 `unsureShown`（只存在本輪畫面狀態、不寫入資料庫、不影響排程），答錯當下若原本標了不確定就設為 true，答錯後靠它顯示灰色小標。`marks` 的行為和寫入資料庫的內容和之前完全一樣。

## 五、需要 Opus 或使用者決定的事

1. 第 17 項的科目問題（見第三節）
2. 「改前」截圖只有淺色；深色模式的改前沒有留存，深色只有改後
3. 合併前請注意：`pnpm dev` 會跑 `build-knowledge.mjs`，把 `public/knowledge-data/` 與 `src/data/knowledge/index.json` 改寫成和 main 不同的內容（產生檔，和這批無關）。我已經還原，沒有放進 commit
