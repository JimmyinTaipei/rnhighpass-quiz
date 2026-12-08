# 批次 19 總報告

> 2026-12-08；Sonnet；worktree `../rnhighpass-quiz-h`（port 3400）
> 分支：`b19a-home-labels`（e0f6bbf）→ `b19b-back-unify`（d2f9f2f）→ `b19c-disease-search`（19c commit）。**沒有合併、沒有部署、沒有碰 Supabase**
> 注意：規格第一步「先 `git checkout main`」在這個 worktree 做不了（main 已在主資料夾 checkout），改用 `git checkout -B b19a-home-labels main` 從 main 的 `2a7f2d9` 開分支，結果相同

## 19a：首頁未登入按鈕、側欄改名（`report-19a.md`）

1. 首頁副標已刪；未登入改成兩列：「開始讀書」＋「使用 Google 登入」並排（各 220px），「繼續：XXX」單獨一列、寬度等於上一列合計（452px）；沒有可繼續內容時第二列不出現；已登入維持原樣；「登入後才會記錄作答與錯題」放在整組按鈕下方
2. 「統計」→「做題統計」、「設定」→「更多＆設定」（導覽、我的頁、頁面標題、手機頂部標題都改；網址不變）；設定頁最下面加了「其他網站」一張單行卡片（看起來不空，保留）；側欄放得下「更多＆設定」不折行
3. 改名範圍與刻意沒改的清單在 `report-19a.md`
4. 驗收：電腦版截圖 5 張；手機 390 寬不跑版（不並排，上下排）

## 19b：回上頁統一（`report-19b.md`）

1. 新的共用 `BackButton`「← 返回」：有目錄的頁面（章節、知識頁、疾病）在左欄目錄最上面、跟目錄一起 sticky、不浮出；目錄收成抽屜時在內容外面左上角，和寬版同一條水平線；沒有目錄的頁面（比較表）在內容卡外面左上角，保留浮出
2. 文字統一「← 返回」、`title`／`aria-label`「回到上一頁」；`returnTo` 併入同一顆（`useBackLink`，手機頂部列也受惠），`TableBackLink` 已刪
3. 疾病頁改用章節頁同一套外框（`ReadingFrame`，加 `bare` 不包白色面板）
4. 實測：搜尋結果→比較表→返回，回到搜尋結果、捲動位置不變；直接開帶 `returnTo` 的比較表→返回到搜尋結果；直接開章節（無上一頁）→返回到 `/subjects`
5. 所有 `PageHeader` 頁面的返回鍵文字一併改成「← 返回」（名單在 `report-19b.md`）

## 19c：疾病索引加搜尋（`report-19c.md`）

1. 側欄標題下加搜尋框，即時篩選全部 1,155 個疾病標籤（中文包含、英文不分大小寫），結果「疾病名 N 題」、最多 50 筆、超過顯示「還有 N 筆，請輸入更多字」，字數上限 100；空白時顯示原本常見疾病 30 個
2. 資料走匯出腳本產生的 `public/content-data/disease-tags.json`（24 KB，gzip 約 9 KB）；匯出腳本實際跑過，只有新檔與 `version.json` 變動；靜態檔走 CDN，Worker CPU 與資料庫讀寫都是 0

## 整批完成條件

1. `pnpm lint`：0 錯誤（只有 `scripts/table-merge.mjs` 舊 warning）
2. `npx next typegen && npx tsc --noEmit`：通過
3. `node scripts/check-ui.mjs`：沒有新增違規（有一項「Tailwind 預設字級」從 90 降到 88，沒有 `--update` 基準檔）
4. 測試：`scripts/test-*.ts` 全過、`scripts/lib/*.test.mjs` 52 過 0 失敗；`scripts/supabase-usage-audit.mjs --strict` 通過
5. 沒改作答流程與 `answer-outbox`
6. dev server（port 3400）已關、`.next` 已刪

## 需要使用者決定的事（彙整）

1. **首頁「繼續：XXX」主按鈕和下方「繼續上次」卡重複**（19a）：未登入且有閱讀紀錄時兩者常指向同一章；兩個都保留，等使用者決定刪哪個或只在目的地不同時顯示
2. **題數 > 60 的疾病，側欄題數和疾病頁不一致**（19c）：疾病頁最多載 60 題，側欄會寫 120 題等；要調高上限、改寫成「60+ 題」還是不處理
3. 標題左邊的「← 返回」變成文字鈕，標題往右推約 40px；是否改成標題上方一行（19b）
4. `aria-label`「回到上一頁」和可見文字「返回」不同，語音控制可能點不到；若在意可拿掉 `aria-label` 只留 `title`（19b）
5. 疾病側欄的「回科目瀏覽」緊貼在新的「← 返回」下方，要不要改文字成「科目瀏覽」（19b）
6. 「其他網站」區塊內容等使用者提供（19a）
7. 疾病側欄題數沒有套用全站題目範圍（和原本一致）；要套用的話需要多載梯次資料（19c）

## 截圖（電腦版，`docs/specs/reports/screens-19/`）

19a：`19a-home-continue`、`19a-home-nocontinue`、`19a-settings`、`19a-settings-full`、`19a-me`（`-light-1440`）
19b：`19b-chapter-1440`、`19b-chapter-scrolled-1440`、`19b-chapter-1920`、`19b-learn-1440`、`19b-disease-light-1440`、`19b-table-light-1440`、`19b-settings-light-1440`、`19b-guide-light-1440`、`19b-me-1440`（我的）
19c：`19c-before-1440`、`19c-search-xin-1440`、`19c-search-miss-click-1440`
