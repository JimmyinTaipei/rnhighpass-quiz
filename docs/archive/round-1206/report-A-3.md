# A-3 回報：目標頁「章節弱點」（國考目標＋學校考試）

- 分支：`a-3-chapter-weak`（從 `main` `da8ce04` 切出）
- 工作目錄：`../rnhighpass-quiz-d`（port 3200）
- 日期：2026-12-06

## 1. 改了哪些檔

- `src/lib/plans.ts`：新增目標頁章節弱點常數（`PLAN_WEAK_CHAPTER_MIN_ANSWERED = 5`、`PLAN_WEAK_CHAPTER_LIMIT = 5`）、型別 `PlanWeakChapter`，以及純函式 `rankWeakChapters()`、`computeNationalWeakChapters()`、`computeSchoolWeakChapters()`、`planChapterWrongQuizHref()`。算法沿用統計頁「每題最近一次作答、去重計題」口徑，只算目標範圍內、作答滿 5 題且至少有 1 題目前答錯的章節，依正確率由低到高（同率依錯題數多、作答數多排序）取前 5 名。
- `src/components/plan/PlanWeakChaptersList.tsx`（新增）：國考與學校考試共用的「章節弱點」清單元件，嚴格使用 `docs/archive/docs-2026-12/ui-system.md` token 與 `LinkButton`，每列依該章所屬考科套用 `data-group`，顯示科目（國考模式）、章節編號與名稱、正確率（低於 60% 用 `text-incorrect-ink`）、錯題數、已答題數，以及「做錯題」「讀重點」兩顆入口。
- `src/components/plan/PlanDashboardView.tsx`：接入 `subjects`、`chapters`（由既有 server 資料傳入，0 新增查詢），在「各考科進度」與「考卷方格」之間新增「章節弱點」區塊。
- `src/components/plan/PlanHubView.tsx`：把既有的 `subjects` 與 `chapters` 傳進 `PlanDashboardView`。
- `src/components/plan/SchoolPlanSection.tsx`：在進行中且已登入的 `SchoolPlanCard` 內（整體進度與所選章節清單之間）新增「章節弱點」內嵌區塊（直接重用 `computeSchoolPlanAnalytics` 結果，不重複掃索引）；未開始作答（0 題）的場次不顯示空白區以保持版面精簡。
- `src/app/(site)/chapters/[chapterId]/quiz/page.tsx`：擴充 `?wrong=1`（只出本章範圍內最近一次答錯的題，沿用既有 `getAnswerData()`，0 新增查詢）與 `return=plan-national`／`return=plan-school` 返回目標頁對應分頁；本章錯題皆已訂正時顯示空狀態並提供「重做本章全部題目」與「回目標頁」。
- `src/app/(site)/plan/page.tsx`：調整開發預覽 `buildDevDemoPlans()`（僅 `NODE_ENV === "development"`）的假作答正確率分布，方便本機截圖驗收正確率由低到高排序與低於 60% 警示色。
- `scripts/test-weak-chapters.ts`（新增）：單元測試，驗證門檻（< 5 題排除、100% 無錯題排除）、正確率排序與同率規則、前 5 名截斷、國考與學校考試範圍過濾（梯次／考科／章節）、同題去重，以及「做錯題」連結參數。
- `docs/specs/round-1206/a3-*.png`（新增）：國考目標與學校考試目標電腦版 1440px 淺／深色截圖共 4 張。

## 2. 驗收逐項結果

