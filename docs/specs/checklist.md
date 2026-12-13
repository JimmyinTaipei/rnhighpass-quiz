# 進行中清單（12-13 起）

> 唯一的「進行中」清單：做完打勾、在後面寫 commit 或部署版本。**全部打勾的節，下次整理時搬到 `docs/archive/`**，不要在這裡累積歷史
> 前一份 [checklist-2026-12-10](../archive/docs-2026-12/checklist-2026-12-10.md) 已全部完成並封存（33–42 節、12-12 分工、Neon 佇列、D-1～D-12）；只剩 D-4 搬到本檔第五節
> 順序與時程看 [launch-plan](../launch-plan.md) 第二節；提示詞在 [交辦提示詞](交辦提示詞.md)

## 一、12-13 分工（使用者 12-13 定案）

使用者 12-13：U1 筆記、U2 AI **照發布時開放規劃**（發布前喊暫停才不開）；Astra 最高只開 high；程式檢測在功能做完後交 Astra，走查之後交 Neon

| 項目 | 誰 | effort | 規格 | worktree／分支 | 狀態 |
|---|---|---|---|---|---|
| 國考趨勢分析頁 | Neon | high | [exam-trends-plan](exam-trends-plan.md) | -d／neon-trends（已移除） | ✅ 12-13 A 審通過並合併 `main`（`2a94ea77`） |
| 表格合併收尾 TM-1～3 | Neon | high | [table-merge-wrapup](table-merge-wrapup.md) | -c／neon-tm（已移除） | ✅ 12-13 A 審通過並合併 `main`（`c7933e97`）；22 張延後表可排補做 |
| C-2 知識頁高風險檢查 | Neon | high | [c2-knowledge-check](c2-knowledge-check.md) | -s1／neon-c2（已移除） | ✅ 12-13 A 審＋4 條 2026 法規查證通過並合併 `main`（`2185538c`）；週二 Opus 仍可抽查 64 條清單 |
| 筆記第一階段（`L-1`, `N-2a`～`N-2d`） | Codex Astra | high | [launch-open-notes-ai](launch-open-notes-ai.md)／[notes-phase-1](notes-phase-1.md) | -h／codex-n2d（已移除） | ✅ 12-13 A 審通過並合併 `main`（待部署） |
| 發布前程式檢測（只記錄） | Codex Astra | high | 交辦提示詞第 3 節 | 不需要 | ⬜ 等「功能做完了」 |
| E-3 操作走查 | Neon | medium | external-review 第三節＋本檔第四節 | 不需要 | ⬜ 等程式檢測修完 |

**給製作者**：狀態行寫在上表「狀態」欄或表下，不打勾。12-13 以前開的分支（neon-*、codex-l1）若把狀態寫進舊檔 `docs/specs/checklist-2026-12-10.md`，合併時會出現「修改／刪除」衝突：A 用 `git rm` 解掉，狀態抄到本檔

## 二、Neon 三條合併與週二 Opus 抽查（A，12-13 已合併 `main`）

- [ ] 1. C-2 抽查（留週二 Opus 複核）：[c2-收尾報告](../知識庫/c2-收尾報告.md) 第四節 64 條（⚠️ 二核修正、原信心中、⭐ 優先抽查）
- [x] 2. C-2 日期比 Opus 知識新、要另外查證的 4 條（12-13 A 上網查證官方來源全數吻合）：115/12/2 性平法（產假 14 週、陪產檢及陪產假 14 日）、依托咪酯 2026-06-27 升一級毒品、2026-09-23 學校衛生法修正、長照 3.0 出院銜接天數（51→4 天、2026 年 ≤ 2 天）
- [x] 3. C-2 其他抽看（12-13 A 已核對）：Bryant 牽引已並列國際 14–16 kg 與華杏《兒科護理學》14 kg；「待核對」全庫 0 處
- [x] 4. TM 抽看 report-tm 截圖；趨勢頁確認 BarPlot 與預設排序（12-13 A 審通過）
- [x] 5. 依序合併 `neon-c2` → `neon-tm` → `neon-trends` 並重跑 `export_all_static.sh`、`build-knowledge.mjs`，移除三座 worktree（12-13 A 完成）
- [ ] 6. 合併後開 server 補跑 `node scripts/check-links.mjs`（C-2 沒跑）；部署
- [x] 7. C-2 留下的小包：`primary-immunodeficiency` 預抽 30 題有 25 題其實是 HIV/AIDS，改掛 `hiv-aids`（12-13 A 審通過並合併 `main`，`f63ef434`：修正 `primary-immunodeficiency.md` 精準 5 題、補掛 `115-3_MS_045` 至 `hiv-aids.md`）
- [ ] 8. TM 剩 22 張（C-2 合併後）：照 report-tm 延後清單交 Neon high
- [x] 9. 兒科 Ch09「兒童循環系統之解剖生理與評估」對到成人 CABG 段落（Duet R1-24）：（12-13 A 審通過並合併 `main`，`f63ef434`：清理 `coronary-artery-disease#cabg` 6 題心導管、補入 `108-2_MS_022`）

