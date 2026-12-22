# 第二階段規格：知識庫與表格筆記

> 建立：2026-12-13（A 審查與進度負責人）
> 上層規劃：[notes-roadmap-v2](../../specs/notes-roadmap-v2.md)
> 前置條件：第一階段 `L-1` 已合併；建議待 `neon-c2`（知識頁更新）與 `neon-tm`（表格合併收尾）合併 main 後再做實頁整合
> 獨立驗收：完成後可在 DEV 模式單獨驗收，通過後可獨立開啟 `NOTES_SCOPE_PUBLIC.kb` 與 `NOTES_SCOPE_PUBLIC.table`

---

## 一、目的

將個人筆記從「題目」擴展到「知識庫文章／段落」與「獨立比較表／知識庫內嵌表格」，並讓收藏本「筆記」分頁能跨來源搜尋、篩選、返回原處與完整匯出，同時不更動 D1 schema、不造成每段／每表 N+1 請求。

---

## 二、範圍與分包

| 包 | 分支建議 | 內容摘要 | 獨立審查 |
| --- | --- | --- | --- |
| `U1-b0` | `<who>-u1-b0` | 多來源共用資料層：`repo.ts`、`actions.ts`、`NotesProvider.tsx` 支援 `question`、`kb`、`table`（預留 `free`），伺服器端驗證合法目標 ID 與科目歸屬，不改 D1 schema | **必須 A 審**（資料讀寫與權限） |
| `U1-b1` | `<who>-u1-b1` | 知識庫整篇文章筆記（`target_type='kb'`, `target_id='<slug>'`） | 可自審＋A 抽查 |
| `U1-b2` | `<who>-u1-b2` | 知識庫個別段落筆記（`target_type='kb'`, `target_id='<slug>#<sectionId>'`），沿用既有段落 ID 與原文定位，不讓每段出現整排按鈕 | 可自審＋A 抽查 |
| `U1-b3` | `<who>-u1-b3` | 知識庫內嵌表格筆記（`ScrollableTable`＋`TableReader` 放大閱讀），與獨立比較表共用鍵值 | 可自審＋A 抽查 |
| `U1-b4` | `<who>-u1-b4` | 獨立比較表筆記（`/tables/[tableId]` 與 `/tables/knowledge/[tableId]`，`TableDetailLayout`），同表跨入口即時共用 | 可自審＋A 抽查 |
| `U1-b5` | `<who>-u1-b5` | 收藏本「筆記」分頁支援多來源篩選（全部／題目／知識庫／表格）、搜尋、就地編刪、返回原處與多來源 Markdown 匯出 | **必須 A 審**（資料查詢、匯出與權限） |

---

## 三、明確不做

- 不改 D1 schema（完全沿用 `0001_init.sql` 既有 `target_type IN ('question','kb','table','free')`）。
- 不做知識庫螢光筆（屬第四階段）與知識庫／表格 AI（屬第五階段）。
- 不做表格逐列、逐欄、儲存格筆記或部分表格選取。
- 不做自由筆記（屬第三階段）。
- 知識頁內嵌入的 `EmbeddedBlock`（`embedDepth > 0`）不重複掛段落筆記按鈕，避免錨點混亂；點「來自〈文章名〉」回原文處記筆記。
- 模擬考站（`SITE_MODE=mock`）一律不出現。

---

## 四、介面與操作設計（參考後醫形式，嚴格沿用護理站 UI system）

### 1. 知識庫整篇文章筆記（`U1-b1`）
- **入口**：文章頁首操作列（收藏星號旁，沿用 `ArticleShell`／`PageHeader` 順序）放單一「筆記」按鈕；該篇有筆記（含整篇或任一段落）時顯示 accent 小點或數量標示。
- **呈現**：點擊後開啟側邊／底部抽屜（沿用護理站 `Sheet` 元件，桌機右側滑出、手機底部滑出），頂部可切換「整篇筆記」與「本頁所有段落筆記總覽」，不遮死閱讀焦點，按 `Esc` 關閉後焦點回到觸發按鈕。

