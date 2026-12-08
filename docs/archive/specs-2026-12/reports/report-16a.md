# 16a 回報：換帳號核對、模擬考一次性承接碼、跨分頁登出與登出清除選項（#1、#2、#3、#5、#6）

- **日期**：2026-12-08
- **分支**：`b16a-account-guard`（自 `main` `6ddb7bc` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

## Codex 條目處理狀態

| 條目 | 狀態 | 說明 |
|---|---|---|
| #1 舊分頁刪除確認套到新帳號 | 已修 | `deleteMyData(confirmText, expectedUserId)` 以 `getUser()` 比對預期帳號，不符回 `account_changed` 不刪任何表；成功回傳實際刪除的 `userId` 供本機清除；確認框開啟期間偵測到 UID 異動即自動關閉並提示 |
| #2 舊考卷／補送記到下一個帳號 | 已修 | `submitAnswers`／`submitAnswer` 與所有呼叫端（含 `flushOutbox`）皆帶入預期帳號；不符回 `account_changed` 且不寫入，原帳號 outbox 保留並停止該輪補送 |
| #3 取消登入後訪客模擬考仍自動承接 | 已修 | 成績頁按登入產生 `crypto.randomUUID()` 的 `nonce` 寫入 intent 並帶進 `next=/mock-exam/<paper>/<group>?adopt=<nonce>`；核銷一次性且頁面載入後以 `router.replace` 拿掉 `adopt` 並清除 intent |
| #5 一個分頁登出，其他分頁仍顯示前一位資料 | 已修 | `ViewerProvider` 與主站模擬考以 `BroadcastChannel`（不支援時退回 `storage` event）跨分頁通知；私人頁先將未交卷作答存進原帳號 outbox 後整頁重載；公開頁清除搜尋記憶體與 `sessionStorage` 返回狀態、重讀收藏與進度；私人頁加 `pageshow`（`event.persisted`）核對 `/api/me` |
| #6 登出後本機仍留作答 | 已修 | `LogoutButton` 改為確認對話框，預設維持一般登出保留待補送作答，可勾選共用電腦一併清除該 UID 的 outbox、模擬考存檔與入帳旗標；有未同步作答時顯示筆數並提供「先同步再登出」 |

---

## 1. 改了哪些檔

