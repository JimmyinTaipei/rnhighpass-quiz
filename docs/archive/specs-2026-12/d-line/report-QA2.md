# QA-2 回報：C 類修正（C1／C2／C4／C5／C6）與 Lint 清零

> 日期：2026-12-05｜分支：`d-exam-mode`（基於 `main` `3bb7deb`）｜工作目錄：`../rnhighpass-quiz-d`
> 另含分章資料 repo 變更：`/Users/jimmy/Projects/多保命護理分章`（branch `main`，commit `205c311`，已由 S1 P3 `2793798` 納入匯出）
> 原則：每項獨立 commit（`QA：…`）、不動 `src/lib/data.ts` 與 `src/lib/content/`、不改作答流程、C3 與 C7 不處理。

---

## 一、項目總覽

| 項目 | 處理內容 | 狀態 | Commit |
|---|---|---|---|
| **C1（知識頁）** | 將 `content/knowledge/` 內所有純文字與 `references[].note`、`:::note` 標題的內部題號以 `src/lib/question-label.ts` 的 `sourceFromId()` 轉為網站顯示寫法（共 **89 篇、690 處**）；不碰 `::questions`、`[[...]]`、Markdown 連結、`{#id}` 與程式碼區塊。同步跑 `normalize-punctuation.py`（補齊轉成中文後需全形括號的 42 檔 274 行，再驗證 0 變動）與 `node scripts/build-knowledge.mjs`。 | **已完成** | `2a4dfcc`、`cbd8192` |
| **C1（比較表）** | 修改 `/Users/jimmy/Projects/多保命護理分章/tables/` 內 5 張表格來源 JSON 的純文字儲存格／`reason`（共 **5 張、6 處**），不動 `apply_to_ids`，未執行 `sync_all.py` 亦未手動改動 `public/content-data/tables.json`。 | **已完成** | `205c311`（`多保命護理分章`） |
| **C2（404 頁）** | `src/app/not-found.tsx` 於主站模式（`!isMockOnly()`）新增「搜尋」按鈕（導向 `/search`）；模擬考站（`SITE_MODE=mock`）維持只顯示「回首頁」。 | **已完成** | `fdfa300` |
| **C4（文案統一）** | `/report` 頁面標題與 `<h1>` 改「回報問題」，`/privacy` 頁面標題與 `<h1>` 改「隱私與資料」，與側欄及 `/me` 一致；頁面內文與隱私頁法律性條文皆未更動。 | **已完成** | `c53a15d` |
| **C5（分頁標題與 OG）** | 根 `layout.tsx` 預設標題改「多保命護理測驗網」、套用 `title.template: "%s｜多保命護理測驗"`（全形 `｜`、前後無空白）；補上 `/subjects`、`/subjects/[subjectId]`、`/chapters/[chapterId]`、`/diseases/[tag]`、`/tables/[tableId]` 的 `metadata`／`generateMetadata`（只用 `src/lib/data.ts` 既有函式）；統一全站其餘頁標題格式；保留模擬考站（`SITE_MODE=mock`）與 `mock-exam/layout.tsx` 原標題（`absolute: "多保命 護理師線上模擬考"`）；補上 Open Graph（`og:site_name`、`og:locale`、`og:type`，並由 Next.js 自動繼承每頁 `title` 與 `description` 成 `og:title`、`og:description` 供 LINE 分享預覽）。 | **已完成** | `bfd1574` |
| **C6（疾病頁）** | `DiseaseSidebar.tsx` 移除「示範清單（部分標籤）」，改為「常見疾病」；`/diseases/[tag]` 的「另有 N 篇相關知識頁」連結由 `/learn` 改為 `/search?q=<疾病名>&scope=knowledge`（透過既有 `searchHref({ q: tag, scope: "knowledge" })`）。 | **已完成** | `fdcf269` |
| **Lint 清零** | 修正 `src/components/viewer/ViewerProvider.tsx:58` 的 `react-hooks/set-state-in-effect` 錯誤，改以模組函式 `fetchViewer()` 於 `useEffect` 非同步 `.then()` 內更新狀態並補上 unmount 保護；`pnpm lint` 達 **0 error**。 | **已完成** | `1592254` |
| **C3、C7** | 依指示不處理。 | 略過 | — |

### 1-1. 各項改動檔案總覽

