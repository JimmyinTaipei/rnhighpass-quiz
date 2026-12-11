# docs 整理：網站／知識庫盤點文件

- 規劃：Opus（2026-12-11）。製作：Codex（6.2 sol），整份做完再交 Opus 審
- 目的：使用者要能拿這套文件向別人解釋「網站怎麼運作、每個功能怎麼運作」，自己也能順過一遍；而且**功能改了，對應頁面會被提醒一起更新**，不再出現 A 功能改了、C 頁還是舊的
- 範圍：只動 `docs/`、新增 2 支腳本、改程式註解裡指向舊文件的路徑。**不改功能程式、不碰 Supabase、不跑 build、不部署、不 push**

## 一、工作環境

1. 主資料夾 `/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz` 先 `git status --short`，必須是空的（不是空的就停下來回報）
2. 開 worktree：`git worktree add ../rnhighpass-quiz-c -b docs-reorg main`，之後都在 `../rnhighpass-quiz-c` 做
3. 這次不需要 dev server，也不需要 `pnpm install`（腳本只用 Node 內建模組；Node 在 `$HOME/.nvm/versions/node/v22.19.0/bin`）
4. 一個段落一個 commit，訊息 `docs-reorg：…`
5. 做完停下來，不合併 main。worktree 留著給 Opus 審

## 二、最重要的原則

1. **以程式為準，不以舊文件為準**。舊 .md 很多已過期（例：12-11 作答頁拿掉了「送出」，舊文件還寫「送出」）。每一句「出現在哪」「規則」都要能在程式裡找到根據
2. 跟舊文件寫法不同、或程式裡看不出答案的，寫進回報的「差異清單」與「待確認清單」，不要用猜的補
3. **一頁 = 一個學生或使用者叫得出名字的功能**。寧可切細，不要一頁講好幾件事（例：「收藏與同步」拆成「收藏」「同步」兩區、各自再切頁）
4. 寫給「不寫程式的人」看：白話、短句；程式檔名只放在「對應程式」那一節
5. 寫作格式：中文；冒號、逗號、分號用全形；括號內有中文用（），只有英數用 ()；**每行句尾不加「。」**；列點為主，少寫長段落
6. 不用時間序（「12-06 改成…」）描述現況；現況就寫現況。歷史只在必要時放「沿革」一行

## 三、目錄結構

資料夾與功能頁用**中文檔名**。下面是起點，細項可增減（看程式實際有哪些功能），最後的結構寫進回報讓使用者拍板

```
docs/
  總覽.md                     ← 統合入口（見第五節）
  網站/
    總覽.md                   ← 功能地圖：全部子頁一張表
    基本運作/   架構、額度與容量、部署與回復、備份、登入、未登入能做什麼
    題目/       題目來源、題數口徑（各種「XX 題」各指什麼）、題目範圍、考頻與趨勢、跨章收錄、新梯次匯入
    作答/       立即對答與交卷後對答、不會看答案、不確定、錯在哪、作答秒數、離開與存檔、國考模擬
    複習/       錯題管理、間隔複習、做題統計
    收藏/       收藏題目、收藏知識頁、收藏表格、收藏本
    同步/       跟帳號走的資料、只存這台裝置的資料、跨裝置數字更新
    目標/       國考目標、學校考試
    閱讀/       章節頁、知識面板、比較表、疾病索引、歷年考題瀏覽、搜尋、匯出 PDF
    導覽/       側欄與底部頁籤、返回規則、目錄
    提示/       操作提示與小卡（hint 出現在哪）、登入提示、更新紀錄與通知
    UI/         設計規範、元件、深色模式、動態效果
    管理/       後台改題、問題回報處理、使用統計、DEV 模式、贊助頁
  知識庫/
    總覽.md                   ← 製作狀況（腳本產生，見第六節）
    分類與頁型、寫作規範、來源與授權、圖片、表格、與題目對照、新指引追蹤
  （留在原處的流程文件，見第四節）
```

每個資料夾放一個 `README.md` 當該區索引（列出子頁＋一句話說明）

## 四、舊文件怎麼處理

**留在原處、不改名**（流程文件、被 AGENTS.md／腳本／記憶寫死路徑的，或腳本會自動寫入的）：

