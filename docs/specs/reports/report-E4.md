# report-E4：小錯清理（D-3、D-6、D-8～D-12）

分支 `sonnet-E4`（從 `sonnet-E3` 接續）。製作：Sonnet。審查：**D-8（問題回報寫入）、D-9（登出）要由不是製作者的人審**；其餘可自審

## 逐項結果

| 代號 | 結果 | 做了什麼 |
| --- | --- | --- |
| D-3 | 已修 | 題卡改「有未套用的修改，要拉回題庫並部署才生效」（`QuestionEditForm.tsx`）；側欄短版「修改要部署後才生效」、title「編輯後要把修改拉回題庫並部署才會生效」（`AppSidebar.tsx`）；手機頂欄 DEV 鈕 title 同步改（`MobileTopBar.tsx`）。`後台改題.md` 的「舊說法」那條改成現行文案 |
| D-6 | 已修 | `FavoriteButton.tsx` 註解 5 秒→6 秒（toast 實際 6000ms）；`content/knowledge/README.md` 改成三種模式，並寫明切換在設定頁「閱讀」的「基礎補充段落」（已確認設定頁有 `BasicsModeSetting`，三個選項：收合、全部展開、隱藏） |
| D-8 | 已修 | `updateReportStatus` 的 update 加 `.neq("status", "withdrawn")`；0 列時再查一次該筆，若是 `withdrawn` 回 `{ code: "withdrawn", reason: "學生已撤回這則回報" }`，否則維持「沒有寫入權限」。`ReportAdminRow` 收到這個 code 就把該列就地改成已撤回（徽章與文字），不用整頁重整。多查一次只發生在 0 列的罕見路徑 |
| D-9 | 已修 | `LogoutButton.performLogout`：`signOut()` 回 `error` 或丟例外時，不清本機、不廣播，顯示「登出失敗，請檢查網路後再試」並維持對話框（狀態回 idle 可再按）；成功才走原本的清理。原本的 `finally` 結構拆掉，改成成功路徑順序執行 |
| D-10 | 已修 | `KnowledgePanel` 的 `wide` 改 `useSyncExternalStore` 訂閱 `matchMedia("(min-width: 768px)")` 的 change，伺服器端快照 `false`；越過 768px 時換 `CenterPanel`／`BottomPanel`（兩個元件型別不同會重掛載，開場動畫會重播，規格說可接受；同一時間只會有一個） |
| D-11 | 已修 | `QuestionEditForm` 新增 `baseline`（載入或儲存成功的值），「取消」（叉號與底部兩顆）把草稿重設成 baseline 並清掉訊息；儲存成功更新 baseline。表格上限註解（`lib/table-fields.ts` 的 `totalBytesMax`）改成寫「字元數（`JSON.stringify(...).length`，不是位元組）」，上限數字與欄名都沒動（欄名叫 Bytes 是舊稱，已在註解說明） |
| D-12 | 已修 | 題槽：`database/scripts/resolve_knowledge_questions.py` 的「沒有任何題目的欄位」提醒改成有效題數＝（自動 ∪ 明列 ∪ pinned）− excluded，跟前端 `questionIdsFor`、`knowledge-status.mjs` 一致。source-scan：**選「改欄名」**，`引用行數`→`引用次數`（`scripts/source-scan.py` 與 `docs/uptodate-scan.md` 表頭；掃描結果內容沒重跑）。`與題目對照.md` 補一列 |

## 驗收

- `pnpm lint`：0 error（只有 `table-merge.mjs` 舊 warning）；`npx tsc --noEmit`：乾淨；`node scripts/check-ui.mjs`：沒有增加；`supabase-usage-audit --strict`：通過（0 新增查詢）
- **沒有實際操作驗證**：D-8（要管理者帳號與撤回的測試資料）、D-9（要登入並斷網）、D-10（要在面板開著時改視窗寬度）、D-12 的 Python 沒有連資料庫實跑（只做語法檢查）。審查時請至少走一次 D-9（離線按登出）與 D-10（面板開著拖視窗過 768px）
- 沒有新 UI，不另外截圖

## 3,000 人用量

0 新增查詢；D-8 只在管理者儲存且 0 列時多一次單筆讀取（站長一人）

## 跟規格不同

- D-11 規格寫「取消時把草稿重設成原值」：我用「最近一次載入或儲存成功的值」，因為儲存成功後 `question` prop 要等頁面重抓才會變，直接用 prop 會把剛存好的字蓋回舊的
- D-3 手機頂欄除了 title 沒有別的文字，所以只改 title

## 要決定的事

無

## docs-sync-check

已更新：`後台改題.md`、`問題回報處理.md`、`登入.md`、`知識面板.md`、`與題目對照.md`。其餘列出的（收藏、操作結果通知、側欄與底部頁籤、返回規則、來源與授權、新指引追蹤、不會看答案、刷題設定等）看過沒有相關敘述，不需改

## 審查

待審（D-8、D-9 需非製作者）
