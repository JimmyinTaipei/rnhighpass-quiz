# 14b 回報：科目頁精簡、整體作答進度顯示開關（含預設規則）、搜尋頁細選搜尋欄位

- **日期**：2026-12-07
- **分支**：`r3-fix-14b`（從 `r3-fix-14a` `cca5a11` 開出）
- **Worktree**：`../rnhighpass-quiz-d`（port 3200）

## 1. 改了哪些檔

- `src/app/(site)/subjects/page.tsx`：移除章數統計計算，改僅傳遞各科主章題總數 `questionTotals` 給 `SubjectGrid`（供開啟進度顯示時繪製進度條）
- `src/components/subjects/SubjectGrid.tsx`：移除每張科目卡片的「XX 章・XXX 題」文字與頁首主章題數註記；保留 `<ProgressMeter />` 並調整卡片與「刷題」按鈕對齊
- `src/lib/overall-progress.ts`：新增純函式模組，定義 `OverallProgressPreference`（`auto`／`show`／`hide`，預設 `auto`）、`normalizeOverallProgress()` 與 `resolveShowOverallProgress()` 預設規則
- `src/lib/preferences.ts`：於 `Preferences` 與 `DEFAULT_PREFERENCES` 新增 `overallProgress`（預設 `"auto"`），並於讀寫時正規化
- `src/components/viewer/ViewerProvider.tsx`：`Viewer` 型別新增 `hasAnyPlan: boolean`（預設 `false`）
- `src/app/(site)/api/me/route.ts`：直接複用既有 `getUserPlans()` 回傳結果計算 `hasAnyPlan`（國考進行中／已封存或學校期中期末進行中／已結束任一存在即為 `true`），0 新增 Supabase 查詢
- `src/lib/use-overall-progress.ts`：新增 `useShowOverallProgress()` hook，結合 `usePreferences()`、`useViewer()` 與未登入本機 `guest-plan`（含封存國考與學校目標）計算是否顯示整體作答進度
- `src/components/settings/OverallProgressSetting.tsx`：新增設定頁三段分段控制（「跟隨預設／永遠顯示／永遠隱藏」）
- `src/app/(site)/settings/page.tsx`：於設定頁加入「學習進度」區塊並掛載 `<OverallProgressSetting />`，說明預設規則
- `src/lib/quiz-index.ts`：`useAnswerProgress(enabled = true)` 支援停用參數，未開啟進度顯示時不發起 `listAnswerStatus()` 與 `/quiz-index.json` 抓取
- `src/components/subjects/ProgressMeter.tsx`：套用 `useShowOverallProgress()`，涵蓋 `/subjects` 科目卡片、`/subjects/[subjectId]` 科目總覽與各章節卡片進度條
- `src/components/exams/ExamsGridView.tsx`：套用 `useShowOverallProgress()` 控制 `/exams` 歷年考題方格的完成度顯示
- `src/lib/local-search/match.ts`：新增 `QuestionSearchField`（`stem`／`options`／`explain`）與 `KnowledgeSearchField`（`title`／`alias`／`body`），更新 `matchQuestion()` 與 `matchKnowledge()` 支援細選欄位比對
- `src/lib/local-search/protocol.ts`、`src/lib/local-search/client.ts`、`src/lib/local-search/search.worker.ts`：擴充 Web Worker 查詢協議傳遞 `questionFields` 與 `knowledgeFields`（知識庫表格仍歸類於「表格」頁籤，不受知識庫欄位勾選影響）
- `src/lib/search.ts`、`src/app/(site)/search/page.tsx`：支援網址 query 參數 `qf`、`kf` 的正規化序列化與還原（全選時自動省略、選科目時省略 `kf`）
- `src/components/search/SearchApp.tsx`：於「更多篩選」內加入考古題（題幹、選項、詳解）與知識庫（篇名、別名、內文）勾選欄位，取消最後一項時保留至少一項並顯示提示，切換即時更新結果與命中數
- `scripts/lib/overall-progress.test.mjs`：新增 6 項整體作答進度偏好與預設規則單元測試
- `scripts/lib/search.test.mjs`：補寫 3 項搜尋欄位過濾與網址參數序列化／解析單元測試
- `scripts/test-spaced-review.ts`：同步更新 14a 側欄「我的」群組預期項目（移除 `/report`、`/privacy` 並驗證 `sectionOf` 仍屬 `me`）

### 全站整體作答進度顯示處盤點

