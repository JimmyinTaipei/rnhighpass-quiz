# Sonnet 批次 E：趨勢刻度、目標過期詢問、同步對照表、小錯清理

> 建立：2026-12-11（Opus）
> 製作：**Sonnet high**。審查：A（Opus 或指定的審查對話）
> 流程照 [agent-workflow](../agent-workflow.md) 第三、四、八節：同一個 worktree 分支接分支，每包各自 commit、各寫 report，最後寫 `report-batch-sonnet-E.md`。**不合併、不部署、不碰 Supabase、不寫 migration**
> 順序：E1 先做（使用者想早點看到）→ E2 → E3 → E4
> 熱點：這批**不要動** `ChapterQuizRunner.tsx`、`answer-outbox.ts`、`MockExamSession.tsx`、`actions.ts` 的 `submitAnswers`／`deleteMyData`（Neon 的作答事件化同時在改）

## E1 趨勢長條圖改刻度線（原 33b-3）

做法照 [batch-33](batch-33.md)「33b 第 3 點」，摘要：

1. 長條裡**不寫數字**
2. 圖的右側放淺灰刻度數字（`text-ink-muted`），每個刻度一條橫向虛線（`border-dashed border-line`）貫穿繪圖區；0 那條用實線當底線
3. 刻度：最大值 ≤ 2 → 0、1、2；≤ 5 → 0、5；≤ 10 → 0、5、10；之後用 1／2／5×10ⁿ 步距，最多 3 條（含 0），最上面是「≥ 最大值的最小整齊數」。刻度計算寫成純函式並附單元測試（放在 `bar-chart.tsx` 旁或 `src/lib/`）
4. 每根長條的實際題數放 `title` 與 `aria-label`（「112 年 1 題」）
- 範圍：`ChapterTrendBar` 與 `components/ui/bar-chart.tsx` 的所有使用處（先 `grep -rn BarColumn src` 列進報告），全部改成同一種
- 首頁「這週」卡和做題統計的每日作答長條**也是用 bar-chart 嗎**？是的話一起改，並在報告列出；設計規範第十七節「數字放進長條」的規則改寫成刻度線規則
- 驗收：截圖最大值約 2、5、15 三種圖（1440 寬）；`/dev` 有展示頁的話加上這三種

## E2 國考、學校考試過期後詢問要不要刪除（原 38-3）

現況（先讀程式確認）：
- 國考目標：考試日過後 `ExamEndedBanner`（`components/plan/PlanLifecycle.tsx`）問一次「考完了嗎？」，選項是封存或改成下一次考試日
- 學校考試：`archiveExpiredSchoolPlans`（`lib/plan-actions.ts`）在考試日過後**靜默**封存，不詢問

要改：

1. 時機：**考試日隔天起**（台北日期），兩種目標都一樣
2. 國考：`ExamEndedBanner` 多一個選項「刪除這個目標」，按了開確認對話框（沿用既有刪除目標的確認元件與 `deleteNationalPlan`），說明「作答紀錄會保留」
3. 學校考試：靜默封存保留；封存當下另外出現一次詢問條「〈名稱〉已經考完，要刪除嗎？」→「刪除」（確認後走 `deleteSchoolPlan`）／「保留在已結束」。只問一次（同國考的「已顯示過」記法），不回答等於保留
4. 一次有多場學校考試同時過期：合成一條「有 N 場學校考試已經考完」＋「逐一查看」連到目標頁的已結束區，不要一場一條
- 不新增查詢：用 `/api/me` 已經拿到的目標資料判斷
- 驗收：用 `/dev` 的 `?demo-plan=` 或假資料截圖國考、單場學校、多場學校三種詢問條；說明頁 [國考目標](../網站/目標/國考目標.md)、[學校考試](../網站/目標/學校考試.md) 同步

## E3 給學生看的「哪些資料跟帳號走」對照表（原 37-3）

