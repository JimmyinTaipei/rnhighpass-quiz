# 章節頁調整 R5（往知識頁靠攏）

2026-12-20 · Antigravity Neon（extra high）· 分支 `neon-cr-r5`（基底 `main` `52acc662`）· 程式 commit `9d49b276` · 待審，未合併、未部署，**零 migration**

## 資料庫與表結構核對（12/25 後不改現有表）

- **Supabase `user_knowledge_favorites`**：核對 `database/migrations/0014_knowledge_favorites.sql`、`0022_r1_hardening.sql`、`0023_launch_hardening.sql`，`target` 僅有長度約束 `char_length(target) between 1 and 200`（無正規式或列舉 CHECK），`enforce_favorites_limit()` 與 `delete_my_data()` 均不限制 `target` 格式；現有 407 篇知識頁無任何 `slug` 以 `chapter-` 開頭，因此 `chapter-<id>` 可直接沿用現有表且無需任何結構變更。
- **Cloudflare D1 `notes`**：核對 `database/d1-notes/migrations/0001_init.sql`，`target_type` 約束為 `('question','kb','table','free')`；章節頁引用段落筆記直接掛在 `target_type = 'kb'`、`target_id = '<slug>#<anchor>'`（與知識頁同一筆），零結構變更。

## 1. 改了哪些檔

- `src/lib/knowledge-favorites.ts`：新增 `chapterFavoriteTarget`／`parseChapterFavoriteTarget`（`chapter-<id>`）並於分組與總數計算支援章節頁收藏
- `src/lib/actions.ts`：`setKnowledgeFavorite` 對新增 `chapter-<id>` 驗證靜態章節存在（取消允許刪除舊鍵），不新增任何 Supabase 查詢位置
- `src/app/(site)/favorites/page.tsx`：將既有的 `index.chapterById` 傳入 `groupKnowledgeFavoritesWithLookup`，讓收藏本「知識頁」分頁正確辨識整章收藏
- `src/components/notebook/KnowledgeFavoriteList.tsx`：在「知識頁」分頁頂端新增「章節頁」獨立分組，避免 `chapter-<id>` 被誤判為已移除項目並維持計數一致
- `src/lib/notes/repo.ts`：新增 `kbNotesSummary`，以既有索引 `notes_user_target` 單次查詢本人全部 `kb` 筆記計數與額度
- `src/lib/notes/actions.ts`：新增 `getChapterKbNoteTargets` server action，沿用 `withNotes("kb", ...)` 權限與帳號核對
- `src/components/notes/NotesProvider.tsx`：新增 `useChapterKbNotes(preview)`（正式模式單次查 `kb` 計數；DEV 預覽純記憶體快取不打 D1）
- `src/components/notes/login-return.ts`：支援章節頁內從知識庫段落筆記登入後返回原章節頁重開抽屜
- `src/components/reading/ChapterTools.tsx`（新增）：封裝章首整章星星（`chapter-<id>`）、引用段落筆記＋星星工具列（`kb`＋`slug#anchor`）與「知識庫筆記」抽屜，並提供 DEV 預覽專用記憶體隔離模式（零寫入）
- `src/components/reading/ChapterPassage.tsx`：為每個非回看、有實質內容的引用段落加上筆記與星星（避免 `<button>` 巢狀在 `<summary>` 內），保留 `data-source-target` 供 AI 限段取文與返回定位
- `src/components/learn/QuestionList.tsx`：抽出共用 `QuestionModeToggle`（「小測驗」／「看答案」或「直接看考題」，支援 `data-tone="subject"`）
- `src/components/learn/ScopedQuestionBlock.tsx`：抽出共用 `QuestionBlockFrame`（`kb-questions surface-white` 外框、`ListChecks` 圖示、`展開練習／收起`，支援受控與非受控展開）
- `src/components/reading/ChapterPractice.tsx`：改用 `QuestionBlockFrame`＋`QuestionModeToggle`，提供「小測驗」與「直接看考題」兩種模式（正式模式接 `ChapterCard`，DEV 預覽升級 `Trial` 呈現同款結構化詳解且零寫入）
- `src/components/reading/ChapterTrendBar.tsx`：新增 `collapsible` 選項，於章節頁「讀本章」上方預設收合（收合列顯示近 5 年與前 5 年摘要，展開為完整對照長條＋近 10 年 `BarPlot`）；「舊考點」維持原展開樣式
- `src/components/reading/ChapterReader.tsx`：左側目錄移除題數（拿掉「0」「3＋2」）；章首加整章星星與「看考題」膠囊鈕（同知識頁「刷本篇相關考題」樣式、依考科上色）；內嵌段落在 `<h2>`／`<h3>` 右側掛筆記與星星；修正 390px 手機標題與動作列分行排版
- `src/components/reading/ChapterActions.tsx`：`StartChapterQuiz` 新增可選 `variant="soft"`，讓正式「讀本章」畫面僅維持一顆實心主動作鈕（「看考題」）
- `src/components/reading/ViewControls.tsx`：介面文字統一為「舊考點」「看考題」
- `src/app/(site)/chapters/[chapterId]/page.tsx`：「讀本章」並行取靜態 `getChapterTrend` 併入預設收合趨勢；看考題／舊考點頁首同步補整章星星與「← 讀本章／← 回到…」返回入口，統一文案
- `scripts/test-account-favorites.ts`：補 `chapter-<id>` 合法與未知章號分組、總數一致單元測試
- `scripts/lib/chapter-reading-shots.mjs`：配合 `Trial` 錯答預設展開詳解調整斷言
- `docs/網站/閱讀/章節頁.md`、`docs/網站/導覽/目錄.md`、`docs/網站/收藏/個人筆記.md`、`docs/網站/收藏/收藏知識頁.md`、`docs/網站/收藏/收藏本.md`、`docs/網站/題目/考頻與趨勢.md`：同步最新命名、功能與 3,000 人用量說明

