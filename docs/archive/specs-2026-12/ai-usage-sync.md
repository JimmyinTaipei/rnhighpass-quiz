# AI 用量與預算跟著帳號走（ai-usage-sync）＋處理時間正計時

> 建立：2026-12-15 A（Opus）。使用者回報：同一帳號在 Safari 看得到本月 AI 用量，iPad、新登入的瀏覽器看不到，預算也回到預設。使用者選定「全部存 D1、跟帳號走」
> 製作：Codex Astra high，分支 `astra-ai-usage-sync`。熱點檔：`src/lib/ai/usage.ts`、`src/components/notes/AISettings.tsx`、`src/components/notes/AiAskPanel.tsx`、`src/lib/notes/db.ts`（刪除清單）

## 一、目的

AI 用量（當月各模式次數、估價、80%／100% 提醒進度）與設定（預算、預設模式）改存 D1，同一帳號在任何裝置看到同一份。目前只存 `localStorage` 的 `ai:usage:v1:<uid>`（[usage.ts](../../../src/lib/ai/usage.ts)），這是 U2a 決策第 5 點的原設計，這次改掉

## 二、做法

1. **D1 migration `database/d1-notes/migrations/0004_ai_usage.sql`**（只寫檔、本機測，**不套遠端**，A 審後套）
   - `ai_prefs(user_id TEXT PRIMARY KEY, mode TEXT NOT NULL CHECK (mode IN ('fast','careful')), budget INTEGER NOT NULL CHECK (budget > 0), updated_at INTEGER NOT NULL)`
   - `ai_usage(user_id TEXT NOT NULL, month TEXT NOT NULL, fast INTEGER NOT NULL DEFAULT 0, careful INTEGER NOT NULL DEFAULT 0, micro INTEGER NOT NULL DEFAULT 0, notified INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id, month))`
   - 欄位名可調，但要能做到下面的原子累加；不放問題或回答內容、不放金鑰
2. **伺服器動作**（放 `src/lib/ai/` 或 `src/lib/notes/` 旁，沿用筆記的 `withNotesAccount` 取帳號與 `expectedUserId` 核對，SQL 只用伺服器 UID）
   - 讀：一次回傳本月用量＋設定（沒有列就回預設 NT$300、fast）
   - 回答完累加：`INSERT … ON CONFLICT(user_id, month) DO UPDATE SET fast = fast + ?, …  RETURNING`，**不可讀後整份寫回**（兩台裝置同時問會互蓋）。月份由伺服器依台灣時間算，不信任前端
   - 提醒進度：80%／100% **每帳號每月各一次**（跨裝置也只跳一次）。用條件更新 `SET notified = ? WHERE notified < ?`，有更新到的那次才回傳要提醒
   - 改預算／模式：upsert `ai_prefs`，驗證預算為正整數、有合理上限
   - 單次累加的 `micro` 要有上限檢查（防亂送大數）
3. **前端**
   - `AISettings`、`AiAskPanel` 改讀伺服器資料；`localStorage` 可留作顯示快取（先顯示快取再換成伺服器值），但以伺服器為準
   - 寫入失敗不擋回答：把這次增量存在本機待送，下次打開面板或下一次回答時補送；補送成功才清
   - **舊資料搬移**：同帳號同裝置第一次連上時，若本機有「當月」次數且沒有「已上傳」記號，把當月數字以累加方式上傳一次，然後記號；預算／模式只在伺服器還沒有 `ai_prefs` 時才上傳本機值，有就以伺服器為準
4. **刪除我的資料**：`clearMyNotes` 的批次加上兩張新表（`results.length === 4` 改成對應數量），B01 的預檢不變；登出仍不清（與現行規則同）

## 三、不做

- 不改 AI 呼叫本身、不經伺服器轉送問題、不碰 Supabase 資料表
- 不追 Google 實際帳單；畫面維持「依牌價估算，非實際帳單」的說明
- 不做歷史月份報表（舊月份資料留在表裡即可）

## 四、驗收

1. 本機記憶體 SQLite 測試：兩個並行累加不互蓋；跨月自動新列；80%／100% 並行兩次只有一次回傳提醒；跨帳號讀寫被拒；刪除我的資料清掉兩表
2. 舊資料搬移：本機有當月 5 次 → 上傳一次後重整不再重複加；第二台裝置本機為 0 不影響
3. 寫入失敗（模擬 D1 錯）時回答照常顯示、待送保留、下次補上
4. tsc、lint、check-ui、`supabase-usage-audit --strict`（新增 0）、docs-sync-check、既有 `test-ai.ts`、`test-highlights-d1.mjs`、`test-notes-*` 全過
5. 截圖：設定頁用量與預算（淺深色 1440）

## 五、3,000 人用量

- Supabase：0 新增資料表查詢（帳號用既有 `getUser`，與筆記相同）
- D1：每次 AI 回答 1 次寫入（加偶爾的提醒更新）；打開 AI 面板或設定頁 1 次讀取。3,000 人 × 每天 10 題 ≈ 每天 3 萬寫入、數萬讀取，在 Workers Paid 額度內
- 儲存：每人每月一列、每人一列設定，可忽略

## 六、要同步改的文件

- `docs/網站/同步/只存這台裝置的資料.md` 刪掉 `ai:usage:v1` 那段的「本機」說法，移到 `跟帳號走的資料.md`
- `docs/網站/基本運作/刪除我的資料.md`、`額度與容量.md`、`docs/specs/U2a-AI問答決策筆記.md` 第 5 點
- 隱私頁（`src/app/(site)/privacy/page.tsx`）如有寫「AI 用量只存裝置」要改成「AI 用量與預算數字存在帳號（不含問答內容與金鑰）」；文案改動回報給 A 看

## 七、同包：AI 處理時間改正計時（12-15 使用者要求）

`AiAskPanel` 與 `AISettings` 同為熱點檔，併在這包做

1. 送出後按鈕從「回答中（最多 N 秒）」改成正計時，例如「回答中 12 秒（最多 60 秒）」，每秒更新；計時用獨立小元件（比照 `ElapsedClock`），不要讓整個面板每秒重繪
2. 回答完成後，在回答下方的小字顯示「本次 N 秒」（逾時、取消、失敗也顯示實際等了幾秒）
3. 計時從真正送出請求開始，到收到回應或中止為止；只存在畫面，不寫入 D1、不記錄
4. 估計秒數（`estimatedSeconds`，12-15 A 已改 20／30）保留在模式選擇處
5. 驗收：淺深色 1440 截圖「回答中」與「本次 N 秒」各一張；`aria-live` 不要每秒朗讀（只在完成時朗讀一次）
