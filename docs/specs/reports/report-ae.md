# 作答事件化、36-2、D-7 製作回報

2026-12-12 Codex（B 製作者）。指定工作樹開工時乾淨，`codex-ae-1` 合併 `main` 的 `0bf09d9c` 後實作。AE-1 為 `90e0dfa6`，AE-2 為 `295bbc39`，狀態待審。

**0028 只在本機 PGlite 執行。** 瀏覽器驗收使用 3500 的 Next.js dev server 與 3501 的合成帳號測試服務。正式資料庫未連線，未使用 Supabase MCP。

## 1. 改動檔案

- `database/migrations/0028_answer_events.sql` 加入事件 RPC、重置表、每題第 8 格與連對位元
- `database/migrations/test_0028_answer_events.sql` 驗證時間校正、遲到、去重、刪除、標記、權限與兩支 RPC 的排序和上限
- `database/migrations/test_0022_r1_hardening.sql`、`database/migrations/test_0027_answer_marks.sql` 對齊狀態陣列的新增格與內部位元。逐條變更見第 2 節
- `src/lib/answer-grading.ts`、`src/lib/actions.ts` 服務端重新評分後附 `t`、`k`，核對逐筆結果，保留一處舊庫相容分支
- `src/lib/answer-outbox.ts`、`src/components/shell/AnswerOutboxSync.tsx` 以事件為單位保存、搬移、補送與處理失敗清單
- `src/lib/answer-marks.ts`、`src/lib/answer-state.ts` 將資料庫位元 64 留在儲存層，維持既有使用者可設定的標記
- `src/components/quiz/QuestionCard.tsx` 保存首次送出的點選時間，手動重試沿用
- `src/components/quiz/ChapterQuizRunner.tsx` 依點選時間送出，加入兩個離開選項及各題的儲存狀態提示
- `src/components/mock-exam/MockExamSession.tsx`、`src/lib/mock-exam/session.ts`、`src/lib/mock-exam/use-session-lock.ts` 保存每題點選時間，讓同份模擬考接手及回復最新存檔
- `src/lib/db-errors.ts` 移除刪除資料的七表退路，核對單一 RPC 回傳的帳號
- `scripts/supabase-usage-audit.mjs` 辨識新 RPC 為個人作答寫入
- `scripts/test-answer-outbox.ts`、`scripts/test-launch-hardening.ts`、`scripts/test-w1-error-marking.ts` 核對事件配對、舊佇列搬移及更新後的刪除、標記行為
- 五份功能說明頁見第 7 節

## 2. 規格第五節驗收

| 驗收 | 結果 | 驗證方式 |
| --- | --- | --- |
| 1. `test_0028` | 通過 | PGlite 自 0001 至 0028 依序建立測試庫，先跑 `test_0028_answer_events.sql`。測試內用觸發器實測跨卷寫入順序 |
| 1. 0016、0022、0023、0027 | 通過 | 0028 後重跑三份既有 SQL。0016 無獨立測試檔，依 D1 原驗收清單用本機交易重建同日、跨日、帳號隔離及 2,500 筆原始作答與彙總比對 |
| 2.1 同一題離線做兩次後上線 | 通過 | 用實際 v3 的入列、補送及評分程式接本機 PGlite，模擬離線時先答錯 B、再答對 A。兩筆均進佇列，臺北當天活動為 1 對 1 錯，最近選項為 A |
| 2.2 A 離線、B 刪除、A 上線 | 通過 | 分開兩份本機儲存模擬 A、B。同一測試帳號由 B 呼叫 `delete_my_data`，A 補送結果為重置拒收，佇列清空，兩張作答表仍為空 |
| 2.3 兩分頁續答及接手 | 通過 | 本機 Chrome 使用同一份模擬考存檔測 Web Locks 及停用 Web Locks 的短鎖退路。B 顯示接手提示，接手後讀得 A 已選的答案，A 顯示提示並停止作答 |
| 2.4 答對後標記不確定 | 通過 | 在 Chrome 答對後按「不確定」再取消，直接核對 PGlite 第 2 格為 0 → 1 → 0 → 1。另用 SQL 驗證重複送同一標記只調整一次 |
| 2.5 交卷後對答做三題後離開並記錄 | 通過 | 從本機章節作答進入，選完三題後按「離開並記錄已做的 3 題」。確認新 RPC 收到三筆不同點選時間及對應事件鍵，PGlite 活動增加三題。改選「離開，不記錄」後統計維持 |
| 3. lint、typegen、tsc、UI、用量稽核 | 通過 | 輸出摘要見第 3 節 |
| 4. migration、相容及容量 | 通過 | 0028 重點和雙版本驗證如下，容量見第 4 節 |

