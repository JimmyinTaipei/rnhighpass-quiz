# 交辦流程（Opus 規劃審核、Antigravity 製作）

> 建立：2026-12-06（從 round-2026-12-06-plan 拆出長期有效的部分；該檔已刪，全文見 git 歷史 da8ce04 之前）
> 用途：寫交辦 prompt、開工作環境、寫回報、審核合併部署時照這份。**要做什麼**看 [launch-plan](launch-plan.md) 第二節與 [feature-backlog](feature-backlog.md)

> **A 不負責製作**（使用者 12-22 晚定）：程式、樣式、網站文案、題庫與知識內容，不論大小都寫成提示詞、開新對話做。A 只做規劃、寫提示詞、審查、合併、部署，能改的檔案限 `docs/` 與部署時的 `src/data/changelog.ts`；審查發現要改的，退回製作者或另開對話

## 一、分工（12-22 依 AA Index v5.1 更新，Opus 5.6、Sonnet 5.6 上線後）

分數是 AA Index，費用是 AA 的每任務成本（美元），只用來比較消耗，不等於訂閱方案實際扣的額度

### 什麼時候用誰

| 情況 | 用誰、開哪一檔 | 為什麼 |
|---|---|---|
| 更新交辦檔與 docs 文件（A）；小改網站文案、單行設定（另開製作對話） | Opus 5.6 **low**（59，$1.42） | 和 medium 同分 |
| A 的日常：規劃、寫規格與提示詞、分派、一般審查 | Opus 5.6 **medium**（59，$1.62） | 低檔就超過 Neon high（57）與 Astra high（58） |
| 審資料讀寫／登入／權限的 diff、架構決定、整科收尾、切正式前最後審查 | Opus 5.6 **high**（61，$2.20） | 分數同 Astra max，費用約 1/4 |
| high 審不出結論、關鍵程式跨很多檔、詳解爭議裁決 | Opus 5.6 **xhigh**（62，$3.35） | 實際使用的最高檔 |
| 使用者指定的最關鍵裁決 | Opus 5.6 **max**（65，$11.56） | 費用是 xhigh 的 3.5 倍、只多 3 分，A 不自行開 |
| 程式主力：規格寫死、有範例可抄的包；測試腳本、E3 回歸 | Codex Astra **medium**（54，$1.20） | 同分帶最便宜，用 Codex 額度 |
| 新路由、資料讀寫、登入與個人資料、多頁共用元件 | Codex Astra **high**（58，$2.39） | 每 session 只排 1～2 個任務；Codex 額度不夠或最關鍵的包改派 Opus 5.6 high |
| Codex 額度不夠時的日常程式 | Opus 5.6 **medium**，另開製作對話 | 不和 A 用同一個對話，審查才獨立 |
| **醫學內容正確度**：知識頁改寫、指引核對、數字法規逐行核源、詳解查核 | Antigravity Neon **high**（57，$4.39） | 看幻覺率，不看智力分：Neon xhigh 14%、Helium xhigh 18%；Opus 5.6 還沒有公開數據（5.5 max 是 50%），有數據前不換。看圖慢，只派可以等額度重置的 |
| 中等的內容判斷（分類、對照、表格合併判斷） | Antigravity Neon **medium**（51，$2.18） | 與 Helium high 費用相近，內容判斷較穩 |
| 章節頁主製作、機械性大量修改、文件整理、截圖巡檢 E-2、連結檢查 E-3、規格寫死的小元件 | Antigravity Helium **high**（50，$2.28） | 速度約 Neon 2 倍 |
| Gemini 額度不夠時的大量機械修改 | Sonnet 5.6 **high**（54，$1.40） | 用 Claude 額度；醫學內容照樣交 Neon 核 |
| 整科第二審、可用檔案逐項驗證的複查 | Antigravity Helium **xhigh**（55，$3.80） | 和主製作不同檔位、不用 Claude 額度；醫學內容不交它 |
| 外部檢測、文件盤點 | Codex | — |
| 看不到 repo 的走站測試 | Duet／Muse 輪流 | 共用一個測試帳號 |
| 審 GitHub 上的程式、審查包 | 網頁版 Gemini（Muse 操作） | — |

### 不要開的檔

- Sonnet 5.6 low／medium（46／49）：要用就開 high；xhigh／max 不如直接用 Opus 5.6 medium
- Astra xhigh／max、Neon xhigh：分數約等於 Opus 5.6 low～high，費用高很多
- Helium low／medium（25／40）：只做分類、路由、單字卡這種粗活
- hydrogen、Opus 5.5：不再派

