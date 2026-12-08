# 第二輪審查｜網站安全與作答資料正確性

基準為 `c86137e09bd63275eb4c1ff2ad32005fa6e1bc76`，以 `0dd2924..c86137e` 的變更及指定的五個區域為範圍。以下行號皆指向基準版本。共 15 項新發現，10 項中、5 項低。優先處理第 1～4 項：同一筆交卷可能計兩次，真正做了兩次也可能只計一次，另有兩種分頁覆寫可使答案消失。

使用 Git 物件讀取原始碼與靜態 JSON。標有「記憶體驗證」的項目，是將該版函式載入本機程序，以替代儲存區、測試接收端或可控制的時鐘核對結果。其餘依程式分支及 SQL 推演；未啟動網站、未連線資料庫、未測正式 CDN。

## 作答、補送與交卷

### 1. 伺服器已入帳，回應遺失後重送會再累計

- 嚴重度：中
- 位置：`src/lib/answer-outbox.ts:443`、`src/lib/actions.ts:109`、`database/migrations/0022_r1_hardening.sql:173`、`src/components/mock-exam/MockExamSession.tsx:304`
- 問題：作答沒有跨重試沿用的識別碼，每次送達都會累加統計，即使只是同一筆交卷的第二次傳送。
- 重現：記憶體驗證，讓接收端收下 1 題後遺失回應，下一次補送成功，接收端共收到 2 次；SQL 對每次成功呼叫都累加答對或答錯數。模擬考也有相同空窗：交卷後、成功旗標寫入前重新整理，重開的成績頁會再次送出。另以缺少 Web Locks 的情境驗證，第一分頁同一批仍在等待，第 31 秒第二分頁接手過期短鎖，兩次傳送都到達接收端（`src/lib/answer-outbox.ts:520`、`src/lib/answer-outbox.ts:556`）。
- 建議改法：第一次送出之前就為每次作答建立並保存事件 ID，模擬考可用固定場次 ID 加題號。在同一筆資料庫交易內依帳號與事件 ID 去重並更新統計，重送時回傳先前的收件結果。

### 2. 離線重做同一題會少記一次，第一次答錯也可能消失

- 嚴重度：中
- 位置：`src/lib/answer-outbox.ts:134`、`src/lib/answer-outbox.ts:149`、`src/components/quiz/ChapterQuizRunner.tsx:264`
- 問題：待送佇列以題號合併兩次獨立練習，較晚的答案會取代較早的一次。
- 重現：記憶體驗證，同題分別把 A、B 加入帳號佇列，讀回只剩 B。以真題 `114-3_FA_001`（正解 D）為例，兩個已開啟的練習分別作答 A、D，兩次都在斷線時交卷。預期為一錯一對、曾經答錯；恢復連線後只會送出 D。即使第二次直接在線上成功，成功分支也會按題號清掉之前的離線紀錄。
- 建議改法：按作答事件 ID 保留兩次獨立練習，成功後只移除有收件結果的事件。「最新答案」與「曾經答錯」分別由這些事件更新。

### 3. 兩個分頁離線做不同題，也可能只留下其中一題

- 嚴重度：中
- 位置：`src/lib/answer-outbox.ts:239`、`src/lib/answer-outbox.ts:243`、`src/lib/answer-outbox.ts:265`、`src/lib/answer-outbox.ts:501`
- 問題：跨分頁鎖只保護補送，新增及刪除待送項目仍會讀出整份陣列再覆寫。
- 重現：記憶體驗證，讓兩個分頁先讀到同一個空佇列，再分別寫入 `114-3_FA_001`、`114-3_FA_002`。兩次新增都回報成功，最後讀回只有一題。實際條件是兩分頁的讀、寫交錯；依序交卷通常不會出現。
- 建議改法：用 IndexedDB 交易逐筆新增及刪除，或讓所有修改同一帳號佇列的操作共用同一把鎖。收到回應時只刪除已確認的項目。

### 4. 同一份模擬考在兩頁續答，較舊的進度可以蓋掉新答案

