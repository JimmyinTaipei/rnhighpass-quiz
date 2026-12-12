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

## 審查

2026-12-12 Opus（非製作者）：**通過，已合併 main**

1. 權限：每個 action 經 `withNotes` → `canUseNotes`（dev mode＋admin、模擬考站關閉），user_id 只從 `getCurrentUser()` 取；client 端非 dev mode 不建 store、不發請求 ✅
2. SQL：讀、改、刪全部帶 `user_id = ?`；額度條件放在 INSERT／UPDATE 本身，觸發器維持 `note_usage`，改小一律允許 ✅
3. 刪除：Supabase RPC 成功後清 D1 三張表，失敗回「請再按一次」，binding 不存在略過 ✅
4. 渲染：自寫解析器、無 `dangerouslySetInnerHTML`；格式測試 13 項本機重跑通過 ✅
5. QuestionCard：只把詳解包進分頁，顯示條件等價，作答流程未動 ✅
6. 抽看截圖：三色深色模式、收藏本展開、額度兩種文案 ✅

附條件／之後處理：
- 收藏本每列標題目前是題目 id（例 105-1-基醫-1），規格寫「113-2 內外 第 12 題」的可讀格式；使用者實測時一起看要不要改
- `wrangler.jsonc` 的 `database_id` 仍是佔位字串：**下一次部署前必須先建 D1 並套 migration（規格第十三節），否則部署會失敗**
- `next dev` 會多啟動本機 D1 模擬，8 GB Mac 留意記憶體
- 額度文案：使用者看 ua-quota-a（按題）／ua-quota-b（按則）決定
