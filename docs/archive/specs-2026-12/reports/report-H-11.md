# H-11 回報：登入狀態讀到之前不消耗登入提示

分支：`h-11-viewer-ready`（從 `h-10-sidebar-scroll` 開）

## 1. 改了哪些檔

- `src/lib/login-hints.ts`：`claimLoginHint` 與 `claimFirstWrongHintForScope` 新增選填參數 `options?: { ready?: boolean }`；當 `ready === false` 時直接回傳 `false`，不寫入 `localStorage`、也不鎖住同頁 `claimedWrongScopes`
- `src/components/quiz/QuestionCard.tsx`：沿用 `ViewerProvider` 既有的 `loading` 旗標（`viewerReady = !viewer.loading`）；`/api/me` 尚未回傳前不呼叫 `claimFirstWrongHintForScope` 也不顯示第一次答錯的登入提示
- `src/components/quiz/ChapterQuizRunner.tsx`：沿用 `viewerReady = !viewer.loading`；未 ready（或 `viewer.loggedIn` 已為 true）時不呼叫 `claimLoginHint("wrong" | "result")`，也不顯示結果頁登入提示
- `scripts/test-login-hints.ts`：補第 6 項測試，驗證 `ready: false` 時不消耗額度、不寫入 `localStorage`，且 `ready: true` 後同一頁面範圍仍可正常領取一次

## 2. 驗收逐項結果

- `node --experimental-strip-types scripts/test-login-hints.ts`：輸出 `ALL login-hints tests passed!`（含 H-11 未 ready 不扣額度測試）
- 無畫面視覺變更，不需截圖

## 3. 檢查指令結果

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs`）
- `npx tsc --noEmit`：通過（0 errors）
- `node scripts/check-ui.mjs`：通過（沒有增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增查詢）

## 4. 3,000 人時的讀寫量

- 純前端旗標檢查與 `localStorage` 保護，無新增任何資料庫或 API 讀寫（0 讀 / 0 寫）

## 5. 跟規格不同的地方與原因

- `ViewerProvider` 原本已有 `loading: boolean`（第一次 `/api/me` 結束才變 `false`，失敗亦同），依規格第 1 點直接沿用 `!viewer.loading`，未另增重複欄位

## 6. 需要 Opus 或使用者決定的事

- 無
