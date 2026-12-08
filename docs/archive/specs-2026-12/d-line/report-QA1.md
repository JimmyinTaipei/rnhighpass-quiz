# QA-1 回報：既有功能總檢查

> 日期：2026-12-05｜分支：`d-exam-mode`（已 `git rebase main` 至 `95779c1`）｜工作目錄：`../rnhighpass-quiz-d`
> 實測環境：Node v22.19.0 ＋ 本機 `pnpm exec next dev -p 3200` ＋ 1440×900 @2x Headless Chrome（CDP）＋ `scripts/check-links.mjs`
> 原則：只找錯、修錯，不加新功能、不改設計、不改作答流程、不動 `src/lib/data.ts` 與 `src/lib/content/`。

---

## 一、發現的問題（依 A / B / C 分類）

### A 類：必修（壞掉、報錯、連結 404、資料錯）— 全部已修

| 編號 | 頁面 | 怎麼重現 | 分類 | 修了沒 | Commit |
|---|---|---|---|---|---|
| **QA-A1** | `/tables/[tableId]`、`/print/tables`、`/print/tables/[tableId]`、章節／題目頁比較表彈窗 | 開 `/tables/tbl_virology_hepatitis_comparison` 或 `/print/tables?subject=07_內外`。`ComparisonTableView` 未解析儲存格與標題內的 `**粗體**`、`<br>` 與 `\n`，導致全站 **286 / 384 張比較表**（2,783 格儲存格、83 格標題、9 處 `<br>`、79 處 `\n`）直接印出原始 `**A 型**`、`<br>` 等語法。 | A 必修 | **已修**（`ComparisonTableView.tsx` 改以純 React 節點安全解析 `**...**` 與 `<br>`／`\n`，不使用 `dangerouslySetInnerHTML`） | `7672e27` |
| **QA-A2** | `/chapters/477?view=quiz`、`/print/questions?source=chapter&chapter=477`、所有使用 `QuestionCard` 的頁面 | 開 `/chapters/477?view=quiz` 展開小節捲至 `108-2-精社-51`（`108-2_PC_051`）或 `105-2-精社-11`（`105-2_PC_011`），或開對應列印頁。7 個含家系圖掃描圖的選項直接印出原始 Markdown 文字 `![108-2_PC_051_A|2.7cm](images/108-2_PC_051_A.png)`，圖片完全未渲染導致題目無法作答（`public/exam-images/` 7 張圖檔均存在且 `mock-exam/RichText.tsx` 已實作解析）。 | A 必修 | **已修**（`QuestionCard.tsx` 與 `PrintQuestion.tsx` 套用共用 `RichText` 渲染題幹與選項內嵌考卷圖片，不改作答流程） | `37c3d1c` |
| **QA-A3** | `/chapters/[id]?view=quiz`、`/diseases/[tag]`、`/print/questions`、`/mistakes`、`/stats`、`/mock-exam` | 開 `/diseases/糖尿病` 捲至 `106-1-基護行政-16`，或 `/print/questions?source=chapter&chapter=359&xchap=1`。全站 **90 題「承上題」題幹**直接露出原始 Markdown 連結與內部題號 ID（如 `[承上題（106-1-基護行政-15）](#106-1_FA_015)`、`[承上題（113-1-精社-18）](#113-1_PC_018)`），違反 `test-walkthrough.md` 三-A-3（全站不應露出 `113-1_BM_004` 類內部 ID）。 | A 必修 | **已修**（`RichText.tsx` 新增 `stripQuestionLinks()` 去除 `[文字](#id)` 語法僅留可讀文字，並於 `QuestionCard`、`PrintQuestion`、`MockExam`、`Dashboard`、`NotebookList` 一併生效） | `c8a787c` |
| **QA-A4** | 全站 404（`/__nonexistent-qa-404`、`/learn/nonexistent-qa-slug` 等） | `curl -i http://localhost:3200/__nonexistent-qa-404`（含 Googlebot UA）均回傳 **HTTP 200 OK**（Soft-404），且 `src/app/not-found.tsx` 完全無法觸達、側邊欄還會誤亮「首頁」。原因是 `src/app/(site)/@panel/[...catchAll]/page.tsx` 為根層級平行路由 catch-all，攔截了全站所有未匹配路徑進入 `(site)`。 | A 必修 | **已修**（刪除 `@panel/[...catchAll]/page.tsx`，改由 `KnowledgePanel.tsx` 依 `usePathname()` 在離開 `/k/` 時立即卸載面板；實測 `/__nonexistent-qa-404` 與 `/learn/nonexistent-qa-slug` 均恢復真正 **HTTP 404**，且面板開啟→點「完整頁面」自動收合→`Esc` 關閉全部通過） | `5f02c6d` |

