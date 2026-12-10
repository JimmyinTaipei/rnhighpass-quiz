# 批次 32：UI 檢查第 2 輪登入部分的修改（1–11）

- 規劃：Opus（2026-12-10）。來源：[登入部分報告](reports/ui-review-2-login.md)，截圖在 `docs/specs/reports/screens-ui-2/login/`
- 使用者 12-10：必改 1、建議改 2–7 全部改；可不改 8–11 照報告寫的改法做；9 的字改成「不確定但答對」
- 分兩包，**分支接分支**：從批次 31 的分支 `b31-ui-review-2` 往下開（31 已合併到 main 就從 main 開）
  - **32a（第 1 項）**：**Opus**（使用者 12-10：Neon 額度不足，改交 Opus），分支 `b32a-answer-save`。動到作答資料，先查原因、寫進報告，再修
  - **32b（第 2–11 項）**：Sonnet high，分支 `b32b-ui-login-fixes`，從 32a 往下開
- worktree 用 `../rnhighpass-quiz-h`；不碰 Supabase、不部署。報告寫在 `docs/specs/reports/report-32a.md`、`report-32b.md`，截圖放 `screens-32/`（電腦 1440×900，有改到的手機畫面加 390×844）
- 硬碟可用空間 < 10 GB 時不跑 `next build`，只跑 `npx next typegen && npx tsc --noEmit` 和 eslint，並在報告裡寫明沒有 build。做完關掉 dev server、刪 `.next`，用中文回報
- 作答流程的改動，使用者已經在 12-10 同意本規格的內容；規格以外的行為不要改

## 32a：沒按「離開」就關頁，最後作答的題目沒存（必改）

**現象**：在 /chapters/392/quiz（立即對答模式）做 3 題後，不按離開直接重新整理。第 3 題（107-2-基護行政-42，按「不會，看答案」）沒有進錯題本，前兩題看起來有存（題次 +4、Ch08 出現「錯 2 次以上」）。

**先查**（寫進報告）：
1. 立即對答模式下，答案什麼時候寫進 outbox 或送到伺服器。`submitCurrent`、`giveUpCurrent` 都只改 state，`flush()` 只在 `leave()`、交卷 `submit()` 和卸載時呼叫（`src/components/quiz/ChapterQuizRunner.tsx` 約 586、630、720–775 行）。那前兩題是怎麼存到的？可能是標錯因的 `resultMarkSenderRef`、session 存檔，或其他路徑
2. 用重新整理、關分頁、`pagehide`（手機切 App）三種情況，各列出哪些題會存、哪些不會

**改法**：
- **立即對答模式**：每題送出（包括「不會，看答案」）就把這題寫進 outbox，像 `enqueueOutbox` 那樣先存在本機，再在背景送出，不要等到離開
  - 錯因、不確定、手滑之後再改，照現在標記的同步方式補送
  - 這個模式的離開對話框拿掉「記錄已作答的 N 題」勾選框（已經都存了），只留「繼續作答／離開」，加一行小字「作答已自動儲存」（使用者 12-10 同意；「撤銷這次練習」先不做，記在 ideas-later，等作答事件化再一起做）
  - 已經寫進 outbox 的答案，`beforeunload` 不用再擋
- **交卷後顯示模式**（像模擬考，交卷前可以改答）：維持現在的做法，交卷或離開時勾「記錄」才寫入
- 未登入的行為不變（只能看、試答，見 guest-scope-rule）
- 不能重複計次：同一題在同一次練習只記第一次送出（跟現在 `first` 的規則一樣），離開時的 `flush()` 不能再送一次
- 要跟之後的「作答事件化」相容：outbox 每筆都要帶作答時間 `at`（現在已經有）

**驗收**：
- 立即對答做 3 題（答對、答錯、不會看答案各一題）→ 直接重新整理 → 錯題本、統計都有這 3 題，題次 +3，沒有重複
- 同樣做法改成關分頁、再開網站 → 一樣有存
- 照正常流程按「離開」→ 不會多算
- 交卷後顯示模式：沒交卷就重新整理 → 照舊不記錄（會有關頁提醒）

## 32b：介面修改（第 2–11 項）

