# D-2 回報：D-1 補強＋國考目標與首頁卡片

> 日期：2026-12-04｜分支：`d-exam-mode`（已 `git rebase main` 至 `2818b76`）｜工作目錄：`../rnhighpass-quiz-d`

---

## 一、D-1 補強（獨立 commit：`D-1 補：…`）

### 1. 改了哪些檔

- `src/components/reading/ChapterActions.tsx`：`ChapterActionsProvider` 接收目前生效的 `from`/`to`，讓「開始測驗」連結帶上 `from`/`to`（與 `xchap=1`）
- `src/app/(site)/chapters/[chapterId]/page.tsx`：將 `resolveSittingFilter` 算出的 `sittingFilter.from`/`to` 傳入 `ChapterActionsProvider`
- `src/app/(site)/chapters/[chapterId]/quiz/page.tsx`：依「網址 `from`/`to` ＞ 全域範圍 ＞ 全部」篩選題目、`requireUser` 回跳網址保留 `from`/`to`；篩完 0 題時顯示 `EmptyState`（「這個範圍沒有題目」＋「看全部」「回到本章」），不進入空白測驗，作答流程不動
- `src/components/learn/ExamPresenceHeader.tsx`：「練本篇相關考題」連結帶上目前生效的 `from`/`to`；使用者在知識頁點「看全部」覆蓋全域範圍時，帶上本篇完整區間，避免測驗頁又退回全域範圍
- `src/app/(site)/learn/[slug]/quiz/page.tsx`：非錯題本模式（`!wrongOnly`）套用「網址 `from`/`to` ＞ 全域範圍 ＞ 全部」並保留回跳網址參數；篩完 0 題時顯示「這個範圍沒有題目」與「看全部」（含全域範圍覆蓋），升級空狀態使用 UI system 元件
- `src/components/reading/TopicTree.tsx`：新增選用 `numbers` 屬性，篩選後保留未篩選時的小節編號（`一、(一)…`）不跳號
- `src/app/(site)/chapters/@tree/[chapterId]/page.tsx`：讀取 `searchParams` 與 `getGlobalScope()`，以既有 `getChapter`/`getTopics`/`getCardsByChapter`/`getQuestionRefsByTopicIds` 搭配 `matchesSittingId` 計算範圍內左側目錄題數（不改 `src/lib/data.ts`）
- `src/lib/preferences.ts`：匯出 `readPreferences()` 與 `syncScopeCookie()` 供 cookie 自我修復使用
- `src/components/shell/ScopeCookieSync.tsx`：新增 client 元件，載入時若 `localStorage` 的 `prefs.scope` 有值但 `qscope` cookie 遺失或不一致，自動補寫 cookie 並以 `useRef` 保護只執行 `router.refresh()` 一次
- `src/app/(site)/layout.tsx`：掛載 `<ScopeCookieSync />`（外框 server 端不讀 cookie，不影響知識頁 `force-static`）

### 2. D-1 補強驗收結果

實測環境：本機 `pnpm dev -p 3200` ＋ 1440×900 headless Chrome（CDP）＋ 正式 Supabase 只讀核對，全程 Console／Runtime 錯誤數為 **0**。

