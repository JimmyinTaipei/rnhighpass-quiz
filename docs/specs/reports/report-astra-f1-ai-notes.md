# P1　AI 逾時與筆記收尾

2026-12-15　製作者 B（Astra high）　分支 `astra-f1-ai-notes`　程式 `043f09c4`　待 A 審查

## 改動

- `src/lib/ai/gemini.ts` 統一取消與逾時，含回應內文讀取及開發延遲
- `src/components/notes/AiAskPanel.tsx` 等待時標示秒數，以既有 alert 呈現三種訊息
- `src/components/notes/DraftGuards.tsx` 攔截同分頁站內連結，確認後沿用連結原行為
- `src/components/notes/Editor.tsx` 有未存內容才掛保護
- `src/components/ui/controls.tsx` 標記已自帶離開確認的分頁
- `src/lib/notes/format.ts` 解析分隔線並產生預覽
- `src/components/notes/NoteBody.tsx` 顯示分隔線與等寬可捲表格
- `src/components/notes/sample.ts` 預覽加入分隔線
- `src/components/notes/NotesProvider.tsx` 共用摘要三態與重試
- `src/components/notes/TargetNotesDrawer.tsx` 摘要成功後才分類
- `src/components/notes/QuestionNotes.tsx` 手動重試同時復原摘要
- `src/components/notebook/NotebookList.tsx` 確認伺服器或本機收下，失敗保留待送值與重試
- `src/components/ui/overlays.tsx` Menu 鎖定時保持可回焦
- `src/components/notes/SavedNote.tsx` 保留選單節點
- `src/components/notes/BookSection.tsx` 首次摘要失敗仍保留清單條件
- `src/components/notes/NotesBook.tsx` 摘要重試、登入、載入文案、跨頁通知與定位
- `src/lib/notes/actions.ts` 既有本人清單讀取接受選填定位 id
- `src/lib/notes/collection.ts` 從已排序的組別計算位置與預覽
- `src/components/notes/SpaceManager.tsx` 匯出失敗留在抽屜內
- `scripts/test-ai.ts` 計時器與斷線測試
- `scripts/test-notes-book.ts` 跨頁排序及純文字預覽回歸

## 重現與驗收

| 項目 | 原情境 → 修後驗證 |
|---|---|
| A13 | 請求懸置會鎖住下一問 → 測試計時器模擬 aimock=1 延遲 190 秒，快速 60 秒、仔細 180 秒前仍鎖定，到期解鎖，取消及斷線訊息不同，不重送。Chrome 以假身分與測試鍵、70 秒 mock 延遲加速計時，確認「原請求可能已計費」 |
| R7-01 | 修改後按側欄或底欄會換頁 → 1440 與 390 實點，均跳確認且先聚焦「繼續編輯」。頂欄返回同為連結，核對共用攔截路徑，未逐頁操作 |
| R7-03 | 分隔線顯示字元、末欄擠壓、預覽出現符號 → Chrome 確認 hr，1440／390 末欄 190／128px，頁面無橫溢。單測去除表頭分隔列等並保留負號 |
| 載入 | 清單未到顯示 0 組 → 核對只在本次結果成功後顯示科目組數，等待顯示讀取中 |
| A12 | 預載失敗全列未標記 → 核對錯誤時不建兩份清單，按重試才替換失敗 Promise，同時點擊共用一次請求 |
| B19 | 離線且儲存已滿仍隱藏 → 核對 written 與佇列實際項目，永久拒收或暫存失敗保留原值及重試，取消不確定不隱藏。補送底層測試通過 |
| B24 | 刪除取消後回焦失敗 → Chrome 以共用 SavedNote 開選單、刪除、取消，四組寬度及主題組合均回同一 DOM 節點 |
| B25 | 第 2 頁換色或置頂後找不到筆記 → 21 組測試以更新時間驗證移至第 1 頁，核對通知動作才換頁、展開及聚焦 |
| B26 | 摘要失敗無入口 → 核對原地重新讀取用量，保留初始化篩選，未授權可登入 |
| B27 | 抽屜外通知不可見 → 核對 download 回 false 立即停止，在 role=alert 說明失敗並可重新匯出 |

- `pnpm lint` 0 error，僅 table-merge 舊 warning。新 worktree 先 `npx next typegen` 產生路由型別後 `npx tsc --noEmit` 通過
- `node scripts/check-ui.mjs` 無增加，`node scripts/supabase-usage-audit.mjs --strict` 通過，新增查詢 0
- 鎖檔 esbuild 打包至暫存後 `node --test` 跑 test-ai 19/19、test-notes-book 6/6。另跑 `node scripts/test-notes-format.mjs`、`node scripts/test-notes-targets.mjs`（19/19）、`node --experimental-strip-types scripts/test-answer-outbox.ts`（29/29）通過
- `node scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports --shots …` 獨立 Chrome。截圖 `f1-p1-ai-1440-{light,dark}.png`、`f1-p1-draft-1440-light.png`、`f1-p1-draft-390-dark.png`、`f1-p1-notes-{1440,390}-{light,dark}.png`
- `node scripts/docs-sync-check.mjs` 共 82 頁，0 項需修正，直接對應頁均已更新，支援頁面不變

## 說明頁（docs/網站）

- UI/元件.md　鎖定行為
- UI/元件橫向比較.md　分頁保護與選單
- UI/動態效果.md　退場回焦
- UI/設計規範.md　保留選單
- 提示/操作結果通知.md　跨頁與匯出通知
- 同步/只存這台裝置的資料.md　暫存失敗
- 收藏/個人筆記.md　時限、草稿及 Markdown
- 收藏/收藏本.md　摘要、定位與復原
- 複習/錯題管理.md　標記失敗與重試

## 用量與交接

3,000 人正常流程新增 Supabase／D1 讀寫均 0。多頁沿用既有重讀，查看這則沿用換頁。若每人各手動重試一次，分別等同 3,000 次該摘要讀取、匯出或原標記操作，沒有背景輪詢。未連正式帳號實測寫入、拒收與清理，這些項目採本機測試及程式核對。模式名稱沿用介面的「仔細」。無 migration、無需使用者決定，待 A 審查 AI 與筆記路徑


## 審查

2026-12-15 A（Opus）：**通過，已合併 main `1f3a2701`，未部署**
- 自跑：`next typegen` 後 `tsc` 通過；quiz-return 9／answer-outbox 29／audit-2-quiz-safety 13／quiz-resume 11／quiz-utils 18、test-ai、test-notes-book 全過；`supabase-usage-audit --strict` 0 新增
- A13：逾時與取消共用一個 AbortController，`finally` 釋放 `pending`、清 timer、移除監聽，通過
- 刷新紅線：`answer-return.ts` 只對「本文件看過、已離開」的清單在確實寫入（ok／clamped／late）後設 dirty，返回時刷新一次；duplicate／unknown／rejected_reset 不觸發，通過
- 移出判定：改用 `appliedIds`（只含 ok／clamped），late 不再算已移出，通過
- R7-01：capture 階段攔截站內連結、確認後重放點擊，頂欄返回的 `router.back` 照常；瀏覽器實體返回鍵不在範圍（沿用作答攔截／beforeunload）
- 已知取捨：`/plan`、`/mistakes` 改用新元件後不再接跨分頁的刷新通知與刷新骨架（首頁、統計維持舊機制），可接受
- A 合併後改一句文案：「答對了（未更新這題的最新紀錄）」→「答對了（這題已有較新的作答紀錄，錯題狀態以最新為準）」
- 待部署後使用者實機：瀏海安全距（iPhone 橫向）
