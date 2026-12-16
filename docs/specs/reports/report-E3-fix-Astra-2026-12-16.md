# E3 修正驗證｜Astra，2026-12-16

從 main `b2527afc` 建立 `astra-e3-fix`。未合併、未部署、未連正式資料庫。截圖位於工作區 `../e3-截圖-astra-2026-12-16/`，下文以 run 目錄標示。

驗證使用 Next 16.4.6 本機 dev（127.0.0.1:3416）、獨立無頭 Chrome（CDP 9416）、實際 Supabase SDK 與本機記憶體 HTTP 替身（127.0.0.1:54123，假會員、收藏、回報與作答 RPC）。測的是介面、瀏覽紀錄、請求與 cookie 行為，未驗證真實 OAuth、RLS 或遠端持久化。腳本支援 `node scripts/e3-member-check.mjs 9416 9.2 http://127.0.0.1:3416`，或用 `E3_BASE_URL` 指定測試站。

## 1．E3-9.2 離線登出

- 原因：鎖定的 @supabase/auth-js 2.116.0 在 GoTrueClient._signOut 收到一般網路錯誤時，先執行 removeCurrentSession → _removeSession，再回傳 error。瀏覽器 cookie 已刪，SIGNED_OUT 讓 ViewerProvider 重查身分，登出按鈕和對話框跟著卸載。動態 import 失敗本身只會進原 catch，沒有清除 session。
- 改法：離線時直接顯示錯誤。其餘由 Server Action 使用請求專屬的 SSR client，暫存 SDK 要寫的 cookie，signOut 成功才套用。請求拋錯或回報失敗都保留對話框、資料和重試按鈕。原本成功後才做的清理及跨頁廣播不變。
- 驗證：原版 9.2 失敗（[92stats.jpg](../../../../e3-截圖-astra-2026-12-16/run-6T7lQ1/92stats.jpg)）。修後同腳本顯示「登出失敗，請檢查網路後再試」，復網重開 /stats 仍登入（[92retry.jpg](../../../../e3-截圖-astra-2026-12-16/run-qrp7fv/92retry.jpg)、[92stats.jpg](../../../../e3-截圖-astra-2026-12-16/run-qrp7fv/92stats.jpg)）。另在同一對話框復網後模擬 Auth 503，navigator.onLine 為 true，session cookie 仍在，按鈕可用；改回 204 再按即清掉 cookie，統計頁要求登入（[92server.jpg](../../../../e3-截圖-astra-2026-12-16/run-lj2rXE/92server.jpg)、[92success.jpg](../../../../e3-截圖-astra-2026-12-16/run-lj2rXE/92success.jpg)）。

## 2．E3-7.2 關知識面板回作答

- 原因：CDP 追蹤到開面板時原 select 已不在 DOM，歷史連續兩筆 /k/delirium，第二筆帶 quizGuard。章節與疾病共用的 ReadingFrame 用 pathname 判斷是否顯示兩欄。平行面板改變 pathname，切換外框卸載作答元件，重掛後從第 1 題開始又推了一筆 guard。另從面板看完整頁會真正離開測驗路由。
- 改法：外框依 children 的路由段判斷。面板上不推 guard，關閉才接回原項目。看完整頁時重用續答序列化，在分頁記憶體保留最近一次面板的作答，依歷史輪次識別、帳號、題目與順序核對後還原，含選項順序與已送出標記。沒有把疾病或訪客答案寫成長期續答紀錄。
- 驗證：7.2 改為只發一次 Esc，比對前後網址、題源、進度、每個選項文字與 aria-checked、面板數及 guard。章節 411 的 105-1-內外-9 選 C，/k/delirium 關閉後仍第 2/11 題、10 未答。疾病「肥胖」找到 112-3-精社-44 選 C，/k/child-growth-development → 完整頁面 → 返回 → Esc 仍第 21/24 題、23 未答。兩題各一次 record_answer_events，返回未重送。章節段 CDP 另有一條未標網址的資源 404，dev 紀錄未見上述路由失敗。
- 截圖：[72chapterBefore.jpg](../../../../e3-截圖-astra-2026-12-16/run-wnnbxX/72chapterBefore.jpg)、[72chapterPanel.jpg](../../../../e3-截圖-astra-2026-12-16/run-wnnbxX/72chapterPanel.jpg)、[72chapterAfter.jpg](../../../../e3-截圖-astra-2026-12-16/run-wnnbxX/72chapterAfter.jpg)、[72diseaseBefore.jpg](../../../../e3-截圖-astra-2026-12-16/run-wnnbxX/72diseaseBefore.jpg)、[72diseasePanel.jpg](../../../../e3-截圖-astra-2026-12-16/run-wnnbxX/72diseasePanel.jpg)、[72diseaseAfter.jpg](../../../../e3-截圖-astra-2026-12-16/run-wnnbxX/72diseaseAfter.jpg)。
- 補驗第 2 項：疾病直接 Esc 後仍第 21 題，按瀏覽器返回會出現離開確認，章節另走完整頁再返回仍第 2 題且已選 C。截圖 [72direct.jpg](../../../../e3-截圖-astra-2026-12-16/run-XutTWz/72direct.jpg)、[72leave.jpg](../../../../e3-截圖-astra-2026-12-16/run-XutTWz/72leave.jpg)、[72fullchapter.jpg](../../../../e3-截圖-astra-2026-12-16/run-XutTWz/72fullchapter.jpg)。

