# 4B｜UX 與互動流程檢測

2026-12-14 · rnhighpass-quiz · main `4cb3e952` · Codex Astra high

共 27 項，含高 5 項、中 18 項、低 4 項。其中 B07、B09、B17、B23 為待實測的風險。

**優先處理草稿與成績可能消失的路徑。** 最短的重現方式是寫一則整篇筆記，再點一次已選取的「整篇筆記」，接著關閉抽屜。第二次點擊會解除防丟稿保護。另一個日常操作是用左右鍵切換「詳解／筆記」，同一個按鍵還會換題。

本次只讀程式，依事件順序、網址、元件掛載與儲存結果推演。依據為《網站／總覽》《導覽／返回規則》、`duet-ut-2026-12-13.md`、`checklist.md` 第七、八節，另核對個人筆記與國考模擬規則。下列路徑均從 `src/` 起算，行號對應上述版本。未啟動網站、登入、操作帳號或寫入測試資料。標「待實測」的項目須由瀏覽器確認發生頻率或最終落點。

高代表操作可直接遺失未保存的內容或成績。中代表工作中斷、結果誤導、返回或鍵盤操作失效。低代表可繼續，但需重新定位或多走幾步。

## 高｜先保住使用者的輸入

### B01〔高〕　重按已選的「整篇筆記」會清掉未儲存標記

- **路由與程式**　`/learn/[slug]`、`/k/[slug]` · `components/notes/TargetNotesDrawer.tsx:79-96,106-126`、`components/ui/controls.tsx:75-85`、`components/notes/Editor.tsx:175-181`
- **情境與影響**　新增或修改整篇筆記，輸入文字，重按「整篇筆記」，不再打字就按 Esc、關閉或切到段落總覽。已選按鈕仍呼叫 `onChange`。相同 id 略過確認，接著執行 `setDirty(false)`。編輯器沿用相同 key，內文仍是已修改狀態，沒有新變化可以把旗標設回來。關閉時草稿直接消失。
- **建議**　相同 id 直接返回。只在儲存成功或確認捨棄後清除旗標。驗收時連點同一選項兩次，再分別測關閉、切換與「繼續編輯」。

### B02〔高〕　左右鍵切筆記同時換題，換題也會卸載草稿

- **路由與程式**　`/chapters/[chapterId]/quiz`、`/quiz/[subjectId]/run`、`/quiz/review` · `components/quiz/QuestionCard.tsx:431-432`、`components/notes/NotesProvider.tsx:157-163,186-217`、`components/ui/controls.tsx:22-30,99-110`、`components/quiz/ChapterQuizRunner.tsx:1138-1144,1467-1479,1495-1500,1517-1521,1525-1539,1946-1950,1996,2030,2046`
- **情境與影響**　在中間一題揭曉後，焦點停在「詳解」按 →。Tabs 先切到筆記並阻止預設動作，事件仍冒泡至 window，作答快捷鍵再跳下一題。若已寫筆記，回到頁籤按 ←、按下一題或橫滑，題號改變會重掛題卡。題目筆記沒有把修改狀態交給換題流程，草稿消失。單純點「詳解」再點「筆記」則只隱藏面板，內容仍在。
- **建議**　全域快捷鍵先排除已處理的事件與頁籤、選單等互動區。按鈕、手勢、題號格與交卷共用草稿檢查。測試左右鍵只換分頁，確認捨棄後才換題。

### B03〔高〕　編輯器取消、收藏本換頁與開原文都能直接丟稿

- **路由與程式**　`/favorites?tab=notes`、題卡與知識／表格筆記 · `components/notes/Editor.tsx:172-181,304-315`、`components/notes/QuestionNotes.tsx:106-110,208-216`、`components/notes/NotesBook.tsx:273-295,386-417,448-468`、`app/(site)/favorites/page.tsx:144-163`
- **情境與影響**　新增自由筆記或只改標題、科目，按「取消」直接結束編輯。題卡與抽屜內的「取消」也直接撤掉編輯器。收藏本雖鎖住內層篩選，外層分頁及「看原文／看表格／看題目」仍可導頁。編輯狀態只在元件內，卸載後無法復原。
- **建議**　共用「繼續編輯／捨棄草稿」確認，將標題、科目與本文一起比對。讓取消、切分頁、原文連結與瀏覽器離開都使用同一份修改狀態。無修改時直接退出，儲存中避免重複操作。

