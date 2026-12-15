# 4B｜程式安全與個人資料覆核

**發布前必修（建議 A 列為放行條件）**　① B01 正式環境缺少 D1 綁定時，停止回報「已刪除」。② B02 登出或刪資料後若無法移除本機金鑰，須明確提示。③ B03 對會儲存私人文字的新建目標與回報，補上原帳號核對。另請在發布前核實 B04 的流量保護及 CSP 建置來源，修復 B08 的失效測試。**沒有本機證據表明已發生跨帳號外洩或正式服務中斷**。B01、B02 有函式實測，B03 是換帳號時序推演。A03、A04、A10 依既定決議排發布後。

2026-12-15 · Codex Astra · `astra-audit-4b` · 只新增本報告 · 待 A 獨立審查

- 依 `git diff 4cb3e952..main -- src database`，本次固定在 `aa20897006f2f97c970830c9836af3155b7edb42`，156 檔，+7,636／−1,938。另查共用登入、權限、標頭、靜態內容、測試和修正歷史。以下行號皆屬此版，省略的 `components/`、`lib/`、`app/` 路徑均在 `src/` 下，SQL 短名在 `database/migrations/` 下。
- [4A](report-audit-A-code-security.md) 原 14 項按原問題判定，**已修 11、部分 0、未修 3、不再適用 0**。A11 原先的筆記及金鑰漏列已修，新加的螢光另列 B07。A13 逾時機制已修，測試斷言另列 B08。
- B01～B08 是這輪的發布建議與防護缺口，含 4A 已提及的例外和容量成本。中 5、低 3，無新增高項。實測只指本機函式、模擬依賴或記憶體 SQLite。推演按程式分支與正常操作估算。未做外站探測、繞過或負載攻擊，未以真實身分、密碼、金鑰、正式服務或遠端設定驗證。沒有跑站、合併或部署。只在記憶體測試庫載入既有 D1 schema，未改 migration。

## 一、依發布時機排序

### B01　中｜缺 D1 綁定仍可回報清除完成｜發布前

- **位置**　`lib/notes/db.ts:7–29`、`lib/actions.ts:902–928`、`components/ui/DeleteMyData.tsx:105–129`、`wrangler.jsonc:8–13`。
- **實測**　在隔離副本以 production 分支和注入的 `getDb` 執行 `clearMyNotes`。回傳 undefined 時記警告且 `ok:true`。對照組的假 batch 丟錯時 `ok:false`。正式環境取得 context 時拋例外也有失敗分支。記憶體 D1 正常時同批清四表且保留另一帳號。
- **推演與影響**　主站設定有宣告 NOTES_DB，未查部署是否確實掛載。若缺綁定，Supabase 先成功後，畫面仍顯示已刪除並清本機，D1 舊資料可能保留。這是設定異常時的回報問題，與 A03 時序無關。`docs/網站/基本運作/刪除我的資料.md` 現行說明確有略過規則。
- **最小修法**　主站 production 在開始清除前先驗 binding，缺失即中止。清除當下再防一次，兩階段分別記錄結果，只在全部完成後顯示成功。後段失敗要說明已完成哪一步，提供可重試狀態。保留本機明確免綁定模式。

### B02　中｜共用裝置無法清除金鑰時沒有告警｜發布前

- **位置**　`lib/ai/key-store.ts:23–35,69–81`、`lib/ai/draft-cache.ts:108–127`、`lib/logout-cleanup.ts:44–69`、`components/ui/LogoutButton.tsx:48–70`、`components/ui/DeleteMyData.tsx:109–116`。
- **實測**　用只有 `removeItem` 且會拋錯的記憶體替身，不寫入任何憑證。`clearKey` 回 false，`clearLocalActivityOnLogout` 正常結束、回 undefined。對照 `test-ai.ts` 的一般登出、換帳號與清理均通過。設定頁手動清除已檢查結果（`components/notes/AISettings.tsx:84`）。
- **推演與影響**　Auth 可已登出，但瀏覽器內先前的明文金鑰或問答快取可能尚在。UID 比對能限制正常介面取用，無法證明裝置已清乾淨。快取清理函式也會自行吸收錯誤。
- **最小修法**　讓金鑰及快取清理分別回報結果，登出成功仍保持登出。任何一項無法確認時，保留可見的共用裝置提示，引導清除此站資料。不要記錄金鑰、內容或完整儲存值。

### B03　中｜部分個人寫入只核對送出時的身分｜私人文字發布前，其餘發布後