- **C1（知識頁，`2a4dfcc`、`cbd8192`）**：`content/knowledge/` 下 89 支 Markdown（含 `pediatric-endocrine.md:116` 的 `:::note[107-2-產兒-74 的選項 B]`）、對應產生的 `public/knowledge-data/articles/*.json`（89 檔）、`public/knowledge-data/search.json`、`src/data/knowledge/index.json`（均由 `node scripts/build-knowledge.mjs` 產生，未手改 `public/content-data/`）。
- **C1（比較表，`多保命護理分章` `205c311`）**：5 支 `tables/**/*.json`（已於 S1 P3 `2793798` 匯出上線）。
- **C2（404 頁，`fdfa300`）**：`src/app/not-found.tsx`。
- **C4（文案統一，`c53a15d`）**：`src/app/(site)/report/page.tsx`、`src/app/(site)/privacy/page.tsx`。
- **C5（分頁標題與 OG，`bfd1574`）**：`src/app/layout.tsx`、`src/app/(exam)/mock-exam/layout.tsx`、`src/app/(print)/print/{questions,tables,tables/[tableId]}/page.tsx`、`src/app/(site)/{subjects,subjects/[subjectId],chapters/[chapterId],diseases/[tag],tables,tables/[tableId],tables/knowledge/[tableId],learn/(browse)/peds,learn/(browse)/system/[id],learn/(browse)/type/[type],learn/[slug],learn/[slug]/quiz,search,me,mistakes,stats,report,privacy,plan,plan/new,quiz/review,quiz/paper/[paper]/[group],dev/ui}/page.tsx`（共 28 檔）。
- **C6（疾病頁，`fdcf269`）**：`src/components/reading/DiseaseSidebar.tsx`、`src/app/(site)/diseases/[tag]/page.tsx`。
- **Lint 清零（`1592254`）**：`src/components/viewer/ViewerProvider.tsx`。
- **QA-2 回報與截圖**：`docs/specs/d-line/report-QA2.md` 與 `docs/specs/d-line/qa2-*.png`（11 張）。

---

## 二、C1 轉換明細（知識頁 89 篇＋比較表 5 張）

> **篇數補充說明**：QA-1 初步掃描時僅統計出 42 篇；本輪改為遞迴掃描全站 404 篇建置後文章的所有節點（含收合中的「重點摘要／國考常考點」、巢狀子節點、`:::note` 提示框標題及前端實際渲染的 `references[].note`），共找到 **89 篇**（83 篇內文＋6 篇 `references[].note`，零重疊）、**690 處**，已全數使用 `src/lib/question-label.ts` 的 `sourceFromId()` 轉換。轉換完成後重新執行 `node scripts/build-knowledge.mjs` 並掃描全部 404 份 `public/knowledge-data/articles/*.json`（含 text 節點、callout `properties.title`、`references`），剩餘可見內部題號為 **0 處**。

### 2-1. 比較表來源 JSON（`/Users/jimmy/Projects/多保命護理分章`，commit `205c311`）

| # | 檔案 | `table_id` | 欄位 | 改動處數 | 轉換範例 |
|---|---|---|---|---:|---|
| 1 | `tables/00_共用/blood_transfusion_reactions.json` | `tbl_blood_transfusion_reactions` | `rows[5][4]` | 1 | `(114-2_MS_026)` → `（114-2-內外-26）` |
| 2 | `tables/02_病理/patho_cardiomyopathy_types.json` | `tbl_patho_cardiomyopathy_types` | `rows[1][3]` | 1 | `113-3_MS_016` → `113-3-內外-16` |
| 3 | `tables/08_產科/OP_prenatal_exercises.json` | `tbl_OP_prenatal_exercises` | `rows[6][1]` | 1 | `(110-2_OP_010)` → `（110-2-產兒-10）` |
| 4 | `tables/08_產科/obstetrics_oogenesis_meiosis.json` | `tbl_obstetrics_oogenesis_meiosis` | `reason` | 2 | `105-2_OP_007`、`105-1_OP_006` → `105-2-產兒-7`、`105-1-產兒-6` |
| 5 | `tables/09_兒科/peds_developmental_hospital_stress.json` | `tbl_peds_developmental_hospital_stress` | `rows[3][2]` | 1 | `108-2_OP_041` → `108-2-產兒-41` |
| **合計** | **5 張** | | | **6** | |

