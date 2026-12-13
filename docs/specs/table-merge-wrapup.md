# 表格合併收尾（交 Neon high）

> 建立：2026-12-13 Opus（使用者 12-13：可以規劃）
> 前情：[table-merge](../archive/specs-2026-12/table-merge.md)（機制與第八節選項）、[playbook](../archive/specs-2026-12/table-merge-playbook.md)；對照表 `/Users/jimmy/Projects/多保命護理分章/tables/merge-ledger.json`
> 原則：**表格合併是融合**，可刪減、不必逐格比對；照 AI 建議直接做，最後給使用者一份摘要抽看即可（不逐張決定）

## 一、現況（12-13 ledger）

| 狀態 | 張數 | 說明 |
|---|---|---|
| merged | 294 | 已合併 |
| rejected | 87 | 約 25 張「一對二」（一張 PDF 表在知識頁拆成兩張）＋約 62 張「不合併」（多數是「保留紙本比較」） |
| keep | 3 | 只留 PDF |
| `table-merge check` 不一致 | 100 筆 | 12-06 括號全形化後主副本沒對齊（批次 29 report 第 3 節，見 git 歷史） |

## 二、要做（依序，各自 commit）

1. **TM-1 修 100 筆 check 不一致**：以主檔為準重新產生副本（`node scripts/table-merge.mjs` 的既有指令），跑到 `check` 全綠。只動標點造成的差異；若有內容差異，以有來源的一方為準並列在 report
2. **TM-2 一對二（約 25 張）**：每張在第八節「一對多」的 M2（知識頁兩張併成一張）、M3（PDF 拆成兩張）、M1（維持不合併）中選一個直接做。原則：知識頁那兩張本來就在同一段、欄位相近 → M2；PDF 表其實是兩個主題 → M3；兩者都會讓表變很寬或很怪 → M1。ledger 的 `note` 寫選了什麼、為什麼
3. **TM-3 不合併（約 62 張）快速複看**：只看「現在合併會不會明顯更好」。預期大多數維持 `rejected`；改合併的照原本 A／B 流程做。不必每張寫長理由，維持的寫「複看維持」即可
4. **不做**：第八節「只有一邊有的表」（A2／B2）留到之後；不改考題、不改考選部答案

## 三、規則與撞檔

- 知識頁內容照 AGENTS.md 寫作規則（全形標點、句尾不加句號、來源當行）；改完跑 `python3 scripts/normalize-punctuation.py`（dry-run 0 筆）、`python3 scripts/source-scan.py`、`node scripts/build-knowledge.mjs`、`node scripts/table-merge.mjs check`
- **和 C-2 撞檔**：C-2 在 `neon-c2` 分支改知識頁。開工前讀 `docs/知識庫/c2-候選清單.md`，C-2 **還沒合併**的那幾批文章先跳過，列在 report「延後」一節，等 C-2 合併後再補
- 分章 repo（多保命護理分章）開工前 `git status --short` 要空；那邊的 commit 訊息同樣用「TM-<n>：…」
- 改到 PDF 題本的表要重新匯出：`database/scripts/export_all_static.sh`（不用 sync_all）
- worktree `../rnhighpass-quiz-c`、分支 `neon-tm`；不需要 dev server（要看畫面時 port 3500，看完關）

## 四、驗收與回報

- `table-merge check` 全綠；build-knowledge 無錯；抽 5 張合併後的表截圖（1440）
- `docs/specs/reports/report-tm.md`：三段各一張表（表名、做法、一句理由），「延後」清單，給使用者抽看的 5 張連結
- 3,000 人用量：靜態內容，0
- 做完在 checklist「12-13 分工」寫狀態行，不打勾、不合併、不部署