| 驗收項 | 結果 | 實測摘要 |
|---|---|---|
| 1a. 章節頁「開始測驗」帶範圍與題數對照 | 通過 | 設最近 5 年（`111-1..115-3`）開 `/chapters/359?view=quiz`：頁面顯示 `範圍內 15 題／歷年 48 題（主章）・跨章收錄 51／104 題`；未勾跨章時「開始測驗」href 為 `/chapters/359/quiz?from=111-1&to=115-3`（只讀核對同算法出題數＝**15 題**）；勾選「含跨章收錄」後 href 為 `/chapters/359/quiz?xchap=1&from=111-1&to=115-3`（只讀核對同算法出題數＝**66 題** ＝ 15＋51）；點「看全部」後 href 改帶 `from=105-1&to=115-3`；未登入點擊會導回 `/?next=%2Fchapters%2F359%2Fquiz%3Ffrom%3D111-1%26to%3D115-3`（保留參數）。登入後進入作答頁之實際題數與 0 題空狀態畫面**待登入實測由 Opus 覆驗** |
| 1b. 知識頁「練本篇相關考題」帶範圍與題數對照 | 通過 | 設最近 5 年開 `/learn/diabetes`：頁首顯示 `相關考題 59 題`、`範圍內 59 題／歷年 144 題`，「練本篇相關考題」href 為 `/learn/diabetes/quiz?from=111-1&to=115-3`（核對 `article-questions.json` 篩選結果＝**59 題**）；點「看全部」後頁首回 `144 題`，按鈕 href 改為 `/learn/diabetes/quiz?from=105-1&to=115-3`；未登入點擊導回時保留 `from`/`to` |
| 2. 章節頁左側目錄題數與右欄一致 | 通過 | 設最近 5 年開 `/chapters/359?view=quiz`，左側目錄逐項與右側主欄完全一致：`一、中樞神經興奮劑 1 題`、`二、鎮靜安眠藥 2 題`、`三、抗癲癇藥物 1 題`、`四、神經退化性疾病治療藥物 4 題`、`五、精神科治療藥物 7 題`、`六、其他中樞神經作用藥物`（無主章題，滑過顯示跨章收錄 1 題）、`七、綜合題型`；點「看全部」後左側目錄即時恢復為 `一、中樞神經興奮劑 3 題`。見截圖 `d1-chapter-fix.png` |
| 3. cookie 自我修復 | 通過 | 設好最近 5 年後以 CDP 只刪除 `qscope` cookie（保留 `localStorage["prefs:v1"]`），重載 `/chapters/359?view=quiz` → `qscope=111-1..115-3` 自動補寫，頁面單次 refresh 後顯示 `範圍內 15 題／歷年 48 題（主章）` 且左側為 `一、中樞神經興奮劑 1 題`；後續等待 2 秒請求數不變（`4 → 4`），確認無無限重整 |

---

## 二、D-2 國考目標與首頁卡片（獨立 commit：`D-2：…`）

### 1. 改了哪些檔

- `database/migrations/0018_user_plans.sql`：新增 `user_plans` 資料表、partial unique index（每人最多 1 筆進行中 `national` 目標）、`updated_at` 觸發器、本人限定 RLS 與 `authenticated` 權限（只寫檔，未套用至正式庫）
- `database/migrations/test_0018_user_plans.sql`：交易內測試腳本（`BEGIN ... ROLLBACK`），驗證本人讀寫刪、`updated_at` 觸發、第 2 筆進行中 `national` 被擋、封存後可重建、`kind` 保留 `school`、User B 隔離與 `anon` 拒絕
- `src/data/exam-calendar.ts`：新增護理師國考日期表（只收考選部已正式公告之 116 年 3 梯次並附公告網址）及台北時區日期／倒數天數計算函式
- `src/lib/plans.ts`：新增目標型別、預設範圍（最近 5 年、5 科全選）、題號解析、`quiz-index.json` 題數／卷數與進度計算（決定 E1：只吃 `answer-state.ts` 的 `answeredIds` 不重複題數）、首頁「繼續」連結產生器
- `src/lib/plan-data.ts`：新增 server 端 `getActiveNationalPlan()`（`React.cache()` 單次查 `user_plans`，缺表時優雅回傳 `{ plan: null, unavailable: true }`；不改 `src/lib/data.ts`）
- `src/lib/plan-actions.ts`：新增 server action `saveNationalPlan()`，建立前先檢查是否已有進行中國考目標並防呆處理 `23505` 與缺表錯誤（`42P01`/`PGRST205`）
- `src/components/plan/NationalPlanForm.tsx`：建立／修改共用表單（預設下一次國考日＋快選梯次膠囊、沿用 D-1 `SittingScopePicker` 預設最近 5 年、5 科預設全選、從 `public/quiz-index.json` 即時算「共 N 題、M 卷」、「同時把全站題目範圍設成一樣」預設不勾、全程不需打字）
- `src/app/(site)/plan/new/page.tsx`：`/plan/new` 路由，已登入有進行中目標時自動帶入進入修改模式
- `src/components/plan/HomePlanCardView.tsx`：首頁「我的目標」卡片 client 檢視（有目標：`護理師國考・還有 N 天`、進度條 `已完成 X／Y 題`、主按鈕「繼續」與「修改」；沒目標：單行「設定國考日期，追蹤進度」連到 `/plan/new`）
- `src/components/plan/HomePlanCard.tsx`：首頁「我的目標」server 元件（未登入回 `null` 不報錯；已登入讀 `getActiveNationalPlan()` ＋ 既有 `cache()` 的 `getAnswerData()`）
- `src/app/(site)/page.tsx`：將 `<HomePlanCard />` 放在現有首頁卡片最上面（並僅在 `NODE_ENV === "development"` 提供 `?demo-plan=active|empty` 預覽參數供本機截圖，正式環境無效）