- `src/lib/account-guard.ts`（新增）：抽出 `verifyExpectedDeleteUser`、`verifyExpectedSubmitUser`、`runGuardedDeleteMyData`、`runGuardedSubmitAnswers`、`formatDeleteError` 與 `account_changed` 錯誤常數與文案，供 server actions、client 元件與測試共用
- `src/lib/auth-sync.ts`（新增）：跨分頁帳號狀態同步模組（`BroadcastChannel`＋`localStorage` `storage` event 退路）、`isUidSwitchOrLogout`、`isPrivatePagePath`、`VIEWER_UID_CHANGED_EVENT` 與 `BEFORE_AUTH_RELOAD_EVENT`
- `src/lib/actions.ts`：`submitAnswer`／`submitAnswers` 新增 `expectedUserId` 核對（為空回 `not_logged_in`、與 `getUser()` 不符回 `account_changed` 不寫入，寫入身分仍由 `auth.uid()` 決定）；`deleteMyData(confirmText, expectedUserId)` 核對不符回 `account_changed` 不刪除，成功回傳實際刪除的 `userId`
- `src/components/ui/DeleteMyData.tsx`：開啟確認框時綁定預期帳號；確認框開著時若 `viewer.userId` 變更即自動關閉並顯示警告提示「登入帳號已變更，請重新整理後再操作」；成功後一律以伺服器回傳的 `res.userId` 清理本機
- `src/lib/answer-outbox.ts`：`AnswerSaveStatus` 與 `ANSWER_SAVE_STATUS_COPY` 新增 `account_changed`；`SubmitAnswersFn` 新增 `expectedUserId` 參數；`runFlushOutbox` 補送時帶入佇列 UID，遇 `account_changed` 不扣 `tries`、不清佇列並立即停止本輪補送
- `src/components/shell/AnswerOutboxSync.tsx`：補送遇到 `account_changed` 時停止本帳號後續重試並顯示提示訊息
- `src/components/quiz/QuestionCard.tsx`：單題作答呼叫 `submitAnswer(..., uid)`（`expectedUserId` 為空時不送出）；遇 `account_changed` 保留原帳號 outbox 並顯示對應提示
- `src/components/quiz/ChapterQuizRunner.tsx`：鎖定本輪作答開始時的預期 UID，交卷／離開呼叫 `submitAnswers(rows, mode, uid)` 並處理 `account_changed`；監聽 `BEFORE_AUTH_RELOAD_EVENT` 在跨分頁強制重載前先把未交卷作答存進原帳號 outbox 並放行 `beforeunload`
- `src/lib/mock-exam/session.ts`：`AdoptIntent` 新增 `nonce` 與 `createAdoptNonce()`；`loadAdoptIntent`、`isMatchingAdoptIntent` 與 `resolveSessionForUser` 要求網址 `adopt` 等於 intent 的 `nonce` 才自動承接（維持純讀取）
- `src/components/ui/GoogleLoginButton.tsx`：`onBeforeLogin` 支援回傳覆蓋 `next` 路徑，讓模擬考成績頁在按下登入瞬間產生一次性 `?adopt=<nonce>`
- `src/components/mock-exam/ResultView.tsx`：更新 `onBeforeLogin` 型別並將 `account_changed` 狀態以 `text-warning-ink` 顯示
- `src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx`：讀取 `searchParams.adopt` 傳入 `MockExamSession`
- `src/components/mock-exam/MockExamSession.tsx`：成績頁按登入產生 `nonce` 寫入 intent 並帶入 `next`；頁面載入後不論承接成功與否均以 `router.replace` 移除網址 `adopt` 並清除 intent（一次性）；直接交卷與 `online` 補送皆帶 `userId` 並處理 `account_changed`；主站登入模擬考另監聽跨分頁 `auth-sync` 與 `pageshow`（`event.persisted`）
- `src/lib/logout-cleanup.ts`：新增 `clearTabActivityOnAccountChange`（清本分頁 `sessionStorage` 與記憶體活動狀態）與 `clearUserDeviceAnswersOnLogout`（共用電腦可選清除指定 UID 的 outbox 與模擬考）
- `src/components/viewer/ViewerProvider.tsx`：偵測 UID 變更（A → 未登入或 A → B）時廣播跨分頁通知與全站事件；收到通知時私人頁先派發 `BEFORE_AUTH_RELOAD_EVENT` 再重載、公開頁清活動快取並更新 viewer；私人頁監聽 `pageshow`（`event.persisted`）核對 `/api/me`
- `src/components/search/SearchApp.tsx`：監聽 `LOCAL_ACTIVITY_CLEARED_EVENT` 與 `VIEWER_UID_CHANGED_EVENT`，清除記憶體中的近期搜尋、`restoreY` 與 `sessionStorage` 返回狀態
- `src/components/ui/LogoutButton.tsx`：改為開啟登出確認對話框（UI system `Dialog`／`Checkbox`／`Notice`／`Button`），支援勾選共用電腦一併清除本機作答，未同步筆數 > 0 時顯示提醒與「先同步再登出」按鈕，登出後廣播跨分頁通知
- `src/app/(site)/me/page.tsx`：將 `user.id` 傳入 `LogoutButton` 讓未同步筆數在 `/api/me` 完成前即可顯示
- `scripts/test-mock-exam-guest.ts`：擴充 12 項測試，覆蓋 nonce 相符自動承接與一次性清除、取消登入（有 intent 無 nonce）走確認卡、nonce 不符走確認卡、舊版缺 nonce 標記
- `scripts/test-account-guard.ts`（新增）：6 項單元測試覆蓋刪除／作答帳號不符、補送 `account_changed` 中止且不扣 tries、共用電腦登出清除隔離、私人頁清單與 `safeNextPath` 驗證
- 截圖（均位於 `docs/specs/reports/`）：`16a-logout-dialog-1440-light.png`、`16a-delete-account-changed-1440-light.png`、`16a-cross-tab-stats-before-1440-light.png`、`16a-cross-tab-stats-reload-1440-light.png`

---

## 2. 驗收逐項結果

### 2.1 `submitAnswers(` / `submitAnswer(` 與 `flushOutbox(` 全站盤點

確認 `auth/callback/route.ts` 失敗時導回 `/?error=auth`（不帶 `adopt`），`safeNextPath` 允許 `/mock-exam/<paper>/<group>?adopt=<nonce>` 並繼續拒絕 `//host`、反斜線與控制字元。

| 呼叫點 | 預期帳號來源 | `account_changed` 處理 |
|---|---|---|
| `src/lib/actions.ts:78` (`submitAnswer`) | 轉傳參數 `expectedUserId` | 轉交 `submitAnswers` 回 `{ ok: false, reason: "account_changed" }` |
| `src/components/quiz/QuestionCard.tsx:188` | `userIdProp ?? viewer.userId`（空時不送出） | 寫入原帳號 `uid` 的 outbox、不標記完成、顯示「登入帳號已變更，這次作答會在原帳號重新登入後補送」 |
| `src/components/quiz/ChapterQuizRunner.tsx:266` | 鎖定本輪開始時的 `boundUserIdRef`（空時不送出） | 寫入原帳號 `uid` 的 outbox、停止本輪重試、顯示同上提示 |
| `src/components/mock-exam/MockExamSession.tsx:407` | `props.userId`（主站已登入才送） | 寫入原帳號 `userId` 的 outbox、不寫 `recordedFlagKey`、不清 guest、停止本輪重試、顯示同上提示 |
| `src/components/mock-exam/MockExamSession.tsx:467` | `flushOutbox(userId, submitAnswers, ...)` 帶佇列 `userId` | `flushOutbox` 停止補送且保留佇列；畫面更新為 `account_changed` 提示 |
| `src/components/shell/AnswerOutboxSync.tsx:36` | `flushOutbox(userId, submitAnswers, ...)` 帶佇列 `userId` | 停止本輪與後續 `online` 重試、保留佇列、彈出錯誤 toast 提示 |
| `src/components/ui/LogoutButton.tsx:75` | `flushOutbox(uid, submitAnswers, ...)` 帶佇列 `uid` | 中止「先同步再登出」、不登出、保留原帳號佇列並顯示錯誤提醒 |

