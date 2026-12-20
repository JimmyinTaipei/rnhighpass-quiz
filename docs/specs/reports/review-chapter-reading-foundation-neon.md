# 章節閱讀基礎規格架構審查報告（Neon high）

- 審查日期：2026-12-20
- 審查對象：`docs/specs/chapter-reading-foundation.md`（Astra high）
- 審查範圍：僅限（一）資料庫結構與容量、（二）跨頁定位與個人工具相容、（三）資料完整性（重複題、就地練題、看答案與題數）；不改程式、不動資料庫、不部署
- 實際核對程式碼與 SQL：
  - Supabase `database/migrations/0009, 0011, 0013–0015, 0018, 0020, 0022–0023, 0025–0028, 0030`
  - D1 `database/d1-notes/migrations/0001–0008`
  - 章節／題卡／作答：`src/app/(site)/chapters/{layout.tsx,[chapterId]/page.tsx,[chapterId]/quiz/page.tsx,@tree/[chapterId]/page.tsx}`、`src/components/reading/{TopicSection,ReadingControls,ViewControls,ChapterActions,ChapterMap,TopicTree,ReadingSidebar,RestoreOnBack,SectionLinks}.tsx`、`src/components/quiz/{QuestionCard,PagedQuestionList}.tsx`、`src/components/learn/{ScopedQuestionBlock,QuestionList,ArticleRenderer,CollapsibleSection,ScrollableTable,TableReader,KnowledgeLink,ArticleShell,ArticleView,ExamPresence}.tsx`、`src/components/search/SearchApp.tsx`、`src/components/plan/SchoolPlanSection.tsx`、`src/components/subjects/{ChapterGrid,ContinueSubject}.tsx`
  - 個資與狀態：`src/lib/{actions,answer-outbox,answer-grading,answer-state,reading-position,logout-cleanup,use-restore-on-back,chain-store,topic-tree,reading-nav,cross-placement,table-pairs,knowledge-favorites,last-visit-actions,plans}.ts`、`src/lib/notes/{config,targets,repo,actions,access,permissions,highlights-repo,highlights-anchor,highlights-actions,origins,export,format,db}.ts`、`src/lib/comments/{repo,actions}.ts`、`src/components/notes/{TargetNotesDrawer,NotesProvider,HighlightLayer,highlight-dom}.tsx`、`src/components/comments/CommentCounts.tsx`、`src/components/favorites/{FavoritesProvider,FavoriteButton}.tsx`、`scripts/lib/knowledge-tables.mjs`

---

## 審查總覽

| 審查面向 | 結論摘要 | 高 | 中 | 低 |
|---|---|---:|---:|---:|
| 一、資料庫（12/23 凍結） | **12/23 前 0 支 migration 成立**（前提：站長確認第七節第 1 題放棄跨裝置 P5、F0 實測確認正式庫已套用 0028／0030／0003／0008）。P1–P4 確有不改 DDL 路徑，P5 無法不改結構上線；另有 D1 暫停畫線額度與容量估算落差 | 0 | 3 | 3 |
| 二、跨頁定位與個人工具 | **發現 3 項高嚴重度規格與現況衝突**（範圍外 `#question-<id>` 伺服器已濾除、`ArticleRenderer`／表格／內連結單篇耦合與拆篇表鍵衝突、螢光筆失效來源無法從原筆記清單匯出或刪除），須在 R2／L1／H1 動工前補齊規格 | 3 | 3 | 0 |
| 三、資料完整性（作答與題數） | **發現 2 項高嚴重度作答風險**（`QuestionCard` 受控模式功能缺口＋`RestoreOnBack` 跨 view 重掛會毀掉章級去重鎖、`previewMode` 未阻擋收藏／留言／筆記／續讀寫入），另有樹狀跨章題數加總與同步點選競態問題，須在 R3 動工前修訂規格 | 2 | 3 | 1 |

---

## 一、資料庫（12/23 前套用、發布後選配、用量與舊資料相容）

### 總體核對結果
- **12/23 前必須套用（0 項）成立**：核對現有 Supabase（至 0030）與 D1（至 0008）所有表結構、索引、CHECK 約束、RLS 與 RPC 後，章節閱讀首版（N1–N10）及日後重開原篇螢光筆（H1）**皆不缺少資料表或欄位**。
  - 筆記（D1 `0001`–`0002`）：`notes(user_id, target_type, target_id, ...)` 與 `notes_user_target` 索引足夠承接 `question`、`kb`、`table`、`free`。
  - 螢光筆（D1 `0003`）：`highlights(user_id, slug, section_id, color, quote, prefix, suffix, start_offset, end_offset, content_hash, body_bytes, created_at, updated_at)` 與 `highlights_user_slug(user_id, slug)` 已具備重開（H1）與日後章內多篇批查（P1）所需全部欄位。
  - 留言（D1 `0005`–`0008`）：`comments` 無 `target_type` CHECK 約束，首版沿用 `target_type='question'`，P3 另設 `target_type='chapter'` 與 `cr:` 前綴可避開 `comment_numbers(target_id PK)` 與 `comments_author(target_id, user_id)` 撞鍵。
  - 收藏（Supabase `0009`、`0014`、`0015`、`0022`、`0023`）：三表主鍵、RLS 與 2,000 筆總上限觸發器皆沿用；`user_knowledge_favorites.target` 僅有長度 1–200 約束，P4 採 `chapter-reading-<id>` 不需 DDL。
  - 作答與錯題（Supabase `0016`、`0027`、`0028`、`0030`）：`user_paper_state`、`user_activity`、`user_data_resets` 與 `record_answer_events`、`set_answer_marks` 皆不需改結構。

