# `fix-mobile-3` 製作回報（Muse 三輪真機與手機寬度問題收尾）

- 日期：2026-12-14
- 製作者：Antigravity Neon medium（B 製作）
- 分支：`fix-mobile-3`（自 `main` 開出，worktree `../rnhighpass-quiz-c`）
- 範圍：Muse #10～#14 手機真機視覺、深色模式、防 CLS 與細節清理（不改資料庫、不改公開開關、不改電腦版 864px 標準寬度與收藏本 5 排膠囊）

## 1. 改了哪些檔

- `src/components/search/SearchBox.tsx`：知識庫搜尋框 placeholder 由「搜尋知識庫：疾病、藥物、檢驗…」縮短為「搜尋疾病、藥物、檢驗…」，避免 390px 手機截斷尾字（Muse #10）
- `src/components/search/SearchApp.tsx`：科目橫捲列加上左右緣 `from-page` 漸層捲動提示（依 `scroll` 與 `ResizeObserver` 動態顯示，Muse #10）；搜尋空狀態與單一分類空結果皆補「清除條件」按鈕；梯次從／到反轉自動對齊時補上輕量提示（Muse #14）
- `src/components/shell/MobileTabBar.tsx`：移除半透明 `bg-card/85` 與 `backdrop-blur-xl`，改為實底不透明 `bg-card`＋`border-line`，消除深色真機底欄文字透出疊影（Muse #11）
- `src/components/quiz/ChapterQuizRunner.tsx`：作答底欄改為實底不透明（手機 `bg-card`、桌機 `bg-page`，移除半透明與模糊，Muse #11）；練習結果頁左上角返回鈕加 `hidden md:block`，手機統一由 `MobileTopBar` 提供單一返回鈕（Muse #12）
- `src/app/(site)/layout.tsx`：手機主內容區底部安全間距由 `3.5rem` 增為 `4.5rem + env(safe-area-inset-bottom)`，避免頁面底端內容貼緊或被底欄遮擋（Muse #11）
- `src/components/home/HomeDashboardView.tsx`：首頁手機外框底部安全距調整為 `calc(var(--hb-wave-h) + 4rem + env(safe-area-inset-bottom))`，確保頁尾「隱私說明 · 更新紀錄」完整露出不被底欄半遮（Muse #11）
- `src/app/(site)/stats/page.tsx`：移除做題統計頁 `PageHeader` 的 `max-md:sr-only` 以於手機補上主標題；`< lg` 視口底部改為 `pb-24` 避免右下角浮動「目錄」鈕遮住底部圖表或清單（Muse #12）
- `src/components/reading/ChapterActions.tsx`：「含跨章收錄」勾選框容器由 `min-h-9` 改為 `min-h-(--tap)`，確保觸控熱區 ≥ 44px（Muse #12）
- `src/components/subjects/ProgressMeter.tsx`：新增 `reserveSpace` 選項，於科目卡片預留固定 `h-5` 高度（載入中顯示骨架），避免 1 秒後進度條載入突然撐開跳動（Muse #13 前半）
- `src/components/subjects/SubjectGrid.tsx`：傳入 `reserveSpace` 給科目卡片的 `ProgressMeter`（Muse #13 前半）
- `src/components/quiz/PracticeSetup.tsx`：抽離共用 `PracticeSetupSkeleton` 於 `!isClient` 與 `!index || !inRange` 同步顯示，避免骨架與內容不同步切換（Muse #13 前半）；自訂題數超過 999 自動截斷時補輕量提示；「還原預設條件」後收合「考試範圍／做題狀態」折疊區並保持捲動位置（Muse #14）
- `src/components/reading/SittingControls.tsx`：起訖梯次反轉自動對齊時，於下方顯示輕量狀態提示（Muse #14）
- `src/lib/disease-tag-index.ts`：於 `loadDiseaseTags()` 加入防禦性去重（已實測 `public/content-data/disease-tags.json` 1,155 筆目前 0 筆重複，Muse #14）
- `src/components/reading/DiseaseSidebar.tsx`：修正 `pathname` 解析切掉 `/quiz` 子路徑，避免子頁產生異常重複列（Muse #14）
- `src/components/mock-exam/MockExamThemeShell.tsx`：新增輕量外框元件，讓模擬考選單頁（`/mock-exam`、`/mock-exam/select`）套用 `data-ui="apple"` 跟隨系統／站內深色模式，作答頁（`/mock-exam/[paper]/[group]`）維持仿真考場淺色介面（Muse #14）
- `src/app/(exam)/mock-exam/layout.tsx`：改以 `MockExamThemeShell` 包覆模擬考外框（Muse #14）
- `src/components/mock-exam/HomeLink.tsx`：模擬考作答頁返回鈕固定導向 `/mock-exam/select`（選單頁固定回首頁），不再呼叫 `window.history.back()` 以免依瀏覽歷史跳回收藏本等無關頁（Muse #14）
- `src/components/mock-exam/MockExamSession.tsx`：精簡頂部資訊列，進度（科目／已答／未答／註記）與剩餘時間統一由上方黏性列單一顯示，移除頁首重複欄位與未使用的 `Stat` 函式（Muse #14）

## 2. 驗收逐項結果

