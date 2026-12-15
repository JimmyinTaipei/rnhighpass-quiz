# P2　作答流程與返回

2026-12-15　製作者 B（Astra high）　分支 `astra-f1-quiz-flow`　基底 `astra-f1-ai-notes`（14c75409）　程式 `dd777c0f`　待 A 審查

## 改動

- `src/lib/answer-return.ts` 依本分頁、帳號、離開的清單記錄待更新狀態，合併同時在途的寫入
- `src/lib/answer-outbox.ts` 直接送出與補送都逐筆比對事件鍵，區分已收下、已寫入與已更新最新答案
- `src/components/plan/AnswersRefreshOnMount.tsx` 新增只在返回且確認新作答時更新的元件，保留首頁及統計原邏輯
- `src/app/(site)/plan/page.tsx` 目標頁改用本分頁的條件刷新
- `src/app/(site)/mistakes/page.tsx` 錯題管理改用條件刷新，今日複習連結帶入來源
- `src/app/(site)/quiz/page.tsx` 刷題首頁依本分頁寫入結果更新數字
- `src/app/(site)/quiz/review/page.tsx` 統一重做、今日複習與空清單的返回網址
- `src/components/notebook/NotebookList.tsx` 帶入有效篩選、處理原地答題確認與去重、清除已失效的標記重試
- `src/components/quiz/QuestionCard.tsx` 僅最新答案回報成功移出，題幹可接收程式焦點
- `src/components/quiz/ChapterQuizRunner.tsx` 串接確認提示、歷史返回、當輪選項、重測名單、跳題焦點與安全距
- `src/components/notes/DraftGuards.tsx` 捨棄草稿後允許跳題聚焦
- `src/components/ui/overlays.tsx` 面板及對話框關閉時可指定新的焦點，取消維持原行為
- `src/lib/nav-history.ts` 記住建立攔截時的站內來源，避免新分頁沿用複製的紀錄
- `src/lib/quiz-history.ts` 登記離開作答的共用處理
- `src/lib/use-back-link.ts` 結果頁各返回入口共用作答離開流程
- `src/lib/notebook.ts` 限定回程路徑及可保留的篩選
- `src/lib/quiz-resume.ts` v2 快照新增可選的打亂設定並驗型
- `src/lib/quiz-utils.ts` 重測前依已確認作答重算原有錯題
- `scripts/test-quiz-return.ts` 測試直接寫入、補送、返回時序、重測、篩選與站內來源
- `scripts/test-quiz-resume.ts` 驗證快照打亂開關及舊版相容

## 逐項驗收

| 項目 | 原問題 → 修後驗證 |
| --- | --- |
| R7-10／R7-17／R3 P1 移出 | 錯題原地答對、重做或今日複習收到重複、晚到或待補送回覆時可能誤報 → 核對三條路徑。原地題卡等寫入且排除手滑與已移出題。重做、今日複習對照進場時的 currentMistakeIds，僅 ok／clamped 會更新最新答案並可計入。重測再答對不重報。單測涵蓋回覆分類、重測、移出計數，未連正式帳號寫入 |
| 同上，返回刷新 | 交卷回清單讀到舊數字，無條件更新又會增加用量 → 替身提交函式配合實際送出與補送程式，在三條路徑驗證原地、首次、跨帳號、重複、拒收、未知、非本批事件均 0 次，成功多筆合成 1 次，再返回 0 次。先回頁再收到兩筆成功仍 1 次，離線排隊 0 次，補送成功才更新。late 有寫活動紀錄，僅觸發清單更新，不計移出 |
| B07 | 直接進題目，開關知識面板後可前進的紀錄被當成上一頁 → 獨立 Chrome 在示範題以 History API 模擬面板進退。無來源確認離開後到 /chapters/411，有來源紀錄時回到 /quiz。後者只驗網址，模擬紀錄未載入真實清單畫面 |
| B08 | 768 出現兩顆返回、重做遺失篩選 → 四種寬度各只有一顆文字為「返回」的可見連結，390／768 在頂欄，1024／1440 在內容。核對下方回程與頂欄走同一處理，略過攔截。單測確認僅保留合法分頁、科目、錯因及 min=2，忽略 ids、外部網址及非法值。無歷史以 replace 回來源 |
| B10 | 改偏好後續答的字母改變 → 本機 dev-demo 的 v2 快照排列 BADC，偏好與快照相反。開啟打亂時按 A 記原卷 B，關閉時按 A 記原卷 A，題號格均顯示已作答 A。核對結果使用同一排列，不送出示範帳號作答 |
| B23 | 由作答情形跳題後回到舊位置 → Chrome 390／768／1024／1440 取消前後捲動值分別保持 80／93／21／21 px，點第 2 題後皆回到新題位置、焦點在題幹，面板關閉 |
| C06 作答列 | md 以上底部安全距被覆蓋，橫向缺左右留白 → 核對底部在 md 以上保留 0.75rem 加安全距，上下列左右取 1rem 與對應 inset 較大值。四種寬度無整頁橫溢，Chrome 模擬未涵蓋真機瀏海 |

## 檢查與截圖

