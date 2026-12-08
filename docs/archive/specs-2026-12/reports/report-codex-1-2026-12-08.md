# 多保命測驗｜個人資料與資料庫檢查

2026-12-08 · 檢查版本 `c86137e09bd63275eb4c1ff2ad32005fa6e1bc76` · 變更範圍 `0dd2924..c86137e`

**最優先處理刪除確認與作答送出時的帳號核對。** 伺服器確實從登入憑證取得使用者，個人資料表也有本人限定的 RLS。但同一瀏覽器換帳號後，舊分頁仍能拿 A 的確認畫面或答案，搭配 B 當下有效的憑證送出。這會刪除 B 的紀錄，或把 A 的作答寫進 B。另一條獨立路徑是訪客按過登入、卻沒有完成登入，留下的承接標記可被下一位使用者沿用。

共列 18 項，高 6 項、中 10 項、低 2 項。以下行號均對應上述 commit。「重現」列的是程式路徑、假資料或一般使用情境。本次實跑三支使用記憶體暫存的既有測試，共 32 項通過。未啟動網站、未連資料庫，也未執行刪除、併發寫入或備份還原。正式環境是否曾發生個案，無法從原始碼判定。

## 高嚴重度

### 1. 舊分頁的刪除確認會套用到新登入的帳號

- 嚴重度：高
- 位置：`src/components/ui/DeleteMyData.tsx:63`、`src/components/ui/DeleteMyData.tsx:69`、`src/lib/actions.ts:630`、`src/app/(site)/privacy/page.tsx:98`
- 問題：刪除確認只送「刪除」二字，伺服器依目前憑證刪資料，成功後前端卻依開頁時的帳號清本機暫存。
- 重現：用假的刪除服務核對兩個輸入：隱私頁開啟時的帳號為 A，確認時的登入身分為 B。七張表的刪除條件都會是 B，本機清除對象卻是 A。真實瀏覽器的分頁共用登入 Cookie，保留舊確認框就可能出現這組輸入。
- 建議改法：開啟確認框時綁定預期帳號，伺服器比對它與當下驗證的 UID，兩者相符才執行刪除。回傳實際刪除的 UID 供本機清理，換帳號時關閉舊確認框。

### 2. 舊考卷與待補送作答可能記到下一個帳號

- 嚴重度：高
- 位置：`src/components/mock-exam/MockExamSession.tsx:334`、`src/components/quiz/ChapterQuizRunner.tsx:250`、`src/lib/answer-outbox.ts:430`、`src/lib/answer-outbox.ts:443`、`src/lib/actions.ts:98`
- 問題：作答頁與補送佇列知道答案屬於哪個 UID，但送進伺服器的參數只有答案與模式，帳號切換後仍會入帳。
- 重現：以一筆 A 的答案做資料流核對：保留 A 已開啟的主站模擬考，另一分頁把登入身分換成 B，舊卷計時到點時仍會送出。伺服器以 B 寫入，成功旗標卻記在 A 名下。補送也有同一落差：一批補送先讀 A 的佇列，換帳號後才送出的批次會以 B 入帳，再移除 A 的暫存。
- 建議改法：所有單題、交卷及補送入口都帶上開始作答時的預期 UID，伺服器與 `getUser()` 比對，不符就保留原帳號的作答並停止送出。實際寫入的 UID 繼續由資料庫決定。

### 3. 取消登入後，訪客模擬考仍可能自動存進別人的帳號

- 嚴重度：高
- 位置：`src/components/ui/GoogleLoginButton.tsx:25`、`src/components/mock-exam/MockExamSession.tsx:651`、`src/lib/mock-exam/session.ts:259`、`src/lib/mock-exam/session.ts:397`
- 問題：自動承接只核對考卷、場次時間與 30 分鐘期限，無法辨識完成登入的人是否發起了那次登入。
- 重現：假設 A 以訪客考完，從成績頁按登入，卻在選 Google 帳號時取消。此時裝置已有承接標記；在期限內，若 B 從其他入口登入、開同一卷，且 B 原先沒有該卷存檔，解析結果是自動承接，不會出現「存進我的帳號」確認卡。登入逾時也會留下同樣的標記。
- 建議改法：登入完成後顯示目前帳號、卷名與交卷時間，讓使用者確認才寫入。若保留自動承接，只接受本次成功 OAuth 回跳所核銷的一次性標記，取消、失敗與其他入口登入都走確認卡。

