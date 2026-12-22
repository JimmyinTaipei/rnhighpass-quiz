# 105b 歷年考題、整卷練習與作答提示

12-22 Astra，分支 `astra-exams-105b`，基底 `a86effe8`。依 `git show e972cd1a:docs/specs/交辦提示詞.md` 第 105 節第一批指定項目執行。待 Neon／A 審核。

## 操作驗收

12-21 先存基準圖，12-22 同一工作樹續作。Node 22.19.0，`pnpm dev -p 3500`，以 `scripts/shot.mjs` 的 runShots 搭配 `--base http://localhost:3500 --out docs/specs/reports`。獨立 headless Chrome，390×844 用觸控模擬，1440×900 用滑鼠、鍵盤。每次重設裝置偏好，有未交卷答案的情境使用獨立瀏覽器。登入由本機唯讀服務提供假帳號與 1 筆已答紀錄。

1. 從 `/exams` 實點 115-3 基護與行政。總覽保留 27 梯次、135 卷與調整範圍。進入 `/exams/115-3/FA` 後，「不計入作答紀錄」與答案開關同列。以兩元素的矩形邊界相減，兩種寬度均相隔 8 CSS px。沿用手機「答案」短標及「直接顯示答案」無障礙名稱。[點開顯示答案](astra-105b-answer-390-after.png) 後網址帶 reveal=1。作答頁未出現瀏覽提示。
2. 「寫整卷」有兩個選項。訪客整卷練習保留登入後返回路徑，模擬會員顯示「會從第 1 題整卷重寫，作答照常記錄」。實點[整卷練習](astra-105b-practice-390-after.png)進入 `/quiz/paper/115-3/FA?all=1`，頁面標題及作答列均使用新名稱。訪客實點[仿真國考](astra-105b-simulation-390-after.png)進入 `/mock-exam/115-3/FA`，確認 50 題、60 分鐘，停在應試說明。Chrome 無障礙樹的連結名稱含「整卷練習 登入後可用」和「仿真國考」及規則。Tab 從前者走到後者，Shift+Tab 走回，[Esc 關閉後回到寫整卷](astra-105b-keyboard-1440-after.png)。
3. 訪客在 `/chapters/390/quiz` 打開作答設定，末行無句號。實點[計時與選項打亂](astra-105b-toggle-390-after.png)，裝置偏好 timer 從 true 改為 false，shuffleOptions 從 false 改為 true。[查看操作說明](astra-105b-help-390-after.png)可開快捷鍵表。整卷練習帶入開啟計時和打亂的偏好，仍無計時或打亂開關，顯示原卷順序。保留整卷固定順序提示。
4. 一般刷題第 1 題選 A 後保留「已開始作答，切換前會先確認」。[按立即顯示](astra-105b-confirm-390-after.png)先警告不可逆，確認後[揭曉並鎖定本輪](astra-105b-fixed-390-after.png)，兩個答案模式按鈕的 disabled 均為 true。另開一輪答第 1 題，瀏覽作答情形顯示已答 1 題、未答 61 題和粉紅色說明，沒有附加跳題句。[實點第 3 題](astra-105b-jump-390-after.png)後面板關閉，跳題欄報讀第 3/62 題、尚有 61 題未答。沒有新增首次提示，作答列既有提示未改。

## 前後對照

| 情境 | 390×844 | 1440×900 |
|---|---|---|
| 考卷總覽 | [前](astra-105b-grid-390-before.png)／[後](astra-105b-grid-390-after.png) | [前](astra-105b-grid-1440-before.png)／[後](astra-105b-grid-1440-after.png) |
| 瀏覽單卷 | [前](astra-105b-browse-390-before.png)／[後](astra-105b-browse-390-after.png) | [前](astra-105b-browse-1440-before.png)／[後](astra-105b-browse-1440-after.png) |
| 訪客寫整卷 | [前](astra-105b-guest-390-before.png)／[後](astra-105b-guest-390-after.png) | [前](astra-105b-guest-1440-before.png)／[後](astra-105b-guest-1440-after.png) |
| 已有紀錄寫整卷 | [前](astra-105b-choice-390-before.png)／[後](astra-105b-choice-390-after.png) | [前](astra-105b-choice-1440-before.png)／[後](astra-105b-choice-1440-after.png) |
| 一般刷題設定 | [前](astra-105b-settings-390-before.png)／[後](astra-105b-settings-390-after.png) | [前](astra-105b-settings-1440-before.png)／[後](astra-105b-settings-1440-after.png) |
| 整卷練習設定 | [前](astra-105b-full-390-before.png)／[後](astra-105b-full-390-after.png) | [前](astra-105b-full-1440-before.png)／[後](astra-105b-full-1440-after.png) |
| 瀏覽作答情形 | [前](astra-105b-progress-390-before.png)／[後](astra-105b-progress-390-after.png) | [前](astra-105b-progress-1440-before.png)／[後](astra-105b-progress-1440-after.png) |
| 已答一題的設定 | [前](astra-105b-locked-390-before.png)／[後](astra-105b-locked-390-after.png) | [前](astra-105b-locked-1440-before.png)／[後](astra-105b-locked-1440-after.png) |
| 整卷練習設定・深色 | [前](astra-105b-dark-390-before.png)／[後](astra-105b-dark-390-after.png) | — |

