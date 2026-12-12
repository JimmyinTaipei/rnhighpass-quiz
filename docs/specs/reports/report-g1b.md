# G-1b 訪客臨時測驗

2026-12-12 Codex B 製作，分支 `codex-g1b`，基底 `main` 的 `ae88f33a`，程式與網站說明 `58ecc0cc`。待 Opus 審查，未合併、未部署。未改資料庫或 migration

**結論**　未登入 Chrome 在生解 Ch11「體液、電解質與酸鹼平衡」做完兩輪各 10 題。兩輪合計 68 次 HTTP 請求全為 localhost GET，0 次 POST、0 次 Next-Action、0 次 Supabase 請求，沒有作答或標記佇列變動。見 [Network 逐筆紀錄](g1b-network.json)、[桌機成績](g1b-result-1440.png)與[手機成績](g1b-result-390.png)

## 1. 改動檔案

| 檔案 | 原因 |
| --- | --- |
| `src/app/(site)/chapters/[chapterId]/quiz/page.tsx` | 章節、節與跨章題開放，未做題和錯題仍先攔截 |
| `src/app/(site)/diseases/[tag]/quiz/page.tsx` | 只放行全部題，保留梯次範圍與原本的洗題 |
| `src/app/(site)/learn/[slug]/quiz/page.tsx` | 開放相關題，攔截個人錯題池 |
| `src/lib/routes.ts` | 修正整條路徑皆須登入的清單，個人參數由各頁判斷 |
| `src/components/auth/CurrentPageLogin.tsx` | 開場使用既有小尺寸登入按鈕，沿用當前站內網址回跳 |
| `src/components/quiz/ChapterQuizRunner.tsx` | 依本輪身分隔離記錄，提供開場、標記、離開與成績提示 |
| `src/components/quiz/QuestionCard.tsx` | 臨時題卡不使用其他分頁登入的帳號，保留公開閱讀題卡自己的提示 |
| `src/components/quiz/WrongQuestionList.tsx` | 結果錯題展開後同樣套用訪客收藏與錯因限制 |
| `src/components/favorites/FavoriteButton.tsx` | 臨時測驗的星號一律提示登入，不切換收藏 |
| `src/components/shell/AnswerOutboxSync.tsx` | 舊版共用佇列延至確認有登入帳號才清除 |

## 2. 訪客寫入路徑核對

以下 Runner 指 `src/components/quiz/ChapterQuizRunner.tsx`，行號以 `58ecc0cc` 為準。三個 Server Component 都用 `getCurrentUser()` 決定本輪身分。訪客傳 `isLoggedIn=false`、`userId=null`。Runner 190–217 不向 viewer 借帳號，`canSave=false`。元件 key 包含身分與題目集合，同題目在登入後重新取得頁面也會開新一輪

