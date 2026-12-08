# 批次 15 總回報（15a、15b）

- **日期**：2026-12-08
- **Worktree**：`../rnhighpass-quiz-d`（port 3200，已關 dev server 並刪 `.next`）
- **分支鏈**：`main` (`bd38d05`) → `b15a-guest-adopt` (`a1abdf2`) → `b15b-changelog-banner` (`989bae7`)
- **狀態**：已完成、已各自 commit 與寫單包回報；**未合併、未部署**，待 Opus 審核。
- **資料庫與用量**：不改資料庫、不寫 migration；兩包均僅動 `localStorage`，`node scripts/supabase-usage-audit.mjs --strict` 確認 **0 新增查詢**（總計維持 59 處呼叫）。

---

## 15a：未登入模擬考成績要確認後才存進帳號

- **Commit**：`a1abdf2`（分支 `b15a-guest-adopt`）
- **詳細回報**：[report-15a.md](report-15a.md)
- **改了什麼**：
  - `src/lib/mock-exam/session.ts`：新增登入意圖標記 `mock-exam:adopt-intent:v1`（30 分鐘有效，核對 `paperSlug`／`groupId`／`startedAt`／`finishedAt`）；`resolveSessionForUser()` 維持純讀取與 React StrictMode 安全，僅在標記存在且完全相符時自動承接（`adoptedFromGuest: true`），否則改回傳 `pendingGuestAdoption`（需要確認）與 `staleAdoptIntent`（交由 `useEffect` 清除過期或不一致標記）。
  - `src/components/ui/GoogleLoginButton.tsx`、`src/components/mock-exam/ResultView.tsx`：新增選填 `onBeforeLogin` prop（不影響其他登入按鈕），成績頁按 Google 登入前寫入意圖標記。
  - `src/components/mock-exam/MockExamSession.tsx`：確認頁上方新增使用 UI system token 的確認卡片（「這台裝置有一份還沒存進帳號的作答」＋交卷時間與答對數／題數＋「存進我的帳號」／「不是我的，刪除」）；支援手動承接入帳、精準只刪該卷 guest 存檔、直接開始新場次保留 guest 存檔不動；入帳成功或重考時一併清除意圖標記。
  - `src/app/(exam)/mock-exam/(authed)/layout.tsx`：更新註解符合主站現況。
  - `scripts/test-mock-exam-guest.ts`：擴充至 10 項單元測試涵蓋所有新舊邊界情境。
- **驗收**：
  - `node --experimental-strip-types scripts/test-mock-exam-guest.ts`：10／10 通過。
  - 本機 port 3200（`scripts/shot.mjs`）：於真實 `/mock-exam/115-3/BM` 完成未登入作答與點擊登入寫入意圖標記，並以暫時性 dev-only 預覽頁（驗收後已刪除，未進 commit，不碰正式 Supabase）實測兩種分支均通過、0 console error：
    - 成績頁按登入 → 自動承接並顯示「已存進帳號」，清除 guest 與意圖標記（[15a-mock-exam-auto-adopt-1440-light.png](15a-mock-exam-auto-adopt-1440-light.png)）
    - 未經成績頁登入 → 顯示確認卡片 → 按「不是我的，刪除」卡片消失且僅刪本卷 guest、保留他卷 guest（[15a-mock-exam-confirm-adopt-1440-light.png](15a-mock-exam-confirm-adopt-1440-light.png)）
  - `pnpm lint`（0 errors、1 既有 warning）、`npx tsc --noEmit`（0 errors）、`node scripts/check-ui.mjs`（通過，0 新增）、`node scripts/supabase-usage-audit.mjs --strict`（通過，0 新增）。
- **跟規格不同處**：無偏離；交卷時間採 24 小時制 `M/D HH:mm` 避免語系差異。
- **要決定的事**：無。

---

## 15b：版本更新橫條不對第一次來的人顯示

- **Commit**：`989bae7`（分支 `b15b-changelog-banner`）
- **詳細回報**：[report-15b.md](report-15b.md)
- **改了什麼**：
  - `src/components/shell/ChangelogBanner.tsx`：`useSyncExternalStore` 維持純讀取不寫入；首次造訪（`dismissedKey === null`）時不渲染橫條（首幀不閃出），並於 `useEffect` 將最新版本鍵寫入 `localStorage`；回訪者持有舊版本鍵仍照常顯示；`/changelog` 自動標已讀與點擊連結／關閉鈕標已讀行為不變；未更動 `src/data/changelog.ts`。
- **驗收**：
  - 本機 port 3200（`scripts/shot.mjs`）：
    - 清空 localStorage 首次開首頁：不顯示橫條且自動寫入最新鍵 `2026-12-07-b14`，重整仍不顯示（[15b-home-first-visit-no-banner-1440-light.png](15b-home-first-visit-no-banner-1440-light.png)）
    - 將 key 改為舊值 `2026-12-06` 後重整：顯示橫條，點關閉鈕後立即消失並更新為最新鍵（[15b-home-returning-with-banner-1440-light.png](15b-home-returning-with-banner-1440-light.png)）
  - `pnpm lint`（0 errors、1 既有 warning）、`npx tsc --noEmit`（0 errors）、`node scripts/check-ui.mjs`（通過，0 新增）、`node scripts/supabase-usage-audit.mjs --strict`（通過，0 新增）。
- **跟規格不同處**：無。
- **要決定的事**：無。