### 2.2 單元測試

- `node --experimental-strip-types scripts/test-account-guard.ts`：**6 / 6 通過**
- `node --experimental-strip-types scripts/test-mock-exam-guest.ts`：**12 / 12 通過**
- `node --experimental-strip-types scripts/test-answer-outbox.ts`：**19 / 19 通過**
- `node --experimental-strip-types scripts/test-account-favorites.ts`：**3 / 3 通過**

### 2.3 本機 dev server 實測與截圖（port 3200，1440 淺色，0 console errors / 0 exceptions）

以本機 headless Chrome 開啟三個同源分頁並透過 CDP 攔截 `/api/me`（不觸碰正式 Supabase），實測完整跨分頁流程：

1. **登出確認框（含未同步筆數）**：於分頁 B 預置 `answers:outbox:v1:dev-user-a` 3 筆作答，點側邊欄「登出」開啟確認框，確認顯示共用電腦勾選框、「還有 3 題尚未同步，清除後會遺失」提醒與「先同步再登出」「直接登出」「取消」三顆按鈕。截圖：[16a-logout-dialog-1440-light.png](16a-logout-dialog-1440-light.png)
2. **刪除確認框在另一分頁登出後自動關閉**：於分頁 C 掛載 `DeleteMyData`（以暫時性 dev 預覽頁承載，驗收後已移除未進 commit）並打開刪除確認框；在分頁 B 按下「直接登出」送出真實 `BroadcastChannel` 通知後，分頁 C 確認框自動關閉並顯示警告條「登入帳號已變更，請重新整理後再操作」。截圖：[16a-delete-account-changed-1440-light.png](16a-delete-account-changed-1440-light.png)
3. **雙分頁 `/stats` 自動重載成未登入畫面**：
   - 登出前：分頁 A 載入真實統計畫面並位於 `http://localhost:3200/stats`，側邊欄顯示已登入「測試護理師 A」（截圖：[16a-cross-tab-stats-before-1440-light.png](16a-cross-tab-stats-before-1440-light.png)）。
   - 分頁 B 按「直接登出」後：分頁 A 透過 `BroadcastChannel` 收到 `uid-changed`、`isPrivatePagePath("/stats") === true`，自動呼叫 `window.location.reload()` 重新請求 `http://localhost:3200/stats`，經 Next.js `proxy.ts` 導回 `http://localhost:3200/?next=%2Fstats` 未登入畫面（「這個功能需要登入」與 Google 登入鈕）。截圖：[16a-cross-tab-stats-reload-1440-light.png](16a-cross-tab-stats-reload-1440-light.png)

---

## 3. 靜態檢查

- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `npx next typegen && npx tsc --noEmit`：**0 errors**
- `node scripts/check-ui.mjs`：**通過**（0 項增加；Tailwind 預設字級 88／90；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（59 處呼叫，白名單外 0 新增查詢）

---

## 4. 3,000 人時的讀寫量

- **Supabase 新增查詢：0**（`supabase-usage-audit.mjs --strict` 維持 59 處）。
- 跨分頁登出／換帳號通知完全使用瀏覽器本機 `BroadcastChannel`（不支援時退回 `localStorage` `storage` event）；跨分頁登出對非私人頁直接切回匿名狀態（0 次 `/api/me`），僅在 `pageshow` 的 `event.persisted === true`（從瀏覽器 bfcache 回復私人頁）時才呼叫一次 `/api/me` 核對 UID。
- `deleteMyData` 與 `submitAnswers` 的帳號核對直接重用原本的 `supabase.auth.getUser()`，不增加任何額外網路請求。

---

## 5. 跟規格不同的地方與原因

- 無偏離規格。補充實作細節：
  1. `ViewerProvider` 在首次載入取得已登入 UID 時會以 `BroadcastChannel` 廣播一次 `uid-active`（純本機、0 網路請求），讓同一瀏覽器中仍停在前一帳號 A 的舊分頁，即使另一分頁直接透過 OAuth 切換成 B（未先按登出）也能立即偵測 A → B 並重載私人頁。
  2. `isPrivatePagePath` 除規格列出的 `/me`、`/stats`、`/mistakes`、`/favorites`、`/plan`、`/quiz`、`/settings`、章節／知識作答頁外，亦納入 `/`（已登入首頁含伺服器渲染儀表板與目標卡）、`/admin`、`/report` 與 `/mock-exam`；`/privacy` 刻意不強制整頁重載，以讓 `DeleteMyData` 確認框自動關閉並呈現「登入帳號已變更，請重新整理後再操作」提示。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項。