### 0028 重點與雙版本相容性

- 每題第 8 格保存自臺北時間 2026-01-01 起算的秒數。5 格、7 格舊值可讀，被寫入或改標記的題才補齊
- `record_answers(jsonb)` 維持整數介面，沿用伺服器日期且忽略事件欄位。`record_answer_events(jsonb)` 逐筆回 `{k,status}`。兩支共用批次格式驗證與依考卷排序的寫入流程，每批最多 500 筆
- 新 RPC 先校正超過 30 天／5 分鐘的作答時間，再查重置截止。相同秒數去重，晚到事件只計實際作答日、活動與累計答錯，較新的題目狀態保留。事件和刪除共用使用者交易鎖，避免刪除與補送交錯留下舊資料
- `delete_my_data` 同一交易清除七張表並更新 `user_data_resets`。重置表開啟 RLS，使用者角色無直接讀寫權
- 答對增加連對時記內部位元 64。打開不確定會扣回本次加分，當日答對取消不確定時照規格恢復加分。標記 RPC 拒收用戶傳入的 64，回傳公開的標記值
- PGlite 0027 基準驗過舊 RPC 回整數、寫出 7 格且事件函式未建立。0028 後驗過相同舊呼叫仍回整數並寫 8 格，也驗過無視 `t`、重置和去重。瀏覽器本機服務模擬 `PGRST202`，新版 server action 改呼叫舊 RPC，送出的資料沒有 `t`／`k`，畫面顯示已儲存
- 無既有點選時間的舊模擬考存檔，以其原交卷時間作為穩定的補送時間。獨立題卡每次點選建立時間，該次手動重試保留原值

### 舊 SQL 測試斷言逐條變更

以下均為現行檔案行號。兩檔只另宣告 `event_second`，表示交易內伺服器時間換算後的第 8 格。

| 檔名與行號 | 原本的 `jsonb_build_array` 參數 | 改後 | 原因 |
| --- | --- | --- | --- |
| `test_0022_r1_hardening.sql:431` | `1, 0, 1, test_day, 'C'` | `1, 0, 1, test_day, 'C', 0, 0, event_second` | 原有 5 格全部保留。加上 0027 的秒數／標記預設與 0028 第 8 格，維持全陣列等值 |
| `test_0022_r1_hardening.sql:434` | `0, 0, 1, test_day, 'D'` | `0, 0, 1, test_day, 'D', 0, 0, event_second` | 原有 5 格全部保留。加上 0027 的秒數／標記預設與 0028 第 8 格，維持全陣列等值 |
| `test_0027_answer_marks.sql:83` | `0, 0, 1, today - 3, 'B', 0, 6` | `0, 0, 1, today - 3, 'B', 0, 6, 0` | 改舊題標記時補第 8 格為 0 |
| `test_0027_answer_marks.sql:94` | `1, 1, 0, today, 'A', 0, 0` | `1, 1, 0, today, 'A', 0, 64, event_second` | 第 8 格為伺服器時間，本次加連對設 64 |
| `test_0027_answer_marks.sql:119` | `0, 0, 2, today, 'C', 45, 0` | `0, 0, 2, today, 'C', 45, 0, event_second` | 答錯改寫第 8 格 |
| `test_0027_answer_marks.sql:145` | `1, 2, 1, today - 2, 'A', 20, 1` | `1, 2, 1, today - 2, 'A', 20, 1, event_second` | 猜對改寫第 8 格，標記維持 1 |
| `test_0027_answer_marks.sql:152` | `1, 3, 1, today - 1, 'A', 11, 0` | `1, 3, 1, today - 1, 'A', 11, 64, event_second` | 第 8 格為伺服器時間，跨日加連對設 64 |
| `test_0027_answer_marks.sql:159` | `1, 0, 0, today, 'C', 30, 1` | `1, 0, 0, today, 'C', 30, 1, event_second` | 首次猜對改寫第 8 格，標記維持 1 |
| `test_0027_answer_marks.sql:175` | `0, 0, 1, today, '', 18, 0` | `0, 0, 1, today, '', 18, 0, event_second` | 「不會」改寫第 8 格 |
| `test_0027_answer_marks.sql:208` | `0, 0, 1, today, '', 18, 2` | `0, 0, 1, today, '', 18, 2, event_second` | 改錯因時保留第 8 格 |
| `test_0027_answer_marks.sql:267` | `0, 0, 2, today, 'C', 45, 26` | `0, 0, 2, today, 'C', 45, 26, event_second` | 改錯因時保留第 8 格 |
| `test_0027_answer_marks.sql:273` | `0, 0, 2, today, 'C', 45, 128` | `0, 0, 2, today, 'C', 45, 128, event_second` | 改手滑時保留第 8 格 |

