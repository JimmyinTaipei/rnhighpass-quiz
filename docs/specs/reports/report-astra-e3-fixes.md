# E3-2／E3-3 修正與 E3-5、E3-8 追蹤

2026-12-15，製作者 C（Codex Astra medium），分支 `astra-e3-fixes`，基底 `60d09385`。原 f 工作樹已占用，使用 c。待 A 審查，未合併、未部署、未改 migration、未連正式資料庫。開發伺服器已關閉。

## 驗收摘要

| 項次 | 結果與驗證範圍 |
|---|---|
| 1 | 零作答預覽 0／4,010 顯示「開始第一份」115-3 基礎醫學。淺深色實際連結均為 `/quiz/paper/115-3/BM`。與目標頁共用 pickContinuePaper、排除清單與 planContinueHref，保留其他本機續答入口。索引未就緒時可先到目標頁 |
| 2 | 回程遮住舊進度，等同批寫入完成，有本帳號實際新作答才刷新一次。離線測試通過，未用登入帳號跑正式回程 |
| 3 | 本機 112-1～114-2 生解 157 題，網址指定 110-1～111-2 優先，116 題。還原後 practice:last:v1 清除範圍，prefs:v1 的 shuffleOptions 仍為 true。修正讀取與寫回兩端 |
| 4 | 開發預覽 4 題，選觀念不熟後連結帶 reason=8，重做只剩 2 題。正式頁同樣套用 reviewFilter，保留 min=2 與選取 ID 交集，不改收藏與到期複習 |
| 5 | 本機唯讀預覽取消一題，分頁、本科、清單 4 → 3，連續取消到 0 三者同步。正式寫入被拒或補送佇列滿時還原，未實際製造資料庫錯誤 |
| 6 | 檢查 ChapterQuizRunner，查看錯題管理固定 /mistakes 並移除攔截上一頁的事件。已儲存且無錯題只說「作答已記錄。」一般返回仍回原頁 |
| 7 | 舊頁快照覆寫已加版本檢查。20 題離線測試與 Chrome 模擬舊頁 pagehide 通過，詳見下節 |
| 8 | 設定與作答設定補整卷原序，刷題條件補曾答錯定義及下一輪生效。國考進行中、已封存、過期提示的封存或刪除確認標題帶日期，缺日期顯示「未設日期」。未實際封存或刪除 |
| 9 | Chrome DevTools Protocol 讀取計算色與鍵盤焦點，詳見下節 |
| 10 | 10 題共 40 個選項補全。共用返回連結改為同一元素切換位置，設定頁捲動 566 px 後僅一個返回連結。新增國考目標表單需登入，核對 PlanNewView 使用同一 PageHeader，訪客頁無足夠高度捲動 |

### 第 2 項　離開考卷回目標

重現步驟：先開 /plan 記下已練題數，按「繼續」，在未做過的卷答題，網路回覆前按「離開」並確認記錄。也測先收到回覆才回頁，以及空白離開、重複回覆、切換帳號與兩筆並行。

原本「離開」用 history.back() 可直接恢復舊的伺服器頁面。AnswerReturnRefresh 只掛監聽，等待寫入或 router.refresh() 期間仍顯示快取的 PlanHubView。原先在 layout effect 呼叫刷新就清掉 dirty，路由掛載被替換時也沒有交接機制。這能解釋首次看見舊數字。原報告沒有 Network 紀錄，無法證實當次刷新是否中斷。

現在目標頁在等待回覆或刷新期間顯示骨架。沿用 outbox 的 trackSubmission 驗證事件鍵、帳號及狀態，在微任務中由仍掛載的頁面領取一次刷新權。失效的監聽者不能領取，已領的通知不能再領。沿用 markAnswersDirty 的時間戳，刷新完成才標記已讀。一般標記、跨分頁廣播及單純切頁不會開啟刷新。測試以本機假回覆驗證發送次數，未量正式流量。

### 第 7 項　首頁續答倒退

重現步驟：A 頁開始 20 題並停在第 1 題，B 頁開同一帳號、同一輪的續答，移到第 3 題並存檔。讓停在第 1 題的舊頁觸發隱藏或 pagehide，回首頁讀取續答。原本存檔會合併已送答案，但 currentIndex 仍無條件寫入舊頁位置，且重新蓋上較新的時間。首頁直接顯示該位置加一。

