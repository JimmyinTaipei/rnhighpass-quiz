# A-4 回報：國考趨勢（考點地圖頁首）與各章節統計（科目頁）

- 分支：`a-4-trends`（從 `a-3-chapter-weak` `e41a64f` 切出）
- 工作目錄：`../rnhighpass-quiz-d`（port 3200）
- 日期：2026-12-06

## 1. 改了哪些檔

- `database/scripts/export_static_content.py`：新增 `sitting_year()` 與 `build_chapter_trends()`，在匯出靜態檔時計算全部 162 章主章題的歷年總數（`total`）、近 5 年題數（`recent5`，111–115 年）、前 5 年題數（`prev5`，106–110 年）與逐年題數陣列（`by_year`，105–115 年），一併寫進 `public/content-data/meta.json` 的 `chapter_trends` 欄位（D7 逐位元穩定，不查資料庫）。
- `public/content-data/meta.json`、`public/content-data/version.json`：執行 `database/scripts/export_all_static.sh` 重新匯出（僅這兩檔更新；`meta.json` 669.6 KB → 682.1 KB，+12.5 KB，遠低於 5 MB 單檔上限；其餘 299 個靜態內容檔與衍生檔 0 變動）。
- `src/lib/content/types.ts`、`src/lib/content/static-source.ts`、`src/lib/content/index.ts`、`src/lib/data.ts`：新增 `ChapterTrend` 型別，於既有的 `loadMeta()` 快取建立 `chapterTrends` 索引，並對外提供 `getChapterTrend(chapterId)` 與 `getChapterTrendsByIds(chapterIds)`（0 新增讀檔、0 Supabase 查詢；dev overlay 透過 `...base` 自動繼承）。
- `src/components/reading/ChapterTrendBar.tsx`（新增）：考點地圖頁首的「國考趨勢」卡片（純伺服器元件、純 CSS 與 UI system token），顯示「近 5 年 N 題，前 5 年 M 題」、兩條比例橫向對照小長條（近 5 年用 `bg-subj-accent`、前 5 年用 `bg-fill-strong`），以及右側 10 年（106–115 年）逐年直條小圖（含滑鼠提示各年題數與無障礙 `aria-label`）。
- `src/components/reading/ChapterMap.tsx`、`src/app/(site)/chapters/[chapterId]/page.tsx`：章節頁從靜態 `meta.json` 取得 `chapterTrend` 傳入 `ChapterMap`，於考點地圖頁首顯示 `ChapterTrendBar`。
- `src/lib/actions.ts`：`listAnswerStatus()` 沿用原本單次 `getAnswerData()`，回傳值補上 `currentWrong: currentMistakeIds(states)`（0 新增查詢，且僅傳目前答錯的題號以縮小傳輸量）。
- `src/lib/quiz-index.ts`：`AnswerProgress` 新增 `correctBySubject` 與 `correctByChapter`，以既有的 `answered` 扣掉 `currentWrong` 算出最近一次答對題數（與統計頁、目標頁正確率口徑一致）；開發預覽 `demoStatus()`（`?demo-progress=1`）一併產生多段正確率與未作答章節供截圖驗證。
- `src/components/subjects/ProgressMeter.tsx`：新增選填 `showStats?: boolean`（預設 `false`，`/subjects` 總覽維持精簡「已做 XX%」），開啟時顯示進度條、「已做 X／Y 題」與「正確率 Z%」（低於 60% 用 `text-incorrect-ink`，未作答顯示「尚未作答」）。
- `src/app/(site)/subjects/[subjectId]/page.tsx`、`src/components/subjects/ChapterGrid.tsx`：科目頁從 `meta.json` 載入各章趨勢並於每個章節格呈現「歷年 N 題」「近 5 年 M 題」，登入後加上 `<ProgressMeter ... showStats />` 呈現「我的作答數與正確率」；順手把原本章節格的 2 處 `text-xs` 換成 `text-meta`。
- `scripts/ui-baseline.json`：`text-xs` 違規數由 92 降至 90，依規範跑 `node scripts/check-ui.mjs --update` 更新基準。
- `scripts/test-chapter-trends.ts`（新增）：驗證 `meta.json` 的 `chapter_trends` 結構、全 162 章的 `total`／`recent5`／`prev5`／`by_year` 與 `chapters/<id>.json` 主章題 0 差異，以及 `staticSource.getChapterTrend`／`getChapterTrendsByIds`。
- `docs/specs/round-1206/a4-*.png`（新增）：考點地圖頁首趨勢與科目頁章節統計 1440px 淺／深色與未登入截圖共 5 張。

