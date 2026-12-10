# 批次 32c：側欄偏好跨次記住、「到期錯題」副標

- 規劃：Opus（2026-12-10）。來源：批次 31 回報的待決事項、`report-32b.md` 最後一節（Opus 登入驗證）
- 使用者 12-10：兩件都照 Opus 建議做
- 製作：**Sonnet high**
- 分支：在 worktree `../rnhighpass-quiz-h` 從 `b32b-ui-login-fixes`（0ce7ea72）開 `b32c-small-fixes`，**先 `git merge b31-ui-review-2`**（Opus 試算過沒有衝突），再做下面兩件。這樣 32a→32b→31→32c 會排成一條線，最後只要合併 b32c
- 不碰 Supabase、不部署。報告寫在 `docs/specs/reports/report-32c.md`，截圖放 `screens-32/32c-*.png`
- 硬碟可用空間 < 10 GB 時不跑 `next build`，只跑 `npx next typegen && npx tsc --noEmit` 和 eslint，並在報告裡寫明沒有 build。做完關掉 dev server、刪 `.next`，用中文回報

## 1. 側欄展開偏好改成跨次記住

- `src/components/shell/AppSidebar.tsx` 的 `readPref`／`writePref`：`sessionStorage` 改成 `localStorage`，key 不變（`sidebar-pinned:reading`、`sidebar-pinned:normal`）
- 舊資料：`readPref` 讀不到 localStorage 時，順便看一次 sessionStorage；讀到就搬進 localStorage
- localStorage 不能用時（無痕模式額度滿等）照現在 try/catch 的做法，當成沒選過
- 第 56、71 行附近的註解一起改成 localStorage
- 驗收：1024×1366 按展開 → 關掉分頁、重開網站 → 還是展開；1440 寬沒選過時預設展開；閱讀頁和其他頁分開記住，跟現在一樣

## 2. 「今天該複習」副標：錯題 → 到期錯題

- `src/lib/spaced-review.ts` 的 `describeDueBreakdown`：`錯題 ${mistake}` 改成 `到期錯題 ${mistake}`，其他兩項不變
- 首頁（`HomeLoggedIn.tsx`）和錯題本（`mistakes/page.tsx` 第 124 行）都用這個函式，改一個地方就好
- 原因：錯題本分頁寫「錯題（63）」，副標卻寫「錯題 62」，差的那 1 題是今天剛答錯、明天才到期的題，看起來像數字算錯
- 驗收：`/dev/*` 預覽頁或單元測試，副標顯示「到期錯題 N＋到期複習 M」；只有錯題時照舊不顯示組成