### 發現問題

#### [DB-1] 嚴重度：中 — P5（跨裝置續讀）為唯一「12/25 凍結後無法不改結構上線」項目，需明示不可逆取捨
- **位置**：`docs/specs/chapter-reading-foundation.md` 第一節「發布後才需要（P5）」與第七節第 1 題；對照 `database/migrations/0013_user_last_visit.sql`、`0022_r1_hardening.sql`、`src/lib/reading-position.ts:11-14`
- **核對事實**：`user_last_visit` 以 `user_id` 為 PK、單一 `slug` 欄限長 200，無法存多科／多範圍的章節細位置；D1 `notes` 受 `CHECK (target_type IN ('question','kb','table','free'))` 限制亦不可濫用。P1–P4 均有零 DDL 路徑，**唯獨 P5 必改資料庫結構**。這與 `docs/decisions.md` 一、原則（「上次位置 → 裝置」）相容，但與 12/19 決定（「12/25 後原則上不再改結構」）合看，代表 12/23 若不建表，P5 在考季前幾乎等同放棄。
- **建議改法**：在第一節 P5 標明「若 12/23 前未建表，12/25 後受結構凍結原則約束無法補上，非僅延後評估」，請站長於 12/22 前明確簽核第七節第 1 題。

#### [DB-2] 嚴重度：中 — 螢光筆暫停期間舊畫線仍佔 1 MiB 共用額度，使用者看不到也刪不掉
- **位置**：`docs/specs/chapter-reading-foundation.md` 第一節 N3、第二節「拆篇與重開畫線」；對照 `database/d1-notes/migrations/0003_highlights.sql:22-35`、`src/lib/notes/config.ts:8`、`src/lib/notes/repo.ts:360-375`、`src/lib/notes/highlights-actions.ts`
- **核對事實**：12/16–12/19 螢光筆公開期間建立的 `highlights` 列仍留在 D1，且由觸發器持續計入 `note_usage.bytes` 與 `note_usage.count`。但 `NOTES_SCOPE_PUBLIC.highlight = false` 後，`withNotes("highlight", ...)` 拒絕一般使用者讀寫刪；`categories()` 與 `largestNotes()` 又只查 `FROM notes`，導致使用者在額度管理看到的總量會大於四類筆記加總，且除了整包「刪除我的所有資料」（`clearMyNotes`）外無法清理畫線空間。
- **建議改法**：不需改 DB 結構；在規格 N3 與 H1 補上「暫停期間收藏本額度明細須標示已保留的畫線占用量（或在 `favorites` 額度區允許透過 `canReadClosedData` 檢視／清理既有畫線）」，並在 H1 重開前確認 12/16–12/19 正式庫實際畫線筆數與占用位元組。

#### [DB-3] 嚴重度：中 — 3,000 人 D1 用量估算漏算題卡預載與多篇長章，且未標示 D1 5 GB／10 GB 儲存邊界
- **位置**：`docs/specs/chapter-reading-foundation.md` 第一節 N3／N4／N6／P1 與容量說明；對照 `src/components/notes/NotesProvider.tsx:241-285`、`src/components/comments/CommentCounts.tsx:21-30`、`docs/specs/章節閱讀-分析-astra-2026-12-19.md` 第六節
- **核對事實**：
  1. **P1 批查低估**：P1 假設「每章兩篇批讀」，但 26 章去重來源多數落在 10–40 篇（如 Ch13 達 58 篇、Ch12 為 40 篇），實際讀取列數可達試算值 5–15 倍，且 SQLite／D1 單條查詢綁定參數上限為 100（長章多篇 `IN (?, ...)` 須分批）。
  2. **N4／N6 掛載即查漏估**：核對 `QuestionCard.tsx:598` 與 `NotesProvider.tsx:241-275`，即使 `revealed === false`（未作答、未展開詳解），只要非受控 `QuestionCard` 被渲染出來，`Panels` 就會立即掛載並透過 `useCommentCount` 呼叫 D1 `getCommentCounts`；且首次 `revealed` 時 `store.start()` 會呼叫 `getMyNotedQuestionIds` 讀取該帳號全部題目筆記清單。若章節正文將 `ChapterPractice` 的 `QuestionCard` 預先掛載於收合 `<details>` 內，將違反規格第一節「未操作時，閱讀本身不得按原篇、段或題另查個資」的原則。
  3. **D1 總量邊界**：N3+N4 共用 1 MiB × 3,000 = 2.93 GiB（未計 SQLite B-tree 索引與頁膨脹，實佔常為 1.5–2×）加上 N6 留言 300 MB 及 `comment_votes`/`comment_flags`/`comment_events`，滿載可能跨過 Workers Paid 內含的 5 GB D1 空間（單庫硬上限 10 GB）。
