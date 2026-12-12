# 36-3 未登入範圍盤點

2026-12-12，基準為 `main` 的 `09ec8cb9` 加上 33b-1 詳解修正。以正式環境的路由和元件判斷為準，並在本機抽查未登入路由。下表末欄為 repo 相對路徑及行號

## 現行規則

- 未登入可以閱讀公開內容與試答。作答歷史、錯題、統計、收藏、個人目標和站內回報等帳號資料需登入才能儲存或查看
- 模擬考是例外。主站可在本機保存訪客進度與成績，符合條件可在登入後承接。獨立考場用模擬登入，進度仍留在瀏覽器
- 外觀、範圍、站內閱讀與搜尋等裝置狀態已可在本機保存。PDF 下載或列印走瀏覽器功能，Google 表單走站外
- 規則要求登出時清除 AI 金鑰。本版 AI 金鑰仍在個人筆記規格，設定及登出程式未找到金鑰欄位、鍵名或清除流程。見 `docs/specs/personal-notes-plan.md:150`、`src/lib/logout-cleanup.ts:19`

## 逐頁與逐功能現況

表中「回首頁登入」會到 `/?next=…`，在首頁看到登入說明及 Google 登入。登入成功後用站內回跳位置。Google 登入失敗回首頁顯示提示。大部分路徑由 proxy 先導向，再由個別頁面驗身分。見 `src/lib/routes.ts:5`、`src/lib/routes.ts:68`、`src/proxy.ts:231`、`src/lib/auth.ts:15`、`src/app/(site)/page.tsx:159`、`src/app/(site)/auth/callback/route.ts:25`

### 首頁、閱讀與搜尋

