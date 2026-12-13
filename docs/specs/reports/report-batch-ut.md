# 整批回報：Duet UT-0～UT-2（2026-12-13）

- 角色：Neon 製作者（[agent-workflow.md](../agent-workflow.md) 第八節「B 製作」）
- 規格：[duet-ut-2026-12-13.md](../duet-ut-2026-12-13.md)（第一、二、四節；第三節發布後項目與兒科 Ch09 對照另排）
- 工作樹：`/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h`（自最新 `main` `34caa6bf` 開出，已銜接第一階段合併後之 `DeleteMyData.tsx`，未更動筆記權限開關 `src/lib/notes/permissions.ts`）

## 一、分支與提交總覽（依序接分支）

| 包 | 分支 | Commit | 範圍摘要 | 各包報告 |
|---|---|---|---|---|
| UT-0 | `neon-ut-0`（自 `main`） | `06443c85` | D2 同組續答（P0）：本機分帳號分輪次快照、靜態題庫還原 API（0 Supabase 查詢、0 cookie）、`ResumableQuizLoader` 明確驗證不默默換題、首頁分帳號續答入口、與 `DeleteMyData.tsx`／共用電腦登出清除對齊 | [report-ut-0.md](report-ut-0.md) |
| UT-1 | `neon-ut-1`（自 `neon-ut-0`） | `75cab2ee` | D1 模擬考（保留亂序、題號格與展開維持畫面字母並另標「原卷 X」）、D4 成績頁主按鈕「查看本卷詳解」（`examPaperBrowseHref`）＋登入者「查看錯題管理」、第四節計分說明、七項模擬考體驗改善 | [report-ut-1.md](report-ut-1.md) |
| UT-2 | `neon-ut-2`（自 `neon-ut-1`） | `39100dad` | D1 其餘（一般刷題預設原序＋保留已存偏好、整卷原序不回寫偏好、亂序同模擬考＋詳解前提示）、D3 錯題移出回饋與不確定連結、D5 介面用詞統一、刷題與複習七項改善（含 R2-02 關知識面板不誤觸離開確認） | [report-ut-2.md](report-ut-2.md) |

## 二、整批驗證摘要

### 1. 自動化測試與回歸（全數通過）
- `node --experimental-strip-types scripts/test-quiz-resume.ts` → **10/10 通過**（隨機 20 題續答、跳題、重整、交卷後模式未交卷可改答、新題／錯題池縮小驗證、放棄不刪 outbox、跨帳號隔離與 `DeleteMyData` 清除、同網址新開不繼承、舊格式／損壞／儲存失敗提示、`QuestionTimer` 快照還原、1,860 題上限容量與耗時基準）
- `node --experimental-strip-types scripts/test-mock-exam-ut1.ts` → **5/5 通過**（D1 單選／多正解／更正／送分／掃描圖、D4 正式與補考梯次對應、續考倒數不重置且沿用 `session.orders`、進行中模擬考清單隔離）
- `node --experimental-strip-types scripts/test-mock-exam-guest.ts` → **15/15 通過**
- `node --experimental-strip-types scripts/test-ut2.ts` → **5/5 通過**（D1 預設原序與偏好保留、D1 各題型換算、D3 混合新題／手滑／未答／不確定答對／離線待同步／去重、UT-2 #2 排除 0 題不補空章、D5 題數口徑用詞）
- `node --experimental-strip-types scripts/test-quiz-utils.ts` → **18/18 通過**（9,210 題全題庫一致性 0 誤差）
- `node --experimental-strip-types scripts/test-account-favorites.ts`（3/3）、`scripts/test-account-guard.ts`（6/6）→ **通過**