## 2. 驗收逐項結果

### 單元與靜態檢查

- `node scripts/check-chapter-reading.mjs --baseline`：通過（26 章 1,860＋543、聯集 2,182 題、316 引用與 CBC 三錨七表通過，放行 0 章，0 警告）
- `node --test scripts/test-chapter-reading.mjs scripts/test-chapter-reading-access.mjs scripts/test-chapter-answers.mjs`：57／57 通過
- `node --experimental-strip-types scripts/test-account-favorites.ts`：4／4 通過（含 `chapter-390` 分組與未知章號歸入 `missing`）

### 瀏覽器與截圖驗收（`next dev -p 3300`＋本機模擬 Auth，經 `scripts/shot.mjs --out docs/specs/reports`）

- 18 張截圖全部通過：`consoleErrors: []`、`exceptions: []`、重複 ID `[]`、水平溢位 `false`、左側與手機目錄皆無題數（`0`／`3＋2`）、趨勢初始皆收合（`trendOpen: false`）點擊後展開（`trendOpen: true`）、精選題展開前 0 題卡掛載、切換「小測驗」與「直接看考題」皆正常；DEV 預覽監測 `writes: []`、無任何非 `GET /api/chapter-reading/` 請求、Supabase 替身僅收到 `GET /auth/v1/user` 與 `GET /rest/v1/admins`。
- 另以隔離副本（公開模式 `PUBLIC=true, RENDERER_READY=true`＋本機可寫入替身 Supabase／D1，不碰正式庫）執行端到端同步驗收：
  1. `/chapters/390` 點章首星星 → `setKnowledgeFavorite("chapter-390", true)`；點 `nursing-process#history` 星星 → `setKnowledgeFavorite("nursing-process#history", true)`；點 `nursing-process#history` 筆記 → 儲存 `saveNote("kb", "nursing-process#history", "章節頁同步測試筆記")`。
  2. 開 `/learn/nursing-process` → `#history` 星星已亮起、筆記鈕顯示「段落筆記，1 則」，開啟抽屜直接看到「章節頁同步測試筆記」。
  3. 開 `/favorites?tab=knowledge` → 頁籤數字為 `2`、「章節頁 1 章」顯示 `基護 Ch06 護理過程`、「基本護理（概念）1 篇」顯示 `#history`，無任何「這段內容已移除」誤判。