### 4. 訪客的考試目標會自動匯入下一位登入者

- 嚴重度：高
- 位置：`src/lib/guest-plan.ts:24`、`src/components/plan/PlanLifecycle.tsx:137`、`src/components/plan/PlanLifecycle.tsx:174`、`src/lib/plan-actions.ts:481`、`src/lib/plan-actions.ts:881`
- 問題：未登入目標存在整台瀏覽器共用的鍵，登入後首頁會直接把目標寫進目前帳號。
- 重現：訪客 A 留下一筆「兒科期中考」及考試日期，關閉分頁。B 在同一瀏覽器登入後，目標同步會將名稱、日期與章節寫進 B 的目標清單。國考目標在 B 原先沒有進行中目標時也會匯入。這是正常表單就能產生的資料。
- 建議改法：登入後先列出待承接的目標與目前帳號，讓使用者選取屬於自己的項目；未確認前不要匯入或清除本機原件。

### 5. 在一個分頁登出，其他分頁仍可能顯示前一位的資料

- 嚴重度：高
- 位置：`src/components/ui/LogoutButton.tsx:17`、`src/components/viewer/ViewerProvider.tsx:102`、`src/lib/logout-cleanup.ts:76`、`src/components/search/SearchApp.tsx:139`、`src/app/(site)/stats/page.tsx:101`
- 問題：其他分頁收到身分異動時只更新 viewer，已渲染的私人頁面、各分頁自己的搜尋返回狀態與畫面中的近期搜尋不會一起清除。
- 重現：A 的一個分頁已開啟個人統計，另一個分頁執行登出。前一頁的統計由伺服器送進頁面，畫面沒有隨 viewer 切換重新驗證，交給下一位使用者時仍可看到。搜尋頁也只監聽本分頁的清理事件；另一個分頁移除共用儲存後，已載入的近期搜尋仍可留在畫面。
- 建議改法：以 UID 變動通知所有分頁，先隱藏私人內容、清各分頁的記憶體與活動暫存，再重新取得頁面。對從背景或瀏覽器快取回來的私人頁面也核對身分。

### 6. 登出後，共用瀏覽器設定檔仍存有可讀的個人作答

- 嚴重度：高
- 位置：`src/lib/logout-cleanup.ts:14`、`src/lib/mock-exam/session.ts:212`、`src/lib/answer-outbox.ts:208`、`scripts/test-account-favorites.ts:135`
- 問題：登出刻意保留依 UID 命名的作答佇列及模擬考存檔，使用同一瀏覽器設定檔的人仍可從本機儲存資料讀到內容。
- 重現：以記憶體儲存放入 A 的待送選項及模擬考存檔，再執行登出清理，既有測試確認這兩種鍵都保留。存檔以 JSON 保存答案與標記。B 正常登入後，主站不會主動列出 A 的帳號鍵；這項曝露限於能使用同一本機設定檔的人。
- 建議改法：共用裝置登出時提供清除本機作答的選項，提前說明尚未補送的筆數並允許先同步；已成功入帳的詳細答卷可在登出時清除。

## 中嚴重度

### 7. 刪除紀錄失敗時可能已刪了一部分

- 嚴重度：中
- 位置：`src/lib/actions.ts:637`、`src/lib/actions.ts:654`、`src/components/ui/DeleteMyData.tsx:64`
- 問題：七次刪除是七個獨立請求，其中一項失敗時，其他已成功的刪除無法一併回復。
- 重現：在假的資料層讓題目狀態刪除成功、活動統計回傳逾時，其他操作成功。畫面會報失敗並跳過本機清理，此時可能出現錯題本已空、累計作答數仍存在。真實服務部分請求失敗時有相同結果。
- 建議改法：將七張表的刪除放進同一個資料庫交易，以 `auth.uid()` 限定本人。僅在交易完成後回報成功。

