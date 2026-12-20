# 章節頁第 6 輪：照知識頁統一與科目頁進度圈（R6）

2026-12-20 · Antigravity Neon（high）· 分支 `neon-cr-r6`（基底 `main` `bdb1d953`）· 待審，未合併、未部署，**零 migration、0 新增 Supabase 查詢**

## 1. 9 項逐項結果

| 項目 | 狀態 | 做法與驗證摘要 |
| --- | --- | --- |
| 1. 國考章節趨勢直接展開 | ✅ 完成 | 移除 `src/app/(site)/chapters/[chapterId]/page.tsx` 的 `collapsible` 傳參，刪除 `src/components/reading/ChapterTrendBar.tsx` 的收合 `<details>` 分支（全站無其他呼叫端），章節頁「讀本章」與「舊考點」皆直接展開顯示趨勢長條與近 10 年逐年小長條 |
| 2. 工具列照知識頁統一 | ✅ 完成 | 抽出共用 `KnowledgeHeaderToolbar` 與 `KnowledgeSectionActions`（`src/components/learn/KnowledgeToolbars.tsx`），並從 `TargetNotesDrawer.tsx` 匯出 `NoteIcon` 與 `TableNotesProvider`；`ArticleView`、`CollapsibleSection`、`ChapterReader`、`ChapterTools` 四處改用同一套元件。章首整行工具列為「建議改進（旗子）→ 本章段落筆記總覽 → 整章星星」，各引用段落右側為「建議改進 → 段落筆記 → 星星」，皆掛在知識庫原段落 `slug#anchor`。螢光筆維持全站 `NOTES_SCOPE_PUBLIC.highlight = false` 不另開；實測於 `/chapters/390` 新增筆記與星星後，`/learn/nursing-process` 原段落即時同步顯示 |
| 3. 左側目錄同知識頁模板 | ✅ 完成 | 由 `src/components/learn/ArticleToc.tsx` 抽出共用 `TocTreeList`（支援 `tone="blue" \| "subject"`），`ReadingContents` 改用同元件、同縮排導引線與父層路徑強調，保留考科色、維持不顯示題數 |
| 4. 表格照知識頁完全一致 | ✅ 完成 | 刪除 `src/components/reading/ChapterPassage.tsx` 自製的 `ReadingTable` 與「開啟原表 ↗」外連，直接渲染知識頁 `ScrollableTable`（含左右完整外框線、放大閱讀 `TableReader`、表格筆記 `TableNoteButton` 與表格星星 `FavoriteButton`）。同步擴充 `kbNotesSummary`／`getChapterKbNoteTargets` 以單次 D1 查詢（走既有 `notes_user_target` 索引）同時取本人 `kb` 與 `table` 計數；另於 `ScrollableTable` 放大閱讀開啟時隱藏行內表格複本，驗證 403 含 `<tr id>` 表格放大時全頁重複 ID 為 `[]` |
| 5. 題數入口重整 | ✅ 完成 | 移除 `QuizLinks`（「本節 N 題 →」「另有跨章 M 題 →」）與子節內零散 `ChapterPractice`；大節與子節標題右側有題時改放 `SectionCountPill`（「N 題 ↓」或「跨章 M 題 ↓」），同頁捲動到大節底部唯一的 `GroupQuestionBox`（外觀比照知識頁 `ExamPresence`：標題「本節考題 N 題」、右側「刷本節考題」、同框小字「另有 M 題出自其他章」附連結、框內放預設收合的 0～3 題精選練習）。`types.ts` 新增 `groupPracticeIds`（依子節輪流精選至多 3 題）與 `allGroupPracticeIds`，API route 支援以大節 key 取精選池；同步更新 `docs/網站/題目/題數口徑.md` 等 5 份說明文件 |
| 6. 嵌入題作答／展開後選單 | ✅ 完成 | 移除 `ChapterPractice.tsx` 的簡化版 `Trial`／`TrialExplanation`，正式模式與 DEV 預覽一律改用與題目頁完全相同的 `QuestionCard`＋`Explanation`（作答、單題看答案或切「直接看考題」後固定顯示「詳解／筆記／留言」三分頁，即使 0 筆記 0 留言也照樣顯示）。正式模式直連 D1 `notes(type='question')` 與 U3c 留言；DEV 預覽以 `PreviewFavoritesProvider`、`ReportPreviewProvider`、`NotesProvider(demo)` 與 `CommentCounts(disabled)` 做記憶體隔離（0 外部寫入、0 額外請求），API route 於預覽模式亦由 `staticSource` 補齊 `tables`/`knowledge`/`otherChapters`/`diseaseTags` |
| 7. 「看考題」目錄維持正式版 | ✅ 完成 | `src/components/reading/TopicTree.tsx` 還原正式版 `983b5f50` 寫法，僅於 `node.questionCount > 0` 顯示「N 題」，移除 R3 加上的 `＋` 跨章拼接（跨章數留於 `title` 滑過提示與小節跨章區）。截圖驗證 `/chapters/391?view=quiz` 目錄無任何 `＋` |
| 8. 章節頁補「一、」「(一)」編號 | ✅ 完成 | `ReadingContents`（左側目錄）與 `ChapterReader`（大節 `<h2>`、子節 `<h3>`）直接沿用 `src/lib/topic-number.ts` 的 `topicNumber(0, i)`（「一、二、三、」）與 `topicNumber(1, j)`（「(一)(二)」），與考題頁 `TopicTree` 同一套編號規則 |
| 9. 科目頁章節卡改版（48px 進度圈） | ✅ 完成 | `ChapterGrid.tsx` 移除「本章 N 題」「已答 N 題」文字，改為左欄（第一行章號＋章名、第二行固定高度 `min-h-6` 放學校考試標記、無考試留空）＋右側跨兩行 48px `ChapterProgressRing`（線寬 4px、進度 `stroke-subj-accent`、底圈 `stroke-line`、圈內 `text-meta` 13px 粗體＋`text-caption` 11px 兩行，三位數 `/129`、`/159` 放得下）。三種狀態皆通過：已登入有作答（科目色弧＋`8 /62`、`title` 顯示正確率 75%）、已登入未作答（灰圈＋`0 /62`）、未登入或關閉整體進度（灰圈＋`62 題`）；讀屏分別念「已答 8 題，共 62 題」「已答 0 題，共 62 題」「本章 62 題」。保留 R4 延伸連結、左右兩鈕與無巢狀連結 |