### 2. 0018 交易內測試輸出（於正式庫單筆交易執行並 ROLLBACK）

執行方式：透過 `psycopg2` 關閉 autocommit，於單一交易內依序執行 `0018_user_plans.sql` DDL 與 `test_0018_user_plans.sql`（去除內層 `begin`/`commit`/`rollback`），最後強制執行 `conn.rollback()`，再以 readonly 連線確認正式庫零殘留：

```text
NOTICE:  PASS 1: User A insert & select own national plan (46a033a9-369c-4688-933a-15c813ee6ddf)
NOTICE:  PASS 2: User A update & updated_at trigger (2026-12-03 15:34:01.140195+00 -> 2026-12-04 15:34:01.140195+00)
NOTICE:  PASS 3: 2nd active national plan blocked by partial unique index (SQLSTATE 23505)
NOTICE:  PASS 4: After archiving 1st plan, new active national plan allowed (68a23a8e-2312-44bb-b065-59a02570823e)
NOTICE:  PASS 5: kind allows school (82541de5-6a0b-4bd1-819d-eb5c7256bd6d) and rejects invalid kind (SQLSTATE 23514)
NOTICE:  PASS 6: User A blocked from inserting User B plan by RLS (SQLSTATE 42501)
NOTICE:  PASS 7: User B cannot read User A plans (count = 0)
NOTICE:  PASS 8: User B cannot update or delete User A plans (0 rows affected)
NOTICE:  PASS 9: User B blocked from inserting for User A by RLS (SQLSTATE 42501)
NOTICE:  PASS 10: anon blocked from reading user_plans (SQLSTATE 42501)
NOTICE:  PASS 11: User A can delete own plan (affected = 1)
NOTICE:  ALL 11 TESTS PASSED — rolling back transaction
ROLLBACK completed.
Post-rollback user_plans exists: None
Post-rollback auth.users count: 1
```

### 3. `src/data/exam-calendar.ts` 考選部已公告日期

以下 3 筆皆直接查證自考選部全球資訊網「116 年度考試期日計畫表」與各次考試專頁（`wwwc.moex.gov.tw`）：

| 梯次 | 名稱 | 考試起始日 | 公告期程 | 考選部官方公告網址 |
|---|---|---|---|---|
| `116-1` | 116 年第一次護理師國考 | `2027-02-20` | 116/2/20～2/21（電腦化測驗） | https://wwwc.moex.gov.tw/main/exam/wFrmExamDetail.aspx?c=116030 |
| `116-2` | 116 年第二次護理師國考 | `2027-07-31` | 預定 116/7/31～8/3（電腦化測驗） | https://wwwc.moex.gov.tw/main/exam/wFrmExamDetail.aspx?c=116100 |
| `116-3` | 116 年第三次護理師國考 | `2027-11-07` | 預定 116/11/7（電腦化測驗） | https://wwwc.moex.gov.tw/main/exam/wFrmExamDetail.aspx?c=116170 |

### 4. 首頁「繼續」按鈕去處（D-3 之前）