- 嚴重度：中
- 位置：`src/components/mock-exam/MockExamSession.tsx:258`、`src/components/mock-exam/MockExamSession.tsx:503`、`src/lib/mock-exam/session.ts:212`
- 問題：每個分頁從自己的記憶體取出整份考卷存檔，後寫的分頁會覆蓋另一分頁新增的答案或交卷狀態。
- 重現：先開始一場模擬考，另一分頁開同一卷選「繼續作答」。第一頁答第 2 題，第二頁答第 3 題，再重新整理第二頁。記憶體驗證同一存檔的兩份快照依序寫回，只剩第 3 題；兩次寫入可以相隔數秒，無需同時點擊。
- 建議改法：同一場次只允許一個分頁編輯並提供接手操作，或按版本合併逐題變更。交卷應是不可被較舊進度覆寫的狀態。

### 5. 資料庫暫時出錯六次，整批合法答案會被丟棄

- 嚴重度：中
- 位置：`src/lib/actions.ts:113`、`src/lib/answer-outbox.ts:459`、`src/lib/answer-outbox.ts:294`、`src/components/shell/AnswerOutboxSync.tsx:29`
- 問題：RPC 回傳的暫時性服務錯誤也會消耗重試次數，第六次失敗時整批從本機消失。
- 重現：記憶體驗證，放入一筆真題，讓六次補送都收到暫時性錯誤結果，第六次後待送數為 0、成功數也為 0。實際上只要網站還能回應、資料庫持續不可用，期間幾次重開頁面就可能觸發；完全斷網而拋出例外走另一條分支。
- 建議改法：區分暫時性服務錯誤及永久拒絕，前者延後補送。對永久失敗的題目保留可見的失敗狀態，讓使用者知道哪幾題需要處理。

### 6. 某一卷的靜態答案檔讀取失敗，合法作答仍會顯示已儲存

- 嚴重度：中
- 位置：`src/lib/public-data.ts:19`、`src/lib/content/static-source.ts:698`、`src/lib/answer-grading.ts:91`、`src/lib/answer-grading.ts:164`、`src/lib/actions.ts:106`
- 問題：已知考卷的檔案暫時讀不到時，評分會略過該卷，呼叫端卻把整批視為入帳成功。
- 重現：記憶體驗證，使用存在的 `114-3_FA_001`、在考卷清單保留 `114-3_FA`，僅讓該卷讀取回傳空值。得到成功且待寫入列數為 0；action 會直接回成功。真實觸發條件是 Worker 尚無該卷答案快取且 ASSETS 回非成功狀態，本版 Git 內有該檔。同樣地，資料庫按實際題號過濾後會回寫入筆數，action 也未核對（`database/migrations/0022_r1_hardening.sql:151`、`src/lib/actions.ts:110`）。
- 建議改法：區分「不合法題號」與「合法考卷暫時無法載入」，後者保留待送。回傳逐筆處理結果或已收件的事件 ID，再清除對應的佇列項目。

### 7. 大份練習交卷會誤報斷線，分批失敗也可能重算前 500 題

- 嚴重度：中
- 位置：`src/components/quiz/PracticeSetup.tsx:326`、`src/components/quiz/ChapterQuizRunner.tsx:257`、`src/lib/actions.ts:94`、`src/lib/actions.ts:109`、`src/components/shell/AnswerOutboxSync.tsx:34`
- 問題：出題介面允許的題數超過首次交卷上限，而且前端只收到整批成敗，無法得知哪一批已完成。
- 重現：真實索引中「內外」有 1,860 題、「基護」有 1,296 題。選全梯次、整科、「全部」，在線上作答 1,001 題後交卷，伺服器在寫入前拒絕，畫面卻顯示「網路不穩」；留在原頁、連線始終正常時，新增佇列不會觸發補送。另一個較小例子是自訂 501 題，前 500 題 RPC 成功、第 501 題所在 RPC 失敗，前端會把 501 題全部排回去。
- 建議改法：首次交卷就按 RPC 上限分批，每批保存收件結果並主動排程後續批次。只有真正的連線問題才顯示網路提示。

