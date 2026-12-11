# 批次 21a 報告：全站按鈕位置、科目膠囊與說明精簡

> 2026-12-08｜分支：`b21a-buttons`（從 `main` `9a9ac52` 開）｜worktree：`../rnhighpass-quiz-d`（port 3200）
> 盤點總表：[report-21-audit.md](report-21-audit.md)｜截圖：`screens-21/21a-*.png`（電腦版淺色 1440 寬）

---

## 一、規則寫入文件

- 已於 `docs/archive/docs-2026-12/ui-system.md` 新增「十三、按鈕位置（批次 21a，2026-12-08）」，收錄全部 5 條規則（主要在右次要在左、表單送出放右下角、確認視窗確定在右取消在左且刪除類改 `danger` 並預設焦點在取消、方向性成對按鈕照方向、例外需寫明理由）。
  - 備註：規格文首寫 `docs/specs/ui-system.md`，但現行 UI 規範檔為 `docs/archive/docs-2026-12/ui-system.md`（`docs/specs/ui-system.md` 為早期 B 規格草案），故直接寫入 `docs/archive/docs-2026-12/ui-system.md`。

---

## 二、全站按鈕調整總表

> 完整未改動與 Sonnet 線按鈕組見 [report-21-audit.md](report-21-audit.md) 表一；以下列出本次實際修改項目。

| 頁面（檔案） | 按鈕 | 改前順序（左 → 右） | 改後順序（左 → 右） | 理由 |
|---|---|---|---|---|
| 模擬考作答中／交卷確認框 3 處（`ConfirmDialog.tsx`、`MockExamSession.tsx:1072,1081,1089`） | 確定／確定交卷、取消 | `[確定]` `[取消]`（無焦點管理、無 Esc） | `[取消]` `[確定]`（預設焦點在取消＋支援 Esc） | 規格 21a 2.1＋規則 3 |
| 模擬考開始頁「重新開始？」確認框（`ConfirmDialog.tsx`、`MockExamSession.tsx:1297`） | 重新開始、取消 | `[重新開始 (bg-deep)]` `[取消]` | `[取消]` `[重新開始 (bg-incorrect 紅)]`（預設焦點在取消） | 規格 21a 2.1＋規則 3（清除作答屬清除類） |
| 考試目標頁・國考分頁標題列（`PlanDashboardView.tsx:168`） | 修改、繼續 | `[繼續 (primary)]` `[修改 (gray)]` | `[修改 (gray)]` `[繼續 (primary)]` | 規格 21a 2.2＋規則 1 |
| 考試目標頁右上動作（`PlanHubView.tsx:110`） | 新增學校考試 | 「新增學校考試」 | 「**新增考試**」 | 規格 21a 2.3 |
| 修改／建立國考目標頁（`NationalPlanForm.tsx:365`） | 儲存修改／建立目標、返回國考目標／返回首頁 | 靠左：`[儲存修改 (primary)]` `[返回國考目標 (plain)]` | 靠右下：`[返回國考目標 (plain)]` `[儲存修改 (primary)]` | 規格 21a 2.4＋規則 2 |
| 新增／修改學校考試頁（`SchoolPlanForm.tsx:628`） | 建立目標／儲存修改、取消／返回目標頁、刪除目標 | 左 `[建立目標]` `[取消]`；右 `[刪除目標]` | 編輯模式左下 `[刪除目標 (danger)]`；右下 `[取消／返回目標頁 (plain)]` `[建立目標／儲存修改 (primary)]` | 規格 21a 2.5＋規則 2 |
| 錯題管理／收藏本選取列（`NotebookList.tsx:143`、`/quiz/review/page.tsx`） | 全選、匯出選取的題目、重做這幾題 | 左 `[全選]`；右 `[匯出選取的題目 (subject)]` | 左 `[全選]`；右 `[匯出選取的題目 (gray)]` `[重做這幾題 (subject)]` | 規格 21a 2.6＋規則 1（重做沿用 `/quiz/review` 並以 `&ids=` 與使用者該科題目取交集，最多 100 題、零新增 DB 查詢） |
| 考試目標頁・章節弱點列（`PlanWeakChaptersList.tsx:104`） | 讀重點、做錯題 | `[做錯題 (soft)]` `[讀重點 (gray)]` | `[讀重點 (gray)]` `[做錯題 (soft)]` | **規格外**：規則 1，並與同頁下方 `SchoolPlanSection` 統一 |
| 本機目標承接卡（`GuestPlanAdoptCard.tsx:335`） | 都不是我的，刪除、加入我的帳號 | `[加入我的帳號 (primary)]` `[都不是我的，刪除 (gray)]` | `[都不是我的，刪除 (danger)]` `[加入我的帳號 (primary)]` | **規格外**：規則 1、3 |
| 模擬考訪客承接卡（`MockExamSession.tsx:1197`） | 不是我的，刪除、存進我的帳號 | `[存進我的帳號 (primary)]` `[不是我的，刪除 (gray)]` | `[不是我的，刪除 (danger)]` `[存進我的帳號 (primary)]` | **規格外**：規則 1、3 |
| 考完橫幅（`PlanLifecycle.tsx:77`） | 改成下一次考試、考完了、× | `[考完了 (primary)]` `[改成下一次考試 (gray)]` `[×]` | `[改成下一次考試 (gray)]` `[考完了 (primary)]` `[×]` | **規格外**：規則 1 |
| 模擬考成績頁底部（`ResultView.tsx:232`） | 選擇其他考卷、重新考這份 | `[重新考這份 (bg-deep)]` `[選擇其他考卷]` | `[選擇其他考卷]` `[重新考這份 (bg-deep)]` | **規格外**：規則 1，與一般測驗結束頁方向統一 |
| 無法儲存作答・單筆列（`AnswerOutboxSync.tsx:321`） | 刪除、再試一次 | `[再試一次 (gray)]` `[刪除 (plain)]` | `[刪除 (danger)]` `[再試一次 (gray)]` | **規格外**：規則 1、3，與底部三鈕方向及顏色一致 |
| 學校考試卡／已結束國考卡刪除鈕（`SchoolPlanSection.tsx:343`、`ArchivedPlansSection.tsx:341`） | 刪除 | `plain` | `danger` | **規格外**：規則 3，與國考目標刪除鈕一致 |
| 錯誤頁／404／測驗空狀態（9 檔 11 處：`error.tsx`、`global-error.tsx`、`(site)/not-found.tsx`、`not-found.tsx`、`GuestPlanPageView.tsx`、`chapters/[chapterId]/quiz/page.tsx`、`quiz/paper/[paper]/[group]/page.tsx`、`quiz/[subjectId]/run/page.tsx`、`learn/[slug]/quiz/page.tsx`） | 次要鈕、主要鈕 | `[primary/subject]` `[gray]` | `[gray]` `[primary/subject]` | **規格外**：規則 1、5（無例外理由，全站統一主動作放右） |
| Dev mode 內嵌編輯器（`QuestionEditForm.tsx`、`TableEditForm.tsx`、`KnowledgeEditors.tsx`） | 取消、儲存 | 靠左：`[儲存]` `[取消]` | 靠右：`[取消]` `[儲存]` | **規格外**：規則 2 |

