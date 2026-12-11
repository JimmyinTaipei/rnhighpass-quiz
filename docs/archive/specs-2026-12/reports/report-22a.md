# 批次 22a 回報：批次 21 盤點待決事項

- 規格：[batch-22.md](../batch-22.md) 22a｜分支 `b22a-followups`（從 main `3f6f285`）｜worktree `../rnhighpass-quiz-h`（port 3400）｜2026-12-09
- 不合併、不部署、沒碰 Supabase

## 六項結果

| # | 項目 | 結果 | 檔案 |
|---|---|---|---|
| 1 | 首頁 Hero 主要動作在左，列為例外 | 做了；`ui-system.md` 第十三節第 5 點加例外，並把原本「待決定」的字樣拿掉 | `docs/archive/docs-2026-12/ui-system.md` |
| 2 | 比較表頁首圖示順序 | 做了；改成 `[匯出 PDF] [回報旗子] [收藏星號]`，兩個表格頁（考題表、知識庫表）共用同一個版面元件，一起改好。實測順序：匯出 PDF、回報錯誤、收藏這張表格 | `TableDetailLayout.tsx` |
| 3 | 手機頂欄不加放大鏡 | 做了；理由寫進 `ui-system.md` 第十四節 | `docs/archive/docs-2026-12/ui-system.md` |
| 4 | 卡片內一鍵刪除補確認視窗 | 做了，見下 | 3 個元件 |
| 5 | 作答頁交卷／離開對話框取消鈕改 `plain` | 做了（現況原本是預設的 `gray`）；另外「切換答案顯示方式」確認視窗的取消鈕也是 `gray`，一起改成 `plain` 讓同檔一致 | `ChapterQuizRunner.tsx` |
| 6 | `/search` 即時搜尋＋搜尋鈕並存 | 沒改程式；理由寫進 `ui-system.md` 第十四節 | `docs/archive/docs-2026-12/ui-system.md` |

### 第 4 項：確認視窗細節

所有確認視窗：取消在左（預設焦點）、刪除紅色（`danger`）在右，文字寫清楚刪了什麼、能不能復原。

| 位置 | 觸發 | 文字重點 |
|---|---|---|
| `AnswerOutboxSync`（無法儲存的作答） | 單筆「刪除」＋底部「全部刪除」 | 「這些作答只存在這台裝置，刪除後不會記進你的作答紀錄和統計，也無法復原」；標題依筆數寫「刪除這題作答？」或「刪除這 N 題作答？」 |
| `GuestPlanAdoptCard`（未登入建立的考試目標） | 「都不是我的，刪除」＋兩處「刪除本機這筆」 | 「會刪掉這台裝置上未登入時建立的…考試目標，無法復原。已經在你帳號裡的目標不受影響」 |
| `MockExamSession`（模擬考訪客作答承接卡） | 「不是我的，刪除」 | 「這份還沒存進帳號的作答會從這台裝置刪掉，成績和答案都不會保留，也無法復原」；用模擬考原本的 `ConfirmDialog`（`danger`、焦點在取消、Esc 取消） |

**超出規格的地方（請留意）：**
- `AnswerOutboxSync` 的「全部刪除」也加了確認：它丟的資料比單筆更多，不加反而更不一致
- `GuestPlanAdoptCard` 的兩個「刪除本機這筆」也加了確認：同一張卡的同類動作
- 規則同步寫進 `ui-system.md` 第十三節新的第 6、7 點（卡片內刪除先確認；確認視窗取消鈕一律 `plain`，作答頁底部面板的「繼續作答」不是確認視窗，維持 `gray`）

## 驗收

| 指令 | 結果 |
|---|---|
| eslint | 0 error，1 個舊 warning（`scripts/table-merge.mjs`） |
| `tsc --noEmit` | 過 |
| `node scripts/check-ui.mjs` | 沒有增加（`ui-baseline.json` 沒動） |
| `supabase-usage-audit.mjs --strict` | 通過 |
| `scripts/test-*.ts`（14 支）、`scripts/lib/*.test.mjs`（5 支） | 全過（Node 22.19） |

環境備註：專案測試要用 Node 22（`~/.nvm/versions/node/v22.19.0`），系統預設 Node 20.13 跑不了 `--experimental-strip-types`；`pnpm` 不在 PATH，改用 `node_modules/.bin` 的 eslint。

## 截圖與沒驗證到的事

截圖在 `screens-22/`（電腦版 1440 寬，`shot.mjs`）：
- `22a-table-detail.png`：比較表頁首圖示順序
- `22a-quiz-leave-dialog.png`：離開對話框；實測 `dialog[open]` 內按鈕依序是「繼續作答、離開」，預設焦點在「繼續作答」，取消鈕是文字鈕（`plain`）

**沒驗證到（本機登入不了）：** 三個刪除確認視窗的實際畫面。`AnswerOutboxSync` 需要登入加伺服器拒絕過的作答、`GuestPlanAdoptCard` 需要登入加本機有未登入目標、模擬考承接卡需要登入加訪客作答。這三個都只有 tsc／lint 加程式確認；`Dialog` 與 `ConfirmDialog` 是全站既有元件，焦點行為已用離開對話框實測。合併前請在登入狀態點一次。