### 選檔原則

1. 先看工作性質：**醫學內容看幻覺率 → Neon high**；其他看分數與哪個額度池有餘裕
2. 高階模型開 low／medium，通常贏過低階開 high／max。例外是 Helium，high → xhigh 多 5 分，需要第二審時值得開
3. Claude Code 換到 5.6 後 effort 會重設為 medium，5.5 的設定不沿用；開對話先確認檔位
4. 安全機制可能把部分生物、醫學請求轉到舊模型；跑後醫或詳解裁決時看一下實際顯示的模型
5. 一個對話只開一個檔位，檔位不同就換對話

工作難度對照（製作者用）：**low** 只改文字或設定；**medium** 照規格做、有範例可抄；**high** 要自己找元件與資料、需要取捨；**xhigh** 跨很多頁、含個人資料與邊界情況（未登入、過期、刪除）。Opus 5.6 可以比這個對照低一檔

## 交辦提示詞怎麼維護（A 必做，12-20 使用者再次強調）

- 提示詞一律寫在 [specs/交辦提示詞.md](specs/交辦提示詞.md)，不放對話
- **每次交辦、審完、合併、使用者改決定，當下就改這份**（總表與各節一起改）
- **提示詞一送出或做完就刪除**（總表那一列和整節都刪），只留還沒送的；第 0 節給下一個 A 的永遠保留、原地更新
- 製作者在提示詞裡被要求「接著做下一節」時，兩節都算送出

## 二、工作環境

| worktree | 用途 | port |
|---|---|---|
| `../rnhighpass-quiz-d` | Neon 主要線 | 3200 |
| `../rnhighpass-quiz-s1` | Neon 第二線 | 3300 |
| `../rnhighpass-quiz-h` | Helium | 3400 |
| `../rnhighpass-quiz-c` | 備用 | 3500 |
| `../rnhighpass-quiz-deploy` | Opus 部署用（detached） | — |
| `../rnhighpass-quiz-x` | Codex Astra | 3500 |

3000 留給使用者。**主資料夾不給製作者切分支**（12-20 Astra 在主資料夾切分支，A 的合併因此落到 Astra 分支）：製作者一律用自己的 worktree；**主資料夾固定在 main，給 A 與使用者**（使用者直接打開主資料夾的檔案看，A 在別處 commit 使用者會看到舊版）。12-11 起不常駐 worktree：要用時再開，做完合併就 `git worktree remove`（省 1 GB 以上）

新開 worktree：`git worktree add ../rnhighpass-quiz-d -b <分支> main`，`ln -s` 主資料夾的 `.env.local`、`database/.env`，再 `pnpm install --frozen-lockfile --prefer-offline`（**node_modules 不能用 symlink 指向主資料夾**，Turbopack 會找不到 next、dev server 回 500）

```bash
cd ../rnhighpass-quiz-d && git status --short   # 必須是空的
git checkout -B <分支> main                     # 或從前一包的分支開（整批時）
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
pnpm dev -p 3200
```

規則：

1. **一次只跑一條線、只開一個 dev server**（8 GB Mac，12-06 曾當機重開）；Antigravity 不跑 build／deploy
2. 正式 Supabase 只能讀；不寫 migration。真的需要改資料庫，停下來回報（之後的 migration 集中在發布後的維護窗口）
3. 每個功能算 **3,000 位使用者**時的讀寫量；`node scripts/supabase-usage-audit.mjs --strict` 0 新增查詢
4. 樣式只用 token（[ui-system](網站/UI/設計規範.md)），不寫死 `bg-white`、十六進位色
5. 截圖用 `scripts/shot.mjs`（headless Chrome、獨立 profile，不接使用者的 Chrome），一律加 `--out docs/specs/reports`（腳本預設還是舊的 round-1206）；電腦版 1440 寬為主，手機版使用者自己測
6. 收工關 dev server、刪 `.next`（每個 worktree 約 0.5 GB）
7. 改題只跑 `database/scripts/export_all_static.sh`，不用 sync_all；題庫 repo（多保命護理分章）開工前 `git status --short` 要空，不是空的就停下來回報

## 三、整批審核（12-06 起，減少 Opus 用量）

