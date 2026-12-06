# 批次 2 總回報：A-3 → A-4

- 審核分支鏈：`main` (`da8ce04`) → `a-3-chapter-weak` (`e41a64f`) → `a-4-trends` (`9666578`＋本回報 commit)
- 工作目錄：`../rnhighpass-quiz-d`（port 3200）
- 日期：2026-12-06
- 共同護欄：全程 **0 migration**、**0 資料庫結構改動**、`npx tsc --noEmit` 0 errors、`pnpm lint` 0 errors（僅既有 `scripts/table-merge.mjs:34` warning）、`node scripts/check-ui.mjs` 0 新增且預設字級基準由 92 降至 90＋深色兩組宣告一致、`node scripts/supabase-usage-audit.mjs --strict` 內容表 0 處（總計 59 處，各頁載入 0 新增查詢）。

---

## 1. A-3：目標頁「章節弱點」（`e41a64f`）

詳見 [`report-A-3.md`](report-A-3.md)。

- **改了什麼**：維持國考目標不加「依章節」；在 `src/lib/plans.ts` 新增沿用統計頁「每題最近一次作答、去重計題」口徑的 `rankWeakChapters()`、`computeNationalWeakChapters()`、`computeSchoolWeakChapters()` 與 `planChapterWrongQuizHref()`，只算目標範圍內、作答滿 5 題且至少有 1 題目前答錯的章節，依正確率低到高列前 5 名；新增共用 UI 元件 `PlanWeakChaptersList` 掛入國考目標（各考科進度與考卷方格之間）與進行中學校考試卡片（整體進度與章節清單之間），每列提供「做錯題」「讀重點」；在 `/chapters/[chapterId]/quiz` 擴充 `?wrong=1`（沿用既有 `getAnswerData()`，0 新增查詢）與 `return=plan-national|plan-school` 返回對應分頁。
- **驗收結果**：`node --experimental-strip-types scripts/test-weak-chapters.ts` 4/4 通過；`scripts/shot.mjs` 完成 4 張 1440px 淺／深色全頁截圖（`a3-national-light-1440.png`、`a3-national-dark-1440.png`、`a3-school-light-1440.png`、`a3-school-dark-1440.png`），0 consoleErrors、0 exceptions。
- **跟規格不同處**：(1) 額外排除「作答 ≥ 5 題但 0 錯題（正確率 100%）」的章節，避免無錯題章節列進弱點且點「做錯題」為空；(2) 「做錯題」在 `/chapters/[chapterId]/quiz` 擴充 `?wrong=1`（比照 A-1 `?unanswered=1`），與目前錯題口徑、目標梯次範圍及回目標頁路徑完全一致；(3) 學校考試尚未作答（0 題）的場次不顯示弱點空框以維持多場考試版面精簡。
- **要決定的事**：(1) 確認同意「100% 無錯題不列弱點」與「學校考試 0 作答場次不顯示弱點空框」；(2) 上線後真人登入從國考與學校考試章節弱點各點一次「做錯題」，確認訂正後返回目標頁數字即時更新。

---

## 2. A-4：國考趨勢與各章節統計（`9666578`）

詳見 [`report-A-4.md`](report-A-4.md)。

- **改了什麼**：在 `database/scripts/export_static_content.py` 匯出靜態檔時預先算好全 162 章主章題的歷年總數、近 5 年（111–115 年）、前 5 年（106–110 年）與逐年（105–115 年）題數，寫入 `public/content-data/meta.json` 的 `chapter_trends` 並完整重跑 `database/scripts/export_all_static.sh`（僅 `meta.json` +12.5 KB 與 `version.json` 變動，0 資料庫查詢）；於 `static-source.ts` 與 `data.ts` 提供 `getChapterTrend`／`getChapterTrendsByIds`；新增純 CSS 伺服器元件 `ChapterTrendBar` 放進考點地圖頁首，呈現「近 5 年 N 題，前 5 年 M 題」、5 年對照橫向小長條與 10 年逐年小長條；`listAnswerStatus()` 沿用單次 `getAnswerData()` 補回傳 `currentWrong`（0 新增查詢），`useAnswerProgress()` 與 `ProgressMeter`（`showStats`）於科目頁每個章節格呈現「歷年 N 題」「近 5 年 M 題」「已做 X／Y 題」「正確率 Z%」。
- **驗收結果**：`bash database/scripts/export_all_static.sh` 通過；`node --experimental-strip-types scripts/test-chapter-trends.ts` 3/3 通過（全 162 章與 `chapters/<id>.json` 主章題 0 差異）；`scripts/shot.mjs` 完成 5 張 1440px 截圖（`a4-chapter-map-light-1440.png`、`a4-chapter-map-dark-1440.png`、`a4-subject-light-1440.png`、`a4-subject-dark-1440.png`、`a4-subject-guest-light-1440.png`），0 consoleErrors、0 exceptions。
- **跟規格不同處**：(1) 考點地圖頁首趨勢與科目頁統一以「主章題」計算並在趨勢卡加註「以本章主章題統計（歷年共 N 題）」，確保同一章兩處數字一致；(2) 小長條同時呈現 5 年對照橫條與 10 年逐年直條；(3) 依 UI system 規範不用綠／紅代表出題數增減，改用考科色（近 5 年）與中性灰（前 5 年）。
- **要決定的事**：(1) 檢視 `a4-chapter-map-*.png` 與 `a4-subject-*.png` 確認視覺版面（趨勢卡是否保留雙圖、科目頁章節格密度是否合適）；(2) 確認考點地圖頁首趨勢維持「主章題」口徑或改採「含跨章收錄」；(3) 上線後真人登入確認 `/subjects/07_內外` 各章作答數與正確率與 `/stats` 一致。