### B04〔高〕　儲存超額後照提示清理，會失去正在救的筆記

- **路由與程式**　題卡、`/learn/[slug]`、`/tables/[tableId]` → `/favorites?tab=notes` · `components/notes/QuestionNotes.tsx:137-152,217-225`、`components/notes/TargetNotesDrawer.tsx:89-96,216-235`、`components/notes/NotesBook.tsx:60,150-154,191-201,257-262`
- **情境與影響**　按儲存才發現剩餘容量不夠。編輯區仍在，但「前往收藏本」是同頁導覽，繞過抽屜的關閉確認。回來時編輯器已卸載。若從收藏本寫自由筆記，編輯期間「空間管理」又會停用，只剩縮短內容或自行複製後退出。
- **建議**　在原稿保留時開啟清理流程，完成後更新額度並可原地重試。短期可提供「複製草稿」與另開收藏本，明說如何回來重試。驗收包括尚未滿額、但新稿超過剩餘容量的情況。

### B05〔高〕　模擬考存檔失敗時仍可按登入或保留，離頁後取不回本次成績

- **路由與程式**　主站 `/mock-exam/[paper]/[group]` · `components/mock-exam/MockExamSession.tsx:367-370,420-435,739-748,783-800,994-1012`、`components/mock-exam/ResultView.tsx:171-198`、`components/mock-exam/HomeLink.tsx:72-101`、`lib/mock-exam/session.ts:262-276,400-408,527-546`、`components/ui/GoogleLoginButton.tsx:35-53`
- **情境與影響**　瀏覽器停用本機儲存，或交卷當下空間耗盡。成績卡雖警告無法儲存，仍提供「登入後可把這次作答與錯題存進你的帳號」。登入前只寫承接意圖，OAuth 會整頁離開。返回選卷的「保留」也直接導頁。若沒有這次完整交卷快照，回站無法還原，可能只剩較早的未交卷版本。
- **建議**　登入或保留前先重寫並回讀同場交卷快照，核對場次、交卷時間及答案。失敗時留在成績頁，提供「重試儲存」與明確的「放棄並離開」。只有意圖寫入失敗、快照完整時，可沿用回站人工確認。

## 中｜返回、網址與續答

### B06〔中〕　新帳號從設定目標返回，會再次進入設定頁

- **路由與程式**　`/plan/new` ↔ `/plan` · `lib/nav-items.ts:166-167`、`lib/use-back-link.ts:29-39`、`app/(site)/plan/page.tsx:266-269,294-305`、`components/plan/SchoolPlanForm.tsx:589-595`、`app/(site)/plan/new/page.tsx:37-41`
- **情境與影響**　沒有任何現役或封存目標，直接開啟設定頁且無站內歷史。返回備援指向 `/plan`，伺服器又導回 `/plan/new`，重按仍回表單。新增學校考試按「取消」前往 `/plan?tab=school` 也走相同分支，連學校分頁意圖都會消失，預設變國考。
- **建議**　空帳號的設定頁將備援與取消指向「我的」或首頁，或讓目標首頁提供可離開的空狀態。若仍要導去建立頁，保留明確選擇的 `kind`。用新分頁與站內進入各連按返回五次。

### B07〔中〕　從新分頁開作答、關閉知識面板後，「離開」可能原地不動〔待實測〕

- **路由與程式**　`/chapters/[chapterId]/quiz` → `/k/[slug]` → 作答 · `components/quiz/ChapterQuizRunner.tsx:1068-1096,1100-1135`、`components/quiz/QuestionCard.tsx:504-513`、`components/learn/KnowledgePanel.tsx:118-125,207-213`
- **情境與影響**　新分頁第一筆就是作答，程式加一筆返回攔截紀錄，再開知識面板。關面板後位於第 2 筆，第 3 筆仍可前進。此時 `history.length` 為 3，實際只能後退一步。「離開」卻用 `go(-2)`，超出範圍沒有備援。程式已設為離開中，若選「放棄本輪」甚至已清掉快照，畫面卻仍可作答。
- **建議**　建立攔截紀錄時記住是否確有站內來源，不以歷史總長推斷當前索引。無有效來源時取代為 `reviewHref`。覆測面板關閉後再離開、按返回再取消及連按返回。

