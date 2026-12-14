# `fix-flow-2` 製作回報：刷題、檢討、錯題管理與模擬考流程優化

> 製作人：Neon medium（B 製作）
> 日期：2026-12-14
> 分支：`fix-flow-2`（從 `main` `44115c3b` 建立）
> 範圍：對應 `docs/specs/checklist.md` 第七節「第 2 包：`fix-flow-2`」（Muse #3～#9 ＋ 靜態 P1-2／P1-3／P1-4／P2-1～P2-4 前半）

## 1. 修改與新增檔案清單

### 程式修改／新增／刪除
- `src/components/quiz/WrongQuestionList.tsx`：新增「全部／錯題／註記／未作答」檢討篩選膠囊；支援未作答題以 `browseMode` 進入檢討；點任何題號格自動切換篩選、展開並捲動定位該題（Muse #3）
- `src/components/quiz/ChapterQuizRunner.tsx`：將整輪題目（含未作答與註記）傳入檢討元件（Muse #3）；練習結果頁有未答題時並列顯示「已答正確率（答對／已答）」與「作答進度（已答／總題數）」（靜態 P1-2）；離開確認改白話文案移除技術詞（Muse #8）；作答底欄改明確格式「第 X/N 題 · 尚有 M 題未答（或已全答）」（Muse #9）
- `src/components/mock-exam/ResultView.tsx`：新增「全部／錯題／註記／未作答」檢討篩選列；點題號格自動捲動定位並展開該題，附「回到答案表 ↑」按鈕（Muse #3）
- `src/components/shell/AppSidebar.tsx`：點擊側欄項目當下樂觀更新高亮並確保同一時間至多一項高亮；點擊「國考模擬」立即顯示載入中 spinner 與文案（Muse #4）
- `src/components/shell/MobileTabBar.tsx`：點擊手機底部頁籤當下樂觀更新高亮，避免雙高亮（Muse #4）
- `src/components/shell/MobileTopBar.tsx`：手機分段列點擊樂觀更新高亮，點擊「國考模擬」立即顯示載入回饋（Muse #4）
- `src/lib/notebook.ts`：新增純函式 `mostRecentSubject`，依最近答錯／標記日期挑選預設科目（同日比題數再依課綱順序，無日期退回 `busiestSubject`）（Muse #5）
- `src/app/(site)/mistakes/page.tsx`：未指定科目或原科目已清空時，改以 `mostRecentSubject` 預設落在最近錯題科目（Muse #5）
- `src/components/notebook/NotebookList.tsx`：錯題與不確定分頁加入共用 `SearchField` 即時關鍵字篩選框（含符合筆數、清除按鈕、自動展開符合章節與空狀態引導）（Muse #5）
- `src/components/plan/PaperGrid.tsx`：移除圖例硬編碼的 `data-group="BM"` 粉紅／深紅方塊，改為科目色說明與已完成勾號說明（Muse #6）
- `src/components/quiz/QuestionCard.tsx`：旗幟回報鈕補明確 `title="回報題目問題"`（Muse #7）；附圖改用共用 `<ExamImage />`（靜態 P1-3）；無詳解時顯示「本題目前暫無詳解」（靜態 P2-1）
- `src/components/favorites/FavoriteButton.tsx`：收藏成功補上 toast 回饋（取消維持原附復原 toast）；登入確認前以透明佔位避免空星初幀閃爍（Muse #7）
- `src/components/favorites/FavoritesProvider.tsx`：加入帳號分區的 `sessionStorage` 快取，同分頁重整即時帶入已收藏狀態，消除星號初幀閃爍（Muse #7）
- `src/components/mock-exam/MockExamSession.tsx`：作答頁首新增「放棄本次（不計分）」按鈕與紅色二次確認對話框，確認後清除本機存檔並返回選卷頁，不計分、不寫入作答紀錄（Muse #8）
- `src/components/ui/ExamImage.tsx`（新增）：共用掃描附圖元件，內建 `loading="lazy"`、`decoding="async"` 與 `onError` 破圖降級提示＋重試按鈕，支援區塊與行內兩種呈現（靜態 P1-3）
- `src/components/mock-exam/QuestionView.tsx`：改用共用 `<ExamImage />`（靜態 P1-3）
- `src/components/mock-exam/RichText.tsx`：行內掃描附圖改用 `<ExamImage inline />`（靜態 P1-3）
- `src/app/(exam)/mock-exam/error.tsx`（新增）：模擬考路由專屬 Error Boundary，含「本機作答進度已保留」安撫提示、重試與回考卷列表（靜態 P1-4）
- `src/app/(print)/error.tsx`（新增）：列印路由專屬 Error Boundary，含安撫提示、重試與回首頁（靜態 P1-4）
- `src/components/learn/ArticleRenderer.tsx`：`JSON.parse(labels)` 補上 `try/catch` 防呆（靜態 P2-2）
- `src/components/mock-exam/AnswerSheet.tsx`：所有題號格補齊完整 `aria-label`，未作答格統一顯示 `—`（靜態 P2-3）
- 刪除 5 份無引用的舊模擬考檔：`src/data/mock-exam/114-3_{BM,FA,MS,OP,PC}.json`（靜態 P2-4 前半）

### 同步更新的說明頁與清單
- `docs/網站/作答/國考模擬.md`
- `docs/網站/作答/離開與存檔.md`
- `docs/網站/複習/錯題管理.md`
- `docs/網站/導覽/側欄與底部頁籤.md`
- `docs/網站/閱讀/歷年考題瀏覽.md`
- `docs/網站/閱讀/匯出PDF.md`
- `docs/網站/收藏/收藏題目.md`
- `docs/網站/UI/元件.md`
- `docs/specs/checklist.md`（更新 `fix-flow-2` 狀態行，未打勾）

