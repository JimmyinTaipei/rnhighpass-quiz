# 國考趨勢分析頁（`/exams/trends`）回報

- 製作：Antigravity Neon high（B 製作）
- 日期：2026-12-13
- 分支：`neon-trends`（worktree：`../rnhighpass-quiz-d`）
- 程式 commit：`1161ae96`
- 規格：[exam-trends-plan.md](../exam-trends-plan.md)

## 一、改了哪些檔

- `database/scripts/export_static_content.py`：新增 `build_trends_summary()`，沿用 `build_chapter_trends()` 結果產出 `public/content-data/trends.json` 並納管進 `version.json` SHA-256 驗證；修正輸出摘要的「其餘」檔數計算
- `database/scripts/export_all_static.sh`：檔頭註解補記 `export_static_content.py` 會同步產出 `trends.json`
- `public/content-data/trends.json`：由 `export_static_content.py --from-source` 產生的國考趨勢靜態彙總（44,814 bytes／43.8 KB，不手改）
- `public/content-data/version.json`：隨靜態匯出自動登記 `trends.json` 的 SHA-256 雜湊（D7 連跑兩次 0 diff）
- `src/app/globals.css`：新增熱度圖 5 階單一藍色階 token（`--color-heat-0`～`4` 與 `--color-heat-ink-0`～`4`），於淺色 `@theme` 與兩組深色選擇器（`[data-theme="dark"]`、`@media (prefers-color-scheme: dark)`）對稱定義
- `src/lib/trends.ts`：新增 `ExamTrendsData` 型別、靜態檔讀取函式 `loadExamTrends()`（走 `readPublicData`、不查 Supabase），以及熱度分級、排序、升溫／降溫排行、新出現章節與各年梯次註記純函式
- `src/lib/nav-items.ts`：`titleOf("/exams/trends")` 回傳 `"國考趨勢"`（側欄不加新項目）
- `src/components/exams/ExamTrendsView.tsx`：實作 `/exams/trends` 四大區塊（各科概況、章節熱度圖、升溫／降溫排行、新出現的章）與頁首口徑／頁尾考制註記
- `src/app/(site)/exams/trends/page.tsx`：新增 `/exams/trends` 靜態 Server Component 頁面與空資料備援
- `src/app/(site)/exams/trends/loading.tsx`：新增載入骨架畫面
- `src/components/exams/ExamsGridView.tsx`：歷年考題頁頁首加「國考趨勢」連結（連至 `/exams/trends`）
- `src/components/subjects/SubjectGrid.tsx`：新增選用 `headerAction` prop 供頁首放右側連結（不影響 `/quiz`）
- `src/app/(site)/subjects/page.tsx`：科目頁頁首加「看全部章節趨勢」連結（連至 `/exams/trends`）
- `scripts/test-trends.ts`：新增趨勢彙總與純函式驗證測試（162 章 × 10 年與 `meta.json` 0 誤差）
- `docs/網站/題目/新梯次匯入.md`、`docs/網站/題目/考頻與趨勢.md`、`docs/網站/題目/題目來源.md`、`docs/網站/閱讀/歷年考題瀏覽.md`、`docs/網站/UI/設計規範.md`：同步更新說明頁與「支援的頁面」表

## 二、驗收逐項結果（對照規格第三節）

### 1. 靜態 JSON 大小與匯出可重現性

- 檔案：`public/content-data/trends.json`
- 大小：**44,814 bytes（43.8 KB）**（遠低於 5 MB 單檔上限）
- 匯出指令：`/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz/database/.venv/bin/python database/scripts/export_static_content.py --from-source`
- 結果：`303 檔`（`papers 135`、`chapters 162`、其餘 `6`），連跑兩次 `version.json` 0 diff（D7 逐位元穩定）
- `node scripts/verify-static-content.mjs --data-only --quick`：`302/302` 檔 SHA-256 完全相符，`112/112` 組資料層檢查全數通過（0 失敗）

### 2. 抽 3 章人工核對（熱度圖數字 vs 該章考點地圖頁首 `ChapterTrendBar`）

以下 3 章跨三個考科（精社 PC、產兒 OP、內外 MS），分別以 headless Chrome 實際讀取 `/exams/trends?subject=...` 熱度圖表格儲存格與 `/chapters/<id>?view=map` 頁首 `ChapterTrendBar` 逐年數字比對，全部 100% 吻合：