| 頁面／功能 | 未登入看得到、能做什麼 | 操作結果 | 程式位置 |
| --- | --- | --- | --- |
| `/` 首頁與導覽 | 開始讀書、快速入口、本機繼續閱讀／上次入口；首次到訪可選國考、學校考試或先逛逛 | 公開入口直接開。首次選目標顯示登入卡，選先逛逛或關閉會記住選擇。個人目標與統計內容不出現 | `src/app/(site)/page.tsx:175`、`src/components/home/HomeTodayCard.tsx:118`、`src/components/home/HomeQuickLinks.tsx:19`、`src/components/home/FirstVisitCard.tsx:83` |
| `/learn` 學習入口 | 知識庫、科目、歷年考題、疾病索引、比較表等入口 | 開公開頁；舊搜尋參數轉至 `/search` | `src/app/(site)/learn/page.tsx:48` |
| `/learn/system/[id]`、`/learn/type/[type]`、`/learn/peds` | 知識分類與文章列表，可選適用的系統、兒科或檢驗分類 | 切換分類、開文章，無帳號寫入 | `src/app/(site)/learn/(browse)/system/[id]/page.tsx:137`、`src/app/(site)/learn/(browse)/type/[type]/page.tsx:44`、`src/app/(site)/learn/(browse)/peds/page.tsx:27` |
| `/learn/[slug]` 知識文章 | 目錄、折疊段落、比較表、相關知識、考頻與附帶題卡 | 可展開、跳段、開比較表、試答。上次開啟的帳號記錄靜默略過。「練相關考題」回首頁登入，來源梯次可隨網址帶入 | `src/app/(site)/learn/[slug]/page.tsx:34`、`src/components/learn/ArticleView.tsx:213`、`src/components/learn/ArticleView.tsx:279`、`src/components/learn/TrackVisit.tsx:7`、`src/components/learn/ExamPresenceHeader.tsx:53`、`src/app/(site)/learn/[slug]/quiz/page.tsx:41` |
| `/k/[slug]` 知識面板 | 從站內開面板，可閱讀、關閉或開完整頁 | 直接進網址時轉完整知識頁，可帶段落錨點 | `src/app/(site)/@panel/(.)k/[slug]/page.tsx:19`、`src/app/(site)/k/[slug]/page.tsx:23` |
| `/subjects`、`/subjects/[subjectId]` | 看科目、章節、歷年題數、本機閱讀入口；無帳號作答進度 | 可開章節或繼續閱讀。「刷題」進 `/quiz?subject=…` 後回首頁登入 | `src/app/(site)/subjects/page.tsx:16`、`src/app/(site)/subjects/[subjectId]/page.tsx:32`、`src/components/subjects/ChapterGrid.tsx:47`、`src/components/subjects/ProgressMeter.tsx:29` |
| `/chapters/[chapterId]` 章節 | 考點／題目切換、展開／收合、近年範圍、單題答案／直接顯示答案、相關知識／比較表／其他章節 | 可試答並當場對答，可匯出本章公開題。站內返回可恢復題卡、展開段落和捲動位置。「開始測驗」及考點的練習連結回首頁登入 | `src/app/(site)/chapters/[chapterId]/page.tsx:149`、`src/app/(site)/chapters/[chapterId]/page.tsx:195`、`src/app/(site)/chapters/[chapterId]/page.tsx:224`、`src/components/reading/ChapterActions.tsx:66`、`src/components/reading/ChapterMap.tsx:82` |
| `/exams` 歷年考題總覽 | 梯次、科目、卷別與題數，無個人完成比例 | 可選卷進公開瀏覽頁 | `src/app/(site)/exams/page.tsx:30`、`src/app/(site)/exams/page.tsx:70` |
| `/exams/[paper]/[group]` 考卷 | 題號方格、題目分頁、答案開關、題卡、整卷模擬與「只做還沒做的題」 | 可跳題、試答、看詳解，「整卷模擬」進訪客模擬考。「只做還沒做的題」回首頁登入。無歷史對錯上色或完成題數 | `src/app/(site)/exams/[paper]/[group]/page.tsx:83`、`src/app/(site)/exams/[paper]/[group]/page.tsx:112`、`src/app/(site)/exams/[paper]/[group]/page.tsx:145` |
| `/diseases`、`/diseases/[tag]` 疾病索引 | 預設病名、標籤選單、相關知識、範圍、題號、題目分頁與答案開關 | 可換疾病、試答與看解析，返回可還原。無歷史對錯上色。「前往刷題」由頁面驗身分後回首頁登入 | `src/app/(site)/diseases/page.tsx:8`、`src/app/(site)/diseases/layout.tsx:1`、`src/app/(site)/diseases/[tag]/page.tsx:82`、`src/app/(site)/diseases/[tag]/page.tsx:103`、`src/app/(site)/diseases/[tag]/page.tsx:167`、`src/app/(site)/diseases/[tag]/quiz/page.tsx:37` |
| `/search` 搜尋 | 題號／文字搜尋、科目與內容類別篩選、展開結果與顯示更多 | 可預覽及試答題目，開文章、比較表或原章節。近期搜尋可重用、清除，返回狀態在分頁保留 | `src/app/(site)/search/page.tsx:21`、`src/components/search/SearchApp.tsx:69`、`src/components/search/SearchApp.tsx:227`、`src/components/search/SearchApp.tsx:419`、`src/components/search/SearchApp.tsx:662`、`src/components/search/SearchApp.tsx:842` |
| `/tables`、`/tables/[tableId]`、`/tables/knowledge/[tableId]` | 比較表的科目列表、完整表、來源章節、知識表或比較表彈窗 | 可換科目、開表、部分頁面可匯出。合併表的舊路徑轉正式表頁。彈窗按需讀公開 API，完整頁可開回報 | `src/app/(site)/tables/page.tsx:25`、`src/app/(site)/tables/page.tsx:85`、`src/app/(site)/tables/[tableId]/page.tsx:78`、`src/app/(site)/tables/knowledge/[tableId]/page.tsx:37`、`src/components/tables/TableModalLink.tsx:31`、`src/app/(site)/api/tables/[tableId]/route.ts:25` |
| `/print/questions`、`/print/tables`、`/print/tables/[tableId]` | 章節／公開題號清單、科目或單張表的列印版 | 可列印或存 PDF。錯題／收藏來源回首頁登入，題單由伺服器依帳號計算 | `src/app/(print)/print/questions/page.tsx:41`、`src/app/(print)/print/questions/page.tsx:53`、`src/app/(print)/print/questions/page.tsx:82`、`src/app/(print)/print/tables/page.tsx:11`、`src/app/(print)/print/tables/[tableId]/page.tsx:9`、`src/components/print/PrintToolbar.tsx:1` |
| 公開題卡試答、看詳解 | 可點選答案、看即時結果和詳解。章節與考卷類卡另外可偷看單題答案，直接顯示答案時選項鎖住 | 等 viewer 時暫鎖選項，超過 3 秒顯示確認提示。訪客選答不寫帳號或補送佇列；答錯可能顯示有限次登入提示。章節與疾病另外有同分頁返回狀態 | `src/components/quiz/QuestionCard.tsx:184`、`src/components/quiz/QuestionCard.tsx:197`、`src/components/quiz/QuestionCard.tsx:275`、`src/components/quiz/QuestionCard.tsx:505`、`src/lib/login-hints.ts:70`、`src/lib/use-restore-on-back.ts:64` |
| 題目／知識文章／段落／表格收藏 | 看得到星號。身分待確認時停用 | 按星號顯示「登入後才能收藏」，約 2.5 秒消失。無跳轉、無收藏寫入；收藏本另有登入門檻 | `src/components/favorites/FavoriteButton.tsx:23`、`src/components/favorites/FavoriteButton.tsx:32`、`src/components/favorites/FavoriteButton.tsx:65`、`src/lib/actions.ts:602`、`src/lib/actions.ts:675`、`src/lib/actions.ts:706` |
| 題目／文章／比較表回報 | 看得到回報旗標，按了開視窗 | 身分確認後顯示登入才能站內回報的說明及站外 Google 表單連結。站外回報不寫本站、也不進我的回報 | `src/components/quiz/QuestionCard.tsx:322`、`src/components/learn/ArticleView.tsx:213`、`src/app/(site)/tables/[tableId]/page.tsx:87`、`src/components/report/ReportButton.tsx:70`、`src/components/report/ReportForm.tsx:56` |

