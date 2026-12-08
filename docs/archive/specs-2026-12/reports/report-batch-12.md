# 批次 12 總回報（12a、12b）

- **日期**：2026-12-07
- **基準 `main`**：`31e133a`
- **Worktree**：`../rnhighpass-quiz-d`（port 3200；收工已關閉 dev server 並刪除 `.next`）
- **分支鏈**：`main` (`31e133a`) → `r3-fix-12a` (`ce45af2`) → `r3-fix-12b` (`49ded5d` → 本總回報)
- **整體靜態檢查**：`pnpm lint`（0 errors、1 既有 warning）、`npx tsc --noEmit`（0 errors）、`node scripts/check-ui.mjs`（通過）、`node scripts/supabase-usage-audit.mjs --strict`（0 新增查詢）、`node --test scripts/lib/auth-redirects.test.mjs`（21 / 21 通過）

---

## 12a：上線 SEO、Sitemap、OG 分享圖與動態路由 404（J-1、J-2、J-3、D-2）

- **分支／Commit**：`r3-fix-12a`（`ce45af2`）｜詳見 [report-12a.md](report-12a.md)
- **改了什麼**：
  - 新增 `src/app/robots.ts`（主站允許公開頁、Disallow 12 條非收錄路徑並宣告 sitemap；`isMockOnly()` 回 `Disallow: /`）與 `src/app/sitemap.ts`（讀 `ARTICLE_SLUGS` 與 `staticSource`，輸出 1,106 筆公開頁 URL，不碰 Supabase、`isMockOnly()` 回空陣列）。
  - `src/proxy.ts` 依 Host（`*.workers.dev`、`exam.rnhighpass.com`）或 `isMockOnly()` 動態加上 `X-Robots-Tag: noindex, nofollow`（封測期 `next.config.ts` 與 `public/_headers` 全域 noindex 維持不動）；同步更新 `docs/launch-plan.md` 第四節發布日清單。
  - `src/app/layout.tsx` 補 `metadataBase`、`openGraph` 預設值與 `twitter: { card: "summary_large_image" }`；新增 `src/app/opengraph-image.png`（1200×630，由 `scripts/generate-og-image.mjs` 以本機 headless Chrome 與專案內 `icon.png` 產生，複本 [12a-opengraph-image.png](12a-opengraph-image.png)）與 `opengraph-image.alt.txt`；主要公開頁補齊 `alternates.canonical`；`next.config.ts` 設定 `htmlLimitedBots` 涵蓋 `Googlebot`、LINE（`Linespider`／`Line`／`line-poker`）、Facebook、Discord、Twitterbot、Threads 等。
  - 7 條動態路由（`/exams/[paper]/[group]`、`chapters/[chapterId]`、`subjects/[subjectId]`、`tables/[tableId]`、`diseases/[tag]`、`k/[slug]`、`mock-exam/[paper]/[group]`）的 `generateMetadata` 遇不存在 ID 一律 `notFound()`，並新增 `src/lib/route-validation.ts` 接入 `src/proxy.ts` 以靜態索引預驗並改寫無效 ID 至 `/__not-found`（回真實 HTTP 404，避免 `loading.tsx` 串流成 200 soft-404）。
- **驗收**：
  - `curl` 實測 `/robots.txt`、`/sitemap.xml`（1,106 筆不重複公開 URL）、`/opengraph-image.png`（200 `image/png`、`1200×630`）。
  - `Googlebot/2.1` 及 LINE／Facebook／Discord／Twitter／Threads UA 實測 `/chapters/423`，`<head>` 內完整包含 `title`、`description`、`canonical`、`og:image`、`twitter:card`，`<body>` 不再出現 `description`；7 條主要公開頁 `canonical` 全部正確。
  - 8 條無效動態路由（含 `/exams/999-1/BM`、`/chapters/999999` 等）實測皆回真實 `HTTP/1.1 404 Not Found` 且不露假標題；9 條合法動態路由（含補考卷與中文參數）皆回 `HTTP/1.1 200 OK`。
  - `Host: *.workers.dev` 與 `exam.rnhighpass.com` 實測帶 `x-robots-tag: noindex, nofollow`；`scripts/lib/auth-redirects.test.mjs` 21 / 21 通過。
- **跟規格不同處**：
  1. 實測 Next.js 16.4.6 在上層有 `loading.tsx` 時，`generateMetadata` 的 `notFound()` 會被 `MetadataWrapper` 吸收、HTTP 仍回 200；故額外在 `src/proxy.ts` 搭配 `src/lib/route-validation.ts` 預驗靜態索引改寫至 `/__not-found` 確保真實 HTTP 404，同時保留各頁 `generateMetadata` 的 `notFound()` 雙重防護；`/k/<slug>` 改為進入 `proxy.ts` 頂端驗證（有效即放行，0 次 Supabase 呼叫）。
  2. `sitemap.ts` 收錄 384 張正式比較表（`/tables/[tableId]`），未收錄 1,841 張獨立知識庫表格頁（`/tables/knowledge/[tableId]`，內容已內嵌在知識頁中以避免短頁稀釋爬取額度），另補收錄公開靜態頁 `/guide/home-screen`。
- **要決定的事**：無阻擋事項（若發布日希望連同因 CDN 快取跳過 `proxy.ts` 的 `/learn/[slug]` 在 `*.workers.dev` 上也加 `X-Robots-Tag`，可在 Cloudflare Dashboard 對 `*.workers.dev` 補一條 Transform Rule；目前各篇已帶指向 `quiz.rnhighpass.com` 的 `canonical`）。

---

## 12b：搜尋頁 CLS 修復與維運觀測（H-1、K-2、K-4）

- **分支／Commit**：`r3-fix-12b`（`49ded5d`）｜詳見 [report-12b.md](report-12b.md)
- **改了什麼**：
  - `src/components/search/SearchApp.tsx`：初次載入搜尋包期間於結果區內顯示 `SearchLoadingPanel`（含固定預期包數文案的進度條與骨架卡），待 `search.complete` 後再一次性呈現完整結果與命中數字，消除進度條推擠與知識庫分區後到插在考古題上方造成的大幅位移（H-1）。
  - `wrangler.jsonc` 頂層與 `env.exam` 補上 `"observability": { "enabled": true, "logs": { "enabled": true, "head_sampling_rate": 1 } }`（K-2）。
  - `docs/agent-workflow.md` 第五節「部署」補上 `wrangler versions list` 與 `wrangler rollback`（含 `--env exam`）緊急回復步驟（K-4）。
- **驗收**：
  - Headless Chrome `PerformanceObserver` 冷啟動實測 `/search?q=%E5%BF%83%E8%A1%B0%E7%AB%AD`：手機 `390×844` CLS 由 **0.502 → 0.0077**、桌機 `1440×900` CLS = **0.0045**（皆遠低於 0.1），結果 3 分區（知識庫 90 篇、考古題 114 筆、表格 89 筆）完整顯示且切換分頁流暢，0 Console error；截圖見 [12b-search-1440-light.png](12b-search-1440-light.png)。
  - `wrangler.jsonc` JSONC 解析確認頂層與 `env.exam` `observability` 皆正確；靜態檢查與 21 支單元測試全過。
- **跟規格不同處**：無。
- **要決定的事**：無阻擋事項（上線後若 Workers 日誌量過大，可再將 `head_sampling_rate` 下調）。