修正後，已存過的頁面必須符合目前輪次及上次讀寫版本才可覆寫，避免舊頁復活已放棄的一輪。最新頁仍可主動往回跳。CDP 在 /dev/quiz 以本機預覽先存索引 0，再模擬另一頁寫入索引 2，觸發原頁 pagehide，儲存值仍是 2。20 題測試另驗證版本衝突。這是可重現的覆寫路徑，Duet 未記錄原事件是否有兩份舊頁，不能確定為唯一原因。

### 第 9 項　對比與鍵盤

CDP Runtime.evaluate 讀取可見 [1] 的 getComputedStyle，沿父層找到最近的不透明背景，按 WCAG 相對亮度計算。

| 元素 | 淺色前 → 後（白底） | 深色前 → 後（#181c24） |
|---|---|---|
| 作答中答案表、交卷後答案表 | #6592cd 3.21:1 → #1c1c1e 17.01:1 | #386eb5 3.30:1 → #f0f3f8 15.35:1 |
| 檢討清單題號 | #1c1c1e 17.01:1，保留 | #f0f3f8 15.35:1，保留 |

共用 AnswerSheet 改用 text-ink-strong。知識頁心律不整目錄的「十四、相關頁面」和「關閉」之間、模擬考 115-1 OP 確定後「使用 Google 登入」和「先不登入，直接開始」之間，原生 dialog 邊界的 activeElement 變為 BODY 且 document.hasFocus() 為 false。空站是焦點離開文件。共用對話框只在首尾攔截 Tab／Shift+Tab，重測兩方向直接到對側，文件保持焦點，末項連結有原生 outline，按鈕有 2px outline。目錄在 768 開啟後拉寬至 1440 截圖，模擬考沿用站內配色。

### 第 10 項　靜態匯出

`bash database/scripts/export_all_static.sh` 離線 10 步完成，含 README 的第 4 步 export_mock_papers.py。以 git diff 找變動檔，逐層比較 HEAD 及本輪 JSON。7 個章節分片、9 份考卷、5 個搜尋分片與 1 份考場卷的內容差異僅以下 10 個 ID 的選項。題幹、正解、詳解、其他題及順序未改。另更新輸出時間與雜湊。考場站現有打包卷中僅 115-1_OP 涵蓋清單內題目。

完整腳本另重排知識頁題槽，含清單外 110-1_OP_013、107-1_MS_078 等關聯。為避免順帶更改文章或其他題目位置，排除整組知識頁配題與衍生檔，包含 115-1_OP_013 的新文章關聯。日後完整匯出可能再產生這些差異。

| 題號 | 修前 A／B／C／D | 修後 A | 修後 B | 修後 C | 修後 D |
|---|---|---|---|---|---|
| 105-2_BM_024 | 空／空／空／空 | 甲和乙 | 乙和丙 | 丙和丁 | 丁和甲 |
| 105-2_BM_025 | 空／空／空／空 | 甲 | 乙 | 丙 | 丁 |
| 106-2_makeup_MS_030 | 空／空／空／空 | 2°A-V block | 3°A-V block | APC | Af |
| 108-2_OP_031 | 空／空／空／空 | 胎頭受壓 | 胎盤功能不良 | 臍帶受壓 | 正常情形 |
| 111-1_OP_014 | 空／空／空／空 | 1 | 2 | 3 | 4 |
| 112-1_BM_034 | 空／空／空／空 | 使用丙藥最安全 | 甲藥能結合的受體最少 | 丙藥與受體的親和力最高 | 乙藥的藥理作用強度比甲藥小 |
| 112-2_PC_063 | 空／空／空／空 | ①②③ | ①③④ | ②④⑤ | ③④⑤ |
| 113-1_OP_012 | 空／空／空／空 | 因為剛剛返回工作狀態，所以最可能是壓力性乳腺管阻塞（blocked ducts） | 因為幾乎整個乳房大面積發紅，所以最可能是乳房腫脹（engorgement） | 因為乳頭可見傷口，所以最可能是乳腺炎（mastitis） | 因為乳房3、4點鐘方向有水囊狀感，所以最可能是乳房膿瘍（breast abscess） |
| 113-3_BM_017 | 空／空／空／空 | 70 | 78 | 94 | 104 |
| 115-1_OP_013 | 空／空／空／空 | 可能有子宮破裂情形，建議儘速到醫院進一步處理 | 可能因生化湯與催產素刺激，滯留在子宮的血塊在身體活動時排出 | 先以手掌掌根按摩子宮底，同時儘快請護理師評估子宮收縮及惡露 | 增加親自餵奶頻率及密切觀察惡露變化，若持續有大量血塊則儘速就醫 |