### 36-2 Git 歷史

`37ee57c8` 把「記錄已作答」勾選框移進 Dialog。`4ce4489d` 為已登入立即對答啟用逐題儲存，交卷後對答仍有勾選框。查過的 Git 歷史無法佐證曾因換裝置錯亂移除該選項。本次以兩個按鈕取代勾選框。每題的點選時間可避免另一台裝置較早作答晚到時覆蓋較新的答案，未能確認使用者記得的原個案。

## 3. 本機檢查

- `npx next typegen`、`npx tsc --noEmit` 通過
- `pnpm lint` 通過，0 errors、1 個既有 warning（`scripts/table-merge.mjs:34` 的 `normalizeCell`）
- `node scripts/check-ui.mjs` 通過，各計數未增加，深色模式的兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，64 處呼叫，內容表 0 處，沒有白名單外或未分類的呼叫
- 前端回歸腳本 `test-answer-outbox` 28 項、`test-launch-hardening` 4 項、`test-mock-exam-guest` 15 項、`test-w1-error-marking` 9 項通過
- D-7 在 Chrome 驗證已儲存、儲存中與離線待補送。永久拒絕與本機儲存失敗由前端佇列回歸覆蓋
- 開工時可用空間約 4.2 GiB，依交辦跳過 build。收工已關閉兩支本機服務並刪除 `.next`

## 4. 3,000 人讀寫與容量

作答仍走每批一個 RPC。3,000 人各做 3,000 題，滿 500 題一批為 18,000 批，逐題寫入為 900 萬批，重試另計。每批新入口多一次重置表主鍵查詢。分卷資料每人每卷一列，活動每人一列，重置最多每人一列。

PGlite 建立有 3 列的暫存表。每列用 `generate_series(1,3000)` 合成題碼，對錯、連對、錯次、日期、選項、秒數和標記用依樣本編號變化的週期值填入。每題第 8 格用 `29500000 + mod(題碼 * (751 + 樣本編號 * 32), 86400 * 樣本編號)`。插入後對儲存欄位直接取 `pg_column_size`，再以每人一個等量樣本外推。

| 合成列 | 7 格（bytes） | 8 格（bytes） | 每 3,000 題增加（bytes） | 3,000 人 8 格作答狀態（MiB） |
| --- | ---: | ---: | ---: | ---: |
| 1 | 64,559 | 86,395 | 21,836 | 247.18 |
| 2 | 71,077 | 90,336 | 19,259 | 258.45 |
| 3 | 76,990 | 88,679 | 11,689 | 253.71 |