### 2-2. 知識頁 Markdown（`rnhighpass-quiz-d`，commits `2a4dfcc`、`cbd8192`）

| # | 檔案 | 位置 | 改動處數 |
|---|---|---|---:|
| 1 | `content/knowledge/admin/nursing-workload-productivity.md` | 內文 | 1 |
| 2 | `content/knowledge/care/activity-immobility.md` | 內文 | 34 |
| 3 | `content/knowledge/care/asepsis-sterilization.md` | 內文 | 4 |
| 4 | `content/knowledge/care/child-growth-development.md` | 內文 | 1 |
| 5 | `content/knowledge/care/documentation-orders.md` | 內文 | 34 |
| 6 | `content/knowledge/care/end-of-life-care.md` | 內文 | 1 |
| 7 | `content/knowledge/care/environmental-food-hygiene.md` | frontmatter `references[].note` | 3 |
| 8 | `content/knowledge/care/epidemiology.md` | frontmatter `references[].note` | 1 |
| 9 | `content/knowledge/care/family-nursing.md` | frontmatter `references[].note` | 1 |
| 10 | `content/knowledge/care/group-family-therapy.md` | 內文 | 1 |
| 11 | `content/knowledge/care/hospitalized-child.md` | 內文 | 1 |
| 12 | `content/knowledge/care/immunization.md` | 內文 | 1 |
| 13 | `content/knowledge/care/individual-cognitive-behavioral-therapy.md` | 內文 | 1 |
| 14 | `content/knowledge/care/infection-control.md` | 內文 | 1 |
| 15 | `content/knowledge/care/infertility.md` | 內文 | 1 |
| 16 | `content/knowledge/care/maternal-child-health.md` | frontmatter `references[].note` | 1 |
| 17 | `content/knowledge/care/nursing-concepts-health.md` | 內文 | 37 |
| 18 | `content/knowledge/care/nursing-process.md` | 內文 | 44 |
| 19 | `content/knowledge/care/nutrition-assessment-diets.md` | 內文 | 40 |
| 20 | `content/knowledge/care/observation-communication.md` | 內文 | 37 |
| 21 | `content/knowledge/care/older-adult-chronic-disease.md` | frontmatter `references[].note` | 1 |
| 22 | `content/knowledge/care/pain-management.md` | 內文 | 3 |
| 23 | `content/knowledge/care/patient-safety-environment.md` | 內文 | 9 |
| 24 | `content/knowledge/care/pediatric-injuries.md` | 內文 | 1 |
| 25 | `content/knowledge/care/prenatal-care.md` | 內文 | 1 |
| 26 | `content/knowledge/care/psychiatric-nursing-foundations.md` | frontmatter `references[].note` | 1 |
| 27 | `content/knowledge/care/psychodynamic-theories.md` | 內文 | 1 |
| 28 | `content/knowledge/care/sleep-rest.md` | 內文 | 9 |
| 29 | `content/knowledge/care/transfusion-reactions.md` | 內文 | 1 |
| 30 | `content/knowledge/disease/alcohol-use-disorder.md` | 內文 | 1 |
| 31 | `content/knowledge/disease/anemias.md` | 內文 | 2 |
| 32 | `content/knowledge/disease/arrhythmias.md` | 內文 | 2 |
| 33 | `content/knowledge/disease/burns.md` | 內文 | 8 |
| 34 | `content/knowledge/disease/delirium.md` | 內文 | 1 |
| 35 | `content/knowledge/disease/dementia.md` | 內文 | 2 |
| 36 | `content/knowledge/disease/diabetes-insipidus-siadh.md` | 內文 | 1 |
| 37 | `content/knowledge/disease/fractures.md` | 內文 | 6 |
| 38 | `content/knowledge/disease/heart-failure.md` | 內文 | 1 |
| 39 | `content/knowledge/disease/hiv-aids.md` | 內文 | 8 |
| 40 | `content/knowledge/disease/leukemia.md` | 內文 | 2 |
| 41 | `content/knowledge/disease/liver-cirrhosis.md` | 內文 | 2 |
| 42 | `content/knowledge/disease/lower-gi-disorders.md` | 內文 | 2 |
| 43 | `content/knowledge/disease/pediatric-endocrine.md` | 內文（含 `:::note` 提示框標題 1 處） | 2 |
| 44 | `content/knowledge/disease/pediatric-gi.md` | 內文 | 1 |
| 45 | `content/knowledge/disease/pressure-injury.md` | 內文 | 21 |
| 46 | `content/knowledge/disease/tuberculosis.md` | 內文 | 1 |
| 47 | `content/knowledge/disease/upper-gi-disorders.md` | 內文 | 2 |
| 48 | `content/knowledge/disease/vector-borne-zoonotic.md` | 內文 | 1 |
| 49 | `content/knowledge/drug/antibiotics-overview.md` | 內文 | 2 |
| 50 | `content/knowledge/drug/anticoagulants.md` | 內文 | 2 |
| 51 | `content/knowledge/drug/antifungals.md` | 內文 | 6 |
| 52 | `content/knowledge/drug/antiparasitics.md` | 內文 | 2 |
| 53 | `content/knowledge/drug/antivirals.md` | 內文 | 1 |
| 54 | `content/knowledge/drug/anxiolytics-hypnotics.md` | 內文 | 1 |
| 55 | `content/knowledge/drug/asthma-drugs.md` | 內文 | 1 |
| 56 | `content/knowledge/drug/cns-stimulants.md` | 內文 | 1 |
| 57 | `content/knowledge/drug/digoxin.md` | 內文 | 1 |
| 58 | `content/knowledge/drug/gi-drugs.md` | 內文 | 1 |
| 59 | `content/knowledge/drug/hematinics.md` | 內文 | 1 |
| 60 | `content/knowledge/lab/complete-blood-count.md` | 內文 | 1 |
| 61 | `content/knowledge/lab/culture-and-sensitivity.md` | 內文 | 1 |
| 62 | `content/knowledge/lab/gi-diagnostic-procedures.md` | 內文 | 1 |
| 63 | `content/knowledge/lab/renal-function-tests.md` | 內文 | 4 |
| 64 | `content/knowledge/lab/urinalysis.md` | 內文 | 2 |
| 65 | `content/knowledge/lab/urologic-diagnostic-procedures.md` | 內文 | 1 |
| 66 | `content/knowledge/pathogen/candida.md` | 內文 | 1 |
| 67 | `content/knowledge/pathogen/helminths-ectoparasites.md` | 內文 | 1 |
| 68 | `content/knowledge/pathogen/rna-viruses.md` | 內文 | 1 |
| 69 | `content/knowledge/physiology/adrenal-glands.md` | 內文 | 1 |
| 70 | `content/knowledge/physiology/edema-shock.md` | 內文 | 1 |
| 71 | `content/knowledge/physiology/fluid-electrolytes.md` | 內文 | 1 |
| 72 | `content/knowledge/physiology/gi-anatomy-physiology.md` | 內文 | 1 |
| 73 | `content/knowledge/physiology/kidney-urinary-physiology.md` | 內文 | 1 |
| 74 | `content/knowledge/physiology/liver-biliary-pancreas.md` | 內文 | 1 |
| 75 | `content/knowledge/physiology/microbial-pathogenesis.md` | 內文 | 1 |
| 76 | `content/knowledge/physiology/skeletal-system.md` | 內文 | 3 |
| 77 | `content/knowledge/procedure/admission-discharge-specimens.md` | 內文 | 26 |
| 78 | `content/knowledge/procedure/airway-clearance.md` | 內文 | 1 |
| 79 | `content/knowledge/procedure/bandaging.md` | 內文 | 37 |
| 80 | `content/knowledge/procedure/bowel-elimination.md` | 內文 | 53 |
| 81 | `content/knowledge/procedure/cpr.md` | 內文 | 5 |
| 82 | `content/knowledge/procedure/enteral-parenteral-nutrition.md` | 內文 | 31 |
| 83 | `content/knowledge/procedure/heat-cold-therapy.md` | 內文 | 65 |
| 84 | `content/knowledge/procedure/hygiene-comfort-care.md` | 內文 | 26 |
| 85 | `content/knowledge/procedure/injections.md` | 內文 | 2 |
| 86 | `content/knowledge/procedure/iv-therapy.md` | 內文 | 1 |
| 87 | `content/knowledge/procedure/medication-administration-principles.md` | 內文 | 2 |
| 88 | `content/knowledge/procedure/positioning-body-mechanics.md` | 內文 | 26 |
| 89 | `content/knowledge/procedure/urinary-elimination.md` | 內文 | 35 |
| **合計** | **89 篇** | | **690** |

