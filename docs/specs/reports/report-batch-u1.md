# U1 個人筆記第一版交接

2026-12-12 Astra（B 製作）交 Opus（A 審查）。程式已完成，待非製作者審核。工作目錄 `../rnhighpass-quiz-d`，依序從 main 的 dcb958e1 接續。最後一個功能 commit 為 7308ab80，其後只有本回報與 checklist 狀態

## 各包

| 包 | 分支及 commit | 改動與驗收 | 差異與待決定 |
| --- | --- | --- | --- |
| [U1-0](report-U1-0.md) | astra-u1-0 · 6ec15075 | 主站本機 D1、身份、容量、格式、刪除。migration、假帳號隔離、並行競爭、超額縮小、清除三表、原四頁正常 | 同一 batch 由觸發器按實際異動更新彙總。只測本機 D1，沒有呼叫正式刪除 RPC。隱私聲明草稿見分包 |
| [U1-a](report-U1-a.md) | astra-u1-a · ab935020 | 題目分頁、快取、編輯、確認與提示。預覽七狀態、增修刪、中文組字和純文字貼上通過 | 無正式登入。採用 /dev/quiz?notes=1、既有預覽頁和跨頁暫時假資料。受保護的練習路由以共用 runner 驗證，真機與正式帳號待實測 |
| [U1-c](report-U1-c.md) | astra-u1-c · 7308ab80 | 收藏本聚合、篩選、分頁、返回、設定額度與匯出。25 題 27 則下載檔在篩選後雜湊仍一致。300 則搜尋三輪中位數 442、190、353 ms | 收藏本用 /dev/favorites?tab=notes，額度畫面暫用假用量。VS Code 內建預覽輸出以 shot.mjs 擷取內容區。最終複核讓答對後不必先展開詳解也能切筆記。文案先按則，另有按題版本供選擇 |

## 建議抽查

1. `src/lib/notes/access.ts` 與 `actions.ts`，所有入口先驗權，未開放與考場站不接觸 D1。預設 NOTES_PUBLIC 為 false
2. `repo.ts` 的容量條件、`0001_init.sql` 觸發器及 `deleteMyData` 的已驗證 ID。清除資料不限 DEV，RPC 成功後才清 D1，D1 失敗需重試
3. `git diff -w main -- src/components/quiz/QuestionCard.tsx`，只改揭曉後的呈現。作答事件、計時和離開存檔維持原流程
4. [三色筆記](ua-some-dark-390.png)、[編輯器](uaf-paste-light-390.png)、[答對收合](ucheck-correct-light-390.png)、[刪除確認](uaf-confirm-dark-390.png)、[收藏本展開](uc-expanded-dark-390.png)、[設定額度](uc-settings-light-390.png)、[匯出檔](多保命筆記-20261212.md)、[預覽](uc-markdown-light-1440.png)
5. 額度文案比較 [按題](ua-quota-a-light-390.png) 與 [按則](ua-quota-b-light-390.png)。尚未開放學生，未把未來額度政策放入隱私頁

## 驗收與 3,000 人用量

- pnpm lint 只有 table-merge.mjs 舊警告，npx tsc --noEmit 通過，check-ui 無新增，supabase-usage-audit --strict 64 處既有呼叫、0 新增，docs-sync-check 68 頁、0 項需修正，格式測試 13 項通過。詳見[個人筆記說明](../../網站/收藏/個人筆記.md)
- 174 張 PNG 已檢查 1440、390 寬度與配對，筆記畫面均有淺深色。最終同頁初始 JS 增加 4,359 bytes，編輯時才多載入約 141.7 KiB gzip，詳見 [Network 量測](ucheck-network-light-1440.png)。只測 Next dev
- 開放後按每人 300 則、每日 20 頁、10 次展開、5 次寫入及 2 次收藏本，約 2,030 萬列讀取、3 萬列資料寫入，索引另計。額外篩選、翻頁、匯出每次再讀約 300 列。估算含新增驗權，DEV 有既有 admins 查驗，分項見 U1-c

## 交接狀態

沒有合併或部署，未跑 build，未操作線上 Cloudflare 資源，未寫正式 Supabase。保留主站 database_id 佔位字串，exam 無 NOTES_DB。本機 3200 已關閉，.next 已刪除，暫時測試入口與跨頁測試資料已撤下，保留 worktree 供審查

下一步由 Opus 審查及安排登入實測，部署準備照規格第十三節進行。收工磁碟約剩 2.8 GiB，尚未達規格部署空間。沒有需要製作者先決定的阻塞事項
