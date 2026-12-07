# 批次 14 總回報（14a、14b）

- **日期**：2026-12-07
- **基準 `main`**：`56de14f`
- **Worktree**：`../rnhighpass-quiz-d`（port 3200；收工已關閉 dev server 並刪除 `.next`）
- **分支鏈**：`main` (`56de14f`) → `r3-fix-14a` (`cca5a11`) → `r3-fix-14b` (`932e74a` → 本總回報)
- **整體靜態與單元檢查**：`pnpm lint`（0 errors、1 既有 warning）、`npx tsc --noEmit`（0 errors）、`node scripts/check-ui.mjs`（通過）、`node scripts/supabase-usage-audit.mjs --strict`（0 新增查詢）、`node --test scripts/lib/*.test.mjs`（49/49 通過）、既有全部 `scripts/test-*.ts`（10 支全數通過）

---

## 14a：Google 登入切換帳號、模擬考回首頁左上角、側欄精簡、版本更新通知橫條

- **分支／Commit**：`r3-fix-14a`（`cca5a11`）｜詳見 [report-14a.md](report-14a.md)
- **改了什麼**：
  - `src/components/ui/GoogleLoginButton.tsx`：`signInWithOAuth` `options` 補上 `queryParams: { prompt: 'select_account' }`，手機與電腦重登一律顯示 Google 帳號選擇畫面。
  - `src/app/(exam)/mock-exam/layout.tsx`：主站模擬考頁首返回按鈕改為「回首頁」（`/`）並移至左上角；考場站（`isMockOnly()`）版面與行為維持不動。
  - `src/lib/nav-items.ts` 與 `src/app/(site)/settings/page.tsx`：側欄移除「問題回報」「隱私與資料」獨立連結（保留 `/report`、`/privacy` 路由、功能與分區歸屬），集中收進設定頁「說明與支援」區塊。
  - `src/components/shell/ChangelogBanner.tsx`、`src/app/(site)/layout.tsx`、`src/data/changelog.ts`、`src/app/(site)/changelog/page.tsx`：於主站頂端新增版本更新通知橫條（符合 `ui-system.md` token，以 `localStorage` 鍵 `rnhighpass:changelog-dismissed` 記錄最新一筆版本鍵，點擊跳轉 `/changelog` 並標記已讀，右側 `×` 可關閉），並在 `changelog.ts` 頂端補入最新紀錄 `2026-12-07-b14` 供驗收。
- **驗收**：
  - port 3200 實測 `/`、`/report`、`/privacy`、`/settings`、`/changelog`、`/mock-exam/select` 皆 HTTP 200。
  - Headless Chrome 驗證橫條顯示（淺／深色）、點 `×` 關閉寫入 `localStorage`、點橫條跳轉 `/changelog` 並標記已讀、設定頁入口與側欄精簡、模擬考頁首「回首頁」位於左上角，0 Console error；截圖見 [14a-home-banner-1440-light.png](14a-home-banner-1440-light.png)、[14a-home-banner-1440-dark.png](14a-home-banner-1440-dark.png)、[14a-home-banner-dismissed-1440-light.png](14a-home-banner-dismissed-1440-light.png)、[14a-changelog-from-banner-1440-light.png](14a-changelog-from-banner-1440-light.png)、[14a-settings-1440-light.png](14a-settings-1440-light.png)、[14a-mock-exam-header-1440-light.png](14a-mock-exam-header-1440-light.png)。
- **跟規格不同處**：`ChangelogEntry` 增加選填 `id?: string`（本次用 `2026-12-07-b14`）支援同日多筆紀錄且 React key 不衝突；省略 `id` 時自動退回以 `date` 當版本鍵。
- **要決定的事**：無阻擋事項（發版時可依需要調整 `changelog.ts` 最新條目文案）。

---

## 14b：科目頁精簡、整體作答進度顯示開關（含預設規則）、搜尋頁細選搜尋欄位

- **分支／Commit**：`r3-fix-14b`（`932e74a`）｜詳見 [report-14b.md](report-14b.md)
- **改了什麼**：
  - `src/app/(site)/subjects/page.tsx` 與 `src/components/subjects/SubjectGrid.tsx`：移除每張科目卡片上的「XX 章・XXX 題」文字與頁首主章題數註記，保留 `<ProgressMeter />` 並調整卡片對齊。
  - `src/lib/overall-progress.ts`、`src/lib/preferences.ts`、`src/components/settings/OverallProgressSetting.tsx`、`src/app/(site)/settings/page.tsx`、`src/components/viewer/ViewerProvider.tsx`、`src/app/(site)/api/me/route.ts`、`src/lib/use-overall-progress.ts`、`src/lib/quiz-index.ts`、`src/components/subjects/ProgressMeter.tsx`、`src/components/exams/ExamsGridView.tsx`：新增「整體作答進度顯示」三段偏好（`auto` 跟隨預設／`show` 永遠顯示／`hide` 永遠隱藏，預設 `auto`）；`auto` 直接複用 `/api/me` 既有 `getUserPlans()` 結果（`hasAnyPlan`）與未登入 `guest-plan`，從未建立過國考或期中期末目標時不顯示，已有（含進行中或已結束／已封存）目標時顯示，0 新增 Supabase 查詢，且隱藏時不呼叫 `listAnswerStatus()`。套用於 `/subjects`、`/subjects/[subjectId]`（整科與章節進度條）及 `/exams`。
  - `src/lib/local-search/`（`match.ts`、`protocol.ts`、`search.worker.ts`、`client.ts`）、`src/lib/search.ts`、`src/app/(site)/search/page.tsx`、`src/components/search/SearchApp.tsx`：於「更多篩選」內新增考古題（題幹、選項、詳解）與知識庫（篇名、別名、內文）欄位勾選（預設全選、至少保留一項並附提示），純前端 Web Worker 即時過濾並同步網址參數 `qf`、`kf`。
  - 補寫 `scripts/lib/overall-progress.test.mjs`（6 項）與 `scripts/lib/search.test.mjs`（新增 3 項），並更新 `scripts/test-spaced-review.ts` 側欄「我的」群組斷言。
- **驗收**：
  - 全站單元測試 100% 通過（`node --test` 49/49＋10 支 `test-*.ts` 全通過）。
  - port 3200 Headless Chrome 實測：科目頁無「章・」文字、`auto` 無目標時 0 條進度條、`show` 或 `auto`＋有目標時顯示全部 11 科進度條、設定頁三段開關正常顯示、搜尋「胰島素」由全欄位（全部 292／知識庫 57／考古題 170／表格 65）切為 `qf=stem&kf=title` 即時降為（全部 99／知識庫 4／考古題 30／表格 65），0 Console error；截圖見 [14b-subjects-default-1440-light.png](14b-subjects-default-1440-light.png)、[14b-subjects-show-progress-1440-light.png](14b-subjects-show-progress-1440-light.png)、[14b-subjects-auto-with-plan-1440-light.png](14b-subjects-auto-with-plan-1440-light.png)、[14b-settings-progress-1440-light.png](14b-settings-progress-1440-light.png)、[14b-search-fields-all-1440-light.png](14b-search-fields-all-1440-light.png)、[14b-search-fields-filtered-1440-light.png](14b-search-fields-filtered-1440-light.png)。
- **跟規格不同處**：一併將 `/exams` 歷年考題方格的完成比例納入「整體作答進度顯示」開關控制（`/plan` 與 `/stats` 維持顯示）。
- **要決定的事**：無阻擋事項。