- **建議改法**：(1) 規格明定章節正文的精選練題區塊在點擊展開前**不得掛載 `QuestionCard`／`Explanation`**（比照 `ScopedQuestionBlock` 的 `opened` 延遲掛載），確保純閱讀時 `getCommentCounts` 與 `getMyNotedQuestionIds` 為 0 次；(2) P1 試算改以中位 15–20 篇／長章 40 篇估算並註明 D1 100 參數分批限制；(3) 第一節容量段補列 D1 5 GB 內含／10 GB 硬上限與監控警戒線。

#### [DB-4] 嚴重度：低 — P2 借用 `notes(kb, target_id)` 存原創導讀的應用層隱藏前提未寫明
- **位置**：`docs/specs/chapter-reading-foundation.md` 第一節 P2；對照 `src/lib/notes/actions.ts:62`、`src/lib/notes/targets.ts:12`、`src/lib/notes/origins.ts:26`、`src/lib/notes/format.ts:321`
- **核對事實**：不改 `notes` 的 CHECK 約束改走 `kb` 雖可行，但現行程式有四個耦合點：(1) `validAiTarget("kb", target)` 強制 `target.includes("#")`，純 slug 導讀不能存 AI 回答；(2) `articleSubject(slug)` 讀 `knowledgeIndex.articles[slug].chapters[0]`，沒填會變未分類；(3) `noteOrigins` 與 `transferAnswerToFree`／`answerSource` 將 `kb` 路徑寫死為 `/learn/...`，若把章導讀放進 `knowledgeIndex` 須避免汙染 `/learn` 列表、搜尋與 `sitemap.xml`。
- **建議改法**：在 P2 補註上述 4 個應用層前置條件（例如統一採帶 `#intro`／`#transition` 的節鍵與獨立導向規則），免得日後實作 P2 時誤判回頭改表。

#### [DB-5] 嚴重度：低 — P3／P4 共用資料庫時對舊版正式站 Worker 的顯示相容風險
- **位置**：`docs/specs/chapter-reading-foundation.md` 第一節 P3、P4；對照 `src/lib/comments/repo.ts:125,178-204`、`src/app/(site)/favorites/page.tsx:96,174`、`src/components/favorites/FavoritesProvider.tsx:333`
- **核對事實**：
  - **P3**：`comments/repo.ts` 的 `reviewPage` 未篩選或回傳 `target_type`，`unreadReplies` 寫死 `target_type='question'`。預覽站若先寫入 `target_type='chapter'`，舊版正式站管理後台會把 `cr:390:assessment` 當成題號顯示。
  - **P4**：若將 `chapter-reading-390` 寫入 `user_knowledge_favorites`，`FavoritesProvider.count("knowledge")` 會將章節算進「知識頁」數字，且舊版正式站會把它顯示在「已移除的知識頁」清單並附上刪除鈕，使用者誤刪即丟失收藏。
- **建議改法**：規格明定 P3／P4 日後若要啟用，必須採「兩階段發布」（先部署能辨識／過濾新鍵的讀取端，確認正式站切換後才開放寫入），避免在預覽與正式共用 DB 時破壞舊版畫面。

#### [DB-6] 嚴重度：低 — 純章節閱讀不寫 `user_last_visit`，會影響既有管理活躍統計口徑
- **位置**：`docs/specs/chapter-reading-foundation.md` 第一節 N10；對照 `database/migrations/0025_admin_stats.sql:141,166`、`0026_admin_login_only.sql:5,29`
- **核對事實**：`0025` 與 `0026` 以 `user_activity` 與 `user_last_visit` 計算最後活躍時間與「僅登入未讀未做」人數。學生若只在章節閱讀頁看正文、沒作答也沒點進 `/learn/<slug>`，因 N10 不寫 `user_last_visit`，後台報表會將其歸為「僅登入未使用」。
- **建議改法**：不需改 DB；在 N10 加註管理報表口徑差異即可。

---

## 二、跨頁定位（錨點對應、舊連結、搜尋／收藏／錯題、筆記與螢光筆）