### B08〔中〕　結果頁「返回」與頂欄走不同路，重做後篩選消失

- **路由與程式**　`/mistakes?subject=…&min=2` 或 `?reason=…` → `/quiz/review` → `/mistakes` · `app/(site)/mistakes/page.tsx:98-102,194-205`、`app/(site)/quiz/review/page.tsx:56-61,87-96`、`components/quiz/ChapterQuizRunner.tsx:342-344,1613-1618,1742-1749`、`components/shell/MobileTopBar.tsx:28-44`、`lib/nav-history.ts:40-43`
- **情境與影響**　從已篩錯題重做，交卷後點內容區「返回」或「回錯題管理」。連結重建只含科目的網址，原錯因、錯次與位置沒有帶回，還會新推一筆清單。站內堆疊把再次出現的清單當成後退，瀏覽器卻可再退回結果。768–1023px 頂欄已顯示，內容區仍用 `md:block`，同時出現兩顆行為不同的「返回」。
- **建議**　來源明確時共用能略過作答攔截紀錄的歷史返回。無歷史時以白名單保留來源分頁、科目及篩選並 replace。內容區入口改用 `lg`，維持 768px 底部導覽方案 A。驗收連按返回時不重入剛完成的結果。

### B09〔中〕　原文返回時，網址條件與清單定位可能分離〔待實測〕

- **路由與程式**　`/favorites?tab=notes&noteSource=kb&subject=…&g=2`、`/mistakes?tab=unsure&subject=…` 或錯因分頁 → 原文／章節 → 返回 · `components/notes/NotesBook.tsx:31-38,61-107,109-122,339-362,414-419`、`components/notebook/NotebookList.tsx:103-105,119-145,350-354,606`、`lib/use-restore-on-back.ts:65-77,83-104`
- **情境與影響**　深捲後展開筆記點原文，或在錯題清單搜尋後開章節。重掛時筆記會讀回來源、科目和未搜尋頁碼，清單稍後才載入，沒有原列定位。錯題關鍵字回空，錯因及次數僅取初始 props，若沿用篩選前的伺服器資料，畫面可能與網址不同。捲動復原時清單高度未必足夠。此處不要求還原已定案不保存的題卡答案。
- **建議**　於歷史返回時以網址重建公開條件，清單完成後依來源列識別碼與相對偏移定位。私密查詢只在同帳號分頁記憶體保留，不寫網址。以慢速載入測第 2 頁末列及同網址普通連結，分開驗收。

### B10〔中〕　續答有保存排列，顯示卻仍取全站當下的打亂偏好

- **路由與程式**　`/quiz/[subjectId]/run`、`/chapters/[chapterId]/quiz` → 首頁續答 · `components/quiz/ChapterQuizRunner.tsx:328-335,372-377,578-596,1437-1440,1708-1729,1968-1969`、`components/quiz/PracticeSetup.tsx:319,413-414`
- **情境與影響**　開啟打亂，答幾題後保留進度。去刷題設定關閉打亂，不開新場，再從首頁接續。快照存了隨機排列，沒有存當時是否使用它。續答改用目前偏好，已答選項可能從畫面 B 變 C。判分仍依原卷，但同輪檢討難以對照。
- **建議**　保存每題實際顯示排列或本輪打亂開關，續答、題號格和結果共用。測原序轉打亂與反向兩種情形，確認快捷鍵也對應原顯示字母。

## 中｜登入與表單承接

### B11〔中〕　帳號已有同卷存檔時，登入前承諾的成績可能換成另一場

