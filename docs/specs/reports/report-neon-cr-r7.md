# 章節頁第 7 輪：HTTP 測試修正、科目頁章節卡第二版與章節頁細節定稿（R7）

2026-12-20 · Antigravity Neon（high）· 分支 `neon-cr-r7`（基底 `main` `16140ba8`）· 待審，未合併、未部署，**零 migration、0 新增 Supabase 查詢**

## 1. 11 項逐項結果（含第 0 項）

| 項目 | 狀態 | 做法與驗證摘要 |
| --- | --- | --- |
| 0. 修正 `test-chapter-reading-http.mjs` 第 74 行「缺私稿」 | ✅ 完成 | **根因判讀**：並非 R6 改變資料傳法，也非正式站管理者拿不到稿，而是 Next.js 16 Turbopack 在本機執行一般 `pnpm build`（存在 `.env.local`）時，將伺服器端 `src/lib/supabase-server.ts` 與 `src/proxy.ts` 內的 `process.env.NEXT_PUBLIC_SUPABASE_URL` 靜態內聯成 `.env.local` 的正式專案網址。隨後 `test-chapter-reading-http.mjs` 啟動 `next start` 傳入本機替身 `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3581` 被忽略，`@supabase/ssr` 找不到 `sb-127-auth-token` 導致 `isAdmin()` 回 `false` 而落回舊版。<br>**修法**：於純伺服器端 `src/lib/supabase-server.ts` 與 `src/proxy.ts` 透過 `runtimeServerEnv(key, buildFallback)`（`process.env[key] \|\| buildFallback`）優先讀取執行期環境變數，無綁定時回落至建置期內聯值（Cloudflare Workers 行為不變）。**驗證**：不加任何環境變數覆寫直接跑 `pnpm build && node scripts/test-chapter-reading-http.mjs`，390／403 HTML、RSC、分段、精選題、題組定位與未登入、僅 `devmode=1`、一般會員、未開 DEV 管理員與偽造預覽參數全部拒絕皆通過，替身僅收到 `GET` 請求，結束後已刪 `.next` |
| 1. 科目頁章節卡雙淺色按鈕（讀本章／看考點 vs 看考題） | ✅ 完成 | `src/components/subjects/ChapterGrid.tsx` 將左鈕「讀本章／看考點」一律改為 `variant="soft"`（科目色淺底 `bg-subj-light`＋科目色字 `text-subj-ink`），右鈕「看考題」改為白底（`bg-card`）＋科目色細框（`border-subj-accent`）＋科目色字（`text-subj-deep`），保留深色實心（`variant="subject"`）專供頁首「前往刷題」；淺／深色模式皆一眼分出主次且對比充裕 |
| 2. 「看考題」靠左緊接左鈕 | ✅ 完成 | 兩顆按鈕群組靠左（`gap-1.5`），取消左右分推，仍保留左鈕延伸連結（`after:inset-0`）與右鈕 `z-10` 獨立點擊、無巢狀 `<a>` |
| 3. 進度圈放大至 64px 跨整張卡高度 | ✅ 完成 | `src/components/subjects/ProgressMeter.tsx` 將 `ChapterProgressRing` 由 `48px` 放大為 `64px`（`size-16`、線寬 `5px`、內徑 `52px`），圈內數字同步放大為 `text-ui font-bold`＋`text-meta`；右側垂直置中跨整張卡內容高度，三位數 `101 /133`、`146 /159`、`88 /139` 與 `0 /180` 在 1440 與 390 寬皆清晰不擠壓 |
| 4. 期中／期末標記移到按鈕列後方 | ✅ 完成 | 拿掉章名下方獨立的 `min-h-6` 列，將 `<SchoolPlanChapterBadge compact />` 放在兩顆按鈕後面同一行（外層 `flex-wrap` 位於左欄內，長章名換行時標記仍跟著按鈕列、絕不跑到進度圈底下；按鈕微調為 `px-2.5`＋`gap-x-1.5`，實測「期中考／期末考」在 1440 與 390 寬皆與按鈕同列，更長考試名放不下時自然換至按鈕下方） |
| 5. 「一、」與「(一)」標題文字皆用科目色 | ✅ 完成 | `src/components/reading/ChapterReader.tsx` 大節 `<h2>` 維持 `text-subj-deep`，子節 `<h3>` 由 `text-strong` 改為 `text-subj-deep`，使「一、」與「(一)」編號及後方標題文字統一為科目色 |
| 6. 展開／收合 `>` 箭頭改灰色 | ✅ 完成 | `src/components/reading/ChapterPassage.tsx` 將 `<ChevronRight>` 由 `text-subj-deep` 改為與知識頁 `CollapsibleSection.tsx` 相同的 `text-muted`（淺色 `rgb(107, 107, 112)`、深色 `rgb(155, 163, 180)`） |
| 7. 章節頁表頭改科目色、知識頁維持藍色 | ✅ 完成 | `ChapterReader.tsx` 根節點加掛 `data-chapter-reading=""`，於 `src/app/globals.css` 新增 `[data-chapter-reading] .kb-table-wrap th { color: var(--subj-deep); }`（含放大閱讀 `TableReader` 亦套用）；實測 `/chapters/390` 表頭為基護科目色 `rgb(173, 92, 40)`（深色 `rgb(244, 174, 130)`），`/learn/nursing-process` 表頭維持品牌藍 `rgb(44, 90, 150)` |
| 8. 右上「看考題」改為「本章考題 N 題」框放本章重點上方 | ✅ 完成 | 移除 `ChapterReader.tsx` 右上角「看考題」按鈕（僅留「舊考點」退路），於 `#cr-intro`（「本章重點」）上方新增比照知識頁 `ExamPresence` 樣式的 `data-chapter-exam-box` 框（標題「本章考題 N 題」、右側「看考題」淺色鈕，正式模式另附匯出與「刷本章」，有跨章題時附小字「另有 M 題跨章收錄」）；章節頁本身即單章，不重複列「出現在」 |
| 9. 「含跨章收錄」移至範圍右側同一行＋降高範圍選擇框 | ✅ 完成 | `SittingFilterBar.tsx` 新增 `inlineTrailing` 插槽並由 `page.tsx`（讀本章）傳入 `<CrossChapterToggle />`，取消下方獨立一列；同時將 `SittingFilterBar` 內的 `[&_select]` 統一改為 `h-8 min-h-8 py-0 text-meta`（原本僅 `max-md` 降高，桌機維持 `44px`），`CrossChapterToggle` 視覺高度改為 `min-h-8`（保留 `::after` 44px 點擊熱區），外距收斂為 `space-y-1.5`。**前後高度對照見第 2 節** |
| 10. 讀本章左側目錄比照考題頁提供返回、搜尋與切章下拉 | ✅ 完成 | `ReadingSidebar.tsx` 移除 `paused ? <p>...</p> : (...)` 隱藏邏輯，讀本章（含 DEV 預覽）一律在返回鍵下方顯示「🔍 搜尋本科」與 `ChapterPicker` 切章下拉選單，目錄樹維持 R6 的知識頁 `TocTreeList` 模板與「一、」「(一)」編號；`ChapterPicker` 新增 `preview` 屬性，DEV 預覽維持 DATA-2（不讀寫 `localStorage` 提示、不寫 `sessionStorage` 歷史標記、以原頁 `<a>` 導航不預取私稿） |
| 11. 列出章節頁目錄與知識頁目錄的差異清單（本輪不改） | ✅ 完成 | 完整差異清單列於下方**第 3 節**，供下一輪拍板與對齊 |

