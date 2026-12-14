# 4A 程式、資料流與安全檢測

2026-12-14｜本機 main `4cb3e952968b048a1b4c782e411a932505e796a6`｜Node 22.19.0

審查期間 main 從 `07c831b0` 更新，已重查 R6 最後一包並以新版本重跑檢查。依 `docs/launch-plan.md` 第一節，線上仍為 `cc4dce01`。本報告評估待部署程式。四種筆記已開，AI 公開開關仍關閉。

**共 14 項，高 1、中 8、低 5。** 建議部署前先處理 A01 的帳號切換、A02 的覆寫與 A03 的刪除競態。A01 的資料層結果可重現，實際瀏覽器要遇到身分更新空窗才會觸發。沒有證據顯示線上已發生資料外洩。

所有重現均指本機測試資料或模擬相依服務。「實測」限函式、記憶體 storage 或 SQLite，「推演」指依程式分支核對，未操作真人帳號。沒有啟動網站、連線正式服務、傳送金鑰或執行遠端 migration。唯一新增檔案為本報告。

## 一、資料隔離與刪除

### A01　高｜換帳號的空窗可能把上一人的新筆記存給下一人

- 位置　`src/components/notes/QuestionNotes.tsx:120–159`、`NotesBook.tsx:191–205`（同目錄）、`src/lib/notes/actions.ts:46–51,67–82`、`src/lib/notes/access.ts:30–42`、`src/components/viewer/ViewerProvider.tsx:184–215,226–248`、`src/lib/auth-sync.ts:68–88`。
- 重現（資料層實測，UI 時序推演）　在 A 的知識頁編輯一則尚無 ID 的新筆記。模擬另一頁已換成 B、原頁身分重讀尚未完成，讓同一草稿在此時儲存。記憶體測試先建立 A 草稿，再切換模擬 session 送出，結果成功且新增列的 `user_id` 為 B。正常收到通知並完成重掛會縮小空窗，公開閱讀頁從上一頁快取恢復時不會走私人頁的身分核對。
- 影響　共用瀏覽器可能把 A 的草稿交給 B。已有 ID 的跨帳號編輯、刪除在 SQL 會被擋下。新增沒有舊列可比對，僅靠當下 session 無法知道草稿原屬誰。
- 建議　比照作答的 `expectedUserId`，建立草稿時固定擁有者，新增、轉存與讀取回應都核對。身分未明時暫停儲存，若不符則保留原稿並提示。SQL 仍只採伺服器認證的 UID。

### A02　中｜舊編輯稿可以覆蓋已成功追加的 AI 回答

- 位置　`src/lib/notes/repo.ts:113–151,154–185`、`src/components/notes/NotesBook.tsx:147–173`、`src/components/notes/QuestionNotes.tsx:137–161`。
- 重現（實測）　兩頁開同一則「舊版」。一頁以 DEV 權限追加「甲」，另一頁沿用原始內容存「舊版 + 人工」。兩次都成功，讀回只剩人工版本，AI 旗標仍保留。對照組同時追加甲、乙，得到一次成功、一次 `conflict`。
- 影響　一般編輯最後寫入者覆蓋前人。同一人跨裝置編輯也會少字，無須啟用 AI 即可發生。追加時已有版本檢查，普通更新只有 ID、擁有者、來源和額度條件。
- 建議　所有編輯都提交開啟時的版本，以單調遞增版本做條件更新。遇版本衝突保留草稿、顯示新內容並讓使用者合併。自由筆記標題與科目也要一併核對。

### A03　中｜刪除成功後，較早送出的新增筆記仍能落回 D1