### 8. 刪除成功後，舊作答仍可能從另一台裝置或本機訪客副本寫回

- 嚴重度：中
- 位置：`src/components/ui/DeleteMyData.tsx:70`、`src/components/shell/AnswerOutboxSync.tsx:27`、`src/lib/answer-outbox.ts:443`、`src/lib/mock-exam/session.ts:471`、`src/components/mock-exam/MockExamSession.tsx:302`
- 問題：刪除只清本裝置的帳號鍵，未撤銷刪除前的待送作答，也可能留下已承接過的訪客原件。
- 重現：同一帳號在手機離線完成一題，電腦刪除後，手機上線會把這一題寫回。單一裝置也有一例：從訪客成績頁登入後入帳失敗，程式已複製成績到帳號鍵，訪客原件與承接標記則尚未清除；此時到隱私頁刪除，再於標記有效期間重開同卷，原件仍符合自動承接條件。
- 建議改法：為帳號紀錄設版本，作答開始時綁定版本，刪除交易更新版本並拒絕舊批次。對已由該帳號承接的場次，按場次 ID 一起撤銷訪客副本與意圖，保留其他人的訪客考卷。

### 9. 刪除後，同一瀏覽器的科目進度仍會顯示舊數字

- 嚴重度：中
- 位置：`src/components/ui/DeleteMyData.tsx:70`、`src/lib/quiz-index.ts:57`、`src/lib/quiz-index.ts:91`、`src/components/subjects/ProgressMeter.tsx:29`
- 問題：刪除成功會刷新 viewer 與收藏，但科目進度依相同 UID 命中舊快取，沒有收到作答資料已變更的通知。
- 重現：開啟整體進度顯示，先看一個已有作答的科目，使進度進入瀏覽器記憶體。站內導覽到隱私頁刪除，再由站內連結回到科目頁，仍可能看到刪除前的已做題數；整頁重新載入才重新查詢。
- 建議改法：刪除成功時一併清空該 UID 的進度快取，透過既有作答變更事件通知進度元件與其他分頁重新讀取。

### 10. 模擬考在主站其他頁補送成功，重開同一卷仍會再計一次

- 嚴重度：中
- 位置：`src/components/mock-exam/MockExamSession.tsx:304`、`src/components/mock-exam/MockExamSession.tsx:367`、`src/components/shell/AnswerOutboxSync.tsx:29`、`database/migrations/0022_r1_hardening.sql:173`
- 問題：全站補送成功會移除待送答案，但佇列缺少場次識別，無法替已完成的模擬考寫入入帳旗標。
- 重現：已登入者離線交一份只答一題的模擬考，看到待補送後離開成績頁；連線後在首頁等待同步完成，再開該卷。成績頁讀到已交卷存檔、找不到入帳旗標，又送同一題，累計作答可從一次變成兩次。送出已入庫但成功回應遺失，也會產生同類重複。
- 建議改法：替每次作答建立穩定的事件 ID，直接送出、背景補送與成績頁重開都沿用；在同一個資料庫交易中去重並更新計數。

### 11. 離線補送會把舊答案當成最新一次作答

- 嚴重度：中
- 位置：`src/lib/answer-outbox.ts:443`、`database/migrations/0016_answer_state.sql:186`、`database/migrations/0022_r1_hardening.sql:157`
- 問題：補送時丟棄原本保存的作答時間，資料庫以收件日入帳，較晚送達的舊選項還會覆蓋已入帳的新答案。
- 重現：同一人週一在手機離線答錯，週二用電腦重做同題答對，接著手機上線補送。最後狀態會改回答錯，週一的作答也被記在週二；兩部裝置各自都有正常產生的資料。
- 建議改法：區分作答時間與收件時間，對離線時間設合理界線。每日統計依有效作答日累計，最近選項則依事件先後決定。