## 2. 第 9 項：範圍選擇框前後高度對照（實測像素）

| 畫面與視窗 | 改前 `<select>` 高度 | 改後 `<select>` 高度 | 改前範圍區整體高度 | 改後範圍區整體高度 | 備註 |
| --- | --- | --- | --- | --- | --- |
| 讀本章（1440px，`/chapters/390`、`403`） | `44px` | **`32px`**（−12px） | `~104px`（範圍列 72px＋下方跨章列） | **`56.2px`**（−48px） | 「含跨章收錄」併入同列右側（`crossSameRow: true`） |
| 讀本章（390px，`/chapters/390`、`403`） | `32px` | **`32px`** | `~92px`（範圍列 60px＋下方跨章列） | **`56.2px`**（−36px） | 390 寬「範圍 105-1 到 115-3 含跨章」單行不換行 |
| 看考題（1440px，`/chapters/390?view=quiz`、`403?view=quiz`） | `44px` | **`32px`**（−12px） | `~72px` | **`56.2px`**（−16px） | 桌機選單高度與膠囊按鈕（32px）齊平 |
| 看考題（390px，`/chapters/390?view=quiz`、`403?view=quiz`） | `32px` | **`32px`** | `~60px` | **`56.2px`**（−4px） | 觸控裝置仍由 `globals.css` 維持 `font-size: 16px` 防 iOS 縮放 |