#### [LOC-1] 嚴重度：高 — 範圍外指定題 `#question-<id>` 已被伺服器過濾，瀏覽器端無法「臨時顯示該題」
- **位置**：`docs/specs/chapter-reading-foundation.md` 第五節「路由優先序」第 2 列；對照 `src/app/(site)/chapters/[chapterId]/page.tsx:95-108`、`src/components/search/SearchApp.tsx:920`
- **核對事實**：
  - 搜尋頁前往章節的連結為 `/chapters/${hit.chapterId}?view=quiz#question-${hit.id}`（`SearchApp.tsx:920`），且使用者預設有全域題目範圍（如近 10 年，存於 cookie `qscope`）。
  - 核對 `chapters/[chapterId]/page.tsx:95-108`：伺服器端直接以 `globalScope` 算出 `inRange(q)`，只將 `shownQuestions` 與 `shownCross` 傳入 `<TopicSection>`，**落在範圍外的題目完全不在伺服器回傳的 DOM 與 RSC payload 內**。
  - 由於 `#question-<id>` 不會傳給伺服器，若學生在近 10 年範圍下點擊搜尋結果或舊書籤中的早年題（例如 `105-2_FA_012`），瀏覽器端找不到 `#question-105-2_FA_012`，根本無法完成規格要求的「若指定題屬範圍外，只臨時顯示該題並註明，可回原範圍，不更動全域或把例外算進範圍題數」。
- **建議改法**：在規格第五節明確定義「範圍外指定題」的資料取得路徑（二選一）：
  1. **前端按需抓取靜態檔**：當 `?view=quiz` 掛載後找不到 `#question-<id>`，依 `parseQuestionIdMeta(id)` 抓取 `/content-data/papers/<paper>.json`（比照 `chain-store.ts:241` 的 `loadChainQuestion`）並由前端渲染臨時「範圍外指定題」置頂卡片，註明「此題在目前梯次範圍外」與「切到全部梯次／關閉提示」；或
  2. **查詢參數轉送**：在找不到目標題時以 `router.replace` 加上不入帳的查詢參數（如 `?view=quiz&focus=<id>#question-<id>`），讓伺服器只額外補載該單題並標記為範圍外例外（不計入 `shownQuestions` 題數）。同時核對該題是否真屬本章（含跨章），不屬本章才引導至原卷 `/exams/...#q-<id>`。

#### [LOC-2] 嚴重度：高 — `ArticleRenderer`／`ScrollableTable`／`KnowledgeLink` 強耦合單一文章上下文與裸 DOM id，照搬進章節頁會撞名並讓表格筆記與內連結失效
- **位置**：`docs/specs/chapter-reading-foundation.md` 第二節「原篇／筆記與 AI／表格」與第六節 R2；對照 `src/components/learn/ArticleRenderer.tsx:246,297`、`CollapsibleSection.tsx:82`、`ScrollableTable.tsx:58-63`、`TableReader.tsx:59`、`KnowledgeLink.tsx:76,118`、`TargetNotesDrawer.tsx:101,297`
- **核對事實**：
  1. **裸 DOM id 撞名**：`CollapsibleSection.tsx:82` 直接輸出 `id={id}`，`ArticleRenderer.tsx:297` 對合併的 `exam-points` 也直接輸出 `id={c.id}`，且沒有任何 id 前綴 prop。多篇知識頁同頁展開時，兩篇的 `summary`、`exam-points`、`nursing` 或註腳 id 會立即重複。
  2. **內連結（`KnowledgeLink`）行為與規格矛盾**：`ArticleRenderer.tsx:246` 將 `k-link` 固定導向 `hrefFor(target)`（`/learn/<slug>#<anchor>`）；`KnowledgeLink.tsx:76` 只靠 `ctx?.slug === slug`（單篇 `ArticleShell`）判斷是否同頁跳轉。若無改造，章內點任一內連結會**整頁離開章節頁跳去 `/learn/...`**，既無法章內原地跳轉，也不會開 `/k/<slug>?s=<anchor>` 面板。
  3. **章內表格筆記靜默消失**：`ScrollableTable.tsx:58` 與 `TableReader.tsx:59` 內的 `<TableNoteButton>` 依賴 `TableContext`（由單篇 `ArticleNotes` 透過 `usePageNotes("kb", slug)` 提供）。章節頁不掛單篇 `ArticleNotes` 時，`TableNoteButton` 會靜默回傳 `null`，但同列的 `<FavoriteButton kind="table">` 卻依然出現並可用，造成表格工具不一致，且規格第二節同時寫「首版正文顯示回原篇寫筆記」「表格獨立」「單獨 PDF 表沿用原頁及可解析的 table 筆記」，未明確規定章內表格在首版能不能開表格筆記。
- **建議改法**：
  1. 在 R2 規格明定 `ChapterReader` **不直接重用 `SectionView`／`CollapsibleSection`**，而是從 `ArticleRenderer` 抽離純 HAST 渲染器，強制由建置期（R1）或渲染器傳入 `idPrefix = cr-<ch>-<item>--` 重寫標題、`exam-points`、註腳與 `aria-*` 屬性，並傳入 `resolveLink(target)` 決定「章內命中 → `#cr-...`；章外 → `/k/<slug>?s=<anchor>` 面板」。
  2. 明確定義章內表格首版工具行為：若首版支援章內表格筆記／AI，新增批次查詢表筆記摘要的 server action（沿用 D1 `notes_user_target`＋`json_each(?)`，零 DDL 變更）提供 `TableContext`；若首版暫不支援，規格明寫章內表格僅提供「放大閱讀、收藏、開啟獨立頁（寫筆記／問 AI）」，不在工具列留空白期待。

