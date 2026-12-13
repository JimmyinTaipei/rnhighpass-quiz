# 回報：UT-2（D1 其餘、D3、D5 與七項刷題／複習改善）

- 分支：`neon-ut-2`（從 `neon-ut-1` 開出）
- 規格：[duet-ut-2026-12-13.md](../duet-ut-2026-12-13.md) 第一節 D1（整卷與一般刷題）／D3／D5、第二節 UT-2 七項

## 重現與根因

1. **R2-02 關知識面板誤觸離開確認（P1，UT-2 #1）**：`ChapterQuizRunner.tsx` 掛載時推入 `{ ...history.state, quizGuard: true }`；從作答頁點進 `/k/<slug>` 知識面板時，Next.js 再推一筆 `/k/...` 歷史項目。關閉面板呼叫 `router.back()` 退回到 `quizGuard` 那一筆時，`popstate` 監聽器未檢查 `e.state?.quizGuard`，直接把關閉面板當成離開作答頁而跳出「要離開這次練習嗎？」。
2. **D1 一般刷題與整卷選項順序**：`DEFAULT_PREFERENCES.shuffleOptions` 與 `QuestionCard` 預設為 `true`；且 `QuestionCard.tsx` 揭曉後把選項字母改回原卷字母（`revealed ? key : OPTION_KEYS[position]`）、`ChapterQuizRunner.tsx` 立即對答的 `AnswerSheet` 與 `WrongQuestionList.tsx` 也直接顯示原卷字母，導致送出後認不得自己選的選項；整卷一般作答（`/quiz/paper/[paper]/[group]?all=1`）亦未強制維持原卷順序。
3. **D3 錯題移出回饋與不確定連結（R2-06、R3 P1）**：結果頁未統計本輪原屬目前錯題且已確認寫入移出的題數；答對並標記「不確定」後僅顯示提示文字，未附「查看不確定但答對」連結。
4. **R3 P1 統計「正確率最低的 6 章」（UT-2 #2）**：`ChapterAccuracyList.tsx` 將未作答章節以 `accuracy ?? 101` 混進排序並強制 `.slice(0, 6)`，導致已作答未滿 6 章時用 0 題空章補滿。
5. **R2-08 刷題設定底部固定列與載入按鈕（UT-2 #3）**：`PracticeSetup.tsx` 在 `<lg` 使用 `sticky` 半透明底部列，瀏覽章節清單時浮蓋在章節勾選框上；靜態索引或個人作答狀態載入中時 `willPick` 為 `0`，按鈕誤顯示「開始（0 題）」。
6. **R1-08 未登入點收藏取消後面板跳回頁首（UT-2 #4）**：`FavoriteButton.tsx` 以條件掛載卸除 `<Dialog>`，且在已捲動的 `KnowledgePanel` 中開啟／關閉原生 `<dialog>` 時，`document.activeElement` 常停在面板外框或重設 `[data-panel-scroll].scrollTop`。
7. **R3 P3 國考目標提示、刪除框名稱與浮動返回鈕（UT-2 #6）**：`NationalPlanForm.tsx` 建立／更新成功後未發 `toast`；`PlanDashboardView.tsx` 與 `ArchivedPlansSection.tsx` 刪除國考目標對話框未寫出目標名稱；`TitleBack.tsx` 將浮動返回鈕設在 `slot.left`（內容欄內緣），捲動時蓋住卡片與標題。
8. **R1-02 `/diseases` 手機版直接轉跳（UT-2 #7）**：`src/app/(site)/diseases/page.tsx` 無條件 `redirect` 到題數最多的第一個疾病，手機端無法先看疾病清單。
9. **D5 介面用詞不一致**：章節頁「開始測驗」、考點總覽「練這節」、刷題設定「開始（N 題）」、首頁弱點「去練習」、空狀態「去做題」、歷年考題頁「歷年考題瀏覽／歷屆試題」、整章題數「主章」與跨來源「標籤／相關 N 題」用語不統一。