| 章節（ID） | 來源畫面 | 106 | 107 | 108 | 109 | 110 | 111 | 112 | 113 | 114 | 115 | 前 5 年／近 5 年 | 核對 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| 社區 Ch10 長期照護（481） | `/exams/trends` 熱度圖 | 8 | 3 | 6 | 6 | 9 | 9 | 13 | 12 | 7 | 10 | 32 ／ 51（+19 題，+59%） | 一致 |
| 社區 Ch10 長期照護（481） | `/chapters/481?view=map` 頁首 | 8 | 3 | 6 | 6 | 9 | 9 | 13 | 12 | 7 | 10 | 前 5 年 32 題、近 5 年 51 題 | 一致 |
| 產科 Ch13 婦科常見疾病（440） | `/exams/trends` 熱度圖 | 19 | 12 | 12 | 13 | 14 | 13 | 12 | 5 | 6 | 7 | 70 ／ 43（−27 題，−39%） | 一致 |
| 產科 Ch13 婦科常見疾病（440） | `/chapters/440?view=map` 頁首 | 19 | 12 | 12 | 13 | 14 | 13 | 12 | 5 | 6 | 7 | 前 5 年 70 題、近 5 年 43 題 | 一致 |
| 內外 Ch03 癌症護理（413） | `/exams/trends` 熱度圖 | 14 | 9 | 13 | 10 | 7 | 9 | 10 | 9 | 10 | 11 | 53 ／ 49（−4 題，−8%） | 一致 |
| 內外 Ch03 癌症護理（413） | `/chapters/413?view=map` 頁首 | 14 | 9 | 13 | 10 | 7 | 9 | 10 | 9 | 10 | 11 | 前 5 年 53 題、近 5 年 49 題 | 一致 |

（註：`scripts/test-trends.ts` 另外自動核對全部 162 章 × 10 年皆與 `meta.json.chapter_trends` 0 誤差）

### 3. 1440 與 390 截圖與橫向捲動檢查

截圖均放於 `docs/specs/reports/`，使用 `scripts/shot.mjs` 於 `http://localhost:3200` 擷取（0 console errors、0 exceptions）：

- `trends-light-1440.png`（1440 淺色全頁，`scrollWidth=1425 ≤ innerWidth=1440`，無整頁橫向捲動）
- `trends-dark-1440.png`（1440 深色全頁）
- `trends-light-390.png`（390 淺色全頁，`scrollWidth=390 === innerWidth=390`，無整頁橫向捲動；熱度圖內部 `scrollWidth=799 > clientWidth=356` 可左右滑且章名欄固定；手機頁首標題可見）
- `trends-dark-390.png`（390 深色全頁，`scrollWidth=390 === innerWidth=390`，無整頁橫向捲動）
- `trends-entry-exams-light-1440.png`、`trends-entry-exams-light-390.png`（`/exams` 頁首「國考趨勢」入口）
- `trends-entry-subjects-light-1440.png`、`trends-entry-subjects-light-390.png`（`/subjects` 頁首「看全部章節趨勢」入口）

### 4. 熱度色彩對比（WCAG 2.2 AA、色盲友善、深色模式對應）

熱度採單一品牌藍色階 0–4 五級（純明度漸層，各種色覺辨識障礙皆可清楚區分）：

| 階級 | 淺色底／字 | 淺色對比 | 深色底／字 | 深色對比 |
| --- | --- | ---: | --- | ---: |
| `heat-0`（0 題） | `#F1F3F8` ／ `#5E6573` | 5.28:1 | `#1F2430` ／ `#9BA3B4` | 6.13:1 |
| `heat-1`（1–25%） | `#E4ECF8` ／ `#0E2240` | 13.36:1 | `#1A2B45` ／ `#DCEBFF` | 11.77:1 |
| `heat-2`（26–50%） | `#BFD4F2` ／ `#0E2240` | 10.53:1 | `#23416B` ／ `#EEF5FF` | 9.38:1 |
| `heat-3`（51–75%） | `#8EB2E3` ／ `#0E2240` | 7.29:1 | `#2F5C99` ／ `#FFFFFF` | 6.75:1 |
| `heat-4`（76–100%） | `#2C5A96` ／ `#FFFFFF` | 6.98:1 | `#7DB2F7` ／ `#0B111C` | 8.62:1 |