- 位置　`src/lib/actions.ts:864–889`、`src/lib/notes/db.ts:7–29`、`src/lib/notes/repo.ts:125–142`、`src/components/ui/DeleteMyData.tsx:106–129`。
- 重現（實測）　模擬一筆新建已通過身分、來源與壓縮檢查，在 INSERT 前暫停。先讓同帳號的 `clearMyNotes` 完成，再恢復這次新增。兩邊都回成功，最後用量為 1 則。對照已刪的舊 ID，UPDATE 回 `missing`。
- 影響　D1 批次本身能清掉三張表，但無法辨認刪除前開始、在刪除後才執行的新增。此情境只需同帳號兩個分頁，與 Supabase 的作答重置時間無關。
- 建議　在 D1 保留每帳號的資料版本，清除時與刪除同批遞增。草稿取得舊版本後，新建及轉存須在寫入 SQL 內核對版本，過期就拒絕並通知其他分頁清快取。

## 二、作答、補送與回饋

### A04　中｜獨立補送的舊標記會改到刪除後重做的同一題

- 位置　`src/components/quiz/ChapterQuizRunner.tsx:695–720`、`src/lib/answer-outbox.ts:1451–1467,1661–1675`、`src/lib/actions.ts:195–217,239–242`、`database/migrations/0028_answer_events.sql:353–365,390–409,438–464`。
- 重現（佇列實測、SQL 推演）　裝置甲已成功答對，離線後標「不確定」，只剩標記待送。乙刪除資料後重新答對該題。甲上線。測試中佇列存有 `answerAt`，實際補送只有題號、標記、UID。RPC 鎖住的是當前題目，無法核對這次標記對應的作答。
- 影響　新答會被舊標記改成不確定，若有位元 64 還會扣回連對天數。未重做時沒有目標列，標記本身不會重建整題。這與同一筆作答兩台裝置同時改標記的既定行為不同。
- 建議　立即與補送路徑都帶目標作答版本，RPC 在鎖內核對最後作答和重置版本。舊版無識別的待送標記先重新確認，不直接套到新答。

### A05　中｜同日第二次答對後切換不確定，連對天數會多一天

- 位置　`database/migrations/0028_answer_events.sql:31–47,438–449`、`database/migrations/test_0028_answer_events.sql:85–103`、`src/components/quiz/ChapterQuizRunner.tsx:1288–1299`。
- 重現（SQL 推演）　今天首次答對，連對由 0 變 1，有位元 64。隔幾秒另開一輪再答對同題，因是同日不加分，64 清空。等寫入後按一次不確定再取消。第一次沒有扣，取消時因今天答對且沒有 64 又加 1，最後變 2。
- 影響　同一天可計為兩個連對日，提早達到複習門檻。現有測試從「本次已加分」開始，未覆蓋第二次同日作答。
- 建議　分開記錄「當日已計分」與「本次可恢復的加分」，取消標記只補本來符合條件的分數。加測同日重做、送出前已標不確定及跨日取消。

### A06　中｜過期模擬考沒有送出任何題，仍顯示作答已記錄

- 位置　`src/lib/answer-outbox.ts:281–297,1931–1965,2139–2151`、`src/components/mock-exam/MockExamSession.tsx:189–209,529–555,571–605`、`src/components/mock-exam/ResultView.tsx:270–284`。
- 重現（實測）　取已登入主站帳號的已交卷存檔，原先未成功入帳、無 recorded 旗標，31 天後重開。在 `submitAnswersChunked` 傳入一個 31 天前的有效選項，模擬提交函式被呼叫 0 次，結果卻為 `ok:true`、`saved`、`acceptedIds:[]`。另一路徑若整批收到 `rejected_reset`，模擬考同樣只看 `res.ok`。
- 影響　舊結果會被標成已入帳，錯題和統計實際沒有增加。此處保留既定 30 天淘汰與刪除拒收規則。
- 建議　區分「沒有待送」、「已過期／已作廢」與「確認入帳」。清理完成仍可停止重送，只有確認入帳或已入帳的重複事件才顯示成功。混合批次應顯示實際筆數。

### A07　中｜錯題移出提示早於寫入，晚到的答案也被算入移出數