## 1. 改了哪些檔

- **返回攔截與捲動保留（UT-2 #1、#4）**：
  - `src/components/quiz/ChapterQuizRunner.tsx`：`onPop` 遇到 `e.state?.quizGuard` 或路徑仍在 `/k/` 時直接略過，不觸發離開確認（下一次真正按返回才詢問）；開啟任何 `dialog[open]` 或知識面板時停用作答快捷鍵穿透。
  - `src/components/learn/KnowledgePanel.tsx`：`usePanelBasics` 記住開啟前焦點並於關閉時以 `{ preventScroll: true }` 還原。
  - `src/components/ui/overlays.tsx`：`useNativeDialog` 開啟前快照視窗與 `[data-panel-scroll]`／可捲動父層位置，關閉並還原焦點後同步及下一幀還原捲動位置。
  - `src/components/favorites/FavoriteButton.tsx`：改以 `<Dialog open={loginOpen}>` 常駐控制，並於開啟前先將焦點穩定放在星號按鈕本身（`preventScroll: true`）。
- **D1 其餘（預設原序、整卷原序、亂序維持畫面字母＋原卷標示＋詳解提示）**：
  - `src/lib/preferences.ts`：`DEFAULT_PREFERENCES.shuffleOptions` 改為 `false`（合併讀取時保留既有 `prefs:v1` 設定）。
  - `src/lib/quiz-utils.ts`：新增純函式 `selectWeakestChapters`、`computeRemovedMistakeCount`，並共用 UT-1 的 `isOptionOrderShuffled`、`toDisplayOptionLetter`、`formatDisplayCorrectAnswer`。
  - `src/components/quiz/QuestionCard.tsx`、`src/components/ui/primitives.tsx`：預設 `shuffleOptions = false`；支援外部傳入 `optionOrder` 搭配 `revealAnswer`；揭曉前後一律維持畫面字母 `A–D`，亂序揭曉另標「原卷 X」、換算正解標題並於詳解前顯示「詳解中的字母以原卷為準」（不取代詳解原文）；掃描圖固定選項維持單套字母。
  - `src/components/quiz/WrongQuestionList.tsx`：收合列與展開題卡皆沿用該輪 `optionOrder`，維持畫面字母並標註「原卷 X」。
  - `src/components/quiz/ChapterQuizRunner.tsx`、`src/app/(site)/quiz/paper/[paper]/[group]/page.tsx`：新增 `forceOriginalOptionOrder`（整卷一般作答固定原卷順序、不回寫偏好，設定面板顯示唯讀「原卷順序」）；作答中與結果頁題號格、下方答錯提示與首次作答說明一律對齊畫面字母。
- **D3（錯題移出回饋與不確定連結）**：
  - `src/components/quiz/ChapterQuizRunner.tsx`：新增 `priorMistakeIds` prop；結果頁於 `canSave` 且 `removedMistakeCount > 0` 時顯示「已移出錯題 N 題」與「查看錯題管理」（僅計入原屬目前錯題、答對且伺服器確認 `status === "saved"` 之不重複題目）；立即對答且答對並標記「不確定」時加「查看不確定但答對」（`/mistakes?tab=unsure`），揭曉前不顯示。
  - `src/lib/notebook-data.ts`、`src/app/(site)/quiz/review/page.tsx`、`src/app/(site)/chapters/[chapterId]/quiz/page.tsx`、`src/app/(site)/quiz/[subjectId]/run/page.tsx`：沿用既有 `states` 傳入 `priorMistakeIds`（0 新增 Supabase 查詢）。
