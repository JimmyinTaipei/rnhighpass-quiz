# D 線交辦：全域題目範圍（M5）＋國考模式精簡版（M6）

> 建立：2026-12-04（Opus 規劃、審核）｜實作：Antigravity Neon（high／extra high）
> 功能定義以 [study-modes.md](study-modes.md) 第二、四、五節為準；本文件只寫**這次做哪些、怎麼分包、怎麼驗收**
> 總規劃：[launch-plan.md](../launch-plan.md)（舊版第〇節 M5、M6 見 [archive](../archive/launch-plan-2026-11-to-12-05.md)）
> 寫給實作的模型：照第四節的包順序做，每包做完照第六節回報，**等 Opus 審過才做下一包**

## 一、範圍

**做**：

| 包 | 內容 | 對應 study-modes |
|---|---|---|
| D-1 | 全域題目範圍（M5） | 第五節全部 |
| D-2 | 國考目標：資料表、建立／修改畫面、首頁卡片 | 第二節「設定」「畫面」第 1 列、第四節 |
| D-3 | 目標頁 `/plan`：考科進度、考卷方格、繼續 | 第二節「畫面」第 2–3 列、「繼續」 |
| D-4 | 結束流程、未登入、刪除資料、隱私頁 | 第二節「結束」、第四節「未登入」、第七節第 6 點 |

**不做**（之後另排）：期中期末模式（學校考試）、保留卷、「有新的梯次要加入範圍嗎」提示、首次進站三選一（N1）、歷年考題頁 `/exams`（但 D-3 的考卷方格要做成可共用的元件，`/exams` 之後直接拿去用）

**不改**：作答頁與作答流程（任何改動要先問使用者）、既有網址、`user_paper_state` 的格式

## 二、已確定的設計決定

| # | 決定 |
|---|---|
| E1 | 進度一律從 D1 的作答狀態算：`src/lib/answer-state.ts` 的 `answeredIds`（不重複題數），題目總數與每卷題號從 `public/quiz-index.json` 算，**不新增任何查題目的 Supabase 查詢** |
| E2 | 「卷」＝梯次 × 考科，和 `user_paper_state.paper` 同一套（題號最後一個 `_` 之前，例如 `115-3_FA`） |
| E3 | 新資料表只有 `user_plans`，照 study-modes 第四節的 SQL；`kind` 的 check 保留 `school`（之後要用），這次只寫 `national` |
| E4 | migration 編號固定 **`0018_user_plans.sql`**（0017 留給刪 `user_answers`，0019、0020 留給 S1）；只寫檔、寫交易內測試，**不套到正式資料庫** |
| E5 | 全域題目範圍不進資料庫：沿用 `src/lib/preferences.ts` 的 `prefs:v1`，加一個同步 cookie 讓 server 元件讀得到 |
| E6 | 考試日期表 `src/data/exam-calendar.ts`：只填考選部已公告的日期，**每筆附公告網址**；查不到就不填，畫面讓使用者自己選日期 |
| E7 | 新畫面只用 UI system 的元件與 token（`docs/archive/docs-2026-12/ui-system.md`、`/dev/ui`），跑 `node scripts/check-ui.mjs` 不能新增違規 |
| E8 | 截圖只交電腦版（1440 寬）；手機由使用者部署後自己測 |

## 三、工作環境

S1（題目靜態化）同時由另一個 Neon 在 `../rnhighpass-quiz-s1` 做，Codex 也可能在 `main` commit。所以：

```bash
cd /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz
git worktree add ../rnhighpass-quiz-d -b d-exam-mode main
cd ../rnhighpass-quiz-d
ln -s /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/.env.local .env.local
ln -s /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/database/.env database/.env
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
pnpm install --frozen-lockfile
pnpm dev -p 3200      # 3000、3100 留給別人
```

1. 每包開始前 `git rebase main`
2. **不要改 `src/lib/data.ts` 既有函式的內部**（S1 正在改）；需要新的資料就加新函式或新檔
3. 正式 Supabase 只能讀；測試寫入在交易裡做完 rollback

## 四、工作包

### D-1　全域題目範圍（約 1 天）

照 study-modes 第五節。重點：

1. 設定位置：「我的 › 設定」加一張卡：全部（預設）／最近 3 年／5 年／10 年／自訂起訖梯次（沿用 L7 的兩個原生下拉選單）。「最近 N 年」存成固定的起訖梯次
2. 優先順序：網址 `from`、`to` ＞ 全域範圍 ＞ 全部
3. 套用的畫面：章節頁題目瀏覽、疾病索引、出題設定、知識頁考題區。每個套用處都顯示「範圍內 X 題／歷年 Y 題」與「改範圍」「看全部」
4. 不套用：考點地圖考頻、搜尋（只在梯次篩選旁加「用我的範圍」）、歷年考題模擬、錯題本、收藏、間隔複習
5. 驗收：
   1. 設 111-1 至 115-3 → 上述 4 種畫面都顯示兩個數字，按「看全部」回到全部
   2. 網址帶 `from`、`to` 時以網址為準
   3. 清掉 localStorage 與 cookie 後回到「全部」，頁面不壞
   4. 截圖：設定卡、章節頁、出題設定、知識頁考題區各 1 張

### D-2　國考目標與首頁卡片（約 1 天）

