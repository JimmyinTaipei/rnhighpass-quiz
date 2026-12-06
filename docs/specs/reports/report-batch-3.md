# 批次 3 總回報（H-10、H-11、H-12、H-13、N8）

worktree：`../rnhighpass-quiz-h`（分支鏈：`main` → `h-10-sidebar-scroll` → `h-11-viewer-ready` → `h-12-privacy-local` → `h-13-toc-sheet` → `n8-changelog`），尚未合併、未部署。

全批皆通過：`pnpm lint`（0 errors、1 既有 warning）、`npx tsc --noEmit`（0 errors）、`node scripts/check-ui.mjs`（沒有增加、深色模式兩組宣告一致）、`node scripts/supabase-usage-audit.mjs --strict`（0 新增查詢）。

---

## H-10　Dev mode 開啟時側欄放不下（`h-10-sidebar-scroll`）

- **改了什麼**：`src/components/shell/AppSidebar.tsx` 將 `SidebarBody` 改為頂端標題列（`shrink-0`）＋可捲動導覽區（`min-h-0 flex-1 overflow-y-auto`）＋底部固定帳號區（`shrink-0`）。
- **驗收**：`h10-dev-1440x900-{light,dark}.png`、`h10-dev-1440x760-{light,dark}.png`、`h10-normal-1440x900-{light,dark}.png`；Dev mode 開啟時導覽區內部捲動且底部帳號區完整可見（`footerBottom <= vh`），關閉時不出現捲軸、版面不變。詳見 `report-H-10.md`。
- **跟規格不同處**：無（頂端收合鈕與品牌字一併固定於上方，避免捲動時找不到切換鈕）。
- **要決定的事**：無。

---

## H-11　登入狀態讀到之前不消耗登入提示（`h-11-viewer-ready`）

- **改了什麼**：`src/lib/login-hints.ts` 的 `claimLoginHint` 與 `claimFirstWrongHintForScope` 加入 `options?: { ready?: boolean }`（未 ready 時直接回傳 `false`、不寫 `localStorage`、不鎖定同頁 scope）；`QuestionCard.tsx` 與 `ChapterQuizRunner.tsx` 沿用 `ViewerProvider` 既有的 `!viewer.loading` 作為 ready 判斷，未 ready 前不呼叫也不顯示 H-4 提示；`scripts/test-login-hints.ts` 補一條未 ready 不扣額度測試。
- **驗收**：`node --experimental-strip-types scripts/test-login-hints.ts` 全部通過（含 H-11 測試），lint／tsc／check-ui／usage-audit 通過。詳見 `report-H-11.md`。
- **跟規格不同處**：`ViewerProvider` 原本已有 `loading: boolean`，直接沿用 `!viewer.loading`，未另增重複欄位。
- **要決定的事**：無。

---

## H-12　隱私頁補「存在這台裝置的資料」（`h-12-privacy-local`）

- **改了什麼**：`src/app/(site)/privacy/page.tsx` 新增「存在這台裝置的資料」段落，以白話列點說明類別與用途（不列鍵名，說明不會上傳、清除瀏覽器網站資料就會刪掉）；於「刪除資料」段落載明「刪除我的所有紀錄」不會清除瀏覽器本機的設定、搜尋與暫存項目，本機資料請清除瀏覽器網站資料（未更動刪除流程）。
- **驗收**：`h12-privacy-light-1440.png`、`h12-privacy-dark-1440.png`；另盤點補報規格表外查到的本機鍵（`reading:position`、`kb:basics-mode`、`mock-exam:v1:*`、`mock-exam:recorded:*`）。詳見 `report-H-12.md`。
- **跟規格不同處**：無。
- **要決定的事**：無。

---

## H-13　目錄抽屜改用 Sheet（`h-13-toc-sheet`）

- **改了什麼**：確認章節頁（`ReadingSidebar`）與知識頁（`ArticleShell`）共用的 `src/components/shell/TocDrawer.tsx` 尚未改用 `Sheet`，改為使用 `src/components/ui/overlays.tsx` 的 `Sheet`（原生 `<dialog>.showModal()`）；`ReadingSidebar.tsx` 傳入 `title="章節目錄"` 並包一層 `data-group={subjectGroup(subject)}` 保留考科色。
- **驗收**：實測開啟後 `<dialog class="ui-sheet" open>`、焦點進入並鎖定於 dialog 內、背景捲動鎖定（`overflow: hidden`）、Esc 與關閉鈕皆可關閉並還原焦點。截圖：`h13-chapter-toc-390-light.png`、`h13-chapter-toc-900-light.png`、`h13-learn-toc-390-light.png`、`h13-learn-toc-390-dark.png`。詳見 `report-H-13.md`。
- **跟規格不同處**：無。
- **要決定的事**：無。

---

## N8　更新紀錄頁（`n8-changelog`）

- **改了什麼**：新增 `src/data/changelog.ts`（整理 2026-12-04～2026-12-06 學生看得懂的更新項目）與靜態路由 `src/app/(site)/changelog/page.tsx`（`force-static`、0 資料庫查詢）；於「我的」頁（`src/app/(site)/me/page.tsx`）與首頁底部（`src/app/(site)/page.tsx`）加入入口，不放側欄；`src/lib/nav-items.ts` 補 `parentOf` 返回 `/me`、`sectionOf` 歸 `"me"`、`titleOf` 回傳 `"更新紀錄"`。
- **驗收**：`<title>` 實測為 `更新紀錄｜多保命護理測驗`、側欄無入口、手機返回鍵指向 `/me`、首頁與「我的」頁入口皆正常。截圖：`n8-changelog-1440-light.png`、`n8-changelog-1440-dark.png`、`n8-changelog-390-light.png`、`n8-home-entry-1440-light.png`、`n8-me-entry-390-light.png`。詳見 `report-N8.md`。
- **跟規格不同處**：無（`agent-workflow.md` 第五節已寫入部署補記規則）。
- **要決定的事**：無。
