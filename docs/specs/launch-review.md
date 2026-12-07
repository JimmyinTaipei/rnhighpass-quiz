# 發布前總檢查（程式＋內容）與之後的順序

> 建立：2026-12-07（批次 3～7 已上線，原 pre-launch-batches 已刪，全文見 git 歷史 638144f）
> 流程照 [agent-workflow](../agent-workflow.md)；檢查類一律**只記錄、不改程式**，Opus 讀完回報再分類成修正批次
> 12/20 功能凍結前要跑完 R1～R3 與修正；內容審查與個人筆記不擋發布

## 一、順序

| # | 什麼時候 | 線 | 誰 | 做什麼 |
|---|---|---|---|---|
| 1 | 現在 | d（3200） | Neon **extra high** | **R1 安全、個人資料、資料正確性**（第二節），只記錄 |
| 1' | 同時 | s1（不開 dev server） | Neon high | **C-1、C-2 內容正確度**（第三節），只記錄、列給使用者決定 |
| 2 | R1 回報後 | d | Neon medium／high | 批次 8：R1 修正 → 審核 → 部署 |
| 3 | 批次 8 後 | d（3200） | Neon high | **R2 操作流程、UI、無障礙、手機**，只記錄 |
| 4 | R2 後 | d | Neon high | **R3 效能與成本、上線準備、維運、程式健康**，只記錄（R2、R3 可合成一個 prompt 依序做） |
| 5 | R2、R3 回報後 | d | Neon medium | 批次 9：R2＋R3 修正 → 部署；使用者說了再跑 E-1（測試帳號走站） |
| 6 | 使用者決定後 | 題庫 repo | Neon high | 內容修正：照使用者在 C-1、C-2 清單的決定改，匯出、部署 |
| 7 | 12/20 | Opus | — | 功能凍結：之後只修錯 |
| 8 | 凍結後或發布後 | d | Neon extra high | **U1 個人筆記**（[personal-notes-plan](personal-notes-plan.md)），dev mode 先測；開放前再跑一次 R1 的 A、B 兩組（只看筆記的新程式） |

為什麼這樣排：

1. **安全與個人資料先**：發布當天就公開給學生，這組出事影響最大、修起來也最花時間；放第一個才有時間修
2. **內容審查和 R1 同時跑**：內容審查不碰程式、不開 dev server，在 s1 讀檔就好；結果要使用者一題一題決定，越早開始越好。審查只做「最常考、最容易錯」的部分，其餘發布後慢慢做
3. **個人筆記放最後**：要新增 Cloudflare D1、新的登入驗證與寫入路徑，還要改題目頁（所有人都會用到的元件）。在檢查與修正期間加進來，等於邊檢查邊產生新問題；而且它本來就不綁發布日。凍結後在 dev mode 做，正式使用者完全看不到，發布後測夠了再開
4. R2、R3 可以排在一起：都是 high、都要截圖或量測，同一條線依序做

## 二、程式總檢查（R1～R3）

共通規則：

1. 以 main 最新 commit 為準，回報開頭寫 SHA；每條用 [external-review](../external-review.md) 第三節 A 的格式（嚴重度、檔案:行號、問題、重現、建議修法），最後列實際讀過的檔案
2. 第四節「已知、已決定不修」不用再報
3. **正式環境只做唯讀的確認**（curl、看回應標頭、未登入讀頁面）；要寫入才能證明的（偽造請求、改別人資料），在本機 dev server＋自己的測試資料試，或寫「理論」附步驟，**不要對正式 Supabase 寫入**
4. 每組先列「檢查了什麼」再列問題；某組沒發現問題也要寫「檢查過、沒問題」與看了哪些地方
5. 嚴重度分 高／中／低，另外標「發布前必修」或「可發布後」

### R1　安全、個人資料、資料正確性（Neon extra high）

**A 安全性**

1. 登入：`auth/callback` 的轉址參數（open redirect）、cookie 屬性、session 過期與 refresh
2. 授權：每個 server action、`/api/*`、`admin/*` 是否在伺服器端驗身分與角色，參數是否驗格式；Supabase RLS 與 `security definer` 函式（`database/migrations/`）有沒有能讀寫別人資料的路
3. 注入與 XSS：`dangerouslySetInnerHTML`、Markdown／HTML 轉換、搜尋字串、網址參數回顯
4. CSRF 與來源檢查：server action 與 route handler
5. 秘密：`.env*` 哪些帶 `NEXT_PUBLIC_`、client bundle 裡有沒有不該有的金鑰（build 後 grep `.next/static`）、git 歷史有沒有提交過金鑰
6. 回應標頭：CSP、HSTS、`frame-ancestors`／`X-Frame-Options`、`Referrer-Policy`、`Permissions-Policy`（之後 U2 要靠 CSP 保護金鑰，現在先列現況）
7. 濫用：問題回報（寄信）有沒有頻率限制、`record_answers` 等 RPC 能不能被大量呼叫拖垮額度、`/api/me` 與 `/api/tables` 是否可被當成放大攻擊
8. 正式環境：`/dev/*`、`/admin/*`、dev mode、`?sim=` 參數對一般使用者有沒有暴露任何東西；exam 子網域
9. 套件：`pnpm audit --prod` 高、中風險列出（只列，不升級）