### 2-3. 建議供 Opus 決定是否改為可點連結的位置（本次皆維持純文字、未加連結）

目前網站尚無單題獨立路由（`/questions/[id]`），僅有 `/search?q=<顯示題號>` 與段落底部的 `::questions{ids="..."}`。整理三類出現情境供後續評估：

1. **點名討論「舊答案／送分／選項爭議」的特定題號（建議優先評估）**：例如 `care/asepsis-sterilization.md`（`108-1-基護行政-11` 等 4 題）、`disease/pediatric-endocrine.md`（`107-2-產兒-74`）、`physiology/adrenal-glands.md`（`110-2-基醫-27`）、`care/group-family-therapy.md`（`108-2-精社-11`）、`care/individual-cognitive-behavioral-therapy.md`（`111-1-精社-12`）、`admin/nursing-workload-productivity.md`（`115-1-基護行政-47`）、`disease/hiv-aids.md`（8 處舊指引考題）、`procedure/cpr.md`（5 處舊版指引考題）。讀者看到爭議說明時最常想直接點去看原題幹與選項，未來若有單題頁或統一導向 `/search?q=<題號>&scope=questions` 會很實用。
2. **比較表內文／`reason` 點名考題**：`tbl_patho_cardiomyopathy_types`（`113-3-內外-16`）、`tbl_obstetrics_oogenesis_meiosis`（`105-2-產兒-7`、`105-1-產兒-6`）等 5 張表共 6 處；表格頁下方已有「用到這張表的題目」章節分佈，是否需要在儲存格內直接加連結可再決定。
3. **`### 國考常考點` 內高密度括號附註題號（建議維持純文字）**：如 `heat-cold-therapy.md`（65 處）、`bowel-elimination.md`（53 處）、`nursing-process.md`（44 處）、`nutrition-assessment-diets.md`（40 處）、`urinary-elimination.md`（35 處）等，一行常帶 3–5 個題號，做成連結會過度干擾閱讀，段落下方已有 `::questions` 可直接練題。

