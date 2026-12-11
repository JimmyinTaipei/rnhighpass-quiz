# 批次 13 總回報（13a、13b）

- **日期**：2026-12-07
- **基準 `main`**：`566a83a`
- **Worktree**：`../rnhighpass-quiz-d`（port 3200；收工已關閉 dev server 並刪除 `.next`）
- **分支鏈**：`main` (`566a83a`) → `r3-fix-13a` (`95880c9`) → `r3-fix-13b` (`dec5041` → 本總回報)
- **整體靜態檢查**：`pnpm lint`（0 errors、1 既有 warning）、`npx tsc --noEmit`（0 errors）、`node scripts/check-ui.mjs`（通過）、`node scripts/supabase-usage-audit.mjs --strict`（0 新增查詢）、`node scripts/verify-static-content.mjs --data-only`（全綠、0 差異）、單元測試合計 66 項全數通過

---

## 13a：補齊 `115-3` 考點總覽與段落題槽（M-1）

- **分支／Commit**：`r3-fix-13a`（`95880c9`）｜詳見 [report-13a.md](report-13a.md)
- **改了什麼**：
  - 將 `database/scripts/export_all_static.sh` 由 4 步擴充為 10 步全離線匯出流程，整合 `export_cross_placement.py`、`export_chapter_outline.py`、`resolve_knowledge_questions.py`、`scripts/section-questions/`（`export_questions.py` → `classify.py` → `apply.py`）＋ `scripts/build-knowledge.mjs`、`export_knowledge_questions.py` 與 `scripts/chapter-section-map.mjs`。
  - 微調 `scripts/section-questions/apply.py`：目標段落末尾已有純 `::questions{ids="..."}` 區塊時直接合併題號（不疊加 `~2` 槽位），無搬移時不重寫 `question-map.json`。
  - 在 `scripts/verify-static-content.mjs` 新增兩項完整性防回歸檢查：162 章 `chapter-outline.json` 總題數與 `public/content-data/chapters/*.json`（主章＋跨章）完全一致、且最新梯次在 `question-slots.json` 題次大於 0。
  - 全離線重跑整合匯出，更新 `chapter-outline.json`、`question-slots.json`、`question-map.json`、`chapter-section-map.json` 與 162 篇知識頁 Markdown／靜態 JSON（題庫 repo `/Users/jimmy/Projects/多保命護理分章` 全程唯讀無修改）。
- **驗收**：
  - `內外-Ch13心血管系統疾病`（423）考點總覽 **235 題**、生解 Ch09 消化系統（333）**132 題**、全站 **162 / 162 章差異為 0**。
  - `src/data/knowledge/question-slots.json` 含 `115-3` 共 **133 題次**（原 0）；同 venv 重跑 `classify.py` 可搬移筆數為 **0**（冪等）。
  - `node scripts/verify-static-content.mjs --data-only`：300/300 SHA-256 相符、9,210 題同步、162/162 章 `chapter-outline.json` 一致（總差 0）、`question-slots.json` `115-3` 133 題次、資料層 4,198/4,198 組通過、0 失敗。
- **跟規格不同處**：
  - 額外讓 `scripts/section-questions/apply.py` 合併既有的純 `ids` 題槽，避免 `question-slots.json`（打包進 Worker）隨未來梯次膨脹；並在 `export_all_static.sh` 一併納入同源的 `export_cross_placement.py`、`export_knowledge_questions.py` 與 `chapter-section-map.mjs`。
- **要決定的事**：無阻擋事項（後續整理文件時可順手精簡 `docs/archive/docs-2026-12/new-sitting-import.md` 第五節已整併進 `export_all_static.sh` 的手動指令）。

---

## 13b：主站 `/mock-exam` 支援未登入作答＋交卷後引導登入儲存

- **分支／Commit**：`r3-fix-13b`（`dec5041`）｜詳見 [report-13b.md](report-13b.md)
- **改了什麼**：
  - `src/app/(exam)/mock-exam/(browse)/select/page.tsx` 與 `src/app/(exam)/mock-exam/(authed)/[paper]/[group]/page.tsx` 移除 `!mockSite` 的 `requireUser()`，改用 `getCurrentUser()`（未登入回 `null`）；`select/page.tsx` 依「獨立考場站／主站已登入／主站未登入」三情境顯示清楚文案。
  - `src/lib/mock-exam/session.ts` 新增 `resolveSessionForUser`、`isAdoptableGuestSession`（限已交卷且 24 小時內）、`clearMatchingGuestSession` 等純函式：登入回到同卷時若帳號尚無本卷存檔，僅承接同卷 24h 內已交卷 `guest` 存檔，絕不覆蓋帳號既有進行中或已完成存檔，且不破壞 `clearUserMockExamStorage` 帳號隔離。
  - `src/components/mock-exam/MockExamSession.tsx` 與 `ResultView.tsx`：未登入主站作答存於 `guest` scope、交卷不誤打 `submitAnswers`，成績上方顯示套用 UI system token 的登入儲存卡片（含 `GoogleLoginButton`，`next` 指向 `/mock-exam/<paper>/<group>`）；登入回來自動承接並透過既有 `submitAnswers`／outbox 寫入帳號，入帳成功後清除該卷 `guest` 存檔並顯示「已將這次模擬考作答儲存到你的帳號，答錯的題目已收進錯題管理」提示。
  - 新增 `scripts/test-mock-exam-guest.ts`（8 項單測）並於 `GoogleLoginButton.tsx` 加上 `data-next` 屬性供驗收確認。
- **驗收**：
  - 單元測試全綠：`test-mock-exam-guest.ts`（8/8）、`test-account-favorites.ts`（3/3）、`test-answer-outbox.ts`（19/19）、`test-quiz-utils.ts`（15/15）、`auth-redirects.test.mjs`（21/21）。
  - 本機 port 3200 未登入實測：`/mock-exam/select` 與 `/mock-exam/115-3/BM` 皆回 HTTP 200；Headless Chrome 完成選卷 → 作答 3 題 → 交卷，確認登入儲存卡片顯示在成績上方、`GoogleLoginButton` 帶 `data-next="/mock-exam/115-3/BM"`、`mock-exam:v1:guest:115-3:BM` 已寫入且 `finishedAt != null`、未誤打 `submitAnswers`、0 Console error；截圖見 [13b-mock-exam-guest-result-1440-light.png](13b-mock-exam-guest-result-1440-light.png)。
- **跟規格不同處**：僅於 `GoogleLoginButton.tsx` 按鈕補 `data-next` 屬性方便自動驗收，其餘完全符合規格。
- **要決定的事**：無阻擋事項（主站模擬考頁首右上角仍為「回練習」`/quiz`，如需對未登入者改連首頁 `/` 可於後續微調）。
