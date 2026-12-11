# 批次 21 總報告（Neon 線：盤點、按鈕位置、搜尋統一）

> 2026-12-08｜worktree：`../rnhighpass-quiz-d`（port 3200）｜**未合併、未部署、未碰 Supabase**
> 分支：`b21a-buttons`（`5413532`）→ `b21b-search`（`10ce4e6`）
> 各報告：[report-21-audit.md](report-21-audit.md)（全站盤點三張表＋請 Opus 決定）、[report-21a.md](report-21a.md)、[report-21b.md](report-21b.md)；截圖在 `screens-21/`（電腦版淺色 1440 寬）

---

## 一、全站盤點（`report-21-audit.md`）

1. **按鈕組盤點**：清查全站 2+ 並排按鈕組、表單送出列與確認視窗（含 `mock-exam`）；Sonnet 線負責頁僅列出不改；明確違反規則的同類問題（規格外）一併修正，規則判斷不了或有設計取捨者不改、列「請 Opus 決定」。
2. **搜尋入口盤點**：盤點全站 9 處搜尋／篩選／圖示入口並依送出型、篩選型、圖示型分類。
3. **長頁面盤點（只列建議，未改動）**：於電腦版 1440×900 實測各頁 `scrollHeight`（排除知識頁與科目／章節頁），明確超過 3 個畫面高（2,700px）者為：疾病頁（25x–79x）、歷年單卷瀏覽（25x）、比較表考題分頁（9.1x）、比較表知識庫表格分頁（8.0x）、知識庫系統頁（3.6x–6.0x）、知識庫兒科專區（5.6x）、知識庫類型頁藥物（4.8x）；另備註依資料量會超過 3x 的統計頁、目標頁、題本頁與加到主畫面指南（2.8x）。

---

## 二、21a：全站按鈕位置、科目膠囊與精簡說明（`b21a-buttons`，`5413532`）

1. 規則寫入 `docs/archive/docs-2026-12/ui-system.md` 第十三節「按鈕位置」（5 條規則）。
2. 規格明定修改全數完成：
   - 模擬考 `ConfirmDialog` 確定改右、取消改左、開啟預設焦點放取消並支援 Esc；「重新開始？」改紅色（`danger`）；開始確認頁三鈕維持「取消、重新開始、繼續作答」
   - 考試目標頁國考分頁「修改」在左、「繼續」在右；右上「新增學校考試」改名「新增考試」
   - 國考目標表單與學校考試表單送出鈕移到右下角、取消／返回放左邊（編輯模式刪除鈕放左下角）
   - 錯題管理與收藏本選取列新增「重做這幾題」（深色、最右），「匯出選取的題目」改次要灰鈕放其左；`/quiz/review` 支援 `&ids=` 並與使用者該科題目取交集（最多 100 題、零額外 DB 查詢）
   - 科目膠囊（沿用 `SubjectPicker` `pill`）套用到錯題管理、收藏本題目分頁、做題統計（含 `/dev/*` 預覽頁）
   - 同頁刪除指定說明文字；`WeakArticles` 改「先讀這幾篇 （錯題相關章節）」並刪下方說明
3. **規格外同類一併修正**：`PlanWeakChaptersList`（讀重點在左、做錯題在右）、`GuestPlanAdoptCard`、`MockExamSession` 訪客承接卡、`PlanLifecycle` 考完橫幅、`ResultView` 模擬考成績頁、`AnswerOutboxSync` 單筆列、學校／已結束卡片刪除鈕改 `danger`、全站 9 檔 11 處錯誤／404／測驗空狀態主動作放右、3 支 dev mode 內嵌編輯器表單送出放右下角。

---

## 三、21b：全站搜尋三型統一、章節目錄頂端與收藏本分類（`b21b-search`，`10ce4e6`）