### 第 6 項說明（是否需要動資料表）

- **沒有任何缺口需要新增或修改資料表**：題目頁的「詳解／筆記／留言」選單來自共用元件 `QuestionCard`＋`Explanation`（`NotesProvider.tsx`），筆記直接沿用現有 D1 `notes`（`target_type = 'question'`），留言直接沿用現有 U3c `comments`（`target_type = 'question'`），章節頁嵌入題直接重用同一套元件即可完整接通，**0 migration**。
- 訪客規則與題目頁完全一致：未登入訪客於公開留言啟用時沿用 `NotesProvider.tsx` 既有規則顯示「詳解／留言」（登入後三項「詳解／筆記／留言」齊全）；DEV 預覽為符合規格 DATA-2 停寫原則，於記憶體內呈現完整「詳解／筆記／留言」三分頁，切到「留言」分頁顯示預覽提示、不打留言 API。

## 2. 改了哪些檔

- `src/components/reading/ChapterTrendBar.tsx`、`src/app/(site)/chapters/[chapterId]/page.tsx`：趨勢直接展開，刪收合分支
- `src/components/learn/KnowledgeToolbars.tsx`（新增）、`src/components/learn/ArticleView.tsx`、`src/components/learn/CollapsibleSection.tsx`：抽出並共用頁首整行工具列與段落右側工具列
- `src/components/learn/ArticleToc.tsx`：抽出共用 `TocTreeList` 模板（支援 `blue`／`subject`）
- `src/components/learn/ScrollableTable.tsx`：開啟放大閱讀 `TableReader` 時隱藏行內表格複本，消除含列 `id` 表格的重複 ID
- `src/components/learn/ScopedQuestionBlock.tsx`：`QuestionBlockFrame` 補可選 `className`
- `src/components/notes/TargetNotesDrawer.tsx`：匯出 `NoteIcon`（支援 `tone="subject"`）與 `TableNotesProvider`，表格筆記抽屜支援預覽提示
- `src/components/notes/NotesProvider.tsx`、`src/components/comments/CommentCounts.tsx`：`useChapterKbNotes` 擴充支援 `table` 權限；`NotesProvider(demo)` 停用 `CommentCounts` 網路請求並於留言分頁呈現預覽提示
- `src/lib/notes/repo.ts`、`src/lib/notes/actions.ts`：`kbNotesSummary`／`getChapterKbNoteTargets` 以單次 D1 查詢回傳授權範圍的 `kb`＋`table` 目標計數
- `src/components/favorites/FavoritesProvider.tsx`：新增 `PreviewFavoritesProvider`（DEV 預覽記憶體隔離，讓正式 `FavoriteButton` 直接共用）
- `src/components/report/ReportButton.tsx`：新增 `ReportPreviewProvider`（DEV 預覽保留同圖示、開啟僅顯示不寫入提示）
- `src/components/quiz/QuestionCard.tsx`：不亂序或預覽時不觸碰 `orderSeedForVisit`／`chain-store`；預覽模式同樣啟用 `<Explanation>` 三分頁
- `src/lib/chapter-reading/types.ts`、`src/app/api/chapter-reading/[chapterId]/[sectionKey]/route.ts`：新增 `groupPracticeIds`／`allGroupPracticeIds`、支援大節 key 取精選池、預覽以純 `staticSource` 回傳 `related`
- `src/components/reading/ChapterTools.tsx`、`src/components/reading/ChapterPassage.tsx`、`src/components/reading/ChapterPractice.tsx`、`src/components/reading/ChapterReader.tsx`：全面改用共用知識頁／題目頁元件、移除「開啟原表 ↗」與 `QuizLinks`、新增每大節唯一 `GroupQuestionBox` 與「一、」「(一)」編號
- `src/components/reading/TopicTree.tsx`：還原「看考題」目錄只顯示「N 題」（無 `＋`）
- `src/components/subjects/ProgressMeter.tsx`、`src/components/subjects/ChapterGrid.tsx`：新增 48px `ChapterProgressRing` 與科目頁章節卡定案版
- `scripts/test-chapter-reading-r6.mjs`（新增）：8 項 R6 單元與靜態護欄測試
- `docs/網站/題目/題數口徑.md`、`docs/網站/閱讀/章節頁.md`、`docs/網站/導覽/目錄.md`、`docs/網站/題目/考頻與趨勢.md`、`docs/網站/收藏/個人筆記.md`：同步最新介面與口徑

