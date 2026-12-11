# report-E1：趨勢長條圖改刻度線（原 33b-3）

分支 `sonnet-E1`（從 main 開）。製作：Sonnet。審查：自審（只有樣式與純函式，不碰資料讀寫）

## 1. 改了哪些檔

- `src/lib/bar-chart.ts`：刪掉數字放置規則，新增純函式 `niceTicks(max)`（刻度）、保留 `barHeightPx`（改成以最上緣刻度為 100%）
- `src/components/ui/bar-chart.tsx`：`BarColumn` 換成 `BarPlot`（虛線刻度、右側刻度數字、長條 `title`／`aria-label`、起訖標籤）
- `src/components/reading/ChapterTrendBar.tsx`、`src/components/home/HomeStats.tsx`：改用 `BarPlot`
- `src/components/dev/UiGallery.tsx`：「進度與數字」區加最大值 2、5、15 三種展示（`/dev/ui#progress`）
- `scripts/test-bar-chart.ts`：刪掉舊的數字放置測試，新增刻度與長條高度測試（27b 的週對照測試保留）
- `docs/網站/UI/設計規範.md`（第十七節與 UI 原則一行改寫）、`docs/網站/題目/考頻與趨勢.md`（第 5 點）

## 2. 驗收

- `grep -rn BarColumn src` 的使用處：`ChapterTrendBar.tsx`（章節頁頭逐年圖）、`HomeStats.tsx`（首頁「這週」每日作答）。兩處都是 bar-chart，已全部改成同一種。做題統計的 `DailyChart`、`UsageChart` 本來就不是 `BarColumn`，只有軸上刻度，沒動
- `node --experimental-strip-types scripts/test-bar-chart.ts`：9 passed
- 截圖（1440，淺色＋深色，`docs/specs/reports/`）：
  - 最大值 2：`E1-chapter411-max2-{light,dark}-1440.png`（0、1、2）
  - 最大值 5：`E1-chapter414-max5-{light,dark}-1440.png`（0、5）
  - 最大值 14：`E1-chapter413-max14-{light,dark}-1440.png`（0、10、20）
  - 首頁「這週」（`?demo-dashboard=1`）：`E1-home-week-light-1440.png`（0、20、40）
  - `/dev/ui#progress`：`E1-dev-ui-{light,dark}-1440.png`

## 3. 指令

- `pnpm lint`：0 error（只有 `scripts/table-merge.mjs` 舊 warning）
- `npx next typegen && npx tsc --noEmit`：乾淨
- `node scripts/check-ui.mjs`：沒有增加
- `node scripts/supabase-usage-audit.mjs --strict`：通過

## 4. 3,000 人用量

純前端繪圖，0 新增查詢

## 5. 跟規格不同

- 規格寫「≤ 10 → 0、5、10；之後最多 3 條」。我把 >10 定成「步距取 1／2／5×10ⁿ，上緣 = 2×步距」（11–20 → 0、10、20；21–40 → 0、20、40；41–100 → 0、50、100），因為 3 條線時中間那條也要整齊
- `BarColumn` 已移除（不再有別的使用處），新圖一律用 `BarPlot`
- 長條上下各加 7px 內距讓最上與最下的刻度數字不被切掉，首頁「這週」卡因此比以前高約 14px
- 逐年圖欄寬由 `sm:w-52` 改 `sm:w-60`（多出右側刻度欄）

## 6. 要決定的事

無

## 7. docs-sync-check

動到 `設計規範.md`（已更新）、`考頻與趨勢.md`（已更新）。`元件.md`、`深色模式.md`、`動態效果.md`、`題數口徑.md`、`章節頁.md`、`DEV模式.md` 看過，沒有提到長條數字，不需改

## 審查

自審（12-11）：逐項對規格通過

## 修改紀錄（12-11 使用者看完截圖後）

- 刻度數字改左對齊、貼近長條（欄寬隨最長刻度，間距 4px）
- 長條改成可點的按鈕，點了顯示實際數值氣泡（章節頁逐年圖、首頁「這週」都有；電腦、平板、手機同一套，用 click／pointer 事件，沒有 hover 依賴）；`BarPlot` 變成 client 元件
- `/dev/ui` 展示擴成 9 種最大值（1、2、3、5、8、15、25、60、120）
- 截圖：`E1b-gallery-{light,dark}-1440.png`、`E1b-gallery-click-light-1440.png`、`E1b-chapter413-click-light-1440.png`、`E1b-chapter411-click-dark-1440.png`、`E1b-home-week-click-light-1440.png`
