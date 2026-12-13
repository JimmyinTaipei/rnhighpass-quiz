# 回報：neon-notes-polish（筆記 UI 顯示調整與防丟稿）

- 日期：2026-12-13
- 製作者：Antigravity Neon medium
- 分支：`neon-notes-polish`（從 `main` `efcc6c85` 開出）
- 範圍：五項筆記 UI 與互動調整（不改 D1 schema、不改公開開關、不 build、不 deploy）

## 1. 改了哪些檔

- `src/components/notes/QuestionNotes.tsx`：「問 AI」按鈕右側加上 `ChevronDown` 展開／收合箭頭（隨 `aiPanel === "open"` 旋轉 180°）與 `aria-expanded`；補上 `onDirtyChange` 與 `onBusyChange` 往上回報編輯器草稿與儲存狀態
- `src/components/notes/Editor.tsx`：新增選用 `onDirtyChange` prop，比對 `body !== initial` 回報未儲存變動，卸載時自動重置
- `src/components/notes/TargetNotesDrawer.tsx`：
  - 段落總覽頂部補上明確引導（「點任一段落查看或新增該段筆記」）與「新增整篇筆記」按鈕，並分別列出有筆記的段落與其他段落（每列皆可點擊直接進入該段新增）
  - `ArticleNotes` 與 `TableDrawer` 切換範圍或關閉抽屜時，若編輯器有未儲存變動（dirty），跳出共用 `Dialog` 確認捨棄（預設聚焦「繼續編輯」，右側「捨棄草稿」用 `danger`）；儲存中（`busy`）鎖定切換與關閉
  - `SectionNoteButton` 改用 `-m-1.5` 與 `ReportButton` 同高對齊（移除原本 44px 實體高度造成的偏低落差），藍點調至 `top-1 right-1`
- `src/components/learn/CollapsibleSection.tsx`：將段落標題動作列整合至同一 `kb-section-actions flex shrink-0 items-center` 容器，順序固定為 **疑慮（建議改進）→ 筆記 → 星星**，避免電腦版疑慮隱藏時跳位並統一三顆按鈕垂直對齊
- `src/lib/notes/collection.ts`：`notePage` 先套用來源與關鍵字篩選再累加 `counts[group.subject]`（排除本科條件本身），讓科目下拉選單的各科組數同步反映關鍵字篩選結果
- `src/components/notes/NotesBook.tsx`：科目下拉選單「未分類」選項補上同步組數顯示
- `scripts/test-notes-book.ts`：更新測試案例以驗證關鍵字篩選同步扣減科目小計，並驗證選中某科時仍排除本科條件計算他科命中組數
- `docs/網站/收藏/個人筆記.md`：補充抽屜未儲存草稿確認、段落總覽引導與收藏本科目組數同步套用關鍵字篩選規則

## 2. 驗收逐項結果

1. **題目「問 AI」按鈕明確標示可展開**：`QuestionNotes.tsx` 加上 `ChevronDown` 隨 `aiPanel === "open"` 旋轉 180°（含 `motion-reduce:transition-none`）並保留 `aria-expanded`
2. **知識頁筆記抽屜「段落總覽」保留明確新增引導**：`TargetNotesDrawer.tsx` 切至段落總覽時顯示引導文案與「新增整篇筆記」按鈕，下方列出有筆記與其餘段落供直接點擊新增
3. **筆記抽屜切換範圍或關閉時防丟稿**：`Editor` → `QuestionNotes` → `TargetNotesDrawer`（涵蓋 `ArticleNotes` 與 `TableDrawer`）完整串接 dirty／busy 狀態；有草稿時以共用 `Dialog` 確認（預設聚焦「繼續編輯」、「捨棄草稿」用 `danger`）；儲存中鎖定切換與關閉
4. **題卡／段落右上角按鈕順序與高度對齊**：
   - `CollapsibleSection.tsx` 順序改為 **疑慮 → 筆記 → 星星** 且同列 `items-center` 垂直置中，`SectionNoteButton` 與 `ReportButton` 同採 `-m-1.5` 高度一致
   - `ArticleView.tsx` 與 `QuestionCard.tsx` 既有順序與 `items-center` 高度一致已核對無誤
