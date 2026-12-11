# 批次 17 回報：部署拆成上傳與切正式、只上傳真正有變的檔案

> 2026-12-08，Opus medium，分支 `b17-deploy-speed`（worktree `../rnhighpass-quiz-h`，從 main 0bd29be）
> 有 upload 預覽版量時間，**沒有 publish**；沒碰 Supabase、沒改網站功能與畫面

## 結論

- 只改一題詳解時：**上傳 14 個檔、上傳階段 45 秒**（12-08 批次 16 是約 2,300 個檔、161 秒）
   1. 靜態檔本身只花 2.4 秒，剩下約 31 秒是上傳 Worker 程式本身（每次都要傳，省不掉）
   2. 建置時間不變（約 3–4.5 分鐘），這包沒有處理建置速度
- 每次都重傳的原因有兩個，第二個規格沒預料到
   1. **build ID 每次隨機**：嵌在全部 2,264 個預產生頁快取裡
   2. **Server Action ID 每次隨機**：Next 用「Server Action 加密金鑰」當雜湊的鹽，金鑰沒指定就每次隨機產生，連帶約 30 個 js 檔改名，而每頁 HTML 都引用這些 js
- 做法：`generateBuildId` 改成依「會進 js 的輸入」算雜湊，再加上在 `.env.local` 固定 `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`
- 和規格不同的地方：build ID **不把 `public/`、`content/` 算進去**（理由見第二節），否則改一題時 build ID 也會變，又全部重傳（實測 2,260 個）
- **要讓新流程有效果，需要你在 `.env.local` 加金鑰**（見第六節）；沒加也能部署，只是照舊全部重傳

## 一、改動前的量測（同一個 commit 連續建置兩次）

用 `scripts/asset-manifest.mjs` 列出 `.open-next/assets` 的每個檔加 SHA-256。另外發現預產生頁快取在 build 時放在 `.open-next/cache/<buildId>/`，upload 時才由 OpenNext 複製到 `assets/cdn-cgi/_next_cache/`（`@opennextjs/cloudflare/dist/cli/commands/populate-cache.js:534`），所以清單腳本把它們一起算進去。1,055＋2,264＝3,319 個，正好等於 12-08 的「上傳 2,293＋跳過 1,025」（3,318）

Cloudflare 判斷要不要上傳，是看**檔案內容**的雜湊（內容的 base64 加上副檔名，算 BLAKE3），和路徑無關（`wrangler-dist/cli.js` 的 `createFileHasher`）。所以比較時把路徑裡的 build ID 統一換掉，再看「B 的內容在 A 裡沒出現過」的數量

| 類型 | 檔數 | 內容不同 | 新增／刪除 | 例子 |
|---|---:|---:|---:|---|
| 預產生頁快取 `.cache`（每頁的 HTML＋RSC） | 2,264 | 2,258 | 0 | `…/$/dev/favorites.cache`、`…/$/_global-error.cache`、`…/$/dev/mistakes.cache` |
| `_next/static` js | 74 | 0 | 30／30（改檔名） | `chunks/077zr1ij_-yhe.js`、`chunks/09ayi323yeeim.js`、`chunks/0gtby79sjnzv1.js` |
| `_next/static` css | 2 | 0 | 0 | |
| `_next/static` 其他 | 16 | 0 | 0 | |
| `knowledge-data` | 406 | 0 | 0 | |
| `content-data` | 301 | 0 | 0 | |
| 圖片 | 182 | 0 | 0 | |
| 其他 json | 72 | 0 | 0 | |
| 其他（`BUILD_ID` 等） | 2 | 1 | 0 | `BUILD_ID` |
| **合計** | **3,319** | **要上傳 2,289** | | |

建置時間：第 1 次 186 秒、第 2 次 255 秒

### 一頁 HTML 差在哪裡（`/learn/iv-therapy`）

- `html`、`rsc`、`segmentData` 三段都只差兩樣東西
   1. build ID（`YKu5MhApdhjO534w_mjaf` → `dBycDiKAfBwuNpTHEyIEN`）
   2. 三個 js 檔名（`1vdim53b52x03.js` → `3h4xr_55a-kpy.js` 等）
- 沒有時間戳記、沒有隨機 id
- js 改名的源頭：24 個 js 檔的內容差在 `createServerReference("40fc22c9…")` 的 Server Action ID，其他 6 個只是引用了改名的檔。另外連帶有模組編號、壓縮後的變數名也不同
- Server Action ID 的鹽：`next/dist/build/webpack-config.js:420,446` 的 `serverReferenceHashSalt: encryptionKey`。金鑰的來源：`next/dist/server/app-render/encryption-utils-server.js`，順序是環境變數 `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` → `.next/cache` 裡 14 天內的舊金鑰 → 隨機產生。我們每次 build 前都刪 `.next`，所以每次都是隨機