- 位置　`src/components/quiz/ChapterQuizRunner.tsx:839–857,968–999,1226–1235,1600–1609,1694–1699`、`src/lib/quiz-utils.ts:109–127`、`database/migrations/0028_answer_events.sql:231–237`。
- 重現（推演）　在錯題重做或今日複習用立即對答，離線答對即出現「已移出錯題」。另一裝置稍後又答錯這題，第一台才恢復連線。舊答為 `late`，只計活動，現況仍是錯題。前端將它歸入 saved，結果頁仍可計入已移出。
- 影響　學生收到的移出確認和實際錯題管理不符。這是 R6 新提示與事件結果的銜接問題。
- 建議　即時先回饋答對，確定本次更新了最新狀態再說移出。補送、直接交卷與恢復快照共用同一判斷，不能只看已出列。

## 三、身分、故障處理與測試

### A08　中｜暫時讀不到登入身分，可能清掉仍有效的 AI 金鑰

- 位置　`src/lib/data.ts:245–249`、`src/app/(site)/api/me/route.ts:14–29`、`src/components/viewer/ViewerProvider.tsx:64–71,130–148`、`src/lib/ai/key-store.ts:64–76`。
- 重現（推演）　在 DEV 帳號保存測試金鑰，讓伺服器端 Auth 回傳 `user:null` 並附暫時性錯誤。取身分函式只讀 data，`/api/me` 回正常匿名結果，viewer 隨即執行 `reconcileKey(null)`。對照瀏覽器直接抓不到 `/api/me` 時，fetchViewer 會回 null，未走此清除路徑。
- 影響　即使沒有登出或換帳號也要重新輸入金鑰。其他依賴身分的操作也可能被誤判為訪客。
- 建議　分開已登入、確認未登入與暫時無法驗證三種結果。暫時失敗回可重試狀態，暫停使用金鑰和個人操作，確認登出、換人或刪資料時才清除。

### A09　中｜收藏查詢失敗會覆蓋原本正確的快取

- 位置　`src/lib/actions.ts:661–675`、`src/lib/data.ts:342–376`、`src/components/favorites/FavoritesProvider.tsx:125–149,164–180`。
- 重現（推演）　帳號已有題目及表格收藏。讓三類查詢中的表格查詢暫時失敗，其餘成功。回傳仍是已登入，表格變空陣列，前端把這份部分結果寫回 sessionStorage。若整個 action 拋錯，前端又會設為未登入。
- 影響　原收藏仍在伺服器，星號和列表卻像被清空，沒有讀取失敗提示。
- 建議　逐類回傳載入狀態，只有成功的類別覆蓋同帳號快取。讀取失敗時標示資料可能過期並提供重試，確認身分失效才切到訪客。

### A10　低｜表格配對變更後，原有筆記在內容頁消失且不能編輯

- 位置　`src/lib/table-pairs.ts:35–39`、`src/lib/notes/targets.ts:36–47`、`src/lib/notes/actions.ts:37–43`、`src/lib/notes/repo.ts:98–105,138–148`、`src/lib/notes/origins.ts:33–36`。
- 重現（舊資料模擬實測）　以 `tbl_生解Ch05_motor_neuron_and_posture` 為配對前的 target_id。這張表在 `bc6c6bb9` 新增配對，現行寫讀會改查 `kb-spinal-cord-spinal-nerves-umn-lmn-d6d1de02`。實測內容頁 0 則，收藏本 1 則，編輯原 ID 回 `missing`。
- 影響　既存內容仍可匯出或刪除。實際影響取決於配對前是否已有資料，未查遠端，當時僅 DEV 開放。
- 建議　新配對加入時同步核對舊鍵，讓摘要、讀寫和分組共用別名對照。遷移時保留筆記 ID、兩邊既有內文及用量。

### A11　低｜功能暫停開放時，刪除確認框漏列仍會刪掉的資料

- 位置　`src/components/ui/DeleteMyData.tsx:106–121,143–150`、`src/lib/actions.ts:875–881`、`src/lib/notes/permissions.ts:28–38`。
- 重現（推演）　以先前曾存筆記或金鑰的一般帳號，在相應功能總開關關閉後開啟刪除確認框。文字依現在能否使用功能決定，實際清除卻不受開關限制。
- 影響　使用者仍能在唯讀入口看到舊筆記，刪除前卻可能不知道這些內容及本機 AI 設定也會清掉。目前四種筆記都開，回退開關時才有筆記漏列問題。
- 建議　確認框固定說明「若有」的舊筆記、AI 筆記與本機金鑰、預算及用量，不需額外查詢。