### 8. 已登入者在身分載入完成前答題，畫面揭曉但沒有作答紀錄

- 嚴重度：中
- 位置：`src/components/search/SearchApp.tsx:696`、`src/components/viewer/ViewerProvider.tsx:71`、`src/components/quiz/QuestionCard.tsx:149`、`src/components/quiz/QuestionCard.tsx:213`
- 問題：搜尋結果題卡在帳號尚未確認時就接受並鎖定答案，稍後確認登入也不會補記。
- 重現：已登入者直接開搜尋結果頁，當索引與題卡已可用、`/api/me` 仍在等待時展開一題並選答。畫面會揭曉答案，該次既未呼叫儲存也未進佇列；身分回應到達後，原題卡已鎖定。慢速身分查詢就會形成這個時間窗。
- 建議改法：有登入態待確認的題卡，可暫緩接受作答並顯示載入狀態，或保留這次選答，在確認屬於原帳號後只提交一次。

### 9. 模擬考存檔寫不進去，仍告知重新整理不會遺失

- 嚴重度：中
- 位置：`src/lib/mock-exam/session.ts:209`、`src/components/mock-exam/MockExamSession.tsx:261`、`src/components/mock-exam/MockExamSession.tsx:1051`
- 問題：瀏覽器拒絕儲存或空間不足時，模擬考會吞掉存檔錯誤，使用者仍以為進度可復原。
- 重現：在禁止網站儲存、或之後遇到容量上限的瀏覽器設定中作答，再重新整理。若第一次寫入就失敗，回到新考卷；若中途才開始失敗，只能回到最後成功的進度。真實題目與正常點選即可觸發。
- 建議改法：讓存檔函式回傳成功與否，首次失敗時就在考場內提示「目前只能保留在此分頁」，並在儲存恢復後更新提示。

### 10. 管理者預覽修正答案時，畫面分數與個人錯題本相反

- 嚴重度：中
- 位置：`src/lib/content/content-edits.ts:104`、`src/lib/content/content-edits.ts:377`、`src/lib/mock-exam/session.ts:517`、`src/lib/actions.ts:45`
- 問題：主站模擬考預覽會用待發布答案批改畫面，寫入個人統計時卻仍用已發布答案重算。
- 重現：在管理者預覽情境，假設 `114-3_FA_001` 的待發布修訂把 D 改為 B，選原始 B 並交卷。成績頁會判對，帳號會記一錯。條件只涉及開啟管理模式且有待發布答案修訂的帳號；未對題庫建立任何修訂。
- 建議改法：預覽作答可明示為預覽並跳過個人統計，或由伺服器驗證管理權及內容版本，讓計分與入帳採用同一答案。

## 網站安全與輸入邊界

### 11. 刷新登入 cookie 時，Supabase 指定的禁止快取標頭被丟掉

- 嚴重度：低
- 位置：`src/proxy.ts:153`、`src/proxy.ts:201`、`src/lib/supabase-server.ts:19`、`src/lib/site-redirect.ts:19`、`pnpm-lock.yaml:1540`
- 問題：Supabase SSR 寫入登入 cookie 時也提供禁止共用快取的標頭，應用層只轉交 cookie，另建轉址回應時也只複製 cookie。
- 重現：靜態比對鎖定的 `@supabase/ssr@0.12.7`，該版 `setAll` 在寫入驗證 cookie 時會提供 `Cache-Control: private, no-store` 等指示，這裡的回呼只取第一個參數。真實登入及 token 刷新會走這條路；**跨使用者暴露屬理論**，還需要中介層共用快取並重播帶 cookie 的回應，本次未觀察到這種部署行為。
- 建議改法：在能控制 HTTP 回應的位置保留 SDK 提供的快取標頭，包含 OAuth callback 及 proxy 另建的轉址。用測試回應核對每個帶驗證 cookie 的分支都具有私有、禁止儲存的快取指示。

### 12. 回報表單的字數與資料庫採用不同計數單位

