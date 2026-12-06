# A-5 回報：「我的題本」拆成「錯題管理」與「收藏本」

> 分支：`a-5-favorites`（自 `main` `2bac8b4` 開出，工作目錄 `../rnhighpass-quiz-d`）｜日期：2026-12-06
> 純畫面與路由拆分：不寫 migration、不改資料庫、`supabase-usage-audit --strict` 0 新增查詢

## 一、改了哪些檔

- `src/lib/spaced-review.ts`：`reviewSchedule()` 移除 `favoriteIds` 參數，排程只計算 `wrongCount > 0` 的錯題（連續答對 5 次畢業後不再排入）。
- `src/lib/notebook-data.ts`：`loadReviewSchedule()` 改只讀 `getAnswerData()`（不再多查 `getFavorites()`）；`loadNotebookIndex("mistakes")` 略過 `getFavorites()`；更新註解。
- `src/lib/notebook.ts`：更新檔案頂端註解名稱為「錯題管理／收藏本」。
- `src/lib/routes.ts`：`isProtectedPath()` 加入 `/favorites`；新增純函式 `legacyMistakesRedirect()` 將 `/mistakes?tab=favorites|knowledge|tables` 轉成 `/favorites?tab=…`（保留 `subject` 參數）。
- `src/proxy.ts`：在登入攔截前先執行 `legacyMistakesRedirect()`（並保留剛刷新的 session cookie），讓未登入與已登入的舊分頁連結都能直接轉向 `/favorites?tab=…`。
- `src/lib/nav-items.ts`：「刷題」最下方改名為「錯題管理」（`/mistakes`，手機三格分段同步變成「刷題／國考模擬／錯題管理」）；「我的」在「考試目標」下方新增「收藏本」（`/favorites`，圖示 `Star`）；`parentOf()` 補上 `/favorites` →「我的」、`/quiz/review` 改回「錯題管理」。
- `src/app/(site)/mistakes/page.tsx`：標題與 `<title>` 改為「錯題管理」；移除分頁與三張收藏表查詢，只留錯題清單（科目篩選、先讀這幾篇、匯出 PDF、重做錯題）＋「今天該複習」（文案改為「錯題依記憶間隔排程」）；保留 `legacyMistakesRedirect()` 作為 Server Component 層保底轉址。
- `src/app/(site)/favorites/page.tsx`（新增）：新路由「收藏本」，分頁「題目／知識頁／表格」，「題目」分頁保留科目篩選、匯出 PDF 與「重做本科收藏題」（沿用 `/quiz/review?source=favorites`），不放「今天該複習」；因屬「我的」子頁，手機版保留可見 `<h1>`。
- `src/app/(site)/me/page.tsx`：「學習紀錄」於「考試目標」下方新增「收藏本」列（`Star`、`bg-favorite`），「我的題本」改為「錯題管理」，更新同步說明文字。
- `src/app/(site)/quiz/page.tsx`：「錯題重做」入口卡副標「題本」改為「錯題管理」。
- `src/app/(site)/quiz/review/page.tsx`：依 `source` 分流返回連結與按鈕文字（`favorites` 回 `/favorites`「回收藏本」，`mistakes` 回 `/mistakes`「回錯題管理」）；改為動態 `generateMetadata`（今日複習／重做收藏題／重做錯題）；今日複習空狀態文案改為「錯題會依記憶間隔自動排進來。」。
- `src/app/(print)/print/questions/page.tsx`：依 `source` 分流列印標題（「錯題管理」／「收藏本」）與空狀態返回按鈕（`favorites` 回 `/favorites`，其餘回 `/mistakes`）。
- `src/app/(site)/page.tsx`：首頁 hero 說明「我的題本」改為「錯題管理」，未登入導回提示補上「錯題管理與收藏本」。
- `src/app/(exam)/mock-exam/(browse)/select/page.tsx`：主站模擬考說明「自動收進題本」改為「自動收進錯題管理」。
- `src/components/quiz/ChapterQuizRunner.tsx`：預設返回標籤改為「回錯題管理複習」，離開確認勾選文字改為「答錯的會收進錯題管理」。
- `src/components/dashboard/Dashboard.tsx`：統計頁三處連結文案由「我的題本」改為「錯題管理」，各科錯題連結簡化為 `/mistakes?subject=…`。
- `src/components/dashboard/HomeReviewCard.tsx`：首頁今日複習卡副標與註解由「錯題與收藏依記憶間隔排程」改為「錯題依記憶間隔排程」。
- `src/components/notebook/NotebookList.tsx`：收藏模式重做按鈕文字改為「重做本科收藏題」。
- `src/components/notebook/KnowledgeFavoriteList.tsx`、`src/components/subjects/SubjectPicker.tsx`、`src/components/report/MyReportList.tsx`：更新註解中的舊名「我的題本」。
- `src/lib/answer-outbox.ts`：`ANSWER_SAVE_STATUS_COPY.saved` 改為「作答已記錄，答錯的題目已收進錯題管理。」。
- `src/app/(site)/dev/mistakes/page.tsx`：開發預覽頁改為新版「錯題管理」（無分頁、更新標題與今日複習副標）。
- `src/app/(site)/dev/favorites/page.tsx`（新增）：開發預覽頁 `/dev/favorites`（僅 `NODE_ENV === "development"` 可用，支援 `?tab=questions|knowledge|tables`，全用靜態資料、不查個人資料表），供淺／深色截圖驗收。
- `scripts/test-spaced-review.ts`（新增）：單元測試覆蓋間隔複習 5 次畢業、收藏不排入複習、舊網址三種轉址、`/favorites` 登入保護與 `nav-items` 結構。
- `scripts/lib/auth-redirects.test.mjs`：受保護路徑測試改測 `/favorites?tab=tables`，並新增舊版 `/mistakes?tab=favorites|knowledge|tables` 轉址與保留 cookie 測試。
- `scripts/check-links.mjs`：`SEED_PATHS` 加入 `/favorites`。

