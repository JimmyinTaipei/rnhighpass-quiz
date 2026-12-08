# 批次 16 總回報（16a～16d）

- **日期**：2026-12-08
- **Worktree**：`../rnhighpass-quiz-d`（port 3200，收工已關 dev server 並刪除 `.next`）
- **分支鏈**：
  `main` (`6ddb7bc`) → `b16a-account-guard` (`c7295f8`) → `b16b-guest-plan-confirm` (`78bb0be`) → `b16c-delete-outbox` (`3b3cf0c`) → `b16d-migration-0023` (`e28896f` + 本份總回報 commit)
- **狀態**：四包均已完成、各自 commit 並寫單包回報；**未合併、未部署**，待 Opus 審核。
- **資料庫狀態**：**全程未連線、未執行任何 SQL**（16d 的 `0023_launch_hardening.sql` 與 `test_0023_launch_hardening.sql` 均僅寫檔，待 Opus 審核後自行於交易內實測並套用）。
- **3,000 人讀寫量**：除 16d 新增 `delete_my_data` RPC（執行期將刪除從 7 次表刪除降為 1 次 RPC）外，**全批 0 新增 Supabase 查詢**；跨分頁通知一律使用瀏覽器本機 `BroadcastChannel`（不支援時退回 `storage` event）。`node scripts/supabase-usage-audit.mjs --strict` 通過（白名單外 0 處內容表／未分類呼叫；目前靜態呼叫 60 處因保留 0023 套用前的 7 表退路，套用 0023 後拿掉退路可降為 53 處）。

---

## Codex 第 1 輪（#1～#18）逐條處理總表