### A12　低｜D1 摘要失敗時，有筆記的段落被歸入未標記

- 位置　`src/components/notes/NotesProvider.tsx:51–67,125–127,180–183`、`src/components/notes/TargetNotesDrawer.tsx:74–77,140–148`、`src/components/notes/QuestionNotes.tsx:63–76`。
- 重現（推演）　已有段落筆記，模擬第一次載入摘要失敗，再開段落總覽。預載錯誤被忽略，尚未取得的計數用 0 表示，各段落都被視為沒有筆記。單獨開啟內文才會重新讀取或顯示錯誤。
- 影響　讀者可能以為資料遺失。失敗當下資料仍在 D1。
- 建議　摘要分成讀取中、成功、失敗，成功後才區分有無筆記。失敗時在總覽提供一次重試。

### A13　低｜AI 連線長時間沒有結果會卡住同分頁後續提問

- 位置　`src/components/notes/AskAI.tsx:59–84,139–141`、`src/lib/ai/gemini.ts:63–76,115–137`。
- 重現（推演）　以只在取消時結束的本機 fetch 替身送出提問，保留面板掛載，切到另一題送出。原請求一直持有模組的 pending，後續提問被擋。使用者取消或元件卸載可解除。
- 影響　連線懸置時沒有應用層逾時或等待多久的說明。AI 目前僅 DEV 可用。
- 建議　合併手動取消與逾時訊號，區分取消、逾時及連線中斷。提示原請求可能已計費，維持不自動重送。

### A14　低｜筆記整合測試受正式開關、表格配對與前案失敗連帶影響

- 位置　`scripts/test-notes-targets.mjs:32–49,51–69,82–102,121–145,180–187,206–209,223–240`、`src/lib/notes/config.ts:1–8`。
- 重現（實測）　原檔執行 `node scripts/test-notes-targets.mjs` 得 3 過、9 失敗。第一項仍預期舊表格 ID。部分案例將 `session.dev=false` 當成筆記已關閉，斷言中止後沒有重設共用 session，後續 AI 測試也受影響。僅在記憶體套入關閉筆記的測試設定並更新該表的預期配對，12/12 通過。
- 影響　原測試在目前 main 無法當作發布門檻。9 個失敗含連鎖結果，不能推論有 9 個權限問題。
- 建議　每案獨立 session 與資料、明確注入全開／全關／部分開啟的設定。用固定配對資料，另留一項比對現行靜態索引。

## 四、六個面向的核對結果與限制

### 作答與訪客

- `database/migrations/0028_answer_events.sql:161–168,202–245,305–350` 以帳號交易鎖協調作答與刪除。正常時間的舊事件早於 reset 即拒收。同題與最新作答同秒才視為重複，事件鍵供回應配對，資料庫沒有保存所有歷史鍵。`src/lib/actions.ts:120–161`、`src/lib/account-guard.ts:27–55` 核對預期帳號。依 `docs/archive/specs-2026-12/answer-events-plan.md:57–65,146–153`，舊入口相容、晚到再重送及極端裝置時間校正不另立問題。A04 是只有標記待送的情形。
- G-1b 三個入口 `src/app/(site)/chapters/[chapterId]/quiz/page.tsx:304–305`、`diseases/[tag]/quiz/page.tsx:99–100`、`learn/[slug]/quiz/page.tsx:113–114` 傳入登入狀態。共用 `ChapterQuizRunner.tsx:225–228,323–328,408–432,697–708,738–769,905–938,1029–1031,1291–1305,1342` 固定本輪身分，訪客不寫作答、標記、續答或最近測驗。受控題卡 `QuestionCard.tsx:148–149,291–308` 回交 runner。未見登入後自動補存這輪答案的路徑。登入提示偏好仍可留本機。
- 模擬考另有訪客存檔與明確承接流程，見 `src/lib/mock-exam/session.ts:515–562`、`src/components/mock-exam/MockExamSession.tsx:289,529–545`。已登入使用自己的存檔，符合意圖與 nonce 才自動承接，其他有效訪客存檔先確認。

