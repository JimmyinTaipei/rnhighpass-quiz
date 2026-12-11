# docs 索引

> 2026-10-27 整理：常用的放最上層，做完的紀錄都在 `archive/`(不用看，需要查舊決定時再翻)

## 你會用到的

| 檔案 | 做什麼 |
|---|---|
| [launch-plan.md](launch-plan.md) | **發布前總規劃**（目標 2026-12 底）：功能定位、工作包與時程、成本護欄、新功能建議、需要你決定的 8 題 |
| [agent-workflow.md](agent-workflow.md) | **交辦流程**：Opus 規劃審核、Antigravity 製作；工作環境、整批審核、回報格式、部署、檢測、prompt 範本 |
| [specs/](specs/) | **進行中與之後要做的規格**：[本輪總清單](specs/checklist-2026-12-10.md)、[批次 33b](specs/batch-33.md)、[題目來源與數字口徑](specs/question-sources.md)、[考點筆記整合](specs/chapter-notes-merge.md)、[容量分級](specs/capacity-tiers.md)、[國考趨勢頁](specs/exam-trends-plan.md)、[個人筆記](specs/personal-notes-plan.md)、[之後再做](specs/ideas-later.md)。做完的規格移到 [archive/specs-2026-12/](archive/specs-2026-12/)（UI system、表格合併、國考／期中期末模式、S1、W1、搜尋）或直接刪（批次規格與回報，見 git 歷史）|
| [test-walkthrough.md](test-walkthrough.md) | **實測流程**：你親自走的步驟——每個工作包做完的檢查、發布前完整劇本、每次部署後 5 分鐘檢查 |
| [supabase-budget.md](supabase-budget.md) | **Supabase 額度與功能分級**：哪些功能不影響、輕微、會超過（畫線、加註）；超過時的三條路與監控門檻 |
| [review-checklist.md](review-checklist.md) | **需確認總表**：圖片待審、待核對、國考與現行不同，勾選或在行尾留意見 |
| [feature-backlog.md](feature-backlog.md) | **功能列表**：發布前／發布後／先不做／已完成；新想法寫在最下面的「備忘錄」，討論後才排進表格 |
| [search-audit.md](search-audit.md) | **搜尋盤查**：所有入口、實際搜尋欄位、範圍與操作一致性方案及待決事項 |
| [ui-system.md](ui-system.md) | **UI 規範**：token、元件、`/dev/ui` 展示頁、護欄腳本 `pnpm check:ui`；做新畫面前先讀（舊的 ui-library.md 已併入） |
| [guideline-watchlist.md](guideline-watchlist.md) | **指引追蹤清單**：每年或 2–3 年改版的指引、頁面目前版本、下次要查什麼(AI 定期檢查用) |

## Claude 工作用(你不用看)

| 檔案 | 做什麼 |
|---|---|
| [knowledge-progress.md](knowledge-progress.md) | 目前狀態、下一步、常用指令(每次開工先讀) |
| [wrap-up-plan.md](wrap-up-plan.md) | 知識庫建完後的收尾步驟與紀錄 |
| [batch-usage-log.md](batch-usage-log.md) | Gemini batch 用量、費用與 Google Cloud 剩餘額度 |
| [positioning.md](positioning.md) | 知識庫定位、寫作格式、各類型範本、之後的功能順序 |
| [knowledge-roadmap.md](knowledge-roadmap.md) | 各輪範圍、跨輪移交清單、資料來源原則 |
| [deploy-size-plan.md](deploy-size-plan.md) | 部署流程(免費方案 CPU 與大小限制) |
| [new-sitting-import.md](new-sitting-import.md) | 新梯次考題匯入流程(PDF → 題庫 → 網站)、網頁修改拉回本地 |
| [knowledge-question-alignment.md](knowledge-question-alignment.md) | 知識頁上下考題來源、題數差異與內容吻合問題，2026-11-01 決定暫緩處理 |
| [hint-system.md](hint-system.md) | 共用操作提示、首批小測驗／看答案套用與驗收方式；網站教學延後 |
| [spec.md](spec.md) | 網站最初的功能規格(2026-09) |

## 自動產生的報告

| 檔案 | 產生方式 |
|---|---|
| [image-license-review.md](image-license-review.md) | `python3 scripts/image-license-review.py`(圖片授權) |
| [uptodate-scan.md](uptodate-scan.md) | `python3 scripts/source-scan.py`(和外部來源的重疊掃描) |

## sources/

各系統的資料來源整理、圖片盤點與 AI 底圖提示詞。做圖或補內容時才會用到，例如 [sources/musculoskeletal-skin-images.md](sources/musculoskeletal-skin-images.md)(8 張 AI 底圖的提示詞)

## archive/(做完的紀錄)

| 資料夾 | 內容 |
|---|---|
| `archive/rounds/` | 第 0–17 輪完整進度紀錄、第 8–12 與 13–17 輪計畫 |
| `archive/tag-merge/` | 各輪同義標籤合併紀錄(題目修正紀錄會連到這裡)；待決定項目都已處理或收進 review-checklist |
| `archive/reviews/` | 各種一次性審閱清單：產科拆分、小兒、跨系統分組、檢驗方法、DSM 核對、國考點、相關頁、打好基礎候選 |