**B 個人資料與隱私**

1. 實際收集與存放的資料（Supabase 各表、localStorage、cookie）逐項對照隱私頁
2. 「刪除我的所有紀錄」：每張有個人資料的表都刪到了嗎；刪完再整理頁面會不會被本機暫存（作答 outbox、guest plan）補寫回去
3. **同一台裝置換帳號**：A 登出、B 登入時，A 的本機資料（outbox、guest plan、最近測驗、閱讀位置）會不會寫進 B 的帳號或顯示給 B
4. 錯誤訊息、console、伺服器 log 有沒有印出 email、token、使用者 ID
5. 第三方請求：頁面有沒有連到我們以外的網域（字型、分析、圖片）

**C 資料正確性**

1. 作答寫入：outbox 重送、斷網、兩個分頁同時交卷、重複送出、交卷途中關頁
2. 統計、首頁目標卡、錯題、今天該複習：時區（台北）、跨日、跨月、空資料、超過 1 年的資料
3. 國考目標與學校考試：建立、封存、重新啟用、刪除、過期的狀態轉換；未登入暫存登入後同步（重複、衝突）
4. 收藏：題目、知識頁、表格（`kb-…` 與 `tbl_…` 共用）新增刪除的一致性
5. 跑現有測試：`scripts/test-*.ts` 全部、`node scripts/verify-static-content.mjs`，結果寫進回報

### R2　操作流程、UI、無障礙、手機（Neon high）

**D 操作流程與邊界**：每個主要流程（做題、交卷、錯題、收藏、目標、搜尋、知識頁、比較表、模擬考）在這些狀態各走一次——未登入、剛登入、session 過期、新帳號沒有資料、資料很多；返回鍵、重新整理、連點、不存在的 ID 與網址、載入中與錯誤畫面、空狀態文案。登入後的畫面用 `/dev/*` 預覽

**E 一致性與文案**：同一個東西各頁長一樣（launch-plan 第六節原則 2：題目來源、題數、按鈕、卡片）、只用 token（`node scripts/check-ui.mjs`）、深色模式、介面文字（全形標點、用語一致、學生看得懂、沒有內部代號）

**F 無障礙**：只用鍵盤走完做題與知識頁、焦點看得到、`aria` 標籤、標題層級、對比（淺深色 ≥ 4.5:1）、觸控目標 ≥ 44 px、`prefers-reduced-motion`

**G 手機與裝置**：390×844、iPad 1180×820／820×1180、`?sim=standalone`；Safari 常見問題（100vh、輸入框放大、彈性捲動、底部安全區）、橫向

截圖用 `scripts/shot.mjs --out docs/specs/reports`，檔名 `r2-<組>-<頁>-<寬>-<淺深>.png`

### R3　效能與成本、上線準備、維運、程式健康（Neon high）

**H 效能**：`next build`＋`next start` 用 Lighthouse 行動版量首頁、知識頁、考點地圖、做題頁、搜尋（3 次取中位數），和 F-14 的數字比；前 5 大 chunk

**I 成本與容量**：3,000 人時每天的 Supabase 讀寫、egress、Worker 請求與 CPU；`node scripts/supabase-usage-audit.mjs --strict`；部署大小和 [deploy-size-plan](../deploy-size-plan.md) 的上限還差多少；每年新增一梯次後的成長

**J 上線準備與 SEO**：發布當天拿掉 noindex 的步驟（launch-plan 第四節）是否完整、`robots.txt`、`sitemap`、canonical、Open Graph 圖與標題、各頁 title／description、404 與 500 頁、`manifest`；exam 子網域要不要被收錄

**K 維運與韌性**：Supabase 連不上或變慢時，靜態頁（知識頁、題目）還能不能看、錯誤訊息是否友善；錯誤有沒有地方看得到（Cloudflare log）；備份還原步驟能不能照著做；部署出錯時怎麼回到上一版（`wrangler rollback`）寫在哪

**L 程式健康**：沒用到的檔案與匯出、重複邏輯、`any` 與 `as` 強轉、`pnpm lint` warning、依賴版本落後很多的、測試缺口（哪些核心邏輯沒有 `scripts/test-*`）。只列建議，**發布前不做大重構**