#### [LOC-3] 嚴重度：高 — 規格誤稱「失效來源可從原筆記清單查看與匯出」對螢光筆不成立，且拆篇對表格 ID 與既有螢光筆有失位風險
- **位置**：`docs/specs/chapter-reading-foundation.md` 第二節「拆篇與重開畫線的放行條件」第 1–3 點；對照 `src/lib/notes/highlights-repo.ts:17-22,47-51,83-88`、`src/lib/notes/export.ts:53-89`、`src/lib/notes/highlights-anchor.ts:80`、`scripts/lib/knowledge-tables.mjs:33-46`、`public/knowledge-data/table-index.json`
- **核對事實**：
  1. **螢光筆不在筆記清單與匯出中**：`getNotePage`（`src/lib/notes/actions.ts:171`）與 `exportNotes`（`src/lib/notes/export.ts:53`）**只查 `FROM notes`，完全不含 `highlights`**。且 `highlights-repo.ts:17-22` 的 `validSlug(slug)` 在 `readHighlights` 與 `removeHighlight` 都會檢查 `knowledgeIndex.articles[slug]`：一旦未來有任何知識頁 slug 被更名或下架，該頁舊螢光筆將永遠無法讀取、匯出或單筆刪除（卻永遠占額度）。
  2. **CBC 拆篇會讓移出段落的舊螢光筆變孤兒**：即使保留 `complete-blood-count#wbc` 總覽摘要，只要詳文搬去新詳頁，`locateAnchor`（`highlights-anchor.ts:80`）在 `#wbc` 找不到原句就會判為 `orphan`；在 H1 重開前，使用者也看不到該頁的孤兒回收區。
  3. **CBC 拆篇表格 ID 衝突（7 張表）**：`table-index.json` 中 `complete-blood-count` 現有 7 張 `kb-complete-blood-count-*` 表格，而 `scripts/lib/knowledge-tables.mjs:33` 強制全站 `:::table{#kb-...}` **全域唯一**。若 L1 同時在總覽與詳頁各放一份表格，建置會因重複 id 失敗；若幫詳頁改新 id，表格筆記與收藏會分裂成兩套。
- **建議改法**：
  1. 規格明定「既有知識頁 slug 永久不刪除、不更名」作為硬約束；同時在 H1 補一條程式修正：`removeHighlight` 刪除時移除 `validSlug` 檢查（比照註解「舊段落可能已不存在，刪除只認資料庫中的本人記錄」），並將孤兒螢光筆納入檢視／匯出或明確註明「僅筆記可從原筆記清單匯出，螢光筆須於原篇頁回收」。
  2. L1 規格補上拆篇表格單一正本規則：原 `:::table{#kb-complete-blood-count-*}` 僅保留於其中一處（總覽或詳頁），另一處一律使用 `::embed` 引用（`buildTableIndex` 不掃 `embeds`，而 `articleTables` 會掃 `embeds`，可維持筆記與收藏單一身分不分裂）。

#### [LOC-4] 嚴重度：中 — 多處既有頁連結 `/chapters/<id>#topic-<tid>` 未帶 `?view=quiz`，進章節閱讀頁會觸發雙次 SSR 閃跳
- **位置**：`docs/specs/chapter-reading-foundation.md` 第五節「路由優先序」與第六節 R2／R3 改檔清單；對照 `src/components/learn/ExamPresence.tsx:38`、`src/app/(site)/chapters/[chapterId]/quiz/page.tsx:120`、`src/lib/reading-position.ts:139`、`src/app/(site)/dev/quiz/page.tsx:97,110`
- **核對事實**：上述 4 處均產生無 `?view=quiz` 的 `/chapters/<id>#topic-<tid>`。開章後伺服器看不到 hash，必先回傳新版章節正文，待瀏覽器 hydration 後再 `router.replace("?view=quiz#topic-<tid>")` 重打一次 SSR，造成明顯閃爍與額外流量；但第六節完全漏列 `ExamPresence.tsx` 與 `chapters/[chapterId]/quiz/page.tsx`。
- **建議改法**：將 `ExamPresence.tsx`、`chapters/[chapterId]/quiz/page.tsx` 與 `reading-position.ts`（`chapterHref` 帶 `topicId` 時）納入 R2／R4 改檔清單，主動補上 `?view=quiz#topic-<tid>`，把 client 端 hash 轉跳留給外部舊書籤作為備援。

