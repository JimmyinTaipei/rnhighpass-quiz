# 9b 回報：刪除紀錄、換帳號、收藏同步（R1 B-1、B-2、C-5）

- **分支**：`r1-fix-9b`（自 `r1-fix-9a` `242377b` 開出）
- **對應問題**：`docs/specs/reports/report-R1-2026-12-07.md` B-1、B-2、C-5
- **日期**：2026-12-07

## 1. 改了哪些檔

- `src/lib/mock-exam/session.ts`：新增 `clearUserMockExamStorage(userId, storage?)`，清除指定帳號的 `mock-exam:v1:<userId>:*` 與 `mock-exam:recorded:<userId>:*`，不動他帳號、前綴相近帳號與考場站無帳號前綴存檔。
- `src/components/ui/DeleteMyData.tsx`：新增選用 prop `userId`（退回 `viewer.userId`）；刪除成功後立刻執行 `clearOutbox(uid)`、`clearUserMockExamStorage(uid)`，並同步呼叫 `favorites?.refresh()` 與 `viewer.refresh()` 清空畫面收藏狀態。
- `src/app/(site)/privacy/page.tsx`：將 SSR 已查詢的 `user.id` 傳給 `<DeleteMyData userId={user.id} />`（文字內容留到 9c 修改）。
- `src/components/favorites/FavoritesProvider.tsx`：改為追蹤 `useViewer()` 的 `viewer.userId`（登出立即清空且不發查詢、換帳號在同一次 render 先清空舊星號再重抓新帳號收藏、防舊請求競態回寫），並提供 `refresh()` 給 `DeleteMyData` 使用；保留 `setFavorite`／`setKnowledgeFavorite` 不呼叫 `refresh()`。
- `src/lib/recent-quiz.ts`：新增 `clearRecentQuizzes()`，移除 `quiz:last-chapter:v1`、`quiz:last-paper:v1` 並通知 `useSyncExternalStore` 訂閱元件。
- `src/lib/reading-position.ts`：新增 `clearReadingPositions()`，移除 `reading:position` 並通知 `useSyncExternalStore` 訂閱元件。
- `src/lib/logout-cleanup.ts`：新增 `clearLocalActivityOnLogout()` 與 `LOCAL_ACTIVITY_CLEARED_EVENT`，登出時清除未按 `userId` 區隔的個人活動暫存（`quiz:last-chapter:v1`、`quiz:last-paper:v1`、`reading:position`、`search:recent:v1`、實際做題設定鍵 `practice:last:v1` 及規格名 `practice:setup:v1`、`sessionStorage` 實際返回鍵 `search:return:v2` 及規格名 `search:return:v1`），刻意保留 `answers:outbox:v1:<userId>`、`mock-exam:*:<userId>:*`、`prefs:v1`、`theme`、`login_hints:v1`、各種 `dismissed` 提示與 `guest-plan:*`。
- `src/components/ui/LogoutButton.tsx`：登出後呼叫 `clearLocalActivityOnLogout()`、`await viewer.refresh()` 與 `router.refresh()`，確保畫面收藏星號與本機活動紀錄立刻清空。
- `src/components/search/SearchApp.tsx`：監聽 `LOCAL_ACTIVITY_CLEARED_EVENT`，若使用者停在搜尋頁點擊登出，最近搜尋詞立即從畫面清除。
- `src/lib/knowledge-favorites.ts`：抽出 `groupKnowledgeFavoritesWithLookup()` 與 `countGroupedKnowledgeFavorites()`，保留已移除整頁與已移除段落，不再靜默丟棄，確保頁籤數字與清單筆數 1:1 一致。
- `src/components/notebook/KnowledgeFavoriteList.tsx`：改為 client 元件並以 `useFavorites()` 即時過濾取消收藏項目；找不到對應文章或段落時比照 `TableFavoriteList` 顯示「這段內容已移除，可取消收藏」與取消收藏星號；全部取消時切回空狀態。
- `src/components/notebook/NotebookList.tsx`：`source === "favorites"` 時以 `useFavorites()` 即時過濾取消收藏的題目，同步更新章節題數、本科總題數與選取數量；本科歸零時顯示空狀態（`/mistakes` 錯題管理不受影響）。
- `src/components/notebook/FavoritesQuestionSection.tsx`：新增收藏本「題目」分頁 client 外層，依 `useFavorites()` 與 SSR 提供的 `questionIdsBySubject` 即時重算 `SubjectPicker` 各科小計；全部科目歸零時切換為無收藏空狀態。
- `src/components/notebook/TableFavoriteList.tsx`：補上選用 prop `syncWithFavorites`（預設 `true`），供開發預覽頁停用即時過濾。
- `src/app/(site)/favorites/page.tsx`：改用 `groupKnowledgeFavoritesWithLookup()` 並將 `missing` 傳給 `KnowledgeFavoriteList`；「題目」分頁改掛 `FavoritesQuestionSection` 並組裝 `questionIdsBySubject`。
- `src/app/(site)/dev/favorites/page.tsx`：範例收藏頁對三個清單傳入 `syncWithFavorites={false}`，避免開發者登入時範例假資料被過濾掉。
- `scripts/test-account-favorites.ts`：新增 9b 單元測試（B-1 模擬考清除、B-2 登出清場與保留鍵檢查、C-5 知識頁已移除內容與筆數一致驗證）。
- `docs/specs/reports/9b-favorites-questions-light-1440.png`、`9b-favorites-knowledge-light-1440.png`、`9b-favorites-tables-light-1440.png`：1440 寬淺色截圖。
- `docs/specs/reports/report-9b.md`：本回報文件。