## 3. 驗收逐項結果

### 單元測試、靜態檢查與稽核

- `node --test scripts/test-chapter-reading.mjs scripts/test-chapter-reading-access.mjs scripts/test-chapter-answers.mjs scripts/test-chapter-reading-r4.mjs scripts/test-chapter-reading-r6.mjs`：**70／70 通過**
- `node --experimental-strip-types scripts/test-account-favorites.ts`：**4／4 通過**
- `node scripts/check-chapter-reading.mjs --baseline`：通過（26 章 1,860＋543、聯集 2,182 題、316 引用與 CBC 三錨七表通過，放行 0 章，0 警告）
- `npx next typegen && npx tsc --noEmit`：**0 錯誤**
- `pnpm lint`：**0 錯誤**，5 個既有警告（`scripts/e3-zero-check.mjs` 4 則、`scripts/table-merge.mjs` 1 則）
- `node scripts/check-ui.mjs`：9 項護欄全部無增加（0／0、5／5、65／65、6／6、1／1、0／0、0／0、0／0、0／0），深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過，總計 64 處（9 檔｜內容表 0｜個人資料 42｜管理 22），**0 新增查詢**
- `node scripts/docs-sync-check.mjs`：85 頁中僅餘既有 3 項舊檔缺對應程式（`c3-30-gemini.md`、`c3-community-gemini.md`、`c3-gemini-技能.md`），本包 5 頁相關說明文件全數同步更新

### 瀏覽器截圖與互動實測（單一 `next dev -p 3300`，開前確認無其他 dev server，完成後關閉並刪除 `.next`）