## 2. 驗收逐項結果

| 項目 | 結果 | 說明 |
|---|---|---|
| `bash database/scripts/export_all_static.sh` | ✅ 通過 | 完整跑完 4 支靜態匯出腳本；只改動 `meta.json`（+12.5 KB）與 `version.json`，全庫 9,210 題、162 章 0 差異 |
| 單元測試 `node --experimental-strip-types scripts/test-chapter-trends.ts` | ✅ 通過（3/3） | 全 162 章與 `chapters/<id>.json` 逐題比對 0 差異，`staticSource` 讀取正確 |
| 考點地圖頁首趨勢截圖（淺／深 1440px） | ✅ 通過 | `a4-chapter-map-light-1440.png`、`a4-chapter-map-dark-1440.png`（內外 Ch02）：顯示「近 5 年 48 題，前 5 年 41 題」、兩條對照小長條（單行不折行）與 106–115 年逐年小長條，0 consoleErrors／0 exceptions |
| 科目頁章節統計截圖（淺／深／未登入 1440px） | ✅ 通過 | `a4-subject-light-1440.png`、`a4-subject-dark-1440.png`（`?demo-progress=1`）呈現歷年題數、近 5 年題數、已做題數與正確率（含 < 60% 紅字與尚未作答）；`a4-subject-guest-light-1440.png` 未登入狀態只顯示歷年與近 5 年題數，版面乾淨；0 consoleErrors／0 exceptions |

## 3. 靜態檢查與護欄

- `npx tsc --noEmit`：✅ 通過（0 errors）
- `pnpm lint`：✅ 通過（0 errors，僅既有 `scripts/table-merge.mjs:34` warning）
- `node scripts/check-ui.mjs`：✅ 通過（各項違規數 0 增加，其中預設字級由 92 降至 90 並更新基準；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：✅ 通過（內容表 0 處，總計 59 處呼叫無新增）

## 4. 3,000 人時的讀寫量

- **章節考點地圖頁（`/chapters/[id]?view=map`）**：**0 新增 Supabase 查詢、0 新增靜態檔案請求**。趨勢資料已內嵌在頁面本來就會讀取並快取的 `public/content-data/meta.json` 中。
- **科目頁（`/subjects/[subjectId]`）**：**0 新增 Supabase 查詢**。各章歷年題數與近 5 年題數來自 `meta.json`；我的作答數與正確率沿用原本 `ProgressMeter` → `useAnswerProgress()` → `listAnswerStatus()` 的單次 `getAnswerData()` 呼叫（同分頁模組層級快取，不重複抓），僅在回傳 JSON 多帶 `currentWrong` 陣列（約占已作答題的 20–30%）。未登入者仍為 0 筆作答資料。

## 5. 跟本文件不同的地方與原因

1. **考點地圖頁首趨勢以「主章題」統計並於說明註明**：考點地圖總計列原本寫「歷年 N 題（含跨章收錄）」，而科目頁章節列遵循 `MAIN_COUNT_NOTE` 使用「主章題（S2）」。為避免同一章在科目頁看到的「近 5 年 M 題」與點進考點地圖後看到的數字對不起來，兩處統一使用 `meta.json` 的主章題趨勢，並在趨勢卡底部加一行「以本章主章題統計（歷年共 N 題）」清楚對齊口徑。
2. **「小長條」同時提供 5 年對照橫條與 10 年逐年直條**：橫條直接呼應「近 5 年 N 題，前 5 年 M 題」的總量比較，右側附 106–115 年逐年小長條可一眼看出近年是否持續升溫或僅單年暴增；皆為純 CSS 無第三方圖表套件，符合使用者「先照建議做，看到實際畫面再調」的原則。
3. **色彩遵循 UI system 規範**：不用綠／紅代表出題數上升或下降（綠／紅／橘保留給答對／答錯／警示），改用該考科色（`bg-subj-accent`）標示近 5 年、中性灰（`bg-fill-strong`）標示前 5 年。

## 6. 需要 Opus 或使用者決定的事

1. **視覺調整確認**：請檢視 `a4-chapter-map-*.png` 與 `a4-subject-*.png`，確認考點地圖頁首是否要同時保留「5 年對照橫條＋10 年逐年小長條」（或只留其中一種）、以及科目頁章節格資訊密度是否合適。
2. **口徑確認**：考點地圖頁首趨勢是否維持以「主章題」統計（與科目頁完全一致），或希望改成「含跨章收錄」。
3. 上線後用真人登入帳號開啟 `/subjects/07_內外`，確認各章已做題數與正確率與 `/stats` 一致。
