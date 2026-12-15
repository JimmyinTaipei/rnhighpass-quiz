# E3-9、E3-7 與 E3-3 第 9 步｜Astra，2026-12-15

正式站 https://quiz.rnhighpass.com ，以下路徑皆相對此網址。起點 main 2e56622d，未核對部署 SHA。獨立 Chrome，1440×900，另註平板。使用者手動登入測試帳號。只透過 UI 做劇本操作，未直接改資料庫。截圖檔名相對工作區的 `e3-截圖-astra-2026-12-15/`，會員截圖裁去左側帳號區。數字以同次操作的前後差判定。

Console 代號 **D** 為 `Failed to load resource: net::ERR_INTERNET_DISCONNECTED`。同文重複只列一次。下列「無」指該段 CDP 未收到紅字。

合計 19 步，通過 13、失敗 4、待確認 2。E3-9 為 5／2／1，E3-7 為 7／2／1，E3-3 另通過 1 步。

## E3-9

| 步驟 | 判定 | 網址與操作 | 預期 | 實際 | 嚴重度 | 截圖 | Console |
|---|---|---|---|---|---|---|---|
| 1 | ✅ | /chapters/411/quiz 切交卷後顯示，A（標不確定）、B、B，從作答情形離線交卷，復網重載再看 /stats | 本機暫存，補送 +3 | 顯示「網路不穩，作答先存在這台裝置，連上網路後會自動補送」。無作答→3 題次（+3），錯題 +2 | — | 91before.jpg、91off.jpg、91after.jpg | D |
| 2 | ❌ | /stats 切離線，側欄登出，再按對話框「登出」，未勾清除。等候後復網重開 /stats、另開 /chapters/411/quiz | 顯示「登出失敗，請檢查網路後再試」，保留登入 | 對話框消失，未見失敗說明。復網後統計要求登入，新分頁也顯示訪客，需使用者重新登入。重測明確選了對話框內按鈕 | 高 | 92retry.jpg、92late.jpg、92stats.jpg、92guest.jpg | D，首次探索另見下方 |
| 3 | ✅ | /mistakes?tab=unsure 離線取消第 1 步標的題，復網重整 | 說明暫存與稍後同步，標記 −1 | 「已先取消，稍後會自動同步」，重載 1→0（−1），清單也清空 | — | 93before.jpg、93off.jpg、93after.jpg | 無 |
| 4 | ✅ | /quiz/review?source=mistakes&subject=07_內外 切回立即顯示，105-2-內外-41 離線選 D | 待同步，不提前宣稱移出 | 「答對了，紀錄待同步」，未見「已移出錯題」 | — | 94.jpg | D |
| 5 | 🟡 預期可能過時 | /mock-exam/115-3/BM 作答一題，提前交卷前切離線，復網看 /stats | 可按「重試儲存這次成績」 | 出現自動補送提示與「重新考這份」，沒有手動重試。復網提示消失，連同第 4 步，題次 3→5（+2），錯題 2→2（重做 −1，模擬 +1），錯題管理可見生解題。ResultView.tsx 僅 failed 顯示重試，這次是 queued，未驗到 failed | 低 | 95off.jpg、95buttons.jpg、96start.jpg、96wrong.jpg | D |
| 6 | ✅ | 同一 Chrome 兩頁 /chapters/411/quiz 各跳第 4、5 題選 A，兩邊都開交卷確認後先後確認 | 兩份皆記錄，錯題及題次各 +2 | 各 1 錯，/stats 題次 5→7、目前錯題 2→4，/mistakes 同為 4 | — | 96start.jpg、96a.jpg、96b.jpg、96after.jpg、96wrong.jpg | 無 |
| 7 | ✅ | /、/plan、/mistakes、/quiz、/favorites、/stats 各用 CDP 2,000 ms 延遲、下載 50,000 B/s、上傳 50,000 B/s，導航提交後約 2.6 秒截圖 | 載入時有回饋 | 逐張查看，目標與統計顯示「載入中…」，刷題有骨架，其餘已呈現內容。未見整頁白屏。帳號未設定目標，/plan 轉 /plan/new | — | slow-home.jpg、slow-plan.jpg、slow-mistakes.jpg、slow-quiz.jpg、slow-favorites.jpg、slow-stats.jpg | 無 |
| 8 | ❌ | /favorites 離線點「筆記」到 /favorites?tab=notes，復網先開過筆記再切回題目重試。另開空間管理後斷網 | 站內「重新讀取」，匯出失敗可在抽屜重試 | 兩次均離開網站，出現 Chrome 恐龍與 ERR_INTERNET_DISCONNECTED，沒有站內重讀。另有 0 則筆記，匯出停用，未驗到匯出失敗 | 中 | 98error.jpg、98warmerror.jpg、98notes.jpg、98disabled.jpg | D、下列 RSC |