1. `0018_user_plans.sql`：表、RLS（只有本人讀寫）、`updated_at` 觸發；交易內測試：本人能讀寫、別人讀不到也寫不進、進行中國考目標第 2 筆被擋（server action 檢查，資料庫加 partial unique index 再保險一次）
2. 建立／修改畫面（`/plan/new`，修改共用同一個表單）：
   1. 考試日期：預設 `exam-calendar.ts` 的下一次國考，沒有就空白必填
   2. 題目範圍：預設最近 5 年；選項同 D-1
   3. 考科：5 科預設全選
   4. 即時顯示「共 N 題、M 卷」（從 quiz-index 算）
   5. 勾選「同時把全站題目範圍設成一樣」（預設不勾）→ 寫 D-1 的設定
   6. 全程不用打字就能建立
3. 首頁「我的目標」卡（放在現有首頁卡片的最上面）：「護理師國考・還有 N 天」、進度條「已完成 X／Y 題」、主按鈕「繼續」（去處見 D-3）。沒有目標時顯示一行「設定國考日期，追蹤進度」連到 `/plan/new`
4. 驗收：
   1. 新帳號 30 秒內建立目標
   2. 在章節頁、出題、歷年考題模擬、知識頁練習各作答 1 題 → 首頁完成數各 +1；同一題再做不增加；只看答案不增加
   3. 截圖：建立畫面、首頁卡片（有目標、沒目標各 1）

### D-3　目標頁與考卷方格（約 1–1.5 天）

1. `/plan`：
   1. 頁首：考試日期、還有幾天、範圍（可修改，連到 D-2 的表單）
   2. 5 考科各一條進度（已完成／總題數、正確率＝最近一次答對的比例）
   3. 考卷方格
2. 考卷方格元件 `src/components/plan/PaperGrid.tsx`（之後 `/exams` 共用，所以**只吃資料、不自己抓資料**）：
   1. 列＝梯次（新到舊）、欄＝5 考科，一格一卷
   2. 格內：完成比例數字；底色分空白／部分／完成三種（用 token）
   3. 範圍外的梯次預設收起，可展開看
   4. 點一格：選單「整卷模擬」（現有 `/mock-exam/[paper]/[group]` 路徑）、「只做還沒做的題」（現有出題作答頁，帶該卷未作答的題號）
3. 「繼續」的去處：上次沒做完的那一卷（用 `user_last_visit` 或作答狀態最近一天的卷）→ 範圍內最新、完成度最低的一卷
4. 效能：`/plan` 只讀一次該使用者的作答狀態與 quiz-index；不要逐卷查
5. 驗收：
   1. 做完一卷的部分題目 → 該格變「部分」、數字正確；做完變「完成」
   2. 兩個分頁同時作答同一卷，方格數字兩邊的紀錄都算到
   3. 「只做還沒做的題」出的題目數＝該卷未作答數
   4. 截圖：`/plan` 全頁、方格選單展開

### D-4　收尾（約 0.5 天）

1. 結束：考試日過後第一次進站問一次「考完了嗎？」→ 封存，或改成下一次考試日；不回答就維持原狀，不擋畫面
2. 未登入：目標存 localStorage，看得到倒數與範圍，進度處顯示「登入後開始記錄進度」；登入時寫進資料庫（已有資料庫目標時以資料庫為準，不覆蓋）
3. `deleteMyData`（`src/lib/actions.ts`）加刪 `user_plans`；順便補上原本漏掉的 `user_table_favorites`、`user_last_visit`（S1 P0 盤點發現；`user_last_visit` 若正式庫還沒建表，刪除失敗要忽略，不能讓整個刪除失敗）
4. 隱私頁加「考試目標（日期、範圍）」
5. `docs/test-walkthrough.md` 加國考模式的實測步驟
6. 驗收：刪除個人資料後目標清空；把系統時間或測試資料設成考試日已過，能看到詢問、封存後回到一般瀏覽

## 五、容量（3,000 位使用者）

| 項目 | 估計 |
|---|---|
| `user_plans` | 每人 1–3 列、每列不到 1 KB；3,000 人不到 3 MB |
| Supabase 流量 | 首頁卡片與 `/plan` 讀的作答狀態本來首頁就在讀（`getAnswerData` 有 `cache()`），不增加；多一次讀 `user_plans`（不到 1 KB） |
| 靜態檔 | quiz-index 已存在（216 KB），瀏覽器快取 |

## 六、每包的回報與審核

每包做完寫 `docs/specs/d-line/report-D<n>.md`（中文）：

1. 改了哪些檔（一行一個，附一句為什麼）
2. 驗收逐項結果（指令、輸出摘要、截圖檔名；截圖放同一資料夾）
3. `pnpm lint`（`ViewerProvider.tsx` 那一個是舊的，不算）、`npx tsc --noEmit`、`node scripts/check-ui.mjs` 的結果
4. 跟本文件或 study-modes 不同的地方與原因
5. 需要 Opus 或使用者決定的事

commit 到 `d-exam-mode` 分支（訊息 `D-<n>：…`），停下來等審核。Opus 審過後合併 main、套 migration、部署

**停損**：12/24 D-3 還沒通過審核，D 線就停在 D-1（全域範圍照常上線），國考模式移到發布後
