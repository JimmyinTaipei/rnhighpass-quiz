# 批次 15：模擬考承接改成「確認後才存」、更新橫條不對新訪客顯示

> 建立：2026-12-08（Opus 審 12-07 批次 7～14 後提出）
> 交給：**Neon high**（牽涉登入與個人資料、未登入／過期／換帳號等邊界情況）
> worktree：`../rnhighpass-quiz-d`（port 3200），15a 從 `main` 開分支 `b15a-guest-adopt`，15b 從 15a 分支開 `b15b-changelog-banner`
> 流程照 [agent-workflow](../agent-workflow.md) 第三、四節：每包各自 commit、各寫 `docs/specs/reports/report-15a.md`／`report-15b.md`，最後寫 `report-batch-15.md`；**不合併、不部署**
> 不改資料庫、不寫 migration；3,000 人用量：兩包都只動 localStorage，Supabase 讀寫次數不能增加（`node scripts/supabase-usage-audit.mjs --strict` 0 新增）

---

## 15a：未登入模擬考成績要確認後才存進帳號

### 問題

13b 的 `resolveSessionForUser()`（`src/lib/mock-exam/session.ts`）規則是：已登入、該帳號這張卷沒有存檔、本機有 24 小時內「未登入已交卷」的同卷存檔 → **直接承接並寫入帳號**，不經使用者同意。

共用電腦（學校、圖書館、補習班）會出事：A 未登入考完離開，B 登入後點同一張卷，A 的作答與錯題就進了 B 的帳號。

### 要改成

1. **有登入意圖標記 → 自動承接（維持現在的體驗）**
   1. 成績頁的「登入儲存」卡片（`ResultView` 的 `loginNextPath` 區塊）按下 Google 登入時，先在 localStorage 寫一筆標記，key 建議 `mock-exam:adopt-intent:v1`，值含 `paperSlug`、`groupId`、`startedAt`、`finishedAt`、`createdAt`
   2. 不要改 `GoogleLoginButton` 的共用行為：用 `ResultView` 這裡的 wrapper 或新增一個選填 prop（例如 `onBeforeLogin`），其他地方的登入按鈕不受影響
   3. 登入回來後，`resolveSessionForUser()` 只在「標記存在、30 分鐘內、paperSlug／groupId／startedAt／finishedAt 都與 guest 存檔一致」時才回傳 `adoptedFromGuest: true`
   4. 標記在承接成功入帳後清除；過期或不一致的標記讀到就清除
2. **沒有標記、但本機有可承接的 guest 存檔 → 先問**
   1. 進到該卷頁面時，不自動承接；在確認頁（confirm phase）上方顯示一張卡片：
      - 標題：「這台裝置有一份還沒存進帳號的作答」
      - 說明：「{日期 時:分} 交卷，{答對數}／{題數} 題。如果是你本人作答，可以存進目前登入的帳號」
      - 按鈕：「存進我的帳號」（主要）／「不是我的，刪除」（次要）
   2. 按「存進我的帳號」→ 走現有承接流程（`adoptedFromGuest = true` → 寫入帳號 → 成功後 `clearMatchingGuestSession`）並進成績頁
   3. 按「不是我的，刪除」→ 只清那一筆 guest 存檔（`clearMatchingGuestSession`），留在確認頁
   4. 兩個都不按、直接開始新的一場 → guest 存檔保留不動（24 小時後自然不再提示）
3. **不變的部分**
   1. 帳號自己已有該卷存檔時，一律以帳號存檔為準，不提示、不覆蓋（現行邏輯）
   2. 已承接但還沒入帳成功的那場（`isSameSessionSnapshot` 為真）維持 `adoptedFromGuest: true`
   3. 考場站（`isMockOnly()`）完全不受影響
   4. `resolveSessionForUser()` 維持純讀取、StrictMode 安全；寫標記、清標記放在事件處理或 effect

### 順手修

`src/app/(exam)/mock-exam/(authed)/layout.tsx` 的註解還寫「主站各頁 requireUser 把關」，改成符合現況（主站開放未登入作答，存檔以 userId／guest 區隔）

### 驗收

1. 擴充 `scripts/test-mock-exam-guest.ts`（用現有的 `StorageLike` 假 storage），至少加：
   1. 有標記且一致 → 自動承接
   2. 有標記但過期（> 30 分鐘）／卷別不同／startedAt 不同 → 不自動承接、回傳「需要確認」
   3. 沒標記 → 回傳「需要確認」，不會 `adoptedFromGuest: true`
   4. 帳號自己有存檔 → 不提示
   5. 按刪除只清掉那一筆 guest 存檔，其他卷的 guest 存檔還在
2. dev server（3200）實際走：
   1. 未登入考完 → 成績頁按登入 → 回來直接顯示「已存進帳號」（截圖 1440 淺色）
   2. 未登入考完 → 從側欄登入 → 再進同一張卷 → 看到確認卡片（截圖）→ 按「不是我的，刪除」→ 卡片消失
   3. Google 登入在 dev 不方便時，可以用現有 dev 登入或測試帳號方式，回報寫清楚怎麼測的
3. `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`
4. 卡片樣式只用 token（[ui-system](ui-system.md)），文案用全形標點、句尾不加句號

---

## 15b：版本更新橫條不對第一次來的人顯示

### 問題

14a 的 `src/components/shell/ChangelogBanner.tsx`：localStorage 沒有 `rnhighpass:changelog-dismissed` 時就顯示最新一筆。發布當天每個新訪客都會看到「網站更新（12-07）：Google 登入改為…」，對新人沒有意義，還佔掉頂端位置

### 要改成

1. 讀到 dismissed key **不存在**（第一次在這台裝置開網站，或清過資料）→ 直接把最新版本鍵寫入 localStorage，**不顯示**
2. key 存在但不等於最新版本鍵 → 顯示（回訪的人看到新的更新，現行行為）
3. 注意 `useSyncExternalStore` 的 snapshot 不能在讀取時寫入；寫入放 `useEffect`，寫入前那一幀也不能閃出橫條（例如 client snapshot 在 key 不存在時回傳 latestKey）
4. 其他行為不變：在 `/changelog` 不顯示並自動標已讀、點連結或關閉標已讀

### 驗收

1. 無痕視窗第一次開首頁：不顯示橫條；重新整理仍不顯示
2. 在 DevTools 把 key 改成舊值（例如 `2026-12-06`）→ 重新整理 → 顯示；點關閉 → 消失
3. 截圖兩張（無橫條／有橫條，1440 淺色）
4. `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`

### 不在這包做

發布當天會把 `src/data/changelog.ts` 全部清掉、改成一筆「正式上線」（Opus 在發布步驟做，見 [launch-plan](../launch-plan.md) 第四節）。這包**不要**動 changelog 內容