`README.md`（改成指向 `總覽.md` 的短頁）、`agent-workflow.md`、`launch-plan.md`、`feature-backlog.md`、`test-walkthrough.md`、`external-review.md`、`batch-usage-log.md`、`knowledge-progress.md`、`knowledge-roadmap.md`、`positioning.md`、`review-checklist.md`、`uptodate-scan.md`（腳本產生）、`image-license-review.md`（腳本產生）、`guideline-watchlist.md`、`wrap-up-plan.md`、`specs/`、`sources/`、`archive/`

- 這些檔的內容可以被新頁**引用**（連過去），但不要搬內容進來後刪掉
- `positioning.md` 是知識庫寫作範本的正本（AGENTS.md 指定）：`知識庫/寫作規範.md` 寫摘要並連過去，不要複製全文

**內容併進新頁後移到 `docs/archive/docs-2026-12/`**（說明型文件）：

| 舊檔 | 主要去處 |
|---|---|
| `spec.md` | 網站各區（它是最早的功能規格，多半過期，只取仍正確的部分） |
| `database-guide.md`、`database-migrations.md`、`supabase-budget.md`、`deploy-size-plan.md`、`cloudflare-anti-crawl.md` | 網站/基本運作 |
| `hint-system.md` | 網站/提示 |
| `search-audit.md` | 網站/閱讀/搜尋 |
| `knowledge-tables.md`、`knowledge-question-alignment.md` | 知識庫/表格、知識庫/與題目對照（也連到網站/閱讀/比較表） |
| `ui-system.md`、`ui-library.md`、`ui-audit-2026-10-28.md`、`motion-audit-2026-10-28.md` | 網站/UI（ui-system 的規則是正本，合併成 `網站/UI/設計規範.md` 等；兩份 audit 只取仍有效的結論，其餘留 archive） |
| `mobile-development-login.md` | 網站/基本運作/登入（開發診斷部分可留 archive） |
| `new-sitting-import.md` | 網站/題目/新梯次匯入 |

- 移動後，**全 repo 搜尋舊路徑**（`docs/`、`src/`、`scripts/`、`database/`、`AGENTS.md`、`content/knowledge/README.md`），改成新路徑；程式只改註解
- `ui-system.md` 被 `scripts/check-ui.mjs`、`src/app/globals.css` 註解引用；`docs/archive/specs-2026-12/` 裡的設計規格也會被程式註解引用，那些保持在 archive 不動
- 不確定該不該搬的，先留原處，寫進回報

## 五、每一頁的固定格式

```markdown
# <功能名>

> 對應程式：`src/...`、`src/...`（實際讀過的檔，相對 repo 根目錄）
> 改了要連帶更新：[收藏本](../收藏/收藏本.md)、[同步](../同步/README.md)
> 最後核對：2026-12-xx（依程式 commit <短 hash>）

## 是什麼
一兩句

## 出現在哪
- 每個出現的頁面＋位置（電腦／手機不同就分開寫）

## 規則
- 什麼情況怎樣（例：答錯後不能標不確定、到期幾天後再出現）

## 資料存哪
- 跟帳號走（Supabase 哪張表／哪個函式）、只存這台（localStorage 鍵名）、靜態檔（public/content-data/…）
- 3,000 人時的讀寫量（舊文件有寫就沿用並核對；沒有就寫「未估」）

## 常見問題（選填）
```

- 「對應程式」要給第六節的檢查腳本讀，格式固定：一行、反引號包路徑、頓號分隔，可用資料夾（結尾 `/`）
- 「改了要連帶更新」只列真的有關聯的頁（例：題數口徑改了 → 章節頁、科目頁、做題統計都要更新）

`docs/總覽.md`：

1. 一段話說明這套文件怎麼用（網站／知識庫兩大入口、流程文件在哪）
2. 兩張入口表：網站各區、知識庫各區（連到各資料夾 README）
3. 「名詞表」：站內常用詞一句話解釋（主章、跨章收錄、考點、梯次、範圍、立即對答、不確定、錯在哪、間隔複習、知識面板、DEV 模式…）
4. 流程文件索引（第四節留在原處的那些）

`docs/網站/總覽.md`：功能地圖一張表，欄位：區｜功能｜一句話｜出現在哪（主要頁）｜要登入嗎｜資料存哪｜說明頁連結

## 六、兩支腳本

### 1. `scripts/docs-sync-check.mjs`（改程式時提醒更新哪幾頁）