#### [LOC-5] 嚴重度：中 — 學校考試「讀重點」進章節頁的範圍傳遞自相矛盾（`from/to` 與多分頁／多考試判定）
- **位置**：`docs/specs/chapter-reading-foundation.md` 第五節「路由優先序」第 5 列、「續讀」與「同一份題數」；對照 `src/components/plan/SchoolPlanSection.tsx:428`
- **核對事實**：
  1. `SchoolPlanSection.tsx:428` 的「讀重點」目前只連 `/chapters/${ch.id}?view=map`，未帶該考試的 `from/to`（例如學校考試選「全部歷年」，而全域範圍是近 10 年）。規格一方面要求「從考試進入帶該次範圍」，另一方面又寫「考試 id 與私有範圍放本機，不塞分享網址」，若 `from/to` 不帶入網址，伺服器端 `resolveSittingFilter` 會錯用 `globalScope`。
  2. 若學生同時有兩場進行中學校考試皆含 Ch06，或一分頁從「科目頁」開 Ch06、另一分頁從「期中考」開 Ch06，僅靠全域 `localStorage` 無法區分「本次連讀是依科目 06→07，還是依期中考 06→09」。
- **建議改法**：區分「公開梯次參數」與「私有考試上下文」：`SchoolPlanSection` 連向章節頁時比照 `schoolChapterQuizHref` 在網址帶上公開的 `from/to`；「目前所屬學校考試 ID」改存於該分頁的 `sessionStorage`（從科目頁進入時明確清除），既不把私有考試 ID 塞進分享網址，也能避免兩分頁互搶「下一章」。

#### [LOC-6] 嚴重度：中 — `ReadingSidebar`、`TopicTree` 與 `ViewControls` 現況僅支援數字 `topicId` 且會丟失 hash／覆寫細位置
- **位置**：`docs/specs/chapter-reading-foundation.md` 第五節「路由優先序」與「續讀」；對照 `src/components/reading/ReadingSidebar.tsx:59-67,148-167`、`TopicTree.tsx:21,100-116`、`ViewControls.tsx:53`
- **核對事實**：
  1. `ReadingSidebar` 的 `useTopicScrollSpy` 與 `TopicNavContext` 均寫死 `number | null`（僅解析 `topic-N` 與 `map-N`），無法對映新版章節閱讀的字串 `sectionKey`／`cr-…` 與零題節（`buildTreeNodesFromRefs` 目前還會把零題節裁掉）。
  2. `ReadingSidebar.tsx:59` 每次進頁就在 `useEffect` 無條件呼叫 `writePosition(...)`（不附 `topicId`），會立即覆寫既有細位置，且若在 hash 導向完成前就觸發，會把目標題頁誤記成章首。
  3. `ViewControls.tsx:53` 的 `router.replace(query ? ?${query} : "?", { scroll: false })` 會清掉既有 hash，切 `reveal=1` 時會把正在看的 `#topic-7297` 或 `#question-…` 洗掉。
- **建議改法**：在 R2 明確規劃 `ReadingSidebar` 的雙模式 scroll-spy（閱讀模式改用字串鍵 `data-cr-section`／`data-cr-item`）、將 `writePosition` 改由對齊完成後的頁面控制器觸發，以及修正 `ViewControls.tsx` 切換 `reveal` 時保留 `window.location.hash`。

---

## 三、資料完整性（章內同題兩處、就地練題、看答案、作答紀錄與題數）

#### [DATA-1] 嚴重度：高 — `QuestionCard` 受控模式會關閉「單題看答案／登入鎖／存檔回饋」，且 `RestoreOnBack` 跨 view 重掛會毀掉章級去重狀態
- **位置**：`docs/specs/chapter-reading-foundation.md` 第五節「一次選答只產生一個事件」第 1–3 點、第六節 R3；對照 `src/components/quiz/QuestionCard.tsx:278,286,314,424,698`、`src/app/(site)/chapters/[chapterId]/page.tsx:140`、`src/app/(site)/chapters/layout.tsx`
- **核對事實**：
  1. **受控模式功能大缺口**：規格要求章內將選答及提交鎖移到卡片以上、讓 `QuestionCard` 走受控模式（傳 `onSelect`）。但核對 `QuestionCard.tsx` 實作，一旦 `controlled = (onSelect !== undefined)` 為真：
     - 第 278 行 `canPeek` 強制為 `false` → **「看這一題的答案與詳解」按鈕完全消失**。
     - 第 286 行 `waitingAuth` 強制為 `false` → **登入狀態載入中不會鎖選項**（違反規格「登入狀態未定先鎖」）。
     - 第 698 行存檔狀態區塊整段隱藏 → **沒有「儲存中／已暫存／帳號已切換／失敗再試一次」回饋**，也沒有訪客首錯登入提示與 outbox 補送監聽。
     - 第 314 行 `viewToSave` 為 `undefined` → `RestoreOnBack` 不會保存該卡狀態。
  2. **跨 view 狀態掛錯層級會被清零**：`chapters/[chapterId]/page.tsx:140` 的 `<RestoreOnBack key={`${chapterId}|${view}|${reveal}|${sittingFilter.from}|${sittingFilter.to}`}>` 在切換正文 ↔ `?view=quiz` 或切換 `reveal=1` 時會整個卸載重掛。若章級作答狀態沒有放進 **`src/app/(site)/chapters/layout.tsx`**（目前 R3 改檔清單完全漏列此檔），使用者在正文就地練完某題、切到 `?view=quiz` 後狀態會歸零，若再次作答就會產生第二個不同秒數的事件，繞過 0028 的同秒去重，導致 `total_correct`／`total_wrong`／`wrongCount` 重複累計。
  3. **缺同步 ref 鎖與 outbox 檢查**：`QuestionCard.tsx:425` 僅靠 React state `locked` 防重複點選，快速連按若在 re-render 前觸發兩次（特別是跨整秒邊界）會送出兩筆 `submitAnswersChunked`；且元件掛載時未檢查 `readOutbox(uid)`，對待送或結果不明的題目無法履行「不允許另起重練」。