> **補充說明（動態路由 `notFound()` 的 streaming 狀態碼）**：`/chapters/999999`、`/diseases/nonexistent`、`/tables/nonexistent` 因為 `(site)/loading.tsx` 與分頁 `loading.tsx` 的 React Suspense streaming 機制，在 `next dev` 下先送出 HTTP 200 並於 `<head>` 注入 `<meta name="next-error" content="not-found"/>` 顯示中文 404 畫面；`scripts/check-links.mjs` 已同時檢查 `<meta name="next-error" content="not-found"/>` 與 `NEXT_HTTP_ERROR_FALLBACK;404`，避免 Soft-404 漏檢。

---

### B 類：小瑕疵（文字、對齊、不一致；改到作答頁的不動、僅列出）

| 編號 | 頁面 | 怎麼重現 | 分類 | 修了沒 | Commit |
|---|---|---|---|---|---|
| **QA-B1** | `/chapters/[chapterId]`、`/diseases/[tag]` | 開 `/chapters/359` 或 `/diseases/糖尿病` 執行 `document.querySelector("main")` 回傳 `null`。`ReadingFrame.tsx` 內容區用 `<div>` 而非 `<main>`，與全站其他頁面的無障礙地標不一致。 | B 小瑕疵 | **已修**（將 `ReadingFrame.tsx` 內容外框改為 `<main>`，不影響 `/chapters/[id]/quiz`） | `8281460` |
| **QA-B2** | `/chapters/[chapterId]`（範圍篩選為 0 題時） | 當某章本身無筆記與比較表，且套用梯次範圍篩到 0 題時，`chapters/[chapterId]/page.tsx` 第 243 行未檢查全章總題數是否為 0，會同時顯示「這個範圍沒有題目，換一個範圍試試」與矛盾的「這個章節還沒有題目或筆記。」。 | B 小瑕疵 | **已修**（補上 `questions.length + crossQuestions.length === 0` 條件） | `71949a4` |
| **QA-B3** | `/tables/[tableId]`、`/tables/knowledge/[tableId]` | 從 `/tables`（比較表清單）或直接開 `/tables/tbl_virology_hepatitis_comparison`（URL 無 `returnTo` 參數），頁面左上仍顯示「← 返回搜尋結果」並導向 `/search`。 | B 小瑕疵 | **已修**（`TableBackLink.tsx` 改為有 `returnTo` 參數時才顯示「← 返回搜尋結果」，`Suspense fallback` 改為 `null`） | `532cec1` |
| **QA-B4** | 章節頁題目瀏覽／作答元件（`QuestionCard.tsx`） | 依 `test-walkthrough.md` 2-1-5：未登入展開小節作答一題小測驗時，能正常作答並顯示詳解，但卡片上未出現「未登入不會記錄」提示（`QuestionCard.tsx` 僅在 `isLoggedIn` 時存檔，未登入無 `saveNote` 提示）。 | B 小瑕疵（屬作答元件／需確認文案） | **未修**（依規則不動作答頁／作答流程，列出供決定） | — |

---

### C 類：要使用者／Opus 決定的（設計、文案、資料／功能取捨）— 只列不改

