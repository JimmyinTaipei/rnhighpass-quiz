# r6-exam-a11y 製作回報

- 日期：2026-12-14
- 分支：`r6-exam-a11y`（worktree：`../rnhighpass-quiz-c`）
- 角色：B 製作（可自審，等 A 抽查合併）

## 1. 改了哪些檔

- `src/components/mock-exam/MockExamThemeShell.tsx`：新增 Context（`useSetMockExamSiteTheme`），讓模擬考成績頁（`phase === "result"`）跟隨系統／站內深色模式，作答階段維持仿真考場淺色（R6-02）
- `src/components/mock-exam/MockExamSession.tsx`：依 `phase === "result"` 切換深色外框（R6-02）；「放棄本次（不計分）」同步標記排除學習計畫「上次做到」紀錄（R6-10）；交卷有作答時恢復該卷追蹤；「放棄本次」觸控熱區補齊至 ≥ 44×44px（R6-05）
- `src/components/mock-exam/ResultView.tsx`：切換篩選膠囊自動收起展開詳情（R6-09）；展開詳情附上該題詳解並重用 `explanationParts`，無詳解顯示「本題目前暫無詳解」（R5-03）；答錯 0 題時不顯示「答錯的題目已收進錯題管理」，分數旁補「達及格線／未達及格線（60 分及格）」（R5-05）；展開詳情「原卷 X」改用高對比色（R6-04）
- `src/lib/mock-exam/data.ts`、`src/lib/content/types.ts`、`src/lib/content/static-source.ts`、`src/lib/content/content-edits.ts`：主站 `MockQuestion` 與 `getMockExamPaper` 補齊詳解選填欄位供成績頁展開檢討（獨立考場站維持不含詳解；只改詳解欄位不觸發 `preview_edit`）（R5-03）
- `src/components/print/PrintQuestion.tsx`：`explanationParts` 參數型別放寬支援 `MockQuestion`，並過濾空字串（R5-03）
- `src/lib/recent-quiz.ts`、`src/lib/plans.ts`、`src/components/plan/PlanDashboardView.tsx`、`src/components/home/use-continue-candidate.ts`：新增本機放棄考卷排除清單（`quiz:abandoned-papers:v1`），放棄模擬考時同步清除相符的 `quiz:last-paper:v1` 並排除 `pickContinuePaper` 的「上次做到」；登出／刪除資料一併清除（R6-10）
- `src/components/notebook/NotebookList.tsx`、`src/components/quiz/ChapterQuizRunner.tsx`：錯題管理原地重做與錯題／今日複習答對移出錯題時顯示輕量 toast「答對了，這題已移出錯題」（R3 P1）；「不確定」按鈕點擊熱區補齊至 ≥ 44×44px（R6-05）
- `src/app/(site)/quiz/page.tsx`：「錯題重做」卡引入 `describeDueBreakdown`，有到期複習或不確定但答對題時明確列出組成，與錯題管理頁口徑一致（R6-08）
- `src/components/ui/primitives.tsx`：`OptionRow` 移除 `dimmed` 的整列 `opacity-60` 改以文字色淡化，並依選項狀態設定「原卷 X」對比色，確保淺／深色皆達 WCAG AA ≥ 4.5:1（R6-04）；`IconButton` 改為 `size-(--tap)`（44×44px）（R6-05）
- `src/components/report/ReportButton.tsx`、`src/components/favorites/FavoriteButton.tsx`、`src/components/reading/ChapterPicker.tsx`、`src/components/mock-exam/QuestionView.tsx`：旗子回報鈕、星號收藏鈕、提示條關閉 `X`、模擬考字體「放大／還原／縮小」點擊熱區皆補齊至 ≥ 44×44px，不破壞視覺比例（R6-05）
- `src/components/home/HomeDashboardView.tsx`：移除 `HomeDashboardView` 與 `HomeLoggedInSkeleton` 的 `order-*` class，讓「今天做這些」與「我的目標」的 DOM 順序與所有斷點視覺順序完全一致（R6-12）
- `src/components/quiz/QuestionCard.tsx`、`src/components/chain/ChainLink.tsx`：`role="radiogroup"` 支援鍵盤 `ArrowDown`／`ArrowUp` 切換選項焦點，保留既有 Tab 與 `1-4`/`A-D` 快捷鍵（R6-18）
- `docs/網站/作答/國考模擬.md`、`docs/網站/作答/刷題設定.md`、`docs/網站/複習/錯題管理.md`、`docs/網站/UI/設計規範.md`：同步更新對應功能與版面規格說明
- `docs/specs/checklist.md`：更新第 3 包狀態行（待審）

