# 批次 30：UI 檢查第 1 輪修改

- 規劃：Opus（2026-12-09），來源：[UI 檢查第 1 輪](ui-review-round-1.md)、比較頁 https://claude.ai/artifact/WvngV8vXYAv8QEV4cFHFHV
- 製作：**Sonnet high**，worktree `../rnhighpass-quiz-h`，從 main 開 `b30-ui-review-1`（先 `git worktree remove` 舊的 b28 worktree，b28 已合併）
- 使用者 12-09：比較頁 1–7 全部改、其他發現的必改與建議改（8–11）也改
- 不碰 Supabase、不部署；寫 `docs/specs/reports/report-30.md`，截圖電腦 1440×900、iPhone 13 390×844 放 `screens-30/`（每項改前改後各一張），做完關 dev server、刪 `.next`，中文回報
- 硬碟可用 < 10 GB 時不跑 `next build`，先回報

## 一、要改的 11 項

| # | 頁面 | 改什麼 | 位置 |
|---|---|---|---|
| 1 | 首頁 | 卡片改**實心白底**，拿掉 `backdrop-blur`：`bg-card` 不透明，用細陰影分層（`0 1px 2px rgb(16 24 40/.08), 0 8px 24px rgb(16 24 40/.10)`，深色模式換成邊框 `border-line` 不加陰影）。首頁所有 DashCard 一起改；skeleton 的 `bg-card/70 backdrop-blur-md` 也改 | `src/components/ui/dash-card.tsx`（第 13 行註解一併更新）、`src/components/home/HomeLoggedIn.tsx:71`、`HomeDashboardView.tsx:41` 日期膠囊 |
| 2 | 首頁電腦版 | ①「快速前往」只在手機顯示（`lg:hidden`，看側欄出現的斷點）②「開始讀書」卡縮緊：拿掉中間空白，左邊「上次讀到」小字＋科目名（`text-title` 粗體），右邊主要按鈕「繼續讀 ›」；沒有上次紀錄時維持現在的「開始讀書」 | `HomeQuickLinks.tsx`、`HomeTodayCard.tsx` |
| 3 | 作答頁手機 | 作答中（章節練習、刷題、今日複習、錯題重做）手機**不顯示網站頂部返回列**，只留作答列的「‹ 離開」；電腦版不變。模擬考、結果頁不動 | `src/components/shell/MobileTopBar.tsx`、`TitleBack.tsx`、`BackOverride.tsx`；作答頁怎麼判斷看 `ChapterQuizRunner.tsx` |
| 4 | 作答頁 | **答錯後仍顯示「不確定」小標**：灰色（`Badge tone` 用中性色，不要橘色）、不能切換；排程與資料不變。位置見第二節 | `QuestionCard.tsx:99-100、303`、傳 `unsureBadge` 的外層 |
| 5 | 錯題本手機 | 每題改兩行：第 1 行「題號＋錯 N 次」靠左、「改原因／補標原因」靠右；第 2 行題目一行（`truncate`）。電腦版維持一行。收藏本若同一元件一起套 | `src/components/notebook/NotebookList.tsx` |
| 6 | 做題統計手機 | 「近 N 天每日作答」長條圖 < 640px 改**可左右捲動**：每天固定寬度（約 14px 長條＋6px 間距）、載入時捲到最右（今天）、右側淡出遮罩、下方小字「‹ 往左滑看更早」；用現有 `HorizontalScrollHint` 能用就用。「全部」期間（每週）同樣處理；電腦版不變 | `src/components/dashboard/Dashboard.tsx`（長條圖區）、`src/components/ui/HorizontalScrollHint.tsx` |
| 7 | 做題統計 | 拿掉框中框：數字 4 格保留灰底，其他 `Section`（秒數、每日作答、弱點章節、弱點標籤、頑固題、各科錯題）**去掉灰底與圓角框**，改「標題＋內容」，區塊之間用 `border-t border-line pt-4` 分隔；兩欄的排法不變。**秒數字級維持 `text-display`**（和數字 4 格一樣大） | `Dashboard.tsx:21` `Section` |
| 8 | 知識庫首頁（電腦） | 拿掉左欄分類清單（和中間清單重複）；只在 `/learn` 首頁拿掉，進到系統頁、文章頁的左欄目錄不動 | `src/app/(site)/learn/(browse)/layout.tsx`、`page.tsx` |
| 9 | 歷年考題（手機） | < 640px 改成每梯次一張卡：卡頭梯次（115-3），下面 6 科 3×2 小格（科名＋題數或完成比例，顏色沿用考科色），點小格進該卷；電腦版表格不變 | `/exams` 頁元件（`src/app/(site)/exams/page.tsx` 往下找） |
| 10 | 作答頁 | 沒選答案時「送出」改灰色（`b0`：`bg-fill text-ink-muted`，不要淡藍），按下去不動作；按鈕左邊小字「先選一個答案」只在使用者**點了停用的送出**後出現 2 秒（不要一直顯示） | `ChapterQuizRunner.tsx` 送出列 |
| 11 | 作答頁 | 鍵盤／跳題提示列：按 × 後記在 localStorage，之後不再出現（每台裝置）；手機版改一行小字、不要整張卡 | `ChapterQuizRunner.tsx`（「點下方「1 / N」可跳題」那段） |

## 二、使用者 12-09 追加決定

12. **「不確定」小標移到左邊題號旁**：作答前、答對、答錯一律同位置（題號膠囊右邊，`gap-2`）；作答前與答對維持橘色、答錯灰色。右邊只留可以按的旗子、星星
13. **錯題管理從「刷題」分區移到「我的」**：`src/lib/nav-items.ts` 把 `/mistakes` 從 practice 的 items 移到 me（prefixes 不變，`/quiz/review` 仍算錯題管理）；手機在錯題本時底部亮「我的」；電腦側欄跟著移；「刷題」頁若有錯題入口，保留為頁內卡片（今天該複習 N 題），不是導覽項目

## 三、待確認（等 Opus 補）

- 「我的」裡的設定入口（齒輪或文字按鈕）、「更多」獨立頁
- 做題統計與錯題管理的分工（哪些區塊只留一邊）

## 四、驗收

1. `pnpm lint`、`next typegen && tsc --noEmit`、單元測試通過
2. 每項改前改後截圖（電腦＋手機），深色模式至少截首頁、統計、錯題本三頁
3. 首頁卡片實心後，夜晚、白天兩種天空都截圖確認文字對比
4. 長條圖：手機打開時停在今天、左滑看得到 30 天前；`prefers-reduced-motion` 下不要平滑捲動