| 編號 | 頁面／範圍 | 現象與說明 | 分類 | 修了沒 | Commit |
|---|---|---|---|---|---|
| **QA-C1** | 知識頁（42 篇）與比較表（5 張）內容資料 | 掃描發現 **42 篇知識頁內文**（如 `adrenal-glands` 的 `110-2_BM_027`、`cpr`、`asepsis-sterilization`、`enteral-parenteral-nutrition` 等）與 **5 張比較表儲存格**（`tbl_blood_transfusion_reactions`、`tbl_patho_cardiomyopathy_types`、`tbl_obstetrics_oogenesis_meiosis`、`tbl_OP_prenatal_exercises`、`tbl_peds_developmental_hospital_stress`）仍直接寫出 `110-2_BM_027` 類內部題號 ID。因屬內容文案與 `public/content-data/tables.json`／知識庫 Markdown，本次不動資料，請決定是否批次改為 `110-2-基醫-27` 口徑。 | C 要決定（資料／文案） | 未改 | — |
| **QA-C2** | `/__nonexistent-qa-404`（`src/app/not-found.tsx`） | 修正 QA-A4 後，打錯不存在的網址會正確命中 `src/app/not-found.tsx`（HTTP 404），但目前只有「回首頁」按鈕（註解載明因與模擬考站共用）。對照 `test-walkthrough.md` 四-6「打錯網址：出現中文的找不到頁面，有回首頁與搜尋入口」，請決定是否要在主站模式下補「搜尋」按鈕（或維持現行只給「回首頁」）。 | C 要決定（設計／文案） | 未改 | — |
| **QA-C3** | `/search` 篩選分頁「章節筆記」 | 搜尋頁類型篩選仍有「章節筆記」並載入 `public/search-data/notes.json`；`test-walkthrough.md` 三-C1-3 寫「搜尋任一關鍵字：結果類型沒有『章節筆記』」。目前 C1 尚未移除章節筆記，請確認維持現狀直到 C1 執行即可。 | C 要決定（功能進度） | 未改 | — |
| **QA-C4** | 側欄／`/me` vs 頁面標題文案不一致 | ① 側欄與 `/me` 寫「回報問題」，`/report` 頁標題與 `<h1>` 寫「回報錯誤」；② 側欄與 `/me` 寫「隱私與資料」，`/privacy` 頁標題與 `<h1>` 寫「隱私說明」。請決定是否統一。 | C 要決定（文案） | 未改 | — |
| **QA-C5** | 各頁 `<title>` 格式不統一、多頁缺專屬標題 | 目前混用 `|`（無空白：`糖尿病|知識庫`、`我的|多保命`）、` | `（`比較表 | 多保命`）、`｜`（`國考目標｜多保命護理國考題庫`），且 `/subjects`、`/subjects/[id]`、`/chapters/[id]`、`/diseases/[tag]`、`/tables/[id]` 皆退回預設 `<title>多保命 護理國考題庫</title>`（影響瀏覽器分頁辨識與 LINE 分享預覽，見 `test-walkthrough.md` 四-3）。 | C 要決定（SEO／文案） | 未改 | — |
| **QA-C6** | `/diseases` 側欄「示範清單（部分標籤）」與「另有 N 篇相關知識頁」 | ① `/diseases/[tag]` 側欄標題仍標「示範清單（部分標籤）」；② 頁面內「另有 N 篇相關知識頁(藥物、檢驗)」連結目前導回知識庫首頁 `/learn`，非帶關鍵字篩選或展開清單。 | C 要決定（設計／功能） | 未改 | — |
| **QA-C7** | `content-data/chapters/*.json` 內 185 筆 `question.images` | 盤點發現 185 筆 AI 生成解剖／臨床圖中繼資料（`source_kind: "ai_generated"`、`storage_path: null`），目前圖檔未放在 `public/` 也未在前端渲染（不會造成壞圖 `<img>`），僅回報確認是否屬尚未啟用之資產。 | C 要決定（資料狀態確認） | 未改 | — |

---

## 二、全站頁面檢查結果（1440×900 寬）

全程共檢查 53 個頁面／參數組合（涵蓋未登入、受保護轉址與 dev-only demo 參數），**Console 錯誤數 0、Uncaught Runtime 例外數 0、水平溢位（1440px）0 處**。