**M 內容建置**：`verify-static-content`、`check-links`、`python3 scripts/image-license-review.py`（圖片授權有沒有新的未確認）、題數口徑抽查 3 章

### R1 prompt

```
你是 rnhighpass-quiz（護理國考測驗網站，Next.js 16＋Cloudflare Workers＋Supabase）的資安與資料檢查員，這次只記錄問題、不改程式、只 commit 回報。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/agent-workflow.md（全部）
2. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/specs/launch-review.md 第二節「共通規則」與「R1」
3. docs/external-review.md 第三節 A（格式）、第四節（已知不修）
在 ../rnhighpass-quiz-d（git status --short 必須是空的），git checkout -B r1-audit main，port 3200（需要時才開 dev server，用完就關）。
依序做 A、B、C 三組，回報寫 docs/specs/reports/report-R1-<日期>.md：開頭寫 main 的 SHA，每組先列檢查了什麼再列問題，最後一節「發布前必修」清單。
正式 Supabase 只能讀，不要寫入；要寫入才能證明的寫「理論」附步驟。做完停下來等審核。
```

### R2＋R3 prompt（批次 8 部署後）

```
你是 rnhighpass-quiz 的檢查員，這次只記錄問題、不改程式，只 commit 回報、截圖與量測結果。
先讀 /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/agent-workflow.md（全部）與 docs/specs/launch-review.md 第二節「共通規則」「R2」「R3」；docs/ui-system.md。
在 ../rnhighpass-quiz-d（git status --short 必須是空的），git checkout -B r2-r3-audit main，port 3200。
先做 R2（D～G），寫 docs/specs/reports/report-R2-<日期>.md 並 commit；再做 R3（H～M），寫 report-R3-<日期>.md 並 commit。
next build／next start 量效能前先關 dev server；一次只開一個。做完刪 .next，停下來等審核。
```

## 三、內容正確度審查（C-1、C-2 發布前；C-3、C-4 發布後）

原則（同 [guideline-watchlist](../guideline-watchlist.md)「怎麼查」）：**國考答案不改**；頁面寫國考答案與現行指引並列；所有修改**先列清單給使用者決定**，不直接改。題庫 repo（多保命護理分章）開工前 `git status --short` 要空

| 代號 | 內容 | 範圍 | 什麼時候 |
|---|---|---|---|
| C-1 | **題目答案與詳解一致性**：詳解的結論和考選部答案不一致、詳解講的選項字母或內容和題目對不上、更正答案／一題多答／送分題沒標示 | 先用腳本機械比對全部題目（詳解中出現的選項字母 vs 答案），再由 Neon 讀被標出來的題目判斷；近 5 年優先 | 發布前 |
| C-2 | **知識頁高風險內容**：藥物劑量、檢驗參考值、切點、時間、公式 | 依被考題引用數排前 40 篇＋review-checklist 第四節「待核對」；每條寫出處（課本、指引、考選部答案） | 發布前 |
| C-3 | 指引新版：guideline-watchlist「優先」6 項 | 只查官方網站最新版、列差異 | 發布後 |
| C-4 | C2 表格對照 178 筆 review 複核（backlog 8b③） | — | 發布後 |

使用者自己要做的：review-checklist 第一節「需要你決定」4 項（要對課本原文）

回報：`docs/specs/reports/report-C-1-<日期>.md`、`report-C-2-<日期>.md`，一條一列：題號或頁面 slug＋段落、現在寫什麼、問題、依據（出處與頁碼／網址）、建議改成什麼、把握度（高／中／低）。使用者在每列後面寫「改／不改／再查」

### C-1、C-2 prompt

```
你是 rnhighpass-quiz（護理國考測驗網站）的內容審查員，這次只記錄、不改題目與知識頁、只 commit 回報與掃描腳本。
先讀：
1. /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/docs/agent-workflow.md（全部）
2. docs/specs/launch-review.md 第三節
3. docs/guideline-watchlist.md「怎麼查」、docs/review-checklist.md 第四、五節
在 ../rnhighpass-quiz-s1（git status --short 必須是空的），git checkout -B c-content-review main；不要開 dev server。題庫 repo（/Users/jimmy/Projects/多保命護理分章，git status --short 必須是空的）只讀。
先做 C-1：寫腳本機械比對（放 scripts/content-review/），列出被標出來的題目，再逐題判斷，寫 docs/specs/reports/report-C-1-<日期>.md，commit。
再做 C-2：寫 report-C-2-<日期>.md，commit。
每條都要有依據；沒把握的標「低」不要猜。做完停下來等審核。
```