### 12. 同帳號的回報限額無法保證在併發時成立

- 嚴重度：中
- 位置：`database/migrations/0022_r1_hardening.sql:30`、`database/migrations/0022_r1_hardening.sql:32`、`database/migrations/0011_reports.sql:79`、`database/migrations/test_0022_r1_hardening.sql:107`
- 問題：觸發器先數最近 24 小時的回報，再讓各交易新增，檢查與配額占用之間沒有帳號層級的互斥。
- 重現：理論（交易時序）。以「同帳號僅餘一個名額，兩筆合法回報同時待提交」核對，兩次計數都可能只看到先前已提交的回報，兩筆因此都通過。現有 SQL 測試按順序檢查第 21 筆；真實雙分頁同時回報可能遇到此情況。
- 建議改法：以已驗證的使用者為單位，在交易內序列化配額檢查及新增，保留滾動 24 小時與伺服器時間規則。補一個兩筆並行時至多成功一筆的回歸案例。

### 13. 還原備份會改寫歷史回報時間，也可能使整批還原失敗

- 嚴重度：中
- 位置：`database/migrations/0022_r1_hardening.sql:30`、`database/scripts/restore_user_backup.py:65`、`database/scripts/restore_user_backup.py:278`、`database/scripts/lib/db.py:63`
- 問題：管理用還原工具也走一般 INSERT 觸發器，備份原有的回報時間會被改成還原當下，接著納入同一天的限額。
- 重現：取一筆上月的回報作為備份範例，沿還原工具的 upsert 路徑可見，插入前 `created_at` 已被換成今天。同一人跨多日累積超過 20 筆的合法歷史資料還原到空表時，後續列會撞限額，單一還原交易因而失敗。
- 建議改法：為受信任的維運還原角色提供可保留時間的專用還原流程，維持一般帳號的欄位授權與限流；用跨日回報備份驗證還原後的時間及筆數。

### 14. 學校考試的 12 場上限只由應用程式先查再寫

- 嚴重度：中
- 位置：`src/lib/plan-actions.ts:590`、`src/lib/plan-actions.ts:673`、`src/lib/plan-actions.ts:683`、`database/migrations/0018_user_plans.sql:27`、`database/migrations/0018_user_plans.sql:73`
- 問題：資料庫只對進行中的國考目標設唯一限制，學校考試的上限沒有涵蓋所有寫入途徑與併發交易。
- 重現：理論（交易時序）。同一帳號已有 11 場未到期的學校考試，兩個新增表單同時儲存不同場次。兩邊都可能取得 11 場，完成後共有 13 場；資料庫的本人 INSERT／UPDATE 政策也沒有檢查這項配額。這種資料可由正常表單產生。
- 建議改法：在資料庫統一檢查新增、重新啟用與訪客匯入，讓同一帳號的配額判斷序列化，保留現有表單提示。

### 15. 訪客學校目標只匯入一部分，前端卻刪掉整份暫存

- 嚴重度：中
- 位置：`src/lib/plan-actions.ts:832`、`src/lib/plan-actions.ts:855`、`src/lib/plan-actions.ts:873`、`src/components/plan/PlanLifecycle.tsx:189`
- 問題：同步成功可包含因名額不足或批次上限而未處理的目標，前端仍清空全部，梯次範圍不同的目標也可能被當成重複。
- 重現：帳號有 11 場進行中考試，本機有兩場新的未到期考試。登入後只匯入一場，另一場也從本機消失。若本機兩筆同名、同日、科目與章節相同，僅出題梯次不同，第二筆也會因去重鍵漏掉梯次而消失。
- 建議改法：傳送每筆訪客目標的穩定 ID，逐筆回傳已匯入、確定重複或待處理，只移除已確認的項目；比對目標時納入出題梯次。

### 16. 章節交卷後立即關頁，已答內容可能連暫存都沒有

