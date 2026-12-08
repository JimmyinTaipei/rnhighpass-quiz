# 12a 回報：上線 SEO、Sitemap、OG 分享圖與動態路由 404（J-1、J-2、J-3、D-2）

- **日期**：2026-12-07
- **分支**：`r3-fix-12a`（自 `main` `31e133a` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

---

## 1. 改了哪些檔

- `src/app/robots.ts`（新增）：主站輸出公開頁允許與非收錄路徑 Disallow（`/api/` `/admin/` `/dev/` `/auth/` `/print/` `/k/` `/me` `/mistakes` `/favorites` `/stats` `/plan` `/quiz`）並宣告 `Sitemap: https://quiz.rnhighpass.com/sitemap.xml`；`isMockOnly()` 時輸出 `Disallow: /`（J-1）
- `src/app/sitemap.ts`（新增）：讀取 `ARTICLE_SLUGS` 與 `staticSource`（`public/content-data/meta.json`、`tables.json`），輸出 1,106 筆公開頁 URL，不碰 Supabase；`isMockOnly()` 時回傳空陣列（J-1）
- `src/proxy.ts`：依 Host（`*.workers.dev`、`exam.rnhighpass.com`）或 `isMockOnly()` 在所有回應補上 `X-Robots-Tag: noindex, nofollow`（J-2）；接入 `isInvalidDynamicRoute()` 於串流與 Supabase 驗證前先攔截不存在的動態路由並改寫至 `/__not-found` 回真實 HTTP 404，`/k/<slug>` 有效時直接放行不碰 Supabase（D-2）
- `src/lib/route-validation.ts`（新增）：以靜態索引（`meta.json`、`tables.json`、`tags.json`、`ARTICLE_SLUGS`）驗證 7 條動態路由參數存在性；僅快取解析後的純 `Set`（不共用進行中 Promise），讀取失敗時 fail-open 交由路由 `generateMetadata` 處理（D-2）
- `docs/launch-plan.md`：更新第四節「發布當天」清單，補上確認 `*.workers.dev` 與 `exam.rnhighpass.com` 維持 `noindex`、`exam.rnhighpass.com/robots.txt` 回 `Disallow: /`，以及向 Search Console 提交 `https://quiz.rnhighpass.com/sitemap.xml`（J-2）
- `src/app/layout.tsx`：加上 `metadataBase: new URL("https://quiz.rnhighpass.com")`、`openGraph` 預設值與 `twitter: { card: "summary_large_image" }`；`isMockOnly()` 補上 `robots: { index: false, follow: false }`（J-3）
- `src/app/opengraph-image.png`、`src/app/opengraph-image.alt.txt`（新增）：1200×630 品牌分享圖與替代文字，符合 `ui-system` 品牌色、五考科粉彩標籤與首頁青海波／御守視覺風格（J-3）
- `scripts/generate-og-image.mjs`（新增）：以本機 headless Chrome 與專案內 `src/app/icon.png` 產生 `src/app/opengraph-image.png`，不依賴外部圖片或網路字型（J-3）
- `docs/specs/reports/12a-opengraph-image.png`（新增）：分享圖檢視複本，隨報告留存（J-3）
- `next.config.ts`：設定 `htmlLimitedBots` 涵蓋 `Googlebot`、LINE（`Linespider`／`Line`／`line-poker`）、Facebook（`facebookexternalhit`／`facebookcatalog`）、Discord、Twitterbot、Threads（`Threads`／`meta-externalagent`）、TelegramBot 與 Next.js 預設爬蟲清單，確保 `<head>` 完整輸出 meta；封測全域 `X-Robots-Tag` 保留不動（J-3）
- `src/app/(site)/exams/[paper]/[group]/page.tsx`：`generateMetadata` 先確認考卷存在再回傳標題，不存在直接 `notFound()`（不再露出假標題 `999-1 基礎醫學`），並補上 `alternates.canonical`（D-2、J-3）
- `src/app/(site)/chapters/[chapterId]/page.tsx`、`src/app/(site)/subjects/[subjectId]/page.tsx`、`src/app/(site)/tables/[tableId]/page.tsx`、`src/app/(site)/diseases/[tag]/page.tsx`、`src/app/(site)/k/[slug]/page.tsx`、`src/app/(site)/@panel/(.)k/[slug]/page.tsx`、`src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx`、`src/app/(site)/tables/knowledge/[tableId]/page.tsx`：`generateMetadata` 遇到無效或不存在 ID 一律 `notFound()`，並為公開頁補上 `alternates.canonical`（D-2、J-3）
- `src/app/(site)/page.tsx`、`src/app/(site)/learn/[slug]/page.tsx`、`src/app/(site)/learn/(browse)/page.tsx`、`src/app/(site)/subjects/page.tsx`、`src/app/(site)/tables/page.tsx`、`src/app/(site)/exams/page.tsx`、`src/app/(site)/guide/page.tsx`、`src/app/(site)/guide/home-screen/page.tsx`、`src/app/(site)/privacy/page.tsx`、`src/app/(site)/changelog/page.tsx`：補上 `alternates.canonical`（J-3）
- `scripts/lib/auth-redirects.test.mjs`：補上 `proxy.ts` Host `noindex` 單元測試與動態路由靜態索引 404／`/k/*` 免驗證測試（共 21 支全過）

