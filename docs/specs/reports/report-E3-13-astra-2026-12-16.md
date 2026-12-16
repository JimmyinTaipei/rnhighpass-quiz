# E3-13 困難情境｜Astra｜2026-12-16

**8 步中 6 步通過、1 步失敗、1 步部分驗證。** 中度問題為知識面板在 404 解除後重試仍失敗。跨午夜的題次已核對，連續天數及到期複習的切換未能驗證。

正式站 https://quiz.rnhighpass.com ，Chrome 1440 × 900。A、B 為獨立設定檔，由使用者手動登入同一測試帳號，G 為獨立訪客。只透過 UI 建立測試資料，例外為規格指定的 CDP 故障與時間模擬。截圖在 repo 外 `/Users/jimmy/Projects/多保命測驗/e3-截圖-astra-2026-12-16/`。以下未列紅字者，觀察期間無相關 Console error。設定頁只核對提示，不收集 Console 或金鑰。

## E3-13-1 ✅ 同帳號並行操作

- 網址 https://quiz.rnhighpass.com/chapters/411/quiz 、https://quiz.rnhighpass.com/stats 、https://quiz.rnhighpass.com/mistakes 、https://quiz.rnhighpass.com/favorites
- 操作與預期　A、B 同章各答一題並行交卷，應加兩題次。對不同項目同時一增一刪，重開後兩端狀態應一致。
- 實際　兩端第 4、5 題各選 A，均答錯。題次 22 → 24，錯題 6 → 6，兩題均顯示錯 2 次，符合重做。另在 209 筆收藏下，A 加 112-2-內外-35，B 取消 108-2-內外-33，重載後兩端都是 209，Ch01 只剩前者。兩端同點「觀念不熟」，106-2-補考-內外-35 解除，107-2-內外-40 新增。A 刪 Astra13-045、B 加 046，兩端 103 → 103，首頁見 046、無 045。未將同一項目最後寫入者當成驗收條件。
- 嚴重度　無。截圖 [before1](../../../../e3-截圖-astra-2026-12-16/before1.jpg) [after1](../../../../e3-截圖-astra-2026-12-16/after1.jpg) [after2](../../../../e3-截圖-astra-2026-12-16/after2.jpg) [mistakes2](../../../../e3-截圖-astra-2026-12-16/mistakes2.jpg) [reasonAfter1](../../../../e3-截圖-astra-2026-12-16/reasonAfter1.jpg) [syncFav1](../../../../e3-截圖-astra-2026-12-16/syncFav1.jpg) [syncFav2](../../../../e3-截圖-astra-2026-12-16/syncFav2.jpg) [syncNotes1](../../../../e3-截圖-astra-2026-12-16/syncNotes1.jpg) [syncNotes2](../../../../e3-截圖-astra-2026-12-16/syncNotes2.jpg)

## E3-13-2 ✅ 登入過期

- 網址 https://quiz.rnhighpass.com/chapters/411/quiz 、https://quiz.rnhighpass.com/stats
- 操作與預期　B 作答後清除本站 Supabase 登入 Cookie，再交卷。須提示過期、保留答案、重新登入後只補送一次。
- 實際　立即顯示模式第 7 題已於過期前存入，題次 25 → 26。另以「交卷後顯示」第 3 題選 B，清除登入狀態後交卷，結果頁保留 B，明示「登入狀態已失效，作答先存在這台裝置，重新登入後會自動補送」。A 此時仍為 30 題次、8 錯題。重新登入後兩端重載，題次 30 → 31、錯題 8 → 9，未重複。
- 嚴重度　無。截圖 [expBase2](../../../../e3-截圖-astra-2026-12-16/expBase2.jpg) [expAns2](../../../../e3-截圖-astra-2026-12-16/expAns2.jpg) [expire2](../../../../e3-截圖-astra-2026-12-16/expire2.jpg) [pending1](../../../../e3-截圖-astra-2026-12-16/pending1.jpg) [relogin2](../../../../e3-截圖-astra-2026-12-16/relogin2.jpg) [verified1](../../../../e3-截圖-astra-2026-12-16/verified1.jpg)

## E3-13-3 ❌ 知識面板的「再試一次」在解除 404 後仍失敗

- 網址 https://quiz.rnhighpass.com/chapters/411/quiz 、https://quiz.rnhighpass.com/k/nursing-concepts-health
- 操作與預期　G 不重整，停用快取，攔截 /_next/static/ 的 Script 回 404。從已答題開詳解及相關知識，另測交卷、換頁。應避免白屏並提供有效的更新或重整出口。
- 實際　交卷成功，當下無新 chunk。換到知識庫命中 2 次，面板命中 12 次。兩處皆無白屏，有「回首頁」「再試一次」，只提示網路中斷或伺服器忙碌。面板解除攔截後按兩次重試仍停在同一錯誤，Console 再次拋出同一錯誤。瀏覽器返回後答案仍在，可交卷。另以獨立腳本重現。
- 嚴重度　中。截圖 [nav3](../../../../e3-截圖-astra-2026-12-16/nav3.jpg) [panel3](../../../../e3-截圖-astra-2026-12-16/panel3.jpg) [retryPanel3](../../../../e3-截圖-astra-2026-12-16/retryPanel3.jpg) [retryAgain3](../../../../e3-截圖-astra-2026-12-16/retryAgain3.jpg) [retrySubmit3](../../../../e3-截圖-astra-2026-12-16/retrySubmit3.jpg)