### 截圖清單（全部位於 `docs/specs/reports/`）

| 畫面 | 1440 淺色 | 1440 深色 | 390 手機（淺色） |
| --- | --- | --- | --- |
| 基護 Ch06（390）首屏＋目錄＋收合趨勢 | [390 淺色首屏](neon-cr-r5-390-light-1440.png) | [390 深色首屏](neon-cr-r5-390-dark-1440.png) | [390 手機首屏](neon-cr-r5-390-light-390.png) |
| 行政 Ch01（403）首屏＋目錄＋收合趨勢 | [403 淺色首屏](neon-cr-r5-403-light-1440.png) | [403 深色首屏](neon-cr-r5-403-dark-1440.png) | [403 手機首屏](neon-cr-r5-403-light-390.png) |
| 390 國考章節趨勢展開 | [趨勢展開淺色](neon-cr-r5-390-trend-light-1440.png) | [趨勢展開深色](neon-cr-r5-390-trend-dark-1440.png) | [趨勢展開手機](neon-cr-r5-390-trend-light-390.png) |
| 390 整章星星＋段落星星＋筆記抽屜 | [星星筆記淺色](neon-cr-r5-390-stars-notes-light-1440.png) | [星星筆記深色](neon-cr-r5-390-stars-notes-dark-1440.png) | [星星筆記手機](neon-cr-r5-390-stars-notes-light-390.png) |
| 390 手機目錄抽屜（無題數） | （見上方 1440 左欄） | （見上方 1440 左欄） | [手機目錄抽屜](neon-cr-r5-390-toc-light-390.png) |
| 390 一節精選「小測驗」模式 | [小測驗淺色](neon-cr-r5-390-quiz-mode-light-1440.png) | [小測驗深色](neon-cr-r5-390-quiz-mode-dark-1440.png) | — |
| 390 一節精選「直接看考題」模式 | [直接看考題淺色](neon-cr-r5-390-browse-mode-light-1440.png) | [直接看考題深色](neon-cr-r5-390-browse-mode-dark-1440.png) | [直接看考題手機](neon-cr-r5-390-browse-mode-light-390.png) |

## 3. Lint、TypeScript、UI 護欄與 Supabase 盤點

- `pnpm lint`：0 錯誤，5 個既有警告（`scripts/e3-zero-check.mjs` 4 則、`scripts/table-merge.mjs` 1 則）
- `npx next typegen && npx tsc --noEmit`：0 錯誤
- `node scripts/check-ui.mjs`：全部 9 項均無增加（0／0、5／5、65／65、6／6、1／1、0／0、0／0、0／0、0／0），深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過，總計 64 處（9 檔｜內容表 0｜個人資料 42｜管理 22），**0 新增查詢位置**

## 4. 3,000 人時的讀寫量

- **正文、目錄與國考章節趨勢**：全靜態檔（`meta.json` 與分段 JSON），3,000 人各讀 10 章／日 → Supabase 0、D1 0。
- **整章與引用段落星星（Supabase `user_knowledge_favorites`）**：
  - 讀取：沿用既有一頁一次 `FavoritesProvider` 快照（`listFavoriteIds` 3 查詢），章內顯示與切換不增加快照查詢；3,000 人各進站一次維持既有 9,000 查詢（新增 0）。
  - 寫入：若 3,000 人每人每日切換 1 顆整章或段落星 → 3,000 次 upsert／delete（每人仍受跨三表合計 2,000 筆觸發器上限約束，資料量每列約 100 B，3,000 筆 ≈ 300 KB）。
- **引用段落筆記（Cloudflare D1 `notes`）**：
  - 進頁摘要（僅正式開放且登入者；訪客與 DEV 預覽為 0）：每進一章 1 次 `getChapterKbNoteTargets`（走 `notes_user_target` 索引）。3,000 位登入者每日各讀 10 章 ＝ **30,000 次查詢／日**（假設每人 20 則 `kb` 筆記，約 60 萬列／日；含於 Workers Paid D1 免費 250 億列／月額度內，佔比 < 0.08%）。
  - 開抽屜讀目標與新增／修改：沿用原有 `getTargetNotes`／`saveNote`（每開一次 1–5 列、每次存檔寫 2 列含 `note_usage` 觸發器），同知識頁 N4 口徑，不新增 Supabase 資料表查詢。
