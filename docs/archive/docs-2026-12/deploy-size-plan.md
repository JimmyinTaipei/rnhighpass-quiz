# Worker 大小超限：改打包方式的計畫

> 2026-10-27 建立。狀態：**已上線(版本 7925bdc4，知識頁 SSG)**
>
> 2026-12-08 起的部署指令（上傳預覽版 → 切正式 → 退回）見文末「部署流程（批次 17）」

## 問題

- 16e 部署失敗：Cloudflare Worker 未壓縮上限 64 MiB，`.open-next/server-functions/default/handler.mjs` 約 59–61 MB
- 原因：知識庫資料用 `import` 打包進 Worker
   1. `src/data/knowledge/articles/*.json`(396 篇)23 MB，經 `loaders.ts` 的動態 import 載入
   2. `search.json` 5.4 MB(只有 `/learn` 搜尋用 `searchKnowledge`)
   3. `index.json` 3.4 MB(很多元件同步使用 `knowledgeIndex`，先不動)
- 線上目前是 16a 版本 **ed3095ba-3735-480f-abf9-4d11d6f9345e**(2026-10-27 03:08 UTC)

## 做法

### 第一階段：文章 JSON 移到靜態資產(主要效果)

1. `scripts/build-knowledge.mjs`：文章 JSON 改輸出到 `public/knowledge-data/articles/<slug>.json`；`loaders.ts` 改成只輸出 slug 清單(不再 import JSON)
2. `src/lib/knowledge/index.ts` 的 `loadArticle(slug)`(本來就是 async，呼叫端不用改)
   1. Cloudflare 上：`getCloudflareContext().env.ASSETS.fetch(...)` 讀檔
   2. 本機 `next dev`：直接用 fs 讀 `public/` 的檔案
   3. 讀不到 → 回傳 null(頁面顯示 404，不會整站壞掉)
3. 同一請求內快取，避免同頁重複讀
4. 預估 handler 從 ~60 MB 降到 ~37 MB

### 第二階段：搜尋索引也移出(小改動，一起做)

- `search.json` 同樣放到 `public/knowledge-data/`，`searchKnowledge` 改成 async，只有 `/learn/(browse)/page.tsx` 一處要加 `await`
- 預估再降 5 MB，handler 約 32 MB；之後每輪新增內容都不會讓 Worker 變大

### 不動的部分

- `index.json`、題目對照、taxonomy 等仍打包(用的地方多、檔案小)
- 網址、頁面內容、登入規則都不變

## 影響

- 內容與功能：使用者看到的一樣
- 速度：開文章多一次讀檔(第一次約 10–50 ms，有快取後幾 ms)；Worker 變小，冷啟動應該變快；**部署後實測**
- 公開性：知識頁本來就公開(只有「練相關題」要登入)，但 JSON 原始檔會有固定網址，比較容易被整批下載；如果在意，之後可改成只有 Worker 能讀的方式(R2 或 KV)
- 模擬考站(exam.rnhighpass.com)共用同一份程式：模擬考模式不使用知識頁，影響很小，但要另外確認

## 修改前的預防

1. **先提交目前的內容**：從上一個提交「第10~12輪前置作業」之後，有約 340 個檔案(第 10–16 輪的知識頁與資料)還沒提交；改程式前先提交，萬一要退回程式，內容不會一起不見(**要使用者同意才提交**)
2. **另開分支**做程式修改，主分支保持可部署的狀態
3. **記下線上版本** ed3095ba：部署後出問題可以用 `wrangler rollback ed3095ba-3735-480f-abf9-4d11d6f9345e` 退回
4. **先在本機測**：`next dev` 測 fs 讀取；`pnpm cf:preview`(wrangler dev)測 ASSETS 讀取，確認 handler 大小降下來再部署
5. **部署前確認硬碟可用空間 ≥ 10 GB**
6. **部署後檢查**
   1. 396 篇 `/learn/<slug>` 全部回 200(用腳本逐篇跑)
   2. 側邊面板 `/k/<slug>`、嵌入段落、搜尋、`/learn/<slug>/quiz` 登入導向
   3. 模擬考站首頁
   4. 實測幾篇的回應時間，和改前比較
7. 有任何一項失敗 → 立刻 rollback，再查原因

## 進度

| 步 | 內容 | 狀態 |
|---|---|---|
| 0 | 規劃(本檔) | ✅ 2026-10-27 |
| 1 | 提交目前內容(7c91d9b，已推到 GitHub)、開分支 claude/knowledge-assets | ✅ 2026-10-27 |
| 2 | 第一、二階段修改：build-knowledge 輸出到 public/knowledge-data、article-slugs.ts 取代 loaders.ts、data-files.ts(ASSETS／本機讀磁碟)、loadArticle 加快取、searchKnowledge 改 async、next.config 排除檔案追蹤 | ✅ 2026-10-27 |
| 3 | 測試：型別檢查通過；next dev 文章、搜尋、嵌入、404 正常；OpenNext 建置 handler **59 MB → 20.4 MB**；wrangler dev 396 篇全部 200 且含標題(本機中位數 213 ms)、搜尋、/k 面板、Apgar 嵌入、/quiz 登入導向(307)正常；不存在頁面回 200 是原本就有的行為(線上舊版也一樣) | ✅ 2026-10-27 |
| 4 | 部署、檢查、實測速度(改前線上基準：20 篇中位數約 3.4 秒；17b 部署前實測 2.9 秒) | ❌ 6ab748bf 全站 1102 已 rollback → ✅ 2026-10-27 改 SSG 後部署 **7925bdc4**，403 篇全部 200，中位數 1.10 秒 |

