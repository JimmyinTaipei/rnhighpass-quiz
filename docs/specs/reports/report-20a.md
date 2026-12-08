# 報告 20a：批次 19 收尾

> 分支 `b20a-followups`（從 main `c444b0c` 開）；做完日期 2026-12-08

## 1. 改了哪些檔

1. `src/app/(site)/page.tsx`：刪掉首頁「繼續上次」卡（`ContinueReading`）及 import。科目頁 `/subjects` 最上方的 `ContinueReading` 沒動（規格只說首頁）
2. `src/lib/data.ts`、`src/lib/content/static-source.ts`：`getQuestionsByDiseaseTag` 的 `max` 預設 60 → 200
3. `scripts/verify-static-content.mjs`：驗證腳本的預期筆數與「大標籤」門檻跟著 60 → 200
4. `src/components/ui/page.tsx`：`PageHeader` 改 `flex-col`，「← 返回」單獨一行在標題上方，標題區塊滿寬、不再被往右推
5. `src/components/shell/TitleBack.tsx`：返回鍵拿掉 `aria-label`（`title="回到上一頁"` 保留）
6. `src/components/shell/MobileTopBar.tsx`：手機頂欄的返回鍵同樣拿掉 `aria-label`（可見文字也是「返回」，一起處理才一致）
7. `src/components/reading/DiseaseSidebar.tsx`：「回科目瀏覽」→「科目瀏覽」，保留書本圖示

## 2. 驗收逐項

1. 首頁「繼續上次」卡：未登入有紀錄（`screens-20/20a-home-continue-light-1440.png`）只剩上方「繼續：內外 Ch09 呼吸系統疾病」主按鈕；沒有紀錄（`20a-home-nocontinue-light-1440.png`）兩者都不出現。改前樣子見 `screens-19/19a-home-continue-light-1440.png`（19 批的圖，改前沒有另外重截）
2. 已登入首頁副標：`grep "分章考題" src` 沒有任何命中（19a 已刪 `page.tsx` 的副標，已登入分支原本就沒有），兩種狀態都沒有。已登入畫面本機沒登入無法截圖，是用程式碼確認
3. 疾病頁題數上限：思覺失調症（167 題，全站最多）頁面「標籤 167 題」與側欄一致（`20a-disease-167-light-1440.png`）。載入時間（dev server，本機 curl）：第一次含編譯 4.3 秒，之後 0.53 秒、0.71 秒；HTML 約 1.5 MB（dev 未壓縮）。正式環境是靜態檔讀取，沒有額外資料庫讀寫
4. `PageHeader` 返回鍵：`20a-settings-light-1440.png`、`20a-guide-light-1440.png`、`20a-changelog-light-1440.png`、`20a-privacy-light-1440.png`，「← 返回」在標題上方一行，標題靠左對齊內容。改前見 `screens-19/19b-settings-light-1440.png`
5. 無障礙：兩處返回鍵沒有 `aria-label`，可存取名稱是畫面文字「返回」；`title` 仍在
6. 疾病側欄：「科目瀏覽」＋書本圖示（`20a-disease-167-light-1440.png` 左欄）

## 3. 檢查

1. `pnpm lint`：0 錯誤（只有 `scripts/table-merge.mjs` 舊的 1 個 warning）
2. `npx next typegen && npx tsc --noEmit`：無錯誤
3. `node scripts/check-ui.mjs`：無新增違規（Tailwind 預設字級 88／90，比基準少 2，沒跑 `--update`）
4. `scripts/test-*.ts` 14 支全部 exit 0；`scripts/lib/*.test.mjs` 52 pass、0 fail

## 4. 3,000 人用量

沒有新增任何資料庫讀寫或查詢；疾病頁只是多讀同一份靜態檔的更多題目 ID

## 5. 跟規格不同的地方

1. 手機頂欄返回鍵（`MobileTopBar`）也拿掉 `aria-label`，規格只寫「返回鍵」，我認為手機版也該一致

## 6. 要決定的事

1. 「繼續上次」卡只從首頁刪，科目頁最上方還有一張同名的卡，要不要也刪？（規格沒要求，沒動）