## 2. 驗收逐項結果

### 2.1 單元測試
- 指令：`node --experimental-strip-types scripts/test-account-favorites.ts` → **3/3 通過**
  - `clearUserMockExamStorage` 只刪 `user-a` 的 3 筆模擬考鍵，完整保留 `user-b`、`user-ab`、無帳號前綴考場站存檔與 `prefs:v1`。
  - `clearLocalActivityOnLogout` 清除全部指定個人活動鍵（含實際鍵 `practice:last:v1`、`search:return:v2`），完整保留 `answers:outbox:v1:user-a`、`mock-exam:*:user-a:*`、`prefs:v1`、`login_hints:v1`、`home:first-visit-dismissed:v1`、`quiz:tip-dismissed:v1`、`plan:ended-prompt:v1`、`kb:basics-mode`、`guest-plan:*` 與 `sessionStorage` 側欄釘選。
  - `groupKnowledgeFavoritesWithLookup` 正確保留已移除文章與已移除段落，且 `countGroupedKnowledgeFavorites(grouped) === 7 === rows.length`（頁籤與清單筆數完全一致）。
- 指令：`node --experimental-strip-types scripts/test-answer-outbox.ts` → **19/19 通過**。

### 2.2 本機雙帳號流程實測（`pnpm dev -p 3200`，獨立 headless Chrome + CDP 攔截）
- 以獨立無頭 Chrome profile 走訪 `http://localhost:3200`（攔截 `/api/me` 與 Server Action，不對正式 Supabase 寫入）：
  1. **帳號 A 登入開 `/learn/heart-failure`**：頁首星號為已收藏（`aria-pressed="true"`），同時寫入 A 的 `quiz:last-chapter:v1`、`quiz:last-paper:v1`、`reading:position`、`search:recent:v1`、`practice:last:v1`、`search:return:v2`，以及分帳號 `answers:outbox:v1:test-user-a`、`mock-exam:v1:test-user-a:114-3:FA` 與裝置偏好 `prefs:v1`、`login_hints:v1`、`dismissed` 鍵。
  2. **點「登出」（未重新整理頁面）**：
     - 畫面星號立刻變回未收藏（`aria-pressed="false"`），且登出過程觸發 **0 次** 額外 `listFavoriteIds`。
     - 6 項個人活動暫存全部清空（`null`）；A 的 `outbox`、`mock-exam`、裝置偏好與提示鍵全部保留（`true`）。
  3. **帳號 B 登入**：
     - `/`：顯示 `測試帳號 B`、重新抓取 B 的收藏（`favCallsForB: 1`），畫面看不到 A 的閱讀位置或最近章節（`leaksAccountAReading: false`、`leaksAccountAChapter: false`）。
     - `/search`：顯示 `測試帳號 B`，看不到 A 的最近搜尋（`leaksAccountASearch: false`）。
     - `/learn/heart-failure`：看不到 A 的整頁收藏星號（`pageStarPressed: "false"`），並正確載入 B 自己的段落收藏星號（`summarySectionStarPressed: "true"`）。