## 截圖

Chrome 本機開發預覽，1440 × 1000，Supabase 指向未啟用的本機位址。未使用正式帳號。

| 項目 | 淺色 | 深色 |
|---|---|---|
| 1 首頁 | [light](astra-e3-1-home-light.png) | [dark](astra-e3-1-home-dark.png) |
| 3 條件 | [light](astra-e3-3-range-light.png) | [dark](astra-e3-3-range-dark.png) |
| 4 原因 | [light](astra-e3-4-reason-light.png) | [dark](astra-e3-4-reason-dark.png) |
| 4 重做 | [light](astra-e3-4-redo-light.png) | [dark](astra-e3-4-redo-dark.png) |
| 5 取消後 | [light](astra-e3-5-unsure-light.png) | [dark](astra-e3-5-unsure-dark.png) |
| 9 答案表 | [light](astra-e3-9-sheet-light.png) | [dark](astra-e3-9-sheet-dark.png) |
| 9 檢討 | [light](astra-e3-9-review-light.png) | [dark](astra-e3-9-review-dark.png) |
| 9 目錄 | [light](astra-e3-9-toc-light.png) | [dark](astra-e3-9-toc-dark.png) |
| 9 模擬考 | [light](astra-e3-9-mock-light.png) | [dark](astra-e3-9-mock-dark.png) |

## 指令與用量

- pnpm install --frozen-lockfile、npx tsc --noEmit 均成功
- pnpm lint 零錯誤，僅 scripts/table-merge.mjs 既有 normalizeCell 警告
- node scripts/check-ui.mjs 無新增，深色宣告一致
- node scripts/supabase-usage-audit.mjs --strict 通過。共 64 處，內容 0、個人 42、管理 22。沒有新增呼叫點
- node scripts/docs-sync-check.mjs 回報「文件對應：共 83 頁，0 項需修正」。已更新下列十頁，其他連帶提示檢視後不改，支援頁面未增減
- python database/scripts/test_parse_chapters.py（主工作樹既有 venv）1 項、node --experimental-strip-types scripts/test-quiz-resume.ts 12 項、esbuild 打包 scripts/test-quiz-return.ts 後 node --test 11 項均通過
- 3,000 人各空白切回目標一次，新增 0 讀、0 寫。若各有確認的新作答後回目標一次，共 3,000 次刷新，按每次 user_plans、user_paper_state、user_activity 各 1 讀估 9,000 次資料查詢，不含驗證。沿用既有作答寫入，刷新本身 0 寫。3,000 人各取消一次不確定，正常連線沿用既有 3,000 次標記寫入，計數新增 0 讀寫。其餘改動只用現有資料、靜態檔與本機狀態

## 改動檔案

