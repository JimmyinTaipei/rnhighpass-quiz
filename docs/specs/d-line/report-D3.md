# D-3 回報：目標頁 `/plan`、共用考卷方格與「只做還沒做的題」入口

> 日期：2026-12-05｜分支：`d-exam-mode`（已 `git rebase main` 至 `c6042ab`）｜工作目錄：`../rnhighpass-quiz-d`

---

## 一、改了哪些檔

- `src/lib/plans.ts`：新增梯次／考卷三種寫法互轉共用函式、`questionIdsForPaper`、精簡作答狀態傳遞型別（`CompactAnswerEntry`）、`computeNationalPlanAnalytics`（全卷狀態、5 考科進度與正確率、範圍內總進度）、共用「繼續」目標挑選函式 `pickContinuePaper` 與 `planContinueHref`（改連至目標卷的 `/quiz/paper/[paper]/[group]`）
- `src/lib/quiz-index-server.ts`：新增 server 端讀取 `public/quiz-index.json` 的 `getServerQuizIndex()`（`React.cache()`；Cloudflare Workers 走 `ASSETS` binding、本機 `next dev` 讀磁碟，沿用 `src/lib/knowledge/data-files.ts` 做法；S1 合併 `src/lib/public-data.ts` 的 `readPublicData` 後可直接替換）
- `src/app/(site)/quiz/paper/[paper]/[group]/page.tsx`：新增「只做還沒做的題」server 入口頁；`paper` 採 `quiz-index` 梯次鍵（如 `115-3`、`106-2m`）、`requireUser` 保留回跳網址、從 `public/quiz-index.json` 取該卷全部題號扣除 `getAnswerData()` 已作答題號後呼叫既有 `getQuestionsByIds` 並直接包既有的 `<ChapterQuizRunner />`（全部做完時顯示「這一卷都做完了」＋「整卷模擬」「回目標頁」）
- `src/components/plan/PaperGrid.tsx`：新增可共用考卷方格元件（只吃資料、不自己抓資料，供之後 `/exams` 共用）；列＝梯次新到舊、欄＝5 考科；格內顯示完成比例與空白／部分／完成三種 UI system token 底色；範圍外梯次預設收起可展開；點格子開選單（「整卷模擬」「只做還沒做的題」），支援方向鍵／Home／End／Tab／Esc／點外部關閉與焦點歸位
- `src/components/plan/PlanDashboardView.tsx`：新增 `/plan` client 主檢視，沿用 D-2 瀏覽器快取 `loadIndex()` 計算頁首資訊、整體進度、5 考科各一條進度與正確率（只算有作答的題）及 `<PaperGrid />`
- `src/app/(site)/plan/page.tsx`：新增 `/plan` server 路由；單次平行呼叫 `getActiveNationalPlan()` 與 `getAnswerData()`（皆有 `React.cache()`，不逐卷查詢）；`user_plans` 不存在時整頁顯示一行說明不壞掉；已登入無目標時導向 `/plan/new`；未登入時顯示友善登入引導不報錯；並保留僅在 `NODE_ENV === "development"` 生效的 `?demo-plan=active|unavailable` 預覽參數
- `src/components/plan/HomePlanCard.tsx`：改傳精簡 `answerEntries`（含 `lastDay`，共用同一次 `getAnswerData()`，零新增查詢），讓首頁卡片與 `/plan` 算出完全一致的「繼續」考卷
- `src/components/plan/HomePlanCardView.tsx`：卡片標題「我的目標」與倒數標題改連到 `/plan`；「繼續」按鈕改用與 `/plan` 共用的 `computeNationalPlanAnalytics` ＋ `pickContinuePaper` ＋ `planContinueHref`
- `src/app/(site)/page.tsx`：同步更新開發預覽參數 `?demo-plan=active` 的假資料型別為 `CompactAnswerEntry[]`
- `src/lib/plan-actions.ts`：建立／修改國考目標成功後一併 `revalidatePath("/plan")`