### 17b 部署失敗的調查(2026-10-27)

- 用 `opennextjs-cloudflare upload` 上傳不切流量的預覽版測試：新版前約 35–45 次請求正常(中位數 0.5 秒，比舊版快)，之後**每個請求都失敗**，連首頁也是；之後放慢到每 3 秒一次仍全部失敗
- 同一頁重複請求也一樣在約 45 次後失敗 → 不是讀到不同文章造成
- 拿掉跨請求文章快取(64 篇)改成只在同一請求內去重，**沒有改善**(已還原，沒提交)
- 舊版 ed3095ba 的預覽網址跑同樣 150 次：全部正常(3 次超限)
- GraphQL 分析：新版失敗的請求 CPU 中位數都剛好 **10 ms**(Workers 免費方案的每次請求 CPU 上限)；新版成功請求 CPU 中位數 65–109 ms；舊版成功請求 CPU 中位數約 900 ms(多半是 60 MB 腳本的冷啟動)，偶有在 2,010 ms 超限
- 推測：帳號是 Workers 免費方案(每請求 10 ms CPU，平時容許超出、超出太多就開始強制)，新版在短時間大量請求後被強制限制；**尚未確認方案**(API 權杖沒有讀取訂閱的權限)
- 慢速(每 6 秒一頁)也會被擋，越跑失敗越多 → 確定是免費方案 CPU 上限(使用者確認 Cloudflare 與 Supabase 都是免費版)

### 解法：知識頁改成預先產生(SSG)(2026-10-27 上線，版本 7925bdc4)

1. `/learn/[slug]`：`dynamic = "force-static"`、`dynamicParams = false`、`generateStaticParams` 產生全部文章；題目在 build 時向 Supabase 查好
2. 外框不再讀 cookie：新增 `/api/me`(登入、名稱、admin、dev mode)與 `ViewerProvider`(瀏覽器端讀取，登入登出時重新讀)；`UserStatus`、`DevBanner` 改成用戶端元件；`QuestionCard` 的登入與 dev mode 改成「props 或 useViewer()」；`DevToggle` 切換後呼叫 refresh
3. `open-next.config.ts`：`staticAssetsIncrementalCache`＋`enableCacheInterception`(預先產生的頁從靜態資產讀，在載入 Next 前就回應)
4. `proxy.ts` matcher 跳過 `/learn/<slug>`、`/k/`、`/knowledge-data/`(`/learn/<slug>/quiz` 仍經過)
5. 結果：每請求 CPU 中位數 **11 ms**(P90 20 ms，原本 65–109 ms)，預覽版與正式站各跑全部 403 頁都 200；20 頁速度中位數 **1.10 秒**(部署前 2.88 秒)
6. 取捨：
   1. 知識頁的題目內容是 build 當下的，題目或詳解改了要重新部署才會更新
   2. 本機 `next dev` 的知識頁網頁編輯(editSlug)需要伺服器端 dev mode，靜態頁拿不到，**目前不能用**；題目卡的編輯表單仍可用(看 useViewer)
   3. 登入狀態在頁面載入後才出現(先顯示骨架)
7. 部署流程改為：`npx opennextjs-cloudflare build` → `npx opennextjs-cloudflare upload -- --tag=...`(預覽網址測試) → `npx wrangler versions deploy <id>@100`


### 表格閱讀／收藏與手機登入發布（2026-11-02）

- 程式 commit `f0f5385`，Worker `f7614464-4da9-49fb-87e7-e778ceffa957`，100% 流量；部署時間（台北）：2026-11-02T00:10:40.155633+08:00
- 建置使用本機 Node 22.19.0，2,528 個靜態頁面（404 篇知識頁、2,097 個知識表格頁）；12 項測試、型別與修改檔案 ESLint 通過
- handler 24.48 MiB；Wrangler 總上傳 34,760.40 KiB、gzip 6,824.87 KiB；靜態資產約 722 MiB／5,201 個異動檔，無單檔超過 25 MiB
- 預覽與正式站各 443 項檢查通過：文章／表格 H1、既有入口、表格索引 2,097 筆、API 回應及未登入導向不指向 0.0.0.0
- 題庫正式網址：https://rnhighpass-quiz.jimmyni312.workers.dev。`rnhighpass.com` 是另一個既有靜態分章題本網站，`/learn` 不屬於本 Worker；本輪未變更 DNS 或自訂網域
- 前一正式版本 `eec4f4c9-4356-4df0-859d-5224265856d0` 保留，可在必要時以 versions deploy 回復