| Codex | 包 | 狀態 | 摘要 |
|---|---|---|---|
| #1 舊分頁刪除確認套到新帳號 | 16a | 已修 | `deleteMyData(confirmText, expectedUserId)` 以 `getUser()` 比對不符回 `account_changed` 不刪任何表；成功回傳實際刪除 UID 供本機清理；確認框開著時 UID 異動自動關閉並提示 |
| #2 舊考卷／補送記到下一個帳號 | 16a | 已修 | `submitAnswers`／`submitAnswer` 與全部 7 處呼叫端皆帶預期 UID；不符回 `account_changed` 不寫入、保留原帳號 outbox 並中止該輪補送 |
| #3 取消登入後訪客模擬考仍自動承接 | 16a | 已修 | 成績頁按登入產生一次性 `nonce` 寫入 intent 並帶進 `next=...&adopt=<nonce>`；`auth/callback` 失敗不帶 `adopt`；載入後 `router.replace` 移除並清 intent，不符即走確認卡 |
| #4 訪客目標自動匯入下一位登入者 | 16b | 已修 | 移除 `PlanLifecycle.tsx` 自動匯入 effect；登入後改於首頁目標卡、`/plan` 與 `/plan/new` 顯示確認卡片，預設全不勾選 |
| #5 一個分頁登出，其他分頁仍顯示前一位資料 | 16a | 已修 | `ViewerProvider` 與主站模擬考以 `BroadcastChannel`／`storage` 同步；私人頁先存未交卷作答到原帳號 outbox 再重載，公開頁清搜尋記憶體與返回狀態；私人頁補 `pageshow`（`persisted`）核對 `/api/me` |
| #6 登出後本機仍留作答 | 16a | 已修 | `LogoutButton` 改確認對話框，預設一般登出保留待補送，可勾選共用電腦一併清該 UID 的 outbox 與模擬考；有未同步筆數時顯示提醒與「先同步再登出」 |
| #7 刪除不是同一個交易 | 16d | 已修 | `0023_launch_hardening.sql` 新增 `delete_my_data()` 單一交易刪 7 張表回傳 UID；前端改 RPC 優先並保留缺函式退路（**套用 0023 後可拿掉退路**） |
| #8 刪除後舊作答寫回 | 16c | 部分修 | **本機訪客副本段已修**：刪除成功比對 `startedAt`／`finishedAt` 撤銷該帳號已承接的訪客模擬考原件與 adopt intent，保留他人訪客考卷；**跨裝置版本戳段未修**（依規格留待發布後與 #11 一併設計） |
| #9 刪除後科目進度顯示舊數字 | 16c | 已修 | 刪除成功呼叫 `clearAnswerProgressCache(res.userId)` 與 `markAnswersDirty()`，並透過跨分頁 `BroadcastChannel`／`storage` 通知其他分頁的 `ProgressMeter` 重讀 |
| #10 模擬考在別頁補送成功、重開又計一次 | 16c | 部分修（前端先擋） | outbox 模擬考項目附帶 `recordedFlag`，全站補送成功清空後自動補寫入帳旗標，重開成績頁不再重送；**資料庫事件 ID 去重未修**（依規格留待發布後） |
| #11 離線補送用收件日、舊答案覆蓋新答案 | — | 未修（依規格發布後處理） | 須改 `record_answers` 資料模型，依規格留待發布後與 #8 跨裝置版本戳、#10 事件 ID 去重一併設計 |
| #12 回報限額併發 | 16d | 已修 | `enforce_report_rate_limit()` 開頭加 `pg_advisory_xact_lock(hashtextextended('report:' \|\| new.user_id::text, 0))`，保留 0022 `created_at := now()` 與 20 筆限額 |
| #13 還原備份改寫回報時間 | 16d | 已修 | `restore_user_backup.py` 僅包住 `error_reports` 區段在交易內切換 `set local session_replication_role = 'replica'` 並立刻復原，保留歷史 `created_at` 且容許跨日 >20 筆還原 |
| #14 學校考試 12 場上限只在應用程式檢查 | 16d | 已修 | `user_plans` 加 `BEFORE INSERT OR UPDATE` 觸發器 `enforce_school_plans_limit()`（advisory lock＋台北今日對齊 `isExamDatePast`），超過 12 場報 `school_plans_limit`；前端 `saveSchoolPlan`／`syncGuestSchoolPlans` 對應現有提示 |
| #15 訪客學校目標只匯入一部分卻刪掉全部 | 16b | 已修 | 每筆訪客目標補穩定 ID；`syncGuestSchoolPlans` 逐筆回傳 `imported`／`duplicate`／`skipped_quota`／`invalid`；前端只刪前兩者、`skipped_quota` 留本機並提示；去重鍵納入出題梯次 |
| #16 章節交卷後立刻關頁，答案沒暫存 | 16c | 已修 | `ChapterQuizRunner` 交卷先同步寫入該帳號 outbox 並標「送出中（`inFlightUntil`）」，送出成功才移除，`pagehide` 解除標記；若無法寫入 outbox 則保留 `beforeunload` 至送出完成 |
| #17 0021 備份讀權漏兩張表 | 16d | 已修 | `0023_launch_hardening.sql` 明列 `grant select on user_plans, content_edits to service_role;` |
| #18 收藏沒有總筆數上限 | 16d | 已修 | 三張收藏表加 `BEFORE INSERT` 觸發器 `enforce_favorites_limit()`（共用使用者層級 advisory lock，合計上限 2,000 筆、保留 `ON CONFLICT DO NOTHING` 冪等性），前端收到 `favorites_limit` 顯示「收藏已達上限」 |

---

## 16a：換帳號核對、一次性承接碼、跨分頁登出與登出清除（#1、#2、#3、#5、#6）

- **Commit**：`c7295f8`（分支 `b16a-account-guard`）
- **詳細回報**：[report-16a.md](report-16a.md)
- **關鍵改動**：
  - 新增 `src/lib/account-guard.ts`、`src/lib/auth-sync.ts` 與 `scripts/test-account-guard.ts`。
  - `deleteMyData`、`submitAnswers`／`submitAnswer` 與全站 7 處作答／補送呼叫端全數補齊 `expectedUserId` 核對（伺服器實際寫入仍以 `getUser()`／`auth.uid()` 決定）。
  - 模擬考成績頁登入改發一次性 `nonce` 並由 `next=...&adopt=<nonce>` 核銷；`ViewerProvider` 與主站模擬考跨分頁同步登出／換帳號並對私人頁補 `pageshow`（`persisted`）檢查。
  - `LogoutButton` 改為確認對話框，支援共用電腦一併清除本機作答及未同步筆數「先同步再登出」。