---

## 二、梯次／考卷三種寫法互轉與 `quiz-index` 計算位置

### 1. 三種寫法對照與共用轉換函式（`src/lib/plans.ts`）

| 寫法 | 使用位置 | 正式考試例 | 補考例 | 轉換函式 |
|---|---|---|---|---|
| `sittingKey` | `public/quiz-index.json`、`/quiz/paper/[paper]/[group]` | `115-3` | `106-2m` | `parseSittingKey` / `mockSlugToSittingKey` / `parsePaperKey` |
| `mockSlug` | `/mock-exam/[paper]/[group]`（`src/lib/mock-exam/labels.ts`） | `115-3` | `106-2-makeup` | `sittingKeyToMockSlug` / `mockExamPaperHref` |
| `user_paper_state.paper` | `user_paper_state` 資料表主鍵、題號最後一個 `_` 之前 | `115-3_BM` | `106-2_makeup_BM` | `paperKeyFromSittingGroup` / `parsePaperKey` |

所有網址產生器（`mockExamPaperHref`、`paperUnansweredQuizHref`）與解析皆集中於 `src/lib/plans.ts`，`/plan`、`PaperGrid`、`HomePlanCardView` 與 `/quiz/paper/[paper]/[group]` 共用同一組函式，補考 `106-2m` 互轉零落差。

### 2. `quiz-index.json` 計算位置說明

- **`/plan` 與首頁「我的目標」卡**：沿用 D-2 做法，於 client 端讀取瀏覽器快取的 `/quiz-index.json`（`loadIndex()`），server 只做一次 `getActiveNationalPlan()` ＋ 一次 `getAnswerData()`，不把 216 KB 索引塞進首頁／目標頁的 SSR payload，也零新增題目查詢。
- **`/quiz/paper/[paper]/[group]`**：依使用者決定，在 server 端透過 `getServerQuizIndex()`（Cloudflare `ASSETS` binding／本機讀檔）取得該卷全部題號，扣掉 `getAnswerData()` 已作答題號後交給既有的 `getQuestionsByIds`，網址不帶題號清單、也不新增任何 Supabase 查詢。

---

## 三、驗收逐項結果

實測環境：本機 `pnpm dev -p 3200` ＋ 1440×900 Headless Chrome（CDP）＋ Node 純函式單元驗證（對照真實 `public/quiz-index.json`），全程 Console／Page 錯誤數為 **0**。