---

## 2. 驗收逐項結果

1. **`/robots.txt`**（`curl -s http://localhost:3200/robots.txt`）：
   - 輸出 `User-Agent: *`、`Allow: /`、12 條指定 `Disallow` 路徑，以及 `Sitemap: https://quiz.rnhighpass.com/sitemap.xml`。
2. **`/sitemap.xml`**（`curl -s http://localhost:3200/sitemap.xml`）：
   - 合法 XML 0.9 格式，共 **1,106 筆**不重複 URL：核心靜態頁 10（`/`、`/learn`、`/subjects`、`/tables`、`/exams`、`/mock-exam`、`/guide`、`/guide/home-screen`、`/privacy`、`/changelog`）＋知識頁 **404**＋科目頁 **11**＋章節頁 **162**＋比較表頁 **384**＋歷年考題頁 **135**。
   - 僅讀 `ARTICLE_SLUGS` 與 `staticSource`（`public/content-data/`，已在 `outputFileTracingExcludes` 排除），建置期與執行期皆不碰 Supabase、不增大 Worker bundle。
3. **`/opengraph-image.png`**（`curl -sI http://localhost:3200/opengraph-image.png`）：
   - 回傳 `HTTP/1.1 200 OK`、`Content-Type: image/png`、`Content-Length: 228002`、`1200 x 630`。
   - 分享圖複本：[12a-opengraph-image.png](12a-opengraph-image.png)（莫蘭迪藍紙底、五考科色帶與粉彩標籤、青海波底紋、專案內御守標誌與 `quiz.rnhighpass.com` 網址，縮圖時字體依然清楚）。
4. **`<head>` meta 與 `htmlLimitedBots`**（`curl -s -A "Googlebot/2.1" http://localhost:3200/chapters/423`）：
   - `<head>` 內同時包含 `<title>內外 Ch13 心血管系統疾病｜多保命護理測驗</title>`、`<meta name="description" content="內外 Ch13 心血管系統疾病：歷年 190 題、考點總覽與相關知識頁"/>`、`<link rel="canonical" href="https://quiz.rnhighpass.com/chapters/423"/>`、`<meta property="og:image" .../>`、`<meta name="twitter:card" content="summary_large_image"/>`；`<body>` 不再出現 `<meta name="description">`（`BODY has desc? false`）。
   - 同步實測 `Linespider/1.1`、`Line/14.0`、`facebookexternalhit/1.1`、`Discordbot/2.0`、`Twitterbot/1.0`、`Threads/1.0`、`meta-externalagent/1.1` 皆於 `<head>` 完整輸出 `description`、`canonical` 與 `og:image`。
5. **主要公開頁 `canonical`**（Googlebot UA）：
   - `/` → `https://quiz.rnhighpass.com`
   - `/learn/heart-failure` → `https://quiz.rnhighpass.com/learn/heart-failure`
   - `/subjects/07_%E5%85%A7%E5%A4%96` → `https://quiz.rnhighpass.com/subjects/07_%E5%85%A7%E5%A4%96`
   - `/chapters/423` → `https://quiz.rnhighpass.com/chapters/423`
   - `/tables/tbl_acid_base_disorders` → `https://quiz.rnhighpass.com/tables/tbl_acid_base_disorders`
   - `/exams/114-1/BM` → `https://quiz.rnhighpass.com/exams/114-1/BM`
   - `/diseases/B%E5%9E%8B%E8%82%9D%E7%82%8E` → `https://quiz.rnhighpass.com/diseases/B%E5%9E%8B%E8%82%9D%E7%82%8E`
