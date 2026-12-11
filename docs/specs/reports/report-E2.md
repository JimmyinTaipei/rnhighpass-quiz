# report-E2：國考目標過期後可選「刪除這個目標」（原 38-3）

分支 `sonnet-E2`（從 `sonnet-E1` 接續）。製作：Sonnet。**審查：要由不是製作者的人審**（有刪除目標的寫入）

## 範圍變更（12-11 使用者決定）

原規格也要為學校考試加「已經考完，要刪除嗎？」詢問條。使用者確認：學校考試考完本來就會自動移到目標頁的「已結束」（靜默封存，隨時可在那裡刪除），不需要詢問條；**只保留國考**（國考沒有「已結束」可去，所以要問）。學校詢問條、`archiveExpiredSchoolPlans` 回傳清單、`#archived-plans` 展開邏輯都已拿掉，那幾支檔案回到 main 的樣子

## 1. 改了哪些檔

- `src/components/plan/PlanLifecycle.tsx`：`ExamEndedBanner` 多「刪除這個目標」按鈕（在「考完了」左邊）與 `onDelete`；`PlanLifecycle` 開確認 `Dialog`（沿用 `ArchivedPlansSection` 的確認樣式）後呼叫 `deleteNationalPlan`，成功顯示「已刪除國考目標，作答紀錄、錯題與收藏都會保留」。提示文字改「要封存這次目標、改為下一次考試或刪除嗎？」
- `src/components/dev/UiGallery.tsx`：`/dev/ui` 加「考試結束詢問條」區（國考橫條）
- `docs/網站/目標/國考目標.md`：同步

## 2. 驗收

- 時機「考試日隔天起（台北日期）」：程式本來就是 `isExamDatePast`（嚴格小於台北今日）＋ `todayTaipeiIso()`，沒有要改
- 截圖：`E2-banner-light-1440.png`（`/dev/ui` 的「考試結束詢問條」區）
- **沒有跑真實登入流程**（沒有測試帳號）：刪除串接只做了型別與程式審查，審查時請用有過期國考目標的測試帳號按一次「刪除這個目標」
- `pnpm lint`：0 error；`npx tsc --noEmit`：乾淨；`check-ui`：沒有增加；`supabase-usage-audit --strict`：通過

## 3. 3,000 人用量

0 新增查詢：刪除是使用者按下才送的單筆 delete（沿用既有 `deleteNationalPlan`）

## 4. 跟規格不同

- 不做學校考試詢問條（使用者決定，見上）
- 「刪除這個目標」用 `plain` 按鈕（藍字），不是 `danger`，因為橫條上已有主按鈕；確認視窗才是紅色

## 5. 要決定的事

- 刪除目標是寫入類改動，請 A 指定非製作者審查

## 審查

待審