- 嚴重度：低
- 位置：`src/components/report/ReportForm.tsx:111`、`src/components/report/ReportForm.tsx:133`、`src/lib/actions.ts:561`、`database/migrations/0011_reports.sql:17`
- 問題：前端與 action 依 UTF-16 單位計數，資料庫依 Unicode 字元計數，帶表情符號的短回報可能顯示已達門檻卻無法送出。
- 重現：輸入「圖錯了🙏」。JavaScript 長度為 5，表單允許送出，資料庫依 4 個字元判定不足 5，使用者只看到一般失敗訊息。含罕用漢字的回報也可能遇到同樣差異。
- 建議改法：前端、action 及資料庫統一以 Unicode 碼點計數，同步調整輸入上限與畫面計數器。

### 13. 回報限額提示的「明天」與實際解鎖時間不同

- 嚴重度：低
- 位置：`src/lib/actions.ts:589`、`database/migrations/0022_r1_hardening.sql:33`
- 問題：畫面提示隔天可重試，資料庫實際計算最近 24 小時的回報。
- 重現：若某帳號在 12 月 8 日晚間 11 時左右已達上限，依提示在 12 月 9 日凌晨重試仍會被拒，最早要到前一天第一筆離開 24 小時窗口。此例只需順序送件，與第一輪的併發問題不同。
- 建議改法：改寫為「最近 24 小時回報已達上限」，或顯示最早可重試的本地時間。

### 14. 登入匯入訪客目標時，已失效的科目與章節仍可寫入

- 嚴重度：低
- 位置：`src/lib/plan-actions.ts:564`、`src/lib/plan-actions.ts:858`、`src/lib/plan-actions.ts:895`、`src/lib/plans.ts:765`
- 問題：一般建立學校考試會以題庫核對科目與章節，但匯入訪客目標只要求非空科目及正整數章節。
- 重現：理論。若舊訪客存檔保有現行索引已移除的章節，登入同步仍能寫入一個無對應題目的目標。現行選單產生的正常資料不會自行選到不存在的章節；受影響的是舊版或受損的本機資料。
- 建議改法：兩個入口共用同一個科目、章節驗證函式。匯入時回報哪些目標因範圍失效需要重新選擇。

### 15. 搜尋框會把整段貼上的文字寫入分享網址

- 嚴重度：低
- 位置：`src/components/search/SearchApp.tsx:147`、`src/components/search/SearchApp.tsx:196`、`src/lib/search.ts:61`、`src/app/(site)/search/page.tsx:29`
- 問題：搜尋輸入與網址解析都未設長度上限，貼入長文可產生超過入口所能接受的分享網址。
- 重現：貼入含 3,000 個一般三位元組漢字的筆記，僅 `q` 的值經百分比編碼就有 27,000 個 ASCII 字元。本頁先用瀏覽器歷史 API 更新網址；重新整理或分享後才需要入口接收整段。長網址可由正常貼上產生；正式入口是否拒絕屬理論，未測線上限制。
- 建議改法：在輸入框、網址解析及產生分享連結時共用長度限制，超過時明示可搜尋的字數。

## 已看過、未發現問題的區域