1. 規則寫入 `docs/archive/docs-2026-12/ui-system.md` 第十四節「搜尋框」。
2. **送出型統一**：`SearchBox` 與 `/search` 統一有框上方「搜尋範圍：…」標籤、放大鏡＋輸入框＋清除 ×＋「搜尋」按鈕（寬度 < 360px 縮為放大鏡圖示仍是一顆送出鈕）；`/search` 保留即時搜尋。
3. **篩選型統一**：`SearchField` 改漏斗圖示（`Filter`）、placeholder「篩選…」開頭、有字出現 ×、框下顯示「共 N 筆」；疾病索引側欄改漏斗＋「篩選疾病」＋筆數（不動同檔下方「科目瀏覽」，留給 Sonnet 21c）。
4. **`/search` 返回與圖示型入口**：從站內其他頁（含章節頁／知識頁目錄頂端放大鏡、`SearchBox`）進 `/search` 時標題上方顯示「← 返回」回上一頁；直接打網址或從側欄／手機底部頁籤「搜尋」進入時不顯示。知識頁目錄頂端（`ArticleToc`）補放大鏡鈕連 `/search?scope=knowledge`。
5. **知識庫瀏覽頁**：系統頁、類別頁、兒科頁搜尋框移到標題下方（與 `/learn` 一致，刪除 `LearnLayoutSearch.tsx`）；電腦版「← 返回」移到左側目錄「知識庫」上方左上角。
6. **知識庫表格分頁**：第一行改篩選框＋右邊「系統：全部 ▾」自訂下拉選單（`SystemDropdown.tsx`，即時張數、0 張灰掉仍可點選）；第二行只留類型膠囊；URL 參數（`source=kb`、`q`、`sys`、`cat`）完全沿用。
7. **章節頁左側目錄頂端與工具列**（透過 `TopicHashOpener` 插入，**完全不動 `chapters/[chapterId]/page.tsx`** 避免與 Sonnet 衝突）：展開／收合兩顆鈕移回內容區放在「考點總覽／題目瀏覽」右邊、「匯出本章 PDF」左邊；章名改有邊框下拉鈕（章名＋▾）；放大鏡移到章名左邊；首次進入顯示「點章名可以切換章節」小提示並以 `localStorage` 記住關閉；切換鈕選中字改 `var(--subj-deep)` 科目色。
8. **收藏本分類（知識頁＆表格分頁）**：純前端依靜態資料「主分類」分組（表格跟隨所在知識頁、無主分類歸「其他」），只顯示有收藏的分組並標示篇數／張數，上方共用 `SystemDropdown`（「系統：全部 ▾」）。

---

## 四、驗收結果

- `npx eslint`：0 錯誤（既有 `scripts/table-merge.mjs` 1 warning）
- `npx next typegen && npx tsc --noEmit`：通過
- `node scripts/check-ui.mjs`：通過（無新增違規；Tailwind 預設字級 88／90，未更新基準）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（60 處呼叫，內容表 0，無新增讀寫）
- `scripts/test-*.ts`（14 支）＋ `scripts/lib/*.test.mjs`（52 項）：全數通過
- 手機 390 寬橫向捲動檢查：本次改動的 16 個頁面實測 `scrollWidth === 390`，皆無橫向捲動
- 分工確認：未修改任何 Sonnet 線頁面（`chapters/[chapterId]/page.tsx`、疾病頁內容區、`/exams`、`ChapterQuizRunner.tsx`、`/report`、`/admin/reports`）；`DiseaseSidebar.tsx` 僅改搜尋框區塊，保留「科目瀏覽」連結給 Sonnet 21c
- 環境清理：dev server（port 3200）已關閉、`.next` 已刪除
- 本機無法登入畫面註記：已登入首頁、模擬考作答中交卷確認框、正式登入 `/mistakes`、`/favorites`、`/stats`、`/quiz/review` 皆以程式碼＋`/dev/*` 預覽頁驗證，模擬考確認框未單獨截圖

---

## 五、請 Opus／使用者決定（本批次皆未擅改，詳見 `report-21-audit.md` 第四節）

1. **首頁 Hero 按鈕順序**（`HomeHeroActionsView.tsx`）：維持現況（主 CTA 在左、手機排最上）並在 `ui-system.md` 列為例外，或照規則 1 改主按鈕在右？
2. **手機頂欄是否要再加放大鏡**（`MobileTopBar.tsx`）：底部頁籤第 2 格已固定有「搜尋」，是否在閱讀頁手機頂欄右側再加帶範圍的放大鏡？
3. **比較表頁首圖示順序**（`TableDetailLayout.tsx`）：維持 `[收藏星號] [匯出 PDF] [回報旗子]`，或改 `[匯出 PDF] [回報旗子] [收藏星號]` 與題卡／知識頁一致？
4. **卡片內一鍵刪除是否補確認框**（`GuestPlanAdoptCard`、模擬考訪客承接卡、`AnswerOutboxSync` 單筆刪除）：本次已改紅色 `danger` 並排對順序，是否需另加二次確認視窗？
5. **`/search` 送出鈕與即時搜尋**：本次依規則補上「搜尋範圍：…」與「搜尋」按鈕但保留 200ms 即時搜尋，確認是否維持此做法？
6. **長頁面改善排程**：`report-21-audit.md` 第三節實測的 7 類超過 3 畫面高頁面，留待 Opus 看完後排下一批。