### 搜尋範圍與閱讀操作發布（2026-11-03）

- 程式 `73dedeb` 已推送 main；Worker `5ee175f7-2f83-4278-a82b-ee5b22af9986`，台北 10:52 切換 100% 流量
- Node 22.19.0 建置 2,529 個靜態頁面；handler 約 25 MiB，Wrangler 上傳 34,884.00 KiB／gzip 6,851.57 KiB
- 29 項回歸與修改檔案 ESLint 通過；預覽、正式各 451 項 HTTP 檢查通過，詳見 [搜尋紀錄](search-audit.md#發布2026-11-03)
- 正式網址：https://rnhighpass-quiz.jimmyni312.workers.dev；前版 `f7614464-4da9-49fb-87e7-e778ceffa957` 保留，模擬考站未變更
- 搜尋等待畫面、返回閱讀位置與手機手感仍待人工驗收；其他知識頁 UI 修改留在工作區，未納入本次產物

## 部署流程（批次 17，2026-12-08）

部署拆成兩步：先上傳預覽版（不影響正式站），確認後再切正式。指令寫在 `scripts/cf-deploy.mjs`，`NODE_OPTIONS=--max-old-space-size=8192`、`CLOUDFLARE_ACCOUNT_ID` 腳本會自動帶（shell 已設定就用 shell 的；8 GB Mac 可先 `export NODE_OPTIONS=--max-old-space-size=6144`）

### 事前準備（一次就好）

- `.env.local` 加一行 `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY=<openssl rand -base64 32 產生的值>`
   1. 主工作區與固定部署 worktree（`../rnhighpass-quiz-deploy`）的 `.env.local` 要放**同一個值**，不要 commit、不要貼到聊天或文件
   2. 這個金鑰是 Server Action ID 的鹽，也用來加密 Server Action 的閉包變數；固定之後沒變的頁面每次建置都一模一樣，上傳時會被 Cloudflare 跳過
   3. 沒設也能部署，只是照舊全部重傳（build ID 退回 Next 預設的隨機值）
   4. 換金鑰（例如懷疑外洩）＝下一次部署全部重傳一次、開著舊分頁的人按 Server Action 會失敗一次（和以前每次部署一樣），沒有其他影響

### 一般部署

1. `pnpm cf:upload`：建置＋上傳預覽版，最後印出建置與上傳秒數、上傳檔數、**Version ID**、**預覽網址**（tag 是 git 短 SHA，工作區有未 commit 改動時加 `-dirty`）
2. 用預覽網址逐頁檢查（照以前的部署檢查清單）
3. `pnpm cf:publish <Version ID>`：把正式流量 100% 切到這個版本（約 1 秒）；沒給 ID 會印用法並結束，不會自動選最新版
4. 部署後跑 `pnpm clean:build` 清建置檔（`cf:upload` 不會自動清，方便預覽有問題時重新上傳）

考場站（exam.rnhighpass.com，`SITE_MODE=mock`、`--env exam`）：`pnpm cf:upload:exam` → `pnpm cf:publish:exam <Version ID>`

### 什麼時候還用 `pnpm cf:deploy`

- 舊指令 `cf:deploy`（建置＋直接上線＋清建置檔）保留不動，適合不需要先看預覽、改動很小、想一步做完的情況
- 一般部署建議用兩步流程：預覽確認過才切正式，出問題時正式站完全沒被碰到

### 退回

- `pnpm cf:rollback`（考場站 `pnpm cf:rollback:exam`）：列出最近 5 個版本與目前正式版本，印出退回指令範例，不會自動執行
- 要退回時跑 `pnpm cf:publish <舊版本 ID>`（Cloudflare 保留最近 100 個版本可退回）

### 為什麼能少傳

- 12-08 以前每次建置 build ID 都是隨機的，2,264 個預產生頁快取（`cdn-cgi/_next_cache/<buildId>/…`，每頁的 HTML＋RSC）的內容都含 build ID；Server Action ID 也每次隨機，牽動約 30 個 js 檔名，所以就算只改一題，約 2,300 個檔案都要重傳
- 現在 build ID 由「會進到 js 的輸入」算出雜湊（`src/`、套件、設定檔、環境變數、Server Action 金鑰，見 `scripts/build-id.mjs`）；題目（`public/content-data`）、知識頁全文（`public/knowledge-data`）、圖片與 `content/` 不算進去
- 所以只改題目或知識頁時 build ID 不變，只有用到那些資料的頁面會變；改程式時 build ID 會變，全部頁面照舊重傳（這是正常的）
- Cloudflare 依檔案內容雜湊判斷要不要上傳，所以只傳真的有變的檔案
- 注意：如果之後在 `src/` 直接 `import` `public/` 底下的檔案，`build-id.mjs` 會自動把 `public/` 也算進 build ID（改題目就又會全部重傳，但不會出錯）
- 量測數字與安全性說明見 `docs/archive/specs-2026-12/reports/report-17.md`

