# 批次 17：部署拆成「上傳」與「切正式」、只上傳真正有變的檔案

> 建立：2026-12-08
> 交給：**Opus medium（使用者另開新對話，12-08 決定；這包由 Opus 直接改程式）**
> worktree：`../rnhighpass-quiz-h`（不用開 dev server），從 `main` 開分支 `b17-deploy-speed`；開工前 `git status --short` 要空
> commit 訊息 `17：…`，寫 `docs/specs/reports/report-17.md`（中文）
> 可以本機 build、可以 **upload 成預覽版**量時間（預覽版不影響正式站）；**不要切正式（publish）**，做完回報使用者，由使用者決定合併與切正式
> 每次 build 前確認沒有任何 dev server、硬碟剩 10 GB 以上（8 GB Mac 會當機）；一次只跑一個 build；做完刪 `.next`、`.open-next`；部署相關注意事項見記憶 `deploy-workers-dev`
> 不碰 Supabase、不改網站功能與畫面

## 背景

12-08 部署批次 16 的時間：建置約 2–3 分鐘（產生 2,288 個靜態頁 71 秒）、上傳約 3 分鐘、切正式 1 秒

- 上傳 2,293 個檔案，只有 1,025 個被 Cloudflare 判定沒變而跳過
- 推測原因：Next.js 每次建置產生新的 build ID，所有靜態頁的 HTML／RSC 都含有它，所以就算只改幾題詳解，全部頁面都會重傳

## 一、先量（改任何東西之前）

1. 同一個 commit 連續建置兩次（中間不改任何檔案），各自把 `.open-next/assets` 底下每個檔案的路徑＋SHA-256 存成清單（寫一支 `scripts/asset-manifest.mjs`，輸出 JSON，放 `.open-next` 外面例如 `/tmp`）
2. 比較兩份清單：總檔數、內容不同的檔數，依類型分組（`.html`、`.rsc`／`.txt`、`_next/static` 的 js／css、`content-data` 等 json、圖片），每組列 3 個例子
3. 抽一個不同的 `.html` 用 diff 看差在哪裡（build ID、時間戳記、隨機 id 等），寫進報告
4. 這一步的結果決定第二節要怎麼做；如果差異不是 build ID 造成的，照實回報，不要硬做

## 二、讓沒變的頁面每次建置都一模一樣

1. `next.config.ts` 加 `generateBuildId`：回傳「會影響輸出的輸入」的雜湊，例如 `src/`、`public/`、`content/`、`package.json`、`pnpm-lock.yaml`、`next.config.ts`、`open-next.config.ts`、`wrangler.jsonc` 的內容雜湊（`git ls-files` 列檔再讀內容算，不要用 mtime；工作區有未 commit 改動也要算進去）
   1. 先讀 `node_modules/next/dist/docs/` 裡 `generateBuildId`、`deploymentId` 的說明（AGENTS.md 要求），確認這版 Next 16 的用法與注意事項，摘要寫進報告
   2. 環境變數會影響輸出的（例如 `SITE_MODE`、`NEXT_PUBLIC_*`）要一起算進雜湊，主站與考場站（`SITE_MODE=mock`）的 ID 必須不同
2. 第一節找到的其他不穩定來源（時間戳記等），能改成固定值就改，改不了的列出來
3. 再量一次：
   1. 同一 commit 連續建置兩次 → 不同的檔數應接近 0
   2. 只改一題詳解（例如改 `public/content-data/papers/` 某題的一個字，量完還原；**不要 commit 這個改動**）→ 列出不同的檔案，預期只有用到那題的頁面與 json
   3. 改一個共用元件的一行樣式（量完還原）→ 預期 js／css 與大量頁面不同，這是正常的
4. 安全性檢查（報告逐項寫結論）：
   1. 新舊版本並存時（使用者開著舊分頁），build ID 沒變但內容有變的情況會不會讓瀏覽器拿到不一致的檔案？說明 Next 16 的 RSC 請求與 `_next/static` 檔名如何避免
   2. OpenNext 的快取（incremental cache／tag cache）是否用 build ID 當 key，固定 ID 會不會讓舊快取被新版本讀到；`open-next.config.ts` 目前的設定是什麼

## 三、部署指令拆兩步

`package.json` 新增（舊的 `cf:deploy` 保留不動）：

1. `cf:upload`：`opennextjs-cloudflare build` → `opennextjs-cloudflare upload -- --tag=<git 短 SHA> --env=""`，最後印出 Version ID 與預覽網址
2. `cf:publish`：`wrangler versions deploy <版本 ID>@100 -y --env=""`，版本 ID 由參數傳入；沒給參數就印用法並結束（不要自動選最新版）
3. `cf:rollback`：印出最近 5 個版本與部署指令範例，不自動執行
4. 考場站對應的 `cf:upload:exam`／`cf:publish:exam`（`--env exam`、`SITE_MODE=mock`）
5. 需要的 `NODE_OPTIONS=--max-old-space-size=8192`、`CLOUDFLARE_ACCOUNT_ID` 照 `cf:deploy:exam` 的寫法放進指令
6. 指令寫在 `scripts/` 的小腳本或直接寫在 package.json 都可以，選比較好讀的
7. 更新 `docs/archive/docs-2026-12/deploy-size-plan.md`（或部署相關文件）：新流程三步、什麼時候用 `cf:deploy`、退回方式

實測：用新的 `cf:upload` 上傳兩次預覽版（第一次是改動後的基準，第二次只改一題詳解再上傳，量完還原），記錄上傳檔數與秒數，和 12-08 的約 2,300 檔／161 秒比較；**不要執行 `cf:publish`**

## 驗收（寫進 report-17.md）

1. 第一節、第二節第 3 點的數字表（總檔數、不同檔數、分組）
2. `generateBuildId` 的寫法與為什麼這些輸入夠用
3. 第二節第 4 點的安全性結論與依據（文件路徑或原始碼位置）
4. `pnpm lint`、`npx next typegen && npx tsc --noEmit`
5. 實測：只改一題詳解時，上傳檔數與秒數（對照 12-08 約 2,300 檔、161 秒）
6. 需要使用者決定的事（是否合併、是否切正式、是否改用新指令當預設部署流程）