| 驗收項 | 實測方式 | 結果 | 摘要 |
|---|---|---|---|
| 1. `/plan` 頁首、5 考科進度與正確率、考卷方格 | Chrome CDP（`/plan?demo-plan=active`，1440×900） | 通過 | 頁首顯示 `護理師國考`、`2027-02-20・還有 77 天`、`範圍：111-1 至 115-3（5 考科全選）`、「繼續」（`/quiz/paper/115-3/FA`）、「修改」（`/plan/new`）；5 考科各顯示已完成／總題數與正確率（只算有作答題）；瀏覽器僅請求 `/quiz-index.json`，Supabase REST 呼叫 **0 次**。截圖：`d3-plan-full.png` |
| 2. 做完部分題目 → 變「部分」且數字正確；做完 → 變「完成」 | Node 純函式對照 `public/quiz-index.json` ＋ Chrome CDP | 通過 | `115-3_FA`：0 題時 `empty`（`0/50`、正確率 `null`）；作答 12 題（8 對 4 錯）→ `partial`（`12/50`、正確率 `67%`、未作答 `38` 題）；作答全 50 題 → `done`（`50/50`、正確率 `80%`）；範圍外 `106-2_makeup_BM` 作答 10 題不計入目標總進度（總完成維持 `12/4,010`）。畫面中 `115-3_BM`（`50/50` `done`）、`115-3_FA`（`28/50` `partial`）、`115-3_OP`（`0/50` `empty`）三種狀態底色正確 |
| 3. 兩個分頁同時作答同一卷，兩邊紀錄都算到 | 單元驗證＋確認 `0016_answer_state.sql`；端到端實測**待 0018 套用後由 Opus 驗** | 純函式與寫入機制通過；實機登入端到端**待 0018 套用後由 Opus 驗** | 核對 `database/migrations/0016_answer_state.sql:145`：`record_answers()` 以資料庫原子 upsert `state = s.state \|\| jsonb_build_object(qkey, ...)` 合併單題鍵，不會互相覆蓋；純函式測試以分頁 A（`001..010`）與分頁 B（`008..022`）合併寫入 `115-3_MS` 後經 `parsePaperStates` → `computeNationalPlanAnalytics` 正確算出 `22/50` 不重複題數。兩分頁真實登入併發寫入需 0018 與 OAuth 登入態，交 Opus 窗口後補驗 |
| 4. 「只做還沒做的題」出的題數＝該卷未作答數 | 純函式測試＋Chrome CDP 選單＆路由檢核；登入後實際進題**待 0018 套用後由 Opus 驗** | 通過（登入後端到端載題**待 0018 套用後由 Opus 驗**） | `questionIdsForPaper(index, "115-3", "FA")` 取出 50 題（`115-3_FA_001`..`050`），`106-2m BM` 取出 80 題（`106-2_makeup_BM_001`..`080`）；扣除 12 題已作答後剩 **38 題**（＝50−12）；`/plan` 點 `115-3_FA` 格（已做 28/50）出選單顯示「整卷模擬」（`/mock-exam/115-3/FA`）與「只做還沒做的題・剩 22 題未作答」（`/quiz/paper/115-3/FA`）；未登入造訪 `/quiz/paper/115-3/FA` 與 `/quiz/paper/106-2m/BM` 均 307 導回首頁並保留 `next` 回跳網址。截圖：`d3-plan-cell-menu.png` |
| 5. 選單鍵盤操作與 Esc 關閉 | Chrome CDP 鍵盤事件實測 | 通過 | 點格子開啟選單後焦點自動落於第一項「整卷模擬」；按 `ArrowDown` 焦點移至「只做還沒做的題」（`/quiz/paper/115-3/FA`）；按 `Escape` 立即關閉選單並將焦點歸回原格子按鈕（`data-paper-cell="115-3_FA"`） |
| 6. 範圍外梯次預設收起、展開正常（含補考連結） | Chrome CDP 實測 | 通過 | 預設僅顯示範圍內 **14 梯次**（`115-3` 至 `111-1`，新到舊），按鈕 `aria-expanded="false"` 顯示「展開範圍外的 13 個梯次」；點開後顯示全部 **27 梯次**，含範圍外進度 `110-2 BM`（`18/80`）與補考列 `106-2 補`（點 `106-2_makeup_BM` 選單連結為 `/mock-exam/106-2-makeup/BM` 與 `/quiz/paper/106-2m/BM`）；再點收起回復 14 梯次 |
| 7. 「繼續」去處與首頁「我的目標」卡共用同一函式＋標題連 `/plan` | Node 純函式＋Chrome CDP（`/?demo-plan=active`） | 通過 | 驗證四情境：(1) 無作答 → 範圍內最新完成度最低 `115-3_BM`（`/quiz/paper/115-3/BM`）；(2) 最近作答未完成優先（`115-2_OP` day `20425` 勝過 `115-3_MS` day `20422` → `/quiz/paper/115-2/OP`）；(3) 剛做完 `115-3_BM` → 退回範圍內最新未完成 `115-3_FA`（`/quiz/paper/115-3/FA`）；(4) 全部完成 → 回 `/plan`。首頁實測卡片標題「我的目標」href 為 `/plan`、「繼續」href 為 `/quiz/paper/115-3/BM`，不依賴未建表的 `user_last_visit` |
| 8. `user_plans` 不存在／未登入／無目標導向 | Chrome CDP（`/plan?demo-plan=unavailable`、`/plan`）；無目標導向**待 0018 套用後由 Opus 驗** | 通過（無目標登入導向**待 0018 套用後由 Opus 驗**） | `/plan?demo-plan=unavailable` 顯示一行說明「國考目標功能準備中，待資料庫完成更新後即可使用」；未登入 `/plan` 顯示登入引導不報錯（0 Console／Runtime 錯誤）；已登入無目標之 `redirect("/plan/new")` 待 0018 套用後由 Opus 實測 |