### 2. 知識庫個別段落筆記（`U1-b2`）
- **低干擾原則**：**不要讓每個段落都出現一整排操作按鈕**。
- **入口**：
  - 沿用 `SectionView`／`CollapsibleSection` 的既有 `section.id`（即 `#<sectionId>` 錨點）。
  - 每個段落標題右側僅放一個輕量圖示鈕（或已有筆記時顯示帶小點的筆記圖示；無筆記時桌機 hover／focus 淡入、手機維持低視覺權重單一圖示，觸控區 ≥ 44px）。
  - 點擊後開啟同一個知識庫筆記 `Sheet`（直接切到該段落 `<slug>#<sectionId>`），支援多則筆記、既有所見即所得 `Editor`（動態載入）、編輯與刪除確認。
  - 若該段落為合併進來的 `exam-points`（`isMergedExamPoints`），歸屬其父段落 `section.id`，避免產生孤立錨點。

### 3. 表格筆記（`U1-b3`、`U1-b4`）
- **共用鍵值規則（關鍵）**：
  - 所有表格筆記統一以 `canonicalTableNoteId(id) = tablePairKey(id)` 作為 `target_id`（`src/lib/table-pairs.ts`）。
  - 已合併的 294（+26）對表格：無論從知識頁內嵌表、放大閱讀 `TableReader`、或獨立比較表 `/tables/<tbl_…>` 寫筆記，都寫入同一個 `kb-…` ID，確保**同一張表在不同入口完全共用筆記**。
  - 僅知識頁有的表：用 `kb-…`。
  - 僅 PDF 比較表有的表（90 張）：用 `tbl_…`（伺服器端驗證存在於靜態表格清單）。
- **知識頁內嵌表格（`U1-b3`）**：
  - 在 `ScrollableTable.tsx` 現有 `.kb-table-toolbar`（「放大閱讀」＋收藏星號）旁加入輕量「筆記」按鈕（有筆記時顯示小點）。
  - 在 `TableReader.tsx` 放大閱讀對話框標頭（收藏星號旁）也加入「筆記」按鈕，點擊於對話框內切換或側開筆記面板（注意原生 `<dialog>` top-layer 層級，面板須渲染在 `<dialog>` 內，避免被遮擋）。
- **獨立比較表頁（`U1-b4`）**：
  - 在 `TableDetailLayout.tsx` 頁首 `actions`（收藏星號旁）放「筆記」按鈕，或於表格下方提供「我的表格筆記」區塊（與抽屜共用同一元件），支援多則、編輯、刪除確認。

### 4. 收藏本多來源整合（`U1-b5`）
- `NotesBook.tsx` 新增「來源」篩選（`Segmented` 或 `Select`：全部／題目／知識庫／表格；僅顯示已開放或 DEV 可見的來源，以及使用者已有舊資料的來源）。
- 每列標題與返回連結：
  - `question`：維持「113-2 內外 第 12 題」→ 歷年單卷定位。
  - `kb`：顯示「〈文章標題〉」或「〈文章標題〉・段落標題」→ 連到 `/learn/<slug>` 或 `/learn/<slug>#<sectionId>`，帶既有返回規則（`returnTo`）。
  - `table`：顯示表格標題（加註「表格」）→ 連到 `canonicalTableHref(targetId)`。
- 搜尋與分頁：沿用伺服器端解壓比對（每頁 20 筆目標群組），支援就地編輯與刪除（沿用 `N-2d`）。
- 匯出 Markdown：依來源分區（題目筆記／知識庫筆記／表格筆記）或依科目分組並標註來源與完整連結，維持 100% 轉義防注入。

---

## 五、讀寫、權限與 3,000 人用量

### 1. 避免每段落／每張表各自發請求（核心效能設計）
- **知識頁載入一次搞定**：新增 server action `getPageNoteTargets({ kbSlug, tableIds })`（或單次 `getArticleNoteSummary(slug)`），**每開一篇知識頁最多發 1 次 D1 查詢**：
  ```sql
  SELECT target_type, target_id, COUNT(*) AS cnt
  FROM notes
  WHERE user_id = ?
    AND ((target_type = 'kb' AND (target_id = ? OR target_id LIKE ?))
      OR (target_type = 'table' AND target_id IN (...)))
  GROUP BY target_type, target_id
  ```
  只回傳「有哪些段落與內嵌表格已有筆記（id → 則數）」＋目前 `note_usage`。