- `pnpm lint` 0 error，僅 scripts/table-merge.mjs 的 normalizeCell 舊警告。 `npx tsc --noEmit` 通過
- `node scripts/check-ui.mjs` 沒有增加，兩組深色宣告一致。 `node scripts/supabase-usage-audit.mjs --strict` 通過，新增查詢 0。 `git diff --cached --check` 通過
- `node_modules/.pnpm/esbuild*/node_modules/esbuild/bin/esbuild scripts/test-quiz-return.ts --bundle --platform=node --outfile=/private/tmp/f1-return.cjs` 後 `node --test /private/tmp/f1-return.cjs` 9/9
- `node --experimental-strip-types scripts/test-<名稱>.ts` 分別跑 answer-outbox 29/29、audit-2-quiz-safety 13/13、quiz-resume 11/11、quiz-utils 18/18
- `node scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports --shots …` 獨立 Chrome，/dev/quiz?chapter=411，無 console errors 或 exceptions。截圖使用示範題，後續補強的事件鍵比對與重測分類另以單測驗證
- 跳題與安全距共六張 `f1-p2-jump-390-{light,dark}.png`、`f1-p2-jump-768-dark.png`、`f1-p2-jump-1024-light.png`、`f1-p2-jump-1440-{light,dark}.png`
- 結果共六張 `f1-p2-result-390-dark.png`、`f1-p2-result-768-{light,dark}.png`、`f1-p2-result-1024-{light,dark}.png`、`f1-p2-result-1440-light.png`
- 續答 `f1-p2-resume-1440-{light,dark}.png`。無來源與模擬來源 `f1-p2-leave-1024-dark.png`、`f1-p2-source-1024-light.png`

## 3,000 人用量

沒有新查詢定義或新寫入。未離開、未成功寫入、單純切頁、其他分頁廣播、僅改標記都不額外刷新。每一個曾造訪且離開的清單各自合併待更新紀錄，回該清單最多刷新一次，直到下一次離開後又有新作答。上限為符合條件的返回次數。

3,000 人各在寫入後回同一清單一次，最多 3,000 次刷新。依現有每請求快取，/quiz 或 /mistakes 各讀 user_paper_state 與 user_activity，約 6,000 次表查詢。/plan 加 user_plans，約 9,000 次。若每人三頁都曾離開且各返回一次，合計最多 9,000 次刷新、約 21,000 次上述表查詢。此為既有個人資料讀取估算，未含驗證與開發模式。D1 新增讀寫 0，Supabase 新增寫入 0。

## 與規格差異及交接

無規格範圍變更。舊 v2 沒有打亂開關時無法回推當時設定，沿用現有偏好至首次選答，之後鎖定本輪。晚到紀錄與重測只按可確認狀態處理，未新增查詢驗證其他裝置同時改動。沒有需要使用者決定的事項。未改資料庫、未寫 migration、未合併部署。待 A 獨立審查作答寫入回覆分類、條件刷新與返回。

## 文件同步

`node scripts/docs-sync-check.mjs` 及 `--base astra-f1-ai-notes` 共 82 頁，0 項需修正。直接對應的 25 頁皆已更新，返回與跨裝置數字更新一併補支援頁面。以下相對於 docs/網站。

- UI/元件.md　面板關閉後焦點
- UI/元件橫向比較.md　取消與跳題差異
- UI/動態效果.md　解鎖與定位順序
- UI/設計規範.md　安全距與返回斷點
- 作答/不會看答案.md　續答揭曉順序
- 作答/不確定.md　分頁回程
- 作答/作答秒數.md　快照設定與時間
- 作答/刷題設定.md　這輪與下一輪偏好
- 作答/立即對答與交卷後對答.md　字母一致性
- 作答/錯在哪.md　標記與刷新
- 作答/離開與存檔.md　離開及續答
- 同步/只存這台裝置的資料.md　本輪開關與分頁記憶體
- 同步/跨裝置數字更新.md　觸發範圍與估算
- 基本運作/未登入能做什麼.md　訪客來源
- 導覽/返回規則.md　結果頁攔截與回程
- 提示/操作提示與小卡.md　快捷鍵對應
- 提示/操作結果通知.md　已移出條件
- 提示/登入提示.md　訪客無刷新
- 收藏/個人筆記.md　有草稿時跳題
- 收藏/收藏本.md　分頁與科目
- 收藏/收藏題目.md　重做回程
- 目標/國考目標.md　返回進度更新
- 管理/後台改題.md　題卡焦點範圍
- 複習/錯題管理.md　寫入回覆與重測
- 複習/間隔複習.md　今日複習入口差異


## 審查

2026-12-15 A（Opus）：**通過，已合併 main `1f3a2701`，未部署**
- 自跑：`next typegen` 後 `tsc` 通過；quiz-return 9／answer-outbox 29／audit-2-quiz-safety 13／quiz-resume 11／quiz-utils 18、test-ai、test-notes-book 全過；`supabase-usage-audit --strict` 0 新增
- A13：逾時與取消共用一個 AbortController，`finally` 釋放 `pending`、清 timer、移除監聽，通過
- 刷新紅線：`answer-return.ts` 只對「本文件看過、已離開」的清單在確實寫入（ok／clamped／late）後設 dirty，返回時刷新一次；duplicate／unknown／rejected_reset 不觸發，通過
- 移出判定：改用 `appliedIds`（只含 ok／clamped），late 不再算已移出，通過
- R7-01：capture 階段攔截站內連結、確認後重放點擊，頂欄返回的 `router.back` 照常；瀏覽器實體返回鍵不在範圍（沿用作答攔截／beforeunload）
- 已知取捨：`/plan`、`/mistakes` 改用新元件後不再接跨分頁的刷新通知與刷新骨架（首頁、統計維持舊機制），可接受
- A 合併後改一句文案：「答對了（未更新這題的最新紀錄）」→「答對了（這題已有較新的作答紀錄，錯題狀態以最新為準）」
- 待部署後使用者實機：瀏海安全距（iPhone 橫向）