## 3. 第 11 項：章節頁目錄 vs 知識頁目錄差異清單（留給下一輪）

對照 `src/components/reading/ReadingSidebar.tsx`、`ReadingFrame.tsx`、`ChapterReader.tsx`（`ReadingContents`）與 `src/components/learn/ArticleShell.tsx`、`ArticleToc.tsx`：

1. **頂部控制列外觀與功能**：
   - 知識頁（`ArticleToc`）：無框純圖示「🔍 搜尋知識庫」＋單行截斷文章標題（不可切換）＋「⌃ 全部展開」「⌄ 全部收合」兩顆鈕，整列放在 `<nav>` 內隨目錄一起捲動。
   - 章節頁（`ReadingSidebar`）：有框 36×36「🔍 搜尋本科」按鈕＋有框多行 `ChapterPicker` 切章下拉選單（含首次提示條），放在 `<nav>` 外部 sticky 固定不捲動；**沒有「全部展開／全部收合」兩顆鈕**。
2. **主題色調**：
   - 知識頁固定品牌藍（`TocTreeList tone="blue"`：`bg-light text-deep`）；章節頁使用考科色（`tone="subject"`：`bg-subj-light text-subj-ink`）。
3. **目錄深度與收合展開規則**：
   - 知識頁涵蓋 H2（`一、`）、H3（`(一)`）、H4（`1.`），其中第三層（`1.` 以下）預設隱藏、捲動或點到父節時才自動展開；首項為「重點摘要」（正文預設收合），末尾若有綜合考題則列「綜合考題」。
   - 章節頁（讀本章）目前只列兩層：首項「本章重點」（正文常開）＋大節（`一、`）＋子節（`(一)`），**未列出子節底下各可收合引用段落（`ChapterPassage` 標題，相當於 H4）**，也未列考題區節點。
4. **點擊目錄項目後的回饋與展開行為**：
   - 知識頁（`ctx.reveal`）點擊時自動展開目標與所有祖先段落、平滑捲動，並對標題觸發短暫底色閃爍（`data-flash`／`kb-flash`）。
   - 章節頁（`ReadingContents`）點擊若落在尚未懶載入的後續大節，會依序抓 chunk 後才跳轉；**沒有目標標題底色閃爍回饋**，且若直接命中已在 DOM 中的節點（未走 `focusHash`）不會主動展開該節底下手動收合的 `ChapterPassage`。
5. **Scroll-spy 與捲動偏移量**：
   - 知識頁追蹤 `[data-kb-heading]`、標題 `scroll-mt-4`；章節頁追蹤 `[data-cr-section]` 並靠 `MutationObserver` 應對懶載入大節、區塊 `scroll-mt-24`，兩邊定位落點高度不同。