### 刷題、個人紀錄與設定

| 頁面／功能 | 未登入看得到、能做什麼 | 操作結果 | 程式位置 |
| --- | --- | --- | --- |
| `/quiz`、`/quiz/[subjectId]`、`/quiz/[subjectId]/run` | 導覽有「刷題」，一般出題設定及作答介面進不去，包含全題庫 | 回首頁登入，正式 proxy 保存原 URL 和參數。舊科目頁登入後轉 `/quiz?subject=…` | `src/lib/routes.ts:6`、`src/app/(site)/quiz/page.tsx:21`、`src/app/(site)/quiz/[subjectId]/page.tsx:8`、`src/app/(site)/quiz/[subjectId]/run/page.tsx:24` |
| `/chapters/[chapterId]/quiz`、`/diseases/[tag]/quiz`、`/learn/[slug]/quiz` | 可看到來源頁的測驗按鈕，整輪測驗的範圍、設定、跳題、交卷與結果進不去 | 回首頁登入，來源頁的逐題試答仍可用 | `src/app/(site)/chapters/[chapterId]/quiz/page.tsx:67`、`src/app/(site)/diseases/[tag]/quiz/page.tsx:37`、`src/app/(site)/learn/[slug]/quiz/page.tsx:41` |
| `/quiz/paper/[paper]/[group]`、`/quiz/review` | 未做題練習、重做錯題／收藏、今日到期複習都讀個人資料 | 進頁即回首頁登入。一般 runner 的訪客提示／判分已有分支，正式頁面入口仍先攔；錯因與不確定標記在 runner 另有登入判斷 | `src/app/(site)/quiz/paper/[paper]/[group]/page.tsx:53`、`src/app/(site)/quiz/review/page.tsx:45`、`src/app/(site)/quiz/review/page.tsx:110`、`src/components/quiz/ChapterQuizRunner.tsx:207`、`src/components/quiz/ChapterQuizRunner.tsx:877` |
| `/mistakes`、`/favorites`、`/stats` | 個人入口可到，清單、分頁、篩選、PDF、錯因、圖表與個人趨勢進不去 | 回首頁登入。舊 `/mistakes?tab=favorites\|knowledge\|tables` 先轉收藏本再驗身分 | `src/app/(site)/mistakes/page.tsx:35`、`src/app/(site)/mistakes/page.tsx:59`、`src/app/(site)/favorites/page.tsx:64`、`src/app/(site)/stats/page.tsx:26`、`src/proxy.ts:221` |
| `/plan`、`/plan/new` | 可看登入說明，沒有目標列表或編輯表單 | 在原頁顯示 Google 登入按鈕。登入後回相應入口，有效 `kind=national\|school` 可保留 | `src/app/(site)/plan/page.tsx:267`、`src/app/(site)/plan/new/page.tsx:22`、`src/components/plan/PlanLoginRequired.tsx:16`、`src/lib/plan-actions.ts:46`、`src/lib/plan-actions.ts:466` |
| `/me` 我的 | 顯示未登入、Google 登入、學習紀錄及協助入口 | 個人紀錄依各頁門檻處理。登出、刪除帳號學習資料與管理入口不對訪客顯示 | `src/app/(site)/me/page.tsx:48`、`src/app/(site)/me/page.tsx:109`、`src/app/(site)/me/page.tsx:142` |
| `/settings` 設定 | 全域題目範圍、外觀、整體作答進度開關及支援連結 | 可改，偏好留這台瀏覽器。外觀與範圍同步 cookie。訪客沒有個人進度，切開關也不會顯示進度 | `src/app/(site)/settings/page.tsx:18`、`src/components/settings/OverallProgressSetting.tsx:14`、`src/lib/preferences.ts:128`、`src/components/subjects/ProgressMeter.tsx:29` |
| `/report` 回報中心 | 看回報說明及 Google 表單連結 | 可開站外表單。站內填寫／送出、我的回報、更新進度及撤回均需登入 | `src/app/(site)/report/page.tsx:15`、`src/app/(site)/report/page.tsx:43`、`src/components/report/ReportForm.tsx:56`、`src/lib/actions.ts:762`、`src/lib/actions.ts:831` |
| `/guide`、`/guide/home-screen`、`/support`、`/privacy`、`/changelog` | 使用說明、裝置安裝教學、贊助與聯絡、隱私、更新紀錄 | 可切裝置分頁、開站內與站外連結。安裝、郵件及外部服務由瀏覽器或外部工具處理 | `src/app/(site)/guide/page.tsx:43`、`src/app/(site)/guide/home-screen/page.tsx:326`、`src/app/(site)/support/page.tsx:72`、`src/app/(site)/privacy/page.tsx:14`、`src/app/(site)/changelog/page.tsx:16` |
| `/admin/analytics`、`/admin/reports`、`/admin/ui`、`/dev/*` | 管理、編輯、站內統計及開發預覽不提供訪客使用 | 管理頁未啟用管理者 dev mode 時進 404 畫面。正式環境的 `/dev/*` 直接 404 | `src/app/(site)/admin/analytics/page.tsx:33`、`src/app/(site)/admin/reports/page.tsx:13`、`src/app/(site)/admin/ui/page.tsx:15`、`src/proxy.ts:91` |