5. **收藏本筆記科目數同步套用關鍵字篩選**：`collection.ts` 與 `NotesBook.tsx` 已修正，`test-notes-book.ts` 4/4 通過

### 自動化測試與靜態檢查

- `node --test scripts/test-notes-targets.mjs`：5/5 通過
- `scripts/test-notes-book.ts`（esbuild + `node --test`）：4/4 通過
- `node --experimental-strip-types scripts/test-notes-format.mjs`：通過（format, literal text and contrast passed）
- `npx next typegen && npx tsc --noEmit`：0 錯誤
- `npx eslint`（本次修改的 7 個程式碼與測試檔）：0 錯誤、0 警告
- `node scripts/check-ui.mjs`：0 新增違規，深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增查詢）

### 截圖（1440／390 × 淺／深色，0 console error、0 exception）

- `docs/specs/reports/notes-polish-kb-1440-light-1440.png`
- `docs/specs/reports/notes-polish-kb-1440-dark-1440.png`
- `docs/specs/reports/notes-polish-kb-390-light-390.png`
- `docs/specs/reports/notes-polish-kb-390-dark-390.png`
- `docs/specs/reports/notes-polish-book-1440-light-1440.png`
- `docs/specs/reports/notes-polish-book-1440-dark-1440.png`
- `docs/specs/reports/notes-polish-book-390-light-390.png`
- `docs/specs/reports/notes-polish-book-390-dark-390.png`

## 3. 檢查指令彙總

- `npx eslint`（修改檔）：通過
- `npx tsc --noEmit`：通過
- `node scripts/check-ui.mjs`：沒有增加

## 4. 3,000 人時的讀寫量

- Supabase 讀寫：0 新增查詢（`supabase-usage-audit --strict` 通過）
- Cloudflare D1 讀寫：0 新增查詢（全為既有前端 UI、狀態防護與純函式篩選計數調整）

## 5. 跟規格不同的地方與原因

- 需求 #4 原文提到 `QuestionCard.tsx`（及相關題卡動作列）順序為「疑慮 → 筆記 → 星星」且電腦版疑慮會隱藏、筆記偏低。實際核對程式碼後，`QuestionCard.tsx` 右上角僅有回報與收藏星號（筆記位於詳解分頁），實際具有「疑慮（電腦版 hover 隱藏）＋筆記（偏低）＋星星」三顆按鈕的為知識頁段落標題列 `CollapsibleSection.tsx`（搭配 `TargetNotesDrawer.tsx` 的 `SectionNoteButton`），因此主要修正落於 `CollapsibleSection.tsx` 與 `TargetNotesDrawer.tsx`，並一併核對 `ArticleView.tsx` 與 `QuestionCard.tsx` 的對齊一致。

## 6. 需要 Opus 或使用者決定的事

- 無（五項皆為已定案小修，未改動資料庫或公開開關）。

## 7. `docs-sync-check` 輸出與文件更新

- `node scripts/docs-sync-check.mjs`：原有 14 筆 `docs/知識庫/c2-*.md`（既有未對應檔）；本次改動命中 `docs/網站/收藏/個人筆記.md`，已同步更新規則與最後核對註記。

## 審查

- 審查人：自審（Antigravity Neon medium，2026-12-13）—— 本包屬純前端元件互動、對齊樣式與篩選計數修正，不碰資料庫 schema、登入權限或公開開關。
- 逐項核對：
  1. 「問 AI」展開箭頭與 `aria-expanded`：通過
  2. 段落總覽新增引導與快速「新增整篇筆記」：通過
  3. 知識頁與表格筆記抽屜 dirty 防丟稿（`Dialog` 預設聚焦「繼續編輯」、儲存中鎖定）：通過
  4. 段落動作按鈕順序（疑慮 → 筆記 → 星星）與高度垂直對齊：通過
  5. 收藏本科目組數同步套用來源＋關鍵字篩選（排除本科）與單元測試：通過