6. **響應式常駐側欄 vs 浮動抽屜斷點**：
   - 知識頁看**視窗寬度**（`lg` 1024px 出現側欄、`xl` 1280px 三欄置中，`TocDrawer` 用 `hideAt="lg"`）。
   - 章節頁看**容器寬度**（`lg:@3xl` 內容區 ≥ 48rem 出現側欄、`lg:@6xl` 72rem 三欄置中，`TocDrawer` 用 `hideAt="container"`）；當主側欄展開或右側知識面板開啟時，章節頁可能先退回浮動抽屜而知識頁仍顯示側欄。
7. **手機目錄抽屜標題與固定區**：
   - 知識頁抽屜標題為「目錄」，搜尋與標題列放在捲動區內；章節頁抽屜標題為「章節目錄」，搜尋與切章選單固定在 `header` 區不隨清單捲動。

## 4. 改了哪些檔

- `src/lib/supabase-server.ts`、`src/proxy.ts`：伺服器端 Supabase URL／Key 改優先讀取執行期環境變數、無值時回落建置期內聯值，修正本機正式建置跑 `test-chapter-reading-http.mjs` 失敗於第 74 行
- `src/components/subjects/ChapterGrid.tsx`、`src/components/subjects/ProgressMeter.tsx`：科目頁章節卡雙淺色按鈕靠左、64px 進度圈跨整卡高度、期中／期末標記移至按鈕列後方
- `src/components/reading/ChapterReader.tsx`：子節 `<h3>` 標題改科目色、加 `data-chapter-reading=""`、移除右上「看考題」按鈕改於「本章重點」上方放「本章考題 N 題」框
- `src/components/reading/ChapterPassage.tsx`：展開／收合 `<ChevronRight>` 改為灰色 `text-muted`
- `src/app/globals.css`：新增 `[data-chapter-reading] .kb-table-wrap th { color: var(--subj-deep); }`（知識頁維持藍色）
- `src/app/(site)/chapters/[chapterId]/page.tsx`、`src/components/reading/SittingFilterBar.tsx`、`src/components/reading/SittingControls.tsx`、`src/components/reading/ChapterActions.tsx`：「含跨章收錄」移入範圍列右側同一行，讀本章與看考題範圍選單統一降高至 32px（`h-8`）
- `src/components/reading/ReadingSidebar.tsx`、`src/components/reading/ChapterPicker.tsx`：讀本章（含 DEV 預覽）左側目錄常駐返回、搜尋本科與切章下拉，DEV 預覽維持 DATA-2 不寫儲存區
- `scripts/test-chapter-reading-r6.mjs`、`scripts/test-chapter-reading-r7.mjs`（新增）：補齊 R7 靜態與邏輯護欄（76／76 通過）
- `docs/網站/閱讀/章節頁.md`、`docs/網站/導覽/目錄.md`：同步最新介面與目錄規則

## 5. 驗收逐項結果

- `node --test scripts/test-chapter-reading.mjs scripts/test-chapter-reading-access.mjs scripts/test-chapter-answers.mjs scripts/test-chapter-reading-r4.mjs scripts/test-chapter-reading-r6.mjs scripts/test-chapter-reading-r7.mjs`：**76／76 通過**
- 本機正式建置 `pnpm build`（含 `.env.local`，無環境變數覆寫）＋ `node scripts/test-chapter-reading-http.mjs`：**全數通過**（390／403 HTML、RSC、分段、精選題、題組定位、空稿與未登入／`devmode=1`／一般會員／未開 DEV 管理員／偽造預覽參數拒絕全過，替身僅收到 `GET`），完成後已刪除 `.next`
- `node scripts/check-chapter-reading.mjs --baseline`：通過（26 章 1,860＋543、聯集 2,182 題、316 引用與 CBC 三錨七表通過，放行 0 章，0 警告）
- `npx next typegen && npx tsc --noEmit`：**0 錯誤**
- `pnpm lint`：**0 錯誤**，5 個既有警告（`scripts/e3-zero-check.mjs` 4 則、`scripts/table-merge.mjs` 1 則）
- `node scripts/check-ui.mjs`：9 項護欄全無增加，深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過，**0 新增查詢**
- `node scripts/docs-sync-check.mjs`：通過，已同步章節頁與目錄說明文件
- 瀏覽器截圖（單一 3300 dev server，開前確認無其他 `next dev`/`next build`，完成後關閉並刪 `.next`）：**21 張截圖全部通過**（`consoleErrors: []`、`exceptions: []`、`overflowX: false`、`dupIds: []`）