### 模擬考與登出

| 頁面／功能 | 未登入看得到、能做什麼 | 操作結果 | 程式位置 |
| --- | --- | --- | --- |
| 主站 `/mock-exam`、`/mock-exam/select` | 國考模擬選卷、梯次與科目 | 直接進選卷頁。選科後進開考確認，首次提示可選「先不登入，直接開始」或用 Google 登入 | `src/app/(exam)/mock-exam/page.tsx:6`、`src/app/(exam)/mock-exam/(browse)/select/page.tsx:59`、`src/components/mock-exam/GuestLoginPrompt.tsx:56`、`src/components/mock-exam/MockExamSession.tsx:1442` |
| 主站 `/mock-exam/[paper]/[group]` 作答 | 可開始、續考、改答、清答案、劃記、跳題、看答案卡、交卷或提早結束 | 作答和計時在本機，存訪客範圍。逾時交卷；瀏覽器無法寫入時有提示 | `src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx:49`、`src/components/mock-exam/MockExamSession.tsx:314`、`src/components/mock-exam/MockExamSession.tsx:674`、`src/components/mock-exam/MockExamSession.tsx:775`、`src/components/mock-exam/MockExamSession.tsx:991` |
| 主站模擬成績與承接 | 可按開考時選擇的成績顯示模式看本卷結果，可返回選卷或重新作答 | 成績在本機。用成績頁登入按鈕可承接同卷 24 小時內的已交卷記錄，需核對 30 分鐘內的登入意圖與同一份存檔。無相符意圖但有可承接記錄時會詢問，既有帳號存檔優先。有作答的未入帳結果按外框「回首頁」可選是否保留 | `src/components/mock-exam/ResultView.tsx:83`、`src/components/mock-exam/ResultView.tsx:243`、`src/components/mock-exam/MockExamSession.tsx:719`、`src/components/mock-exam/MockExamSession.tsx:933`、`src/lib/mock-exam/session.ts:55`、`src/lib/mock-exam/session.ts:400`、`src/components/mock-exam/HomeLink.tsx:28` |
| 獨立考場 `/mock-exam`、選卷與整卷 | 先看模擬身分證登入。通過後可選卷、模擬考與看結果 | 只驗格式，分頁記通過旗標。直接進選卷／考卷會由 client gate 帶回模擬登入。進度存在瀏覽器，無主站帳號入帳 | `src/app/(exam)/mock-exam/page.tsx:6`、`src/components/mock-exam/LoginScreen.tsx:32`、`src/components/mock-exam/LoginGate.tsx:10`、`src/lib/mock-exam/login.ts:4`、`src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx:51` |
| 登出及本機狀態 | 訪客沒有登出按鈕。由登入切成訪客時，成功登出會清最近測驗、閱讀位置、近期搜尋、刷題設定與搜尋返回狀態 | 裝置偏好仍在。可另勾清此帳號在本機的待補作答及模擬考存檔。未找到 AI 金鑰或其清除操作 | `src/components/ui/LogoutButton.tsx:43`、`src/components/ui/LogoutButton.tsx:158`、`src/lib/logout-cleanup.ts:19`、`src/lib/logout-cleanup.ts:32` |