- 底稿：[跟帳號走的資料](../網站/同步/跟帳號走的資料.md)、[只存這台裝置的資料](../網站/同步/只存這台裝置的資料.md)（給維護者看的版本，太細）
- 做法：在 `/guide`（使用說明）加一節「資料存在哪裡」，兩欄表：**跟著帳號**（作答紀錄與錯題、收藏、考試目標、知識頁上次看到哪…）／**只在這台裝置**（外觀、字級與閱讀設定、搜尋紀錄、未登入時的作答、還沒送出的作答…）；最後一行寫「登出時可以選擇清掉這台裝置上的作答暫存」
- 用學生看得懂的字，不寫表名、鍵名；項目以底稿為準，底稿和程式不一致時以程式為準並在報告列出
- 設定頁「隱私與資料」附近加一個連結「哪些資料會跟著帳號？」指到這一節
- 驗收：1440 截圖；說明頁加一行「學生版在 /guide 的『資料存在哪裡』」

## E4 小錯清理（D-3、D-6、D-8～D-12）

逐項做，報告逐項寫「已修／未修（原因）」：

| 代號 | 問題 | 做法 | 位置 |
| --- | --- | --- | --- |
| D-3 | DEV 舊文案 | 題卡「已手動編輯 N 個欄位（同步時不會被覆蓋）」、側欄與手機頂欄「編輯會直接寫入正式資料庫」→ 改成「有未套用的修改，要拉回題庫並部署才生效」（側欄短版：「修改要部署後才生效」） | `admin/QuestionEditForm.tsx:67`、`shell/AppSidebar.tsx:313,318`、`shell/MobileTopBar.tsx:57` |
| D-6 | 註解與文件不符 | 收藏復原的註解「約 5 秒」→ 6 秒；知識庫 README「兩種模式」→ 三種（collapsed、expanded、hidden），並修正「目前畫面上沒有切換按鈕」（設定頁已有，先確認） | `favorites/FavoriteButton.tsx:43`、`content/knowledge/README.md:224` |
| D-8 | 管理者按儲存可能把學生剛撤回的回報改掉 | `updateReportStatus` 的 update 加 `.neq("status", "withdrawn")`；0 列時再查一次，若是已撤回回「學生已撤回這則回報」，畫面重整該列 | `lib/actions.ts` `updateReportStatus`、`admin/ReportAdminRow.tsx` |
| D-9 | 登出失敗仍清本機資料 | `signOut()` 回 `error` 時：不清本機、不廣播，顯示「登出失敗，請檢查網路後再試」並維持對話框；成功才走原本的清理 | `LogoutButton.tsx`（`find src -name LogoutButton.tsx`） |
| D-10 | 知識面板開著時跨過 768px 不會切換 | `KnowledgePanel` 的 `wide` 改成訂閱 `matchMedia("(min-width: 768px)")` 的 change（`useSyncExternalStore`），跨過時換元件；換的時候不要重播開場動畫也可以接受，但不能卡住或兩個都在 | `learn/KnowledgePanel.tsx:83-88` |
| D-11 | 題目編輯「取消」後再開，未送出的字還在；表格大小上限註解寫位元組、實際算字串長度 | 取消時把草稿重設成原值（比照比較表的取消）；註解改成「字元數」（不改上限數字） | `admin/QuestionEditForm.tsx`；表格上限 `grep -rn "大小\|上限" src/components/admin src/lib/actions.ts` |
| D-12 | 知識庫題槽全被排除時，提醒訊息用扣除前的數；source-scan「引用行數」實際算出現次數 | 提醒改用扣除後的數；source-scan 的欄名改「引用次數」（或改成真的算行數，擇一，報告寫選哪個） | 題槽：`grep -rn "排除" src/lib/knowledge scripts`；`scripts/source-scan.py` |

D-4（後台改題同時存互蓋）**不做**，只有站長一人，低優先

## 共同驗收

- 每包：`pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`（0 新增查詢）
- `node scripts/docs-sync-check.mjs`，把「待檢查」的說明頁看過、需要的改掉
- 截圖用 `scripts/shot.mjs --out docs/specs/reports`，電腦版 1440 為主
- 做完在 [checklist-2026-12-10](checklist-2026-12-10.md) 對應項後面寫一行狀態（分支、commit），**不要自己打勾**（打勾由 A 審過後做）