- **路由與程式**　`/mock-exam/[paper]/[group]?adopt=…` · `components/mock-exam/ResultView.tsx:171-198`、`lib/mock-exam/session.ts:379-386,527-555`、`components/mock-exam/MockExamSession.tsx:180-213,228-236,450-466,1439-1459`
- **情境與影響**　帳號之前考過同一卷，訪客另考一場後按登入。已有帳號存檔會先被選用，另一場訪客成績不進待確認清單，網址代碼也會清除。使用者可能看到舊成績或續考畫面，無從判斷剛考的那場是否入帳。超過 24 小時的訪客成績同樣不符承接條件。
- **建議**　維持本人存檔優先與時效限制。登入前寫清條件，有明確承接意圖卻未採用時顯示原因、場次時間與安全的查閱方式，避免把舊結果當成新成績。未確認前不覆蓋原存檔。

### B12〔中〕　Google 回站失敗後，再登入只回首頁

- **路由與程式**　任一登入卡 → `/auth/callback` → `/?error=auth` · `app/(site)/auth/callback/route.ts:7-10,25-33`、`app/(site)/page.tsx:37-41,158-170,270-280`、`components/ui/GoogleLoginButton.tsx:25-36`
- **情境與影響**　從國考目標、已篩收藏或模擬考成績登入，取消授權或交換工作階段失敗。錯誤導向只保留 `error`，首頁顯示「請再試一次」卻沒有原 `next`，再次登入無法回到目標。模擬考快照可能還在，但使用者得自己找回原卷。
- **建議**　保留已驗證的站內目的地並提供帶目的地的重試入口。模擬考回原卷後重新核對意圖與時效，失效時依現有規則請本人確認。

### B13〔中〕　學校考試編輯連結經登入後變成新增

- **路由與程式**　`/plan/new?kind=school&edit=<id>` · `components/plan/SchoolPlanSection.tsx:317`、`app/(site)/plan/new/page.tsx:22-28,37-52`、`components/plan/PlanNewView.tsx:39-58`、`components/plan/SchoolPlanForm.tsx:68-84,268-275`
- **情境與影響**　從書籤開啟原考試或工作階段過期，登入說明卡只帶回 `kind`，遺失 `edit`。表單變成空白，送出時傳入空的 planId，可能重建同名目標。
- **建議**　保留合法編輯 id，回站後仍以本人目標清單核對。找不到時沿用既有「回目標頁」，不默默改為新增。

### B14〔中〕　切換目標類型會清空已填內容，學校表單斷線時也缺少原地補救

- **路由與程式**　`/plan/new?kind=school`、`/plan/new?kind=national` · `components/plan/PlanNewView.tsx:43-50,69-99`、`components/plan/SchoolPlanForm.tsx:106-132,233-307`、`components/plan/NationalPlanForm.tsx:81-98,142-182`
- **情境與影響**　新增學校考試，填名稱、日期、勾章節，再切到國考看範圍。切回時原表單已卸載。另一條路是送出時網路中斷，學校表單只處理正常回傳的 `!res.ok`，未捕捉呼叫本身拋出的錯誤，可能落入整頁錯誤畫面。
- **建議**　將兩類草稿保留在父層，或有修改時先確認切換。仿照國考表單捕捉傳輸錯誤，保存現有欄位並聚焦錯誤摘要。已送出但結果未知時先核對帳號資料再重送，避免重複建立。

### B15〔中〕　從段落登入寫筆記，回站遺失錨點和編輯目標

- **路由與程式**　`/learn/[slug]#段落`、`/k/[slug]`、`/exams/[paper]/[group]#q-…` · `components/notes/TargetNotesDrawer.tsx:41-55,119-127`、`components/notes/QuestionNotes.tsx:77-82`、`components/auth/CurrentPageLogin.tsx:7-11`、`app/(site)/k/[slug]/page.tsx:23-27`
- **情境與影響**　訪客在長文下方按段落筆記，再從抽屜登入。這顆按鈕只取路徑與查詢，漏掉 hash，也沒帶實際選中的段落或題號。面板網址整頁載入會轉完整知識頁，原抽屜不會重開，得重新找位置。
- **建議**　沿用一般登入卡的安全回跳處理，在同分頁短暫記錄來源類型與目標 id。登入後驗證目標、定位並重開筆記，失效則回原文。不要保存訪客筆記內容或追補一般訪客作答。

## 中｜空狀態、失敗與成功回饋