---

## 三、C5 分頁標題與 Open Graph 實測結果

於本機 `http://localhost:3200` 模擬爬蟲抓取 HTML `<head>` 實測（共驗證 11 條路由，全部同時具備 `<title>`、`description`、`og:title`、`og:description`、`og:site_name="多保命護理測驗"`、`og:locale="zh_TW"`、`og:type="website"`）：

| 路由 | `<title>` 與 `og:title` | `og:description` |
|---|---|---|
| `/` | `多保命護理測驗網` | `護理國考分章筆記與線上測驗` |
| `/subjects` | `科目｜多保命護理測驗` | `依護理國考科目與章節瀏覽歷屆考題與考點整理` |
| `/subjects/03_藥理` | `藥理｜多保命護理測驗` | `藥理各章節護理國考題目與考點整理` |
| `/chapters/359` | `藥理 Ch03 中樞神經與精神科藥物｜多保命護理測驗` | `藥理 Ch03 中樞神經與精神科藥物護理國考考點地圖與歷屆題目整理` |
| `/diseases/糖尿病` | `糖尿病｜多保命護理測驗` | `糖尿病相關護理國考歷屆考題與知識庫整理` |
| `/tables/tbl_virology_hepatitis_comparison` | `A、B、C、D、E 五型肝炎病毒特性與臨床比較｜多保命護理測驗` | 該比較表 `reason` 說明 |
| `/learn/diabetes` | `糖尿病｜多保命護理測驗` | 該知識頁 frontmatter `summary` 摘要 |
| `/report` | `回報問題｜多保命護理測驗` | `護理國考分章筆記與線上測驗` |
| `/privacy` | `隱私與資料｜多保命護理測驗` | `護理國考分章筆記與線上測驗` |
| `/search` | `搜尋｜多保命護理測驗` | `護理國考分章筆記與線上測驗` |
| `/plan` | `國考目標｜多保命護理測驗` | `護理國考分章筆記與線上測驗` |

- **模擬考站保護**：`src/app/layout.tsx` 的 `generateMetadata()` 在 `isMockOnly()` 為真時維持原本設定（`多保命 護理國考題庫`），且 `src/app/(exam)/mock-exam/layout.tsx` 改用 `title: { absolute: "多保命 護理師線上模擬考" }`，確保不論在模擬考站或主站進入模擬考都不會被加上 `｜多保命護理測驗`。