Console 原文（相同訊息去重）

```text
Failed to load resource: the server responded with a status of 404 (Not Found)
Failed to load resource: the server responded with a status of 404 ()
ChunkLoadError: Failed to load chunk /_next/static/chunks/24lz7-3csuugt.js from module 56184
[SiteError] ChunkLoadError: Failed to load chunk /_next/static/chunks/24lz7-3csuugt.js from module 56184
ChunkLoadError: Failed to load chunk /_next/static/chunks/1h3nvytm0i6yv.js from module 56184
[SiteError] ChunkLoadError: Failed to load chunk /_next/static/chunks/1h3nvytm0i6yv.js from module 56184
```

## E3-13-4 ✅ 連點與重送

- 網址 https://quiz.rnhighpass.com/chapters/411/quiz 、https://quiz.rnhighpass.com/report 、https://quiz.rnhighpass.com/stats 、https://quiz.rnhighpass.com/favorites
- 操作與預期　B 以延遲 2000 ms、上下行各 50,000 B/s，對送出回報、收藏、最終交卷各呼叫同一 UI 按鈕 click 五次，間隔 60 ms。每種只記一次。
- 實際　108-2-內外-33 的站內測試回報標示「請忽略」，我的回報只有一筆符合測試字串。收藏只觸發一次頁面 fetch，重載後 Ch01 只有該題。第 6 題選 A，題次 24 → 25、錯題 6 → 7。立即顯示模式可先寫入答案，核對的是最後累計。
- 嚴重度　無。截圖 [report2](../../../../e3-截圖-astra-2026-12-16/report2.jpg) [reports2](../../../../e3-截圖-astra-2026-12-16/reports2.jpg) [fiveFav2](../../../../e3-截圖-astra-2026-12-16/fiveFav2.jpg) [fiveSubmit2](../../../../e3-截圖-astra-2026-12-16/fiveSubmit2.jpg) [fiveStats2](../../../../e3-截圖-astra-2026-12-16/fiveStats2.jpg) [favorites2](../../../../e3-截圖-astra-2026-12-16/favorites2.jpg)

## E3-13-5 ✅ 儲存空間寫滿

- 網址 https://quiz.rnhighpass.com/chapters/411/quiz 、https://quiz.rnhighpass.com/settings
- 操作與預期　在頁面注入 localStorage.setItem 拋出 QuotaExceededError，離線作答及交卷。應可繼續操作，保存失敗不可誤報成功。AI 金鑰由使用者手動測試。
- 實際　訪客已答兩題，顯示不會補存。A 選交卷後顯示，第 8 題選 B，明示「網路不穩且瀏覽器無法暫存，這次作答沒有存到，請再試一次」。恢復連線手動重試後題次 26 → 27。設定頁顯示「無法儲存，請確認金鑰格式與瀏覽器儲存權限」，無法僅憑共用提示區分格式及權限。沒有送出 AI 問答。
- 嚴重度　無。截圖 [storageResult3](../../../../e3-截圖-astra-2026-12-16/storageResult3.jpg) [quotaOff1](../../../../e3-截圖-astra-2026-12-16/quotaOff1.jpg) [quotaRetry1](../../../../e3-截圖-astra-2026-12-16/quotaRetry1.jpg) [AI 提示](../../../../e3-截圖-astra-2026-12-16/ai-status.png)
- Console 原文　`Failed to load resource: net::ERR_INTERNET_DISCONNECTED`

## E3-13-6 ✅ 大量收藏與筆記

- 網址 https://quiz.rnhighpass.com/favorites 、https://quiz.rnhighpass.com/favorites?tab=notes 、https://quiz.rnhighpass.com/print/questions?source=favorites&subject=07_%E5%85%A7%E5%A4%96
- 操作與預期　UI 逐題收藏 Ch02、Ch03，新增 45 則自由筆記，並行增刪後確認 209 題（1＋95＋113）、103 則筆記（58 → 103）。預期能捲動、篩選、搜尋及匯出。以 performance.now、畫面結果及雙 animation frame 取樣，單次測量，無指定速度門檻。
- 實際　下表為兩項資料量均達門檻後測值。瀏覽器 CDP 以 Supabase 網域計直接請求，另可見本站路徑的請求，伺服器內部呼叫數無法由 CDP 判定。收藏全屬內外，其他科目無資料，題目清單未見搜尋框，篩選及搜尋測筆記分頁。