- `database/scripts/lib/parse_chapters.py`　圖片區塊僅接受題幹欄位的選項行
- `database/scripts/test_parse_chapters.py`　圖片區塊僅接受題幹欄位的選項行
- `docs/網站/UI/元件.md`　同步元件的行為說明
- `docs/網站/作答/刷題設定.md`　同步刷題設定的行為說明
- `docs/網站/作答/離開與存檔.md`　同步離開與存檔的行為說明
- `docs/網站/同步/跨裝置數字更新.md`　同步跨裝置數字更新的行為說明
- `docs/網站/導覽/返回規則.md`　同步返回規則的行為說明
- `docs/網站/目標/國考目標.md`　同步國考目標的行為說明
- `docs/網站/複習/今天做這些.md`　同步今天做這些的行為說明
- `docs/網站/複習/錯題管理.md`　同步錯題管理的行為說明
- `docs/網站/題目/題目來源.md`　同步題目來源的行為說明
- `docs/網站/題目/題目範圍.md`　同步題目範圍的行為說明
- `public/content-data/chapters/331.json`　同步修復後的四個選項
- `public/content-data/chapters/357.json`　同步修復後的四個選項
- `public/content-data/chapters/423.json`　同步修復後的四個選項
- `public/content-data/chapters/434.json`　同步修復後的四個選項
- `public/content-data/chapters/435.json`　同步修復後的四個選項
- `public/content-data/chapters/438.json`　同步修復後的四個選項
- `public/content-data/chapters/477.json`　同步修復後的四個選項
- `public/content-data/papers/105-2_BM.json`　同步修復後的四個選項
- `public/content-data/papers/106-2_makeup_MS.json`　同步修復後的四個選項
- `public/content-data/papers/108-2_OP.json`　同步修復後的四個選項
- `public/content-data/papers/111-1_OP.json`　同步修復後的四個選項
- `public/content-data/papers/112-1_BM.json`　同步修復後的四個選項
- `public/content-data/papers/112-2_PC.json`　同步修復後的四個選項
- `public/content-data/papers/113-1_OP.json`　同步修復後的四個選項
- `public/content-data/papers/113-3_BM.json`　同步修復後的四個選項
- `public/content-data/papers/115-1_OP.json`　同步修復後的四個選項
- `public/content-data/version.json`　更新靜態題庫雜湊與時間
- `public/search-data/q-01.json`　同步修復後的四個選項
- `public/search-data/q-03.json`　同步修復後的四個選項
- `public/search-data/q-07.json`　同步修復後的四個選項
- `public/search-data/q-08.json`　同步修復後的四個選項
- `public/search-data/q-11.json`　同步修復後的四個選項
- `scripts/test-quiz-resume.ts`　覆寫版本與主動回看測試
- `scripts/test-quiz-return.ts`　補回程領取與篩選測試
- `src/app/(site)/dev/mistakes/page.tsx`　用同一組靜態題驗證篩選重做與即時計數
- `src/app/(site)/mistakes/page.tsx`　分頁、選科與清單共用取消數量
- `src/app/(site)/page.tsx`　開發模式新增零作答預覽
- `src/app/(site)/plan/page.tsx`　回程刷新時遮住舊進度
- `src/app/(site)/quiz/review/page.tsx`　出題前套用原因與次數
- `src/app/(site)/settings/page.tsx`　補整卷順序說明
- `src/components/home/HomeTodayCard.tsx`　顯示第一份入口與索引載入時的目標連結
- `src/components/home/use-continue-candidate.ts`　零作答也挑卷，另保留最近活動
- `src/components/mock-exam/AnswerSheet.tsx`　提高共用題號對比
- `src/components/notebook/NotebookList.tsx`　取消時立即更新，失敗回復
- `src/components/notebook/UnsureCounts.tsx`　共享分頁與科目計數差額
- `src/components/plan/AnswersRefreshOnMount.tsx`　在返回掛載後合併刷新與標記已讀
- `src/components/plan/ArchivedPlansSection.tsx`　已封存國考刪除標題帶日期
- `src/components/plan/PlanDashboardView.tsx`　現役國考封存與刪除標題帶日期
- `src/components/plan/PlanLifecycle.tsx`　過期國考刪除標題帶日期
- `src/components/quiz/ChapterQuizRunner.tsx`　防止舊進度覆寫、修結果連結及文案
- `src/components/quiz/PracticeSetup.tsx`　記住自選梯次並保留打亂偏好
- `src/components/shell/TitleBack.tsx`　沿用同一連結切換浮動位置
- `src/components/ui/overlays.tsx`　處理首尾焦點循環
- `src/data/mock-exam/115-1_OP.json`　同步修復後的四個選項
- `src/data/search-index-version.ts`　更新搜尋分片雜湊
- `src/lib/answer-return.ts`　等待寫入並限制刷新通知由有效掛載領取一次
- `src/lib/notebook.ts`　重做與開發預覽共用篩選判斷
- `src/lib/quiz-resume.ts`　比對本機快照版本
- `docs/specs/checklist.md`　記錄待審分支與程式提交短碼

## 交接

無待使用者決策。請 A 審查第 2、7 項的回程與本機快照保護，登入測試環境可再依上述步驟核對。題庫發布時需同步主站和考場站。