1. 一批 2～4 包，同一個 worktree 分支接分支：第一包從 main 開，後面每包從前一包的分支開（不等合併）
2. 每包各自 commit（訊息 `<包>：…`）、各寫 `docs/specs/reports/report-<包>.md`；整批做完寫 `report-batch-<n>.md`（每包一段：改了什麼、驗收、跟規格不同處、要決定的事）
3. 只有這些情況要中途停下來：要寫 migration 或改資料庫、規格不清楚會影響做法、要刪使用者資料（規格寫的除外）、lint／tsc／check-ui／usage-audit 有修不掉的新錯誤。停下來時把已完成的包 commit 好
4. 做完停下來等審核，**不合併、不部署**
5. Opus 審核以抽查為主：總回報、規格逐項、diff 重點（資料讀寫、刪除、轉址）、幾張截圖；審過合併 main → 檢查 → 部署（發布前直接切正式）
6. 部署後收尾（12-11 起）：批次規格、`report-*.md`、截圖**直接刪**（git 歷史還在）；被程式註解或其他文件引用的設計規格（例：UI system、表格合併、S1、W1）做完移到 `docs/archive/specs-2026-12/`（之後依月份開新資料夾）並改引用路徑。`docs/specs/` 只留進行中與之後要做的

## 四、回報格式（`report-<包>.md`，中文）

1. 改了哪些檔（一行一個，附一句為什麼）
2. 驗收逐項結果（指令、輸出摘要、截圖檔名；截圖放同一資料夾）
3. `pnpm lint`（`scripts/table-merge.mjs` 的 warning 是舊的）、`npx tsc --noEmit`、`node scripts/check-ui.mjs`
4. 3,000 人時的讀寫量
5. 跟規格不同的地方與原因
6. 需要 Opus 或使用者決定的事
7. `docs-sync-check` 的輸出與已更新的說明頁；跨頁面功能多了或少了支援的頁，要改該說明頁的「支援的頁面」表（規則見 docs/網站/README.md）

## 五、部署（Opus）

部署前執行 `node scripts/docs-sync-check.mjs`，檢查本批程式改動對應的說明頁

1. 確認沒有 `next dev`（`pgrep -fl "next dev"`）、硬碟 ≥ 9 GB（Mac 可用空間會自己浮動，看當下數字；先刪各 worktree 的 `.next`）
2. `pnpm cf:upload` → 看預覽（檢查分兩級，見交辦提示詞第 0 節【部署】）→ `pnpm cf:publish <ID>`（批次 17 起；舊的 `cf:deploy` 仍可用，node 22）
3. curl 抽查：首頁、新功能頁、知識頁 200；需要登入的頁 307
4. 版本寫進 launch-plan 第一節；新功能要人走的路徑加進 e3 文件 E3-14（AI 代測；test-walkthrough 第五節只留 AI 做不了的）；`src/data/changelog.ts` 補一筆學生看得懂的更新紀錄（N8 上線後）

**緊急回復上一版**（線上發現嚴重問題時，直接切回前一個 Worker 版本，不必重跑 build）：
- 查版本清單：`npx wrangler versions list`（考場站加 `--env exam`）
- 回復指定版本：`npx wrangler rollback <version-id>`（考場站加 `--env exam`；不帶 ID 會互動選擇上一版）
- 回復後照第 3 步 `curl` 抽查首頁與問題路由，確認恢復正常並更新 launch-plan 第一節版本號

## 六、檢測類工作（不改程式）

| 代號 | 內容 | 誰 | 什麼時候 |
|---|---|---|---|
| E-1 | 網頁操作檢測：照 [external-review](external-review.md) 第三節 B、C 走站（C 用另一個 Google 帳號當全新使用者），只記錄不改程式 | Antigravity 電腦版 | 使用者說了才跑 |
| E-2 | 全站截圖巡檢：主要路由 × 淺深色 × 1440／390，用 shot.mjs，列出跑版、看不清楚、空白頁 | Helium high | 每批功能上線後一次 |
| E-3 | 連結與效能：`scripts/check-links.mjs`、Lighthouse（首頁、知識頁、章節頁、做題頁） | Helium high | 發布前一次 |

回報寫 `docs/specs/reports/report-E-<n>-<日期>.md`；Opus 把問題分類成工作包。和使用者自己的封測（test-walkthrough）分開，可重疊