| 入口與寫入目的 | 訪客如何擋下 |
| --- | --- |
| 題池與個人紀錄讀取 | 章節 69 行攔 `unanswered=1`、`wrong=1`，疾病 42 行攔 `show=new/wrong`，知識 37 行攔 `pool=wrong`。都在 `getAnswerData` 前回傳 LoginRequired。公開題用靜態內容與索引，不查個人題目狀態 |
| 點選、鍵盤、取消改答、放棄 | Runner 的 `select`、`submitPicked`、`giveUpCurrent` 只更新 React 狀態。訪客事件時間為 0，不產生有效的作答時間戳。取消選取只改本輪選項 |
| 題卡自己的送答與手動重試 | QuestionCard 146–147、253、279。作答卡有 `onSelect`，受控分支直接返回。成績卡使用 `revealAnswer` 鎖定。兩者都強制無 uid，不進 `persistAnswer`、`submitAnswersChunked` 或失敗重試，亦無 queued 監聽 |
| 最近測驗及首頁續答 | Runner 282–296 先檢查 canSave，跳過 `writeRecentChapterQuiz`、`writeRecentPaperQuiz`，不寫 `quiz:last-chapter:v1`、`quiz:last-paper:v1`、題單與已答 ID |
| 作答秒數 | Runner 300–304、353–380 的 `getQuestionTimer` 返回 null，不建立單題計時器或前背景監聽。選答、放棄、切立即對答及重測不呼叫 freeze、reset。交卷不呼叫 getSeconds。開啟計時時只用畫面起迄時間顯示整輪用時與平均 |
| 立即對答自動存檔 | Runner 700–703 的 effect 在呼叫 `flush(isImmediate)` 前返回，包含按「不會，看答案」與交卷後顯示改成立即顯示時一併揭曉的題 |
| 交卷與成績重試 | Runner 963 的 `submit` 只在 canSave 時 flush。正常交卷、未答確認、作答情形面板、Enter 共用。臨時成績沒有儲存失敗重送按鈕。「重測一次」清本輪狀態，無標記傳送器可補送 |
| 作答列離開、返回、關頁與卸載 | Runner 691–760、1329。訪客 `autoSaveMode` 與 `canRecordOnLeave` 都為 false。hasPending 只看記憶體選答，返回與 beforeunload 不組列。確認離開不記錄，卸載清理也受 canSave 限制。瀏覽器關頁提示由瀏覽器決定 |
| 跨分頁登出／換帳號、pagehide | Runner 589–636 不註冊 BEFORE_AUTH_RELOAD_EVENT、pagehide 存檔監聽，不直接 enqueueOutbox、enqueueMarkOutbox、clearOutboxInFlight 或 flushAll |
| 0028 事件與 RPC | Runner 424、454。pendingRows 在組列前回空陣列，flush 在組列前再驗 canSave 和 uid。不到 `submitAnswersChunked → submitAnswers → executeGradedSubmit`，不產生 t/k、事件鍵或 RPC 批次。actions.ts 150、155 的 `record_answer_events` 與相容退路 `record_answers` 均無呼叫，不讀重置時間、不更新 user_paper_state 或 user_activity |
| 作答 outbox、失敗與跨頁狀態 | 不進 flush 的預入列、inFlightUntil、記憶體備援、分批送出、接受／重複／過期／晚到／失敗處理。Runner 639–688 不註冊 flushed、changed、storage 監聽，不讀寫或遷移 v1/v2/v3、失敗清單，不執行 `markAnswersDirty` 或通知其他頁 |
| 標不確定 | Runner 915–931。立即答對後、交卷後顯示模式的按鈕及 U 都先提示登入並返回，不切換位元、不保留本輪標記、不送 unsure，不改連對天數 |
| 錯因與手滑 | 作答中 ErrorMarkBar 和成績 WrongQuestionList 都接 `promptForReason`，只開登入提示。setQuestionMarks 另驗 canSave。未排入 500 ms 傳送器、不直接呼叫 setAnswerMarks |
| 延遲送標記、離線與交卷後補標 | Runner 383–422 不建立 createDebouncedMarkSender，無隱藏、pagehide、卸載 flushAll。flush 被擋也不產生 marksToSync、不預排或移除 mark outbox、不在送答成功後補送。actions.ts 242 的 `set_answer_marks` 不執行 |
| 全站 AnswerOutboxSync | 66、108 行起。loading／訪客的 activeUserId 為 null，不清共用舊鍵、不訂閱或讀失敗快照。未安裝開頁補送、online、回前景、新入列與退避計時，無 flushOutbox、跨頁鎖、搬移、過期清理、重試、刪除或標記補送。失敗清單 UI 也不出現。之後登入僅處理該帳號原有佇列 |
| 收藏、新增、取消與復原 | 作答及結果題卡都傳 guestQuiz。FavoriteButton 33 行起固定未登入，點星號在 `favorites.toggle` 前返回，沒有樂觀更新或復原操作。FavoritesProvider 對匿名 viewer 不載入 ID，toggle 另有未登入保護。不到 `setFavorite` 的 user_favorites upsert/delete，知識與表格的 setKnowledgeFavorite、setTableFavorite 仍由既有訪客門檻攔截 |
| 成績、提示次數與之後登入 | 分數、錯題、答案表由本輪記憶體計算。不呼叫 claimLoginHint，不消耗 `login_hints:v1`。CurrentPageLogin 只帶站內網址，沒有答案、匯入意圖或模擬考承接。臨時作答不進 D1 筆記 |