- 選擇連到**帶入目標起訖梯次的刷題頁**：`/quiz?from=<from>&to=<to>`（若目標為全部歷年則為 `/quiz`），讓使用者點「繼續」能直接進到範圍內刷題
- 同時於卡片標題列右上角提供次要按鈕「修改」連到 `/plan/new`，方便隨時調整考試日期或範圍；D-3 完成 `/plan` 頁後再改接目標頁／下一卷續做

### 5. D-2 驗收逐項結果（含實測環境說明）

| 驗收項 | 實測環境 | 結果 | 摘要 |
|---|---|---|---|
| 1. `0018_user_plans.sql` RLS／觸發／唯一限制 | 正式庫單筆交易內執行並 rollback | 通過 | 11 項測試全過（見上節完整輸出），rollback 後正式庫零異動 |
| 2. `/plan/new` 預設值、即時題數、不用打字 | 本機 `pnpm dev -p 3200` ＋ Chrome CDP（1440×900） | 通過 | 預設日期 `2027-02-20`（116-1）、範圍 `111-1 至 115-3（共 14 梯次）`、5 科全選、同步全站範圍預設未勾；即時顯示 `共 4,010 題、70 卷`（僅抓 `/quiz-index.json`，Supabase REST 呼叫 **0 次**）；取消「基礎醫學」即時變 `共 3,280 題、56 卷`，改「最近 3 年」即時變 `共 2,250 題、45 卷`。截圖：`d2-plan-new.png` |
| 3. 首頁卡片位置與內容（有目標／沒目標） | 本機 `pnpm dev -p 3200` ＋ Chrome CDP（1440×900，`?demo-plan=active\|empty`） | 通過 | 有目標：位於現有首頁卡片最上面，顯示 `我的目標`、`護理師國考・還有 78 天`、`2027-02-20・111-1 至 115-3・5 考科`、進度條 `已完成 12／4,010 題`、主按鈕「繼續」（`/quiz?from=111-1&to=115-3`）與「修改」（`/plan/new`），截圖：`d2-home-with-plan.png`。沒目標：顯示單行 `設定國考日期，追蹤進度` 連到 `/plan/new`，截圖：`d2-home-no-plan.png` |
| 4. 未登入首頁行為 | 本機 `pnpm dev -p 3200` ＋ Chrome CDP（`/`，無 demo 參數） | 通過 | 不顯示「我的目標」卡片也不顯示設定引導，Console／Runtime 錯誤 **0** |
| 5. E1 進度計算規則（不重複、範圍外不計） | Node 純函式對照 `public/quiz-index.json` | 通過 | 輸入 `["115-3_BM_001", "115-3_BM_001", "115-3_FA_001", "105-1_BM_001"]` 於 `111-1..115-3` 範圍：`answered = 2`（重複題不重複計、範圍外 `105-1_BM_001` 不計入），總題數 `4,010`、考卷數 `70` |
| 6. 新帳號 30 秒內建立目標、寫入 `user_plans` 與勾選同步全站範圍實測 | — | **待 0018 套用後由 Opus 驗** | 正式庫尚未套用 `0018_user_plans.sql` 且本機無 OAuth 登入態；已確認缺表時 `getActiveNationalPlan`／`saveNationalPlan` 優雅回傳錯誤訊息不整頁壞掉 |
| 7. 章節頁、出題、歷年考題模擬、知識頁練習各作答 1 題 → 首頁完成數各 +1；同一題再做不增加；只看答案不增加 | — | **待 0018 套用後由 Opus 驗** | 同上（需正式庫有 `user_plans` 與實際登入帳號端到端作答）；進度計算底層已確認直接讀 `answer-state.ts` 的 `answeredIds(answerData.states)`，四入口均寫入 `user_paper_state` 且看答案不寫入 |

### 6. 截圖（1440 寬電腦版，同資料夾）

- D-1 補強對照（章節頁左側目錄已同步為範圍內題數）：`d1-chapter-fix.png`
- D-2 建立畫面（`/plan/new`）：`d2-plan-new.png`
- D-2 首頁卡片（有目標）：`d2-home-with-plan.png`
- D-2 首頁卡片（沒目標）：`d2-home-no-plan.png`

---

## 三、靜態檢查與環境收尾結果