- 15 張截圖全部通過：`consoleErrors: []`、`exceptions: []`、重複 ID `[]`（含 403 表格放大閱讀當下亦為 `[]`）、水平溢位 `false`；DEV 預覽監測 `writes: []`、無任何非 `GET /api/chapter-reading/` 請求、Supabase 替身 0 非 GET 寫入。
- **跨頁同步實測**（本機隔離公開模式＋本機模擬 Supabase＋本機 Miniflare D1，未碰正式庫）：
  1. 於 `/chapters/390` 點 `nursing-process#history` 星星、點 `kb-nursing-process-vs-medical-0b00326c` 表格星星，並於 `nursing-process#history` 寫入筆記「`R6 章節頁同步實測筆記`」存檔 → 兩顆星皆 `aria-pressed="true"`、筆記鈕顯示「`發展與步驟數的段落筆記，1 則`」。
  2. 同帳號前往 `/learn/nursing-process` → `#history` 星星已亮起（`aria-pressed="true"`）、筆記鈕顯示「`發展與步驟數的段落筆記，1 則`」、開抽屜直接看到「`R6 章節頁同步實測筆記`」、`#vs-medical` 表格星星亦為 `aria-pressed="true"`。

### 截圖清單（全部位於 `docs/specs/reports/`）

| 畫面 | 1440 淺色 | 1440 深色 | 390 手機（淺色） |
| --- | --- | --- | --- |
| 基護 Ch06（390）首屏：直接展開趨勢＋整行工具列＋同模板編號目錄 | [390 淺色](neon-cr-r6-390-light-1440.png) | [390 深色](neon-cr-r6-390-dark-1440.png) | [390 手機](neon-cr-r6-390-light-390.png) |
| 行政 Ch01（403）首屏：直接展開趨勢＋整行工具列＋同模板編號目錄 | [403 淺色](neon-cr-r6-403-light-1440.png) | [403 深色](neon-cr-r6-403-dark-1440.png) | [403 手機](neon-cr-r6-403-light-390.png) |
| 表格＋工具列＋目錄並排對照：章節頁 vs 知識頁（`護理過程與醫療過程`） | [章節頁 390](neon-cr-r6-390-table-section-light-1440.png) ｜ [知識頁原頁](neon-cr-r6-learn-nursing-process-light-1440.png) | — | — |
| 每大節單一題目框＋精選題展開作答後「詳解／筆記／留言」選單 | [題目框與三分頁](neon-cr-r6-390-questions-tabs-light-1440.png) | — | — |
| 看考題模式 `/chapters/391?view=quiz` 左側目錄（只寫「N 題」，無 `＋`） | [391 看考題](neon-cr-r6-391-quiz-light-1440.png) | — | — |
| 科目頁章節卡：已登入有作答（Ch06 `[期中考]` `8 /62` 並排 Ch07 `0 /129`） | [有作答淺色](neon-cr-r6-subject-answered-light-1440.png) | [有作答深色](neon-cr-r6-subject-answered-dark-1440.png) | [有作答手機](neon-cr-r6-subject-answered-light-390.png) |
| 科目頁章節卡：已登入未作答（`0 /62`）與訪客（`62 題`） | [未作答帳號](neon-cr-r6-subject-unanswered-light-1440.png) ｜ [訪客](neon-cr-r6-subject-guest-light-1440.png) | — | — |

## 4. 3,000 人時的讀寫量

- **正文、目錄、直接展開趨勢、表格與科目頁進度圈**：全來自靜態檔與既有 `useAnswerProgress`／`ViewerProvider` 快取，**Supabase 新增查詢 0 次**。
- **章節頁筆記計數（D1）**：沿用 R5 的單次進頁查詢 `getChapterKbNoteTargets`，僅把 `WHERE` 條件由 `target_type='kb'` 擴為 `target_type IN ('kb','table')`（仍走既有 `notes_user_target` 索引、仍是 1 次查詢），3,000 位登入者每日讀 10 章維持 30,000 次查詢／日（訪客與 DEV 預覽 0 次）。
- **嵌入精選題「詳解／筆記／留言」**：展開前 0 掛載（維持 DB-3）；展開後共用既有 `NotesProvider` 頁級摘要與 `CommentCounts` 批次計數，不新增資料表或獨立查詢路徑。

## 5. 需要 Opus 或使用者決定的事

- 無阻礙。本包涉及 `kbNotesSummary`／`getChapterKbNoteTargets` 讀取範圍擴充（`kb`＋`table`）及共用元件調整，請 A（Opus）審查後再合併；未合併、未部署。