- **建議改法**：
  1. 將 `src/app/(site)/chapters/layout.tsx` 加入 R3 改檔清單，於該層掛載 `ChapterAnswerProvider`（依 `viewerKey + chapterId` 隔離），讓正文 `ChapterPractice` 與 `?view=quiz` 的 `TopicSection` 共用同一份章級作答狀態、同步 `Ref` 提交鎖（點選當下立刻固定 `questionId/selectedOption/at`）與 `readOutbox(uid)`／`readFailedOutbox(uid)` 待送檢查。
  2. 擴充 `QuestionCard` 受控模式介面（或提供專用 prop 如 `allowPeek`、`externalWaitingAuth`、`externalSaveStatus`），明確支援受控下的「單題看答案（不提交）」、「登入未定鎖」與「存檔／重試狀態顯示」，避免為了改受控反而破壞既有功能。

#### [DATA-2] 嚴重度：高 — `previewMode`（DEV 預看草稿章）未阻斷收藏、回報、題目筆記、留言、AI 與續讀寫入
- **位置**：`docs/specs/chapter-reading-foundation.md` 第三節「管理者在正式站預看」、第五節「一次選答只產生一個事件」第 2 點；對照 `src/components/quiz/QuestionCard.tsx:463-464,598-602`、`src/components/reading/ReadingSidebar.tsx:59-67`
- **核對事實**：規格第三節要求 DEV 預看（`?view=map&previewReading=1`）「不自動寫續讀、作答、outbox、收藏、留言或 AI」。但核對現行程式：
  - `QuestionCard.tsx` 在 `previewMode={true}` 時**只擋了 `persistAnswer`**，並未停用第 464 行的 `<FavoriteButton>`（仍可寫正式 Supabase）、第 463 行的 `<ReportButton>`、以及第 598–602 行的 `<Explanation>`（題目筆記、問 AI、題目留言仍可對正式 D1 讀寫）。
  - `ReadingSidebar.tsx:59` 未檢查 `previewReading=1`，預看草稿章仍會覆寫本機 `reading:position`。
- **建議改法**：在規格第三節與 R2／R3 明定：DEV 預看章節頁時，(1) `ReadingSidebar` 與章節續讀控制器一律跳過寫入；(2) 預覽頁內的題卡與表格強制隱藏或停用 `FavoriteButton`、`TableNoteButton`、`Explanation` 的筆記／AI／留言寫入（只保留看詳解與不入帳試答），明確標示「預覽模式：所有操作不寫入帳號與本機紀錄」。

#### [DATA-3] 嚴重度：中 — `topic-tree.ts` 與 `reading-nav.ts` 對跨章題數採「算術加總」而非規格宣稱的「題號聯集」
- **位置**：`docs/specs/chapter-reading-foundation.md` 第五節「同一份題數」；對照 `src/lib/topic-tree.ts:69-77`、`src/lib/reading-nav.ts:144-145`、`src/app/(site)/chapters/[chapterId]/page.tsx:76-82,102-108`
- **核對事實**：規格主張「共用 `src/lib/{cross-placement,topic-tree,question-sets,global-scope}.ts`。H2 含自身及子節的題號聯集… 不加總父子或各章小計」。但實測原始碼發現：`topic-tree.ts:74-75` 的 `rollUp` 與 `reading-nav.ts:144-145` 的 `buildTreeNodesFromRefs` 皆採 `+=` 算術加總（目前僅因 `cross-placement.json` 現況恰無同章跨節重複而未暴露）。一旦日後 `cross-placement.json` 有同一跨章題同時收於兩個子節，父節 `totalCross` 會重複計算，且 `TopicSection` 會在 `?view=quiz` 渲染兩張相同 `id="question-<id>"` 的題卡。
- **建議改法**：將 `src/lib/topic-tree.ts` 與 `src/lib/reading-nav.ts` 納入 R3 修改範圍，將父節 `totalQuestions`/`totalCross` 改以 `Set<string>` 聯集計算，並在 `check-chapter-reading.mjs`（R1）與 `cross-placement` 匯出檢查納入「同章跨節重複題號」偵測。

