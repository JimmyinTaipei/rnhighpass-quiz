# 報告 19c：疾病索引加搜尋

> 分支 `b19c-disease-search`（從 `b19b-back-unify` 開）；做完日期 2026-12-08

## 1. 改了哪些檔

1. `database/scripts/export_static_content.py`：匯出 `tags.json` 之後多匯出 `disease-tags.json`（`[[疾病名, 題數], ...]`，題數多的在前、同題數依名稱）
2. `public/content-data/disease-tags.json`：新檔（由上面的腳本產生）
3. `public/content-data/version.json`：多一筆 `disease-tags.json` 的雜湊、`exported_at` 更新（腳本自己改的）
4. `src/lib/disease-tag-index.ts`：新檔。載入小清單（整個瀏覽階段只抓一次，失敗可重試）與篩選（中文包含、英文不分大小寫、最多 50 筆）
5. `src/components/reading/DiseaseSidebar.tsx`：側欄本體拆成 `DiseaseListBody`，「依疾病瀏覽」標題下方加搜尋框（placeholder「搜尋疾病」）；電腦版目錄與手機切換清單共用，各自一份輸入狀態

## 2. 驗收逐項

1. 搜尋前（`19c-before-1440.png`）：標題下多一個搜尋框，其下仍是「回科目瀏覽」與「常見疾病」30 個
2. 輸入「心」（`19c-search-xin-1440.png`）：即時列出 39 個含「心」的疾病，每列「疾病名 N 題」，題數多的在前，沒有超過 50 筆所以不顯示「還有…」
3. 樣本外疾病（`19c-search-miss-click-1440.png`）：挑「塵肺症」（3 題，不在原本 30 個常見疾病裡，也不在 `tags.json` 的 `sample` 181 個裡），輸入「塵肺」→ 點進去 → 到 `/diseases/塵肺症`，頁面顯示 3 題；換頁後搜尋框與結果還在（側欄在 layout，不重繪），目前這一筆反白
4. 其他邊界（headless Chrome 實測，不放截圖）：
   1. 輸入「症」：顯示 50 筆，下面「還有 155 筆，請輸入更多字」
   2. 輸入「torch」（小寫）：找到「TORCH症候群」
   3. 貼上 120 個字：截成 100 個 Unicode 字元，並顯示「搜尋最多 100 字」（沿用 `clampSearchQuery`、`SEARCH_QUERY_MAX_CHARS`；注音選字中不截，選完才算，同 `/search`）
   4. 輸入沒有的字：顯示「找不到符合的疾病」
   5. 清單載入失敗：顯示「疾病清單載入失敗，請重新整理後再試」
   6. 清除鈕（×）清掉關鍵字，回到「常見疾病」
5. 手機（390 寬）：展開「切換疾病」後輸入「心」，結果 39 筆，沒有橫向溢出
6. 全站 `/search` 沒動

## 3. 新檔大小與用量

1. `disease-tags.json`：24,578 bytes（約 24 KB），gzip 後約 9 KB，1,155 筆。對照：不用下載 380 KB 的 `tags.json`
2. 只在使用者第一次點搜尋框或輸入時才下載，沒碰搜尋框的人完全不會載
3. 3,000 人用量：這個檔放在 `public/content-data/`，和其他靜態內容一樣走 Cloudflare CDN／靜態資源，不經過 Worker 程式，**不增加 Worker CPU，也沒有任何資料庫讀寫**；篩選在瀏覽器裡做。`node scripts/supabase-usage-audit.mjs --strict` 通過，0 新增查詢
4. 匯出腳本實際跑過（`database/.venv/bin/python database/scripts/export_static_content.py --from-source`）：302 個檔裡只有 `disease-tags.json`（新）和 `version.json` 變動，其他檔逐位元沒變，沒有碰到題庫 repo

## 4. 指令

1. `pnpm lint`：0 錯誤（只有 `scripts/table-merge.mjs` 舊 warning）
2. `npx tsc --noEmit`：通過
3. `node scripts/check-ui.mjs`：沒有新增違規
4. `scripts/test-*.ts`（14 個，`node --experimental-strip-types`）：全過；`scripts/lib/*.test.mjs`（`node --test`）：52 過、0 失敗

## 5. 跟規格不同的地方

1. 題數口徑：用 `by_tag[tag].length`（所有梯次），和側欄原本「N 題」的口徑相同，**沒有**套用全站題目範圍（`GlobalScopeSetting`）。原因：側欄本來就不套用範圍，且小檔裡沒有每題的梯次，要套用必須把整份題目梯次資料也載進來。疾病頁本身會依範圍顯示「範圍內／歷年」兩個數字
2. 搜尋中隱藏「回科目瀏覽」與「常見疾病」小標，只留結果清單；清空後恢復。規格沒寫這點

## 6. 需要決定的事

1. **題數大於 60 的疾病，側欄寫的題數和進去看到的不一致**：疾病頁最多只載入 60 題（`getQuestionsByDiseaseTag` 的 `max = 60`，匯出腳本註解也寫「最多顯示 60 題」）。例如「糖尿病」側欄結果會寫 120 題，進去頁面顯示「標籤 60 題」。原本常見疾病 30 個最多 55 題所以沒出現，全部列出來後有 20 幾個疾病會超過。要不要把疾病頁上限拿掉或調高、或在側欄把超過 60 的寫成「60+ 題」，請使用者決定。這次沒改疾病頁
2. `/diseases` 入口仍會轉到樣本清單第一個疾病（沿用現狀）