## 三、Duet 使用者測試修正（規劃見 [duet-ut-2026-12-13](duet-ut-2026-12-13.md)）

12-13 使用者選定模擬考保留亂序、成績另標原卷字母。其餘依規格建議。與 L-1 並行，筆記優先。發布後 9 項見 feature-backlog 第二節

- [x] A 核對規格與可用 worktree，依交辦提示詞分派 Neon 單線（12-13 A：已分派並完成審核合併）
- [x] UT-0 Neon high，D2 同組續答（P0），含去重、帳號隔離與 L-1 資料清除整合（12-13 A 審通過，已合併 `main`，原分支 `neon-ut-0` `06443c85`）
- [x] UT-1 Neon medium，D1 模擬考、D4、選卷與續考等七項（12-13 A 審通過，已合併 `main`，原分支 `neon-ut-1` `75cab2ee`）
- [x] UT-2 Neon high，D1 其餘、D3、D5、刷題與複習七項（12-13 A 審通過，已合併 `main`，原分支 `neon-ut-2` `39100dad`）

## 四、E-3 操作走查（合併 E-1）

- 內容 = E-1（external-review 第三節 B、C，含全新帳號）＋操作路線：作答→詳解→表格／知識頁→返回、疾病頁、返回連按 5 次、iPad 1024 寬、手機 390
- 誰：Neon medium（有瀏覽器、可讓使用者手動登入全新帳號）；Duet 4 輪已走過的流程不必重走，回歸 UT-0～2 修過的項目與筆記整合

## 五、個人筆記、AI 問答與螢光筆分階段進度（總規劃 [notes-roadmap-v2](notes-roadmap-v2.md)）

> 2026-12-13 使用者重新定案：正式發布目標 2027/1/1，保留 12/20 功能凍結規定（凍結後新需求由 A 另行確認安排）。個人筆記盡量於發布前完成並開放，題目 AI 維持發布時開放規劃，知識庫／表格 AI 與螢光筆提前於 DEV 製作驗收。每階段可獨立驗收。

### 第一階段：現有題目筆記完善與公開準備（[notes-phase-1](notes-phase-1.md)，✅ 五包已合併 `main`，待部署與 `L-2` 驗收）
- [x] `L-1`：雙總開關＋按來源獨立公開控制、伺服器驗證、U2b 金鑰教學頁、隱私頁（12-13 A 審通過，已合併 `main`，原分支 `codex-l1` `145d11c5`＋補件 `3287dbb8`）
- [x] `N-2a`：題目 AI 預設收合、與新增筆記並列（12-13 A 審通過，已合併 `main`，`d86fedd4`）
- [x] `N-2b`：AI 回答複製全文、選取部分儲存、編輯後儲存（12-13 A 審通過，已合併 `main`，`4daf3186`）
- [x] `N-2c`：個人及 AI 筆記刪除、確認與來源標示完善（12-13 A 審通過，已合併 `main`，`8263cc72`）
- [x] `N-2d`：收藏本直接編輯與刪除筆記（12-13 A 審通過，已合併 `main`，`d1788297`＋`86f32b5b`）
- [ ] `L-2`：登入、權限、使用者真實金鑰實測、CSP 驗證（`CSP_ENFORCE`）、條款與公開前總驗收（A＋使用者簽核）