## 3．E3-9.8 收藏分頁離線重試

- 原因：收藏本的連結交給 Next 取 RSC，斷網後框架退回整頁導航，Chrome 斷線頁取代了站內介面。
- 實作前方案：限 FavoritesTabShell 的一般分頁切換，在送出導航前檢查瀏覽器離線狀態，攔下連結、保留原畫面和目標網址。站內顯示「重新讀取」，重試重新檢查連線、儲存中與未存草稿，復網後才前往目標。其他導航維持原狀，不攔全站 fetch，不新增探測請求。
- 驗證：9.8 於 /favorites 斷網點筆記，原網址與內容都保留，再按一次仍留站內。復網直接按「重新讀取」到 /favorites?tab=notes，空間管理可打開。截圖 [98off.jpg](../../../../e3-截圖-astra-2026-12-16/run-UNW6Zo/98off.jpg)、[98notes.jpg](../../../../e3-截圖-astra-2026-12-16/run-UNW6Zo/98notes.jpg)、[98space.jpg](../../../../e3-截圖-astra-2026-12-16/run-UNW6Zo/98space.jpg)。測試用本機 D1 空白，沒有測匯出。只涵蓋瀏覽器已判定離線的一般分頁操作，連線中途斷線、另開分頁和站外入口不在攔截範圍。

## 4．E3-7.8 跨分頁首次收藏

- 原因：A 分頁先讀到 sessionStorage 的舊收藏，當下的可見分組沒有新系統，useFavoriteSystem 的 effect 就刪除 sys。FavoritesSnapshotSync 補上資料時已失去網址條件。
- 改法：移除自動刪除參數的 effect。知識頁與表格都用網址對照可見分組，暫時無匹配時顯示全部，分組更新後恢復篩選。只有使用者操作下拉選單才改網址。
- 驗證：7.8 在 A 無心臟血管收藏時，B 於 /learn/heart-failure 首次收藏，A 第一次開 /favorites?tab=knowledge&sys=cardiovascular 即保留 sys，顯示「系統：心臟血管」與心衰竭（0 → 1）。腳本等待收藏鈕可用再點，並檢查文章。截圖 [78before.jpg](../../../../e3-截圖-astra-2026-12-16/run-RWfeJ8/78before.jpg)、[78after.jpg](../../../../e3-截圖-astra-2026-12-16/run-RWfeJ8/78after.jpg)。

## 5．離開練習的按鈕

- 原因：預設 Dialog 在平板仍限 max-w-sm，三顆大按鈕會折行。
- 改法：只有離開這次練習的對話框使用既有 lg 尺寸，768px 起橫排靠右，小螢幕直排。
- 驗證：CDP 量到 768、1024 三顆按鈕的 offsetTop 都是 135px，390 為 135、187、239px，按鈕高均為 44px。完整截圖 [leave768.jpg](../../../../e3-截圖-astra-2026-12-16/run-tCROL5/leave768.jpg)、[leave1024.jpg](../../../../e3-截圖-astra-2026-12-16/run-tCROL5/leave1024.jpg)、[leave390.jpg](../../../../e3-截圖-astra-2026-12-16/run-tCROL5/leave390.jpg)。

## 6．模擬考承接說明

- 原因：只指定 zh-TW 語系時，開始與交卷時間仍讀取瀏覽器時區。
- 改法：兩處共用 formatAdoptionTime，指定 Asia/Taipei。時間戳、承接期限與帳號存檔優先規則不變。
- 驗證：在隔離設定檔建立 115-3/BM 兩份測試存檔與相符承接代碼，CDP Emulation.setTimezoneOverride 設 UTC 並讀回 UTC。帳號 12/16 01:10 UTC、訪客 12/15 23:15 UTC 正確顯示 12/16 上午 9:10 開始、上午 7:15 交卷。截圖 [taipeiUTC.jpg](../../../../e3-截圖-astra-2026-12-16/run-DgmcDV/taipeiUTC.jpg)。TZ=UTC 執行 test-mock-exam-guest.ts 15 項通過，含新增的兩個時間檢查。

## 7．問題回報送出後更新清單