---

## 四、C6 側欄短詞與連結說明

- **側欄短詞**：`src/components/reading/DiseaseSidebar.tsx` 原文字「示範清單（部分標籤）」改為 **「常見疾病」**。原因：上方標題已是「依疾病瀏覽」，而清單由 `getDiseaseTagSample(30)` 取出題數最多的前 30 個疾病標籤，寫「常見疾病」簡短且誠實反映內容，也不再帶有未完成的 demo 感。
- **相關知識頁連結**：`/diseases/[tag]` 內的「另有 N 篇相關知識頁(藥物、檢驗)」改為 `searchHref({ q: tag, scope: "knowledge" })`（實測 `/diseases/糖尿病` 產出 `/search?q=%E7%B3%96%E5%B0%BF%E7%97%85&scope=knowledge`），可直接帶入疾病名並鎖定「知識庫」類型篩選。

---

## 五、修前／修後截圖（1440×900 @2x，同資料夾）

| 項目 | 修前 | 修後 |
|---|---|---|
| **C1 知識頁段落**（`/learn/asepsis-sterilization#terminal-disinfection`：`108-1_FA_011` 等 4 題 → `108-1-基護行政-11` 等） | `qa2-c1-knowledge-before.png` | `qa2-c1-knowledge-after.png` |
| **C1 知識頁補漏**（`/learn/pediatric-endocrine` 提示框：`107-2_OP_074 的選項 B` → `107-2-產兒-74 的選項 B`） | `qa2-c1-pediatric-endocrine-before.png` | `qa2-c1-pediatric-endocrine-after.png` |
| **C2 404 頁**（`/__nonexistent-qa-404`：補上「搜尋」按鈕） | `qa2-c2-404-before.png` | `qa2-c2-404-after.png` |
| **C4 文案統一**（`/report` 標題「回報問題」、`/privacy` 標題「隱私與資料」，與側欄一致） | — | `qa2-c4-report-after.png`、`qa2-c4-privacy-after.png` |
| **C5 頁面與分頁標題**（`/subjects` 頁面；13 個代表頁 `<title>`／`og:title` 實測原始輸出見第六節） | — | `qa2-c5-subjects-after.png` |
| **C6 疾病頁側欄**（`/diseases/糖尿病`：「示範清單（部分標籤）」→「常見疾病」） | `qa2-c6-disease-sidebar-before.png` | `qa2-c6-disease-sidebar-after.png` |

---

## 六、驗收結果與原始輸出

### 6-1. 邊界與 C1 殘留掃描

- `git diff main..HEAD -- src/lib/data.ts src/lib/content/ public/content-data/`：**0 行變動**；未改作答流程、未套 migration、未動 Supabase 正式庫。
- `node scripts/build-knowledge.mjs` 與 `content/knowledge/**/*.md` 嚴格掃描（排除 `ids="..."`、`{#id}`、Markdown 連結與 URL 後檢查 `\d{2,3}-\d+(?:_[a-zA-Z]+)?_[A-Za-z]{2,}_\d{1,3}`）：

```text
知識庫:404 篇、5870 個知識點、4021 條連結、62 個嵌入、3158 個考題欄位
章節對照:401 篇有寫、涵蓋 660/660 個有題目的 H2、162/162 章全部涵蓋、1 章有考點精華
靜態內容檢查:version.json 與 quiz-index.json 題數一致(9210 題)
Strict scan remaining plain-text internal IDs: 0
```

### 6-2. `npx next typegen` 與 `npx tsc --noEmit`

```text
=== npx next typegen ===
Generating route types...
✓ Types generated successfully
=== npx tsc --noEmit ===
tsc exit: 0
```

### 6-3. `pnpm lint`

```text
$ eslint

/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-d/scripts/table-merge.mjs
  34:3  warning  'normalizeCell' is defined but never used  @typescript-eslint/no-unused-vars

✖ 1 problem (0 errors, 1 warning)
```

### 6-4. `node scripts/check-ui.mjs`