### 筆記與刪除

- `database/d1-notes/migrations/0001_init.sql`、`0002_notes_meta.sql` 配合 `src/lib/notes/repo.ts:26–52,113–185,209–265`。單則算標題加正文 UTF-8，總額算 gzip 正文。測試「字」加 8,189 個 ASCII 字元成功，再多一個拒絕。用 30 bytes 個人額度並送兩筆各 21 bytes，結果 1 成功、1 quota，最後 21 bytes。額度條件在寫入 SQL，觸發器同時更新用量。未模擬管理者在請求中途調整額度。
- 實測一般訪客不能新增，別人的 ID 不能改刪。只關 kb 且保留 table 時，kb 內容讀取、新增、置頂均拒絕，文章摘要只含表格，本人收藏本仍可讀、匯出、刪除。批次混入別人、舊版或重複 ID 均未刪任何列，兩筆合法選取同批刪除成功。版本比較依賴毫秒 `updated_at`，未對真實 D1 做並發壓測。
- 正常清除使用已核對的 UID，D1 同批刪 `note_usage`、`notes`、`note_quota_overrides`。模擬成功後筆數與 bytes 均歸零，D1 拋錯回「筆記沒有刪除成功，請再按一次」。Supabase 先完成，兩庫無共同交易，D1 失敗時本機清理尚未執行。依 `docs/specs/personal-notes-u1.md:110–115`，缺 binding 時警告並略過屬已定案例外，不能拿這個成功回傳證明已刪。主站 `wrangler.jsonc:8–12` 有宣告 binding，未核對遠端。

### AI 與 CSP

- `src/lib/ai/key-store.ts:21–81` 使用 localStorage 明文加 UID，React 訂閱遮罩。`src/lib/ai/gemini.ts:115–135` 直連固定 Google 來源，以 header 帶金鑰，禁止跟隨轉址、不帶 cookie。未見將金鑰送進本站 action、提示或筆記的路徑。明文儲存仍要信任同源程式及共用裝置環境。
- `src/components/ui/LogoutButton.tsx:43–72`、`src/lib/logout-cleanup.ts:44–69` 在登出成功後清除，失敗保留。換帳號、確認匿名與刪資料也有清理路徑。AI 用量和預算按帳號保留到刪除。若瀏覽器拒絕 removeItem，`clearKey` 會回 false，登出呼叫端未檢查，不能保證裝置清理成功。
- `src/lib/ai/prompt.ts:11–25,34–54` 分開 systemInstruction 與 JSON 資料，題幹、選項、詳解和學生問題都當資料。此措施降低指令混淆，不能保證模型遵循。未提供工具或讀取筆記的上下文。`src/components/notes/QuestionNotes.tsx:39–41`、`AskAI.tsx:30–39,290–291`、`src/lib/notes/actions.ts:54–82` 限題目提問，轉存自由筆記另驗兩邊權限，未見自由筆記直接提問。
- `src/lib/notes/format.ts:9–30,113–115`、`src/components/notes/NoteBody.tsx:55–82`、`src/lib/notes/export.ts:14–52,65–81` 使用受限格式、React 文字節點、固定來源連結與轉義，未見將模型原文直接當 HTML 的路徑。未驗證第三方 Markdown 閱讀器。
- **L-2 切換判斷**　`next.config.ts:48–70`、`src/lib/ai/config.ts:31–32,44–49` 現在已強制 frame-ancestors，切 true 增加 connect-src 強制。建置時有正確 Supabase URL，且連線限同源、該 Supabase HTTP／WebSocket 來源與 Gemini 時，現有主要請求符合清單。若建置缺 URL 或實際來源不同，瀏覽器 Auth 可能被擋。OAuth 頂層導航不屬於此指令。這次切換不限制 script-src，也不能獨力保護 localStorage。建議沿用 L-2，在預覽版確認回應標頭、登入刷新、AI 問答、取消及補送，再決定強制。未實測瀏覽器 CSP。