## 2. 驗收逐項結果

| 項目 | 驗收方式與結果 | 對應截圖 |
| --- | --- | --- |
| **R6-02** 模擬考成績頁深色模式 | `shot.mjs` 實測：`phase === "result"` 掛載 `[data-ui="apple"]`（`bg: rgb(16, 18, 23)`）；作答中 `phase === "exam"` 即使深色偏好亦無 `[data-ui="apple"]`，維持仿真考場淺色 | `r6-mock-result-1440-dark.png`、`r6-mock-result-500-dark.png`、`r6-mock-exam-1440-darkpref.png` |
| **R6-09** 切換篩選收起詳情 | `shot.mjs` 實測：展開第 1 題後 `openBefore: true`，點「錯題」膠囊後 `openAfter: false` | `r6-mock-result-1440-light.png` |
| **R6-10** 放棄本次排除上次做到 | 放棄模擬考呼叫 `markAbandonedPaper`，清除相符 `quiz:last-paper:v1` 並由 `pickContinuePaper` 排除該卷 `recent_incomplete`；重考交卷或單卷練習自動恢復 | 程式碼與 `test-archived-plan.ts` 驗證 |
| **R5-03** 成績頁展開附詳解 | `shot.mjs` 實測：點開第 1 題呈現「詳解（詳解中的字母以原卷為準）」與四段詳解（考點／正解原因／其他選項為何錯／延伸提醒）；無詳解顯示「本題目前暫無詳解」 | `r6-mock-result-1440-dark.png`、`r6-mock-result-1440-light.png` |
| **R5-05** 0 錯題文案＋60 分及格線 | `shot.mjs` 實測（答錯 0 題、70 分）：`hasPassBadge: true`（「達及格線（60 分及格）」）、`hasWrongMsg: false`（不顯示「答錯的題目已收進錯題管理」） | `r6-mock-result-1440-dark.png`、`r6-mock-result-500-dark.png` |
| **R3 P1** 錯題答對移出 toast | 錯題管理 `NotebookList` 與錯題／今日複習 `ChapterQuizRunner` 答對移出時觸發 `toast("答對了，這題已移出錯題")` | `test-w1-error-marking.ts` 9/9 通過 |
| **R6-08** 刷題頁到期口徑對齊 | `/quiz` 錯題重做卡改用 `describeDueBreakdown`，同時顯示到期錯題／不確定但答對／到期複習組成，與 `/mistakes` 完全一致 | `tsc` + 程式碼核對 |
| **R6-04** 「原卷 X」淺深對比 ≥ 4.5:1 | `shot.mjs` 實算：淺色 `dimmed` **11.35:1**、`correct` **8.21:1**；深色 `dimmed` **11.94:1**、`incorrect` **12.41:1**、`missed` **11.70:1**（皆遠超 4.5:1） | `r6-quiz-1440-light.png`、`r6-quiz-1440-dark.png` |
| **R6-05** 小按鈕熱區 ≥ 44×44px | `shot.mjs` 實測 `getBoundingClientRect()`：回報旗子 `44×44`、收藏星號 `44×44`、提示關閉 X `44×44`、不確定 `89×44`、模擬考放棄 `130×44`、放大／還原／縮小各 `44×44` | `r6-quiz-1440-light.png`、`r6-mock-exam-1440-darkpref.png` |
| **R6-12** 首頁 DOM 與視覺順序對齊 | `shot.mjs` 實測：1440px `今天做這些 (x:302,y:96)` → `我的目標 (x:955,y:96)`；500px `今天做這些 (y:100)` → `我的目標 (y:369)`，DOM 與視覺完全一致 | `r6-home-1440-light.png`、`r6-home-1440-dark.png`、`r6-home-500-dark.png` |
| **R6-18** 選項組方向鍵切換焦點 | `shot.mjs` 實測：`ArrowDown` 與 `ArrowUp` 分別通過（`arrowDownOk: true`、`arrowUpOk: true`），保留 Tab 與 `1-4`/`A-D` 快捷鍵 | `r6-quiz-1440-light.png` |