- 原因：共用表單只顯示成功訊息，伺服器渲染的 MyReportList 還是進頁時的資料。
- 改法：submitReport 在寫入成功且來源路徑為 /report 時，於同一次 Server Action 呼叫一次 Next refresh()。保留手動重新整理。失敗、其他頁彈窗及一般進頁不增加清單讀取。
- 驗證：改前、改後空清單各進頁一次，替身紀錄各有一次 GET error_reports。從表單送出後，不按重整即由 0 變 1，成功訊息及一筆「待處理」同時出現。伺服器紀錄一個 submitReport，替身記錄一次 INSERT、一次清單 SELECT，以及第一次出現待處理項目才觸發的既有 withdraw_report(0) 能力檢查。截圖 [before.jpg](../../../../e3-截圖-astra-2026-12-16/run-lgTw9S/before.jpg)、[after.jpg](../../../../e3-截圖-astra-2026-12-16/run-lgTw9S/after.jpg)。

## 驗收與 3,000 人用量

| 檢查 | 結果 |
|---|---|
| tsc --noEmit | 通過 |
| pnpm lint | 0 errors，既有 scripts/table-merge.mjs:34 的 normalizeCell 未使用警告 1 條 |
| node scripts/check-ui.mjs | 無新增，深色宣告一致 |
| node scripts/supabase-usage-audit.mjs --strict | 通過，與 main 都是 64 處，內容 0、個人 42、管理 22，差異只有行號 |
| node scripts/docs-sync-check.mjs | 83 頁，0 項需修正。「待檢查」是對應文件提示，已更新收藏本、國考模擬與問題回報處理 |
| e3-member-check.mjs | 本機 9.2、7.2、9.8、7.8 通過。dev、Chrome 與本機 HTTP 替身皆已關閉 |
| 補充回歸 | quiz-resume 12、quiz-return 11、account-guard 6、account-favorites 3、mock-exam-guest 15、report-validation 7，共 54 項通過 |

以下各列獨立，假設每天 3,000 位會員每人各操作一次。數字為程式路徑推估，未做負載測試。靜態查詢位置未增加，執行次數依操作而變。

| 情境 | 每日影響 |
|---|---|
| 3,000 人在瀏覽器離線時按登出或切收藏分頁 | 被攔下的操作各 0 次請求。復網重試收藏走原本的分頁讀取，沒有額外探測 |
| 3,000 人各正常登出一次 | 改經本站 3,000 次 Server Action，再由伺服器執行原有 3,000 次 Auth logout。未新增 .from 或 .rpc，仍有既有 proxy 驗證與身分刷新，依 token 狀態而異 |
| 面板還原、系統篩選、對話框排版、時區 | 新增 Supabase 資料讀寫 0。原有作答、知識頁、筆記及收藏載入另計，還原本身不重送答案 |
| 一般進 /report | 原有 3,000 次清單讀取，新增 0 |
| 每人成功送出一則 /report | 既有 3,000 次寫入，新增 3,000 次清單讀取，每次最多 100 筆，最多回傳 30 萬筆。每次更新需重新核對身分。若僅 1% 會員回報，新增 30 次讀取，最多回傳 3,000 筆 |

既有撤回功能探測按 Worker 快取（可用 10 分鐘、缺少功能 1 分鐘）。若 3,000 次送出後的刷新全部遇冷快取，最多另有 3,000 次無副作用探測，命中時為 0。上述清單筆數為回傳上限，未折算成流量或費用。

## 審查

2026-12-16 Opus（A）。登出牽涉登入，由非製作者審 diff

| 項 | 結果 |
|---|---|
| 1 離線登出 | 通過：`logout-action.ts` 用單次請求的 server client，cookieOptions 與 `supabase-server.ts` 一致，signOut 成功才寫 cookie；失敗保留對話框。成功後照舊 viewer.refresh＋router.refresh＋跨分頁廣播 |
| 2 關知識面板 | 通過：ReadingFrame 改看 children 路由段；面板內不推 guard；面板狀態只放分頁記憶體，核對帳號、輪次、題目順序才還原，不寫長期續答。`...snapshot, ...resumeSession` 不重疊欄位 |
| 3 收藏離線 | 通過（只攔收藏本分頁，符合規格下限）；草稿保護改由 NotesBook 卸載時清除 |
| 4 sys 篩選 | 通過：拿掉自動清網址的 effect，只在使用者操作時改 |
| 5 對話框 | 通過：768／1024 同列、390 直排，按鈕 44px |
| 6 時區 | 通過：共用 formatAdoptionTime（Asia/Taipei） |
| 7 回報更新 | 通過：只在 /report 送出成功後 refresh 一次，一般進頁新增 0 |

附註：會員驗證用本機替身，正式 OAuth 下的離線登出部署後由使用者或下一輪 E3-6 順手確認