第 8 步單獨重跑的 Console 原文。第 2 步首次探索也有相同的 RSC 失敗訊息，當時腳本遮蔽網址，明確選對話框重測時只見 D。

```text
Failed to fetch RSC payload for https://quiz.rnhighpass.com/favorites?tab=notes. Falling back to browser navigation. TypeError: Failed to fetch
    at n (https://quiz.rnhighpass.com/_next/static/chunks/2fvvyi04ujl9g.js:2:37222)
    at C (https://quiz.rnhighpass.com/_next/static/chunks/2fvvyi04ujl9g.js:1:32497)
    at async E (https://quiz.rnhighpass.com/_next/static/chunks/2fvvyi04ujl9g.js:1:30383)
    at async B (https://quiz.rnhighpass.com/_next/static/chunks/2fvvyi04ujl9g.js:1:23931)
```

## E3-7

| 步驟 | 判定 | 網址與操作 | 預期 | 實際 | 嚴重度 | 截圖 | Console |
|---|---|---|---|---|---|---|---|
| 1 | ✅ | /subjects → 內外 → /chapters/411 → /k/dementia?s=nursing → /learn/dementia，按返回、Esc 收面板、再按兩次返回 | 逐層退、保留位置、浮動返回，六分區無返回 | 章節 Y 700→700（差 0），有目錄的章節頁返回固定於左欄（Y 32→16），另在 /privacy 捲至 Y 1076 確認左上浮出圓角「← 返回」，回內外再回科目。/、/subjects、/learn、/quiz、/search、/me 皆無返回 | — | 71full.jpg、71back.jpg、71restore.jpg、run-o4Zk6q/header71.jpg、run-NM4PQK/headerPrivacy.jpg | 無 |
| 2 | ❌ | /chapters/411/quiz 跳第 2 題 105-1-內外-9 選 C，看詳解 → /k/delirium → Esc。另從 /diseases/肥胖/quiz 的 112-3-精社-44 開 /k/child-growth-development → 完整頁 → 返回 | 回原題並保有此輪作答 | 章節第 2 題、剩 10 題未答 → 第 1 題、剩 11 題未答（+1）。第一次 Esc 後面板還在，第二次才收起。同期 /stats 題次 15→16（+1）。疾病題號相同但選項也恢復未答。只確認本輪狀態重置，未見已入帳紀錄遺失 | 高 | 72jumpBefore.jpg、72jump1.jpg、72jump2.jpg、72q2stats.jpg、72jumpStats.jpg、72dend.jpg | F；另一次連線中斷見下 |
| 3 | ✅ | 從已確認「測驗結束」的 /chapters/411/quiz 與訪客 /learn/dementia 各連按瀏覽器返回 5 次，另從疾病作答返回 | 不重播結果、不無故攔截 | 會員回章節、內外、科目、首頁、先前帶超界題號的測驗。訪客回面板、章節、內外、科目、我的。疾病路徑退到另一場未交卷的章節作答時出現保留進度提示，屬預期 | — | 73submitted.jpg、73finished0.jpg 至 73finished4.jpg、73g0.jpg 至 73g4.jpg、73d4.jpg | 無 |
| 4 | ✅ | 新分頁直開 /chapters/411/quiz，答 A → 看詳解 → /k/nursing-concepts-health → 關閉 → 離開並確認 | 能離開 | 最終到 /chapters/411。需兩次 Esc，且提示「還沒有作答」，進度問題合併第 2 步 | — | 74panel.jpg、74wait.jpg、74confirm.jpg、74exit.jpg | 無 |
| 5 | ✅ | /chapters/411/quiz 比較 1440 作答與 768 結果 | 作答只有離開，結果只有一個返回 | 作答工具列 1 個離開，平板結果頂端 1 個返回（數量差 0） | — | 72jumpBefore.jpg、75tablet.jpg | 無 |
| 6 | ✅ | /chapters/411/quiz 深捲詳解，開作答情形後 Esc，再從第 2 題點面板 [3] | 關閉復位，換題停題幹 | 單純開關 Y 520→520（差 0），跳題 Y 521→0（−521），第 3 題題幹有焦點框 | — | 76start.jpg、76close.jpg、76sheet.jpg、76jump.jpg | 無 |
| 7 | 🟡 缺測試資料 | /favorites?tab=notes 等清單完成 | 第 2 頁看原文返回保留篩選與位置 | 測試帳號 0 則筆記，無第 2 頁或原文，未新增筆記。空狀態以載入完成的 98notes 為準 | 中（待驗） | 77.jpg、98notes.jpg | 無 |
| 8 | ❌ | A 停在 /favorites?tab=knowledge，B 於 /learn/heart-failure 首次收藏，A 開 /favorites?tab=knowledge&sys=cardiovascular | 保留 sys 和心臟血管選項 | 收藏 0→1（+1），心衰竭出現，但網址只剩 ?tab=knowledge，顯示「系統：全部」。再次打開同一完整網址才正確 | 中 | 78before.jpg、78after.jpg、78again.jpg | 無 |
| 9 | ✅ | /search?q=酸鹼 點第一張比較表 /tables/tbl_acid_base_disorders | 桌面單一返回 | 返回控制項 1 個，Y 32，沒有第二個返回 | — | 79.jpg、run-o4Zk6q/header79.jpg | 無 |
| 10 | ✅ | /chapters/999999、/chapters/411/quiz?q=999999、訪客連點下一題、/search?q=「護理」重複 300 次 | 錯誤輸入可恢復，不連跳 | 中文 404、超界題號限在末題、連點由 1→2（+1），600 字搜尋顯示最多 100 字與無結果提示，可修改 | — | 710c.jpg、710q.jpg、710double.jpg、710long.jpg | F（不存在的章節） |