### 關聯測試結果

- `npx tsx scripts/test-quiz-utils.ts`：18/18 通過
- `npx tsx scripts/test-mock-exam-guest.ts`：15/15 通過
- `node --experimental-strip-types scripts/test-mock-exam-ut1.ts`：5/5 通過
- `node --experimental-strip-types scripts/test-w1-error-marking.ts`：9/9 通過
- `node --experimental-strip-types scripts/test-archived-plan.ts`：1/1 通過

## 3. Lint、型別與 UI 檢查

- `npx next typegen && npx tsc --noEmit`：0 errors
- `npx eslint`（全部修改之 `.ts`／`.tsx` 檔）：0 errors、0 warnings
- `node scripts/check-ui.mjs`：全部 0 新增，深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 64 處呼叫，0 新增查詢，內容表 0 處）

## 4. 3,000 人時的讀寫量

- 本包未新增任何 Supabase 或 D1 讀寫查詢（新增讀寫量：**0 次**）。
- 模擬考詳解取自既有的靜態題庫 JSON（`public/content-data/papers/*.json`）；放棄模擬考排除「上次做到」存於瀏覽器 `localStorage`（`quiz:abandoned-papers:v1`）。

## 5. 跟規格不同的地方與原因

- 無偏離規格。其中 `applyMockQuestionEdit` 在疊加詳解欄位時，保持與既有關鍵測試 `test-mock-exam-guest.ts` 一致：僅在題幹／選項／答案變更時標記 `preview_edit = true`，避免單純修訂詳解導致正常模擬考誤入預覽模式無法入帳。

## 6. 需要 Opus 或使用者決定的事

- 無。

## 7. `docs-sync-check` 與已更新的說明頁

- `node scripts/docs-sync-check.mjs`：已核對全部變更對應之說明頁（既有的 `docs/知識庫/c2-*.md` 14 筆缺少對應程式屬既有狀態，未動）。
- 已更新說明頁：
  - `docs/網站/作答/國考模擬.md`
  - `docs/網站/作答/刷題設定.md`
  - `docs/網站/複習/錯題管理.md`
  - `docs/網站/UI/設計規範.md`

## 審查

- **自審**（2026-12-14 B 製作；本包不碰資料庫 schema、登入權限或帳號資料寫入，依 `agent-workflow.md` 第八節第 4 點進行自審，待 A 抽查合併）：
  - R6-02／R6-09／R6-10／R5-03／R5-05：通過（已以 500／1440 淺深色截圖與實測驗證）
  - R3 P1／R6-08：通過
  - R6-04／R6-05／R6-12／R6-18：通過（已實測對比度 ≥ 8.21:1、熱區全數 ≥ 44×44px、首頁 DOM 與視覺順序對齊、方向鍵上下切換焦點）
- **A 抽查覆核**（2026-12-14）：已抽查模擬考成績頁深色＋詳解＋及格線、考場維持淺色與作答卡高對比「原卷 X」截圖及改動清單，**通過並合併 `main`（`8e1c4a2a`）**。