| 頁面／元件 | 進度顯示內容 | 是否受「整體作答進度顯示」控制 |
|---|---|---|
| `/subjects`（`SubjectGrid` → `ProgressMeter`） | 各科目卡片「已做 XX%」進度條 | ✅ 已套用 |
| `/subjects/[subjectId]`（`ChapterGrid` → `ProgressMeter`） | 頁首整科進度條＋各章節卡片「已做 N／M 題、正確率 XX%」 | ✅ 已套用 |
| `/exams`（`ExamsGridView` → `PaperGrid`） | 歷年考卷方格內個人完成比例 | ✅ 已套用 |
| `/plan`、`HomePlanCard` | 國考／期中期末目標本身之目標進度 | 維持顯示（屬目標專屬進度，且僅有目標時出現） |
| `/stats`（統計頁） | 使用者主動進入查看的統計與各章涵蓋率 | 維持顯示（頁面核心功能） |

## 2. 驗收逐項結果

- **單元測試全數通過**：
  - `node --test scripts/lib/*.test.mjs`：**49 / 49 通過**（含新增 `overall-progress.test.mjs` 6 項與 `search.test.mjs` 10 項）
  - 既有全部 `scripts/test-*.ts`（10 支，含 `test-spaced-review.ts`、`test-mock-exam-guest.ts`、`test-answer-outbox.ts`、`test-quiz-utils.ts` 等）：**全數通過**
- **Headless Chrome 實測（port 3200，`node scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports`）**：
  - **科目頁拿掉「XX 章 · XXX 題」＋`auto` 無目標預設隱藏**：`/subjects?demo-progress=1`（清 `localStorage`）確認 `hasChapterCountText: false`、`progressBars: 0`；截圖見 [14b-subjects-default-1440-light.png](14b-subjects-default-1440-light.png)
  - **`show` 永遠顯示**：設定 `overallProgress: "show"` 後 `/subjects?demo-progress=1` 顯示全部 11 科進度條（`progressBars: 11`），仍無「XX 章 · XXX 題」；截圖見 [14b-subjects-show-progress-1440-light.png](14b-subjects-show-progress-1440-light.png)
  - **`auto` 已有目標自動顯示**：寫入 `guest-plan:v1` 後以 `overallProgress: "auto"` 開啟 `/subjects?demo-progress=1`，確認自動顯示全部 11 科進度條（`progressBars: 11`）；截圖見 [14b-subjects-auto-with-plan-1440-light.png](14b-subjects-auto-with-plan-1440-light.png)
  - **設定頁三段開關**：`/settings` 顯示「學習進度」→「整體作答進度顯示（跟隨預設／永遠顯示／永遠隱藏）」；截圖見 [14b-settings-progress-1440-light.png](14b-settings-progress-1440-light.png)
  - **搜尋頁細選欄位即時過濾**：搜尋「胰島素」全選欄位時命中 `全部 292（知識庫 57、考古題 170、表格 65）`；切換為僅勾選考古題「題幹」與知識庫「篇名」（`qf=stem&kf=title`）後，「更多篩選」顯示 `已設定`，即時降為 `全部 99（知識庫 4、考古題 30、表格 65）`；截圖見 [14b-search-fields-all-1440-light.png](14b-search-fields-all-1440-light.png)、[14b-search-fields-filtered-1440-light.png](14b-search-fields-filtered-1440-light.png)
  - **Console / Runtime 例外**：`consoleErrors: []`、`exceptions: []`

## 3. 靜態檢查結果

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs` `normalizeCell`）
- `npx tsc --noEmit`：0 errors
- `node scripts/check-ui.mjs`：通過（全項目未增加；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（0 新增查詢）

## 4. 3,000 人時的讀寫量

- **0 新增 Supabase 讀寫（且實際略減）**：
  - `hasAnyPlan` 直接複用 `/api/me` 既有的 `getUserPlans()` 結果計算，不增加任何資料庫查詢。
  - 整體作答進度隱藏時（`hide` 或 `auto` 且未建立目標），`useAnswerProgress(false)` 不呼叫 `listAnswerStatus()` 也不抓 `/quiz-index.json`，反而減少未設目標使用者的進度讀取量。
  - 搜尋頁欄位過濾完全在前端 Web Worker 執行，0 後端與資料庫成本。

## 5. 跟規格不同的地方與原因

- 除 `/subjects` 與 `/subjects/[subjectId]`（`ProgressMeter`）外，一併將 `/exams` 歷年考題方格的完成比例納入「整體作答進度顯示」開關控制，確保全站瀏覽型頁面的進度顯示行為一致；`/plan`（目標專屬進度）與 `/stats`（統計專頁）維持原樣。
- 同步更新既有 `scripts/test-spaced-review.ts` 裡對 14a 側欄「我的」群組項目的舊斷言，確保全站測試套件 100% 通過。

## 6. 需要 Opus 或使用者決定的事

- 無阻擋事項；若未來希望 `/exams` 歷年考題方格的完成比例獨立於「整體作答進度顯示」開關之外，可於 `ExamsGridView.tsx` 移除 `showOverallProgress` 條件。