### B16〔中〕　收藏讀取失敗被顯示為零筆，還會覆蓋全站星號狀態

- **路由與程式**　`/favorites?tab=questions|knowledge|tables` · `lib/data.ts:338-376`、`lib/notebook-data.ts:46-50`、`app/(site)/favorites/page.tsx:69-80,125-142,163-197`、`components/favorites/FavoritesSnapshotSync.tsx:11-19`、`components/favorites/FavoritesProvider.tsx:204-212`
- **情境與影響**　有收藏的帳號，三種查詢中只有一種暫時出錯。讀取函式回傳空陣列，頁面顯示「還沒有收藏」，又把這份結果當完整清單同步到全站。舊星號可能消失，使用者誤以為資料遭刪除，頁內沒有重試。未見此路徑刪除雲端資料。
- **建議**　分開表示讀取成功零筆、尚未載入及查詢失敗。失敗類別保留上一份可信清單，顯示重試，避免寫入假的空快照。驗收單一類別失敗與全新帳號兩種情形。

### B17〔中〕　有效的收藏系統篩選可能被舊快取清掉〔待實測〕

- **路由與程式**　`/favorites?tab=knowledge&sys=…`、`/favorites?tab=tables&sys=…` · `components/notebook/KnowledgeFavoriteList.tsx:35-54,84-87`、`components/notebook/TableFavoriteList.tsx:35-49,66-69`、`components/notebook/useFavoriteSystem.ts:7-20`、`components/favorites/FavoritesSnapshotSync.tsx:14-19`
- **情境與影響**　另一裝置剛新增某系統第一筆收藏，本頁伺服器已讀到，但目前分頁的登入快取尚未更新。首輪先用舊快取過濾，新系統暫時不在選單。清理 effect 可能先把有效的 `sys` 從網址刪除，之後清單更新也回到「全部」。
- **建議**　以這次成功取得的快照驗證網址，或等快取同步完成再清理。保留真正失效時回全部的規則。交叉測另一台新增、同機取消最後一筆與重整後返回。

### B18〔中〕　錯題還沒存成功，就先宣告「已移出」

- **路由與程式**　`/mistakes`、`/quiz/review?source=mistakes|due` · `components/notebook/NotebookList.tsx:723-737`、`components/quiz/QuestionCard.tsx:291-306`、`components/quiz/ChapterQuizRunner.tsx:1026-1031,1225-1237,1600-1609,1694-1702`
- **情境與影響**　離線答對錯題。原地作答在 `persistAnswer` 前發出通知，重做則在更新答案與送出前就提示已移出。若後續待補送或寫入失敗，結果頁沒有計入移出數，回清單還會看到同一題。
- **建議**　保留 R3 即時答對回饋。只有該題確認寫入且已移出時才顯示「已移出」，待同步與失敗分開提示，與結果頁採同一判定。補測斷線、拒收及補送成功。

### B19〔中〕　離線取消不確定或補標錯因，暫存失敗仍像成功

- **路由與程式**　`/mistakes?tab=unsure`、`/mistakes` · `components/notebook/NotebookList.tsx:156-177,194-199,234-260`、`lib/answer-outbox.ts:748-759,779-789`
- **情境與影響**　網路中斷且本機空間不足，取消「不確定」。補送函式已回報 `written: false`，清單仍隱藏題目並說會自動同步。錯因也先改畫面，對於不能重試的拒收沒有回復。重新整理才發現變更沒留下。
- **建議**　只有伺服器接受或本機確實寫入後才移除。兩者都失敗時恢復原標記，提供原地重試；補標錯因時保留待送值和失敗原因。

### B20〔中〕　模擬考要求再試，成績頁卻只有重新考

- **路由與程式**　主站 `/mock-exam/[paper]/[group]` · `lib/answer-outbox.ts:2192-2206`、`components/mock-exam/MockExamSession.tsx:529-546,609-624,982-1015`、`components/mock-exam/ResultView.tsx:270-285,473-506`
- **情境與影響**　已登入或登入承接後，作答送不出去且補送佇列也寫不進去。狀態為 `failed`，提示「請再試一次」，自動補送只處理 `queued`。成績頁沒有重送按鈕，「重新考這份」會開始另一場，重新整理又可能失去記憶體中的答案。
- **建議**　比照一般作答 `components/quiz/ChapterQuizRunner.tsx:1683-1691`，增加「重試儲存這次成績」。保留原場次、作答時間與已接受題目，送出中禁重按。帳號已變更時另提示切回原帳號。