| 區域 | 核對結果 |
|---|---|
| 正式環境的開發頁、管理頁及管理寫入 | 已看過、未發現新的授權問題。六個開發頁另有環境檢查；兩個管理頁先驗 `getDevMode()` 才查資料，該函式會驗登入者的管理員資格。管理寫入也重新驗權。 |
| 登入轉址 | 已看過、未發現從 `next` 或 OAuth callback 跳往任意外站的路徑。登入按鈕固定使用目前站點的 callback；callback 排除不合格輸入，建立 Location 前再次檢查正規化後的站內路徑。 |
| 安全標頭與 cookie 其他設定 | 已看過。Next 回應設定防嵌入、MIME、Referrer、Permissions Policy 與 HSTS；`public/_headers` 明文設定的是靜態檔的索引指示。CSP 的 `frame-ancestors` 只管嵌入。瀏覽器端、伺服器端與 proxy 均在 production 指定 Secure；管理模式 cookie 同時設定 HttpOnly 與 SameSite=Lax。部署端實收標頭未量測。 |
| 知識頁、題目詳解與比較表的 XSS | 已看過、未發現一般使用者輸入能抵達可執行 HTML 的路徑。知識頁建置使用預設 `remarkRehype`，執行時將 HAST 轉 React 節點；詳解以 JSX 文字輸出，考卷圖片檔名經編碼，限定於站內圖片路徑。掃描 404 篇知識頁 JSON 的 172,866 個元素節點，未命中所查的腳本、內嵌文件、事件屬性或危險網址型態。`src` 唯一實際使用 `dangerouslySetInnerHTML` 的位置是固定的主題初始化腳本。 |
| 回報顯示與基本輸入驗證 | 已看過、未發現回報內文、管理備註或頁面路徑被當成 HTML 執行。回報須登入，類型另有資料庫列舉約束；搜尋篩選、目標日期、逐題選項及每批題數各有驗證。第 12～15 項列出核對到的差異。 |
| 題庫格式與模擬考選項對位 | 已看過、未發現問題。135 份考卷共 9,210 個不同題號，都符合提交格式；本版答案皆可由現有規則解析，含 24 題送分題。模擬考畫面雖打亂位置，送出的是原始選項字母。 |

第一輪已列的跨帳號入帳、離開模擬考頁後補送卻未更新場次旗標、跨日補送與舊答案覆蓋、回報限額併發、交卷後立即關頁等，保留原報告的追蹤編號。本報告亦排除了 `docs/external-review.md` 第四節的既定事項。[第一輪報告](../../archive/specs-2026-12/reports/report-codex-1-2026-12-08.md)

## 核對檔案索引

| 路徑 | 實際核對的檔案或產物 |
|---|---|
| 根目錄、建置 | `next.config.ts`、`wrangler.jsonc`、`public/_headers`、`pnpm-lock.yaml`、`scripts/build-knowledge.mjs`、`scripts/lib/auth-redirects.test.mjs`、`scripts/test-answer-outbox.ts` |
| 路由與帳號 | `src/proxy.ts`、`src/lib/{auth,dev-mode,routes,site-redirect,site-mode,supabase,supabase-server}.ts`、`src/components/ui/GoogleLoginButton.tsx`、`src/components/viewer/ViewerProvider.tsx`、`src/app/(site)/` 的首頁、layout、auth/callback、admin、dev、api/me、api/tables、search 及 learn/[slug] |
| 顯示與表單 | `src/app/layout.tsx`、`src/lib/{theme,report-fields,search,plans,plan-actions,knowledge-edit-actions,last-visit-actions}.ts`、`src/components/learn/{ArticleRenderer,ArticleView,QuestionList}.tsx`、`src/components/tables/ComparisonTableView.tsx`、`src/components/report/{ReportButton,ReportForm,MyReportList}.tsx`、`src/components/admin/ReportAdminRow.tsx`、`src/components/search/SearchApp.tsx`、`src/components/plan/PlanLifecycle.tsx` |
| 作答與資料來源 | `src/lib/{actions,answer-grading,answer-outbox,answer-state,quiz-utils,public-data,data}.ts`、`src/lib/content/{index,content-edits,static-source}.ts`、`src/lib/mock-exam/{data,session}.ts`、`src/components/quiz/{ChapterQuizRunner,QuestionCard,PracticeSetup}.tsx`、`src/components/shell/AnswerOutboxSync.tsx`、`src/components/mock-exam/{MockExamSession,ResultView,QuestionView,RichText}.tsx`、`src/app/(exam)/mock-exam/` 的 layout 與單卷頁 |
| 約束與產物 | `database/migrations/{0011_reports,0014_knowledge_favorites,0016_answer_state,0018_user_plans,0022_r1_hardening}.sql`、`public/quiz-index.json`、`public/content-data/papers/*.json`、`public/knowledge-data/articles/*.json`、本機鎖定版 `@supabase/ssr/src/{cookies,types}.ts` |