#### [DATA-4] 嚴重度：中 — 舊版 `record_answers` 靜默備援與「N8 正常 RPC 可用才放行就地提交」矛盾
- **位置**：`docs/specs/chapter-reading-foundation.md` 第五節「一次選答只產生一個事件」第 4 點；對照 `src/lib/actions.ts:144-152`
- **核對事實**：規格指出「舊 `record_answers` 備援也不能提供此保證… N8 的正常 RPC 必須可用才放行就地提交」。但 `src/lib/actions.ts:147` 在 `record_answer_events` 不存在時會靜默降級呼叫 `record_answers`，且未把 `legacy: true` 回傳給呼叫端，前端根本無從得知自己已失去 0028 保護。
- **建議改法**：F0 實測確認正式庫已套用 0028 與 0030 後，於 R3 移除 `actions.ts:147-152` 的 `record_answers` 靜默降級（或在章節就地練題模式禁止降級、改回報不可用）。

#### [DATA-5] 嚴重度：中 — 章節閱讀頁隱藏 `SittingFilterBar` 且 `@tree` 未接 `xchap=1`，容易造成閱讀頁與題目頁題數口徑看似矛盾
- **位置**：`docs/specs/chapter-reading-foundation.md` 第五節「同一份題數」；對照 `src/app/(site)/chapters/[chapterId]/page.tsx:184`、`src/app/(site)/chapters/@tree/[chapterId]/page.tsx:31-67`、`src/components/reading/ChapterActions.tsx:39`
- **核對事實**：
  1. `page.tsx:184` 在 `view === "map"` 時不渲染 `SittingFilterBar`。新版章節閱讀頁若走 `view === "map"` 且節末「就地練 N 題／看本節 M 題」吃全域 10 年範圍，畫面上卻沒有顯示目前套用的梯次範圍，學生無法理解為何題數少於歷年趨勢或精選題變少。
  2. `ChapterActions.tsx:39` 的 `withCross` 仍是本地 `useState(false)`、未寫入 URL `?xchap=1`，且 `@tree/[chapterId]/page.tsx` 完全沒讀 `searchParams.xchap`。
- **建議改法**：在 R2／R3 明定章節閱讀頁頂部須顯示精簡版有效範圍提示（含切換全部／全域與 `xchap=1` 同步至 URL），並讓 `@tree` 同步讀取 `xchap` 與有效範圍。

#### [DATA-6] 嚴重度：低 — `chain-store.ts` 記憶體作答快取未納入登出／換帳號清理
- **位置**：`docs/specs/chapter-reading-foundation.md` 第五節「續讀」與「回歸樣本（換帳號）」；對照 `src/lib/chain-store.ts:71,86`、`src/lib/logout-cleanup.ts`
- **核對事實**：`chain-store.ts` 模組層級保存 `selections`、`knownStatus` 與 15 分鐘 `restore`，`QuestionCard.tsx:213` 會讀取 `chainRestoreFor(question.id)`，但 `logout-cleanup.ts` 未清除 `chain-store`。同一 SPA 工作階段換帳號時可能殘留上一位使用者的題卡選答顯示（雖不重送，但會造成視覺混淆與錯判已答）。
- **建議改法**：在 R3／R4 補上 `resetChainUserState()` 並由 `logout-cleanup.ts` 於登出／換帳號時呼叫。

---

## 總結與放行建議

1. **12/23 前資料庫凍結（F0）**：經核對 Supabase 0001–0030、D1 0001–0008 及所有資料讀寫層，**確實不需新增任何 migration**；重開螢光筆（H1）與日後章內畫線（P1）所需欄位與索引均已存在，P1–P4 均有零 DDL 路徑。惟請務必在 12/22 前完成兩件事：(a) 由站長確認第七節第 1 題（接受 12/25 後不補跨裝置續讀 P5）；(b) F0 實測驗證正式與預覽共用庫已實際套用至 Supabase 0030（含 0028 `record_answer_events`）與 D1 0008（含 0003 `highlights`）。
2. **R2／R3／L1／H1 動工前必須補改規格**：上述 5 項高嚴重度問題（`LOC-1`、`LOC-2`、`LOC-3`、`DATA-1`、`DATA-2`）皆屬應用層與靜態建置架構設計，不影響 12/23 資料庫凍結，但若未先修訂 `docs/specs/chapter-reading-foundation.md` 第二、三、五、六節並補齊缺漏改檔清單（如 `chapters/layout.tsx`、`ExamPresence.tsx`、`chapters/[chapterId]/quiz/page.tsx`），後續實作將直接出現重複記答、範圍外指定題失效、預覽誤寫正式資料與拆篇表鍵衝突。

資料庫部分可照規格在 12/23 前套用
