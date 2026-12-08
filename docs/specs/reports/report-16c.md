# 16c 回報：刪除與補送收尾（#8 本機段、#9、#10 前端、#16）

- **日期**：2026-12-08
- **分支**：`b16c-delete-outbox`（自 `b16b-guest-plan-confirm` `78bb0be` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

## Codex 條目處理狀態

| 條目 | 狀態 | 說明 |
|---|---|---|
| #8 刪除後舊作答寫回（本機訪客副本那段） | 部分修 | 本機段已修：刪除成功時先比對該帳號鍵與訪客模擬考存檔的 `startedAt`／`finishedAt`，撤銷已承接的訪客原件並清除 adopt intent，不動其他人的訪客考卷；跨裝置版本戳段依規格留到發布後與 #11 一併設計 |
| #9 刪除後科目進度顯示舊數字 | 已修 | 刪除成功時呼叫 `clearAnswerProgressCache(res.userId)` 與 `markAnswersDirty()`，並補上跨分頁 `BroadcastChannel`（退回 `storage` event）通知，讓本分頁與其他分頁的 `ProgressMeter` 立即重讀 |
| #10 模擬考在別頁補送成功、重開又計一次 | 部分修（前端先擋） | 模擬考寫入 outbox 時帶上 `recordedFlag`（`mockExamRecordedFlagKey`）；全站補送（`AnswerOutboxSync`）清空該場所有項目後自動補寫本機入帳旗標，重開成績頁看到旗標即不再重送；舊 outbox 項目維持現狀，資料庫事件 ID 去重留待發布後 |
| #16 章節交卷後立刻關頁，答案沒暫存 | 已修 | `ChapterQuizRunner` 按交卷先同步寫入該帳號 outbox 並標「送出中（`inFlightUntil`）」，送出成功才移除；`pagehide` 關頁立即解除送出中標記（異常中斷則逾時 30 秒後由 `AnswerOutboxSync` 接手補送）；若本機無法寫入 outbox 則在送出完成前持續保留 `beforeunload` 關頁提醒 |

---

## 1. 改了哪些檔

- `src/lib/answer-refresh.ts`：新增跨分頁 `BroadcastChannel`（不支援時退回 `localStorage` `storage` event）的 `subscribeCrossTabAnswersDirty` 並於 `markAnswersDirty()` 一併廣播，讓刪除或作答後其他分頁的進度元件也能即時重讀
- `src/lib/quiz-index.ts`：匯出 `clearAnswerProgressCache(userId?)` 精準清該 UID 進度快取並通知訂閱元件；`ensureProgressListeners()` 訂閱 `subscribeCrossTabAnswersDirty`
- `src/lib/mock-exam/session.ts`：匯出 `mockExamRecordedFlagKey` 與 `revokeAdoptedGuestSessionsForUser(userId, storage?)`（掃描該帳號模擬考存檔，僅撤銷 `startedAt`／`finishedAt` 完全相同的訪客原件並清 adopt intent，保留其他人的訪客考卷）
- `src/components/ui/DeleteMyData.tsx`：刪除成功後依序執行 `revokeAdoptedGuestSessionsForUser(res.userId)`（須在清帳號鍵前比對）→ `clearOutbox` → `clearUserMockExamStorage` → `clearAnswerProgressCache(res.userId)` → `markAnswersDirty()`
- `src/lib/answer-outbox.ts`：`OutboxEntry` 新增選填 `recordedFlag` 與 `inFlightUntil`（`ANSWER_OUTBOX_IN_FLIGHT_TTL_MS = 30_000`）；新增 `clearOutboxInFlight` 與 `nextOutboxInFlightExpiry`；`runFlushOutbox` 跳過尚未到期的送出中項目，並在該場模擬考對應的所有 `recordedFlag` 項目皆清空後自動寫入 `"1"`（限定 `mock-exam:recorded:<uid>:` 前綴）
- `src/components/shell/AnswerOutboxSync.tsx`：若佇列內僅有尚未到期的送出中項目，安排一次性的 TTL 到期重試計時器（不輪詢），確保異常中斷後可自動補送
- `src/components/mock-exam/MockExamSession.tsx`：改用共用 `mockExamRecordedFlagKey`；所有寫入 outbox 的模擬考項目皆附帶 `recordedFlag`；監聽 `ANSWER_OUTBOX_FLUSHED_EVENT`，在全站補送完成時即時更新成績頁狀態並清理對應 guest 存檔
- `src/components/quiz/ChapterQuizRunner.tsx`：交卷／離開先同步以 `inFlightUntil` 寫入該帳號 outbox，成功才呼叫 `removeOutboxEntries`；失敗或 `pagehide` 立即呼叫 `clearOutboxInFlight`；若 `enqueueOutbox` 寫入失敗（如無痕滿載），維持 `beforeunload` 提醒直到伺服器回應完成
- `scripts/test-answer-outbox.ts`：擴充至 21 項測試，涵蓋模擬考多批補送回寫 `recordedFlag`（部分失敗不提前寫入、跨帳號防禦、舊項目相容）與章節交卷先暫存標記送出中（背景不重複送、`pagehide` 解除立即補送、當機逾時 30 秒自動補送）
- `scripts/test-mock-exam-guest.ts`：擴充至 13 項測試，涵蓋刪除紀錄時精準撤銷已承接訪客模擬考副本與 adopt intent，保留他卷與時間戳不同的他人訪客考卷

---

## 2. 驗收逐項結果

- `node --experimental-strip-types scripts/test-answer-outbox.ts`：**21 / 21 通過**
- `node --experimental-strip-types scripts/test-mock-exam-guest.ts`：**13 / 13 通過**
- `node --experimental-strip-types scripts/test-account-guard.ts`：**6 / 6 通過**
- `node --experimental-strip-types scripts/test-account-favorites.ts`：**3 / 3 通過**

---

## 3. 靜態檢查

- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `npx tsc --noEmit`：**0 errors**
- `node scripts/check-ui.mjs`：**通過**（0 項增加；Tailwind 預設字級 88／90；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（59 處呼叫，白名單外 0 新增查詢）

---

## 4. 3,000 人時的讀寫量

- **Supabase 新增查詢：0**（`supabase-usage-audit.mjs --strict` 維持 59 處）。
- 模擬考 `recordedFlag` 補寫與章節交卷先暫存皆僅操作瀏覽器 `localStorage`；跨分頁進度快取清除僅在真的送出作答或刪除資料時透過 `BroadcastChannel` 通知，不會產生額外輪詢。
- 實際查詢量反而因消除「別頁補送成功後重開模擬考成績頁重複送出」而減少重複 `record_answers` RPC。

---

## 5. 跟規格不同的地方與原因

- 無偏離規格。補充：`ChapterQuizRunner` 的「送出中」標記採 30 秒 TTL（`inFlightUntil`）搭配 `pagehide` 立即解除，兼顧「慢速連線不與背景補送重複送出」、「交卷後立刻關頁重開可立刻補送」與「分頁異常崩潰 30 秒後仍能自動恢復補送」三種情境。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項（#8 跨裝置版本戳、#10 資料庫事件 ID 去重、#11 離線作答時間依規格留待發布後統一設計）。
