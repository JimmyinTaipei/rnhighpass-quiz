# 13b 回報：主站 `/mock-exam` 支援未登入作答＋交卷後引導登入儲存

- **日期**：2026-12-07
- **分支**：`r3-fix-13b`（自 `r3-fix-13a` `95880c9` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

---

## 1. 改了哪些檔

- `src/app/(exam)/mock-exam/(browse)/select/page.tsx`：移除 `!mockSite` 的 `requireUser()`，改以 `getCurrentUser()` 讀取登入狀態（未登入回 `null`）；說明文字依「獨立考場站／主站已登入／主站未登入」三種情境分別顯示對應文案
- `src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx`：移除 `!mockSite` 的 `requireUser()`，改以 `getCurrentUser()` 傳入 `userId={user?.id}`，保留已登入者依 `userId` 區隔存檔並於交卷直接記進帳號的既有行為
- `src/lib/mock-exam/session.ts`：擴充 `loadSession`／`saveSession`／`clearSession` 支援注入 `storage`（方便單測），新增 `GUEST_STORAGE_SCOPE`、`GUEST_ADOPT_MAX_AGE_MS`（24 小時）、`isAdoptableGuestSession`、`isSameSessionSnapshot`、`resolveSessionForUser` 與 `clearMatchingGuestSession`，實作「只承接同卷、已交卷、24 小時內 `guest` 存檔，絕不覆蓋帳號既有進行中或已完成存檔，且讀取本身不改寫 storage（React StrictMode 安全）」；保留 `clearUserMockExamStorage` 帳號隔離邏輯不變
- `src/components/mock-exam/MockExamSession.tsx`：區分 `canSaveToAccount = simplified && Boolean(userId)`，未登入主站作答時存於 `guest` scope、交卷直接進成績頁且不誤打 `submitAnswers`／outbox；使用者點登入回到同卷時透過 `resolveSessionForUser` 承接本卷已交卷 `guest` 存檔、複製至帳號 scope 並經既有 `submitAnswers`／outbox 寫入帳號，成功入帳（含離線恢復 `online` 補送成功）後才以 `clearMatchingGuestSession` 清除對應 `guest` 存檔並顯示已儲存提示
- `src/components/mock-exam/ResultView.tsx`：主站未登入者（傳入 `loginNextPath`）於成績上方顯示一張使用 UI system token 的卡片「登入後可把這次作答與錯題存進你的帳號」並附 `GoogleLoginButton`（`next` 指向 `/mock-exam/<paper>/<group>`）；剛承接並成功入帳時顯示「已將這次模擬考作答儲存到你的帳號，答錯的題目已收進錯題管理」提示條
- `src/components/ui/GoogleLoginButton.tsx`：在按鈕元素加上 `data-next={next || undefined}`（不影響既有登入行為，便於自動化驗收確認回跳參數）
- `scripts/test-mock-exam-guest.ts`（新增）：8 項單元測試驗證 24 小時內時效與邊界、未交卷／超時／異常未來時間拒絕、StrictMode 雙重呼叫冪等、不覆蓋帳號進行中／已完成存檔、只承接同卷、入帳後精準清除對應 `guest` 存檔及 `clearUserMockExamStorage` 隔離
- `docs/specs/reports/13b-mock-exam-guest-result-1440-light.png`（新增）：未登入於主站完成模擬考交卷後之 1440 寬淺色成績頁截圖（含上方登入儲存卡片）

---

## 2. 驗收逐項結果

1. **單元測試（新增＋既有隔離回歸）**：
   - `node --experimental-strip-types scripts/test-mock-exam-guest.ts` → **8 / 8 通過**（涵蓋 24h 邊界、未交卷／超時不承接、未覆蓋帳號進行中／已完成存檔、不同卷隔離、入帳後精準清除該卷 `guest`、`clearUserMockExamStorage` 隔離）。
   - `node --experimental-strip-types scripts/test-account-favorites.ts` → **3 / 3 通過**（`clearUserMockExamStorage` 與 `clearLocalActivityOnLogout` 隔離規則完好）。
   - `node --experimental-strip-types scripts/test-answer-outbox.ts` → **19 / 19 通過**。
   - `node --experimental-strip-types scripts/test-quiz-utils.ts` → **15 / 15 通過**。
   - `node --test scripts/lib/auth-redirects.test.mjs` → **21 / 21 通過**。
2. **本機 port 3200 未登入端到端流程與截圖（`scripts/shot.mjs`，獨立 headless Chrome profile）**：
   - `curl -sI http://localhost:3200/mock-exam/select` → `HTTP/1.1 200 OK`（未登入不再 307 轉址），文案正確顯示「不需要先登入就能直接作答；作答進度暫存在這台裝置，交卷後可登入把成績與錯題存進你的帳號。」
   - `curl -sI http://localhost:3200/mock-exam/115-3/BM` → `HTTP/1.1 200 OK`。
   - Headless Chrome 實際流程：未登入開啟 `/mock-exam/select?paper=115-3` → 點選「基礎醫學」進 `/mock-exam/115-3/BM` → 點「確定」開始作答 → 作答 3 題 → 點「提前交卷」→「確定交卷」進入成績頁：
     - `selectHasGuestCopy`: `true`
     - `loginCardAboveScore`: `true`（登入儲存卡片位於成績卡上方）
     - `loginBtnText`: `"使用 Google 登入"`
     - `loginBtnDataNext`: `"/mock-exam/115-3/BM"`
     - `guestFinished`: `true`（`mock-exam:v1:guest:115-3:BM` 已寫入且 `finishedAt != null`、`guestAnswerCount = 3`）
     - `hasSaveErrorText`: `false`（未登入交卷不誤打 `submitAnswers`，dev server 日誌 0 次 POST）
     - `consoleErrors`: `[]`、`exceptions`: `[]`
   - 截圖：[13b-mock-exam-guest-result-1440-light.png](13b-mock-exam-guest-result-1440-light.png)（已目視確認排版、對比與間距正常）

---

## 3. 靜態檢查

- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `npx tsc --noEmit`：**0 errors**（先執行 `npx next typegen`）
- `node scripts/check-ui.mjs`：**通過**（所有項目未增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（59 處呼叫，白名單外 0 新增查詢）

---

## 4. 3,000 人時的讀寫量

- **Supabase 資料表查詢新增量：0**（`supabase-usage-audit.mjs --strict` 確認 0 新增查詢）。
- **未登入模擬考**：全程讀 Cloudflare 靜態內容與本機 `localStorage`（`guest` scope），交卷不寫入 Supabase；僅進頁時走 `getCurrentUser()` 讀取 Auth session（與首頁／知識頁相同，未登入不碰 DB）。
- **登入後承接補存**：與原先「已登入直接考完交卷」完全相同，每份考卷僅呼叫一次既有 `submitAnswers(rows, "mock")`（`record_answers` RPC，約 1 次寫入／卷），且以 `recordedFlagKey` 與 `clearMatchingGuestSession` 防止重複送出；3,000 人估算與既有模擬考用量同級，無額外放大風險。

---

## 5. 跟規格不同的地方與原因

- 無偏離規格。細節補充：在 `src/components/ui/GoogleLoginButton.tsx` 按鈕上額外加 `data-next={next || undefined}` 屬性，僅供瀏覽器驗收確認 `next` 參數，不改變任何外觀或登入流程。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項。提醒：`src/app/(exam)/mock-exam/layout.tsx` 頁首右上角在主站模式仍顯示「回練習」（連到 `/quiz`，未登入點擊會導回首頁登入提示），若上線後希望未登入考完點右上角改回首頁 `/` 或保持「回練習」，可在後續微調。