既有裝置偏好、操作提示關閉、導覽和版本通知仍可用。這些鍵不包含臨時作答。使用者主動改作答設定時仍沿用 `prefs:v1`

## 3. 瀏覽器與 Network 驗收

Node 22.19.0，`pnpm dev -p 3200`，最後一次沿用已產生的靜態檔以 `pnpm exec next dev -p 3200` 啟動。每次只開一個伺服器。用 `node scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports --shots -` 啟動獨立 headless Chrome，透過 CDP 訂閱 Network 與 DOMStorage，沒有模擬登入、攔改 API 或接觸日常 Chrome

- [g1b-network.json](g1b-network.json) 含兩輪各題 ID、提示操作、成績、儲存鍵、身分摘要與 HTTP 逐筆清單。從測驗文件請求錄到成績展開、取消標記、取消收藏、收合及等待 1.75 秒。只保留必要欄位，未存 cookie、完整 headers、回應內容或個人資料
- 實際開 `/chapters/335/quiz`，無 topic、梯次或題數限制。為了重現，關閉選項洗牌。每題點畫面第一個選項，桌機第 3 題改按「不會，看答案」。每題檢查題號選單已無「未答」後才換題。兩輪的 10 個不同 ID 各自與 `public/content-data/chapters/335.json` 的 questions 完全相同
- 作答中均點收藏、離開再繼續、不確定與 U。桌機另點錯因、手滑、看詳解。兩輪交卷後展開錯題再按錯因與收藏。標記按鈕沒有切為已選。另觸發 online、storage、換帳號前事件、pagehide、visibilitychange 檢查補送路徑
- 另從章節頁按「開始測驗」，答一題後按瀏覽器返回，取消，再按「離開」確認，回章節重進。兩尺寸均重新從未答開始。此獨立測試預放的 `answers:outbox:v1` 哨兵值原封不動
- 疾病「糖尿病」120 題與知識頁 abg 54 題均顯示開場說明及作答列。下表各登入門檻實測皆有登入按鈕、沒有作答列

| 最終全章紀錄 | 1440 × 900，job 0 | 390 × 844，job 1 |
| --- | --- | --- |
| 對答 | 立即顯示 | 交卷後顯示，開計時 |
| 成績 | 4 對、6 錯、0 未答 | 4 對、6 錯、0 未答 |
| 本機 GET，全部 200 | 34 | 34 |
| 其中 Fetch | 2 次 /api/me，皆未登入、uid 空 | 2 次 /api/me，皆未登入、uid 空 |
| 其他 HTTP | 文件 1、JS 27、字型 2、CSS 1、manifest 1 | 同左 |
| POST／其他非 GET／Next-Action／Supabase | 0／0／0／0 | 0／0／0／0 |
| 作答、標記、收藏、最近測驗、登入提示計數相關儲存異動 | 0 | 0 |

兩輪都只剩 localStorage 的 prefs:v1、rnhighpass:changelog-dismissed 與 sessionStorage 的 nav:stack。另各有一條 Next 開發用 /_next/hmr WebSocket，無 console error 或例外。Network 可驗證瀏覽器沒有向 Supabase 或 Server Action 送寫入。伺服器內部資料庫操作無法直接從瀏覽器觀察，另以第 2 節的分支核對、靜態來源與查詢盤點驗證，未查正式庫日誌

### 截圖