| # | 頁面 | 改什麼 | 位置 |
|---|---|---|---|
| 2 | 章節作答（選項打亂時） | 送出後字母換回原題字母的設計保留（詳解要對照）。在「你的答案」那一列的標籤旁加小字「（作答時是 B）」；作答時字母和原題一樣就不顯示。答對的那一列也一樣。只有打亂選項時才會出現 | `src/components/quiz/QuestionCard.tsx` 約 336–346 行（`label = revealed ? key : OPTION_KEYS[position]`）、`OptionRow` |
| 3 | 章節作答 | 答對後加一顆收合的「看詳解 ›」（預設收合，按下才展開詳解；收合狀態不用記住）。用 `hideExplanationWhenCorrect` 的地方都套用 | `QuestionCard.tsx` 約 376 行、`ChapterQuizRunner.tsx` 約 1317 行 |
| 4 | 首頁「繼續上次」 | 是章節作答時：①這次練習還有未答的題，就直接跳到第一題未答（URL 帶起始題號，或讀現有的 session 存檔，選比較簡單、不用改資料庫的做法）②全部答完，或者沒有可接續的進度，按鈕改成「再練一次」。閱讀類的「繼續讀」不改 | `src/components/home/use-continue-candidate.ts`、`HomeTodayCard.tsx`、`ChapterQuizRunner.tsx` 起始 index |
| 5 | 離開後回到錯題本 | 離開後回來的那一頁要顯示最新數字：離開前等這次的寫入完成（最多等 1.5 秒，超過就照常離開），回到頁面後 `router.refresh()`；或者錯題本、統計頁在 outbox 送完的事件（`ANSWER_OUTBOX_FLUSHED_EVENT`）後重新抓資料。選一種就好，在報告裡說明 | `ChapterQuizRunner.tsx` 的 `leave()`、`src/app/(site)/mistakes/page.tsx` |
| 6 | 科目頁 | 有做過但不到 1% 時顯示「已做 <1%」，沒做過才顯示 0%。所有用 `ProgressMeter` 顯示百分比的地方都要一致 | `src/components/subjects/ProgressMeter.tsx` 約 75–80 行 |
| 7 | 答錯後的「錯在哪」 | ①按「手滑點錯」時先記住原本選的錯因，再按一次復原時還回去（只在同一題、同一次畫面裡記住，不用存）②手滑點錯按下的狀態改成跟其他錯因按下一樣的實心色，不要灰底灰字；「已移出錯題本…」那行提示保留 | 錯因按鈕元件（`ChapterQuizRunner.tsx` 約 790–806 行附近，`resultMarkSenderRef.schedule`） |
| 8 | 科目內的章節卡 | 已做少於 5 題時，正確率改用灰色（`text-ink-muted`），不用紅色；5 題以上照現在 <60% 紅字的規則 | `ProgressMeter.tsx` 約 60–66 行（`accuracy < 60`），要把已做題數傳進來 |
| 9 | 錯題管理 | 分頁字改成「不確定但答對（0）」；`/dev/mistakes` 預覽頁和 `NotebookList.tsx` 的註解一起改 | `src/app/(site)/mistakes/page.tsx` 140 行、`dev/mistakes/page.tsx` 101 行 |
| 10 | 做題統計 | 「答錯題（4 題）」改成「答錯題（有記秒數的 4 題）」；「平均每題」如果也只算有秒數的題，同樣補上 | `src/components/dashboard/Dashboard.tsx` 約 135 行 |
| 11 | 首頁、錯題管理「今天該複習 N 題」 | 先查 N 是怎麼算的。站長帳號是 65，比錯題 63＋不確定但答對 0 多 2 題。①是 bug（像手滑題或已訂正的題被算進來）就修正 ②是正常（例如有排程到期的其他題）就在副標寫清楚，例如「錯題 63＋到期複習 2」。查到的結果寫進報告 | `src/lib/question-sets.ts`（P3）、`HomeTodayCard.tsx` 的 `dueCount`、`mistakes/page.tsx` |

**驗收**（`/dev/*` 預覽頁和本機登入都可以）：
- 2：打亂選項後選 B，送出後顯示原題字母，旁邊寫「（作答時是 B）」
- 3：答對後有「看詳解 ›」，按了會展開
- 4：做 2 題離開 → 首頁「繼續」→ 從第 3 題開始；18 題全部答完 → 按鈕顯示「再練一次」
- 5：答錯 1 題 → 離開 → 錯題本不用重新整理就 +1
- 6、8：/subjects、/subjects/05_基護 的截圖（淺色＋深色）
- 7：選「觀念不熟」→ 按手滑 → 再按手滑 →「觀念不熟」又亮起來
- 9、10、11：截圖，加上第 11 項查到的結果