- **位置**　`lib/plan-actions.ts:46–55,132–145,466–480,598–620`、`lib/actions.ts:608–633,717–769,774–821,873–890`、`lib/last-visit-actions.ts:7–16`、`lib/auth-sync.ts:68–88`、`components/viewer/ViewerProvider.tsx:124–149,221–258`。
- **推演**　共用瀏覽器原帳號正在填學校目標名稱或回報。若另一頁換人且舊表單尚未收到重載通知，伺服器能辨認當前身分，但上述介面沒有帶開表單時的 UID。未做雙分頁真人測試。私人頁重載和前端狀態更新會縮短空窗。
- **影響**　這些操作不能指定任意他人 UID。剩下的不確定性是表單來源與收件帳號是否相同。修改既有目標另有本人和 ID 條件，新建文字較敏感。收藏切換、到訪等也可能與當下使用者意圖不同。
- **最小修法**　仿 `lib/account-guard.ts:63–78` 在表單建立時固定 owner，缺值或與 getUser 不符就拒絕，提示切回原帳號。先補含私人文字的 `saveSchoolPlan`、`submitReport`，同步涵蓋新建國考目標。其餘個人變更分批採用，背景到訪可在身分未定時略過。SQL 繼續只採實際 UID。

### B04　中｜請求頻率與離線補送的容量保護需驗收｜發布前確認，發布後優化

- **位置**　`app/(site)/api/quiz/resume-questions/route.ts:13–72`、`lib/quiz-resume.ts:13`、`lib/content/static-source.ts:315–328,489–493`、`lib/answer-outbox.ts:37–62,1715–1775`、`lib/actions.ts:244–254`、`0030_unsure_streak.sql:111–123`。各限制見第五節。
- **推演**　正常續答會依所需考卷載入公開資料。連線恢復後答案分批，已就緒的標記則逐題送出。每天標記額度用完時與暫時斷線一樣走退避。未做壓測，也沒有遠端 WAF 或限流規則證據。
- **影響**　單次大小、已存筆數及每日成功修改上限都不能保證請求頻率。訪客操作有 Worker 和靜態檔成本，登入後另有 Auth、RPC 或 D1 成本。無法據此判定服務一定會或不會超額。
- **最小修法**　發布前由 A 核實邊緣對匿名高成本請求的頻率與大小限制、登入後依 UID 的讀寫預算及告警。缺少時先設可觀測的保守限制並保留正常考卷用量，避免只按校園共用 IP 判斷。標記每日限額另回可重送時間，暫停至重置。補送每輪限制標記筆數，加入隨機延遲，保留待送資料。

### B05　中｜收藏本分頁仍解壓全部正文｜發布後，發布前建立觀測基準

- **位置**　`lib/notes/actions.ts:180–207`、`lib/notes/repo.ts:48–51,98–110`、`lib/notes/collection.ts:6,31–61`、`components/notes/NotesBook.tsx:204–225,474–482`。
- **推演**　同帳號每次向伺服器取一頁或變更篩選，先查全來源，再每 32 則一組解壓，最後才切每頁 20 組。4A 的 41 則本機分頁試驗屬前次證據。本輪測試驗證分組功能，未量測 CPU。
- **影響**　翻頁成本隨本人總筆數成長。題目摘要也會查本人全部有筆記題號。3,000 人量級見第五節。
- **最小修法**　先記錄讀列、解壓位元組、耗時及失敗率，不記錄內容。無關鍵字時先取當頁目標與排序資料再讀正文，全文搜尋和匯出獨立限頻。摘要限本頁題號或使用按 UID 分隔的短期快取。

### B06　低｜公式有單次限制，整頁排版仍缺總量預算｜發布後

