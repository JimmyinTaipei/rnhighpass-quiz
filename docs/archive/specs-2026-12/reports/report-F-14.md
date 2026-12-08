# F-14 回報：知識頁與首頁的 JS 負擔（先查再小改）

## 1. 基準量測與前 5 大 chunk（改前，`pnpm build` + `next start`）

改前各頁首屏載入的前 5 大 JS chunk（三頁共用同一組外框 chunk）：

| 排名 | Chunk 檔名 | 原始大小 | gzip | 內容與來源 |
|---|---|---:|---:|---|
| 1 | `2_yf6j63utf9_.js` | 252.8 KB | 66.0 KB | `@supabase/supabase-js` + `@supabase/ssr`（`createClient`、`GoTrueClient`），由 `(site)/layout.tsx` 內的 `ViewerProvider`、`GoogleLoginButton`、`LogoutButton` 同步靜態 import 帶入全站每一頁 |
| 2 | `1hvv_7ql0ocia.js` | 223.8 KB | 69.9 KB | `react-dom`（`hydrateRoot`）與 Next.js 核心 runtime |
| 3 | `1rjgjbw7u2l82.js` | 156.2 KB | 42.8 KB | Next.js App Router 客戶端 runtime |
| 4 | `1iofx5-yhtee0.js` | 142.6 KB | 46.5 KB | `motion/react`（Framer Motion），由 `(site)/loading.tsx` → `PageLoader` → `MorphingSquare` 帶入全站，另由 `FavoriteButton`、`EmbedBadge`、`ChapterPicker`、`TableModalLink`、`ZoomableFigureImage` 靜態 import |
| 5 | `0cz1d0mv5g_q7.js` | 110.0 KB | 38.7 KB | Next.js 內建 polyfills（`core-js`） |

### 原因盤點（長篇知識頁 `/learn/heart-failure`）

1. **Supabase 客戶端全站預載（252.8 KB）**：`ViewerProvider`、`GoogleLoginButton`、`LogoutButton` 都在頂層靜態 import `@/lib/supabase`，導致未登入讀首頁或知識頁也必須下載並解析整個 `GoTrueClient`。
2. **`motion/react` 全站預載（142.6 KB）**：`(site)/loading.tsx` 的 `MorphingSquare` 僅做 2 秒旋轉／圓角循環動畫，卻引入整包 `motion/react`；`FavoriteButton`、`EmbedBadge`、`ChapterPicker`、`TableModalLink`、`ZoomableFigureImage` 也僅用簡單淡入縮放，卻讓首頁、知識頁、考點地圖全部載入 142.6 KB 的 `motion/react`。
3. **折疊考題區提早水合（465 KB HTML + 51 張 `QuestionCard`）**：`ArticleView` 本身是 Server Component（正文靜態 HTML 不重跑 Markdown），但每個段落的 `ScopedQuestionBlock`（預設收合的 `<details>`）一進頁就把所有 `QuestionList` 與 51 張 `QuestionCard` 一起 SSR 並水合。
4. **回報表單提早掛載**：每個段落標題與題卡都掛有 `ReportButton`，靜態 import `ReportForm` 並對 20+ 個段落同步初始化 `Sheet`。
5. **其他確認**：搜尋 worker 僅在 `/search` 載入，知識面板 `@panel/(.)k/[slug]` 僅在開啟時載入，收藏狀態（`FavoritesProvider`）僅呼叫一次軽量 `listFavoriteIds`、未造成額外大 chunk。

## 2. 改了哪些檔（低風險修改）

- `src/components/ui/GoogleLoginButton.tsx`：`@/lib/supabase` 改為點擊登入時才 `await import("@/lib/supabase")`
- `src/components/ui/LogoutButton.tsx`：`@/lib/supabase` 改為點擊登出時才 `await import("@/lib/supabase")`
- `src/components/viewer/ViewerProvider.tsx`：移除頂層 `@/lib/supabase` import；先讀 `/api/me`，僅在已登入時動態載入 Supabase 監聽 `onAuthStateChange`，並補上分頁切回前景（`visibilitychange`）重新同步 `/api/me`
- `src/app/globals.css`、`src/components/ui/morphing-square.tsx`：`MorphingSquare` 改用純 CSS `@keyframes ui-morph-square`（支援 `prefers-reduced-motion`），移除 `motion/react` 與 `"use client"`
- `src/components/favorites/FavoriteButton.tsx`：提示泡泡改用既有的 CSS `.ui-pop`，移除 `motion/react`
- `src/components/learn/EmbedBadge.tsx`：引用清單彈窗改用 CSS `.ui-pop`，移除 `motion/react`
- `src/components/reading/ChapterPicker.tsx`：章節下拉選單改用 CSS `.ui-pop`，移除 `motion/react`
- `src/components/tables/TableModalLink.tsx`：比較表彈窗改用 CSS `.ui-pop`（背景關閉改 `onMouseDown` 符合 UI 護欄），移除 `motion/react`
- `src/components/learn/ZoomableFigureImage.tsx`：全螢幕圖片檢視器移除 `motion/react`
- `src/components/learn/ScopedQuestionBlock.tsx`：`QuestionList` 改用 `next/dynamic`，並改在 `<details>` 展開（`onToggle`）時才掛載與下載 chunk
- `src/components/report/ReportButton.tsx`：`ReportForm` 改用 `next/dynamic`，並延至首次點擊開啟時才掛載 `Sheet`