### B21〔中〕　目標讀取異常被說成資料庫尚未開放，編輯頁甚至提示已刪除

- **路由與程式**　`/plan`、`/plan/new` · `lib/plan-data.ts:61-73`、`app/(site)/plan/page.tsx:276-291`、`app/(site)/plan/new/page.tsx:43-59`、`components/plan/SchoolPlanForm.tsx:68-84,315-319,589-595`、`components/plan/NationalPlanForm.tsx:187-193,325-331`
- **情境與影響**　查詢目標暫時失敗，所有錯誤都回空集合加 `unavailable`。目標總頁只說功能準備中並提供回首頁。學校編輯頁先判定找不到目標，可能誤以為遭刪除。國考頁一面說不能儲存，一面仍可按建立。
- **建議**　先區分讀取失敗、功能未啟用、確認沒有該筆資料。讀取錯誤時保留網址並提供重試，取得既有目標前先不要引導建立。確認無資料才走新手流程。

## 中｜鍵盤與浮層

### B22〔中〕　知識面板和模擬考確認框的 Tab 能離開浮層

- **路由與程式**　`/k/[slug]`、`/mock-exam/[paper]/[group]` · `components/learn/KnowledgePanel.tsx:34-63,140-167,339-359`、`app/(site)/layout.tsx:46-69`、`components/ui/overlays.tsx:21-30`、`components/mock-exam/GuestLoginPrompt.tsx:27-48,62-70`、`components/mock-exam/ConfirmDialog.tsx:36-88`、`components/mock-exam/MockExamSession.tsx:1287-1336`
- **情境與影響**　開知識面板從第一個控制項按 Shift+Tab，或模擬考開放棄確認後反覆按 Tab。這些浮層有 dialog 語意和初始焦點，但背景仍可聚焦。鎖住捲動只影響畫面，鍵盤能移到遮罩下的作答與導覽。知識面板有關閉回焦，模擬考兩個自製對話框只移入焦點，取消後沒有對應回焦。
- **建議**　沿用共用原生 Dialog，或在最上層管理焦點循環與背景不可操作狀態。確認放棄仍先聚焦取消。逐層驗收正反向 Tab、Esc 只關一層，並回到開啟者。

### B23〔中〕　從作答情形跳題，關閉 Sheet 可能把新題捲回舊位置〔待實測〕

- **路由與程式**　共用作答頁，如 `/quiz/[subjectId]/run` · `components/quiz/ChapterQuizRunner.tsx:1152-1170,2054-2082`、`components/ui/overlays.tsx:33-56,62-69,82-109`
- **情境與影響**　在長詳解下方從固定列打開作答情形，跳到另一題。換題先捲到題幹，Sheet 退場後又在清理與下一幀恢復開啟時的舊座標。若新題高度足夠，可能只看到題目下半段。單純取消確實需要舊位置。
- **建議**　分開處理取消與完成跳題。跳題後保留新位置，或等 Sheet 關閉再定位並將焦點移至新題題幹。回歸測試訪客取消收藏登入框仍停在原知識面板位置。

## 低｜重新定位與局部復原

### B24〔低〕　收藏本刪除預設安全，但取消後找不到原本的「⋯」

- **路由與程式**　`/favorites?tab=notes` · `components/notes/NotesBook.tsx:56-60,400-408,429-434`、`components/notes/SavedNote.tsx:29-42,78-90`、`components/ui/overlays.tsx:59-63,95-108,303-308`
- **情境與影響**　鍵盤開「⋯」選刪除，按 Esc 或取消。確認框首個可操作項是取消，順序正確。但設定 `deleting` 後整本進入鎖定，`!disabled` 條件讓選單按鈕卸載。回焦時原節點已不存在，重建的按鈕也不是原節點，使用者需重新尋找該列。置頂或換色等待儲存期間同樣會移除按鈕。
- **建議**　保留觸發按鈕的 DOM，鎖定時阻擋重入，或按筆記 id 明確回焦。真的刪除後，焦點移至下一列或清單標題。