- 嚴重度：中
- 位置：`src/components/quiz/ChapterQuizRunner.tsx:257`、`src/components/quiz/ChapterQuizRunner.tsx:273`、`src/components/quiz/ChapterQuizRunner.tsx:315`、`src/components/quiz/ChapterQuizRunner.tsx:407`
- 問題：送出失敗後才保存答案，但按下交卷就標記為完成並解除關頁提醒，中間的答案只在記憶體。
- 重現：用慢速連線進行一般章節測驗，在交卷畫面顯示儲存中時關頁。如果請求尚未送達或失敗回應尚未處理，伺服器及本機佇列都沒有這次答案。請求已成功入庫的情況不會遺失。
- 建議改法：交卷時先把帶事件 ID 的答案保存到該帳號佇列，收到入帳確認再移除；關頁提示應反映答案是否已安全保存。

## 低嚴重度

### 17. 依編號重建資料庫時，兩張備份表可能缺少讀權

- 嚴重度：低
- 位置：`database/migrations/0021_backup_read_grants.sql:13`、`database/migrations/0021_backup_read_grants.sql:25`、`workers/backup/src/backup.ts:37`、`workers/backup/src/backup.ts:310`
- 問題：0021 只透過「未來新表」的預設權限涵蓋目標與內容修改表，無法補授權給已由 0018、0019 建好的表。
- 重現：理論，限沒有另外授權的新環境。依數字順序推演 migration，`user_plans`、`content_edits` 在 0021 前已存在，又不在明列的 GRANT 清單；備份 Worker 遇到權限錯誤會中止。repo 的維護紀錄記載原站先套 0021，再建兩表，沒有證據顯示現有正式備份因此失敗。
- 建議改法：在後續 migration 明列兩表對備份角色的 SELECT，讓按順序重建與歷史部署順序得到相同權限。

### 18. 收藏欄位有限長，但無法限制不存在的收藏持續增加

- 嚴重度：低
- 位置：`database/migrations/0014_knowledge_favorites.sql:9`、`database/migrations/0015_table_favorites.sql:7`、`database/migrations/0022_r1_hardening.sql:90`、`src/lib/actions.ts:529`
- 問題：知識與表格收藏只靠長度、格式及每人每鍵唯一來限制儲存，資料庫無法判斷目標是否存在，也沒有每人總筆數上限。
- 重現：理論。以一個格式正確、靜態索引裡從未出現過的 target 核對，資料庫仍允許本人新增；每個不同 target 都是另一列。正常介面只會提供實際內容，既有收藏也可能因內容下架而失效；沒有觀察到容量耗盡。
- 建議改法：在資料庫寫入邊界限制每帳號收藏總數；如要驗證來源，可維護精簡的可收藏 ID 清單。已下架收藏仍應允許本人閱讀識別資訊與刪除。

## 已看過、未發現問題的區域

| 區域 | 核對結果 |
|---|---|
| 個人資料列的存取授權 | 已看過、未發現一般使用者能指定別人的 UID 讀寫資料。作答狀態與活動表只開本人 SELECT／DELETE，新增及更新經 RPC。題目、知識與表格收藏只允許本人讀、新增、刪除。最後閱讀與目標有本人讀寫條件，UPDATE 同時限制舊列與新列。 |
| 作答及管理函式 | 已看過、未發現一般角色可執行接受任意 UID 的 `apply_answers_for`。`record_answers` 取 `auth.uid()` 與台北日期，每次最多 500 列，限制題號與選項長度並查題目存在；此上限的單位是「每次呼叫」。五支管理統計函式各自呼叫 `assert_admin()`；內容修改與管理紀錄有 admin 政策。 |
| 欄位大小 | 已看過、未發現一般 UI 提供的單筆資料能超過 0022 的資料庫限制。目標標題 1–200 字、scope 須為物件且上限 8,192 bytes、最後閱讀 slug 與知識收藏 target 上限 200 字；表格收藏另有較嚴的 ID 格式。回報正文、路徑與管理備註也有資料庫長度限制。 |
| API 與 server actions 的寫入身分 | 已看過、未發現以外部提供的 UID 作為寫入授權。兩支 API 在 `src/app/(site)/api/`，都是 GET；`/api/me` 取當前使用者並回 `private, no-store`，比較表 API 只回公開靜態內容。OAuth callback 交換授權碼。作答、收藏、回報、最近閱讀、目標及訪客目標匯入均驗登入；題目／表格編輯、回報管理驗 admin，本機知識編輯另驗開發模式。 |
| 刪除範圍與帳號本體 | 已看過、未發現七張學習資料表有漏列或缺少本人篩選。涵蓋作答狀態、活動統計、三種收藏、最後閱讀及考試目標，舊 `user_answers` 在 0017 已移除。隱私頁明示保留回報與登入帳號，刪帳號由聯絡表單請站長處理；若站長硬刪正確的 `auth.users` 列，repo 中現存的十一張相關表均有 `ON DELETE CASCADE`。人工身分核對與正式 R2 的 30 天生命週期只能由營運端查證。 |
| 帳號正常切換與模擬考模式 | 已看過、未發現正常重新載入後，主站會用 B 的 UID 鍵讀出 A 的帳號存檔。已有個人存檔優先，缺少相符標記時要確認，逾期或未交卷的訪客存檔不會自動匯入；手動登出會清該分頁的指定活動鍵。獨立考場站不傳 Supabase UID、不寫帳號，該站以裝置、卷別保存進度，共用同一瀏覽器開同卷會讀到同一份本機存檔。 |

