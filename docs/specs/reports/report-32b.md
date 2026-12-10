# 批次 32b 報告：UI 檢查第 2 輪登入部分（第 2–11 項）

- 執行：Sonnet，分支 `b32b-ui-login-fixes`（從 `b32a-answer-save` 往下開）。沒動 Supabase、沒部署
- 檢查：`npx tsc --noEmit`、`eslint src` 通過。硬碟可用不到 10 GB 時開工（4.3 GB），**沒有跑 `next build`**
- 驗證方式：本機 dev server（port 3400，已關、`.next` 已刪）＋無頭 Chrome（`scripts/shot.mjs`），只用 `/dev/*` 預覽頁與 `?demo-progress` 假資料，**沒有用真實登入**。需要真登入才看得到的地方在最後「還沒驗」列出
- 截圖：`screens-32/32b-*.png`（電腦 1440×900；第 2、7 項另有 390×844 手機）

## 各項結果

| # | 做了什麼 | 驗證 |
|---|---|---|
| 2 | 選項打亂、送出後字母換回原題字母時，在「你的答案」「正解」那列補小字「（作答時是 X）」，字母沒變就不顯示。`OptionRow` 新增 `hint`。手機版小字排在標籤下方 | 電腦、手機截圖：選 B 送出後顯示 A，旁邊「作答時是 B」 |
| 3 | 答對且 `hideExplanationWhenCorrect` 時，詳解改成收合的「看詳解 ›」，按了才展開。換題時整張題卡重建，自然回到收合 | 答對後只有按鈕、沒有【考點】；按下去才出現詳解 |
| 4 | 見下方「第 4 項做法」 | 本機驗了進度記錄與 `?q=` 跳題（首頁畫面要登入，沒看到） |
| 5 | 見下方「第 5 項做法」 | **沒驗**（要真登入） |
| 6 | `ProgressMeter`：做過但四捨五入後 0% → 顯示「已做 <1%」，沒做過維持 0%。科目卡、科目頁一致 | `?demo-progress=few` 截圖 |
| 7 | `ErrorMarkBar`：按手滑前先記住原本的錯因，再按一次還回去（只存在畫面裡）；按下的手滑改成和其他錯因一樣的實心藍底白字。做題頁的 `ErrorMarkBar` 加 `key={question.id}`，換題不會帶到別題 | 選「觀念不熟」→ 手滑（觀念不熟熄滅）→ 再按手滑（觀念不熟亮起）；手機版也看過 |
| 8 | 已做少於 5 題時，正確率用 `text-ink-muted`（含科目頁最上面的總覽條） | `?demo-progress=few` 的 Ch01、Ch02「正確率 0%」是灰字 |
| 9 | 分頁改「不確定但答對（N）」；`/dev/mistakes`、`NotebookList.tsx`、`answer-state.ts` 註解一起改 | `/dev/mistakes` 截圖 |
| 10 | 「答對題／答錯題」加「有記秒數的 N 題」，「平均每題」也一樣（它只算有秒數的題，`timedCount`） | `/dev/stats` 截圖：平均每題（有記秒數的 160 題）、答對題（有記秒數的 40 題）、答錯題（有記秒數的 39 題） |
| 11 | 見下方「第 11 項查到的結果」 | 程式面查證；實際 65＝63＋2 的拆法還沒用真帳號看（見下） |

## 第 4 項做法（首頁「繼續上次」）

選「本機記錄進度」，不改資料庫：

- 章節作答每次有題目作答時，把「這次練習已作答的題目 id」累積存進 `quiz:last-chapter:v1`（`recent-quiz.ts` 新增 `doneIds`、`resumeAt`、`complete`）
  - 同一個連結、上次還沒答完 → 跨幾次進出累積（所以離開再進來，進度不會歸零）
  - 全部答完 → `complete`，下一次作答當作重新開始
- 首頁 `useContinueCandidate` 用 `resumeTarget()`：還有未答 → 連結加 `?q=第幾題`；答完 → 原連結，按鈕改「再練一次」。閱讀類「繼續讀」不動
- 章節作答頁（`/chapters/[id]/quiz`）讀 `?q=` 傳給 runner 的新 prop `initialIndex`。只有這個頁面標記 `resumable`；疾病、刷題、單卷頁不記進度（疾病頁題目是隨機排序，續不了）
- `/dev/quiz` 也補了 `?q=` 與 `resumable`，方便本機驗
- 驗證：答 2 題 → 記錄 `resumeAt: 2, done: 2`；開 `?q=3` 顯示「第 3 題」，答完後 `resumeAt: 3, done: 3`；18 題答完 → `complete: true`
- 取捨：記錄是這台瀏覽器的，換裝置不會接續；很久以前沒做完的練習，按「繼續」也會跳到當時的位置