### B25〔低〕　第二頁置頂或換色後，筆記移頁卻沒有去向提示

- **路由與程式**　`/favorites?tab=notes&g=2` · `components/notes/SavedNote.tsx:33-38,46-59`、`lib/notes/repo.ts:209-221`、`lib/notes/collection.ts:6-12,23-27,46-50`、`components/notes/NotesBook.tsx:136-140,167-180`
- **情境與影響**　有 21 組以上筆記、尚無置頂時，在第 2 頁置頂一組。重讀後仍停在第 2 頁，該組已排到首頁。換色也會更新時間，可能跨頁移動。通知只有「已儲存筆記」，乍看像筆記不見。
- **建議**　通知寫明置頂、取消置頂或換色結果。若該列已移頁，提供「查看這則」並定位，維持使用者自行決定是否離開目前頁。

### B26〔低〕　筆記摘要讀取失敗，進不到有「再試一次」的清單

- **路由與程式**　`/favorites?tab=notes` · `components/notes/BookSection.tsx:19-26`、`components/notes/NotesBook.tsx:334-337`、`components/notes/SpaceManager.tsx:16-29`
- **情境與影響**　第一次讀取用量失敗就提前返回一行警告。清單與空間明細雖有重試，這時都還沒掛載，只能手動重整。
- **建議**　摘要錯誤提供「重新讀取」，保留來源、科目與頁碼。登入已過期時提供可回原頁的登入按鈕。

### B27〔低〕　空間管理匯出失敗時，抽屜內沒有錯誤說明

- **路由與程式**　`/favorites?tab=notes` → 空間管理 · `components/notes/SpaceManager.tsx:89-104,131-147`、`components/notes/NotesBook.tsx:213-231`、`components/ui/overlays.tsx:15-17,93-94,179-195,471-498`
- **情境與影響**　點「先匯出全部 Markdown 再清理」時斷線。下載函式捕捉錯誤、顯示全站通知並回傳 false，外層直接結束，沒有寫入抽屜的錯誤區。通知掛在原生模態框外，可能被遮住，輔助科技也難以讀取。按鈕恢復原狀，使用者無從確認是否需要重試。
- **建議**　匯出失敗時在抽屜內顯示可朗讀的失敗訊息與重試入口。保留目前「備份失敗即停止」的行為，成功後仍提醒核對下載檔再勾選。

## 回歸核對與驗收邊界

以下為本版程式中可確認的行為。與上列問題重疊之處，列出一般路徑與例外，避免把已完成項重開。