### 第二階段：知識庫與表格筆記（[notes-phase-2](notes-phase-2.md)，✅ 六包已由 A 獨立審查通過、合併並部署 `efd0efff` DEV）
- [x] `U1-b0`：多來源共用資料層（沿用 `0001` schema）（12-13 A 獨立審查通過，已合併並部署 `efd0efff`，原 commit `7e14d853`）
- [x] `U1-b1`：知識庫整篇文章筆記（12-13 A 審通過，已合併並部署 `efd0efff`，原 commit `652a9de0`）
- [x] `U1-b2`：知識庫個別段落筆記（低干擾單一入口）（12-13 A 審通過，已合併並部署 `efd0efff`，原 commit `c12af39c`）
- [x] `U1-b3`：知識庫內嵌表格筆記（含 `TableReader` 放大閱讀）（12-13 A 審通過，已合併並部署 `efd0efff`，原 commit `8750d6f5`）
- [x] `U1-b4`：獨立比較表筆記（與內嵌表格共用鍵值）（12-13 A 審通過，已合併並部署 `efd0efff`，原 commit `55a03a92`）
- [x] `U1-b5`：收藏本多來源搜尋、篩選、返回與匯出（12-13 A 獨立審查通過，已合併並部署 `efd0efff`，原 commit `7bb0bbd0`）

### 第三階段：自由筆記與整理（[notes-phase-3](notes-phase-3.md)，`0002_notes_meta.sql` 已於 12-13 核准）
- [ ] `U1-d1`：自由筆記（標題、科目／不分類、搜尋、匯出；不直接問 AI）（必 A 審）
- [ ] `U1-d2`：置頂、分類與整理
- [ ] `K3-a`：個人筆記四種低飽和背景色（淺／深色對比驗證）
- [ ] `U2-d1`：AI 回答追加到已有筆記
- [ ] `U2-d2`：AI 回答加入自由筆記
- [ ] `U1-e`：容量分類與管理（必 A 審）

### 第四階段：知識庫螢光筆（[notes-phase-4](notes-phase-4.md)，提前 DEV 實測、不急公開；`0003_highlights.sql` 已於 12-13 核准）
- [ ] `K3-b0`：定位設計與文章修改測試（必 A 審）
- [ ] `K3-b1`：知識庫正文選字與四色螢光原型
- [ ] `K3-b2`：永久儲存、跨裝置同步、共用 1 MiB 額度（必 A 審）
- [ ] `K3-b3`：清除、復原、隱藏與 orphan 安全清單
- [ ] `K3-b4`：選字加入筆記
- [ ] `K3-b5`：螢光集中管理（發布後評估）

### 第五階段：知識庫與表格 AI（[notes-phase-5](notes-phase-5.md)，提前 DEV 製作驗收、可延後公開）
- [ ] `U2-c0`：專用提示詞與醫學面審查（必 Neon high 審查＋A 審）
- [ ] `U2-c1`：知識段落 AI
- [ ] `U2-c2`：整張表格 AI
- [ ] `U2-c3`：選取知識原文 AI
- [ ] `U2-c4`：共用回答管理與儲存（必 A 審）

### 已定案設計與公開前待辦（詳見 [notes-roadmap-v2](notes-roadmap-v2.md) 第九節）
- [x] 1. 功能關閉時的已存資料規則：12-13 定案採「隱藏內容頁入口、禁寫入／AI，保留收藏本唯讀查閱／匯出／刪除」
- [x] 2. 第三階段 `0002_notes_meta.sql`（`notes` 新增 `title`、`pinned`、`bg_color`）：12-13 核准
- [x] 3. 第四階段 `0003_highlights.sql`（新增 `highlights` 表共用 `note_usage` 1 MiB）：12-13 核准
- [x] 4. 知識庫筆記入口採頁首整篇單一抽屜＋段落標題旁單一輕量圖示：12-13 定案
- [x] 5. AI 回答「部分儲存」（`N-2b`）採「選字儲存＋編輯後儲存」雙路徑：12-13 定案
- [x] 6. 18 歲門檻與條款合規方式（選用進階工具＋明確寫明未滿 18 歲／五專低年級請勿申請或啟用＋必勾確認）：12-13 定案
- [ ] 7. L-2 正式站真金鑰實測＋CSP Console 0 違規驗證 → 切換 `CSP_ENFORCE = true`

## 六、待排小項

- [ ] D-4 後台改題同時存會互蓋（讀後整份寫回）、修改紀錄與待套用修改不在同一交易；只有站長一人，低優先
- [ ] U2a 使用者 dev mode 實測 → `CSP_ENFORCE` 改 true（已納入上方第一階段 `L-2` 驗收條件）