## 驗證與檔案索引

本機既有測試：`scripts/test-account-favorites.ts` 3/3、`scripts/test-mock-exam-guest.ts` 10/10、`scripts/test-answer-outbox.ts` 19/19。它們涵蓋帳號鍵隔離、登出清理、承接時效與補送鎖；測試中的提交函式使用假資料，沒有驗證真實登入 Cookie 在請求之間換帳號的情境。SQL 測試僅閱讀。已依 `docs/external-review.md` 第四節排除既有決定。

除各條所列檔案外，以下為核對授權、流程與資料來源時閱讀的主要檔案（大括號列出同一目錄下的檔案）：

- 資料庫：`database/migrations/{0003_grants,0005_admin_editing,0009_favorites,0010_dev_mode,0011_reports,0012_admin_analytics,0013_user_last_visit,0014_knowledge_favorites,0015_table_favorites,0016_answer_state,0017_drop_user_answers,0018_user_plans,0019_content_edits,0020_slim_content,0021_backup_read_grants,0022_r1_hardening,test_0022_r1_hardening}.sql`。
- API 與授權：`src/app/(site)/api/{me,tables/[tableId]}/route.ts`、`src/app/(site)/auth/callback/route.ts`、`src/proxy.ts`、`src/lib/{actions,auth,data,dev-mode,knowledge-edit-actions,last-visit-actions,plan-actions,plan-data,supabase,supabase-server}.ts`。
- 作答與裝置資料：`src/lib/{answer-grading,answer-outbox,answer-refresh,guest-plan,logout-cleanup,plans,quiz-index,reading-position,recent-quiz}.ts`、`src/lib/mock-exam/{login,session}.ts`、`src/components/mock-exam/{MockExamSession,ResultView}.tsx`、`src/components/quiz/{QuestionCard,ChapterQuizRunner}.tsx`、`src/components/shell/AnswerOutboxSync.tsx`、`src/components/search/SearchApp.tsx`。
- 身分與畫面：`src/components/ui/{DeleteMyData,GoogleLoginButton,LogoutButton}.tsx`、`src/components/viewer/ViewerProvider.tsx`、`src/components/favorites/FavoritesProvider.tsx`、`src/components/plan/PlanLifecycle.tsx`、`src/components/subjects/ProgressMeter.tsx`、`src/app/(site)/{privacy,stats}/page.tsx`、`src/app/(site)/layout.tsx`、`src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx` 與兩層模擬考 layout。
- 維運：`workers/backup/{README.md,src/backup.ts}`、`database/scripts/{restore_user_backup.py,lib/db.py,test_window_migrations.py,export_static_content.py}`、`docs/launch-plan.md`。