| 流程 | 程式核對結果 |
| --- | --- |
| 作答 → 詳解 → 知識面板／表格 | `instrumentation-client.ts:3-5`、`components/quiz/ChapterQuizRunner.tsx:1068-1097` 已優先處理返回，退回 guard 或另一層 /k 時略過離開確認。一般比較表使用原生模態框，可重試與回焦（`components/tables/TableModalLink.tsx:60-80,150-173`）。章節、疾病已接閱讀還原（`app/(site)/chapters/[chapterId]/page.tsx:155`、`app/(site)/diseases/[tag]/page.tsx:116`）。完整頁跨路由與面板原地關閉須分測。 |
| 先前作答與檢討修正 | 續答先還原資料，有載入骨架、重試與重開（`components/quiz/ResumableQuizLoader.tsx:113-153,173-227`）。刷題設定有「計算中」（`components/quiz/PracticeSetup.tsx:447-458`）。題卡上下鍵、原卷標示保留（`components/quiz/QuestionCard.tsx:234-244,372-385,463-472`）。一般檢討能用題號跳轉（`components/quiz/WrongQuestionList.tsx:148-178`）。模擬考篩選收合、60 分線、零錯題文案、逐題詳解與整卷入口均在（`components/mock-exam/ResultView.tsx:152-153,202-211,234,280-283,310-311,441-458,500-506`）。 |
| 收藏與筆記返回 | 有效 `sys` 由網址讀取並用 replaceState 更新。筆記原文保留 `tab=notes`、`noteSource`、`subject`、非搜尋時的 `g`，直接開頁無歷史時有白名單備援（`lib/use-back-link.ts:26-39`）。題目原文用 `#q-…` 找分組（`lib/chain-store.ts:344-348`、`components/quiz/PagedQuestionList.tsx:134-151`）。保留私人關鍵字不入網址的規則。 |
| 登入正常路徑 | 首頁首次選擇會帶 `kind=national` 或 `kind=school`，一般目標卡走預設國考（`components/home/FirstVisitCard.tsx:85-107`、`components/plan/HomePlanCardView.tsx:224-239`）。一般登入卡按下才讀路徑、查詢及錨點（`components/auth/LoginRequired.tsx:26-35`、`components/auth/CurrentPageLogin.tsx:7-11`）。錯題另經首頁 next 保留查詢（`proxy.ts:231-232`）。模擬考有效快照且意圖符合會承接，缺意圖時有人工確認（`lib/mock-exam/session.ts:469-475,542-555`）。 |
| 空帳號與載入 | 首頁無待辦可「開始讀書」，統計與錯題分別有「開始刷題」「去刷題」（`components/home/HomeTodayCard.tsx:163-174`、`app/(site)/stats/page.tsx:115-133`、`app/(site)/mistakes/page.tsx:153-178`）。收藏題目、知識、表格有對應入口（`app/(site)/favorites/page.tsx:186-197`、`components/notebook/KnowledgeFavoriteList.tsx:87-100`、`components/notebook/TableFavoriteList.tsx:69-82`）。未建目標直接進表單，見 B06。趨勢來自靜態資料，與個人零筆無關，缺檔可去歷年題（`app/(site)/exams/trends/page.tsx:15-39`）。站內共用載入及錯誤重試見 `app/(site)/loading.tsx:3-4`、`app/(site)/error.tsx:7-34`。 |
| 筆記與刪除 | 四種來源已開、AI 未公開（`lib/notes/config.ts:1-8`、`lib/ai/config.ts:44`）。一般跨範圍及抽屜關閉有確認，預設繼續編輯（`components/notes/TargetNotesDrawer.tsx:160-186,249-271`）。選單有上下方空間判斷、匯出有通知。單筆、批次及目標刪除皆先排取消（`components/notes/SavedNote.tsx:78-90`、`components/notes/SpaceManager.tsx:175-182`、`components/plan/PlanDashboardView.tsx:464-508`、`components/plan/SchoolPlanForm.tsx:601-626`）。實際初焦待鍵盤驗收。 |
| 鍵盤與方案 A | Tabs 採單一 Tab 停點與左右切換。SubjectPicker 依用途使用原生 radio、連結或 select（`components/subjects/SubjectPicker.tsx:43-54,81-106`、`components/subjects/SubjectSelectNav.tsx:30-49`）。SystemDropdown 與 Menu 展開後有上下、Home、End、Tab 與 Esc 回焦處理（`components/tables/SystemDropdown.tsx:49-87`、`components/ui/overlays.tsx:244-273`）。ChapterPicker 用按鈕展開、Tab 走連結，Esc 回觸發鈕，換章採 replace（`components/reading/ChapterPicker.tsx:79-96,127-150`）。共用 Sheet／Dialog 使用 showModal 並攔截巢狀 Esc。768px 已用頂底欄，1024px 起側欄（`components/shell/MobileTabBar.tsx:33`、`components/shell/AppSidebar.tsx:192`）。 |

**後續實機順序**　先測 B01–B05，再於 390、768、1024px 跑「作答 → 知識面板 → 表格或完整頁 → 連退五次」，逐步記下 pathname、查詢、題號、顯示字母、捲動與焦點。接著用兩筆以上不同系統收藏、超過 20 組筆記及錯題搜尋測 B08、B09、B17。最後用鍵盤測「目錄 → 換章」及「筆記 → 選單 → 刪除 → Esc」，確認每次只關一層。未把訪客一般作答離開不保存、模擬考亂序、未答不列錯題或其他已定案項目列為缺陷。
