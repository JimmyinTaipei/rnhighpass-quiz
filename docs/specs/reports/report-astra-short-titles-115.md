# Astra｜115 護理分章標題精簡驗收

2026-12-22，待 A 審。87 章共改 213 筆，A1–A206 全採[稽核表](long-section-titles-audit.md)建議，C2–C8 依指定文字。逐章檢查原標題與候選新標題，重名跳過 0 筆。B 的 57 筆及 C1、C9 按指示保留。

| 儲存庫 | 分支 | 改前 | 內容提交 |
|---|---|---|---|
| 多保命護理分章 | main（開工前乾淨） | 4797d969 | aa8d80430ec8cc86ece53a74ace33375294b1174 |
| rnhighpass-quiz-t | astra-short-titles-115 | 8b417cd7 | fb65d79df0555b7af83c0c408ca2e24a02992eeb |

本報告另提交。網站從 main 建立獨立 worktree，未切換原目錄分支。全程離線匯出，未操作資料庫、開站、建置 Next.js、推送、合併或部署。

## 改動邊界

- 一次性 Python 腳本解析表格，以 t-編號核對章號和原標題，先改 meta 的 heading_text 和 natural_key，再按章檔、父節及標題行修改 02_chaptered。parse_chapters.py 會去掉 [空] 再比對，下列 12 節均保留標記。A60（t-5979）是大節，5 個子節只改路徑。閱讀稿共 218 筆路徑、213 筆標題。
- 16 篇知識頁共 17 筆 chapters，另有 chapter-section-overrides.json 的腫瘤急症路徑 1 筆。src/lib/knowledge/chapter-map.ts 用完整 key 找題數，舊鍵會讓題數回退為 0。透過 PY 包裝器略過匯出第 9 步，僅依同一對照表遷移舊版 article-questions.json 的 chapters[].key，保留全部題號、題數與順序。
- 匯出第 7、8 步自動調整題槽，初次摘要預覽為 107 章。捨棄題槽及題目對照變更，從原文只套用檔頭改名，再跑 build-knowledge.mjs、chapter-section-map.mjs。改前版重跑亦有 39 筆段落內容差異，腳本核對兩次匯出的差異只在 29 個鍵，僅套用該匯出差異。未手改衍生檔。最終預覽 87 章全部與改名範圍相符才寫入。
- PDF 上游 03_chaptered_book_word.py、03m_chaptered_book_word.py 依分章檔建立 section_tree，網站 parse_chapters.py 讀 02_chaptered。chapter_maps 僅見路徑宣告與目錄檢查，兩流程均未讀其章節架構，依指示保留。

## 比對輸出

以改前 Git 物件為基準，驗證 meta 套用預期欄位後整份相等，逐章比較完整題目陣列及跨章陣列，核對所有試卷檔與分章原始 diff。以下兩行 chapter-map 依序為改前及改後。

```text
empty ['A1', 'A4', 'A38', 'A50', 'A58', 'A59', 'A97', 'A139', 'A161', 'A163', 'A164', 'A206'] H2 ['A60']
keys 218 files 87
meta topics 2847 -> 2847 unique IDs 2847 added 0 removed 0
heading_text 213 natural_key 218 unexpected meta differences 0
chapters 162 unique questions 9210 primary 9210 cross 4098 paper files changed 0
chapter/topic assignments, order, stems, options, answers, explanations, all other question fields: 0 differences
chapter-map keys 723 links 1206
chapter-map keys 723 links 1206
article-questions keys updated 17 other differences 0
knowledge index only chapter paths changed
reading sections, items, practice IDs and order: 0 other differences
chapter-section-map 801 entries unchanged after path mapping
cross-placement IDs and order unchanged
bank heading pairs matched 213 non-heading edits 0
baseline regeneration differences 39 export delta excluding path changes 0
generated paths renamed 29
```

## 匯出、摘要與閱讀檢查

依序執行 bash database/scripts/export_all_static.sh、修正上述連帶變動、node scripts/recalc-chapter-digests.mjs 預覽與 --write、node scripts/build-chapter-reading.mjs、node scripts/check-chapter-reading.mjs。以下節錄輸出，略去建稿時列印的章號陣列。

