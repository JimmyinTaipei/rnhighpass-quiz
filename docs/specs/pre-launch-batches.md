# 發布前批次（批次 3 起）

> 建立：2026-12-06 晚（批次 1、2 與 H-1～H-9 已上線，見 [launch-plan](../launch-plan.md) 第八節）
> 流程照 [agent-workflow](../agent-workflow.md)：整批做完才停下來審；回報放 `docs/specs/reports/`
> 12/20 前做完；做不完的移到發布後

## 批次 3：小修（hydrogen，medium）

worktree `../rnhighpass-quiz-h`，port 3400

### H-10　Dev mode 開啟時側欄放不下

12-06 審 H-9 截圖發現：1440×900、dev mode 開啟時，側欄最下方帳號區被擠出畫面、側欄出現捲軸

1. 側欄改成「上方導覽區可捲動、底部帳號區固定」（導覽區 `min-h-0 overflow-y-auto`，帳號區不捲）；dev mode 關閉時版面不變
2. 驗收：1440×900 與 1440×760 各一張（dev mode 開），帳號區都看得到；dev mode 關一張；淺深色各一

### H-11　登入狀態讀到之前不消耗登入提示

12-06 審 H-4：知識頁等靜態頁，`useViewer()` 讀 `/api/me` 之前 `loggedIn` 是 false；已登入的人如果這時答錯，會閃過登入提示並用掉一次額度

1. `ViewerProvider` 若已有「讀取完成」旗標就用它；沒有就加一個（`ready: boolean`，讀完 `/api/me` 才 true，失敗也 true）
2. `QuestionCard` 與 `ChapterQuizRunner` 的 H-4 提示：`ready` 之前不呼叫 `claimLoginHint`、不顯示
3. 驗收：`scripts/test-login-hints.ts` 補一條（未 ready 時不扣額度）；lint、tsc

### H-12　隱私頁補「存在這台裝置的資料」

隱私頁目前只寫了未登入的考試目標存在本機。實際存在瀏覽器 localStorage 的還有（`grep -rhoE '"[a-z_-]+:[a-z0-9:_-]*v[0-9]"' src` 可列全部）：

| 類別 | 鍵 | 用途 |
|---|---|---|
| 作答暫存 | `answers:outbox:v1` | 網路不穩時先存，之後補送 |
| 閱讀與最近測驗 | 閱讀位置、`quiz:last-chapter:v1`、`quiz:last-paper:v1`、`practice:last:v1` | 首頁「繼續」、繼續閱讀 |
| 搜尋 | `search:recent:v1`、`search:return:v2` | 最近搜尋、返回搜尋結果 |
| 設定 | `prefs:v1`（外觀、題目範圍等） | 偏好設定 |
| 提示 | `login_hints:v1`、`quiz:tip-dismissed:v1`、`home:first-visit-dismissed:v1`、`plan:ended-prompt:v1` | 提示出現次數與已讀 |
| 未登入的目標 | `guest-plan:v1`、`guest-school-plans:v1`、`guest-archived-national-plans:v1` | 已寫在隱私頁 |

1. 隱私頁加一段「存在這台裝置的資料」：用上表的「類別＋用途」寫成白話列點（不列鍵名），說明這些不會上傳、清除瀏覽器網站資料就會刪掉
2. 「刪除我的所有紀錄」若沒有清本機這些項目，在隱私頁寫清楚「本機資料請清除瀏覽器網站資料」；**不改刪除流程**
3. 列出的鍵若有上表沒列的，照實補進回報
4. 驗收：隱私頁電腦版截圖；lint、tsc

### H-13　目錄抽屜改用 Sheet（backlog P9）

1. 先確認章節頁、知識頁的目錄抽屜是否已經用 `Sheet`（B2 可能已換）；已換就只在回報寫「已完成」，不改程式
2. 沒換就換成 `Sheet`，Esc 關閉、焦點移入與還原、背景不捲動
3. 驗收：鍵盤操作說明＋截圖

### N8　更新紀錄頁（使用者 12-06：重要，併入批次 3）

讓學生看到網站一直在更新、新功能在哪裡

