# 批次 32c 報告：側欄偏好跨次記住、「到期錯題」副標

- 分支：`b32c-small-fixes`（從 `b32b-ui-login-fixes` 0ce7ea72 開，已 merge `b31-ui-review-2`，無衝突）
- 製作：Sonnet；不碰 Supabase、不部署

## 1. 側欄展開偏好改 localStorage
- `src/components/shell/AppSidebar.tsx`：`readPref`／`writePref` 改用 `localStorage`，key 不變（`sidebar-pinned:reading`、`sidebar-pinned:normal`）
- `readPref` 讀不到 localStorage 時再看一次 sessionStorage；讀到就搬進 localStorage 並刪掉舊值
- localStorage 不能用（拋錯）時回 null，等同沒選過；寫入失敗照舊靜默忽略
- 兩處註解已改成 localStorage

## 2. 「到期錯題」副標
- `src/lib/spaced-review.ts` 的 `describeDueBreakdown`：`錯題 N` → `到期錯題 N`，其他兩項不變，只有錯題時仍回 null
- 首頁與錯題本共用這個函式，只改一處

## 驗證
- `npx next typegen && npx tsc --noEmit`：通過
- eslint（兩個改動檔）：通過
- **沒有跑 `next build`**：硬碟可用 6.8 GB，低於 10 GB
- **沒有開 dev server、沒有截圖、沒有在瀏覽器實測**：規格裡的驗收（1024×1366 展開後重開仍展開、1440 預設展開、閱讀頁與其他頁分開記住、`/dev/*` 看副標）尚未實測，建議使用者或 Opus 在有空間時補測
- 沒有單元測試檔可跑，未新增

## 其他
- `HomeTodayCard.tsx` 第 21 行的註解仍寫「錯題＋…」，只是註解，未改

## Opus 驗收（2026-12-10，本機 dev＋無頭 Chrome，不用登入）

| 項目 | 結果 |
|---|---|
| 1440 寬沒選過 | ✅ 側欄 240px（展開） |
| 1024×1366 沒選過 | ✅ 68px（圖示列） |
| 1024 按展開 → 重新載入 | ✅ 寫入 localStorage `sidebar-pinned:normal=1`，重載後仍 240px |
| 閱讀頁分開記住 | ✅ 其他頁展開後，進 /chapters/392 仍是 68px，`sidebar-pinned:reading` 沒被寫 |
| 舊 sessionStorage 搬家 | ✅ 只放 sessionStorage=1 → 重載後 240px，已搬進 localStorage、sessionStorage 已刪 |
| 副標 | ✅ `describeDueBreakdown`：「到期錯題 2＋到期複習 1」；只有錯題時回 null |

沒跑 `next build`（硬碟 < 10 GB）。dev server 已關、`.next` 已刪