## 二、讓沒變的頁面每次建置都一模一樣

### Next 16.4.6 文件摘要（`node_modules/next/dist/docs/`）

- `generateBuildId.md`：`next build` 會產生 build ID，用來辨識目前提供的是哪一版；同一份程式要在多個環境建置時，可用 `generateBuildId` 回傳固定值
- 同檔：設定 `deploymentId` 時，除非也設 `generateBuildId`，否則 build ID 是常數，版本不一致改用 deployment ID 偵測。**我們沒設 `deploymentId`**
- `deploymentId.md`：設定後靜態檔網址會加 `?dpl=`、導覽請求帶 `x-deployment-id`，不一致就整頁重新載入。但 Next 不會依 `?dpl=` 分流，要靠主機商。這次沒採用，因為 build ID 本來就有同樣的偵測（見第四節）
- `data-security.md`「Overwriting encryption keys」、`server-actions.md`「Deployment considerations」：多版本部署時，建議用 `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` 固定金鑰，讓 Server Action 參照在各版本之間都能解密；也提到 Next 預設最多每 14 天輪換一次 Action ID
- 環境變數會在讀 `next.config` 之前載入（`02-guides/building.md` 第 21 行：Setup 先載入 `.env` 檔、驗證 config，再產生 build ID；原始碼 `next/dist/build/index.js` 第 486 行載入 `.env`、第 571 行才呼叫 `getBuildId`），所以 `.env.local` 裡的金鑰在 `generateBuildId` 時讀得到；量測時金鑰是用 shell 環境變數傳入，build ID 確實變成 20 碼雜湊

### 寫法（`scripts/build-id.mjs`，`next.config.ts` 的 `generateBuildId: async () => computeBuildId()`）

