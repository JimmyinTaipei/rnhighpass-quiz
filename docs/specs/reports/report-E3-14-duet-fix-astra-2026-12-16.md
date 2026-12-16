# E3-14 Duet 六項修正（2026-12-16）

從 main 開 fix/e3-14-duet。未合併、未部署。未改今天該複習、過期目標或首頁繼續按鈕。

## 改動和驗收

1. `subjects/ProgressMeter.tsx` 只在登入且偏好允許時顯示進度。登出選「永遠顯示」後，科目卡的骨架元素由 22 個降為 0，保留原有高度。科目內頁及歷年考題的規則不變。
2. 搜尋改動與量測見下節。
3. `quiz/PagedQuestionList.tsx` 的當前題組保留粗體，未作答一律用 border-line。章節頁本身沒有 1～20 題方格，實際使用這個元件的是歷年考卷與疾病索引。以 115-2 內外卷直接顯示答案模式重現並驗收。
4. `globals.css` 新增 text-incorrect-count，淺色沿用原色，手動及跟隨系統的深色都取 --color-incorrect。`home/HomeWeakCard.tsx` 和 `dashboard/Dashboard.tsx` 使用同一 token。原淡粉紅與深色卡片亮度對比已有 12.89:1，改成較鮮明的紅色後為 5.71:1，仍符合一般文字 AA。兩頁實測字色一致。
5. `plan/PaperGrid.tsx` 範圍外梯次及取消的科目共用透明底、虛線與次要文字，保留數字、完成符號和操作。驗收取消基醫及精社後 50/50、12/50 都無進度底色，範圍內仍上色。
6. `settings/page.tsx` 刪除紀錄旁加「哪些資料會跟著帳號？」到 /guide#data-location。`report/ReportForm.tsx` 成功訊息的「問題回報」連到 /report，導覽時關閉彈窗。CDP 核對兩個 href，未送出真實回報。

首頁 HomeTodayCard 原始碼與示範頁 DOM 均為 `/quiz/review?source=due`，沒有 subject 參數。未用 Duet 的帳號重測。

## 搜尋 CDP 量測

獨立 Chrome profile，查「糖尿病」，切到 /subjects 後透過 history.back 切回，再一般整頁重載。表格單位為毫秒，每格為「worker 查詢送出至 complete 回覆／13 包 JSON 解析合計」。不含路由及首屏渲染。CDP 在 worker 將 Response.json 拆為讀取文字與 JSON.parse，只計後者為解析時間，未含正規化。讀取 Network.responseReceivedExtraInfo 的實際狀態及 fromDiskCache。

| 環境 | 首次 | 站內切回 | 整頁重載 |
|---|---:|---:|---:|
| 正式站原版 | 934.7／20.0 | 45.1／0 | 657.6／23.5 |
| 正式站只在 CDP 模擬新 fetch 策略 | 1133.0／28.5 | 28.4／0 | 584.7／18.9 |
| 本機修改前（路由已編譯） | 2060.5／24.1 | 169.8／0 | 946.7／36.4 |
| 本機修改後（首次量測） | 1486.7／27.0 | 789.4／0 | 845.5／31.9 |
| 本機修改後（重測） | 1217.2／24.5 | 98.3／0 | 796.5／24.9 |

- 所有首次皆 13 個 200，站內切回 0 個請求。重載由 13 個 304、0 個直接磁碟命中，變成 12 個直接磁碟命中、只有 /knowledge-data/search.json 回 304。304 仍要往返，沒有重傳整包。整頁重載仍會重建 worker 並解析。
- 正式站原始回應是 public, max-age=0, must-revalidate。本機為 public, max-age=0。本機開發模式切回有兩次查詢，以最後一次為準，波動大，不能據此推估正式站提速比例。首次本機含冷編譯的額外一輪為 4366／26.6、111.3／0、1649.5／41.3。
- 核對 export_search_index.py 及 12 個實檔，版本皆為 SHA-256 前 10 碼。`local-search/client.ts` 依版本明確傳入 revalidate，`protocol.ts` 要求必填，`search.worker.ts` 對有版本包使用 force-cache，缺版本及知識庫維持 no-cache。沒有把永久快取寫入註明發布時要刪除的 public/_headers。
- `search/SearchApp.tsx` 等 300 毫秒才顯示進度，移除下次即時出結果的承諾。站內切回重測未閃面板，較慢的查詢與重載仍會看到。正式站模擬只驗證快取，沒有替換 UI。

## 截圖與檢查

- repo 外 `../e3-截圖-astra-2026-12-16/` 的 before、after 各有 1440×900 的 1-subjects、3-grid、4-home、4-stats、5-plan、6-settings、6-report PNG。cdp 放量測紀錄。scripts/shot.mjs 的兩輪均無 console error 或 exception。
- 使用本機示範首頁、/dev/stats、示範目標。暫時用測試資料顯示題號圖例、取消考科與回報成功狀態，截圖後已還原。沒有新增資料庫查詢或寫入，3,000 人新增 Supabase 讀寫皆為 0。usage-audit --strict 通過。
- 更新網站說明的搜尋、歷年考題瀏覽、深色模式、國考目標、跟帳號走的資料與問題回報處理。docs-sync-check 結束碼 0，83 頁中有 3 份既有知識庫文件缺「對應程式」欄（c3-30-gemini、c3-community-gemini、c3-gemini-技能），未更動。
- pnpm lint 為 0 錯誤，僅 scripts/table-merge.mjs 的 normalizeCell 既有警告。npx tsc --noEmit 與 pnpm check:ui 通過。唯一的 3500 dev server 已關閉，pgrep 複查無 next dev，已清除本次 .next。

## 審查

12-16 Opus（A）：逐項 **通過**
1. ProgressMeter 以 `useViewer().loggedIn` 擋登出時的骨架，/subjects/<科目> 行為不變 ✅
2. 有版本雜湊的包改 `force-cache`、知識庫包仍 `no-cache`；`revalidate` 改必填，沒有漏設的 PackRef；載入面板延遲 300 毫秒、文字不再承諾 ✅
3. 未作答格維持中性框，題組只保留粗體 ✅
4. `--color-incorrect-count`：淺色沿用 incorrect-text，深色兩處（手動與跟隨系統）都改用 `--color-incorrect`，沒寫死色碼 ✅
5. 範圍外格子不上 CELL_STYLE，保留數字與虛線 ✅
6. 設定頁連結、回報成功訊息改 `<Link href="/report">`，`onNavigate` 關閉彈窗 ✅
部署後由 Duet／Muse 走 e3 文件 E3-14 回歸 7 步