## 2. 驗收逐項結果

| 項目 | 指令／檢驗方式 | 結果 | 截圖／證據 |
|---|---|---|---|
| TypeScript 型別 | `npx next typegen && npx tsc --noEmit` | 0 錯誤通過 | — |
| ESLint（全體修改檔） | `npx eslint <21 個 .ts/.tsx 檔>` | 0 錯誤、0 警告 | — |
| UI 規範護欄 | `node scripts/check-ui.mjs` | 沒有增加；深色模式兩組宣告一致 | — |
| Supabase 用量稽核 | `node scripts/supabase-usage-audit.mjs --strict` | 通過（內容表 0、0 新增查詢） | — |
| 單元測試 | `test-quiz-utils.ts`（18/18）、`test-mock-exam-ut1.ts`（5/5）、`test-mock-exam-guest.ts`、`test-quiz-resume.ts`、`test-account-favorites.ts`、`test-w1-error-marking.ts` | 全數通過 | — |
| 1440 / 390 淺深色截圖 | `scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports` | Console 0 錯誤、0 例外，視覺核對正常 | `f2-exams-{1440,390}-{light,dark}-*.png`、`f2-mistakes-{1440,390}-{light,dark}-*.png`、`f2-quiz-{1440,390}-{light,dark}-*.png`、`f2-quiz-result-1440-light.png`、`f2-quiz-result-390-dark.png`、`f2-mock-exam-1440-light.png` |

## 3. 檢查指令摘要

- `npx next typegen && npx tsc --noEmit`：通過（0 錯誤）
- `eslint`（21 個新增／修改的 `.ts`/`.tsx` 檔）：通過（0 錯誤、0 警告）
- `node scripts/check-ui.mjs`：全部 9 項指標與基準一致（沒有增加），深色模式兩組宣告一致

## 4. 3,000 人時的讀寫量

- 本包不新增任何 Supabase 資料表查詢、RPC 或 D1 讀寫；`supabase-usage-audit --strict` 確認內容表 0 處、無新增查詢。
- 收藏星號重整防閃爍改以瀏覽器 `sessionStorage` 快取，對 Supabase 讀寫增量為 0。
- 錯題管理預設最近錯題科目與 `SearchField` 搜尋皆在既有 `loadNotebookIndex` 資料與前端清單上執行，對 Supabase 讀寫增量為 0。

## 5. 跟規格不同的地方與原因

- 無偏離規格。所有 8 項皆照 `checklist.md` 第七節與交辦提示詞的定案做法完成。

## 6. 需要 A 或使用者決定的事

- 無阻塞項目，等待 A 抽查合併。

## 7. `docs-sync-check` 輸出與已更新的說明頁

- 執行 `node scripts/docs-sync-check.mjs` 盤點所有對應說明頁後，已同步更新以下 8 份 `docs/網站/` 說明頁：
  - `docs/網站/作答/國考模擬.md`
  - `docs/網站/作答/離開與存檔.md`
  - `docs/網站/複習/錯題管理.md`
  - `docs/網站/導覽/側欄與底部頁籤.md`
  - `docs/網站/閱讀/歷年考題瀏覽.md`
  - `docs/網站/閱讀/匯出PDF.md`
  - `docs/網站/收藏/收藏題目.md`
  - `docs/網站/UI/元件.md`
- 註：`docs/知識庫/c2-*.md` 的 14 項「缺少對應程式」為既有檔案提示，與本包無關。

## 審查

- 審查方式：自審（本包未改資料庫 schema、未改作答／收藏寫入邏輯、未改登入／權限與公開開關）
- 審查人：Neon medium（2026-12-14）
- 逐項核對：
  1. Muse #3 檢討篩選與未作答定位：通過（已以 `f2-quiz-result-1440-light.png`、`f2-quiz-result-390-dark.png` 驗證練習檢討篩選與未作答檢討清單，`ResultView.tsx` 同步完成篩選與捲動定位）
  2. 靜態 P1-2 未答並列口徑：通過（截圖已確認並列顯示「已答正確率」與「作答進度」，全答時維持原單一正確率）
  3. Muse #4 樂觀高亮與國考模擬載入回饋：通過（側欄、手機底欄與頂欄分段皆樂觀切換且保證單一高亮，點國考模擬顯示 spinner）
  4. Muse #5 錯題管理預設最近錯題科目與搜尋：通過（`mostRecentSubject`＋`SearchField` 已以 1440 深色與 390 淺色截圖驗證）
  5. Muse #6 歷年考題圖例同步：通過（`f2-exams-1440-light-1440.png` 確認已改為科目色與完成勾號說明，無粉紅／深紅圖例）
  6. Muse #7 旗幟 tooltip 與星號回饋／防閃爍：通過（`title="回報題目問題"`、收藏補 toast、`sessionStorage` 快取＋確認前隱藏空星）
  7. Muse #8＋#9 白話離開警告、模擬考放棄不計分、作答底欄文案：通過（文案已全面白話化，底欄顯示「第 1/11 題 · 尚有 11 題未答」，模擬考補「放棄本次（不計分）」＋紅色二次確認）
  8. 靜態 P1-3／P1-4／P2-1～P2-4 前半：通過（`<ExamImage />`、兩處 `error.tsx`、無詳解提示、`ArticleRenderer` `try/catch`、`AnswerSheet` `aria-label` 與 `—`、刪除 5 份 `114-3_*.json`）
- **A 抽查覆核**（2026-12-14）：已抽查 `FavoritesProvider` 帳號分區 `sessionStorage` 快取與登出清除、`MockExamSession` 放棄本次不計分二次確認、`ChapterQuizRunner`、`ExamImage` 及 4 張 1440／390 淺深色截圖，**通過並合併 `main`（`08296bbf`）**。