|操作|秒|瀏覽器直連 Supabase|結果|
|---|---:|---:|---|
|收藏全部展開／收合|0.025／0.020|0|209 題|
|收藏捲到底|0.020|0|scrollY 10971|
|匯出本科 PDF|1.360|0|209 題列印頁首次內容繪製，不含 OS 另存|
|筆記列表捲動|0.019|0|第一頁|
|筆記來源選自由筆記|1.931|0|102 組 → 98 組|
|搜尋 Astra13-046|0.515|0|剩 1 組|
|全部來源匯出 Markdown|0.363|0|顯示已下載並有檔案|

- 嚴重度　無。截圖 [favorites2](../../../../e3-截圖-astra-2026-12-16/favorites2.jpg) [longFav1](../../../../e3-截圖-astra-2026-12-16/longFav1.jpg) [print1](../../../../e3-截圖-astra-2026-12-16/print1.jpg) [timedFilter1](../../../../e3-截圖-astra-2026-12-16/timedFilter1.jpg) [timedSearch1](../../../../e3-截圖-astra-2026-12-16/timedSearch1.jpg) [allExport1](../../../../e3-截圖-astra-2026-12-16/allExport1.jpg)

## E3-13-7 ✅ 背景快轉 31 分鐘

- 網址 https://quiz.rnhighpass.com/chapters/411/quiz 、https://quiz.rnhighpass.com/mock-exam/115-3/BM
- 操作與預期　A 交卷後顯示，第 9 題選 B，下一題後將分頁置於背景，確認 hidden，經 CDP 將 Date.now 快轉 1,860,000 ms 後返回。G 在基礎醫學模擬考答一題後快轉同樣時間。應保留未交答案，背景不灌入單題秒數，倒數扣除經過時間。
- 實際　作答總覽仍為第 9 題 B，交卷答對，題次 27 → 28，統計有記秒的答對題 1 題、17 秒。模考 00:59:58 → 00:28:56，含操作約 2 秒，保持已答 1／50。使用 CDP 快轉，未等待實際 31 分鐘。
- 嚴重度　無。截圖 [bgMember1](../../../../e3-截圖-astra-2026-12-16/bgMember1.jpg) [bgDone1](../../../../e3-截圖-astra-2026-12-16/bgDone1.jpg) [bgStats1](../../../../e3-截圖-astra-2026-12-16/bgStats1.jpg) [mockStart3](../../../../e3-截圖-astra-2026-12-16/mockStart3.jpg) [mockEnd3](../../../../e3-截圖-astra-2026-12-16/mockEnd3.jpg)

## E3-13-8 🟡 每日題次正確，跨日刷新仍待驗證

- 網址 https://quiz.rnhighpass.com/chapters/411/quiz 、https://quiz.rnhighpass.com/stats 、https://quiz.rnhighpass.com/
- 操作與預期　Emulation 時區 Asia/Taipei，經 CDP 注入瀏覽器 Date。A 在 12/15 23:59:00 第 10 題選 C，12/16 00:01:02 第 11 題選 B。兩題應各歸一天，連續天數及到期複習依台北日期計算。
- 實際　每日統計 12/15 對 9 錯 7 → 對 10 錯 7，12/16 對 5 錯 7 → 對 6 錯 7。總題次 28 → 30。兩天原本都有紀錄，連續學習維持 2 天。首頁「今天該複習」前後均 3 題（到期錯題 2＋到期複習 1）。伺服器一直是 12/16，這組資料無法驗證午夜新增連續天數或複習項目的切換。
- 嚴重度　未確認缺陷。截圖 [midnightBase1](../../../../e3-截圖-astra-2026-12-16/midnightBase1.jpg) [late1](../../../../e3-截圖-astra-2026-12-16/late1.jpg) [early1](../../../../e3-截圖-astra-2026-12-16/early1.jpg) [midStats1](../../../../e3-截圖-astra-2026-12-16/midStats1.jpg) [midHome1](../../../../e3-截圖-astra-2026-12-16/midHome1.jpg)

## 重跑及環境備註

從 repo 根目錄依 [腳本](../../../scripts/e3-13-check.mjs) 頂端說明，使用獨立 Chrome 9631、9632、9633。例 `node scripts/e3-13-check.mjs 3`。會員案例會寫入測試帳號，僅限專用帳號。4report 會送出正式站回報，勿無故重送。腳本只自動化可重複的部分，手動登入、金鑰測試、並行刪除指定資料和結果判讀另做。訪客跨頁曾見 CDP 合成點擊的瀏覽器警告，原文如下。

```text
Blocked attempt to show a 'beforeunload' confirmation panel for a frame that never had a user gesture since its load. https://www.chromestatus.com/feature/5082396709879808
```