- **七項改善其餘（UT-2 #2、#3、#6、#7）**：
  - `src/components/dashboard/ChapterAccuracyList.tsx`：改用 `selectWeakestChapters` 排除 0 題章節，按正確率由低到高排列、未滿 6 章不補空章。
  - `src/components/quiz/PracticeSetup.tsx`：新增 `isCalculating` 載入中顯示「計算中…」並停用；窄螢幕將摘要與「開始刷題（N 題）」收進正常文流卡片，移除會蓋住章節勾選框的底部固定列。
  - `src/components/plan/NationalPlanForm.tsx`：建立／更新國考目標成功後以 `useToast` 提示「已建立國考目標」／「已更新國考目標」。
  - `src/components/plan/PlanDashboardView.tsx`、`src/components/plan/ArchivedPlansSection.tsx`：國考目標刪除確認框明確寫出「會刪除『{目標名稱}』這個國考目標」。
  - `src/components/shell/TitleBack.tsx`：量測側欄右緣與 `<main>` 內容左緣的留白寬度，僅在留白足夠（≥ 108px）時將浮動返回鈕放進左側空白區，不再蓋住內容。
  - `src/app/(site)/diseases/page.tsx`、`src/components/reading/DiseaseSidebar.tsx`：移除 `/diseases` 強制轉跳；匯出 `DiseaseListBody` 供 `/diseases` 手機版直接顯示完整可篩選疾病清單，桌機右側顯示常見疾病總覽。
- **D5 用詞統一（僅改介面與說明，未更動題幹、詳解或資料鍵）**：
  - `src/components/reading/ChapterActions.tsx`（「刷本章」）、`src/components/reading/ChapterMap.tsx`（「刷本節」）、`src/components/home/HomeTodayCard.tsx`（「刷本章」、「歷年考題」）、`src/app/(site)/mistakes/page.tsx`／`src/app/(site)/favorites/page.tsx`／`src/components/notebook/NotebookList.tsx`／`src/components/notebook/FavoritesQuestionSection.tsx`（「去刷題」）、`src/lib/nav-items.ts`／`src/app/(site)/exams/page.tsx`／`src/app/(site)/exams/[paper]/[group]/page.tsx`／`src/components/exams/ExamsGridView.tsx`／`src/components/mock-exam/ResultView.tsx`／`src/app/(exam)/mock-exam/(browse)/select/page.tsx`（「歷年考題」）、`src/lib/question-sets.ts`／`src/components/subjects/ChapterGrid.tsx`／`src/components/reading/ChapterTrendBar.tsx`／`src/components/learn/ExamPresenceHeader.tsx`（「本章題目」、「相關考題」、「刷本篇相關考題」）。
- **測試與文件同步**：
  - `scripts/test-ut2.ts`（新增）
  - 同步更新 `docs/網站/作答/刷題設定.md`、`docs/網站/作答/立即對答與交卷後對答.md`、`docs/網站/作答/離開與存檔.md`、`docs/網站/複習/錯題管理.md`、`docs/網站/複習/做題統計.md`。

## 2. 驗收逐項結果

- 單元測試與 UT-0／UT-1 回歸：
  - `node --experimental-strip-types scripts/test-ut2.ts` → `ALL UT-2 TESTS PASSED`（5/5：D1 預設原序與偏好保留、D1 單選／複選／更正／送分／掃描圖換算、D3 混合新題／手滑／未答／不確定答對／離線待同步／去重、UT-2 #2 排除 0 題且不補空章、D5 題數口徑用詞）
  - `node --experimental-strip-types scripts/test-quiz-resume.ts` → `全部通過：10 項`（UT-0 回歸通過）
  - `node --experimental-strip-types scripts/test-mock-exam-ut1.ts` → `全部通過：5 項`（UT-1 回歸通過）
  - `node --experimental-strip-types scripts/test-quiz-utils.ts` → `全部通過：18 項測試`（9,210 題全題庫一致性 0 誤差）