- **註**：因無兩組自動化測試用 Google 帳密且不接使用者 Chrome profile，完整真實 Google OAuth 兩帳號流程＋`/privacy` 刪除紀錄＋`/favorites` 真實點星號移除仍需使用者本機用兩個測試 Google 帳號複驗（見第 6 節）。

### 2.3 1440 寬淺色截圖
- 指令：`node scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports --theme light --width 1440 --urls "9b-favorites-questions=/dev/favorites?tab=questions,9b-favorites-knowledge=/dev/favorites?tab=knowledge,9b-favorites-tables=/dev/favorites?tab=tables"`
- 結果：`consoleErrors: []`、`exceptions: []`，三張皆已目視確認版面正常無跑版：
  - `9b-favorites-questions-light-1440.png`
  - `9b-favorites-knowledge-light-1440.png`
  - `9b-favorites-tables-light-1440.png`

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx next typegen && npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（無任何項目超出基準；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增查詢、內容表 0 處）。

## 4. 3,000 人時的讀寫量

- **未登入訪客（降低查詢量）**：原本 `FavoritesProvider` 掛載時不論登入與否都呼叫一次 `listFavoriteIds()`（進 Server Action 查 `auth.getUser()`）；改為跟隨 `viewer.userId` 後，未登入或剛登出時 **0 次** `listFavoriteIds()` 查詢。
- **已登入使用者**：進站載入仍只呼叫 1 次 `listFavoriteIds()`；只有在換帳號或按下「刪除我的所有紀錄」時才重抓 1 次。
- **收藏本取消收藏（C-5）**：維持 `setFavorite`／`setKnowledgeFavorite` 不呼叫 `refresh()`，只透過 `useFavorites()` 用戶端過濾，按星號時 **0 新增 RSC 重抓與 0 新增資料庫查詢**。

## 5. 跟規格不同的地方與原因

1. **兩個本機儲存鍵實際名稱與 R1 報告／規格寫法不同**：實際程式碼裡刷題設定鍵是 `practice:last:v1`（`PracticeSetup.tsx:44`，非 `practice:setup:v1`），搜尋返回 `sessionStorage` 鍵是 `search:return:v2`（`SearchApp.tsx:34`，非 `search:return:v1`）。`clearLocalActivityOnLogout()` 已同時清除實際鍵與規格所寫舊鍵名，確保不漏清。
2. **完整真實 Google OAuth 兩帳號與 `/favorites`／`/privacy` 端對端測試**：因依規則不接使用者 Chrome profile 且無兩組測試 Google 帳密，改以單元測試＋獨立無頭 Chrome CDP 模擬雙帳號驗證核心流程，並以 `/dev/favorites` 取得 1440 寬淺色截圖；真實帳號端對端請於本機複驗。

## 6. 需要 Opus 或使用者決定的事

1. 請使用者在本機（`pnpm dev -p 3200`）用兩個測試 Google 帳號實際複驗一次：
   - A 帳號在知識頁與題目收藏、開過章節、搜尋過關鍵字 → 點「登出」確認星號立刻清空 → B 帳號登入確認看不到 A 的收藏、首頁繼續閱讀／測驗與最近搜尋。
   - 測試帳號離線作答一題進 outbox → 連回網路後到 `/privacy` 執行「刪除我的所有紀錄」→ 重新整理確認不會把剛刪的作答補寫回 Supabase。
   - 在 `/favorites` 的「題目」與「知識頁」分頁取消收藏，確認清單項目立刻消失且科目小計與頁籤數字同步變動。
