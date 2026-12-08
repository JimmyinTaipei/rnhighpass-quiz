# 10c 回報：驗證腳本對齊與正式環境 `/dev/*` 回 404（R1 C-6、A-8）

- **分支**：`r1-fix-10c`（自 `r1-fix-10b` `2be4faf` 開出）
- **對應問題**：`docs/specs/reports/report-R1-2026-12-07.md` C-6、A-8
- **日期**：2026-12-07

## 1. 改了哪些檔

- `scripts/verify-static-content.mjs`：
  - `chapters↔papers cross-check` 的 `strip()` 對齊 `src/lib/content/static-source.ts` 的 `toQuestion()`：篩出 `source_kind === "scanned_exam" && option_letter === null` 並依 `Intl.Collator("en-US")` 排序檔名，有圖時保留 `images` 陣列、無圖時移除，不再無條件刪除 `images`。
  - 頁面驗證 `verifyPages()` 匯入 `src/lib/table-pairs.ts` 的 `favoriteTableIdForPdf()`（並補齊 `installTsHooks()` 對 `with { type: "json" }` 的 `format: "json"` 處理），`/api/tables/[tableId]` 比對對齊 `{ ...expectedTable, favoriteId: favoriteTableIdForPdf(expectedTable.id) }`。未改動任何網站程式去配合腳本。
- `src/proxy.ts`：於 `NODE_ENV === "production"` 時，對 `/dev` 與 `/dev/*` 直接回傳 HTTP `404`（`Not Found`，`text/plain`），不渲染頁面、不走 `(site)/loading.tsx`（消除 soft-404 與 `<title>` 露出）、也不刷新 Supabase session；開發環境照舊，`/admin/*` 不動。
- `scripts/lib/auth-redirects.test.mjs`：新增單元測試驗證 `NODE_ENV=production` 時 `/dev`、`/dev/ui`、`/dev/favorites`、`/dev/mistakes` 皆直接回 `404` 且 0 次 Supabase 呼叫、`/admin/reports` 不受影響，以及 `NODE_ENV=development` 時 `/dev/ui` 正常放行。
- `docs/specs/reports/report-10c.md`：本回報文件。

## 2. 驗收逐項結果

### `node scripts/verify-static-content.mjs`（完整模式，0 失敗）