```text
UI system 護欄(目前／基準)
     21 / 21    .tsx 內的色碼
      7 / 7     任意字級 text-[…]
     94 / 99    Tailwind 預設字級(text-xs／sm／lg／xl…) ↓ 減少
      6 / 6     預設或任意圓角(rounded、rounded-md、rounded-[…]…)
      1 / 1     shadow-*(不含 shadow-pop、shadow-none)
     27 / 27    Tailwind 預設色盤(含 white、black)
      3 / 4     引用 src/lib/ui.ts 的按鈕字串 ↓ 減少
      0 / 0     <div onClick>、<span onClick>

有項目減少了，跑 node scripts/check-ui.mjs --update 更新基準
```

### 6-5. `node scripts/supabase-usage-audit.mjs --strict`

```text
Supabase 查詢盤點（src/）
========================
總計：49 處呼叫（橫跨 8 個檔案）｜內容表 0｜個人資料 37｜管理 12

## 1. 內容表（content） — 0 項、0 處
  （無）

## 2. 個人資料表／函式（user） — 10 項、37 處
  error_reports (4), record_answers (1), user_activity (2), user_answers (1),
  user_favorites (5), user_knowledge_favorites (5), user_last_visit (3),
  user_paper_state (2), user_plans (9), user_table_favorites (5)

## 3. 管理（admin） — 8 項、12 處
  admin_content_heat (1), admin_edit_log (1), admin_hardest_questions (1),
  admin_site_totals (1), admin_usage_daily (1), admin_user_summary (1),
  admins (2), content_edits (4)

## Strict 檢查結果
✓ 通過：白名單外沒有任何內容表（或未分類）Supabase 呼叫。
```

### 6-6. `node scripts/verify-static-content.mjs --quick`

```text
S1 P3 靜態內容驗證報告（純離線，不連 Supabase）
==================================================
模式：quick｜範圍：data + pages

## 一、靜態檔完整性驗證（public/content-data）

  [PASS] 檔案與 SHA-256 核對             300/300 檔完全相符
  [PASS] quiz-index.json 題數同步        9210 題 == 9210 題
  [PASS] 總大小與單檔上限                57.09 MB（最大 meta.json 671.0 KB）

## 二、資料層 32 函式與跨檔一致性驗證（mode=quick）

  [PASS] getSubjects                      1/1 通過
  [PASS] getSubject                       4/4 通過
  [PASS] getChapters                      3/3 通過
  [PASS] getAllChapters                   1/1 通過
  [PASS] getQuestionCountsByChapter       4/4 通過
  [PASS] getCardCountsByChapter           4/4 通過
  [PASS] getAllChapterQuestionCounts      1/1 通過
  [PASS] getAllChapterCardCounts          1/1 通過
  [PASS] getExamSittings                  1/1 通過
  [PASS] getTableChapterCounts            1/1 通過
  [PASS] getExamPapers                    1/1 通過
  [PASS] getChapter                       6/6 通過
  [PASS] getTopics                        5/5 通過
  [PASS] getTopicLinks                    3/3 通過
  [PASS] getTopicChapterMap               1/1 通過
  [PASS] getQuestionsByTopicIds           5/5 通過
  [PASS] getQuestionRefsByTopicIds        5/5 通過
  [PASS] getCardsByChapter                5/5 通過
  [PASS] getChapterTreeNodes              5/5 通過
  [PASS] chapters↔papers cross-check      5/5 通過
  [PASS] getTagsForQuestions              5/5 通過
  [PASS] getDiseaseTagsForQuestions       5/5 通過
  [PASS] getOtherChaptersForQuestions     5/5 通過
  [PASS] getTablesForQuestions            5/5 通過
  [PASS] getQuestionsByIds (by paper)     3/3 通過
  [PASS] getQuestionMetaByIds (by paper)  3/3 通過
  [PASS] getMockExamPaper (by paper)      3/3 通過
  [PASS] getAllTables                     1/1 通過
  [PASS] getTable                         9/9 通過
  [PASS] getQuestionsForTable             8/8 通過
  [PASS] getDiseaseTagSample              3/3 通過
  [PASS] getQuestionsByDiseaseTag         10/10 通過
  [PASS] getQuestionsForScope             5/5 通過

資料層總計：33 項檢查、127/127 組通過、0 組失敗

## 三、頁面渲染驗證（11 頁，port 3100，純靜態模式，無 CONTENT_SOURCE）

  [PASS] /  — 200 (99,314B)
  [PASS] /subjects/07_%E5%85%A7%E5%A4%96  — 200 (84,043B)
  [PASS] /chapters/417?view=quiz  — 200 (2,022,368B)
  [PASS] /chapters/417/quiz  — 307 → /?next=%2Fchapters%2F417%2Fquiz
  [PASS] /tables  — 200 (288,352B)
  [PASS] /tables/tbl_virology_hepatitis_comparison  — 200 (83,496B)
  [PASS] /diseases/%E7%B3%96%E5%B0%BF%E7%97%85  — 200 (522,684B)
  [PASS] /learn/diabetes  — 200 (1,835,834B)
  [PASS] /print/questions?source=chapter&chapter=417  — 200 (1,069,017B)
  [PASS] /quiz  — 307 → /?next=%2Fquiz
  [PASS] /api/tables/tbl_virology_hepatitis_comparison  — 200 (1,033B)

頁面渲染總計：11/11 頁通過、0 頁失敗

✓ 全部驗證通過（0 差異／0 失敗）
```