### 截圖（1440 寬電腦版，同資料夾）

- `/plan` 全頁：`d3-plan-full.png`（1440×1715）
- 方格選單展開：`d3-plan-cell-menu.png`（1440×900）

---

## 四、靜態檢查與環境收尾結果

- `npx next typegen && npx tsc --noEmit`：通過（**0 錯誤**）
- `node scripts/check-ui.mjs`：通過（**無新增違規**，全數持平基準／低於基準）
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
- `node scripts/supabase-usage-audit.mjs`：總計 **80 處**（內容表 42｜個人資料 30｜管理 8｜未分類 0），與 D-2 完全相同，**D-3 新增 0 處 Supabase 查詢**
- `src/lib/data.ts`：0 行變動；`ChapterQuizRunner.tsx` 與作答紀錄流程：0 行變動；正式 Supabase：全程只讀（零寫入）
- dev server（port 3200）：已關閉；`rnhighpass-quiz-d/.next`：已刪除

---

## 五、跟規格文件不同的地方與原因

1. **「只做還沒做的題」採獨立薄入口頁 `/quiz/paper/[paper]/[group]`**：因盤點發現既有 `/quiz/[subjectId]/run` 僅支援 11 分章科目且強制要求單科章節、`/quiz/review` 僅支援題本來源，皆無法接收單卷未作答題，依使用者指示採方案 A 新增極薄 server 頁，直接包既有 `<ChapterQuizRunner />`，不改任何作答流程、也不新增 Supabase 查詢。
2. **「繼續」去處改以 `user_paper_state` 最近作答日判斷**：因正式庫未建 `user_last_visit` 表，遵照交辦改讀既有 `getAnswerData()` 的 `lastDay` 找出範圍內最近作答且尚未完成的考卷，未讀 `user_last_visit`，不報錯也不新增查詢。
3. **`/plan` 本機開發預覽參數 `?demo-plan=active|unavailable`**：沿用 D-2 首頁做法，僅在 `process.env.NODE_ENV === "development"` 生效，供 0018 尚未套用且無 OAuth 登入態時驗收與截圖，正式環境完全無效。
4. **未登入造訪 `/plan` 顯示登入引導而非強制重導**：沿用 D-2 `/plan/new` 不報錯、友善提示原則，為 D-4 補上未登入 localStorage 目標預留無痛銜接位置。

---

## 六、需要 Opus 或使用者決定的事

1. **12/19–12/22 套用 `0018_user_plans.sql` 後之端到端補驗清單**：
   - 已登入但尚未建立目標時開 `/plan` 自動導向 `/plan/new`
   - 已登入有目標時，於 `/plan` 點「只做還沒做的題」與首頁／`/plan`「繼續」實際進入 `/quiz/paper/[paper]/[group]`，確認出題數＝該卷未作答數、作答完後回到 `/plan` 數字同步更新、全部做完顯示「這一卷都做完了」
   - 兩個瀏覽器分頁同時作答同一張考卷不同題號，確認回 `/plan` 後兩邊紀錄都計入方格數字
2. **S1 合併 `readPublicData` 後的整合**：合併 S1 後可將 `src/lib/quiz-index-server.ts` 內的讀取實作替換成共用 `src/lib/public-data.ts`（介面 `getServerQuizIndex()` 不需改動）。
