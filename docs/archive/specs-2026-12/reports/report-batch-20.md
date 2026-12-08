# 批次 20 總報告

> 2026-12-08；worktree `../rnhighpass-quiz-h`（port 3400）；三包接分支，**未合併、未部署、未碰 Supabase**
> 分支：`b20a-followups`（7d3e3e7）→ `b20b-pages`（d7554ca）→ `b20c-search-tables`（87c1c19、9b96d18）
> 各包細節：[report-20a](report-20a.md)、[report-20b](report-20b.md)、[report-20c](report-20c.md)；截圖在 `screens-20/`（電腦版 1440）

## 20a：批次 19 收尾

1. 首頁「繼續上次」卡刪掉，只留上方「繼續：XXX」主按鈕；已登入首頁沒有「分章考題＋知識庫…」副標
2. 疾病頁題數上限 60 → 200；思覺失調症 167 題，頁面「標籤 167 題」與側欄一致，暖機後載入約 0.5–0.7 秒
3. `PageHeader` 的「← 返回」單獨一行在標題上方
4. 返回鍵（電腦＋手機頂欄）拿掉 `aria-label`，`title` 保留
5. 疾病側欄「回科目瀏覽」→「科目瀏覽」，保留書本圖示
- 跟規格不同：手機頂欄的返回鍵也拿掉 `aria-label`
- 要決定：科目頁最上方還有一張「繼續上次」卡，要不要也刪

## 20b：科目頁、歷年考題、刷題設定、模擬考、知識庫首頁

1. 科目頁：刪「科目」小字；歷年／近 5 年移到卡片右上角兩行；學校考試標記改琥珀色、顯示考試名稱（去科目名、最多 6 字、tooltip 完整名稱、多個顯示「+N」）；表單加「期中考／期末考／小考」快速選項
2. 歷年考題：刪「考卷一覽」與右側說明；方格依考科色（部分＝淺色、已完成＝深色），圖例改中性；國考目標頁同步
3. 刷題設定 bug 修好：「還原預設條件」現在連選項打亂、答案顯示、章節（全科目）、題數都還原；實測通過。其他欄位無遺漏（細節見 report-20b）
4. 模擬考開始頁：確定在右、取消在左。作答中與交卷確認框現況列在 report-20b（`ConfirmDialog` 一律確定在左），沒改
5. 知識庫首頁：標題在搜尋框上方、刪說明、系統列改「26 篇・659 題」（title 保留口徑）
- 要決定：琥珀色是否可以；ConfirmDialog 要不要也改確定在右；有進行中作答時開始頁三顆鈕的順序

## 20c：搜尋更多篩選、比較表頁

1. 全站搜尋「更多篩選」改三欄（知識庫｜考古題｜表格），每欄放自己的條件；新增表格搜尋欄位（標題、內容），網址 `tf`，舊網址都正常；Worker 索引格式沒動、沒有新增靜態檔
2. 比較表（考題比較表）：說明句刪前半、科目改膠囊、PDF 匯出鈕兩案截圖（預設 A：分頁列最右；B：科目膠囊下方右側）。手機因分頁列放不下，改 B 位置
3. 知識庫表格：搜尋框＋系統／類型兩排膠囊（交集、張數即時更新、零張淡化可點、空狀態「這個組合沒有表格」）、網址同步（`sys`、`cat`、`q`）、全部＋全部時分批「顯示更多」
- 跟規格不同：類型列保留 9 類、系統列只放系統＋跨系統、選了科目時知識庫欄灰掉不隱藏、膠囊張數同時受搜尋字影響、加「顯示更多」
- 要決定：PDF 鈕 A 或 B；類型列 6 類或 9 類；科目膠囊要不要也套到錯題、收藏、統計；知識庫欄灰掉或隱藏

## 完成條件

1. `pnpm lint`：0 錯誤（舊的 `scripts/table-merge.mjs` 1 個 warning）；`npx next typegen && npx tsc --noEmit`：通過；`node scripts/check-ui.mjs`：無新增違規（Tailwind 預設字級 88／90，比基準少 2，沒更新基準）
2. `scripts/test-*.ts` 14 支全部 exit 0；`scripts/lib/*.test.mjs` 52 pass、0 fail；`supabase-usage-audit.mjs --strict` 通過
3. 手機 390 寬：首頁、設定、科目頁、歷年考題、知識庫首頁、搜尋（更多篩選展開）、比較表兩個分頁、新增學校考試、疾病頁都沒有橫向捲動（scrollWidth＝390）
4. 沒有改作答流程、`answer-outbox`、回上頁的位置邏輯（20a 第 3、4 點除外）；沒有資料庫變更；3,000 人用量沒有新增讀寫
5. dev server 已關閉、`.next` 已刪

## 給 Opus 審核的抽查建議

1. `src/components/ui/page.tsx`（`PageHeader` 影響所有頁）與 `src/components/plan/PaperGrid.tsx`（改 `CELL_STYLE`，影響 `/plan` 與 `/exams`）
2. `src/lib/local-search/*`（`matchTitled` 多一個參數、知識庫表格改吃表格欄位勾選）
3. `src/components/tables/KnowledgeTablesBrowser.tsx`（整個重寫成 client 元件，`/tables?source=kb` 的 HTML 約 538 KB／壓縮 107 KB）
4. 截圖：`20b-subject-light-1440.png`（琥珀色標記）、`20b-exams-allcolors-light-1440.png`（五科方格）、`20c-search-filters-light-1440.png`、`20c-kb-cardio-drug-light-1440.png`