樣本外推的作答狀態為 247.18–258.45 MiB，增加約 33.44–62.47 MiB。最大樣本加上文件的 18 MiB 固定底量與 0016 的 18 MiB 活動估算約為 294.45 MiB，低於 350 MiB 預警線。試算不含正式資料的分卷列與索引額外成本、Auth 及其他個人表。Opus 套用前量正式庫最大的三列，再按整庫口徑核對。[額度與容量](../../網站/基本運作/額度與容量.md)

## 5. 已知限制

- 同題同秒的兩次作答合併，第二筆為 `duplicate`
- 比已存作答舊的事件只保留其活動及累計答錯。若該事件的回應遺失後再送一次，可能多計活動及當次錯次
- 時間超出容許範圍時先校正成伺服器時間。離線超過 30 天且期間刪除資料時，若舊事件仍被送到，伺服器可能收下校正後的事件。本機佇列照既有 30 天規則清理
- 0028 套用前的相容分支沿用舊 RPC 的收件日與寫入規則。事件去重、截止拒收和按作答日入帳由 0028 提供

## 6. 部署後複驗

- 本次使用合成帳號、PGlite 與本機 Chrome。正式 Auth、PostgREST schema cache、真實裝置的跨裝置讀取以及正式庫容量留待部署窗口
- 驗收 2.1、2.2 在測試帳號的兩台裝置各重做一次。讓同題兩次點選相隔一秒以上，確認統計增加 2、保留第二次的答案。再讓 A 離線作答，B 刪除資料，核對 A 上線後帳號統計與錯題仍為空
- 驗收 2.3 同瀏覽器開兩個分頁，續答同卷並在第二頁接手。兩邊各試一次接手與刷新，核對只有持鎖分頁能寫
- 驗收 2.4 以今天尚未答過的題答對再標／取消不確定，從 `/dev` 或 SQL 觀察第 2 格。驗收 2.5 用交卷後對答各走一次「記錄三題」與「不記錄」，核對帳號統計差值
- 在 0028 套用後保留一頁舊前端，驗證整數入口仍可儲存，再以新版確認 `record_answer_events` 正常回應

## 7. 說明頁同步

`node scripts/docs-sync-check.mjs` 回報「文件對應：共 67 頁，0 項需修正」。以下指定五頁皆列為已更新。稽核另列出共用程式關聯頁，依本包範圍核對本次變更對應的功能。

- [離開與存檔](../../網站/作答/離開與存檔.md)
- [不確定](../../網站/作答/不確定.md)
- [國考模擬](../../網站/作答/國考模擬.md)
- [刪除我的資料](../../網站/基本運作/刪除我的資料.md)
- [跨裝置數字更新](../../網站/同步/跨裝置數字更新.md)

## 審查

（12-12 Opus）**附條件通過，退回一項小修**

- 0028：鎖序（advisory → user_paper_state → user_activity）與 delete_my_data、set_answer_marks 一致；舊 `record_answers` 整數 ABI 與 0027 行為相同（首答、猜對不加連對、active_days 規則）；重置判斷用校正後時間、同秒合併照第九節。通過
- **退回 R1**：事件模式遇到 `questions` 表沒有的題號會 `raise bad_row`，前端視為永久拒絕，整批（最多 500 筆）一起丟掉。新梯次先上靜態檔、DB 還沒匯入時就會發生。改成：該筆回 `{k, status: "unknown"}`、不寫入、繼續處理同批其他筆（等同舊模式的 continue）；前端收到 `unknown` 當成完成、從佇列移除。test_0028 補一個「同批一筆未知題號＋兩筆正常」的案例
- 前端與說明頁：Opus 這次只看了錯誤分類（answer-grading 的永久拒絕判斷），未逐行審；降級路徑、佇列 v3 升級、模擬考分頁鎖以 Codex 的測試與驗收為準，手機與跨裝置實測留到部署後 E-3
- 套用 0028 前：Opus 量正式庫最大 3 列＋使用者同意

R1 已修，commit `5444ff50`