- 無頭 Chrome 實機互動驗收與截圖（`scripts/shot.mjs --base http://localhost:3400 --out docs/specs/reports`，0 console errors、0 exceptions）：
  - **1440／1024／390 寬作答頁整合驗收**（`/dev/quiz?chapter=411&demo-login=1&notes=1`）：
    - D1 亂序揭曉後畫面字母維持 `ABCD`，同時顯示「原卷 X」與「詳解中的字母以原卷為準」；
    - 切換筆記不觸發離開確認；
    - 開啟並關閉 `/k/...` 知識面板後不觸發離開確認、題幹與選項字母不變、焦點正確還原；下一次真正執行 `history.back()` 才彈出「要離開這次練習嗎？」；
    - UT-0 回歸確認 `quiz:resume:v2:*` 已寫入本機暫存；
    - 截圖：`ut2-quiz-d1-1440.png`、`ut2-quiz-d1-1024.png`、`ut2-quiz-d1-390.png`。
  - **UT-2 #4 未登入知識面板收藏取消不跳頁首**：`/chapters/411` 開知識面板捲至 `scrollTop = 420`，點收藏星號再按「取消」後捲動位置不跳回頁首（`ut2-panel-fav-scroll-1440.png`）。
  - **UT-2 #3 刷題設定**：`/dev/practice` 預設「原始順序」、按鈕顯示「開始刷題（50 題）」；390 寬無浮動底部列遮擋章節勾選框（`ut2-practice-1440.png`、`ut2-practice-390.png`）。
  - **UT-2 #7 疾病索引**：`/diseases` 於 390 與 1440 寬皆停留於 `/diseases` 不強制轉跳，390 寬直接呈現搜尋框與疾病清單（`ut2-diseases-1440.png`、`ut2-diseases-390.png`）。
  - **D5 用詞與 UT-2 #2 統計**：`/chapters/411` 呈現「刷本章」「刷本節」「只算本章題目」「相關考題」（`ut2-chapter-d5-1440.png`、`ut2-chapter-d5-390.png`）；`/dev/stats` 呈現「正確率最低的 6 章」與「本章題目」（`ut2-stats-1440.png`）。
  - **UT-2 #6 國考目標刪除與浮動返回鈕**：`/plan?demo-plan=active` 捲動時浮動返回鈕不蓋住主內容（`overlap: false`），刪除確認框明確寫出「會刪除『護理師國考』這個國考目標」（`ut2-plan-delete-1440.png`）。
- 靜態檢查與護欄：
  - `npx tsc --noEmit` → 0 errors
  - `pnpm lint` → 0 errors（1 個既有的 `scripts/table-merge.mjs` warning）
  - `node scripts/check-ui.mjs` → `沒有增加`；深色模式兩組宣告一致
  - `node scripts/supabase-usage-audit.mjs --strict` → 通過（總計 64 處、內容表 0、個人資料 42、管理 22，較改前新增 0 處查詢）

## 3. 3,000 人用量估算

- **新增 Supabase 查詢／寫入**：**0**。
  - `priorMistakeIds` 均由既有伺服器端已載入之 `answerData.states`／`NotebookIndex` 衍生，未新增任何查詢或 RPC；
  - D1 選項排序、D5 用詞、統計排序、刷題設定排版與返回攔截均屬純前端／靜態資料呈現，3,000 人同時使用新增資料庫讀寫量為 **0**；
  - 點擊「查看錯題管理」「查看不確定但答對」等連結的目的頁照常依既有登入頁載入。

## 4. 未驗項與說明

- 未於正式 Supabase 登入態實測真實 `record_answer_events` 寫入成功／離線斷網補送後的「已移出錯題 N 題」畫面與 `NationalPlanForm` 真實提交後的 `toast`（依環境規範不改正式 Supabase）；對應邏輯已由 `scripts/test-ut2.ts` 覆蓋（混合新題、手滑、未答、不確定但答對、離線 `queued`／`saving`／`failed`／`discarded` 與去重）。
- 依指示未更動筆記權限開關（`src/lib/notes/permissions.ts` 零異動），未跑 `next build`、未部署。
