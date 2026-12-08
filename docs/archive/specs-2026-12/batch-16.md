# 批次 16：換帳號核對、訪客資料承接改確認、刪除與補送收尾、資料庫小遷移 0023

> 建立：2026-12-08（Opus 依 [report-codex-1-2026-12-08](reports/report-codex-1-2026-12-08.md) 分類）
> 交給：**Neon extra high**（整批；16a 牽涉所有寫入入口與跨分頁，是這批最難的）
> worktree：`../rnhighpass-quiz-d`（port 3200）。16a 從 `main` 開 `b16a-account-guard`，之後每包從前一包分支開：`b16b-guest-plan-confirm` → `b16c-delete-outbox` → `b16d-migration-0023`
> 流程照 [agent-workflow](../agent-workflow.md) 第三、四節：每包各自 commit、各寫 `report-16a.md`～`report-16d.md`，最後寫 `report-batch-16.md`；**不合併、不部署**
> 文中「#n」指 Codex 報告的第 n 條，回報時逐條寫「已修／部分修（原因）／未修（原因）」

## 分類總表

| Codex | 處理 | 包 |
|---|---|---|
| #1 舊分頁刪除確認套到新帳號 | 修 | 16a |
| #2 舊考卷／補送記到下一個帳號 | 修 | 16a |
| #3 取消登入後訪客模擬考仍自動承接 | 修 | 16a |
| #5 一個分頁登出，其他分頁仍顯示前一位資料 | 修 | 16a |
| #6 登出後本機仍留作答 | 修（登出時可選清除） | 16a |
| #4 訪客目標自動匯入下一位登入者 | 修 | 16b |
| #15 訪客學校目標只匯入一部分卻刪掉全部 | 修 | 16b |
| #8 刪除後舊作答寫回（本機訪客副本那段） | 部分修：本機那段修，跨裝置那段發布後 | 16c |
| #9 刪除後科目進度顯示舊數字 | 修 | 16c |
| #10 模擬考在別頁補送成功、重開又計一次 | 前端先擋（不改資料庫） | 16c |
| #16 章節交卷後立刻關頁，答案沒暫存 | 修 | 16c |
| #7 刪除不是同一個交易 | 修（新函式） | 16d |
| #12 回報限額併發 | 修 | 16d |
| #13 還原備份改寫回報時間 | 修（還原腳本） | 16d |
| #14 學校考試 12 場上限只在應用程式檢查 | 修 | 16d |
| #17 0021 備份讀權漏兩張表 | 修 | 16d |
| #18 收藏沒有總筆數上限 | 修 | 16d |
| #11 離線補送用收件日、舊答案覆蓋新答案 | **發布後**（要改 record_answers 的資料模型，與 #8 跨裝置、#10 事件 ID 去重一起設計） | — |

---

## 16a：換帳號核對（#1、#2、#3、#5、#6）

原則：**伺服器實際寫入的身分仍由 `getUser()`／`auth.uid()` 決定**；前端多傳「預期帳號」只用來比對，不一致就拒絕，絕不能拿前端傳的 UID 當寫入身分

### 1. 刪除確認綁帳號（#1）

1. `deleteMyData(confirmText, expectedUserId)`：伺服器 `getUser()` 後比對，不同就回 `{ ok: false, reason: "account_changed" }`，什麼都不刪
2. 成功時回傳實際刪除的 `userId`，`DeleteMyData.tsx` 用**回傳值**清本機（不要再用開頁時的 `userId ?? viewer.userId`）
3. 確認框開著時若 viewer 的 UID 變了（另一分頁換帳號／登出），自動關閉確認框並顯示「登入帳號已變更，請重新整理後再操作」
4. `account_changed` 的錯誤文案加進 `formatDeleteError`

### 2. 所有作答寫入帶預期帳號（#2）

1. `submitAnswers(rows, quizMode, expectedUserId)`：不一致回 `account_changed`，**不寫入**
2. 呼叫端全部補上：`QuestionCard`、`ChapterQuizRunner`、`MockExamSession`（直接交卷與 `online` 補送兩處）、`answer-outbox.ts` 的補送（佇列本來就按 UID 分，送哪個佇列就帶哪個 UID）
3. 收到 `account_changed`：
   1. 答案留在**原帳號**的 outbox，不移除、不寫入新帳號的旗標
   2. 補送迴圈停止這一輪（不要一直重試）
   3. 畫面顯示「登入帳號已變更，這次作答會在原帳號重新登入後補送」
4. `expectedUserId` 為空（未登入）時維持現行行為（不送出）
5. grep 一遍 `submitAnswers(`，報告列出所有呼叫點與處理方式，不能漏

### 3. 模擬考承接只認「這次成功登入」的一次性代碼（#3）

現況：成績頁按登入就寫 `mock-exam:adopt-intent:v1`；取消登入或逾時，標記留著，30 分鐘內別人從其他入口登入開同一卷，會自動承接

改成：