### 截圖清單（位於 `docs/specs/reports/`）

| 畫面 | 1440 淺色 | 1440 深色 | 390 淺色 | 390 深色 |
| --- | --- | --- | --- | --- |
| 科目頁章節卡（基護：讀本章／看考點＋期中／期末標記＋三位數題數 `129`/`133`/`159`） | [基護 1440 淺](neon-cr-r7-subject-fa-light-1440.png) | [基護 1440 深](neon-cr-r7-subject-fa-dark-1440.png) | [基護 390 淺](neon-cr-r7-subject-fa-light-390.png) | [基護 390 深](neon-cr-r7-subject-fa-dark-390.png) |
| 科目頁章節卡（產科：15 字長章名＋期中／期末標記＋三位數 `139`/`180` 並排） | [產科 1440 淺](neon-cr-r7-subject-op-light-1440.png) | [產科 1440 深](neon-cr-r7-subject-op-dark-1440.png) | [產科 390 淺](neon-cr-r7-subject-op-light-390.png) | [產科 390 深](neon-cr-r7-subject-op-dark-390.png) |
| `/chapters/390` 讀本章（含子節科目色＋灰箭頭＋科目色表頭＋切章下拉細部圖） | [390 讀本章 1440 淺](neon-cr-r7-390-read-light-1440.png) ｜ [390 細部與下拉](neon-cr-r7-390-read-detail-light-1440.png) | [390 讀本章 1440 深](neon-cr-r7-390-read-dark-1440.png) | [390 讀本章 390 淺](neon-cr-r7-390-read-light-390.png) | — |
| `/chapters/390?view=quiz` 看考題（範圍選單降高 32px） | [390 看考題 1440 淺](neon-cr-r7-390-quiz-light-1440.png) | [390 看考題 1440 深](neon-cr-r7-390-quiz-dark-1440.png) | [390 看考題 390 淺](neon-cr-r7-390-quiz-light-390.png) | — |
| `/chapters/403` 讀本章 | [403 讀本章 1440 淺](neon-cr-r7-403-read-light-1440.png) | [403 讀本章 1440 深](neon-cr-r7-403-read-dark-1440.png) | [403 讀本章 390 淺](neon-cr-r7-403-read-light-390.png) | — |
| `/chapters/403?view=quiz` 看考題（範圍選單降高 32px） | [403 看考題 1440 淺](neon-cr-r7-403-quiz-light-1440.png) | [403 看考題 1440 深](neon-cr-r7-403-quiz-dark-1440.png) | [403 看考題 390 淺](neon-cr-r7-403-quiz-light-390.png) | — |

## 6. 3,000 人時的讀寫量

- 本輪所有改動均為前端版面／樣式與既有靜態／快取資料重排，**0 新增 Supabase／D1 查詢、0 migration**。
- `ChapterPicker` 在 DEV 預覽停用本機儲存讀寫並改原頁導航，維持 DATA-2 零寫入與零預取。

## 7. 待 A 審查與下一輪

- 無阻礙，待 A（Opus）審查後再合併；未合併、未部署。
- 第 11 項已列出 7 項章節頁目錄 vs 知識頁目錄差異供下一輪拍板；工具列「顯示螢光」切換依指示留待螢光筆重開時一併處理。