| 頁面／網址 | HTTP | Console / Runtime 錯誤 | 圖片載入 | 空狀態／互動／版面（1440px） | 備註 |
|---|---:|---:|---|---|---|
| `/`（未登入無目標、有本機目標、`?demo-plan=active`、`?demo-plan=empty`） | 200 | 0 | 6/6 正常 | 正常；本機目標建立→重整保留、卡片倒數與「登入後開始記錄進度」皆正常 | 通過 |
| `/subjects`、`/subjects/03_藥理`（含 `?demo-progress=1`）、`/subjects/07_內外` | 200 | 0 | — | 正常；14 條 demo 進度條與章節卡均無溢位 | 通過 |
| `/chapters/359`（考點地圖、題目瀏覽、`?demo-progress=1`、`?reveal=1`、範圍篩選、跨章收錄、匯出 PDF、比較表彈窗、`/k/` 知識面板） | 200 | 0 | — | 考點地圖無「整理中」、標示「歷年」；題目瀏覽顯示「主章 48 題・跨章收錄 104 題」；全域範圍縮至最近 3 年顯示「範圍內 9 題／歷年 48 題（主章）・跨章收錄 24／104 題」＋「看全部」；`/k/` 面板開關與 `Esc` 正常；比較表彈窗與「匯出本章 PDF」正常 | 修 QA-A3、QA-B1、QA-B2 |
| `/chapters/477?view=quiz` | 200 | 0 | 修後 7/7 考卷圖正常 | `105-2_PC_011`、`108-2_PC_051` 修後選項家系圖完整顯示 | 修 QA-A2 |
| `/chapters/359/quiz`、`/quiz`、`/quiz/03_藥理`、`/quiz/review`、`/quiz/paper/115-3/BM`（未登入） | 307 | 0 | — | 均正確轉址 `/?next=...` 並於首頁顯示「這個功能需要登入」提示與登入按鈕 | 通過 |
| `/learn`、`/learn/system/endocrine`、`/learn/type/drug`、`/learn/peds` | 200 | 0 | — | 正常 | 通過 |
| `/learn/diabetes`、`/learn/adrenal-glands`（含考題區、表格放大閱讀、圖片、「練本篇相關考題」連結） | 200 | 0 | 捲動後 2/2 SVG 正常；全站 171 張知識庫圖檔均存在 | 頁首有「依章節對照」、段落有「本段練習・N 題」、表格放大閱讀 modal 正常開關；「練本篇相關考題」未登入轉址 `/?next=/learn/diabetes/quiz` | 內文原始 ID 列 QA-C1 |
| `/k/diabetes`（直接開啟） | 200（stream redirect） | 0 | — | 自動導向 `/learn/diabetes` | 通過 |
| `/diseases`、`/diseases/糖尿病` | 200 | 0 | — | `/diseases` 導向首個疾病標籤；`/diseases/糖尿病` 題目與篩選正常 | 修 QA-A3、QA-B1；文案列 QA-C6 |
| `/tables`、`/tables?source=kb`、`/tables/[tableId]`、`/tables/knowledge/[tableId]` | 200 | 0 | — | 比較表與知識庫表格分頁切換、單張表格與「用到這張表的題目」正常 | 修 QA-A1、QA-B3 |
| `/search`、`?q=糖尿病`、`?q=113-1-基醫-4`、`?q=__no_such_term_qa__` | 200 | 0 | — | 搜「糖尿病」知識庫結果排第一；搜「113-1-基醫-4」精準命中該題；無結果空狀態顯示提示正常 | 「章節筆記」分頁列 QA-C3 |
| `/mock-exam`、`/mock-exam/select`、`/mock-exam/115-3/BM`（未登入） | 200（stream redirect） | 0 | — | 主站未登入均導回 `/?next=/mock-exam/...` | 通過 |
| `/print/questions?source=chapter&chapter=359`（含 `xchap=1&tables=1`）、`chapter=477`、`/print/tables?subject=07_內外`、`/print/tables/[tableId]` | 200 | 0 | 修後 7/7 考卷圖正常 | 列印工具列、題目與比較表排版無破損 | 修 QA-A1、QA-A2、QA-A3 |
| `/me` | 200 | 0 | — | 未登入卡、全域題目範圍（改「最近 3 年」→章節頁即時生效→切回「全部」正常）、閱讀設定與列表皆正常 | 通過 |
| `/stats`、`/mistakes`（未登入） | 307 | 0 | — | 正確轉址 `/?next=/stats`、`/?next=/mistakes` | 通過 |
| `/report` | 200 | 0 | — | 未登入顯示「登入後就能直接在網站上回報」提示與 Google 表單備援連結、隱私說明連結 | 標題差異列 QA-C4 |
| `/privacy` | 200 | 0 | — | 「考試目標（日期、範圍）」列與未登入刪除提示皆正確顯示 | 標題差異列 QA-C4 |
| `/plan`（未登入無目標、有本機目標、`?demo-plan=active`、`?demo-plan=unavailable`） | 200 | 0 | — | 本機目標檢視含修改／封存；`?demo-plan=active` 5 科進度、70 格考卷方格、展開範圍外 13 梯次、點擊格子選單正常；`?demo-plan=unavailable` 優雅降級 | 通過 |
| `/plan/new` | 200 | 0 | — | 預設下一次國考日（`2027-02-20`）、最近 5 年、5 考科全選、即時題數與卷數、不打字直接建立存入 `localStorage` 正常 | 通過 |
| 404（`/__nonexistent-qa-404`、`/learn/nonexistent-qa-slug`、`/chapters/999999`、`/diseases/nonexistent`、`/tables/nonexistent`） | 修後前兩者 **404**；後三者 streaming 200 + `next-error=not-found` | 0 | — | 均顯示中文「找不到這個頁面」畫面 | 修 QA-A4；按鈕列 QA-C2 |

---

## 三、站內連結檢查腳本（`scripts/check-links.mjs`）

已新增獨立無額外相依的 Node 腳本 `scripts/check-links.mjs`（commit `bb10dbc`），部署前或本機皆可重跑：