1. 成績頁按登入時產生隨機 `nonce`（`crypto.randomUUID()`），一併寫進 intent，並把它放進登入回跳網址：`next = /mock-exam/<paper>/<group>?adopt=<nonce>`
2. 登入回呼（`auth/callback/route.ts`）**失敗時**已經導回 `/?error=auth`，不會帶 `adopt`；確認這點並在報告寫明。`safeNextPath` 要允許這個 query
3. `resolveSessionForUser()` 的自動承接條件增加：「網址的 `adopt` 等於 intent 的 `nonce`」（由頁面讀 `searchParams` 傳進來，函式維持純讀取）
4. 頁面載入後不論成功與否，都用 `router.replace` 拿掉網址上的 `adopt`，並清除 intent（一次性）
5. 沒有 `adopt` 或不相符 → 走 15a 的確認卡片（「存進我的帳號／不是我的，刪除」）
6. 擴充 `scripts/test-mock-exam-guest.ts`：取消登入（有 intent、網址沒 nonce）→ 不自動承接、顯示確認卡；nonce 不符 → 確認卡；nonce 相符 → 自動承接；承接後 intent 被清除

### 4. 跨分頁登出／換帳號時清掉私人畫面（#5）

1. `ViewerProvider` 偵測到 UID 改變（A → 未登入，或 A → B）時發出全站事件；也用 `BroadcastChannel`（不支援時用 storage event）通知其他分頁
2. 收到通知的分頁：
   1. 若目前在私人頁（至少 `/me`、`/stats`、`/mistakes`、`/favorites`、`/plan`、`/quiz` 開頭、`/settings` 內有個人資料的區塊、作答頁），**整頁重新載入**（`window.location.reload()`），最簡單也最不會漏
   2. 不在私人頁的分頁：清除搜尋頁記憶體中的近期搜尋與返回狀態（`SearchApp.tsx`），並讓收藏、進度等 client 狀態重新讀取
3. 私人頁加 `pageshow` 監聽：`event.persisted`（從瀏覽器上一頁快取回來）時呼叫 `/api/me` 比對 UID，不一致就重新載入
4. 作答進行中被強制重載前，答案要先存進**原帳號**的 outbox（配合 16c 第 4 點）

### 5. 登出時可選「一併清除本機作答」（#6）

1. 登出按鈕（`LogoutButton.tsx`）改成先開一個小確認：
   1. 一般登出（預設，維持現行：保留原帳號的待補送作答，下次登入補送）
   2. 勾選「這是共用電腦，一併清除這台裝置上的作答紀錄」→ 清除該 UID 的 outbox、模擬考存檔與入帳旗標（`clearOutbox`、`clearUserMockExamStorage`）
2. 若 outbox 有未補送的作答，顯示「還有 N 題尚未同步，清除後會遺失」，並提供「先同步再登出」按鈕（呼叫既有補送，成功後再登出）
3. 文案全形標點、句尾不加句號；元件用 token

### 驗收（16a）

1. 新增或擴充測試腳本（記憶體 storage＋假的 server action），至少涵蓋：刪除 `account_changed` 不刪且不清本機；`submitAnswers` 不一致不寫入且 outbox 保留；補送遇到 `account_changed` 停止且不清佇列；模擬考 nonce 三種情況
2. dev server 實走（截圖 1440 淺色）：登出確認框（含未同步筆數）、刪除確認框在另一分頁登出後自動關閉的提示
3. 兩個分頁：A 分頁開 `/stats`，B 分頁登出 → A 分頁自動重載成未登入畫面（文字描述＋截圖）

---

## 16b：訪客目標承接改成確認（#4、#15）

1. 登入後**不再自動匯入**訪客的國考目標與學校考試目標（`PlanLifecycle.tsx` 的 `syncGuestNationalPlan`、`syncGuestSchoolPlans` 不在 effect 自動呼叫）
2. 改成：登入後若本機有訪客目標，在首頁目標卡位置（或 `/plan`）顯示卡片「這台裝置有 N 個未登入時建立的考試目標」，列出名稱、考試日期，每筆一個勾選框（預設不勾），按鈕「加入我的帳號」／「都不是我的，刪除」
3. 伺服器逐筆回傳結果：每筆訪客目標帶穩定 ID（本機建立時就產生；舊資料沒有 ID 的，讀取時補一個並寫回），`syncGuestSchoolPlans` 回傳 `{ id, status: "imported" | "duplicate" | "skipped_quota" | "invalid" }[]`
4. 前端**只移除** `imported`、`duplicate` 的本機原件；`skipped_quota` 留著並提示「學校考試最多 12 場，這筆沒有加入」
5. 去重鍵加入出題梯次（#15 第二段）
6. 國考目標：帳號已有進行中國考目標時，卡片顯示「你的帳號已有國考目標，這筆不會加入」並提供刪除本機那筆
7. 驗收：測試腳本涵蓋部分匯入只刪已匯入的、同名不同梯次不被當重複；截圖承接卡片

---

## 16c：刪除與補送收尾（#8 本機部分、#9、#10 前端、#16）