```text
S1 P3 靜態內容驗證報告（純離線，不連 Supabase）
==================================================
模式：full｜範圍：data + pages

## 一、靜態檔完整性驗證（public/content-data）

  [PASS] 檔案與 SHA-256 核對             300/300 檔完全相符
  [PASS] quiz-index.json 題數同步        9210 題 == 9210 題
  [PASS] 總大小與單檔上限                55.71 MB（最大 meta.json 682.1 KB）

## 二、資料層 32 函式與跨檔一致性驗證（mode=full）

  [PASS] getSubjects                      1/1 通過
  [PASS] getSubject                       12/12 通過
  [PASS] getChapters                      11/11 通過
  [PASS] getAllChapters                   1/1 通過
  [PASS] getQuestionCountsByChapter       12/12 通過
  [PASS] getAllChapterQuestionCounts      1/1 通過
  [PASS] getExamSittings                  1/1 通過
  [PASS] getTableChapterCounts            1/1 通過
  [PASS] getExamPapers                    1/1 通過
  [PASS] getChapter                       163/163 通過
  [PASS] getTopics                        162/162 通過
  [PASS] getTopicLinks                    162/162 通過
  [PASS] getTopicChapterMap               11/11 通過
  [PASS] getQuestionsByTopicIds           162/162 通過
  [PASS] getQuestionRefsByTopicIds        162/162 通過
  [PASS] getChapterTreeNodes              162/162 通過
  [PASS] chapters↔papers cross-check      162/162 通過
  [PASS] getTagsForQuestions              162/162 通過
  [PASS] getDiseaseTagsForQuestions       162/162 通過
  [PASS] getOtherChaptersForQuestions     162/162 通過
  [PASS] getTablesForQuestions            162/162 通過
  [PASS] getQuestionsByIds (by paper)     135/135 通過
  [PASS] getQuestionMetaByIds (by paper)  135/135 通過
  [PASS] getMockExamPaper (by paper)      135/135 通過
  [PASS] getAllTables                     1/1 通過
  [PASS] getTable                         385/385 通過
  [PASS] getQuestionsForTable             384/384 通過
  [PASS] getDiseaseTagSample              3/3 通過
  [PASS] getQuestionsByDiseaseTag         1155/1155 通過
  [PASS] getQuestionsForScope             30/30 通過

資料層總計：30 項檢查、4198/4198 組通過、0 組失敗

## 三、頁面渲染驗證（38 頁，port 3100，純靜態模式，無 CONTENT_SOURCE）

  [PASS] /  — 200 (101,116B)
  [PASS] /subjects/07_%E5%85%A7%E5%A4%96  — 200 (92,926B)
  [PASS] /subjects/08_%E7%94%A2%E7%A7%91  — 200 (84,533B)
  [PASS] /subjects/01_%E7%94%9F%E8%A7%A3  — 200 (86,519B)
  [PASS] /chapters/417  — 200 (610,143B)
  [PASS] /chapters/423  — 200 (1,109,601B)
  [PASS] /chapters/418  — 200 (778,103B)
  [PASS] /chapters/417?view=quiz  — 200 (2,341,604B)
  [PASS] /chapters/423?view=quiz  — 200 (2,875,853B)
  [PASS] /chapters/418?view=quiz  — 200 (2,718,876B)
  [PASS] /chapters/325  — 200 (257,385B)
  [PASS] /chapters/339  — 200 (172,215B)
  [PASS] /chapters/357  — 200 (250,599B)
  [PASS] /chapters/370  — 200 (206,388B)
  [PASS] /chapters/385  — 200 (253,404B)
  [PASS] /chapters/403  — 200 (194,330B)
  [PASS] /chapters/411  — 200 (192,879B)
  [PASS] /chapters/417/quiz  — 307 → /?next=%2Fchapters%2F417%2Fquiz
  [PASS] /chapters/423/quiz  — 307 → /?next=%2Fchapters%2F423%2Fquiz
  [PASS] /chapters/418/quiz  — 307 → /?next=%2Fchapters%2F418%2Fquiz
  [PASS] /tables  — 200 (289,409B)
  [PASS] /tables/tbl_virology_hepatitis_comparison  — 200 (85,739B)
  [PASS] /tables/tbl_%E7%94%9F%E8%A7%A3Ch05_neurotransmitters_and_diseases  — 200 (82,532B)
  [PASS] /tables/tbl_virology_herpesviridae_family  — 200 (92,075B)
  [PASS] /tables/tbl_GI_AbdominalSigns  — 200 (79,543B)
  [PASS] /tables/tbl_psy_bipolar_mania_vs_depression  — 200 (75,082B)
  [PASS] /diseases/%E7%B3%96%E5%B0%BF%E7%97%85  — 200 (524,522B)
  [PASS] /diseases/%E4%BE%BF%E7%A7%98  — 200 (482,379B)
  [PASS] /diseases/%E4%B9%B3%E7%99%8C  — 200 (462,582B)
  [PASS] /learn/schizophrenia  — 200 (844,687B)
  [PASS] /learn/diabetes  — 200 (871,004B)
  [PASS] /learn/non-parenteral-medication  — 200 (254,796B)
  [PASS] /learn/labor-process  — 200 (388,735B)
  [PASS] /learn/medication-administration-principles  — 200 (471,672B)
  [PASS] /print/questions?source=chapter&chapter=417&xchap=1&tables=1  — 200 (1,440,904B)
  [PASS] /print/tables?subject=07_%E5%85%A7%E5%A4%96  — 200 (915,499B)
  [PASS] /quiz  — 307 → /?next=%2Fquiz
  [PASS] /api/tables/tbl_virology_hepatitis_comparison  — 200 (1,087B)

頁面渲染總計：38/38 頁通過、0 頁失敗

✓ 全部驗證通過（0 差異／0 失敗）
```

### `/dev/ui` 開發環境與 `/dev/*` 正式環境 404 驗證
- 本機 dev（`http://localhost:3200/dev/ui`）：`HTTP 200`（165,395 B，0 錯誤邊界），正常可開。
- 單元測試（`node --test scripts/lib/*.test.mjs`）：**36/36 通過**，確認 `NODE_ENV=production` 時 `/dev`、`/dev/ui`、`/dev/favorites`、`/dev/mistakes` 皆由 `proxy.ts` 直接回傳 `404`（不呼叫 Supabase），`/admin/reports` 維持原狀。

## 3. 靜態檢查

- `pnpm lint`：0 errors、1 warning（既有 `scripts/table-merge.mjs:34` `normalizeCell` unused）。
- `npx tsc --noEmit`：0 errors。
- `node scripts/check-ui.mjs`：通過（無任何項目超出基準；深色模式兩組宣告一致）。
- `node scripts/supabase-usage-audit.mjs --strict`：通過（總計 59 處、0 新增查詢、內容表 0 處）。

## 4. 3,000 人時的讀寫量

- **0 新增 Supabase 讀寫**；正式環境存取 `/dev/*` 在進入 Supabase `getClaims()` 前即直接回 404，減少無效運算。

## 5. 跟規格不同的地方與原因

- 無；完全依規格實作。

## 6. 需要 Opus 或使用者決定的事

- 無；部署後可於正式站以 `curl -sI https://quiz.rnhighpass.com/dev/ui` 抽查確認回傳真正 HTTP `404` 且無 `<title>`。