## 第 5 項做法（離開後回到最新數字）

選「事件重抓」：錯題管理（`/mistakes`）與做題統計（`/stats`）都放 `AnswersRefreshOnMount`（首頁、目標頁原本就有）。作答寫入成功時會記 `answers:dirty-at`，頁面載入或收到 `answers:saved` 事件時，如果比上次看到的新就 `router.refresh()` 一次。

- 沒有在 `leave()` 裡等寫入完成：寫入比回到頁面慢也沒關係，成功當下事件會觸發重抓
- 副作用：本次工作階段第一次進這兩頁、而且之前有作答過，會多重抓一次（資料一樣，只是多一次伺服器渲染）

## 第 11 項查到的結果

「今天該複習 N 題」是 `reviewSchedule()` 算出來、今天（含逾期）到期的題，**不只是目前的錯題**：

1. 目前錯題（最近一次答錯、沒標手滑）：隔 1 天到期
2. 不確定但答對：隔 1 天到期
3. 答錯過、之後答對還沒畢業（連對未滿 5 次）：隔 3／7／14／30 天到期。**這些已經不在錯題本裡**
4. 舊錯題（累計錯 ≥ 2）後來標手滑：不在錯題本，但保留排程

所以 65 比 63 多 2，是設計如此（第 3、4 類），**不是 bug**。處理：

- `ReviewItem` 新增 `kind`（`mistake`／`unsure`／`retest`），新增 `describeDueBreakdown()`
- 首頁「今天該複習」副標、錯題管理頂端提示：有不是「錯題」的題時，顯示「錯題 63＋到期複習 2」（有不確定但答對時也列「不確定但答對 N」）；全部都是錯題就維持原本文字
- 站長帳號實際是不是 63＋2（還是其中有不確定、手滑），要登入看首頁才確定，我沒登入看

## 還沒驗（需要真登入）

1. 第 4 項：首頁「繼續上次」實際按鈕（跳第一題未答、答完變「再練一次」）
2. 第 5 項：答錯 1 題 → 離開 → 錯題本不用重新整理就 +1
3. 第 11 項：首頁副標實際顯示的字

## 檔案

`ProgressMeter.tsx`、`ErrorMarkBar.tsx`、`QuestionCard.tsx`、`primitives.tsx`（`OptionRow` hint）、`ChapterQuizRunner.tsx`（`initialIndex`、進度記錄、`ErrorMarkBar key`）、`recent-quiz.ts`、`use-continue-candidate.ts`、`HomeTodayCard.tsx`、`HomeLoggedIn.tsx`、`spaced-review.ts`、`mistakes/page.tsx`、`stats/page.tsx`、`chapters/[chapterId]/quiz/page.tsx`、`dev/quiz/page.tsx`、`dev/mistakes/page.tsx`、`NotebookList.tsx`、`Dashboard.tsx`、`answer-state.ts`、`quiz-index.ts`（`?demo-progress=few`，只在 dev）

## Opus 登入驗證（2026-12-10，本機 3000＋站長帳號真實資料）

截圖在 `screens-32/verify/`。三項 32b 和 32a 都驗過了：

| 項目 | 結果 |
|---|---|
| 32a 不按離開直接重新整理 | ✅ 答 2 題（不會看答案、答對）後直接重新整理：題次 67 → 69，outbox 清空，沒有重複 |
| #4 繼續上次 | ✅ 首頁「繼續上次：基護 Ch08」連到 `/chapters/392/quiz?q=3`，進去是第 3 題 |
| #5 離開後錯題本 | ✅ 從錯題本進作答、答錯 1 題、離開 → 回到錯題本後**不用重新整理**就從 63 變 64，不過 dev 模式下等了約 5–9 秒；正式站應該比較快，部署後再看一次 |
| #11 站長帳號 65 題 | 副標「錯題 62＋到期複習 3」。**小問題**：錯題本分頁寫「錯題（63）」，副標卻寫「錯題 62」，差的 1 題是今天剛答錯、明天才到期的題。建議副標改成「到期錯題 62＋到期複習 3」 |
| #2、#3 真實資料 | ✅ 打亂後答對顯示「（作答時是 B）」；答對後有「看詳解 ›」 |
| 離開對話框 | ✅ 只有「作答已自動儲存」＋繼續作答／離開 |

寫進站長帳號的紀錄：108-2-基護行政-23（不會看答案）、112-2-基護行政-46（答對）、107-2-基護行政-42（不會看答案）