```text
=== [1/10] export_static_content.py ===
=== [2/10] export_quiz_index.py ===
=== [3/10] export_search_index.py ===
=== [4/10] export_mock_papers.py ===
=== [5/10] export_cross_placement.py ===
=== [6/10] export_chapter_outline.py ===
=== [7/10] resolve_knowledge_questions.py ===
=== [8/10] section-questions + build-knowledge.mjs ===
=== [9/10] export_knowledge_questions.py ===
略過題目重算，僅同步 chapters[].key
=== [10/10] chapter-section-map.mjs ===
全部靜態檔與知識庫題槽匯出完成。請確認 git diff，重新建置驗證後再部署。
知識庫:434 篇、6421 個知識點、4783 條連結、62 個嵌入、3211 個考題欄位
章節對照:428 篇有寫、涵蓋 660/660 個有題目的 H2、162/162 章全部涵蓋
靜態內容檢查:version.json 與 quiz-index.json 題數一致(9210 題)
章節段落對照：801 個小節 → src/data/knowledge/chapter-section-map.json（882.3 KB）
  機械結果：0 題 3 節、1 題 48 節（共 51 節待檢視）
  人工覆寫：28 節；合併後仍無段落（退回整篇）：1 節
只檢查 已放行 87 327,329,330,331,338,340,342,343,344,345,346,347,348,349,350,351,355,356,357,367,372,373,374,375,379,381,383,384,411,412,413,414,415,416,417,418,419,420,421,422,423,424,426,427,430,432,433,434,435,436,437,438,439,440,442,443,444,445,446,447,449,450,451,452,453,454,455,456,458,462,463,464,466,468,472,473,474,475,476,477,478,480,481,483,484,485,486 待審 0  失敗 []
已寫入 已放行 87 327,329,330,331,338,340,342,343,344,345,346,347,348,349,350,351,355,356,357,367,372,373,374,375,379,381,383,384,411,412,413,414,415,416,417,418,419,420,421,422,423,424,426,427,430,432,433,434,435,436,437,438,439,440,442,443,444,445,446,447,449,450,451,452,453,454,455,456,458,462,463,464,466,468,472,473,474,475,476,477,478,480,481,483,484,485,486 待審 0  失敗 []
章節閱讀公開 162 預覽 2 來源異動 [
…
章節閱讀檢查通過，放行 162 章，未列入清單警告 0 筆
```

## 舊標題搜尋

用 213 個原標題做固定字串搜尋，網站以 git ls-files 搭配 rg -F，題庫以 git grep -IlF 排除醫事國考。現用標題與對照鍵殘留 0。網站命中為歷史文件、468 章導讀的連結文字、知識頁疾病名稱與衍生內容，保留原文。

```text
content/chapter-reading/10_精神/468/intro.md
content/knowledge/disease/somatic-dissociative-disorders.md
docs/archive/reports-2026-12/chapter-gaps-01_生解.md
docs/archive/reports-2026-12/chapter-gaps-02_病理.md
docs/archive/reports-2026-12/chapter-gaps-04_微免.md
docs/archive/reports-2026-12/chapter-gaps-07_內外.md
docs/archive/reports-2026-12/chapter-gaps-08_產科.md
docs/archive/reports-2026-12/chapter-gaps-09_兒科.md
docs/archive/reports-2026-12/chapter-gaps-11_社區.md
docs/archive/reports-2026-12/report-helium-anat-325-338.md
docs/archive/reports-2026-12/report-helium-micro-370-384.md
docs/archive/reports-2026-12/report-helium-ms-411-427.md
docs/archive/reports-2026-12/report-helium-ob-428-434.md
docs/archive/reports-2026-12/report-helium-path-339-356.md
docs/archive/reports-2026-12/report-helium-ped-453-458.md
docs/specs/c1/unmapped.md
docs/specs/reports/long-section-titles-audit.md
public/content-data/chapters/468.json
public/content-data/papers/114-2_PC.json
public/content-data/tables.json
public/knowledge-data/articles/somatic-dissociative-disorders.json
public/knowledge-data/search.json
public/search-data/q-10.json
public/search-data/tables.json
```

題庫按目錄統計如下。兩份考題檔命中選項及詳解，表格是疾病名稱，analysis 為歷史紀錄。章節架構 174 檔及舊知識卡 168 檔保留。兩支 Word 程式均設 ENABLE_CARDS = False，若將來啟用卡片，需先同步舊 node_id、node_path。

```text
   1 01_exam_papers
   1 02_chaptered
 168 05_knowledge_cards
   5 analysis
 174 chapter_maps
   1 tables
01_exam_papers/15_psych_comm/114-2_psych_comm.md
02_chaptered/10_精神/Ch10_身體症狀障礙症與解離症病人的護理.md
analysis/02_place_new_questions_report.md
analysis/knowledge_coverage.md
analysis/table-merge/report-08_產科.html
analysis/table-merge/snapshots/tbl_postpartum_hemorrhage_diff.json
analysis/table-merge/snapshots/tbl_psy_somatic_dissociative_dx.json
tables/10_精神/psy_somatic_dissociative_dx.json
```