1. 新路由 `/changelog`「更新紀錄」，靜態頁（SSG，不查資料庫）
2. 資料放 `src/data/changelog.ts`：陣列 `{ date: "2026-12-06", items: [{ text, href? }] }`，新到舊；一個日期 3～8 條，用學生看得懂的話（不寫內部代號、版本號、技術名詞），有對應頁面就附連結
3. 先填 12-04～12-06 的內容：從 [launch-plan](../launch-plan.md) 第八節整理（例：「錯題和收藏分成『錯題管理』『收藏本』兩頁」「考試目標可以看到已封存的國考目標，也能刪除」「科目頁每章顯示歷年題數和近 5 年題數」「深色模式」「歷年考題瀏覽」）；只寫學生看得到的變化，內部修補（作答暫存、外部檢測）合併成一條「作答紀錄更穩定」
4. 入口：「我的」頁列表一列「更新紀錄」；首頁底部「隱私說明」旁邊加「更新紀錄」；不放側欄
5. `<title>`「更新紀錄｜多保命護理測驗」；`parentOf()` 返回到「我的」
6. 之後每次部署由 Opus 在 `changelog.ts` 補一筆（寫進 agent-workflow 第五節）
7. 驗收：電腦版淺深色截圖、手機 390 一張；lint、tsc、check-ui

### 批次 3 prompt

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js）的開發者。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/agent-workflow.md（全部）
2. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/pre-launch-batches.md 的「批次 3」
3. docs/ui-system.md
在 ../rnhighpass-quiz-h（git status --short 必須是空的），port 3400，依序做，每包從前一包的分支開：
1. git checkout -B h-10-sidebar-scroll main → H-10 → commit → report-H-10.md
2. git checkout -B h-11-viewer-ready h-10-sidebar-scroll → H-11 → commit → report-H-11.md
3. git checkout -B h-12-privacy-local h-11-viewer-ready → H-12 → commit → report-H-12.md
4. git checkout -B h-13-toc-sheet h-12-privacy-local → H-13 → commit → report-H-13.md
5. git checkout -B n8-changelog h-13-toc-sheet → N8 → commit → report-N8.md
回報放 docs/specs/reports/。做完寫 report-batch-3.md，停下來等審核，不要合併、不要部署。
只照規格做；遇到 agent-workflow 第三節第 3 點的情況就先停。
```

## 批次 4：全站檢測（hydrogen，medium；只記錄、不改程式）

批次 3 部署後跑。對象是正式站 `https://quiz.rnhighpass.com`（未登入）＋本機 dev server 的 `/dev/*` 預覽頁（登入後畫面）

### E-2　全站截圖巡檢

1. 路由清單：首頁、搜尋、知識庫首頁、3 篇知識頁（心衰竭、貧血、骨折）、科目、1 科、1 章（考點地圖）、章節測驗、歷年考題瀏覽、1 份考卷、疾病索引、比較表列表、1 張比較表、刷題、國考模擬、錯題管理、收藏本、考試目標、統計、問題回報、設定、隱私、我的；登入後的頁用 `/dev/*` 預覽
2. 每頁 × 淺／深色 × 1440／390，用 `scripts/shot.mjs` 批次拍（manifest 存 `docs/specs/reports/e2-manifest.json`）
3. 逐張看，記錄：跑版、文字被切、看不清楚（對比）、空白或錯誤頁、console 錯誤、同一個東西兩頁長不一樣（違反 launch-plan 第六節原則 2）
4. 回報 `report-E-2-<日期>.md`：一個問題一列（頁面、寬度、淺深、截圖檔名、問題、嚴重度 高／中／低）

### E-3　連結與效能

1. `node scripts/check-links.mjs`（照它的說明跑），列出壞連結
2. Lighthouse（Chrome headless，行動版設定）：首頁、心衰竭知識頁、1 章考點地圖、章節測驗頁；記 Performance、Accessibility、Best Practices、SEO 分數與前 3 個建議（SEO 會因 noindex 扣分，註明即可）
3. 回報 `report-E-3-<日期>.md`

### 批次 4 prompt

```
你是 rnhighpass-quiz（護理國考測驗網站）的檢測員，這次只記錄問題、不改程式、不 commit 程式碼。
先讀 /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/agent-workflow.md（全部）與 docs/specs/pre-launch-batches.md 的「批次 4」。
在 ../rnhighpass-quiz-h（git status --short 必須是空的），git checkout -B e-2-sweep main，port 3400（只為了 /dev/* 預覽頁）。
依序做 E-2、E-3；截圖與回報放 docs/specs/reports/，只 commit 回報、manifest 與截圖。
做完停下來等審核。
```

## 之後（發布後）

個人筆記、AI 自備金鑰、螢光筆、留言的規劃見 [personal-notes-plan](personal-notes-plan.md)。批次 4 檢測出來的問題由 Opus 分類成批次 5（修錯）