共用身分請求 `/api/me` 對訪客回未登入與空的個人摘要，沒有目標表查詢。公開題卡的暫時判分與帳號寫入分開，作答與標記 actions 另驗預期帳號，收藏與回報 actions 另驗登入。見 `src/app/(site)/api/me/route.ts:16`、`src/lib/actions.ts:104`、`src/lib/actions.ts:191`、`src/lib/actions.ts:611`、`src/lib/actions.ts:762`

## 可以放寬的地方

下列是待決定的選項。用量以 3,000 名訪客、每人各做一次所列操作估算，0 指新增 Supabase 個人資料表讀／寫，另列會增加的網站請求、本機操作或站外使用。公開資料回應、身分探測、重試與快取命中率未實測

| 可放寬項目 | 好處 | 風險／取捨 | 3,000 人的用量影響 | 涉及檔案 |
| --- | --- | --- | --- | --- |
| 開放章節、疾病及知識頁的「全部題」臨時測驗 | 不必逐張找題，可體驗既有逐題／交卷流程 | 離開遺失整輪，須在開考前說清楚；需隔離未做過、錯題、收藏池及共用 runner 的保存路徑 | 0 讀／0 寫。每人開一次約多 3,000 次頁面導航與公開題目載入，交卷在瀏覽器 | `src/lib/routes.ts`、三個來源的 `quiz/page.tsx`、`src/components/quiz/ChapterQuizRunner.tsx` |
| 開放刷題設定及全部題庫的臨時試答，保留個人題池登入 | 訪客可先依科別、題量和梯次組題 | 「沒做過」「曾答錯」及個人化回饋仍需引導；公開大量題目的流量與行動裝置載入時間會增加 | 0 讀／0 寫。每人開設定再開始一次約 6,000 次頁面導航；另有靜態資產載入 | `src/lib/routes.ts`、`src/app/(site)/quiz/page.tsx`、`src/app/(site)/quiz/[subjectId]/run/page.tsx`、`src/components/quiz/PracticeSetup.tsx`、`src/components/quiz/ChapterQuizRunner.tsx` |
| 讓臨時練習可標「不確定」與錯因，限當輪 | 可體驗整理錯因和回顧，不必為試用登入 | 分頁關閉即失效，需區分當輪標記和同步。避免把標記送到個人 RPC | 0 讀／0 寫。每人 20 題皆標記時，最多 60,000 次瀏覽器內狀態更新 | `src/components/quiz/ChapterQuizRunner.tsx`、`src/components/quiz/QuestionCard.tsx`、`src/lib/actions.ts`（核對寫入邊界） |
| 開放不入帳的目標表單預覽 | 可以先理解兩種考試目標的欄位與排程 | 預覽關閉即清，欄位存檔及個人規劃連結仍要登入 | 0 讀／0 寫。每人開一次約 3,000 次預覽導航；試算可在瀏覽器 | `src/app/(site)/plan/page.tsx`、`src/app/(site)/plan/new/page.tsx`、`src/components/plan/PlanLoginRequired.tsx`、`src/components/plan/NationalPlanForm.tsx`、`src/components/plan/SchoolPlanForm.tsx` |
| 讓公開考卷匯出入口直接帶出該卷題單 | 可離線閱讀或練習，同一場考試能一次列印 | 公開 PDF 的下載流量與大量列印成本增加，應沿用公開內容讀取及題數限制 | 0 讀／0 寫。每人匯出一卷約 3,000 次列印頁請求及等量本機列印操作 | `src/app/(site)/exams/[paper]/[group]/page.tsx`、`src/app/(print)/print/questions/page.tsx`、`src/components/print/PrintToolbar.tsx` |
| 從訪客回報入口帶公開題號／表格定位到站外表單 | 降低重打題號的負擔，站內依舊不用替訪客存回報 | 只可帶公開識別值，避免把自填內容或個人參數帶到站外。需確認表單是否支援對應欄位 | 0 讀／0 寫。每人開啟一次，最多 3,000 次 Google 表單開啟，送出量視使用率 | `src/components/report/ReportButton.tsx`、`src/components/report/ReportForm.tsx`、`src/lib/report-fields.ts` |