- **每節精選題（`ChapterPractice`）**：預設收合不載入、不掛載題卡與留言／筆記摘要（維持 DB-3）；展開後「直接看考題」0 作答事件，「小測驗」沿用 R3 單事件 RPC（`record_answer_events`）。

## 5. 跟規格不同的地方與原因

- **DEV 預覽（`preview === true`）中的星星與筆記**：依 `chapter-reading-foundation.md` DATA-2，DEV 預覽禁止寫入 Supabase、D1 與瀏覽器儲存區；為讓管理者在 `/chapters/390`、`/chapters/403` 驗收完整互動與版型，預覽模式改以同外觀的記憶體試用狀態呈現星星切換與筆記抽屜（並顯示預覽不寫入提示），正式開放（`preview === false`）則直接連上真實 `FavoriteButton` 與 `getChapterKbNoteTargets`／`saveNote`，兩者皆已實測驗證。
- **DB-5 兩階段上線相容性**：本次已先將讀取端（`groupKnowledgeFavoritesWithLookup`、`FavoritesPage`、`KnowledgeFavoriteList`）更新為完整辨識 `chapter-<id>`；因 `CHAPTER_READING_PUBLIC` 仍為 `false`、`approved.json` 為空，上線前一般使用者尚不會從讀本章寫入，待此版先部署後，舊版看考題頁首也已加入整章星號——若需嚴格遵照 DB-5「先部署讀取端、下一版再開放寫入整章星號」，審查時可指示先暫藏舊版看考題頁首的 `FavoriteButton`（1 處）即可。

## 6. 需要 Opus 或使用者決定的事

1. **非製作者複核**：本包涉及收藏（`setKnowledgeFavorite`、`chapter-<id>` 分組）與個人筆記（`kbNotesSummary`、`getChapterKbNoteTargets`）讀寫，依 `agent-workflow.md` 第八節第 4 點請 A（Opus）或非製作者審查後再合併部署。
2. **DB-5 舊版看考題頁首的整章星號**：目前在 `src/app/(site)/chapters/[chapterId]/page.tsx` 的「看考題／舊考點」頁首也加上了 `chapter-<id>` 整章星號，方便全站章節一致；若希望嚴格等這一版上線並成為可回復版本後，下一版才允許正式寫入 `chapter-<id>`，可在此合併前先只留讀取端（或維持現狀於 12/23 最後一次直接切正式時一併上線）。
3. **既有 E3 腳本字串**：`scripts/e3-guest-check.mjs` 第 604、627 行仍搜尋舊字樣「考點總覽／題目瀏覽」，本包未動外部測試腳本；後續跑 E3 回歸時可一併更新為「舊考點／看考題」。

## 7. `docs-sync-check` 輸出與已更新的說明頁

執行 `node scripts/docs-sync-check.mjs`：85 頁中僅餘既有 3 項舊檔缺對應程式（`docs/知識庫/c3-30-gemini.md`、`c3-community-gemini.md`、`c3-gemini-技能.md`），本包無新增缺漏。

已同步更新 6 頁說明文件（含跨頁面支援表）：
- `docs/網站/閱讀/章節頁.md`：更新命名（「章節頁」「讀本章」「看考題」「舊考點」）、整章與段落星星筆記、目錄去題數、嵌入考題兩模式、趨勢收合與 3,000 人用量
- `docs/網站/導覽/目錄.md`：更新「讀本章」左側目錄不顯示題數規則
- `docs/網站/收藏/個人筆記.md`：「支援的頁面」補「章節頁『讀本章』引用段落」並更新章節頁名稱
- `docs/網站/收藏/收藏知識頁.md`：補章節頁整章收藏（`chapter-<id>`）與引用段落共用收藏規則
- `docs/網站/收藏/收藏本.md`：說明「知識頁」分頁頂端獨立承接「章節頁」整章收藏分組
- `docs/網站/題目/考頻與趨勢.md`：「支援的頁面」補章節頁「讀本章」預設收合趨勢卡與「舊考點」退路