## 七、prompt 範本

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js＋Cloudflare Workers＋Supabase）的開發者。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/agent-workflow.md（全部）
2. 這批的規格：<檔名與章節>
3. docs/網站/UI/設計規範.md、<相關程式>
在 <worktree>（git status --short 必須是空的），port <port>，依序做（角色與交接照第八節；做完在 checklist 寫狀態行，不打勾）：
1. git checkout -B <分支1> main → 做 <包1> → commit → report-<包1>.md
2. git checkout -B <分支2> <分支1> → 做 <包2> → commit → report-<包2>.md
做完寫 docs/specs/reports/report-batch-<n>.md，停下來等審核，不要合併、不要部署。
遇到 agent-workflow 第三節第 3 點的情況就先停，回報卡在哪。
```

## 八、角色與交接（12-11 起：誰做、誰審都能接續）

Opus 額度吃緊時，審查與進度管理可以交給 Neon 的一個對話。以下規則不管「Opus 做、Neon 審」「Neon 做、Opus 審」「Neon A 審、Neon B／C／D 做」或自審，都一樣適用

### 1. 角色

| 角色 | 誰可以當 | 負責 |
| --- | --- | --- |
| **A 審查與進度** | Opus 5.6（日常 medium，整科收尾與碰資料的審查 high），或使用者指定的一個 Neon high／Helium xhigh 對話 | 寫或確認規格、分派、審查、在 checklist 打勾、合併 main、部署、更新 launch-plan 版本 |
| **B／C／D 製作** | Astra、Neon、Helium、Codex、Sonnet 的各個對話，以及另開的 Opus 製作對話 | 照規格做、commit、寫 report、在 checklist 寫一行狀態 |

- **同一時間只有一個 A**。checklist 頁首寫「目前 A：Opus」或「目前 A：Neon-A（對話名稱）」，換人時改這行
- 只有 A 能合併 main、部署、套 migration、在 checklist 打勾 ✅；製作者只寫狀態，不打勾

### 2. 單一進度來源

- 進行中的清單只看一份：[specs/checklist](specs/checklist.md)（12-13 起不加日期，舊的 checklist-2026-12-10 已封存）。長期順序看 [feature-backlog](feature-backlog.md)，部署紀錄看 [launch-plan](launch-plan.md)
- 每一項的狀態寫在該項後面，固定格式：`（<日期> <誰>：<狀態>，分支 <名稱>，commit <短碼>，卡在 <…>）`。狀態只用：**規格中／製作中／待審／退回／已合併／已部署**
- 對話要結束（額度用完、換對話）前，一定要先寫狀態行。下一個接手的人只讀 checklist＋report 就能接，不靠對話記憶

### 3. 每一包的四份東西

| 順序 | 檔案 | 誰寫 |
| --- | --- | --- |
| 1 | 規格 `docs/specs/<名稱>.md`：目的、做法、範圍、不做、驗收、3,000 人用量、會動到的檔（熱點） | A（或 A 指定的人；別人寫的要 A 看過才開工） |
| 2 | 程式＋commit（訊息 `<包>：…`） | 製作者 |
| 3 | `docs/specs/reports/report-<包>.md`（第四節格式） | 製作者 |
| 4 | 審查紀錄：report 最後加「## 審查」一節：逐項 通過／退回（原因）／附條件，審查人與日期 | 審查人 |

### 4. 誰審

| 這包有沒有 | 審查 |
| --- | --- |
| migration 或改資料庫、刪除使用者資料、登入／權限、作答／收藏／目標的寫入、部署 | **一定要「不是製作者」的人審**（A 審；A 自己做的，請使用者指定另一個對話審，或交 Codex 檢測） |
| 只有文案、樣式、文件、單一元件，不碰資料讀寫 | 可以**自審**：report 的「## 審查」寫「自審」，逐項對規格驗收並附截圖；A 合併前抽看一眼即可 |

退回時，A 在 report 的審查節寫要改什麼，checklist 狀態改「退回」。製作者在同一分支修，不開新分支

### 5. 撞檔與分支

- 規格要列「熱點檔」（會大改的檔）。同一個熱點檔同時只分給一條線；分派表或 checklist 標出哪條線占用
- 分支名稱：`<製作者>-<批次>-<包>`，例如 `neon-ev-1`、`sonnet-E1`；worktree 照第二節表格，用完就移除
- 製作者不從別條線的未合併分支開分支（整批內接續除外）

### 6. 交接時一定要寫下的事

1. 做到哪一步、下一步是什麼
2. 有沒有開著的 dev server（要關掉）、有沒有沒 commit 的改動（要 commit 或寫明）
3. 需要使用者決定的事（寫進 checklist，不只在對話裡說）