> 模擬考開始確認頁有進行中作答時的三顆鈕（`MockExamSession.tsx:1265`）維持「取消、重新開始、繼續作答」，符合規格 21a 2.1。
> 本包未碰任何 Sonnet 線頁面（章節頁內容區、疾病頁、`/exams`、測驗結束頁、作答設定側欄、問題回報頁）。

---

## 三、科目膠囊與同頁刪掉的說明文字

1. **科目膠囊（沿用 `SubjectPicker` `pill` 屬性）**：已套用到錯題管理（`mistakes/page.tsx`、`dev/mistakes/page.tsx`）、收藏本題目分頁（`FavoritesQuestionSection.tsx`、`dev/favorites/page.tsx`）、做題統計（`stats/page.tsx`、`dev/stats/page.tsx`）。
2. **錯題管理**：刪右上「我的回報進度」連結、刪「答錯自動收錄，答對後自動移出。」；`WeakArticles` 改「先讀這幾篇 （錯題相關章節）」並刪下方「你的錯題最集中的知識頁…」那行。
3. **收藏本**：題目分頁刪「在任何題目右上角按星號就能收藏。」；知識頁分頁刪「在知識頁標題右邊按星號收整頁…」。
4. **修改國考目標頁**：刪標題下說明、刪日期框下「預設為考選部已公告的下一次護理師國考日期…」、刪「考選部公告」外部連結（保留前面公告日期文字）、刪題目範圍下「目標只管進度分母，」保留後半句。
5. **新增學校考試頁**：刪標題下「選好科目、章節與考試日期…」。

---

## 四、驗證與截圖

- `npx eslint`：0 錯誤（既有 `scripts/table-merge.mjs` 1 warning）
- `npx next typegen && npx tsc --noEmit`：通過
- `node scripts/check-ui.mjs`：通過（無新增違規，Tailwind 預設字級 88／90）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（60 處呼叫，0 內容表，無新增讀寫）
- `scripts/test-*.ts`（14 支）與 `scripts/lib/*.test.mjs`（52 項）：全數通過
- 截圖（電腦版淺色 1440 寬，皆 0 console error／0 exception）：
  - `21a-before-plan-light-1440.png` → `21a-after-plan-light-1440.png`
  - `21a-before-plan-national-light-1440.png` → `21a-after-plan-national-light-1440.png`
  - `21a-before-plan-school-light-1440.png` → `21a-after-plan-school-light-1440.png`
  - `21a-before-mistakes-light-1440.png` → `21a-after-mistakes-light-1440.png`（含選取模式與「重做這幾題」）
  - `21a-before-favorites-q-light-1440.png` → `21a-after-favorites-q-light-1440.png`
  - `21a-before-stats-light-1440.png` → `21a-after-stats-light-1440.png`（全頁含科目膠囊）
- 本機無法登入的畫面（模擬考作答中交卷確認框、已登入 `/mistakes`、`/favorites`、`/stats`、`/quiz/review` 實作）：透過程式碼檢視與 `/dev/*` 預覽頁驗證，模擬考確認框未單獨截圖。
- 手機 390 寬橫向捲動檢查：`/plan?demo-plan=active`、`/plan/new?kind=national`、`/plan/new?kind=school`、`/dev/mistakes`、`/dev/favorites?tab=questions`、`/dev/stats` 皆無橫向捲動（`scrollWidth === 390`）。