| 情境 | 桌機 | 手機 |
| --- | --- | --- |
| 章節開場 | [1440](g1b-start-1440.png) | [390](g1b-start-390.png) |
| 疾病全部題 | [1440](g1b-disease-1440.png) | [390](g1b-disease-390.png) |
| 知識相關考題 | [1440](g1b-learn-1440.png) | [390](g1b-learn-390.png) |
| 作答中收藏 | [1440](g1b-favorite-1440.png) | [390](g1b-favorite-390.png) |
| 離開確認 | [1440](g1b-leave-1440.png) | [390](g1b-leave-390.png) |
| 確認離開後重進 | [1440](g1b-restart-1440.png) | [390](g1b-restart-390.png) |
| 交卷成績 | [1440](g1b-result-1440.png) | [390](g1b-result-390.png) |
| 章節未做題 | [1440](g1b-chapter-new-1440.png) | [390](g1b-chapter-new-390.png) |
| 章節錯題 | [1440](g1b-chapter-wrong-1440.png) | [390](g1b-chapter-wrong-390.png) |
| 疾病沒做過 | [1440](g1b-disease-new-1440.png) | [390](g1b-disease-new-390.png) |
| 疾病做錯的 | [1440](g1b-disease-wrong-1440.png) | [390](g1b-disease-wrong-390.png) |
| 知識頁錯題 | [1440](g1b-learn-wrong-1440.png) | [390](g1b-learn-wrong-390.png) |
| 刷題設定 | [1440](g1b-practice-1440.png) | [390](g1b-practice-390.png) |
| 重做錯題 | [1440](g1b-mistakes-1440.png) | [390](g1b-mistakes-390.png) |
| 重做收藏題 | [1440](g1b-favorites-1440.png) | [390](g1b-favorites-390.png) |
| 間隔複習 | [1440](g1b-due-1440.png) | [390](g1b-due-390.png) |
| 歷年一般整卷 | [1440](g1b-paper-1440.png) | [390](g1b-paper-390.png) |

## 4. 檢查與用量

| 指令 | 結果 |
| --- | --- |
| `pnpm lint` | 0 errors，1 個既有 warning，scripts/table-merge.mjs:34 的 normalizeCell 未使用 |
| `npx tsc --noEmit` | 通過，無輸出 |
| `node scripts/check-ui.mjs` | 沒有增加，深色模式兩組宣告一致 |
| `node scripts/supabase-usage-audit.mjs --strict` | 通過。8 檔 64 處，內容 0、個人 42、管理 22。這 8 檔均無變更，新增查詢 0 |
| `node scripts/docs-sync-check.mjs` | 文件對應共 68 頁，0 項需修正。10 個程式檔有對應頁，更新內容見下節 |
| `git diff --check` | 通過 |

以 `node --experimental-strip-types scripts/test-名稱.ts` 執行，answer-outbox 29、account-guard 6、w1-error-marking 9、account-favorites 3、quiz-utils 18 項全過。另直接用 Node 驗證 isProtectedPath 的 3 條公開、6 條受保護路徑均符合預期

**既有失敗**　`node --experimental-strip-types scripts/test-spaced-review.ts` 第 123 行仍預期錯題管理在刷題分區。實際 nav-items.ts 已移至「我的」。用 git archive 取基底 `ae88f33a` 的原測試及相依原始碼重跑，相同行失敗。沒有修改導覽或放寬該斷言。間隔複習入口另以未登入瀏覽器確認仍受保護

**3,000 人**　每名未登入訪客做一章，約增加 3,000 次測驗頁請求與相應靜態題目載入。公開內容來自 staticSource，驗身分沿用既有機制，無登入的 /api/me 在查計畫前回傳匿名資料。新增 Supabase、D1 資料表讀 0、寫 0。開發模式的 JS、字型和重複身分確認請求不拿來估算正式流量

## 5. 說明頁與交接