## 二、站內連到 `/mistakes` 逐一判斷清單

全站 `grep -rn "/mistakes" src` 共 10 個位置（含 1 處拆成依 `source` 分流、2 處並存新增 `/favorites`）：

| # | 檔案與位置 | 原連結／用途 | 判斷去向 | 理由 |
|---|---|---|---|---|
| 1 | `src/lib/nav-items.ts:68` | 側欄「刷題」底下的「我的題本」 | 保留 `/mistakes`（改名「錯題管理」）；於「我的」另加 `/favorites`（收藏本） | 依規格第 1、2 點拆分導覽位置與手機三格分段切換 |
| 2 | `src/lib/nav-items.ts:150` | `parentOf("/quiz/review")` 無站內上一頁時的返回鍵 | 保留 `/mistakes`（改名「錯題管理」） | `/quiz/review` 不含 query 於 pathname 判斷中，作為預設返回；實際從 `/favorites` 點進時 `useBackLink` 優先 `history.back()` 回收藏本 |
| 3 | `src/lib/routes.ts:7` | `isProtectedPath` 登入保護清單 | 保留 `/mistakes`，另新增 `/favorites` | 兩頁皆含個人資料、均需登入 |
| 4 | `src/app/(site)/mistakes/page.tsx` | 頁面本身與科目篩選連結 | 保留 `/mistakes`（科目連結 `/mistakes?subject=…`）；`?tab=favorites\|knowledge\|tables` 轉址 `/favorites?tab=…` | 錯題專屬頁，舊收藏分頁轉往收藏本 |
| 5 | `src/app/(site)/me/page.tsx:49` | 「我的 › 學習紀錄」清單列 | 保留 `/mistakes`（改名「錯題管理」），並於「考試目標」下新增 `/favorites`（收藏本） | 依規格第 5、6 點，手機「我的」頁籤需同時提供兩者入口 |
| 6 | `src/app/(site)/quiz/page.tsx:35` | 刷題頁頂端「錯題重做」入口卡 | 保留 `/mistakes` | 此卡明確只顯示目前錯題數與錯題重做入口 |
| 7 | `src/app/(site)/quiz/review/page.tsx:40, 52` | 重做頁返回與空狀態按鈕 | **分流**：`source === "favorites"` 連 `/favorites`（含 `?tab=questions&subject=…`），`source === "mistakes"` 連 `/mistakes`（含 `?subject=…`） | 重做收藏題完成或無題時應回到收藏本，不應誤導回錯題管理 |
| 8 | `src/app/(print)/print/questions/page.tsx:138` | 列印頁無題可匯出時的返回按鈕 | **分流**：`source === "favorites"` 連 `/favorites`（回收藏本），其餘連 `/mistakes`（回錯題管理） | 匯出收藏題失敗或空清單時應回收藏本 |
| 9 | `src/components/quiz/ChapterQuizRunner.tsx:118, 147` | 做題元件預設 `reviewHref` | 保留 `/mistakes`（預設標籤改「回錯題管理複習」） | 一般章節／刷題答錯皆收進錯題管理；重做收藏題已由 `/quiz/review` 顯式傳入 `/favorites` |
| 10 | `src/components/dashboard/Dashboard.tsx:101, 224, 242` | 統計頁「目前錯題」卡、各科錯題長條、「重做」鈕 | 全部保留 `/mistakes`（各科連結改 `/mistakes?subject=…`，拿掉多餘 `tab=mistakes`） | 三處均專指錯題統計與錯題重做 |
| 11 | `src/app/(site)/dev/mistakes/page.tsx` | 開發預覽頁 | 保留 `/dev/mistakes` 預覽錯題管理，另增 `/dev/favorites` 預覽收藏本 | 對應兩頁正式畫面，供無登入本機截圖與深淺色檢查 |