- **位置**　`lib/notes/format.ts:49–69,84–94,203–245`、`components/notes/NoteBody.tsx:90–115`、`components/notes/Formula.tsx:5–19`、`components/notes/render-formula.ts:6–12`。
- **實測**　`test-note-latex.ts` 的 16 個一般、錯誤、跳脫、貨幣及往返樣例通過。測試使用 renderToString，未覆蓋瀏覽器實際 DOM 排版時間。
- **推演與影響**　每個公式各自執行。`trust:false`、`strict:"error"`、`maxExpand:500`、`maxSize:10` 分別約束受信任指令、嚴格語法、巨集展開和指定尺寸，無法給整頁 CPU、節點數或總耗時上限。單則有大小限制，影響以本人閱讀與預覽卡頓為主，未證實阻斷。參考 [KaTeX 安全說明](https://katex.org/docs/security)與[選項定義](https://katex.org/docs/options)。
- **最小修法**　限制每個公式長度、每則及每次畫面排版量，超出時顯示原文並讓讀者主動展開。保留現有選項與文字降級，在低階手機量測。

### B07　低｜刪除確認未明列螢光｜螢光公開前

- **位置**　`components/ui/DeleteMyData.tsx:141–146`、`lib/notes/db.ts:21–26`、`lib/notes/config.ts:1–8`。
- **實測**　`test-highlights-d1.mjs` 第 5 案驗證關閉功能仍清四表。**推演**　對已有畫記者，確認文案列了筆記與 AI 設定，未逐項指明螢光。現僅管理員 DEV 可新增。
- **影響與最小修法**　使用者可能漏估清除範圍。固定加「若有儲存的知識頁螢光」，不依開關決定，不加查詢。

### B08　低｜知識頁 AI 測試仍要求舊的取消訊號物件｜發布前修測試

- **位置**　`scripts/test-kb-prompt.ts:256–305`、`lib/ai/gemini.ts:76–95,139–161`、`scripts/test-ai.ts:314` 起。
- **實測**　原檔打包後 8/9，唯一失敗為第 8 案。第 275 行要求 fetch 訊號與來自面板的訊號物件相同。P1 為合併逾時另建 controller，mock 內斷言被一般錯誤處理接住，最後第 296 行讀到 undefined。只在記憶體將斷言改為驗證有效且未取消的訊號，並讓等待中的 mock 監聽實際 fetch 訊號，9/9。測試原檔未改。
- **影響與最小修法**　原測試無法可靠驗收正常回覆及取消。改測取消是否傳到實際請求、逾時後可重新提問。保留來源、標頭、無 cookie、無轉址及正文不含金鑰的斷言。

## 二、登入、回站與返回原文

| 入口與位置 | 控制與本輪判斷 |
| --- | --- |
| `components/ui/GoogleLoginButton.tsx:25–49`、`app/(site)/auth/callback/route.ts:6–35`、`app/(site)/page.tsx:38–41,168,279` | 以當頁 origin 建固定 callback，next 用 URLSearchParams 傳值。回站以 code 換 session，成功、錯誤重試均走站內轉址，回應 private、no-store。首頁只接受字串並再驗。Google OAuth 導航與 next 分開 |
| `lib/routes.ts:53–68`、`lib/site-redirect.ts:4–23` | 拒絕非單斜線開頭、反斜線、C0 及 DEL。查詢解析先處理一層編碼，再以固定基準 URL 做正規化、比對 origin，把 pathname、search、hash 組回後再驗一次，只回相對 Location。沒有在最終檢查後遞迴解碼。不能把「保留百分號編碼」解讀成拒絕所有編碼字串 |
| `src/proxy.ts:86–114,216–222`、`lib/site-redirect.ts:26–43`、`lib/table-pairs.ts:67–79` | proxy 用請求 URL 產生絕對位置，來源為考場固定路徑、配對表正規網址或舊收藏分頁映射。本機 bind 位址修正限 development。未見讀取任意 redirect 查詢值作目的地 |
| `components/notes/login-return.ts:4–37`、`NotesProvider.tsx:270`、`TargetNotesDrawer.tsx:133`（同目錄） | 只記 type、id、path、hash、時間，知識面板回完整文章。15 分鐘、同分頁、對路徑及錨點，題卡或當篇目錄再認目標。成功即消耗，不用儲存內容指定網址或帶入訪客草稿 |
| `app/(site)/plan/new/page.tsx:22–55`、`lib/plan-data.ts:62–68` | edit 限單一 UUID 格式，trim 後轉小寫。不合格式回固定學校分頁。kind 限 school／national。登入後僅在本人現有清單比對 ID，實際修改另以本人和種類約束 |
| `lib/use-back-link.ts:31–35`、`lib/search.ts:119–126`、`components/notes/NotesBook.tsx:38–44` | returnTo 只接受筆記收藏本及限定參數或搜尋路徑。搜尋另外排除 CR、LF、反斜線。不符退回搜尋或父頁 |
| `app/(exam)/mock-exam/page.tsx:9–11`、`lib/mock-exam/login.ts:36–42`、`components/mock-exam/LoginGate.tsx:29` | 獨立考場 next 只接受考場前綴，排除雙斜線及反斜線。這裡與搜尋未共用完整控制字元規則。低，發布後先套共用檢查再保留各自路徑限制，加入同源及路徑範圍回歸 |

**實測**　`scripts/test-account-guard.ts:296–329` 的正常承接及拒絕外部目的地測項通過。隔離副本以虛構文章、sessionStorage 替身檢查面板轉全文、307 相對 Location、不接受錯目標、成功只取一次、16 分鐘過期，均符合預期。**推演**　其餘為靜態檢視，未看到把外部輸入直接交給跨站 Location 的分支。未操作 OAuth、瀏覽器 URL 正規化或實際代理，不能據此保證所有編碼組合。

## 三、寫入權限與資料隔離

以 `"use server"` 模組和 `export async function` 盤點，**6 模組 48 項**（含只讀），另有 **4 個 route.ts**。表內「核對」代表先有伺服器身分，還要求 expectedUserId 相符。只驗 session 的入口無此第二層。讀取若允許省略預期值，仍只查當次登入者。

| 模組、行號及入口 | 身分、預期帳號、訪客及資料範圍 |
| --- | --- |
| `lib/actions.ts:79–165,197–254`　submitAnswer、submitAnswers、setAnswerMarks | 核對，缺值、訪客或換人不寫。單題委派批次，站內由靜態答案評分。record_answer_events、舊相容 record_answers、set_answer_marks 最終以 auth.uid() 決定帳號。標記對哪一版作答另見 A04 |
| 同檔 `902–928`　deleteMyData | 確認文字＋核對。delete_my_data 用本人交易鎖、記 reset 並清七表。再用同一實際 UID 清 D1，兩庫各自交易。站內回報不在此刪除。`lib/account-guard.ts:27–78,101–136` |
| 同檔 `608–633,717–769`　setFavorite、setTableFavorite、setKnowledgeFavorite | getUser，訪客拒絕。upsert 用本人鍵，刪除帶本人與目標，無預期值。B03 |
| 同檔 `774–821,873–890`　submitReport、withdrawReport | 前者 getUser 寫本人，後者委派 RPC 以 auth.uid() 限本人、待處理。皆無預期值。訪客不能寫站內回報。`lib/data.ts:310–324` 的 ID 0 是功能存在性檢查 |
| 同檔 `304–358,410–445,469–478,549–557,824–860`　setDevMode、updateQuestion、updateTable、updateReportStatus | 開啟 DEV、改題表、處理回報都查當次 getUser 與 admins，無預期值。內容為管理員共用資料，記錄實際操作者。關閉 DEV 只清 cookie。回報更新排除 withdrawn |
| 同檔 `643–711`　listAnswerStatus、listFavoriteIds | 只讀。本人作答及三類收藏。訪客回匿名，收藏分開標記失敗，無預期值 |
| `lib/plan-actions.ts:46–145,184–205,239–286,331–347,374–397`　saveNationalPlan、archiveNationalPlan、reactivateNationalPlan、deleteNationalPlan、updateNationalPlanDate | 各自 getUser，訪客拒絕，無預期值。新建綁本人，修改、啟用、封存及刪除限本人目標。B03 |
| 同檔 `466–619,651–668,691–705`　saveSchoolPlan、deleteSchoolPlan、archiveExpiredSchoolPlans | 各自 getUser，無預期值。新建採本人 UID，既存目標加 ID、本人及學校類型，批次封存限當次本人。B03 |
| `lib/last-visit-actions.ts:7–16`　recordLastVisit | 限既有文章，getUser 後由本人 UID upsert，訪客略過，無預期值 |
| `lib/knowledge-edit-actions.ts:25–29,35–62`　getSectionSource、getMetaSource、saveKnowledgeEdit | 前兩項讀，最後一項寫。皆要求 development 且管理員 DEV，無預期值。正式環境拒絕 |
| `lib/notes/actions.ts:62–151`　saveNote、appendAnswerToNote、transferAnswerToFree、saveFreeNote、updateNoteMeta | 全部核對，訪客、考場、換人拒絕。來源、AI、自由筆記分別驗權，實際 UID 由伺服器帶入。正文編輯要求版本。整理欄位限白名單，單改置頂或顏色可略版本。`lib/notes/repo.ts:113–171,181–206,236–260` |
| 同檔 `154–170,227–235`　deleteNote、restoreNote、deleteSelectedNotes | 全部核對。關閉後仍准刪本人舊資料。單刪驗 UID、類型及 ID，批刪另驗版本與總數。復原重驗來源、額度，建立新列。自由筆記復原依自由來源，不當成新 AI 提問。`lib/notes/repo.ts:285–354,375–379,403–414` |
| 同檔 `19–55,97–104,172–225`　getMyNotedQuestionIds、getPageNoteTargets、getTargetNotes、getFreeChoices、getNoteUsage、getNotePage、downloadNotes、getNoteCategories、getLargestNotes | 只讀。getFreeChoices 要求核對及原 AI 來源，其他讀取可選傳預期值。摘要依來源，收藏本、匯出與空間管理限本人，可管理已關閉來源的舊資料 |
| `lib/notes/highlights-actions.ts:9–22`　getArticleHighlights、addHighlight、changeHighlightColor、deleteHighlight | 四項皆核對，目前限主站管理員 DEV。`lib/notes/highlights-repo.ts:32–85` 驗引用、顏色、位置及共用額度，查本人文章，改刪再比 ID 與版本。復原走新增 |

**DEV 判定**　`lib/dev-mode.ts:15–19`、`lib/auth.ts:34–47`、`lib/notes/access.ts:13–66`、`lib/notes/permissions.ts:20–39`、`lib/notes/config.ts:1–8`。一般登入者只有 cookie 不能取得伺服器 DEV 權限。`src/proxy.ts:91–98` 正式站擋 dev 頁，`app/(site)/admin/{analytics,reports,ui}/page.tsx` 分別在 33、13、15 行查 getDevMode。主站四類筆記開啟，螢光關閉。考場分離。權限矩陣實測 2 站 × 5 身分 × 1,024 組旗標，含學生帶 DEV cookie。權限單元測試沒有連正式 admins 表。

**RPC 與背景排程**　`0016_answer_state.sql:180–193`、`0028_answer_events.sql:102–109,161–168,294–351`、`0030_unsure_streak.sql:47–119`、`0024_withdraw_report.sql:44–71` 分別核對作答、清除、標記和撤回。舊 record_answers 僅在新函式缺失時相容，缺事件版資訊，建議隨 A04 一起退場。`lib/data.ts:453–517` 的後台統計呼叫涵蓋站況、用戶、目標、內容、回報及容量，SQL 以 assert_admin 再驗（`0012_admin_analytics.sql:21–42`、`0025_admin_stats.sql:38–266`、`0026_admin_login_only.sql:24`）。`0029_site_health.sql:46–72,85–103,166–184,201–217` 限制一般角色權限，探測、回收及清理由排程執行。未核對遠端 GRANT、RLS 或排程狀態。

| Route Handler（`src/app/(site)/`） | 方法與權限 |
| --- | --- |
| `auth/callback/route.ts:6–35` | GET 允許訪客換工作階段，固定 OAuth 流程，無個人資料表寫入。見第二節 |
| `api/me/route.ts:12–85` | GET 查本人或匿名，暫時無法驗證回 503，private、no-store。已登入另查 admin 與目標 |
| `api/tables/[tableId]/route.ts:6–47` | GET 讀公開靜態表及配對鍵，成功可快取，無個人資料 |
| `api/quiz/resume-questions/route.ts:13–72` | POST 只讀靜態題目和知識對應，檢查格式、筆數及重複，no-store，沒有寫作答或取私人存檔 |

## 四、AI、渲染與瀏覽器標頭

### 題目 AI 已對主站登入者開放

- `lib/ai/config.ts:7–37,48–54` 與 `7e6b4fac` 開啟 AI_PUBLIC、question、CSP_ENFORCE。kb、table 仍關，段落、選字及整表限 DEV，整篇和自由筆記沒有直接提問。`components/notes/AiAskPanel.tsx:44–48,105–145,350–358` 先比 viewer、UID 與金鑰狀態。回答自動暫存在裝置，另按儲存才進 D1。
- **金鑰路徑**　`lib/ai/key-store.ts:23–86` 以明文存 localStorage，含 UID 與時間，畫面訂閱末四碼。`lib/ai/gemini.ts:83–95,136–161` 在瀏覽器讀金鑰，只在固定 Google HTTPS 請求的 x-goog-api-key 標頭使用，omit credentials、error redirect、no-store。實測用既有 mock fetch 和合成資料，靜態追查未見金鑰欄位進本站 action、提示正文、匯出或 D1。這不涵蓋使用者自行貼入內文的文字，也未做瀏覽器封包擷取。同源程式仍能接觸本機儲存。
- **清理**　登出成功才清，登出失敗保留。確認匿名、換人、手動清除和刪資料成功另走清理。`components/viewer/ViewerProvider.tsx:124–165,184–190,221–270` 在暫時無法驗證時保留。`lib/ai/draft-cache.ts:4,74–97,108–127` 按 UID 保留最近 10 筆，清金鑰時清回答快取。`lib/ai/usage.ts:48–64` 的預算與次數按帳號保留到刪資料，80%／100% 為提醒。裝置清理失敗見 B02。
- **提示與權限**　`lib/ai/prompt.ts:12–32,43–63` 和 `kb-prompt.ts:46–50,162–175,195–211,234–235` 分開系統指令與 JSON 資料。題問 300 字、詳解 3,000 字。DEV 段落 3,000、選字 400、同段上下文 1,500、表格 3,500。模型可能受輸入影響，輸出一律視為不可信文字。請求沒有授予模型讀私人筆記、選帳號或執行寫入的工具。轉存由程式產生本站來源，目的地由使用者選擇，伺服器驗 AI 來源、自由筆記資格和 UID。實測他人或錯目標追加被拒，沒有看到模型回答本身可決定他人筆記歸屬的路徑。
- **長度與次數**　`lib/ai/gemini.ts:50–66,83–95` 快速／仔細各 3,072／6,144 output tokens，正文截至 1,200／3,000 Unicode 字元，截斷提示另加。60／180 秒逾時，同模組一次一問，不自動重送。`database/d1-notes/migrations/0001_init.sql:24–26`、`lib/notes/repo.ts:128–156,181–198,317–349` 預設單則標題加最終正文 UTF-8 共 8,192 bytes，追加含舊文、分隔與來源，復原也重驗。自由標題最多 80 字。仔細模式即使未達字數上限也可能超過儲存上限。總額預設每人 1 MiB，依 gzip 正文和螢光計，個人覆寫另計。**未見每人每日或每個回答的存檔次數硬上限**。最近 10 筆只是快取，預算也不會停止提問。Google 直連不經本站推理代理，儲存仍計 Auth、Worker 和 D1。

### HTML、Markdown 和公式的信任範圍

| 位置 | 來源與結論 |
| --- | --- |
| `app/layout.tsx:77`，定義 `lib/theme.ts:70` | 全 `src` 唯一實際的 dangerouslySetInnerHTML。固定 THEME_INIT_SCRIPT 只插入程式內的主題色常數。執行時讀偏好和 cookie 後按列舉設定主題，沒有把其原文拼進腳本。信任此版本的程式常數 |
| `components/tables/ComparisonTableView.tsx:11` | 同字串另一處為註解。比較表用 React 節點。未發現其他實際呼叫或直接 innerHTML 賦值 |
| `components/learn/ArticleRenderer.tsx:241–275`、`components/quiz/QuestionCard.tsx:603–620` | 知識頁由受版本控制的靜態 HAST 轉 JSX，含自訂連結、圖表及嵌入元件。信任前提是建置來源受審核，不能把任意使用者樹交給此函式。四段詳解及舊全文以 React 文字輸出 |
| `lib/notes/format.ts:43–115,203–245,307–316`、`components/notes/NoteBody.tsx:88–115` | 使用者與模型文字走受限語法，字色預設或 hex，粗斜體、表格等由 React 建節點。來源連結限定本站題目、段落、表格格式。公式以 textContent 保留原文，站內 KaTeX 在分離節點成功後才替換。安全設定及限制見 B06 |
| `lib/notes/export.ts:14–54,58–88`、`lib/notes/format.ts:58–69`、`components/notes/NotesBook.tsx:474–485` | 下載為 text/markdown 的 .md。一般文字轉義 HTML 與 Markdown 特殊字元，程式只產生 em、strong、指定顏色 span 和本站來源連結。公式保留原文，命中特定 HTML／連結字元時改走轉義。未見獨立筆記 HTML 下載。第三方 Markdown／數學閱讀器有自己的信任設定，未驗證開檔後的行為 |

### CSP 與 noindex 現況

- `next.config.ts:48–74`、`lib/ai/config.ts:35–36`。**實測**　在隔離副本取原 headers 函式和原布林設定，使用虛構 HTTPS 專案來源時，只有一條強制 CSP，含 frame-ancestors 'self' 和 connect-src 的同源、專案 HTTPS／WSS 與 Gemini。無 Report-Only。缺建置 URL 時只剩同源和 Gemini。**推演**　此時瀏覽器直連外部 Supabase 可能失敗。發布前核實實際建置來源及回應。現有規則未設 script-src 或 default-src，不能據此保證腳本隔離。參考 [MDN connect-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src)。
- 同檔還有 nosniff、strict-origin-when-cross-origin、SAMEORIGIN、HSTS 86,400 秒及停用相機、麥克風、定位、付款、USB。`public/_headers:1–4` 僅列靜態檔的 X-Robots-Tag，不據此推定靜態檔也帶齊其他標頭。
- **封測設定已保留**　主站頁面 `next.config.ts:71–72` 及靜態檔 `public/_headers:3–4` 均為 noindex, nofollow。`src/proxy.ts:24–44` 另處理考場及 workers.dev，`app/layout.tsx:23–29` 與 `app/robots.ts:4–32` 另有考場及路徑規則。主站發布當天才處理全站封測設定，本輪沒有調整。

## 五、每日限制、重試及 3,000 人試算

**依程式可確認的限制**

- 作答 `lib/answer-grading.ts:5–8,375–376` 每次最多 1,000 列、60 卷，RPC 每批 500。`0028_answer_events.sql:102–109,161–168,202–245` 以帳號鎖及重置時間協調。未見一般作答每日總題數硬上限。`0030_unsure_streak.sql:111–123` 的 2,000 是帳號當日標記計數，不能套用到全部作答或請求。
- `0024_withdraw_report.sql:75–110` 每帳號滾動 24 小時未撤回 20、含撤回 60。`0023_launch_hardening.sql:88–137,146–217` 學校進行中最多 12，三類收藏共 2,000，均為保有量。D1 以容量控制，未從專案碼確認全站、匿名或每帳號共用的請求頻率限制。
- `lib/answer-outbox.ts:37–62,240–245,1256–1275,1591–1599,1715–1775`、`components/shell/AnswerOutboxSync.tsx:31,142–149,176–220`。上限 2,000、30 天，作答補送每批 500 題／50 卷，每輪預設最多 4 批，分頁鎖與備援短鎖減少重複。暫時失敗 15 秒起倍增至 10 分鐘，永久錯誤另有 5 次門檻，不能把所有網路失敗視為最多 5 次。回到前景補送有 15 秒冷卻，viewer 刷新另有 60 秒冷卻（`components/viewer/ViewerProvider.tsx:101,308`）。這些都是客戶端協調。B04 的標記另逐題送。
- `0029_site_health.sql:85–103,176–180,201–217` 預設每 5 分鐘探測兩站，每分鐘收結果，每天清理。若排程持續運行，每日 288 輪、576 次 HTTP，檢查結果保留 7 天，與人數無關。未執行排程。

| 每人每日情境，各列獨立 | 3,000 人合計 | 估算邊界 |
| --- | ---: | --- |
| 訪客各續答還原 1 次，50 題 | 3,000 次 POST、15 萬題資料 | 公開靜態內容，無個人資料表讀寫。每次上限 2,500 個不重複題號，跨卷時需多份檔案 |
| 登入者各取 1 次 viewer 與 1 次收藏快照 | 3,000 次 me、9,000 次收藏 ID 查詢 | 已登入 me 另有管理員與目標讀取。Auth 驗證和快取命中另計 |
| 1 批 50 題，另修改 2 次標記 | 3,000 次作答 RPC、15 萬事件、6,000 次標記 RPC | 每批另有身分查驗。假設恢復連線各有 10 筆獨立標記，則該情境有 30,000 次標記呼叫 |
| 開 20 個題目頁，每人 300 則題目筆記 | 60,000 次摘要、約 18 萬次 SQL、1,800 萬個索引項目量級 | `lib/notes/repo.ts:26–52`。同頁共用摘要 Promise，非每題一查 |
| 10 篇知識及 5 張獨立表，另開 10 題筆記 | 45,000 次頁摘要、30,000 次題目正文查詢 | `lib/notes/repo.ts:68–110`。假設每頁 20 筆匹配約 90 萬筆，每題 1–5 則約 3–15 萬筆 |
| 收藏本每人 300 則，取 2 頁或 10 頁 | 180 萬或 900 萬則讀取及解壓 | B05。依實際觸發伺服器的次數計算，整本下載另計 |
| 每人新增或修改 5 則，含 AI 存檔 | 15,000 個動作、約 30,000 筆邏輯寫入 | 正文與用量各一列，額度讀取、索引、重試另計。單改整理欄位另算。若各直接問 AI 5 次，另為 15,000 次瀏覽器到 Google 的請求 |

依 `docs/網站/收藏/個人筆記.md` 和同步說明取情境。以上是操作量級，非實測費用、峰值吞吐或獨立使用者預測。只交報告，本站每日新增讀寫為 0。

## 六、4A 逐項回查

嚴重度沿用原報告。已修項列出實際修法，建議發布前保留該回歸測項。未修項依 `docs/specs/checklist.md:214–220` 與本次指定順序。P5 初稿把 A03 建議排在發布前，後續決議已變更。

| 編號／原嚴重度 | 狀態與 commit | 現版位置 | 重現情境、影響、修法及時機 |
| --- | --- | --- | --- |
| A01 高 | 已修 `5e015419` | `lib/notes/actions.ts:62–94,111–169`、`lib/notes/access.ts:32–66`、`scripts/test-notes-targets.mjs:569` | 實測換帳號、缺預期值，新增及轉存不寫他帳。草稿保留原 owner，伺服器再比對。發布前保留，非筆記寫入見 B03 |
| A02 中 | 已修 `5e015419` | `lib/notes/repo.ts:145–166,191–203`、`components/notes/NotesBook.tsx:289–296,324–336`、`scripts/test-notes-targets.mjs:623` | 實測先追加再用舊稿儲存，回衝突，保留新正文。採遞增 updated_at，正文與自由標題／科目比對版本。發布前保留 |
| A03 中 | **未修**，P5 僅方案 | `lib/notes/db.ts:7–29`、`lib/notes/repo.ts:149–151,328–349`、`lib/notes/highlights-repo.ts:62–64` | 4A 本機曾重現，本輪推演。清除前開始的新增晚於清除完成，可能使同帳號內容重現。復原和新增螢光也須納入。發布後在同一 D1 batch 遞增帳號版本，所有新增於 SQL 內核對草稿原始版本。見 [P5](report-db-a03-a05.md) 第 49–67 行 |
| A04 中 | **未修**，P5 僅方案 | `lib/answer-outbox.ts:1498–1513,1715–1729`、`components/quiz/ChapterQuizRunner.tsx:738,931`、`components/notebook/NotebookList.tsx:86`、`0030_unsure_streak.sql:47–87` | 推演。舊裝置只剩標記，清除後同題重答，回線時舊標記仍可能改變新答與連對。0030 沒有增加目標版本。發布後首個窗口，立即與補送都帶作答及重置版本，RPC 鎖內核對，缺版本要求重新確認。見 P5 第 69–85 行 |
| A05 中 | 已修 `8ad3dc16`、`3d735cab`，套用紀錄 `c4b48586` | `0030_unsure_streak.sql:27–42,133–151`、`test_0030_unsure_streak.sql:1` 起 | P5 記憶體 PostgreSQL 實測，本輪核讀。當天第二次答對，標記再取消後仍為 1 天。以內部位元 256 阻止無資格補分。12-15 已套依使用者及 checklist 第 215 行，未連正式庫確認。舊溢分未回填。發布前保留 |
| A06 中 | 已修 `53727226` | `lib/answer-outbox.ts:2048–2058,2246–2263`、`components/mock-exam/MockExamSession.tsx:643–707,774–785` | 實測過期、重置拒收、混合批次。0 題入帳不再標已記錄，區分作廢及接收筆數。發布前保留 |
| A07 中 | 已修 `53727226`、`dd777c0f` | `lib/quiz-utils.ts:125–146`、`components/quiz/ChapterQuizRunner.tsx:890–913,1064–1097,1785` | 實測移出計數、續答狀態，畫面時序推演。待送及 late 不計已移出，確認最新寫入才提示。發布前保留 |
| A08 中 | 已修 `53727226` | `lib/data.ts:251–268`、`app/(site)/api/me/route.ts:14–32`、`components/viewer/ViewerProvider.tsx:159–190` | 實測身分分類，暫時驗證失敗保留金鑰。路由推演回 503，不當成已登出。發布前保留 |
| A09 中 | 已修 `53727226` | `lib/actions.ts:672–711`、`components/favorites/FavoritesProvider.tsx:129–169,193–223` | 實測單類及全失敗。逐類合併，失敗保留同人舊值，避免假空覆蓋。發布前保留。同步說明「跨裝置數字更新」第五節仍沿用舊描述 |
| A10 低 | **未修** | `lib/table-pairs.ts:37–38`、`lib/notes/targets.ts:36–47`、`lib/notes/repo.ts:98–104,153–155` | 4A 曾模擬，本輪推演。配對前只存 PDF 鍵的舊列，轉為共用鍵後內容頁可能缺漏，無法原地編輯。現有雙鍵新寫測試不代表舊列已搬移。發布後補舊鍵別名或保留 ID 的遷移 |
| A11 低 | 已修 `5e015419` | `components/ui/DeleteMyData.tsx:141–146` | 推演開關關閉後確認框仍固定列出若有的筆記、AI 筆記及金鑰設定，避免誤刪。發布前保留。新範圍見 B07 |
| A12 低 | 已修 `043f09c4` | `components/notes/NotesProvider.tsx:39–87`、`components/notes/TargetNotesDrawer.tsx:107,192–195` | 推演首次摘要失敗，進錯誤及重試分支，不以 0 分類。發布前保留 |
| A13 低 | 已修 `043f09c4` | `lib/ai/gemini.ts:65–95,154–161`、`scripts/test-ai.ts:314` 起 | 實測模擬等待、逾時、取消與再問。限時 60／180 秒，finally 釋放 pending，不自動重送。發布前保留並修 B08 |
| A14 低 | 已修 `5e015419` | `scripts/test-notes-targets.mjs:13–107,569–623` | 實測現版原檔 19/19。獨立 SQLite、身分與設定，依配對資料驗證，避免連鎖誤報。發布前保留 |

## 七、驗收與交接

**唯一檔案**　`docs/specs/reports/report-audit-B-security.md`，記錄防護、例外、既有修正及驗證。依本包「只出報告」不改 checklist、網站說明頁、測試、src 或 migration。待 A 把 B01～B03 的處理時機、B04 的部署端保護與 B08 的測試修復納入排程。

| 本機指令或方法 | 結果 |
| --- | --- |
| `git worktree add ../rnhighpass-quiz-a -b astra-audit-4b main`、`git diff --shortstat 4cb3e952..main -- src database`、`git log --oneline --no-merges 4cb3e952..HEAD -- src database scripts` | 建立獨立分支，核對變更與修正 commit。查閱 AGENTS、agent-workflow 第三／四／八節、4A、P5、decisions，以及網站登入、訪客、刪除、個人筆記、DEV、知識頁、用量、同步與登入提示說明 |
| `git archive aa208970` 隔離副本，借主目錄 node_modules，Node 22.19.0 | 不安裝依賴、不讀正式環境設定。`node_modules/.bin/next typegen`、`node_modules/.bin/tsc --noEmit --incremental false` 通過。`node_modules/.bin/eslint --no-cache` 0 error，僅 `scripts/table-merge.mjs:34` 舊 warning |
| `node scripts/check-ui.mjs`、`node scripts/docs-sync-check.mjs` | UI 無新增、深色規則一致。文件共 83 頁，0 項需修正，這批未命中對應程式。沒有 UI 變動或截圖 |
| `node scripts/supabase-usage-audit.mjs --strict` | 空 worktree 缺 typescript，改在隔離副本通過。8 檔 64 處，內容 0、個人 42、管理 22，白名單外 0。未計 Auth、RPC 內部、重試或 D1 |
| `node --experimental-strip-types scripts/test-<名稱>.mjs` | notes-targets 19/19、highlights-d1 5/5，使用記憶體 SQLite 及替身。notes-format 通過 |
| `node --experimental-strip-types scripts/test-<名稱>.ts` | note-latex 16、audit-2-quiz-safety 13、launch-hardening 4、account-guard 6、account-favorites 3、answer-outbox 29、quiz-utils 18、mock-exam-guest 15 全過 |
| 以現有 esbuild 將 `scripts/test-<名稱>.ts` 打包為暫存 Node CJS，再用 `node --test` | ai 19、notes-access 11、notes-book 6、quiz-return 9 全過。quiz-return 直接 strip-types 時無法解析無副檔名匯入，按腳本註明的打包方式通過。**kb-prompt 原檔 8/9**，B08 隔離對照 9/9，不能將原檔計為全過 |
| 其他本機核對 | 記憶體 sessionStorage、清除失敗替身及 CSP 函式結果見第二節、B01、B02、第四節。沒有連正式 Supabase、D1、Worker 或 Gemini，沒有重跑 PostgreSQL 測試，未驗證線上標頭、真實分頁競態與帳單 |

## 審查

待 A 獨立審查。分支停在待審，未開 dev server。
