# Sonnet 批次 E 總回報

製作：Sonnet（12-11）。worktree `../rnhighpass-quiz-d`，分支接分支：`sonnet-E1`（從 main `7cde2bfc`）→ `sonnet-E2` → `sonnet-E3` → `sonnet-E4`。**沒有合併、沒有部署、沒有碰 Supabase、沒有寫 migration**。熱點檔（`ChapterQuizRunner.tsx`、`answer-outbox.ts`、`MockExamSession.tsx`、`actions.ts` 的 `submitAnswers`／`deleteMyData`）都沒動（`actions.ts` 只動 `updateReportStatus`）

| 包 | commit | 內容 | 報告 | 審查要求 |
| --- | --- | --- | --- | --- |
| E1 | dd5b2976 | 趨勢長條圖改刻度虛線（`BarPlot`、`niceTicks` 附測試） | report-E1.md | 自審 |
| E2 | 89a1f783（之後有修改 commit） | 國考橫條加「刪除這個目標」（學校考試不做詢問條，使用者 12-11 決定） | report-E2.md | **非製作者審**（刪除目標） |
| E3 | 03864446 | 使用說明「資料存在哪裡」對照表＋設定頁連結 | report-E3.md | 自審 |
| E4 | 2655ce17 | D-3、D-6、D-8～D-12 | report-E4.md | **D-8、D-9 非製作者審** |

## 共同驗收（E4 結束時）

`pnpm lint` 0 error；`npx tsc --noEmit` 乾淨；`node scripts/check-ui.mjs` 沒有增加；`node scripts/supabase-usage-audit.mjs --strict` 通過；`node --experimental-strip-types scripts/test-bar-chart.ts` 9 passed；`docs-sync-check` 的「待檢查」已逐頁看過，需要的都改了。0 新增查詢

## 沒辦法自己驗的（審查請走一次）

- E2：用有「過期國考目標」的帳號登入，按橫條的「刪除這個目標」走一次
- E4 D-8：管理者頁面開著、學生撤回後按儲存；D-9：離線按登出；D-10：知識面板開著時拖視窗過 768px

## 跟規格不同／要知道的

- E1 的 >10 刻度採「步距 1／2／5×10ⁿ、上緣 = 2×步距」；首頁「這週」卡因上下內距約高 14px
- E2 不做學校考試詢問條（學校考試考完自動歸到「已結束」，使用者決定）
- E3 規格的「字級」設定程式裡沒有，已以程式為準
- E4 D-11 用「最近載入或儲存的值」而不是 prop 重設
- 截圖都在 `docs/specs/reports/E*.png`，部署後依 agent-workflow 第三節第 6 點刪

## 收尾狀態

- dev server 已關閉（見下）、worktree `../rnhighpass-quiz-d` 還在（合併後請 `git worktree remove`）、沒有未 commit 的改動
- 需要使用者決定的事：無

## 審查

- 審查人：Opus（A），2026-12-11
- E1 通過（自審＋抽看 bar-chart diff；`node --experimental-strip-types scripts/test-bar-chart.ts` 9 個通過）。長條改成按鈕，整張卡可點的首頁「這週」卡：按鈕有 `relative`，會蓋在卡片連結上，可點
- E2 通過（非製作者審）：刪除走既有 `deleteNationalPlan`，有確認對話框、送出中不能關，失敗時顯示原因；只在考試日已過（`isExamDatePast`）才出現。學校考試依使用者決定不詢問
- E3 通過（自審）
- E4 通過（D-8、D-9 非製作者審）：D-8 `.neq("status","withdrawn")`＋0 列時多查一次，只在少見路徑多一次讀取；D-9 Supabase 登出遇網路錯誤會回 error 且不清本機登入，現在失敗時不清資料、不廣播，正確；D-10 改用 `useSyncExternalStore` 訂閱 768px 變化
- main 上 tsc、lint（只剩舊的 1 個 warning）、check-ui 通過
- 未實際操作（無測試帳號）：國考目標過期刪除、離線登出、面板開著拉過 768px → 列入封測表 T15，部署後由使用者走