- `npx next typegen && npx tsc --noEmit`：通過（**0 錯誤**）
- `node scripts/check-ui.mjs`：通過（**無新增違規**；`defaultText` 99→95、`pill` 4→3）
  ```text
  UI system 護欄(目前／基準)
       21 / 21    .tsx 內的色碼
        7 / 7     任意字級 text-[…]
       95 / 99    Tailwind 預設字級(text-xs／sm／lg／xl…) ↓ 減少
        6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
        1 / 1     shadow-*(不含 shadow-pop、shadow-none)
       27 / 27    Tailwind 預設色盤(含 white、black)
        3 / 4     引用 src/lib/ui.ts 的按鈕字串 ↓ 減少
        0 / 0     <div onClick>、<span onClick>
  ```
- `pnpm lint`：新增與修改的檔案皆 **0 錯誤、0 警告**（僅剩既有 `src/components/viewer/ViewerProvider.tsx` 1 error 與 `scripts/table-merge.mjs` 1 warning）
- `node scripts/supabase-usage-audit.mjs`：總計 80 處（內容表 42｜個人資料 30｜管理 8｜未分類 0）；**新增呼叫僅有 `user_plans` 4 處**（自動歸類為「個人資料表／函式」，無需修改盤點腳本）：
  ```text
  user_plans (.from, 4 處)
    user_plans → src/lib/plan-actions.ts:56  [saveNationalPlan]
    user_plans → src/lib/plan-actions.ts:83  [saveNationalPlan]
    user_plans → src/lib/plan-actions.ts:123  [saveNationalPlan]
    user_plans → src/lib/plan-data.ts:32  [getActiveNationalPlan]
  ```
- `src/lib/data.ts`：0 行變動；作答畫面與作答流程：未改動
- dev server（port 3200）：已於驗收與截圖完成後關閉

---

## 四、跟交辦規格或 study-modes 不同的地方與原因

1. **`/plan/new` 未登入時先開放瀏覽表單**：交辦要求 D-2 未登入時首頁不顯示目標卡、D-4 再補未登入 localStorage 目標。為了讓 `/plan/new` 可在本機直接檢視表單與即時題數且銜接 D-4，`/plan/new` 未強制重導回首頁，未登入時於頂端顯示「登入後即可儲存國考目標」提示條，送出時由 server action 攔截並提示登入。
2. **首頁本機預覽參數 `?demo-plan=active|empty`**：沿用既有機制（如 `src/lib/quiz-index.ts` 的 `?demo-progress=1`），僅在 `process.env.NODE_ENV === "development"` 生效，方便在 0018 尚未套用且無 OAuth 登入態的本機環境驗證並截取有／沒目標兩種首頁卡片；正式環境完全無效。
3. **進度計算於瀏覽器端載入 `public/quiz-index.json`**：沿用 `PracticeSetup` 與 `ProgressMeter` 的設計，不把 216 KB 的 `quiz-index.json` 打包進 Cloudflare Workers server bundle，由 `HomePlanCard`（server）傳入已依範圍過濾的 `answeredIds`，再由 `HomePlanCardView`（client）與瀏覽器快取的 `quiz-index.json` 算交集與總題數，零新增題目查詢。
4. **未更新 `scripts/ui-baseline.json`**：同 D-1 做法，雖減少違規數但暫不改動基準檔，避免與 main 或 S1 產生衝突。

---

## 五、需要 Opus 或使用者決定的事

1. **套用 `0018_user_plans.sql` 後之端到端驗收**：審核通過並套用 `0018_user_plans.sql` 到正式庫後，請以實測帳號補驗「30 秒內建立／修改目標」、「勾選同步全站範圍」、「四入口各作答 1 題 → 首頁完成數各 +1／重做不增加／看答案不增加」及「章節／知識頁 0 題空狀態畫面」。
2. **首頁「繼續」在 D-3 之前的連結**：目前連到帶目標 `from`/`to` 的 `/quiz` 刷題頁，並在卡片右上角附「修改」連回 `/plan/new`；若希望直接連到 `/plan/new`，可於審核回饋時調整。