**F** 為 `Failed to load resource: the server responded with a status of 404 ()`。第 2 步另一次開譫妄遇到以下訊息，改走整頁後返回反而保留進度，與面板重置分開記錄。這次探索時腳本已遮蔽 URL。

```text
Failed to load resource: net::ERR_CONNECTION_CLOSED
Failed to fetch RSC payload for [URL] Falling back to browser navigation. TypeError: Failed to fetch
    at n ([URL]
    at C ([URL]
    at async E ([URL]
    at async S ([URL]
```

## E3-3 第 9 步 ✅

從 /stats 記錄基準，使用站內連結依次切換，每站等約 2.4 秒，最後另等 2.5 秒。CDP Network.requestWillBeSent 只計當前測試分頁直接發往 Supabase 主機的請求，逐站取累計值的差，不含 Next.js 伺服器內部請求。帳號沒有設定目標，點 /plan 後站方轉 /plan/new，已有目標的落點未驗證。

| 輪次 | / | /plan | /mistakes | /quiz |
|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0 |
| 2 | 0 | 0 | 0 | 0 |
| 3 | 0 | 0 | 0 | 0 |
| 4 | 0 | 0 | 0 | 0 |
| 5 | 0 | 0 | 0 | 0 |

題次 16→16（差 0），20 次導航及尾段合計 0。截圖 39end.jpg、39stats.jpg。

獨立重跑 `node scripts/e3-member-check.mjs <port> 3.9` 也得到每格 0、尾段 0、題次差 0，Console 無紅字。截圖 run-naXzMP/39end.jpg。

## 回歸方式

在已由使用者手動登入的獨立 Chrome 開本機 CDP。於 worktree 根目錄用 Node 22 執行 `node scripts/e3-member-check.mjs <port> <步驟>`。例如 `7.2` 驗證第 2 題，`guest` 在獨立訪客環境走返回，`3.9` 量請求。每次另建 run 目錄。測試會透過 UI 產生作答、標記或收藏，僅限專用測試帳號。離線登出可能導致需要重新手動登入。題序、收藏初始狀態與筆記筆數會影響重跑，腳本遇到找不到控制項就中止，不能視為通過。