### 6-7. `node scripts/check-links.mjs`

```text
種子頁完成（32 頁），爬出一層去重連結 827 個…
站內連結檢查（http://localhost:3200）
==========================================
種子頁：32 頁｜去重總連結：859 個｜耗時：682.8s
200 OK：830｜307 Redirect：29｜異常：0
404 探針（/__qa-nonexistent-page-check）：HTTP 404 ✓
```

### 6-8. C5 代表頁 `<title>` 與 `og:title` 實測原始輸出（13 頁）

```text
/ [200] | <title>=多保命護理測驗網 | og:title=多保命護理測驗網
/subjects [200] | <title>=科目｜多保命護理測驗 | og:title=科目｜多保命護理測驗
/subjects/03_藥理 [200] | <title>=藥理｜多保命護理測驗 | og:title=藥理｜多保命護理測驗
/chapters/359 [200] | <title>=藥理 Ch03 中樞神經與精神科藥物｜多保命護理測驗 | og:title=藥理 Ch03 中樞神經與精神科藥物｜多保命護理測驗
/diseases/糖尿病 [200] | <title>=糖尿病｜多保命護理測驗 | og:title=糖尿病｜多保命護理測驗
/learn [200] | <title>=知識庫｜多保命護理測驗 | og:title=知識庫｜多保命護理測驗
/learn/diabetes [200] | <title>=糖尿病｜多保命護理測驗 | og:title=糖尿病｜多保命護理測驗
/tables [200] | <title>=比較表｜多保命護理測驗 | og:title=比較表｜多保命護理測驗
/tables/tbl_virology_hepatitis_comparison [200] | <title>=A、B、C、D、E 五型肝炎病毒特性與臨床比較｜多保命護理測驗 | og:title=A、B、C、D、E 五型肝炎病毒特性與臨床比較｜多保命護理測驗
/search [200] | <title>=搜尋｜多保命護理測驗 | og:title=搜尋｜多保命護理測驗
/report [200] | <title>=回報問題｜多保命護理測驗 | og:title=回報問題｜多保命護理測驗
/privacy [200] | <title>=隱私與資料｜多保命護理測驗 | og:title=隱私與資料｜多保命護理測驗
/plan [200] | <title>=國考目標｜多保命護理測驗 | og:title=國考目標｜多保命護理測驗
```

---

## 七、需 Opus 或使用者決定的事項

1. **C1 內文點名題號是否加連結**（詳見第 2-3 節）：爭議／送分題討論（如 `107-2-產兒-74`、`110-2-基醫-27`）未來是否要做成可點連結（導向 `/search?q=<題號>&scope=questions` 或未來的單題頁）；高密度常考點建議維持純文字。
2. **首頁預設 `<title>` 用詞**：目前 `/` 為「`多保命護理測驗網`」，子頁模板為「`頁名｜多保命護理測驗`」（無「網」字），請確認首頁是否維持「多保命護理測驗網」或同步改為「多保命護理測驗」。
3. **UI 護欄基準更新**：`check-ui.mjs` 顯示兩項已低於基準（Tailwind 預設字級 94/99、`src/lib/ui.ts` 按鈕字串 3/4），是否由 Opus 合併後再統一執行 `node scripts/check-ui.mjs --update` 收緊基準。
4. **環境收尾**：
   - port 3200／3100 dev server：已關閉（無殘留進程）。
   - `rnhighpass-quiz-d/.next`：已刪除。