以下路徑均在 `docs/網站/`，各頁已隨程式提交

| 頁面 | 更新原因 |
| --- | --- |
| 基本運作/未登入能做什麼.md | 列出臨時測驗支援頁、個人題池與用量 |
| 提示/登入提示.md | 區分開場、按標記、成績及公開題卡計次 |
| 作答/離開與存檔.md | 說明離開確認、作答保存及模擬考差異 |
| 作答/國考模擬.md | 限定訪客登入承接適用範圍 |
| 作答/立即對答與交卷後對答.md | 兩種對答均可臨時使用 |
| 作答/不會看答案.md | 訪客放棄不扣提示次數，登入走事件 RPC |
| 作答/不確定.md | 按鈕及 U 均只提示登入 |
| 作答/錯在哪.md | 作答與結果錯因、手滑僅提示登入 |
| 作答/作答秒數.md | 區分畫面計時與單題秒數 |
| 同步/只存這台裝置的資料.md | 區分本機偏好、最近測驗與 v3 佇列 |
| 收藏/收藏題目.md | 星號在臨時測驗的行為 |
| 閱讀/章節頁.md | 整章與單節的臨時作答 |
| 閱讀/疾病索引.md | 公開瀏覽和測驗中的個人篩選差異 |
| 閱讀/知識頁.md | 全部相關題與錯題池的入口差異 |

docs-sync-check 另列共用元件對應的動態效果、跨裝置數字更新、操作提示與小卡、操作結果通知、個人筆記、收藏知識頁、後台改題為「待檢查」。已檢視，這些功能原有規則不變。說明頁的連帶提示不代表格式或連結錯誤

- 規格差異與實作選擇：沿用直接進題流程，說明及登入鈕放在尚未作答的題卡上方，桌機一行、手機換行。沒有另加開始步驟。保留作答列與瀏覽器返回的確認範圍，側欄等原本不攔的站內連結仍直接離開，卸載不保存
- 驗收範圍：390 是 Chrome 行動裝置模擬。未操作正式登入、OAuth 回跳或寫入正式帳號。未實測真機及跨帳號登入，已核對程式中的身分隔離
- 無待使用者裁決事項。依第八節由非製作者 Opus 審查，請核對三條入口、事件與補送隔離。3200 已關，d 工作樹的 .next 已刪。回報、Network、34 張截圖與 checklist 同一筆交接提交，未合併、未部署

## 審查

2026-12-12 Opus（非製作者）：**通過**，合併 main

| 項目 | 結果 |
| --- | --- |
| 1 三個入口開放 | 通過：章節 `unanswered／wrong`、疾病 `show≠all`、知識 `pool=wrong` 仍回 LoginRequired，且都在 `getAnswerData` 之前；訪客不讀個人資料 |
| 2 開場說明＋登入 | 通過（截圖 start-1440／390） |
| 3 不確定、錯因、收藏只提示登入；離開改「這輪不會保存」 | 通過：`setQuestionMarks` 另驗 canSave；FavoriteButton `guestQuiz` 在 toggle 前返回 |
| 4 寫入路徑 | 通過：flush、pendingRows、計時器、mark sender、auth-reload／pagehide、outbox sync、卸載、立即對答 effect、最近測驗全部以 `canSave` 擋；QuestionCard 強制無 uid；身分進 key，訪客答案不會在登入後補存；AnswerOutboxSync 改成登入後才清舊鍵 |
| 5 刷題、錯題、收藏題本、間隔複習仍要登入 | 通過：`/quiz` 開頭路徑仍在 isProtectedPath；其他 runner 呼叫端（paper、review、run、dev）未改 |
| 6 成績頁 | 通過（截圖 result-390） |
| 檢查 | main 合併後 tsc、lint（0 error）、usage-audit --strict、docs-sync-check、check-ui 全過 |

附註：test-spaced-review 第 123 行失敗為既有問題（錯題管理已移到「我的」），不擋這包