### 2. 靜態檢查、UI 護欄與文件同步
- `npx tsc --noEmit` → **0 errors**
- `pnpm lint` → **0 errors**（僅 1 筆既有 `scripts/table-merge.mjs` warning）
- `node scripts/check-ui.mjs` → **`沒有增加`**；深色模式兩組宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` → **通過**（總計 64 處、內容表 0、個人資料 42、管理 22，較改前新增 **0** 處查詢）
- 筆記權限開關檢查：`git diff main -- src/lib/notes/permissions.ts` → **0 異動**

### 3. 無頭 Chrome 實機互動驗收與截圖（port 3400，0 console errors、0 exceptions）
- **UT-0**（1440／390）：`ut0-home-1440.png`、`ut0-home-390.png`、`ut0-leave-dialog-1440.png`、`ut0-leave-dialog-390.png`、`ut0-resume-error-1440.png`、`ut0-resume-error-390.png`；另實測 `POST /api/quiz/resume-questions` 回應 `200 OK`、`Set-Cookie: 無`。
- **UT-1**（1440／390）：`ut1-select-1440.png`、`ut1-select-390.png`、`ut1-confirm-resume-1440.png`、`ut1-exam-early-1440.png`、`ut1-result-1440.png`、`ut1-result-390.png`；實測 `/exams/115-3/BM` 與 `/exams/106-2m/OP` 皆回 `200 OK`。
- **UT-2 整合驗收**（1440／1024／390）：
  - 作答頁開關筆記與開啟／關閉 `/k/...` 知識面板於 1440／1024／390 寬皆不誤觸「要離開這次練習嗎？」，題幹、選項字母與焦點不變，下一次真正返回才跳出離開確認；同步確認 UT-0 `quiz:resume:v2:*` 寫入回歸正常（`ut2-quiz-d1-1440.png`、`ut2-quiz-d1-1024.png`、`ut2-quiz-d1-390.png`）。
  - 未登入點知識面板內收藏星號並按「取消」後，面板捲動位置不跳回頁首（`ut2-panel-fav-scroll-1440.png`）。
  - 刷題設定預設「原始順序」、按鈕為「開始刷題（N 題）」，390 寬無浮動底部列遮蓋章節勾選框（`ut2-practice-1440.png`、`ut2-practice-390.png`）。
  - `/diseases` 於 390 與 1440 寬皆不強制轉跳第一個疾病，手機直接顯示疾病清單與篩選框（`ut2-diseases-1440.png`、`ut2-diseases-390.png`）。
  - 章節頁 D5 用詞（「刷本章」「刷本節」「本章題目」「相關考題」）、統計頁 UT-2 #2（「正確率最低的 6 章」與「本章題目」）、國考目標刪除確認框含名稱與浮動返回鈕不蓋主內容（`ut2-chapter-d5-1440.png`、`ut2-chapter-d5-390.png`、`ut2-stats-1440.png`、`ut2-plan-delete-1440.png`）。

## 三、3,000 人用量與效能基準

- **Supabase 新增查詢與作答寫入**：UT-0、UT-1、UT-2 合計皆為 **0**。
  - **UT-0**：續答題目取回改走純靜態 `POST /api/quiz/resume-questions`（`src/proxy.ts` 排除 Supabase auth 刷新、0 cookie、0 資料庫查詢）；已記錄或待補送之題目還原時不重發寫入事件。
  - **UT-0 本機最大題組實測**（單科最大 1,860 題全答完）：快照大小 **227.4 KB**（`localStorage` 5 MB 上限之 ~4.4%），寫入 **1.71 ms**，解析＋驗證還原 **13.56 ms**。
  - **UT-1／UT-2**：全數沿用既有讀寫與靜態資料；`priorMistakeIds` 衍生自既有 `states`，無額外查詢；連結目的頁（`/exams/...`、`/mistakes`、`/mistakes?tab=unsure`）照常依既有規則載入。

## 四、未驗項與待 A 審查重點

1. **真實 Supabase 登入態／正式寫入與離線補送實測**：依環境規範不改正式 Supabase、不跑 `next build`、不部署，故「真實登入跨帳號切換／`DeleteMyData` 實際執行後端 RPC」、「真實 `record_answer_events` 寫入確認後顯示『已移出錯題 N 題』」、「`NationalPlanForm` 真實提交後 `toast`」與「真實連線斷開／恢復的瀏覽器離線補送」以單元測試與本機 dev 預覽驗證；建議由 A 審核並於合併後或 E-3 操作走查階段以真實測試帳號實測。
2. **整批未合併、未部署、未打勾**：`docs/specs/checklist.md` 第三節僅補上待審狀態行，停下來等候 A 審查三包 diff 與決定合併順序（涉及作答與個人資料清除路徑）。

## 審查

2026-12-13 A（審查與進度負責人，非製作者）。**UT-0、UT-1、UT-2 三包全部通過（附 E-3 真實帳號回歸條件，不擋合併 `main`）**。

| 項目 | 結果 | 獨立核對摘要 |
| --- | --- | --- |
| `UT-0` D2 同組續答與資料清除 | **通過** | `POST /api/quiz/resume-questions` 僅讀靜態題庫、嚴格驗證 ID 與上限、0 cookie、`proxy.ts` 跳過 Supabase refresh；`DeleteMyData.tsx` 與 `logout-cleanup.ts` 正確整合 `clearResumableQuiz(userId)` 且未更動 L-1 權限與筆記清除；獨立重跑 `test-quiz-resume.ts` 10/10 全過 |
| `UT-1` 模擬考 D1／D4 與七項改善 | **通過** | 抽查 `ut1-result-1440.png`，畫面字母與「原卷 X」、分數格式、「查看本卷詳解」與計分說明均符合規格；獨立重跑 `test-mock-exam-ut1.ts` 5/5 全過 |
| `UT-2` D1／D3／D5 與七項改善 | **通過** | 抽查 `ut2-quiz-d1-1440.png`，選項原卷對照與詳解提示清楚；獨立重跑 `test-ut2.ts` 5/5 全過；`src/lib/notes/` 與 `src/lib/ai/` 0 異動 |
| 護欄與 3,000 人用量 | **通過** | 獨立重跑 `check-ui.mjs`（0 新增）、`supabase-usage-audit.mjs --strict`（0 新增查詢，內容表 0）、`docs-sync-check.mjs` 全過 |

**合併後回歸條件（併入 E-3 操作走查，不擋合併）**：
1. 部署後以真實測試帳號實測：跨帳號切換與 `DeleteMyData` 清除、真實作答寫入後「已移出錯題 N 題」顯示、`NationalPlanForm` 提交 toast 與斷網補送。