另確認 `grep -rn "我的題本" src`：**0 處介面文案殘留**（僅 `src/proxy.ts` 與 `src/lib/routes.ts` 兩行程式註解說明「舊版『我的題本』轉址」）。

## 三、驗收逐項結果

### 1. 單元測試（畢業規則、收藏不排入複習、舊網址轉址、導覽結構）

- `node --experimental-strip-types scripts/test-spaced-review.ts` → **全部通過**
  - 錯題連續答對 5 次（`streak >= 5`）計入 `graduated`、不再出現在 `due` 與 `upcoming`
  - 收藏未做過或未答錯題目時（`reviewSchedule` 只收 `states` 且濾掉 `wrongCount <= 0`），「今天該複習」數量不變（不會多 1）
  - `legacyMistakesRedirect` 覆蓋 `favorites`（含帶 `subject`）、`knowledge`、`tables` 與非轉址案例
  - `NAV_SECTIONS`、`segmentsFor`（手機「刷題／國考模擬／錯題管理」三格）、`parentOf`、`titleOf`、`activeItemHref` 全過
- `node --test scripts/lib/auth-redirects.test.mjs` → **8/8 通過**（含未登入／已登入三種舊分頁轉址＋保留刷新 cookie，以及 `/favorites?tab=tables` 登入導回）
- `node --experimental-strip-types scripts/test-login-hints.ts` → **通過**
- `node --experimental-strip-types scripts/test-answer-outbox.ts` → **15/15 通過**

### 2. 本機實測舊網址三種轉址（`pnpm dev -p 3200`＋`curl -sI`）

| 請求網址 | HTTP 狀態 | `Location` |
|---|---|---|
| `/mistakes?tab=favorites` | `307 Temporary Redirect` | `/favorites?tab=questions` |
| `/mistakes?tab=favorites&subject=07_%E5%85%A7%E5%A4%96` | `307 Temporary Redirect` | `/favorites?tab=questions&subject=07_%E5%85%A7%E5%A4%96` |
| `/mistakes?tab=knowledge` | `307 Temporary Redirect` | `/favorites?tab=knowledge` |
| `/mistakes?tab=tables` | `307 Temporary Redirect` | `/favorites?tab=tables` |
| `/favorites?tab=tables`（未登入） | `307 Temporary Redirect` | `/?next=%2Ffavorites%3Ftab%3Dtables` |
| `/mistakes`（未登入） | `307 Temporary Redirect` | `/?next=%2Fmistakes` |

### 3. 截圖（`scripts/shot.mjs --base http://localhost:3200 --out docs/specs/round-1206`，0 consoleErrors、0 exceptions）

| 截圖檔名 | 頁面與模式 | 實測 `<title>` |
|---|---|---|
| `a5-mistakes-light-1440.png` | 錯題管理（`/dev/mistakes`，電腦版 1440 淺色） | `錯題管理｜多保命護理測驗` |
| `a5-mistakes-dark-1440.png` | 錯題管理（`/dev/mistakes`，電腦版 1440 深色） | `錯題管理｜多保命護理測驗` |
| `a5-favorites-questions-light-1440.png` | 收藏本「題目」（`/dev/favorites?tab=questions`，電腦版 1440 淺色） | `收藏本｜多保命護理測驗` |
| `a5-favorites-questions-dark-1440.png` | 收藏本「題目」（`/dev/favorites?tab=questions`，電腦版 1440 深色） | `收藏本｜多保命護理測驗` |
| `a5-favorites-knowledge-light-1440.png` | 收藏本「知識頁」（`/dev/favorites?tab=knowledge`，電腦版 1440 淺色） | `收藏本｜多保命護理測驗` |
| `a5-favorites-tables-light-1440.png` | 收藏本「表格」（`/dev/favorites?tab=tables`，電腦版 1440 淺色） | `收藏本｜多保命護理測驗` |
| `a5-me-mobile-390.png` | 手機「我的」頁（`/me`，390 淺色，顯示「收藏本」與「錯題管理」列） | `我的｜多保命護理測驗` |