### 權限、轉址與後台

共核對 5 個 `"use server"` 模組的 43 個匯出及 4 個 Route Handler，另看 3 個 admin 頁面與 9 個 dev 頁面。公開內容端點與登入 callback 有意允許匿名進入。

| 位置 | 身分與用途 |
|---|---|
| `src/lib/actions.ts`（15） | 作答、標記、刪除核對帳號。收藏、回報及個人狀態依已驗證使用者。撤回走 `database/migrations/0024_withdraw_report.sql:44–71` 驗本人。改題、改表、處理回報與開 DEV 驗 admin，關 DEV 僅刪 cookie |
| `src/lib/plan-actions.ts`（8）、`last-visit-actions.ts`（1） | 各入口 getUser 後才寫。最後閱讀為盡力寫入，失敗不打斷閱讀 |
| `src/lib/knowledge-edit-actions.ts`（3） | 本機 development 加 getDevMode，正式環境拒絕 |
| `src/lib/notes/actions.ts`（16） | 由 access 取得身分並排除考場，依來源或本人舊資料管理授權。新增草稿身分一致性見 A01 |
| `src/app/(site)/api/me/route.ts`、`api/tables/[tableId]/route.ts`、`api/quiz/resume-questions/route.ts` | me 回本人或匿名，private/no-store。另兩支只回公開靜態內容，續答另驗題號、數量及重複 |
| `src/app/(site)/auth/callback/route.ts:6–34` | 交換授權碼，失敗回固定站內頁。成功路徑經 `src/lib/routes.ts:53–61` 與 `site-redirect.ts:6–22` 正規化及同源檢查 |
| `src/lib/use-back-link.ts:29–32`、`search.ts:119–126`、`mock-exam/login.ts:37–42` | returnTo 限搜尋或筆記收藏本格式，考場 next 限考場內。靜態追查未見直接轉往任意外站的分支 |
| `src/app/(site)/admin/{analytics,reports,ui}/page.tsx` 第 33、13、15 行 | `src/lib/dev-mode.ts` 搭配 `auth.ts:35–47` 核對 cookie 與管理員。`src/proxy.ts:91–98` 正式站攔 dev，另逐頁核對 development 限制（admin-analytics、favorites、mistakes、notes、practice、quiz、report、stats、ui） |

## 五、3,000 人用量

`node scripts/supabase-usage-audit.mjs --strict` **通過**。8 個檔案共 64 處呼叫，內容表 0、個人資料 42、管理 22，白名單外 0。這是靜態呼叫點數，未涵蓋 Auth 次數、D1、重試或實際流量。以下依 `personal-notes-u1.md` 第九節、`notes-phase-2.md` 第五節與 `notes-phase-3.md` 第六節分情境試算，避免重複加總。

| 每人每日假設 | 3,000 人合計 | 讀寫特性 |
|---|---|---|
| 20 個掛載題目詳解的頁面，每帳號 300 則題目筆記 | 60,000 次摘要，約 18 萬次 SQL，約 1,800 萬筆索引項目量級 | `NotesProvider.tsx:52–67,142–145,180–183` 同頁共用 Promise，換路徑重建。`repo.ts:26–52` 每次讀 DISTINCT 目標、設定、用量，沒有按本頁題號縮小 |
| 10 篇知識頁加 5 個獨立表格頁 | 45,000 次摘要 SQL | `repo.ts:68–95` 單次合併查詢，不隨段落數發出個別請求。每頁假設 20 筆匹配，約 90 萬筆匹配資料，另計設定與用量 |
| 點開 10 個不同題目筆記 | 30,000 次內文查詢 | 每題 1–5 則約 3–15 萬列，限本人及該目標 |
| 5 次一般新增或更新 | 15,000 次動作，約 30,000 次邏輯列異動 | 每次筆記與用量各一列，另有設定和用量讀取，未計索引維護。只改置頂或顏色為一列 |
| 收藏本 2 次載入，每人 300 則 | 約 180 萬則讀取及解壓 | 若每日實際翻 10 頁或送出 10 次篩選，變成 900 萬則，另計摘要與匯出 |
| 每人各提交一批 50 題、無重試 | 3,000 次作答 RPC，150,000 個事件 | 每批另驗身分，標記另算。超過 500 題或 50 卷切批，網路恢復時可能集中補送 |