6. **無效動態路由真實 HTTP 404**（`curl -sI -A "Googlebot/2.1"` 與一般瀏覽器 UA）：
   - `/exams/999-1/BM` → `HTTP/1.1 404 Not Found`（`<title>多保命護理測驗網</title>`，不再露出假標題 `999-1 基礎醫學`，畫面顯示中文「找不到這個頁面」）
   - `/chapters/999999` → `HTTP/1.1 404 Not Found`
   - `/chapters/abc` → `HTTP/1.1 404 Not Found`
   - `/subjects/nonexistent` → `HTTP/1.1 404 Not Found`
   - `/tables/nonexistent` → `HTTP/1.1 404 Not Found`
   - `/diseases/%E4%B8%8D%E5%AD%98%E5%9C%A8` → `HTTP/1.1 404 Not Found`
   - `/k/nonexistent-slug` → `HTTP/1.1 404 Not Found`
   - `/mock-exam/999-1/BM` → `HTTP/1.1 404 Not Found`
   - 合法動態路由（`/exams/114-1/BM`、`/exams/106-2m/BM`、`/exams/106-2-makeup/BM`、`/chapters/423`、`/subjects/07_%E5%85%A7%E5%A4%96`、`/tables/tbl_acid_base_disorders`、`/diseases/B%E5%9E%8B%E8%82%9D%E7%82%8E`、`/k/heart-failure`、`/mock-exam/114-1/BM`）皆正常回傳 `HTTP/1.1 200 OK`。
7. **Host `noindex` 與單元測試**：
   - `curl -sI -H "Host: rnhighpass-quiz.jimmyni312.workers.dev" http://localhost:3200/subjects` → `x-robots-tag: noindex, nofollow`
   - `curl -sI -H "Host: exam.rnhighpass.com" http://localhost:3200/subjects` → `x-robots-tag: noindex, nofollow`
   - `node --test scripts/lib/auth-redirects.test.mjs` → **21 / 21 通過**（含 `shouldNoindexHost`、workers.dev／exam／mock 模式、主站 `quiz.rnhighpass.com` 不由 proxy 加 `X-Robots-Tag`，以及動態路由靜態索引 404 與 `/k/*` 0 Supabase 呼叫）。

---

## 3. 靜態檢查

- `pnpm lint`：**0 errors、1 warning**（既有 `scripts/table-merge.mjs:34` unused `normalizeCell`）
- `npx tsc --noEmit`：**0 errors**
- `node scripts/check-ui.mjs`：**通過**（所有項目未增加，深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：**通過**（59 處呼叫，白名單外 0 新增查詢）

---

## 4. 3,000 人時的讀寫量

- **Supabase 讀寫增加量：0**。
  - `robots.ts` 與 `sitemap.ts` 為靜態路由，建置期即輸出，執行期亦只讀 `public/content-data/` 靜態資產。
  - `src/lib/route-validation.ts` 僅讀取 `public/content-data/` 並於 Worker isolate 內快取純 `Set`（之後為 O(1) 記憶體查詢），反而能在無效網址進入 `proxy.ts` 時提早回 404，**減少**爬蟲掃描觸發的 Supabase `getClaims()` 次數。

---

## 5. 跟規格不同的地方與原因

1. **D-2 除在 7 條路由的 `generateMetadata` 補上 `notFound()` 外，額外在 `src/proxy.ts` 加入 `src/lib/route-validation.ts` 預先改寫至 `/__not-found`**：
   - 實測 Next.js 16.4.6 確認，當上層存在 `(site)/loading.tsx` 與 `(exam)/mock-exam/loading.tsx` 時，`generateMetadata` 內的 `notFound()` 會被 Next.js `MetadataWrapper` 吸收為 not-found metadata，頁面串流本身仍回 `HTTP 200`（soft-404）。
   - 為在不移除 `loading.tsx` 轉場體驗的前提下確保爬蟲與使用者皆收到真實 `HTTP 404`，比照 R2 D-2 建議與既有 `/dev/*` 做法，在 `proxy.ts` 以靜態索引預驗並改寫至 `/__not-found`（觸發根層 404 頁與真實 HTTP 404），同時保留全部 7 條路由 `generateMetadata` 的 `notFound()` 作為雙重防護。
   - `/k/<slug>` 從 `proxy.ts` matcher 排除改為進入 `proxy.ts` 最前方處理：無效 slug 回 404、有效 slug 立即 `NextResponse.next()` 不呼叫 Supabase 也不設 cookie（單測已驗證 0 次 Supabase 呼叫）。
2. **`sitemap.ts` 比較表列出 384 張正式比較表（`/tables/[tableId]`），未納入 1,841 張獨立知識庫表格頁（`/tables/knowledge/[tableId]`）**：
   - 知識庫表格已完整內嵌在 404 篇 `/learn/[slug]` 文章頁中，避免大量短頁稀釋核心知識頁與考題頁的爬取額度；`/tables/knowledge/[tableId]` 本身仍補上 `alternates.canonical`。另補納入公開靜態頁 `/guide/home-screen`。

---

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項。若未來希望連同 `/learn/[slug]` 在 `*.workers.dev` 上也加 `X-Robots-Tag`（目前該路由因 CDN 快取考量跳過 `proxy.ts`，但頁面已帶指向 `https://quiz.rnhighpass.com/learn/[slug]` 的 `canonical`），發布前可由 Cloudflare Dashboard 針對 `*.workers.dev` 補一條 Transform Rule 即可，不影響主站快取。