- **延遲載入內文**：只有在使用者點開某段落／整篇／某張表的筆記抽屜時，才呼叫 `getTargetNotes(targetType, targetId)` 載入該目標的筆記內文並於本頁快取。
- **獨立表格頁**：開頁僅 1 次查詢（若點開筆記才讀內文，或首屏只查是否有筆記＋額度）。

### 2. 伺服器端驗證與權限
- `saveNote(targetType, targetId, body, id?, aiGenerated?)`：
  - 依 `targetType` 強制呼叫 `withNotes(scope, ...)`（`question`／`kb`／`table`）。
  - 驗證目標存在且由伺服器推導 `subject`（不信任前端）：
    - `kb`：驗證 `slug`（及選填 `#sectionId`）存在於靜態知識庫索引。
    - `table`：先經 `tablePairKey(targetId)` 正規化，再驗證存在於知識庫表格索引或獨立比較表索引。
- 關閉某來源時：禁止寫入，已存資料於收藏本依總規劃第三節規則處理。

### 3. 3,000 人用量估算
假設 3,000 人每人每天讀 10 篇知識頁、5 張表格、寫 3 則知識／表格筆記：
- 知識頁／表格頁拿已筆記 ID 彙總：3,000 × 15 = **45,000 次／日**，每次走 `notes_user_target` 索引讀 0–20 列（≈ 90 萬列／日）。
- 點開特定段落／表格讀內文：3,000 × 8 = **24,000 次／日**，每次讀 1–5 列（≈ 12 萬列／日）。
- 新增／修改／刪除：3,000 × 3 = **9,000 次／日**，每次寫 2 列（≈ 1.8 萬列／日）。
- **Supabase 新增查詢：0**（僅既有 `getCurrentUser`）。
- 合計遠低於 D1 Paid 額度（250 億讀／月、5,000 萬寫／月）。

---

## 六、熱點檔與相依順序

- **熱點檔**：
  - `src/lib/notes/repo.ts`、`actions.ts`、`collection.ts`、`export.ts`
  - `src/components/notes/NotesProvider.tsx`、`NotesBook.tsx`、新增 `TargetNotesDrawer.tsx`（共用抽屜）
  - `src/components/learn/ArticleShell.tsx`、`ArticleRenderer.tsx`、`CollapsibleSection.tsx`、`ScrollableTable.tsx`、`TableReader.tsx`
  - `src/components/tables/TableDetailLayout.tsx`
- **相依**：`L-1`（權限結構）→ `U1-b0` → `U1-b1` → `U1-b2` → `U1-b3` → `U1-b4` → `U1-b5`。
- **撞檔提醒**：`U1-b1`～`U1-b4` 應在 `neon-c2` 與 `neon-tm` 合併後進行實頁整合與驗收。

---

## 七、驗收條件

1. `U1-b0` 單元測試：驗證 `kb`（整篇＋段落）、`table`（已合併 pair 正規化、純 KB 表、純 PDF 表）的合法性檢查、非法 ID 擋下、跨帳號隔離、來源開關關閉時回 `not_allowed`。
2. 網路請求檢查（DevTools Network）：開啟含 10 個段落＋3 張表格的知識頁，**只發出 1 次** D1 筆記摘要請求，絕無每段／每表各發一次請求。
3. 同一張已合併表格在「知識頁內嵌」「放大閱讀 `TableReader`」「獨立比較表 `/tables/<tbl_…>`」三處新增／編輯／刪除，即時共用同一份筆記。
4. 收藏本多來源篩選、搜尋、返回原文（含 `#sectionId` 定位與返回鍵回收藏本）及匯出 `.md` 正常。
5. `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、`node scripts/docs-sync-check.mjs` 全過；1440＋390 淺深色截圖附於各包 report。
6. 獨立審查：`U1-b0` 與 `U1-b5` **必須非製作者（A）審查**。