**主要成本在重讀整個帳號。** `src/components/notes/NotesBook.tsx:86–107,174–180`、`src/lib/notes/actions.ts:111–129`、`repo.ts:98–110`、`collection.ts:31–59` 先讀取、解壓全部正文，再每頁切 20 組。記憶體種入 41 則，翻三頁回 20、20、1 組，三次都執行相同無 LIMIT 的正文查詢。這是既定搜尋設計的成本。優先量測每次實際讀列、CPU、解壓量和耗時。無搜尋時可先分頁取目標鍵再讀該頁，題號摘要可按頁面題號批查。不要跨帳號共用快取。上述為估算，未量測 D1 計費列數或 Workers 延遲。

## 六、本機驗收與查閱範圍

| 檢查 | 結果 |
|---|---|
| Node 22 `--experimental-strip-types` 執行 `scripts/test-*.ts` 指定項目 | answer-outbox 29、mock-exam-guest 15、mock-exam-ut1 5、quiz-resume 10、quiz-utils 18、account-favorites 3、account-guard 6 全過。w1-error-marking、stats-marks、legacy-guest-plan 均退出 0 |
| `scripts/test-{ai,notes-access,notes-book}.ts` | esbuild 記憶體打包，31/31 通過。含 10 組身分與站別各 1,024 種設定，Google 請求為模擬 |
| `scripts/test-notes-{format,contrast,titles}.mjs`、`test-notes-targets.mjs` | 前三支通過。後者原檔 3/12，隔離測試條件後 12/12，見 A14。另在記憶體測部分來源關閉、帳號切換、版本競態、配對、額度、刪除與分頁 |
| ESLint、UI、文件 | `node_modules/.bin/eslint --no-cache` 0 error，既有 `scripts/table-merge.mjs:34` 1 warning。check-ui 通過。docs-sync-check 退出 0，68 頁中既有 14 份知識庫 C2 文件缺少程式對應，本批沒有命中 |
| TypeScript | `node_modules/.bin/tsc --noEmit --incremental false` 退出 2，缺 .next 路由型別時出現 91 筆診斷，其中 60 筆涉及 PageProps。以已安裝 Next 的 createRouteTypesManifest、generateRouteTypesFile 讀 61 個 page、4 個 handler、10 個 layout 與具名 slot，僅在記憶體提供 routes.d.ts 後 TypeScript 全專案 0 診斷。未執行會寫檔的 next typegen 或 build |
| 驗證限制 | 未跑 PostgreSQL 的 `test_0028_answer_events.sql`，僅核對 SQL 與既有斷言。SQLite 測試使用兩份 D1 schema 及模擬 binding，無法代表正式分散式環境。未跑會用實際 binding 的 test-notes-d1 或 test-notes-collection |

查閱檔案依各項位置、權限盤點與測試表列示。另核對 `AGENTS.md`、`docs/agent-workflow.md`、`docs/external-review.md`、`docs/launch-plan.md` 第一節、`docs/網站/總覽.md`、作答「離開與存檔／不確定／錯在哪」、`docs/specs/checklist.md` 第七、八節、`交辦提示詞.md`、`launch-open-notes-ai.md`、`U2a-AI問答決策筆記.md`、`report-r6-rwd-notes.md`、封存 S-1、S-2、S-2-fix、R1–R3、guest-scope-audit、12-10／12-14 checklist 及 Git 歷史兩輪 Codex 報告（`6ddb7bc0`、`187499b9`）的相關段落。既定不改、已修的舊流程及已排 L-2 的 CSP 開關未重列。