- **驗收**：
  - 單元測試：`test-account-guard.ts` 6/6、`test-mock-exam-guest.ts` 12/12、`test-answer-outbox.ts` 19/19、`test-account-favorites.ts` 3/3。
  - dev server（port 3200，1440 淺色，0 console errors）多開分頁實測通過：
    - 登出確認框含未同步筆數：[16a-logout-dialog-1440-light.png](16a-logout-dialog-1440-light.png)
    - 另一分頁登出後刪除確認框自動關閉提示：[16a-delete-account-changed-1440-light.png](16a-delete-account-changed-1440-light.png)
    - 雙分頁 `/stats` 自動重載成未登入畫面：[16a-cross-tab-stats-before-1440-light.png](16a-cross-tab-stats-before-1440-light.png) → [16a-cross-tab-stats-reload-1440-light.png](16a-cross-tab-stats-reload-1440-light.png)
- **跟規格差異**：無偏離；另補 `uid-active` 本機廣播以覆蓋直接切換帳號（未先登出）情境，`/privacy` 保持由元件自行關閉確認框呈現提示而不整頁跳走。

---

## 16b：訪客目標承接改成確認（#4、#15）

- **Commit**：`78bb0be`（分支 `b16b-guest-plan-confirm`）
- **詳細回報**：[report-16b.md](report-16b.md)
- **關鍵改動**：
  - 移除 `PlanLifecycle.tsx` 登入自動匯入訪客國考／學校目標的 `useEffect`。
  - 新增 `src/lib/guest-plan-sync.ts`、`src/components/plan/GuestPlanAdoptCard.tsx`（掛入首頁目標卡、`/plan`、`/plan/new`）與 `scripts/test-guest-plan-sync.ts`。
  - 每筆訪客目標建立與舊資料讀取時自動補寫穩定 ID；`syncGuestSchoolPlans` 逐筆回傳狀態並將出題梯次納入去重鍵；前端僅移除 `imported`／`duplicate`，`skipped_quota` 留在本機並提示上限 12 場。
- **驗收**：
  - 單元測試：`test-guest-plan-sync.ts` 4/4、`test-archived-plan.ts` 3/3。
  - dev server（port 3200，1440 淺色，0 console errors）實測通過：
    - 待承接卡片（預設全不勾選、按鈕停用）：[16b-guest-plan-adopt-card-1440-light.png](16b-guest-plan-adopt-card-1440-light.png)
    - 國考目標衝突提示與單筆刪除：[16b-guest-plan-adopt-conflict-1440-light.png](16b-guest-plan-adopt-conflict-1440-light.png)
- **跟規格差異**：無偏離；另將卡片同步掛於 `/plan/new`，確保帳號尚無目標由 `/plan` 導轉至 `/plan/new` 時仍可看見待承接卡片。

---

## 16c：刪除與補送收尾（#8 本機段、#9、#10 前端、#16）

- **Commit**：`3b3cf0c`（分支 `b16c-delete-outbox`）
- **詳細回報**：[report-16c.md](report-16c.md)
- **關鍵改動**：
  - `answer-refresh.ts`、`quiz-index.ts`、`DeleteMyData.tsx`：刪除成功清除該 UID 進度快取並跨分頁廣播 `answers-dirty`。
  - `mock-exam/session.ts`、`DeleteMyData.tsx`：刪除成功比對 `startedAt`／`finishedAt` 精準撤銷已承接的訪客模擬考原件與 adopt intent，保留他人訪客考卷。
  - `answer-outbox.ts`、`AnswerOutboxSync.tsx`、`MockExamSession.tsx`：模擬考 outbox 項目帶 `recordedFlag`，全站補送完成後自動補寫入帳旗標並通知成績頁。
  - `ChapterQuizRunner.tsx`、`answer-outbox.ts`、`AnswerOutboxSync.tsx`：章節交卷先同步暫存 outbox 並標「送出中（`inFlightUntil` 30s TTL＋`pagehide` 解除）」，送出成功才移除；無法寫入 outbox 時維持 `beforeunload` 至送出完成。
