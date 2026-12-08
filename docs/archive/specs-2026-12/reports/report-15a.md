# 15a 回報：未登入模擬考成績要確認後才存進帳號

- **日期**：2026-12-08
- **分支**：`b15a-guest-adopt`（自 `main` `bd38d05` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

---

## 1. 改了哪些檔

- `src/lib/mock-exam/session.ts`：新增 `ADOPT_INTENT_STORAGE_KEY`（`mock-exam:adopt-intent:v1`）、`ADOPT_INTENT_MAX_AGE_MS`（30 分鐘）、`AdoptIntent`、`saveAdoptIntent`、`loadAdoptIntent`、`clearAdoptIntent`、`isMatchingAdoptIntent`；擴充 `resolveSessionForUser()` 回傳 `pendingGuestAdoption` 與 `staleAdoptIntent`（維持純讀取、React StrictMode 安全），僅在存在 30 分鐘內且 `paperSlug`／`groupId`／`startedAt`／`finishedAt` 皆與本卷 guest 存檔相符的標記時才回傳 `adoptedFromGuest: true`，否則改回傳 `pendingGuestAdoption` 交由確認頁詢問；帳號既有存檔（進行中或已完成）與「已承接待補送（`isSameSessionSnapshot` 為真）」行為不變
- `src/components/ui/GoogleLoginButton.tsx`：新增選填 `onBeforeLogin?: () => void` prop，按下登入前呼叫，不改動其他登入按鈕既有行為
- `src/components/mock-exam/ResultView.tsx`：新增選填 `onBeforeLogin` prop 並轉傳給登入儲存卡片內的 `GoogleLoginButton`
- `src/components/mock-exam/MockExamSession.tsx`：成績頁按登入時透過 `onBeforeLogin` 寫入 `mock-exam:adopt-intent:v1`；過期或不一致標記於 `useEffect` 清除，承接成功入帳（含離線恢復 `online` 補送、0 題／已記錄旗標）或重考時一併清除標記；於 `ConfirmScreen` 上方新增使用 UI system token 的確認卡片（「這台裝置有一份還沒存進帳號的作答」＋交卷時間與答對數／題數＋「存進我的帳號」主要鈕／「不是我的，刪除」次要鈕），支援手動確認承接、只刪該卷 guest 存檔，以及直接開始新場次時保留 guest 存檔不動
- `src/app/(exam)/mock-exam/(authed)/layout.tsx`：更新註解，改為符合現況（主站開放未登入直接作答，存檔以 `userId`／`guest` 區隔）
- `scripts/test-mock-exam-guest.ts`：擴充至 10 項單元測試，補齊有標記且一致自動承接、無標記回傳需要確認、標記過期（> 30 分鐘）／`paperSlug` 不同／`groupId` 不同／`startedAt` 不同／`finishedAt` 不同／損壞 JSON 均回傳需要確認並標記 `staleAdoptIntent`、帳號已有存檔不提示、刪除只清該卷 guest 存檔等案例
- `docs/specs/reports/15a-mock-exam-auto-adopt-1440-light.png`（新增）：有登入意圖標記時回來自動承接並顯示「已存進帳號」提示條（1440 淺色）
- `docs/specs/reports/15a-mock-exam-confirm-adopt-1440-light.png`（新增）：無登入意圖標記時於確認頁上方顯示確認卡片（1440 淺色）

---

## 2. 驗收逐項結果

1. **單元測試**：
   - `node --experimental-strip-types scripts/test-mock-exam-guest.ts` → **10 / 10 通過**
2. **本機 dev server（port 3200）實測與截圖（`scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports`）**：
   - 測試方式說明：由於本機 dev 未設免 OAuth 測試登入頁且不寫入正式 Supabase，實測時在真實 `/mock-exam/115-3/BM` 走完未登入作答交卷（與點擊成績頁 Google 登入鈕寫入 `mock-exam:adopt-intent:v1`），再以暫時建立的 dev-only 預覽頁（固定 `userId="dev-test-user"` 與無資料庫寫入的 `submitAnswers` 模擬成功，驗收完畢已移除、未進 commit）驗證登入回來後的兩種分支：
     - **情境 A（成績頁按登入 → 自動承接）**：未登入作答 3 題並提前交卷 → 點「使用 Google 登入」確認寫入 `mock-exam:adopt-intent:v1`（`paperSlug: "115-3"`, `groupId: "BM"`, `startedAt`／`finishedAt` 與 guest 存檔完全一致）→ 進登入態頁面直接進入成績頁並顯示「已將這次模擬考作答儲存到你的帳號，答錯的題目已收進錯題管理」，`guest` 存檔與意圖標記均已清除、`user` scope 已寫入（`consoleErrors: []`, `exceptions: []`）。截圖：[15a-mock-exam-auto-adopt-1440-light.png](15a-mock-exam-auto-adopt-1440-light.png)
     - **情境 B（未經成績頁登入 → 確認頁先問 → 刪除）**：未登入作答 3 題交卷（不按成績頁登入鈕，並同時預置他卷 `115-3:FA` 的 guest 存檔）→ 進登入態頁面留在確認頁，上方顯示「這台裝置有一份還沒存進帳號的作答」卡片與「存進我的帳號」「不是我的，刪除」兩顆按鈕 → 按「不是我的，刪除」後卡片消失、`115-3:BM` guest 存檔刪除、他卷 `115-3:FA` guest 存檔保留不動（`consoleErrors: []`, `exceptions: []`）。截圖：[15a-mock-exam-confirm-adopt-1440-light.png](15a-mock-exam-confirm-adopt-1440-light.png)

---

## 3. 靜態檢查

- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `npx tsc --noEmit`：**0 errors**（先執行 `npx next typegen`）
- `node scripts/check-ui.mjs`：**通過**（0 項增加，Tailwind 預設字級 88／90 減少，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（59 處呼叫，白名單外 0 新增查詢）

---

## 4. 3,000 人時的讀寫量

- **Supabase 讀寫新增量：0**（`supabase-usage-audit.mjs --strict` 確認 0 新增查詢）。
- 登入意圖標記（`mock-exam:adopt-intent:v1`）與確認／刪除操作皆僅在瀏覽器 `localStorage` 完成；僅當使用者經成績頁登入或明確按下「存進我的帳號」時，才走既有的 `submitAnswers(rows, "mock")`（每卷 1 次 `record_answers` RPC，與現行相同）。

---

## 5. 跟規格不同的地方與原因

- 無偏離規格。細節說明：確認卡片的交卷時間格式採本機 24 小時制 `M/D HH:mm`（如 `12/8 09:54`），避免不同瀏覽器語系產出「上午／下午」字樣不一致。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項。