- 讀 `docs/網站/**`、`docs/知識庫/**` 每頁的「對應程式」行，建立「程式路徑 → 文件頁」對照
- 用法：`node scripts/docs-sync-check.mjs`（預設比 `main...HEAD` 加上未 commit 的改動）、`--base <ref>`、`--files a,b`
- 輸出：改到的程式 → 應該檢查的文件頁（含那頁的「改了要連帶更新」）；同一批也改了那頁的就標「已更新」
- 另外檢查：對應程式裡的路徑不存在 → 列出（文件過期）；有功能頁沒寫對應程式 → 列出
- 結束碼一律 0（提醒，不擋）
- 寫進 `agent-workflow.md`：第四節回報格式加一項「`docs-sync-check` 輸出與更新了哪些頁」，第五節部署前檢查加一行

### 2. `scripts/knowledge-status.mjs`（產生知識庫製作狀況）

- 產生 `docs/知識庫/總覽.md` 裡兩個標記之間的區塊（`<!-- status:start -->`…`<!-- status:end -->`），其餘文字手寫
- 內容至少：
  1. 篇數：依分類（`content/knowledge/<分類>/`）、依領域；有沒有對到章節（讀 build-knowledge 已產生的資料，或 `content/knowledge/chapter-section-overrides.json` 等）
  2. 圖片：`public/knowledge-images/` 總張數、credits.json 登記數、各授權張數（CC BY-SA 要日後替換的數量，對 `image-license-review.md`）、標籤疊加圖數
  3. **待審核、待製作的圖**：先查專案裡實際用什麼記錄（`knowledge-progress.md` 的需確認清單、頁內的佔位語法、`review-checklist.md`、`docs/archive/rounds/` 的「圖待審核」）。有一致的記法就統計；**沒有就不要硬湊**，在回報提出一個以後可以統計的記法（例：credits.json 加 `status: draft|review|done`，或頁內 `::figure-todo`），由 Opus／使用者決定
  4. 表格數、與考題對照的覆蓋（若現有資料有）
- 用法：`node scripts/knowledge-status.mjs`（直接改寫該區塊）；`--check` 只比對、過期就列出
- 把它加進 `package.json` 的 `scripts`（例 `"docs:status"`），**不要**掛進 `build`

## 七、要特別寫清楚的幾頁（使用者點名過）

1. **題數口徑**：站內每一種「XX 題」各指什麼（歷年、範圍內、主章、跨章收錄、相關、有相關考題、符合 XXX 題、今天該複習、錯題數…），各出現在哪、怎麼算，對照表
2. **提示**：所有 hint、提示小卡、登入提示、toast、更新通知，出現在哪、何時出現、關掉後記在哪、會不會再出現
3. **同步**：哪些東西跟帳號（跨裝置）、哪些只存這台（localStorage／sessionStorage 鍵逐一列）、換裝置或另一台改了之後多久會看到（例：收藏本頁一進去就對齊、分頁在背景 30 分鐘以上回前景重抓）
4. **未登入能做什麼**：守住「只能看與試答、存下來的要登入、模擬考例外、AI 金鑰登出清除」，逐功能列
5. **返回規則**：`src/lib/nav-history.ts`、`use-back-link.ts`、`BackOverride.tsx` 的實際規則白話化
6. **基本運作/額度與容量**：Supabase 免費額度、目前用量（launch-plan 第三節 12-11 容量追查）、每個功能 3,000 人的讀寫量、考季訂 Pro

## 八、交件與回報

寫 `docs/specs/reports/report-docs-reorg.md`（中文）：

1. 最終目錄樹（含每頁一句話）
2. 舊檔去處表（搬進哪頁、移到 archive、留原處）
3. **差異清單**：舊文件寫的 vs 程式實際（哪頁、哪句、程式根據）
4. **待確認清單**：程式看不出來、需要使用者或 Opus 決定的
5. 改了哪些路徑引用（檔案清單）
6. 兩支腳本的用法與一次實際輸出（`knowledge-status` 的區塊、`docs-sync-check --base HEAD~5` 之類的範例）
7. 檢查：`grep` 確認沒有指向已搬走檔案的連結（寫一個小檢查或用 `rg`，把指令與結果貼上）

做完停下來，不合併、不 push，等 Opus 審