全數超過 WCAG 2.2 AA 正文門檻（4.5:1）。

## 三、指令檢查結果

- `node --experimental-strip-types scripts/test-trends.ts`：全部通過（6/6）
- `node --experimental-strip-types scripts/test-chapter-trends.ts`：全部通過（3/3）
- `pnpm check:ui`：0 新增違規；深色模式兩組宣告一致（`[data-theme="dark"] === @media (prefers-color-scheme: dark)`）
- `node scripts/supabase-usage-audit.mjs --strict`：通過（內容表 0 處，無新增 Supabase 查詢）
- `npx tsc --noEmit`：0 errors
- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs` `normalizeCell` 未使用警告）

## 四、3,000 人時的讀寫量

- **Supabase 讀寫量：0 次**
- `/exams/trends` 為純靜態頁，僅於建置／邊緣靜態資產層讀取 `public/content-data/trends.json`（43.8 KB），不存取資料庫、不寫入任何使用者資料

## 五、跟規格不同的地方與原因

1. **各科概況長條圖改用共用 `BarPlot`（刻度線＋點擊氣泡，長條內不寫數字）**：原 `exam-trends-plan.md` 初稿寫於 12-09（當時批次 27c 採「數字放進長條裡」），12-11 `docs/網站/UI/設計規範.md` 第十七節已改為統一用 `BarPlot`（「長條裡不寫數字……12-11 取代 12-09 的『數字放進長條』，新增長條圖一律用 `BarPlot`」），因此依最新設計規範採用 `BarPlot`
2. **章節熱度圖多提供「章節順序」排序選項**：除規格列的「總題數（預設）」「近 5 年增幅（可選題數差／比例）」外，另補「章節順序」方便對照 Ch01–Ch18 閱讀；「總題數」預設按近 10 年（106–115）合計排序並顯示「近 10 年」欄，使列尾合計與表格 10 欄加總 100% 吻合（滑過提示附歷年總題數）
3. **「新出現的章」目前為 0 章，呈現空狀態卡片**：實測現行 106–115 年全庫 162 章在前 5 年（106–110）皆至少有 2 題主章題（最少為生解 Ch14 胚胎學前 5 年 2 題、近 5 年 0 題），故目前符合「前 5 年 0 題、近 5 年 ≥ 2 題」為 0 章。依設計規範四種狀態保留區塊並以 `EmptyState` 說明與引導至「升溫排行」，後續新梯次匯入若有新章節會自動出現
4. **頁尾補充每卷題數改制註記**：除規格要求的補考梯次註記（106 年含補考共 3 梯次、112 年起每年 3 梯次）外，另補充 111-2 基醫與 112-3 全科由 80 題調整為 50 題（前 5 年合計 4,400 題 vs 近 5 年合計 4,010 題），避免學生誤解為何 11 科近 5 年總題數皆為負數

## 六、需要 Opus 或使用者決定的事

- 無阻塞項；供審核確認上述第 5 節第 1 點（各科長條圖照 12-11 設計規範使用 `BarPlot` 而非長條內印數字）與第 2 點（熱度圖預設「總題數」並附「章節順序」選項）是否符合預期

## 七、`docs-sync-check` 輸出與已更新的說明頁

- 執行 `node scripts/docs-sync-check.mjs`：`文件對應：共 68 頁，0 項需修正`
- 本包已更新 5 份說明頁：
  - `docs/網站/題目/新梯次匯入.md`（已更新：補記 `export_all_static.sh` 同步產出 `trends.json`）
  - `docs/網站/題目/考頻與趨勢.md`（已更新：補記 `/exams/trends` 與「支援的頁面」表）
  - `docs/網站/題目/題目來源.md`（已更新：補列 `trends.json`）
  - `docs/網站/閱讀/歷年考題瀏覽.md`（已更新：補記頁首「國考趨勢」入口）
  - `docs/網站/UI/設計規範.md`（已更新：色彩表補列 `heat-0`～`heat-4` 熱度圖五階 token）
- 其餘命中檔案為間接共用檔（`globals.css` 觸發知識庫表格／元件橫向比較／動態效果／深色模式；`nav-items.ts` 觸發側欄與底部頁籤／返回規則），因未改動側欄項目、返回規則或表格／動態行為，經確認無需修改