- **驗收**：
  - 單元測試：`test-answer-outbox.ts` 21/21、`test-mock-exam-guest.ts` 13/13、`test-account-guard.ts` 6/6、`test-account-favorites.ts` 3/3。
- **跟規格差異**：無偏離。

---

## 16d：資料庫小遷移 0023（#7、#12、#14、#17、#18）＋還原腳本（#13）

- **Commit**：`e28896f`（分支 `b16d-migration-0023`）
- **詳細回報**：[report-16d.md](report-16d.md)
- **關鍵改動**：
  - 新增 `database/migrations/0023_launch_hardening.sql`（可重複執行）：`delete_my_data()`、`enforce_report_rate_limit()` 加 advisory lock、`enforce_school_plans_limit()`（12 場進行中未到期學校考試）、`service_role` 補齊 `user_plans`／`content_edits` 讀權、`enforce_favorites_limit()`（三表合計 2,000 筆上限＋冪等重送放行）。
  - 新增 `database/migrations/test_0023_launch_hardening.sql`（8 組 `BEGIN ... ROLLBACK` 驗證，未連線執行）。
  - 更新 `database/scripts/restore_user_backup.py`（#13 僅包住 `error_reports` 暫切 `set local session_replication_role = 'replica'` 並即時復原）與新增離線假 cursor 測試 `database/scripts/test_restore_user_backup.py`。
  - 前端：`src/lib/db-errors.ts`、`actions.ts`（`deleteMyData` 改 RPC＋缺函式退路、三收藏 action 對應 `favorites_limit`）、`FavoritesProvider.tsx`、`FavoriteButton.tsx`（「收藏已達上限」）、`plan-actions.ts`（`school_plans_limit` 對應 12 場提示）、`scripts/supabase-usage-audit.mjs`（`USER_RPCS` 加入 `delete_my_data`）、`scripts/test-launch-hardening.ts`。
- **驗收**：
  - 本機測試（均不連資料庫）：`test_restore_user_backup.py` 3/3、`test-launch-hardening.ts` 5/5、`test-account-guard.ts` 6/6、`test-mock-exam-guest.ts` 13/13、`test-answer-outbox.ts` 21/21、`test-account-favorites.ts` 3/3、`test-guest-plan-sync.ts` 4/4、`test-archived-plan.ts` 3/3。
  - SQL 交易內測試 `test_0023_launch_hardening.sql` 依指示**未連資料庫執行**，待 Opus 審後實跑。
- **跟規格差異**：依使用者指示未對正式資料庫執行 #18 唯讀查詢，2,000 筆上限改依產品內容規模判斷。

---

## 全批最終靜態檢查（`b16d-migration-0023` `e28896f`）

- `npx next typegen && npx tsc --noEmit`：**0 errors**
- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `node scripts/check-ui.mjs`：**通過**（0 項增加；Tailwind 預設字級 88／90；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（白名單外 0 處內容表／未分類呼叫；60 處靜態呼叫含臨時 7 表退路，套用 0023 後拿掉退路即降為 53 處）
- 全部本機測試腳本合計：**58／58 通過**（Python 3 項＋TypeScript 7 支腳本共 55 項）

---

## 需要 Opus 或使用者決定的事

1. **審核並套用 `0023_launch_hardening.sql`**：先在目標資料庫於交易內執行 `database/migrations/test_0023_launch_hardening.sql`（順便確認 `postgres` 具 `set local session_replication_role = 'replica'` 權限，並可抽核目前單人最高收藏數遠低於 2,000），確認全過後再套用 `0023_launch_hardening.sql`。
2. **套用 0023 後移除 `deleteMyData` 7 表退路**：確認正式庫已有 `delete_my_data()` 後，可拿掉 `src/lib/actions.ts` 的 7 表刪除退路（靜態查詢點由 60 降為 53）。
3. **發布後項目追蹤**：Codex `#8`（跨裝置版本戳）、`#10`（資料庫事件 ID 去重）與 `#11`（離線作答時間與順序）依規格留待發布後統一改 `record_answers` 資料模型處理。
4. **合併與部署**：依流程本批 4 條分支均尚未合併進 `main`、亦未部署，待審核後決定合併順序與發布時機。
