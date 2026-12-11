# report-E2：國考、學校考試過期後詢問要不要刪除（原 38-3）

分支 `sonnet-E2`（從 `sonnet-E1` 接續）。製作：Sonnet。**審查：要由不是製作者的人審**（有刪除目標的寫入）

## 1. 改了哪些檔

- `src/components/plan/PlanLifecycle.tsx`：
  - `ExamEndedBanner` 多「刪除這個目標」按鈕與 `onDelete`；`PlanLifecycle` 開確認 `Dialog`（沿用 `ArchivedPlansSection` 的確認樣式）後呼叫 `deleteNationalPlan`
  - 新增 `SchoolEndedBanner`：單場「〈名稱〉已經考完，要刪除嗎？」＋「刪除」（先確認，走 `deleteSchoolPlan`）／「保留在已結束」；多場合成「有 N 場學校考試已經考完」＋「逐一查看」（連到 `/plan#archived-plans`）
  - 學校考試歸檔後把剛歸檔的清單放進 state 顯示；每場以 `endedPromptKey(id, examDate)` 記在 localStorage（同國考的「已顯示過」記法），只問一次，不回答＝保留
  - 去掉歸檔 effect 裡的 `alive` 旗標（StrictMode 下會吃掉結果，且 `PlanLifecycle` 掛在外框不會卸載）
- `src/lib/plan-actions.ts`：`archiveExpiredSchoolPlans` 的同一個 update 多 `select("id, title, exam_date")`，回傳多一個 `archived` 清單（0 新增查詢）
- `src/components/plan/ArchivedPlansSection.tsx`：已結束區加 `id="archived-plans"`，網址帶 `#archived-plans` 時展開並捲過去（含 `hashchange`）
- `src/components/dev/UiGallery.tsx`：`/dev/ui` 加「考試結束詢問條」區（三種條）
- `docs/網站/目標/國考目標.md`、`學校考試.md`：同步（含「對應程式」補 `PlanLifecycle.tsx`）

## 2. 驗收

- 時機「考試日隔天起（台北日期）」：程式本來就是 `isExamDatePast`（嚴格小於台北今日）＋ `todayTaipeiIso()`，國考與學校一樣，沒有要改
- 三種條的截圖：`E2-banners-{light,dark}-1440.png`（`/dev/ui` 的「考試結束詢問條」區：國考、單場學校、三場學校）
- `?demo-plan=` 只影響目標頁，不會觸發外框的詢問條，所以用 `/dev/ui` 的展示區截圖
- **沒有跑真實登入流程**（沒有測試帳號）：歸檔→詢問→刪除的串接只做了型別與程式審查，審查時請用有過期學校考試與過期國考目標的測試帳號走一次
- `pnpm lint`：0 error（只有 `table-merge.mjs` 舊 warning）；`npx tsc --noEmit`：乾淨；`node scripts/check-ui.mjs`：沒有增加；`supabase-usage-audit --strict`：通過

## 3. 3,000 人用量

0 新增查詢：歸檔 update 本來就在，只是多回傳兩個欄位；刪除是使用者按下才送的單筆 delete（沿用既有 action）

## 4. 跟規格不同

- 學校詢問條只在「歸檔當下」那次載入出現（歸檔後 `/api/me` 不再回報過期未歸檔，也沒有別的來源能再判斷「剛考完」）。在別台裝置先歸檔的，這台不會再問。這跟「只問一次」一致，但意思是詢問條可能出現在使用者離開前最後一次開站的那台裝置
- 詢問條開著時跨頁不會消失（國考那條會在換頁後收起），直到按「保留」／「刪除」／「逐一查看」；在 `/plan/new` 暫時隱藏
- 「刪除這個目標」用 `plain` 按鈕（藍字），沒用 `danger`，因為橫條上已有主按鈕；確認視窗才是紅色

## 5. 要決定的事

- 刪除目標是寫入類改動，請 A 指定非製作者審查（或使用者用測試帳號走一遍）

## 6. docs-sync-check

「國考目標」「學校考試」已更新；`操作結果通知.md`（已列刪除目標）、`額度與容量.md`（0 新增查詢）看過不需改

## 審查

待審

## 修改紀錄（12-11 使用者回饋）

- 學校考試詢問條按鈕順序改成同國考：左邊是「刪除」（plain），右邊主按鈕是留著（單場「保留在已結束」、多場「先保留」；多場的「逐一查看」在左）。截圖 `E2b-banners-light-1440.png`