1. **刪除後清進度快取（#9）**：刪除成功時清空該 UID 的 `quiz-index` 進度快取，並發出既有的作答變更事件（`markAnswersDirty` 或同等機制），讓 `ProgressMeter` 與其他分頁重讀
2. **刪除時一併撤銷已承接的訪客副本（#8 本機段）**：刪除成功後，對本機每份訪客模擬考存檔，若該帳號鍵下有相同 `startedAt`／`finishedAt` 的存檔（代表已承接過），就清除那份訪客原件；並清除 adopt intent。其他人的訪客考卷不動
3. **模擬考補送成功要補寫入帳旗標（#10 前端擋）**：
   1. outbox 的模擬考項目多存一個 `recordedFlag`（`recordedFlagKey(...)` 的值）
   2. 全站補送（`AnswerOutboxSync`）成功後，對這些項目寫入 recorded 旗標
   3. 成績頁重開時看到旗標就不再送
   4. 已有的舊 outbox 項目沒有這欄 → 維持現狀（發布後的事件 ID 去重會根治）
4. **章節交卷先暫存再送（#16）**：`ChapterQuizRunner` 按交卷時，先把答案寫進該帳號 outbox（標成「送出中」），送出成功才移除；關頁提醒在答案已安全存進 outbox 後才解除
5. 驗收：測試腳本涵蓋 3、4；`scripts/test-answer-outbox.ts` 全過

---

## 16d：資料庫小遷移 0023（#7、#12、#14、#17、#18）＋還原腳本（#13）

**只寫檔案與測試，不連正式資料庫執行**（含 BEGIN…ROLLBACK 的測試也不要跑）；Opus 審過後自己跑測試並套用

### `database/migrations/0023_launch_hardening.sql`（整支可重複執行）

1. **#7 刪除我的資料改成一個函式**：`delete_my_data()`，`security definer`、`set search_path = public`、內部用 `auth.uid()`（null 就 raise `not_logged_in`），在同一個交易刪七張表（與現行 `deleteMyData` 相同的表），回傳刪除的 UID。`revoke all from public, anon`、`grant execute to authenticated`
   1. 16a 的 `expectedUserId` 比對仍在 server action 先做，再呼叫這個函式
   2. `deleteMyData` 改呼叫 RPC；函式不存在時（尚未套用）退回現行七個請求，報告註明「套用 0023 後可拿掉退路」
2. **#12 回報限額序列化**：`enforce_report_rate_limit()` 開頭加 `pg_advisory_xact_lock(hashtextextended('report:' || new.user_id::text, 0))`，保留 0022 的 `created_at := now()` 與 20 筆規則
3. **#14 學校考試 12 場上限移到資料庫**：`user_plans` 的 BEFORE INSERT／UPDATE trigger，同一使用者先取 advisory lock，再數「未到期、未封存的學校考試」，新增或重新啟用後超過 12 就 raise（錯誤碼與訊息讓前端可對應現有提示）。先讀 `0018_user_plans.sql` 與 `plan-actions.ts` 確認「未到期、進行中」的判斷欄位，條件要與應用程式一致
4. **#17 備份讀權**：明列 `grant select on user_plans, content_edits to <0021 用的備份角色>`（照 0021 寫法）
5. **#18 收藏總數上限**：`user_favorites`、`user_knowledge_favorites`、`user_table_favorites` 各加 BEFORE INSERT trigger，每人上限 2,000 筆（同樣先取 advisory lock），超過 raise `favorites_limit`；前端收到時顯示「收藏已達上限」
   1. 先用唯讀查詢（若沒有權限就略過並在報告註明）或依產品判斷，確認 2,000 遠高於正常用量

### `database/migrations/test_0023_launch_hardening.sql`

照 `test_0022` 的寫法（BEGIN…ROLLBACK、測試帳號），涵蓋：`delete_my_data` 只刪本人、anon 不能呼叫、其中一張表失敗時整批回滾（可用暫時 trigger 模擬）；回報第 21 筆仍被擋；學校考試第 13 場被擋、封存後可再新增；收藏第 2,001 筆被擋；備份角色可讀兩張表

### #13 還原腳本

`database/scripts/restore_user_backup.py`：還原 `error_reports` 時要保留原本的 `created_at`、不受限額影響。做法建議：還原連線（postgres 直連）在交易內 `set local session_replication_role = replica` 只包住 `error_reports` 那段，結束後恢復；或改用專用的維運函式。選一種並在報告說明，**不能**放寬一般使用者的欄位授權或限流

### 驗收（16d）

1. 報告貼出 migration 全文重點與測試涵蓋表
2. 前端：`deleteMyData` 改 RPC＋退路、`favorites_limit` 與學校考試上限的錯誤提示
3. `node scripts/supabase-usage-audit.mjs --strict`：刪除改成 1 次 RPC，請求數只會變少

---

## 全批共同要求

1. 3,000 人用量：除 16d 的 RPC 外不新增 Supabase 查詢；跨分頁通知只用瀏覽器本機機制
2. `pnpm lint`、`npx next typegen && npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、`scripts/test-*.ts` 相關腳本全部通過
3. UI 只用 token、全形標點、句尾不加句號
4. 收工關 dev server、刪 `.next`
