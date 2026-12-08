# 批次 9 總回報（9a、9b、9c）

- Worktree：`../rnhighpass-quiz-d`
- 分支鏈：`main`（`0941a80`）→ `r1-fix-9a`（`242377b`，9a）→ `r1-fix-9b`（`ff471ac`，9b）→ `r1-fix-9c`（`8795e72`，9c，目前所在分支）
- 狀態：已完成並全部通過 `pnpm lint`（0 errors、1 既有 warning）、`npx tsc --noEmit`（0 errors）、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`（總計 59 處、0 新增查詢）、`scripts/test-answer-outbox.ts`（19/19）與 `scripts/test-account-favorites.ts`（3/3）；已停止本機 dev server 並刪除 `.next`，等待審核，未合併、未部署。

---

## 9a：作答不丟、不重複（`r1-fix-9a`，R1 C-1、C-2 跨分頁鎖）

- **改了什麼**：
  - `src/lib/answer-outbox.ts`：`writeOutbox` 回傳是否寫入成功、`enqueueOutbox` 改回傳 `{ written, entries }`，並新增 `"failed"` 狀態與未存到提示文案；`flushOutbox` 在保留原本單分頁 `inFlightBrowserFlushes` 去重的前提下，新增跨分頁鎖（優先 `navigator.locks.request("answers-outbox:<uid>", …)`，拿到鎖後才讀 outbox；不支援或受限拋錯時退回 30 秒 `localStorage` 短鎖 `answers:outbox:lock:v1:<uid>`，含批次續約與 owner 驗證釋放）。
  - `src/components/quiz/QuestionCard.tsx`（及 6 處有登入的 SSR 頁面／透傳鏈：`chapters/[chapterId]` → `TopicSection`、`exams/[paper]/[group]`、`diseases/[tag]`、`favorites`／`mistakes` → `NotebookList`、`ArticleView` → `ArticleRenderer` → `ScopedQuestionBlock` → `QuestionList`）：由伺服器傳入 `userId`（`viewer.userId` 僅當備援）；`enqueueOutbox` 回傳 `written: false` 時顯示「這次作答沒有存到，請再試一次」＋「再試一次」按鈕，不再假報已暫存；補送成功時透過 `answers:outbox-flushed` 自動消除暫存提示。`ChapterQuizRunner`、`MockExamSession`、`ResultView` 同步支援 `failed` 狀態。
  - `scripts/test-answer-outbox.ts`：擴充至 19 項測試，覆蓋無 `uid`／storage 不可用／寫入拋錯回傳 `written: false`、`navigator.locks` 與 `localStorage` 短鎖雙 flush 只送一次、30 秒短鎖過期可重拿與舊分頁不誤刪新鎖。
- **驗收**：
  - `node --experimental-strip-types scripts/test-answer-outbox.ts`：19/19 通過。
  - 本機 `pnpm dev -p 3200` 以獨立無頭 Chrome 開啟雙分頁至 `/exams/114-3/FA`（CDP 攔截 `/api/me` 與 Server Action，不寫正式 Supabase）：確認 `localStorage` 寫入失敗時顯示未存到文案＋重試鈕且不顯示已暫存；離線作答進 outbox 後，雙分頁同時觸發 `online` 時 Chrome 原生 `navigator.locks` 生效，`submitAnswers`（對應 `record_answers`）總計只呼叫 **1 次**，outbox 清空。
  - 詳見 [report-9a.md](report-9a.md)。
- **跟規格不同處（含「之後再做」）**：
  - **之後再做（依規格延後）**：交卷前 write-ahead（交卷途中關分頁防丟單）本次不做，留待後續批次。
  - 雙分頁實測未直接寫入正式 Supabase，改以 CDP 攔截 Server Action 驗證真實瀏覽器雙分頁鎖行為。
  - 因 `QuestionCard` 作答後選項列會鎖定，未存到文案採用「這次作答沒有存到，請再試一次」並同列附上可點擊的「再試一次」按鈕。
- **需要決定的事**：
  - 如需驗證真實 Supabase `record_answers` 寫入次數，請使用者在本機用測試 Google 帳號開雙分頁切離線作答再恢復連線複驗一次；另由後續排程決定 write-ahead 何時處理。

---

## 9b：刪除紀錄、換帳號、收藏同步（`r1-fix-9b`，R1 B-1、B-2、C-5）

- **改了什麼**：
  - **B-1**：`src/lib/mock-exam/session.ts` 新增 `clearUserMockExamStorage(userId)`；`DeleteMyData`（由 `privacy/page.tsx` 傳入 SSR `userId`）刪除成功後立刻執行 `clearOutbox(uid)`、`clearUserMockExamStorage(uid)`（清 `mock-exam:v1:<uid>:*` 與 `mock-exam:recorded:<uid>:*`），並呼叫 `favorites?.refresh()` 與 `viewer.refresh()` 清空畫面收藏狀態。
  - **B-2**：`FavoritesProvider` 改為跟隨 `useViewer().userId` 變動（登出立即在同一次 render 清空且 0 查詢、換帳號先清空再重抓新帳號、防舊請求競態），並暴露 `refresh()`；新增 `src/lib/logout-cleanup.ts`、`clearRecentQuizzes()`、`clearReadingPositions()`，於 `LogoutButton` 登出時清除 `quiz:last-chapter:v1`、`quiz:last-paper:v1`、`reading:position`、`search:recent:v1`、實際做題設定鍵 `practice:last:v1`（及規格名 `practice:setup:v1`）、`sessionStorage` 實際返回鍵 `search:return:v2`（及規格名 `search:return:v1`），並保留 `answers:outbox:v1:<userId>`、`mock-exam:*:<userId>:*`、`prefs:v1`、`theme`、`login_hints:v1`、各式 `dismissed` 提示與 `guest-plan:*`；`SearchApp` 監聽清除事件立即清空畫面最近搜尋。
  - **C-5**：新增 `src/lib/knowledge-favorites.ts` 與 `src/components/notebook/FavoritesQuestionSection.tsx`，改造 `NotebookList`、`KnowledgeFavoriteList`、`TableFavoriteList` 與 `/favorites/page.tsx`：取消題目或知識頁收藏時透過 `useFavorites()` 用戶端即時過濾清單與 `SubjectPicker` 各科小計（維持 `setFavorite`／`setKnowledgeFavorite` 不呼叫 `refresh()`）；知識頁找不到對應文章或段落時顯示「這段內容已移除，可取消收藏」＋取消收藏星號，確保頁籤數字與清單筆數一致。
  - `scripts/test-account-favorites.ts`：新增 3 項測試覆蓋 B-1、B-2、C-5。
- **驗收**：
  - `node --experimental-strip-types scripts/test-account-favorites.ts`：3/3 通過；`scripts/test-answer-outbox.ts`：19/19 通過。
  - 獨立無頭 Chrome 雙帳號實測：帳號 A 在 `/learn/heart-failure` 收藏 → 點「登出」（未重整頁面）星號立刻變回未收藏、6 項個人活動鍵全清、保留鍵全留、0 次額外 `listFavoriteIds` → 帳號 B 登入開 `/`、`/search`、`/learn/heart-failure` 確認看不到 A 的收藏、閱讀位置、最近章節與最近搜尋，且正確載入 B 自己的段落收藏。
  - 1440 寬淺色截圖（0 console error、0 exception）：`9b-favorites-questions-light-1440.png`、`9b-favorites-knowledge-light-1440.png`、`9b-favorites-tables-light-1440.png`。
  - 詳見 [report-9b.md](report-9b.md)。
- **跟規格不同處**：
  - 實作盤點發現做題設定實際 key 為 `practice:last:v1`（非 `practice:setup:v1`）、搜尋返回 `sessionStorage` 實際 key 為 `search:return:v2`（非 `search:return:v1`）；登出清場已同時移除實際鍵與規格鍵名，確保無遺漏。
  - 無自動化測試用雙 Google 帳密，真實 Google OAuth 兩帳號與 `/privacy` 刪資料後重整、`/favorites` 即時移除請於本機複驗。
- **需要決定的事**：
  - 請使用者在本機用兩個測試 Google 帳號照 R1 報告 B-2 步驟複驗「A 收藏→登出→B 登入」、「刪除紀錄後重整不補寫」與「`/favorites` 取消收藏即時消失＋小計變動」。

---

## 9c：隱私頁文案更新（`r1-fix-9c`，R1 B-3）

- **改了什麼**：
  - 只改 `src/app/(site)/privacy/page.tsx`：「我們收集什麼」補入登入後最近瀏覽的知識頁（對應 `user_last_visit`）並修正未登入考試目標同步說法；「存在這台裝置的資料」移除「不會上傳」並說明作答暫存補送、未登入進行中目標同步、登出清場，補入做題設定與已封存國考目標目前不同步；新增「Cookie」與「資料存放在哪裡」（Supabase、Cloudflare 與 30 天備份留存）；「刪除資料」補上不刪 Google 登入帳號本體，並連往 `src/lib/report-fields.ts` 的 `GOOGLE_FORM_URL`。
- **驗收**：
  - 1440 寬淺色全頁截圖：`9c-privacy-light-1440.png`（0 console error、0 exception）。
  - 全部靜態檢查通過（`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`）。
  - 每一句改動對照已完整列於 [report-9c.md](report-9c.md) 第 2 節。
- **跟規格不同處**：
  - 順手微調「怎麼使用」第 1、3 點以消除與「最近瀏覽的知識頁」及「資料存放在哪裡」之前後矛盾；內文維持學生看得懂的白話與全形標點，不暴露內部資料表與鍵名。
- **需要決定的事**：
  - 請使用者確認 [report-9c.md](report-9c.md) 第 2 節列出的每一句文案改動是否符合預期。