## 現在不一致或有漏洞的地方

1. **刷題說明比正式路由寬。** 網站說明把「刷題」與章節「開始測驗」列為訪客可使用，也描述訪客可以在刷題設定看到受限題池提示。實際 `/quiz` 整頁先導回首頁，章節、疾病和知識的測驗頁也都先驗身分。公開題卡可試答。見 `docs/網站/基本運作/未登入能做什麼.md:34`、`docs/網站/基本運作/未登入能做什麼.md:70`、`src/lib/routes.ts:5`、`src/app/(site)/diseases/[tag]/quiz/page.tsx:37`
2. **入口提示不一致。** 同樣是登入門檻，測驗、收藏本與統計回首頁，目標原地給登入按鈕，收藏只短暫顯示文字，回報視窗的訪客提示提供外部表單、沒有直接登入按鈕。歷年考卷把「整卷模擬」和「只做還沒做的題」並列，訪客點了才知道後者需登入。見 `src/app/(site)/exams/[paper]/[group]/page.tsx:117`、`src/components/favorites/FavoriteButton.tsx:23`、`src/components/report/ReportForm.tsx:56`、`src/components/plan/PlanLoginRequired.tsx:16`
3. **部分動作無可見回饋。** 訪客切換「整體作答進度」會保存偏好，沒有個人進度可顯示。身分確認期間星號停用但未說明原因。公開題卡答錯達提示上限後只顯示對錯／詳解，未顯示本次結果不入帳的狀態。知識頁的帳號最後到訪有意靜默略過。見 `src/components/settings/OverallProgressSetting.tsx:14`、`src/components/subjects/ProgressMeter.tsx:29`、`src/components/favorites/FavoriteButton.tsx:65`、`src/components/quiz/QuestionCard.tsx:287`、`src/lib/login-hints.ts:70`、`src/components/learn/TrackVisit.tsx:9`
4. **返回狀態沒有按帳號區分。** 章節／疾病的返回快照以網址為鍵，可含最近五個頁面的選答；登出及跨分頁換帳號清理僅列搜尋返回鍵，未包含 `reading:back-views:v1`。在同一分頁歷史返回時可能看到切換前的畫面狀態，未實測此跨帳號情境。見 `src/lib/use-restore-on-back.ts:19`、`src/lib/use-restore-on-back.ts:64`、`src/lib/logout-cleanup.ts:32`、`src/lib/logout-cleanup.ts:96`
5. **回跳參數有兩層不同處理。** Proxy 保存整條原始查詢字串，個別頁面 fallback 自行組裝；例如刷題 run 的 `requireUser` 回科目入口、`/plan/new` 訪客只保留合法 `kind`。同一操作可能在登入後要重選參數。見 `src/proxy.ts:233`、`src/app/(site)/quiz/[subjectId]/run/page.tsx:24`、`src/app/(site)/plan/new/page.tsx:22`
6. **AI 金鑰登出要求目前只存在規格。** 沒有金鑰設定畫面或已知儲存鍵可驗收。AI 功能實作時，金鑰儲存、登出清除及跨分頁換帳號須一起核對。見 `docs/specs/personal-notes-plan.md:150`、`src/app/(site)/settings/page.tsx:18`、`src/lib/logout-cleanup.ts:19`

以上項目留待使用者決定。此次盤點未修改登入、訪客權限或資料寫入