| 項目 | 結果 | 說明 |
|---|---|---|
| 國考目標不加「依章節」 | ✅ 通過 | 國考建立／修改表單（`NationalPlanForm`）與資料結構未改動；章節＋梯次範圍維持在學校考試 |
| 單元測試 `node --experimental-strip-types scripts/test-weak-chapters.ts` | ✅ 通過（4/4） | 門檻／排除／排序／截斷、國考範圍過濾與去重、學校考試範圍過濾、做錯題連結參數全過 |
| 國考目標截圖（淺／深 1440px） | ✅ 通過 | `a3-national-light-1440.png`、`a3-national-dark-1440.png`：章節弱點正確列出 4 章（`75% 錯 12 題` → `75% 錯 2 題` → `78%` → `80%`），每列含「做錯題」「讀重點」，0 consoleErrors／0 exceptions |
| 學校考試截圖（淺／深 1440px） | ✅ 通過 | `a3-school-light-1440.png`、`a3-school-dark-1440.png`：內外期中考（50% → 65% → 75%）與藥理期中考（57% → 85%）皆正確排序並以 `text-incorrect-ink` 標示 < 60%；未作答的兒科期末考不佔版面；0 consoleErrors／0 exceptions |
| `scripts/shot.mjs` 狀態 | ✅ 通過 | 4 張全頁截圖皆為 0 consoleErrors、0 exceptions |

## 3. 靜態檢查與護欄

- `npx next typegen && npx tsc --noEmit`：✅ 通過（0 errors）
- `pnpm lint`：✅ 通過（0 errors，僅既有 `scripts/table-merge.mjs:34` warning）
- `node scripts/check-ui.mjs`：✅ 通過（各項違規數 0 增加；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：✅ 通過（內容表 0 處，總計 59 處呼叫無新增）

## 4. 3,000 人時的讀寫量

- **`/plan` 目標頁載入**：**0 新增 Supabase 查詢**。國考與學校考試的「章節弱點」皆在瀏覽器端以已讀進來的 `answerEntries`（源自單次 `getAnswerData()`）搭配靜態 `public/quiz-index.json` 計算完成。
- **點「做錯題」（`/chapters/[chapterId]/quiz?wrong=1`）**：沿用既有的單次 `getAnswerData()`（原本 `?unanswered=1` 已使用同一函式），題目內容全部走靜態檔；3,000 人使用下對 Supabase 僅與一般章節測驗相同（每作答階段 1 次讀狀態＋交卷 1 次 `record_answers` RPC）。

## 5. 跟本文件不同的地方與原因

1. **排除「作答 ≥ 5 題但 0 錯題（正確率 100%）」的章節**：規格寫「只算目標範圍內、至少作答 5 題的章節，正確率低到高列前 5 名，每列『做錯題』『讀重點』」。若某章全對（錯 0 題），列進「弱點」且放一顆「做錯題」按鈕點進去是空的會很突兀，因此額外要求 `wrongCount >= 1`（同統計頁只列有錯題章節的精神）。
2. **「做錯題」入口採 `/chapters/[chapterId]/quiz?wrong=1`（而非 `/quiz/[subjectId]/run?pool=wrong`）**：既有刷題頁的 `pool=wrong` 口徑為「曾答錯（`everWrongIds`）」且返回頁固定回刷題設定；在 `/chapters/[chapterId]/quiz` 擴充 `?wrong=1`（沿用 A-1 `?unanswered=1` 的做法）能嚴格對齊「目前錯題（`currentMistakeIds`）」與目標梯次範圍，並把完成／離開後的返回按鈕導回 `/plan?tab=national|school`。
3. **學校考試未作答場次不顯示弱點空框**：單一學校分頁可能同時有 3～12 場考試，若尚未作答（`answered === 0`）的卡片不顯示弱點區塊，畫面更乾淨；一旦開始作答就會出現該場次的章節弱點（滿 5 題且有錯題時列出，未滿則顯示一行提示）。

## 6. 需要 Opus 或使用者決定的事

1. 確認是否同意「正確率 100%（0 錯題）不列入章節弱點」與「學校考試 0 作答場次不顯示弱點空框」。
2. 建議上線後用真實登入帳號從國考與學校考試的章節弱點各點一次「做錯題」，確認做完訂正後回目標頁數字即時更新。