- 用 SHA-256 依序算下列輸入，取前 20 碼
   1. `git ls-files --cached --others --exclude-standard` 列出的檔案**內容**（含未 commit 的改動與還沒 git add 的新檔，不看 mtime）：`src/`、`scripts/build-knowledge.mjs`、`scripts/build-id.mjs`、`package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`next.config.ts`、`open-next.config.ts`、`wrangler.jsonc`、`tsconfig.json`、`postcss.config.mjs`
   2. 環境變數：`SITE_MODE`、`CONTENT_SOURCE`、`NODE_ENV`、所有 `NEXT_PUBLIC_*`
   3. `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` 的 SHA-256（不把金鑰本身放進 build ID）
   4. 實際安裝的 `next`、`@opennextjs/cloudflare`、`react`、`react-dom` 版本
- 以下情況回傳 null，改用 Next 預設的隨機 ID，等於以前的行為
   1. 沒設金鑰：這時輸出本來就不穩定，固定 ID 也省不到，還可能讓 ID 相同、js 卻不同
   2. 拿不到 git
   3. 不是 production 建置
- 主站與考場站：`SITE_MODE=mock` 會讓 ID 不同（實測 `88a2eea0…` 對 `fbf0a4a9…`）

### 為什麼這些輸入就夠，以及為什麼不算 `public/`、`content/`

- build ID 的用途是判斷「瀏覽器手上的 js 和伺服器是不是同一版」，所以要算的是**會進 js 的東西**
- `src/` 以外沒有任何地方被 import 進程式（查過 `src/` 沒有 import `public/`、`scripts/`、`content/`、`database/`）
- 知識庫會進 js 的部分（`src/data/knowledge/index.json`、`question-slots.json` 等）由 build-knowledge 產生在 `src/` 底下，而且有被 git 追蹤，本來就算在內
- 題目（`public/content-data`）、知識頁全文（`public/knowledge-data`）、圖片，都是預產生頁面或執行時才讀，不會進 js
   1. 只改這些時 build ID 不變，js 也一模一樣，只有用到的頁面 HTML／RSC 會變
- 保險：`src/` 裡如果之後有人直接 import `public/` 的檔案，`build-id.mjs` 會自動把 `public/` 也算進去，並在建置時印出提醒（實測加一行 import 後 ID 會變）
- 規格原本列了 `public/`、`content/`：照這樣做的實測是，改一題詳解 → build ID 變 → 2,260 個重傳，達不到目的，所以改掉

### 其他不穩定來源

- **已固定**：Server Action ID（靠固定金鑰）
- **改不了，列出來**：每次建置約 11–25 個 `/tables/knowledge/*` 頁的 `<head>` 裡，`<meta name="next-size-adjust">` 的位置會前後浮動（Next 串流 metadata 的時序造成，內容完全相同）。影響很小：浮動出來的版本多半之前傳過，實際只多傳幾個檔

### 再量一次

| 情境 | 檔數 | 內容不同 | 實際要上傳 | 說明 |
|---|---:|---:|---:|---|
| 改動前：同一 commit 建置兩次 | 3,319 | 2,289 | 2,289 | 第一節 |
| 改動後：同一 commit 建置兩次 | 3,319 | 11 | 11 | 全是上面說的 `<head>` 浮動 |
| 只改一題詳解（`114-2_MS_001` 的 extra_notes 一個字，量完還原，沒 commit） | 3,319 | 25 | **14**（Cloudflare 實際） | 見下 |
| 改共用元件一行樣式（`ScrollTopButton` 的 `md:bottom-6`→`7`，量完還原） | 3,319 | 2,263 | 2,261 | 正常：build ID 變、js 1 個與 css 1 個換檔名 |

只改一題時，內容不同的 25 個：

- `content-data/papers/114-2_MS.json`
- `/learn/parkinson-disease`、`/learn/antiparkinson-drugs`：知識頁裡有引用這題
- 其餘 22 個是 `/tables/knowledge/*` 的 `<head>` 浮動；Cloudflare 已經有其中大部分版本，所以實際只傳 14 個

## 三、部署指令拆兩步

`package.json` 新增，舊的 `cf:deploy`、`cf:deploy:exam` 都沒動：

| 指令 | 做什麼 |
|---|---|
| `pnpm cf:upload` | `opennextjs-cloudflare build` → `opennextjs-cloudflare upload -- --tag=<git 短 SHA，有未 commit 改動加 -dirty> --env=`；最後印出建置／上傳秒數、上傳與跳過檔數、Version ID、預覽網址、下一步指令 |
| `pnpm cf:publish <版本 ID>` | `wrangler versions deploy <ID>@100 -y --env=`；沒給或格式不對就印用法並結束，不會自動選最新版 |
| `pnpm cf:rollback` | 列出最近 5 個版本與目前正式版本，印出退回指令範例，不執行 |
| `pnpm cf:upload:exam`／`cf:publish:exam`／`cf:rollback:exam` | 考場站：`SITE_MODE=mock`、`--env exam` |

- 寫在 `scripts/cf-deploy.mjs`，package.json 只放一行呼叫，比較好讀
- `NODE_OPTIONS=--max-old-space-size=8192`、`CLOUDFLARE_ACCOUNT_ID` 照 `cf:deploy:exam` 的值自動帶；shell 已經設了就用 shell 的（8 GB Mac 可先 export 6144）
- 沒設金鑰時 `cf:upload` 會先印警告，但還是照常上傳
- `docs/archive/docs-2026-12/deploy-size-plan.md` 文末新增「部署流程（批次 17）」：事前準備、三步流程、什麼時候還用 `cf:deploy`、退回方式、為什麼能少傳

## 四、安全性檢查

### 1. 使用者開著舊分頁時，會不會拿到不一致的檔案

- **build ID 相同 ⇔ 程式、套件、設定、環境變數、金鑰都相同**：這時 js／css 一模一樣（實測同 commit 兩次建置 `_next/static` 0 個不同），只有資料（題目、知識頁）不同。舊分頁導覽到新頁時拿到新版資料的 RSC，引用的 js 檔名和手上的相同，所以是一致的
- **程式有變 → build ID 一定變**：舊分頁做客戶端導覽時，Next 會比對 RSC 回應裡的 build ID（`flightResponse.b`）和瀏覽器手上的，不同就改成整頁重新載入
   1. 位置：`node_modules/next/dist/client/components/router-reducer/fetch-server-response.js:163`
- `_next/static` 的 js、css 檔名是內容雜湊，內容變了檔名就變，不會有「同檔名不同內容」
- 每個 Worker 版本有自己的靜態檔清單（路徑 → 內容雜湊），某版本只會提供自己那份。所以同一個 build ID 在兩個版本裡內容不同，也不會互相讀錯
- 剩下的風險：如果之後有「會進 js、但不在 `src/` 與設定檔裡」的輸入（例如新增一個 import 根目錄其他資料夾的檔案），build ID 會漏算
   1. `public/` 已經有自動保險
   2. 其他資料夾要記得加進 `scripts/build-id.mjs` 的 `CODE_PATHS`（檔頭註解有寫）
- Server Action：金鑰固定後，程式沒改時 Action ID 也不變，舊分頁按按鈕反而不會再出現「Failed to find Server Action」（以前每次部署都會）

### 2. OpenNext 快取會不會讓新版讀到舊快取

- 目前 `open-next.config.ts`
   1. `incrementalCache: staticAssetsIncrementalCache`
   2. `enableCacheInterception: true`
   3. 沒有設 tag cache、queue
- static-assets 快取的 key 是 `cdn-cgi/_next_cache/<OPEN_NEXT_BUILD_ID>/<key>.cache`（`@opennextjs/cloudflare/dist/api/overrides/incremental-cache/static-assets-incremental-cache.js:75-78`）。它是**唯讀**的，從**該 Worker 版本自己的 ASSETS** 讀
   1. 同一個 build ID 在新舊版本裡是各自上傳的檔案
   2. 新版只會讀到新版上傳的內容，不會讀到舊版
- 結論：目前設定下固定 build ID 是安全的
- **之後要注意**：如果改用 R2／KV／D1 這類跨版本共用的快取，key 一樣含 build ID（`api/overrides/internal.js:11-13`、`d1-next-tag-cache.js:159`）。那時「只改資料、build ID 不變」的新版**會讀到舊快取**，要先把資料的雜湊也算進 build ID，或每次部署清快取

## 五、驗收

1. 數字表：見第一節、第二節
2. `generateBuildId` 寫法與理由：見第二節
3. 安全性結論與依據：見第四節
4. 檢查
   1. `pnpm lint`：0 錯誤、1 警告（`scripts/table-merge.mjs` 的 `normalizeCell` 沒用到，原本就有）
   2. `npx next typegen && npx tsc --noEmit`：通過
   3. 注意：`.open-next` 還在的時候跑 `pnpm lint` 會記憶體不足，因為 eslint 會掃進去（原本就這樣，`eslint.config.mjs` 沒忽略 `.open-next`）；刪掉建置檔後就正常。要不要把 `.open-next/**` 加進忽略清單由你決定，這包沒改
5. 實測上傳（全部只有 upload，沒有 publish）

| # | 情境 | 建置 | 上傳 | 上傳／跳過 | 預覽版 |
|---|---|---:|---:|---:|---|
| 參考 | 12-08 批次 16（舊 `cf:deploy`） | 約 2–3 分 | 161 秒 | 約 2,293／1,025 | e98b1dcd（正式） |
| 1 | 新指令第一次（build ID 換新寫法，必然全傳） | 186 秒 | 203 秒 | 2,289／1,029 | b8f010cf |
| 2 | 什麼都沒改再傳一次 | 261 秒 | 59 秒 | 20／3,298 | b8109c66 |
| 3 | 改一題（當時 build ID 還算 `public/`） | 229 秒 | 187 秒 | 2,260／1,058 | 6e817e5d |
| 4 | 改成只算程式後的基準 | 281 秒 | 51 秒 | 14／3,304 | 57667ce9 |
| 5 | **只改一題詳解** | 220 秒 | **45 秒** | **14／3,304** | 6a061e26 |

- 「上傳」秒數包含上傳 Worker 程式本身（#5 是 31 秒，靜態檔只要 2.4 秒）
- 建置秒數會浮動（Mac 同時在做其他事），和這次改動無關
- #2 那次原本要改一題，但改字的保護檢查發現字串在檔案裡出現兩次，就沒有寫入，所以等於沒改再傳；#3 起改用解析 JSON 的方式改那題
- 過程中我犯了一個錯：有一次背景程序我以為已經停了，其實還在跑，和下一次流程同時建置了一段。那次產生的預覽版 7d82449d 數字不採用，#4、#5 是之後依序重跑的。Mac 沒有異常，之後都確認一次只跑一個 build
- 這 6 個預覽版都是測試用，**不要 publish**；尤其 **6a061e26、7d82449d 含有測試改的詳解字**（「熟記」→「熟背」）

## 六、需要你決定的事

1. **是否合併 `b17-deploy-speed` 到 main**（3 個 commit：程式、修正、報告）
2. **在 `.env.local` 加 Server Action 金鑰**：沒加，新流程照舊全部重傳
   1. 主工作區與部署 worktree（`../rnhighpass-quiz-deploy`）都要加，而且**是同一個值**：`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY=<openssl rand -base64 32 的輸出>`
   2. 請自己產生新的值。量測時我用的金鑰只放在暫存資料夾、沒進 repo，量完已刪除
   3. 要我幫你寫進兩個 `.env.local` 也可以，說一聲就好
3. **是否改用 `cf:upload` → 預覽 → `cf:publish` 當預設部署流程**
   1. 我建議改用：預覽確認過才切正式，切正式約 1 秒，退回也是一行指令
4. **是否切正式**：這包沒有需要上線的網站改動（只改部署方式），不必為它特別部署
   1. 下一次正常部署時，因為 build ID 換成新寫法，第一次會全部重傳一次（約 2,300 檔、3 分多鐘）
   2. 從第二次起，只改題目或知識頁就只傳有變的檔