| 項目 | 驗證方式與結果 | 截圖 |
|---|---|---|
| Muse #10 搜尋科目橫捲右緣漸層提示 | 390px 淺深色 `/search` 右緣清楚顯示漸層淡出提示；1440px 寬版全列可完整容納時自動隱藏 | `fm3-390-search-light.png`、`fm3-390-search-dark.png`、`fm3-1440-search-light.png` |
| Muse #10 知識庫搜尋 placeholder | 390px `/learn` 完整顯示「搜尋疾病、藥物、檢驗…」無截斷尾字 | `fm3-390-learn-light.png` |
| Muse #11 底欄實底不透明＋首頁安全底距 | 390px 淺深色首頁捲至最底，底欄實底完全不透字；「隱私說明 · 更新紀錄」完整浮於海浪與底欄上方 | `fm3-390-home-light.png`、`fm3-390-home-dark.png`、`fm3-820-home-dark.png` |
| Muse #12 統計頁主標題／底部安全距、結果頁單一返回鈕、勾選框熱區 | `stats/page.tsx` 移除 `max-md:sr-only` 並設 `pb-24 lg:pb-8`；`ChapterQuizRunner` 結果頁內層返回鈕改 `hidden md:block`；`ChapterActions` 勾選列改 `min-h-(--tap)`（44px／觸控 48px） | 程式審核通過 |
| Muse #13 科目卡預留高度防 CLS、篩選頁同步切換 | 390px `/subjects` 深色模式每張科目卡固定預留 `h-5` 進度槽位；`PracticeSetup` 全頁共用雙欄骨架同步切換 | `fm3-390-subjects-dark.png`、`fm3-1440-quiz-light.png` |
| Muse #14 搜尋空態清除鈕 | 390px 深色 `/search?q=zzzznotfound999` 空態卡片清楚顯示「清除條件」鈕 | `fm3-390-search-empty-dark.png` |
| Muse #14 模擬考選單深色模式／作答頁維持考場 | 390／820／1440px `/mock-exam/select` 完整跟隨深色模式；`/mock-exam/115-2/BM` 維持淺色仿真考場 | `fm3-390-mock-select-dark.png`、`fm3-390-mock-select-light.png`、`fm3-820-mock-select-dark.png`、`fm3-1440-mock-select-dark.png`、`fm3-390-mock-exam-room-dark.png` |
| Muse #14 模擬考固定返回、疾病索引去重、篩選提示與還原收合、模擬考頂部去重 | `HomeLink` 作答頁固定回 `/mock-exam/select`；`disease-tags.json` 1,155 筆檢核 0 重複並加防禦性去重；`SittingRangeSelect`／`SearchApp`／`PracticeSetup` 皆補自動修正提示與還原收合保捲動；`MockExamSession` 單一化頂部倒數與進度 | 程式審核通過；`shot.mjs` 全程 0 consoleErrors、0 exceptions |

## 3. 靜態檢查結果

- `npx next typegen && npx tsc --noEmit`：通過（0 errors）
- `npx eslint`（本次修改全部 18 個檔案）：通過（0 errors, 0 warnings）
- `node scripts/check-ui.mjs`：通過（全部項目 0 新增；深色模式兩組宣告一致）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 64 處呼叫，0 新增查詢）

## 4. 3,000 人時的讀寫量

- Supabase 讀寫量：**0 新增查詢**（本包皆為純 UI、導覽與前端互動細節修正，不涉及任何資料庫讀寫或 API 異動）

## 5. 跟規格不同的地方與原因

- 無偏離規格。所有 5 大項（Muse #10～#14）皆依交辦需求完成，且保留 864px 桌機標準寬度、收藏本 5 排科目膠囊與站長 DEV 鈕現狀。

## 6. 需要 Opus 或使用者決定的事

- 無。可由 A 抽查截圖與 diff 後直接合併 `main`。

## 7. `docs-sync-check` 輸出與說明頁檢查

- 已執行 `node scripts/docs-sync-check.mjs`，列出對應說明頁（`側欄與底部頁籤.md`、`搜尋.md`、`做題統計.md`、`章節頁.md`、`疾病索引.md`、`返回規則.md` 等）。本包屬視覺細節、深色套用與防呆提示收尾，未變更既有功能架構、路由或資料流，無須更動說明頁內容。

## 審查

- 審查方式：**自審**（依 `agent-workflow.md` 第八節第 4 點：本包僅涵蓋樣式、互動與元件細節，不碰 migration、資料庫、登入權限或作答／收藏寫入）
- 審查人／日期：Antigravity Neon medium（2026-12-14）
- 逐項結果：
  - Muse #10（搜尋橫捲漸層＋知識庫 placeholder）：**通過**（已由 `fm3-390-search-dark.png`、`fm3-390-learn-light.png` 確認）
  - Muse #11（底欄實底不透明＋安全底距）：**通過**（已由 `fm3-390-home-light.png`、`fm3-390-home-dark.png` 確認底欄不透字且頁尾「隱私說明 · 更新紀錄」不被遮）
  - Muse #12（統計頁主標題與底距、結果頁單一返回鈕、勾選框熱區 ≥ 44px）：**通過**
  - Muse #13 前半（科目卡預留高度防 CLS、篩選頁骨架同步切換）：**通過**（已由 `fm3-390-subjects-dark.png` 確認）
  - Muse #14（搜尋空態清除鈕、模擬考固定返回、選單頁深色模式、疾病索引去重、篩選自動修正提示、還原收合保捲動、模擬考頂部去重）：**通過**（已由 `fm3-390-search-empty-dark.png`、`fm3-390-mock-select-dark.png`、`fm3-820-mock-select-dark.png`、`fm3-1440-mock-select-dark.png`、`fm3-390-mock-exam-room-dark.png` 確認）
- 結論：全項通過，待 A 抽查合併。
- **A 抽查覆核**（2026-12-14）：已抽查 390 深色首頁、搜尋、模擬考選單、模擬考考場截圖與改動清單，確認底欄不透字、頁尾不被遮、搜尋橫捲右緣漸層清楚、模擬考選單跟隨深色模式且考場維持淺色，**通過並合併 `main`（`4ce00ed2`）**。