## 自動測試與靜態檢查

首次型別檢查早於閱讀模組產生，缺 generated。待閱讀稿產生完成後重新執行通過。

```text
$ node scripts/test-all.mjs
✓ test-admin-stats.ts（1.6 秒）
✓ test-account-favorites.ts（4.2 秒）
✓ test-account-guard.ts（7.1 秒）
✓ test-ai.ts（3.7 秒）
✓ test-archived-plan.ts（1.5 秒）
✓ test-answer-outbox.ts（2.5 秒）
✓ test-bar-chart.ts（0.7 秒）
✓ test-audit-2-quiz-safety.ts（1.1 秒）
✓ test-chapter-answers.mjs（1.7 秒）
✓ test-chapter-reading-r4.mjs（2.9 秒）
✓ test-chapter-reading-r6.mjs（0.8 秒）
✓ test-chapter-reading-r7.mjs（0.5 秒）
✓ test-ai-usage-d1.mjs（16.1 秒）
✓ test-chapter-reading.mjs（2.3 秒）
✓ test-chapter-trends.ts（1.8 秒）
✓ test-highlights-anchor.ts（0.6 秒）
✓ test-highlights-d1.mjs（2.4 秒）
✓ test-kb-prompt.ts（0.2 秒）
✓ test-launch-hardening.ts（0.3 秒）
✓ test-legacy-guest-plan.ts（0.3 秒）
✓ test-login-hints.ts（0.2 秒）
✓ test-comments-d1.mjs（5.3 秒）
✓ test-mock-exam-ut1.ts（0.4 秒）
✓ test-mock-exam-guest.ts（0.7 秒）
✓ test-notes-access.ts（0.4 秒）
✓ test-note-latex.ts（0.5 秒）
✓ test-notes-book.ts（0.5 秒）
✓ test-chapter-reading-access.mjs（14.9 秒）
✓ test-notes-format.mjs（0.3 秒）
✓ test-notes-collection.ts（1.2 秒）
✓ test-notes-titles.mjs（0.2 秒）
✓ test-paper-practice.mjs（0.8 秒）
✓ test-notes-contrast.mjs（2.0 秒）
✓ test-quiz-return.ts（0.2 秒）
✓ test-quiz-resume.ts（0.6 秒）
✓ test-reader-entry.mjs（0.3 秒）
✓ test-report-validation.ts（0.3 秒）
✓ test-server-actions.mjs（0.9 秒）
✓ test-quiz-utils.ts（2.0 秒）
✓ test-stats-marks.ts（0.3 秒）
✓ test-spaced-review.ts（0.5 秒）
✓ test-table-canonical.ts（0.2 秒）
✓ test-trends.ts（0.3 秒）
✓ test-ut2.ts（0.3 秒）
✓ test-w1-error-marking.ts（0.6 秒）
✓ test-weak-chapters.ts（0.3 秒）
✓ test-notes-targets.mjs（7.1 秒）
- test-chapter-reading-http.mjs 略過：要先開網站
- test-fix-core-1.mjs 略過：要先開網站（獨立 Chrome）
- test-notes-d1.ts 略過：只匯出函式，要在有 D1 binding 的環境呼叫
- test-reader-header.mjs 略過：要先開網站（獨立 Chrome）
- test-reader-navigation.mjs 略過：要先開網站（獨立 Chrome）

47／47 支通過
$ npx next typegen && npx tsc --noEmit
Generating route types...
✓ Types generated successfully
typegen + tsc exit 0
$ npx eslint src scripts
/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-t/scripts/e3-zero-check.mjs
   91:9   warning  Expected an assignment or function call and instead saw an expression  @typescript-eslint/no-unused-expressions
  476:31  warning  'k' is defined but never used                                          @typescript-eslint/no-unused-vars
  506:30  warning  'k' is defined but never used                                          @typescript-eslint/no-unused-vars
  514:25  warning  'k' is assigned a value but never used                                 @typescript-eslint/no-unused-vars

/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-t/scripts/table-merge.mjs
  34:3  warning  'normalizeCell' is defined but never used  @typescript-eslint/no-unused-vars

✖ 5 problems (0 errors, 5 warnings)

eslint exit 0
```