> 註：正式 `/mistakes` 與 `/favorites` 需登入，本機未登入以 `/dev/mistakes`、`/dev/favorites` 驗證版面與深淺色；正式登入後兩頁渲染同一套元件結構。

## 四、靜態檢查與護欄

- `npx tsc --noEmit`：**通過（0 errors）**
- `pnpm lint`：**通過（0 errors、1 warning**，為既有 `scripts/table-merge.mjs:34` `normalizeCell` 未使用）
- `node scripts/check-ui.mjs`：**通過（0 增加**，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過（總計 56 處呼叫、內容表 0、個人資料 44、管理 12，0 新增查詢）**

## 五、3,000 人時的讀寫量

- **Supabase 寫入**：**0 新增**（完全沿用既有的作答與收藏寫入路徑）。
- **Supabase 讀取**：**整體下降**（假設 3,000 名活躍使用者每人每日開首頁 2 次、開錯題管理 1 次、開刷題頁 1 次、開收藏本 0.5 次）：
  - 首頁 `HomeReviewCard`（`loadReviewSchedule`）：不再查 `user_favorites` → 每人每次 **省 1 次查詢**（約省 6,000 次／日）。
  - 錯題管理 `/mistakes`：原查 5 次（`user_paper_state`、`user_activity`、`user_favorites`、`user_knowledge_favorites`、`user_table_favorites`），拆分後只查 `getAnswerData()` 2 次 → 每人每次 **省 3 次查詢**（約省 9,000 次／日）。
  - 刷題頁 `/quiz`：`loadNotebookIndex("mistakes")` 不再查 `user_favorites` → 每人每次 **省 1 次查詢**（約省 3,000 次／日）。
  - 收藏本 `/favorites`（新路由）：查 `getAnswerData()`（2 次，用於顯示該題曾錯幾次徽章）＋ 3 張收藏表（3 次）＝ 5 次，與原本進舊頁看收藏相同；且僅在「題目」分頁載入靜態題目 JSON。
  - **淨影響**：相較改動前，3,000 人規模每日約減少 **10,000～18,000 次** Supabase 讀取（若多數人只看錯題與首頁、較少開收藏本）。

## 六、跟本文件不同的地方與原因

1. **舊網址 `/mistakes?tab=favorites` 轉到 `/favorites?tab=questions`**（而非 `?tab=favorites`）：新頁第一個分頁名稱為「題目」，用 `tab=questions` 與 `knowledge`／`tables` 語意一致；同時 `/favorites` 若收到 `?tab=favorites` 或不帶 `tab` 都會落在「題目」分頁，不會失效。
2. **舊網址轉址同時做在 `src/proxy.ts` 與 `src/app/(site)/mistakes/page.tsx`**：讓未登入使用者點舊書籤時先轉成 `/favorites?tab=…` 再進登入流程，登入後直接落到新頁、不需二次跳轉。
3. **新增開發預覽頁 `/dev/favorites`**（比照既有 `/dev/mistakes`，`NODE_ENV !== "development"` 一律 404、不查個人資料表）：因為正式 `/favorites` 需登入，多這支開發預覽頁才能用 `scripts/shot.mjs` 完整檢視並截圖三個分頁的淺／深色畫面。

## 七、需要 Opus 或使用者決定的事

1. **收藏本「題目」分頁是否需要顯示「錯 N 次」徽章**：目前沿用 `loadNotebookIndex("favorites")` 讀一次 `getAnswerData()` 來顯示曾錯次數；若未來想讓 `/favorites` 少查 `user_paper_state`／`user_activity`（從 5 次降到 3 次），可移除該頁的 `wrongCount` 顯示。不影響上線，可維持現狀或之後調整。
2. **「今天該複習」是否把收藏題目排除**：已依規格第 4 點改為只算錯題（收藏題答錯本來就會進錯題）；若使用者實測後希望把未做過的收藏題加回複習排程，只要在 `reviewSchedule()` 恢復接收 `favoriteIds` 即可。
3. **上線後真人登入實測項目**（建議併入 test-walkthrough）：已登入狀態下驗證 `/mistakes`、`/favorites` 三分頁切換、從收藏本點「重做本科收藏題」完成後返回 `/favorites`、以及收藏一題未做過的新題後確認錯題管理「今天該複習」數字不變。