同尺寸淺色圖以面板上下白底邊界量高，裝置像素比為 1。390 寬的一般刷題設定 406 → 364 px，整卷練習設定 352 → 309 px，已有紀錄的寫整卷選單 288 → 248 px。1440 寬同一選單 326 → 286 px。26 張修改後畫面皆無頁面水平溢位。部分開發版截圖左下角有 Next.js 標記。

## 測試與影響

- `node --test --test-concurrency=1` 執行 scripts 下的 test-chapter-reading、test-chapter-reading-access、test-chapter-reading-r4、r6、r7、test-chapter-answers、test-reader-entry、test-notes-targets、test-paper-practice 共 113 項通過。其中 2 項新增測試覆蓋訪客登入返回、重寫提醒、仿真入口、頁面標題、原題序、計時與打亂限制。同一份 50 題的卷，模擬已答 1 題，整卷傳給作答頁 50 題，只做未答傳 49 題。
- `node --experimental-strip-types scripts/test-<名稱>.ts` 的 quiz-utils 18、audit-2-quiz-safety 13、mock-exam-ut1 5、mock-exam-guest 15、ut2 5 項通過。quiz-resume 直接執行遇到既有 search-meta.json 缺 JSON 匯入屬性，透過 Node 的 --import 預載 registerHooks，在 load 階段僅對 .json 補 importAttributes.type 為 json，12 項通過。quiz-return 依檔頭以專案 esbuild 打包後 `node --test`，11 項通過。以上合計 192 項。
- `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict` 與 `node scripts/docs-sync-check.mjs --base main` 均退出 0。Lint 既有 13 個警告，UI 無增加，深色兩組宣告一致，無新增未分類查詢。文件共 85 頁，既有 c3-30-gemini、c3-community-gemini、c3-gemini-技能缺對應程式。更新下列五頁，其餘連動說明核對後不需改動，支援範圍未變。
- 3,000 人使用這次調整，新增 Supabase 讀取 0、寫入 0，新增 D1 讀取 0、寫入 0。原有會員作答、裝置偏好與留言計數流程照舊。本機假帳號服務只收到 GET，沒有向正式帳號寫入，沒有交卷。
- 本機 D1 缺 comments 表，getCommentCounts 回 500，與 105a 相同。未驗證留言數、真機、正式登入、送卷及跨裝置同步。未做 migration，未修改資料、閱卷或保存行為。無規格偏離或使用者待決事項。請 Neon／A 抽查兩種入口及作答後限制。

## 變更檔案

- `src/components/exams/ExamsGridView.tsx`　移除總覽副標。
- `src/app/(site)/exams/[paper]/[group]/page.tsx`　利用 ViewControls 既有 trailing 位置排列瀏覽提示。
- `src/components/plan/PaperAttemptDialog.tsx`　整卷練習改名，去除常駐解說。
- `src/app/(site)/quiz/paper/[paper]/[group]/page.tsx`　同步整卷分支的 metadata 與作答標題。
- `src/components/quiz/ChapterQuizRunner.tsx`　設定列說明改為可省略，保留必要提醒並縮短作答情形文字。
- `src/lib/plans.ts`　更新整卷網址註解。
- `scripts/test-paper-practice.mjs`　以隔離資料測試真實選單與整卷頁。
- `docs/網站/閱讀/歷年考題瀏覽.md`　更新入口、瀏覽提示與分流。
- `docs/網站/作答/作答秒數.md`　更新計時名稱與整卷例外。
- `docs/網站/作答/立即對答與交卷後對答.md`　補設定與跳題行為。
- `docs/網站/基本運作/未登入能做什麼.md`　同步訪客整卷入口名稱。
- `docs/網站/目標/國考目標.md`　同步共用選單名稱。
- `docs/specs/checklist.md`　記錄 105a 已併入及 105b 待審。
- `docs/specs/reports/report-astra-105b.md`　本報告逐項連結 17 張基準圖及 26 張驗收圖。
- `docs/specs/reports/report-batch-105.md`　彙整兩包順序、驗收與風險。