```bash
node scripts/check-links.mjs --base=http://localhost:3200
# 或對正式站／預覽站：
node scripts/check-links.mjs --base=https://<your-domain> --concurrency=8
```

修完所有 A／B 問題後的完整實跑結果（**exit 0 通過**）：

```text
站內連結檢查（http://localhost:3200）
==========================================
種子頁：32 頁｜去重總連結：858 個｜耗時：211.1s
200 OK：829｜307 Redirect：29｜異常：0
404 探針（/__qa-nonexistent-page-check）：HTTP 404 ✓
```

- 829 個 HTTP 200 連結均同時通過 Soft-404 檢查（0 個含 `name="next-error" content="not-found"` 或 `NEXT_HTTP_ERROR_FALLBACK;404`）。
- 29 個 HTTP 307 連結皆為預期之未登入受保護頁轉址（`/?next=...`）。

---

## 四、修前／修後截圖（1440×900 @2x，同資料夾）

| 問題 | 修前 | 修後 |
|---|---|---|
| **QA-A1 & QA-B3**（`/tables/tbl_virology_hepatitis_comparison`：原始 `**bold**`／`<br>` 與多餘「← 返回搜尋結果」） | `qa1-a1-table-before.png` | `qa1-a1-table-after.png` |
| **QA-A2**（`/chapters/477?view=quiz` `108-2_PC_051`：選項原始圖片 Markdown → 家系圖） | `qa1-a2-exam-img-before.png` | `qa1-a2-exam-img-after.png` |
| **QA-A3**（`/diseases/糖尿病` `106-1-基護行政-16`：承上題原始 Markdown 與內部 ID 清除） | `qa1-a3-followup-link-before.png` | `qa1-a3-followup-link-after.png` |
| **QA-A4**（`/__nonexistent-qa-404`：Soft-404 HTTP 200 誤亮首頁 → 真正 HTTP 404 頁） | `qa1-a4-404-before.png` | `qa1-a4-404-after.png` |

---

## 五、靜態檢查、邊界確認與環境收尾

- **資料邏輯邊界**：`git diff 95779c1..HEAD -- src/lib/data.ts src/lib/content/` 為 **0 行變動**（完全不干擾 S1 P2）。
- `npx next typegen && npx tsc --noEmit`：**通過（0 錯誤）**。
- `node scripts/check-ui.mjs`：**通過（0 新增違規）**
  ```text
  UI system 護欄(目前／基準)
       21 / 21    .tsx 內的色碼
        7 / 7     任意字級 text-[…]
       95 / 99    Tailwind 預設字級(text-xs／sm／lg／xl…) ↓ 減少
        6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
        1 / 1     shadow-*(不含 shadow-pop、shadow-none)
       27 / 27    Tailwind 預設色盤(含 white、black)
        3 / 4     引用 src/lib/ui.ts 的按鈕字串 ↓ 減少
        0 / 0     <div onClick>、<span onClick>
  ```
- `npx eslint <全部本次新增與修改檔案>`：**0 錯誤、0 警告**；全專案 `pnpm lint` 僅剩既有的 2 筆（`src/components/viewer/ViewerProvider.tsx` 1 error 與 `scripts/table-merge.mjs` 1 warning，與 D-4 基準相同）。
- `node scripts/supabase-usage-audit.mjs --strict`：**exit 0 通過**（總計 81 處呼叫，白名單外 0 處，本次未新增任何 Supabase 呼叫）。
- **環境收尾**：
  - port 3200 dev server：**已關閉**（`lsof -i :3200` 確認無殘留進程）。
  - `rnhighpass-quiz-d/.next`：**已刪除**。

---

## 六、本輪未登入無法實測之項目（待登入與 0018 套用後依實測清單走完）

以下 `docs/test-walkthrough.md` 段落需要真實 Google OAuth 登入態與資料庫個人資料讀寫（本次僅驗證未登入轉址或 `?demo-plan=active` 檢視，未動正式帳號資料）：

- `2-2`、`2-3`、`2-4`、`2-7`、`2-8`、`2-9`：登入後建目標／刷題／作答進度同步／錯題與收藏／學校考試（尚在規劃中）／歷年考題模擬交卷計分／刪除個人資料。
- `D-1～D-4` 清單第 1-5～1-6（登入同步與衝突保護）、第 5 節（`/quiz/paper/[paper]/[group]` 登入後只做未作答）、第 6 節（登入後「繼續」去處動態切換）、第 8-2～8-3（登入後執行刪除所有紀錄）。