## 3. 改前／改後同條件量測（`next start` + Lighthouse 行動版，3 次中位數）

| 頁面 | 指標 | 改前中位數 | 改後中位數 | 變化 |
|---|---|---:|---:|---:|
| 首頁 `/` | Performance | 91 | 93 | +2 |
| | TBT | 213 ms | 157 ms | **-26.3%** |
| | JS Bootup Time | 834 ms | 626 ms | **-24.9%** |
| | Total JS（傳輸） | 304 KB | 190 KB | **-37.5%** |
| | Unused JS | 124 KB | 23 KB | **-81.5%** |
| | 首屏 JS（raw / gz） | 1,104.1 / 334.5 KB | 707.6 / 221.5 KB | **-35.9% / -33.8%** |
| 心衰竭知識頁 `/learn/heart-failure` | Performance | 70 | 73 | +3 |
| | TBT | 1,338 ms | 990 ms | **-26.0%** |
| | JS Bootup Time | 1,404 ms | 759 ms | **-45.9%** |
| | Total JS（傳輸） | 336 KB | 209 KB | **-37.8%** |
| | Unused JS | 116 KB | 23 KB | **-80.2%** |
| | HTML 大小 | 1,072.5 KB | 607.3 KB | **-43.4%** |
| | 首屏 JS（raw / gz） | 1,170.7 / 357.9 KB | 746.6 / 234.6 KB | **-36.2% / -34.5%** |
| 考點地圖 `/chapters/423` | Performance | 82 | 84 | +2 |
| | TBT | 591 ms | 504 ms | **-14.7%** |
| | JS Bootup Time | 1,233 ms | 868 ms | **-29.6%** |
| | Total JS（傳輸） | 319 KB | 202 KB | **-36.7%** |
| | Unused JS | 115 KB | 23 KB | **-80.0%** |
| | 首屏 JS（raw / gz） | 1,142.0 / 349.5 KB | 739.7 / 234.1 KB | **-35.2% / -33.0%** |

- 互動驗證（`scripts/shot.mjs` 針對 `next start` 的 `/learn/heart-failure`）：展開 `details.kb-questions` 後成功動態載入 `QuestionList` 並渲染題卡（`open: true, cards: 9`），console 0 錯誤、0 例外。
- 所有三頁的 TBT、Bootup Time、Total JS、Unused JS 改善幅度均遠高於 10% 門檻，故全數保留。

## 4. 檢查指令結果

- `pnpm lint`：0 errors（僅既有的 `scripts/table-merge.mjs` 1 warning）
- `npx tsc --noEmit`：0 errors
- `node scripts/check-ui.mjs`：全部 9 項無增加，深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過（內容表 0、無新增查詢）
- `pnpm build`：成功（2,285 靜態頁全數通過）

## 5. 3,000 人時的讀寫量

- Supabase 讀寫量：新增 **0 次**（未登入者不再載入 Supabase JS；已登入者行為不變）

## 6. 大改建議（這次不做，留供後續參考）

1. **知識頁 RSC 內嵌資料瘦身**：`/learn/heart-failure` 改後 HTML 仍有 607 KB（主要是 51 題的題目與詳解 JSON 仍當作 `ScopedQuestionBlock` 的 props 序列化進 RSC payload，加上每個段落的 `CollapsibleSection` client wrapper）。若未來要將知識頁 TBT 從 ~990 ms 進一步壓到 300 ms 以下，可將段落考題改為展開時從靜態 JSON／API 按需讀取，並評估把 `CollapsibleSection` 改用原生 `<details>` 減少整頁 client boundary 數量。
2. **章節頁 `/chapters/[chapterId]` 題目分批水合**：目前 `/chapters/423` HTML 約 1,000 KB，若將未展開主題或列表下半部改為按需渲染，可進一步降低 TBT。
3. **首頁 CLS 0.11**：首頁在未登入時 `FirstVisitCard` 於 hydration 後讀取 `localStorage` 決定是否顯示，造成輕微位移（0.11）；未來可在需要時以固定預留高度或改放下方降低 CLS。

## 7. 跟規格不同的地方與原因

- 無；所有修改皆為低風險的延後載入與移除不必要 `motion/react`，未改資料格式與路由

## 8. 需要 Opus 或使用者決定的事

- 無
