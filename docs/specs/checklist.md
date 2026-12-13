# 進行中清單（12-13 起）

> 唯一的「進行中」清單：做完打勾、在後面寫 commit 或部署版本。**全部打勾的節，下次整理時搬到 `docs/archive/`**，不要在這裡累積歷史
> 前一份 [checklist-2026-12-10](../archive/docs-2026-12/checklist-2026-12-10.md) 已全部完成並封存（33–42 節、12-12 分工、Neon 佇列、D-1～D-12）；只剩 D-4 搬到本檔第五節
> 順序與時程看 [launch-plan](../launch-plan.md) 第二節；提示詞在 [交辦提示詞](交辦提示詞.md)

## 一、12-13 分工（使用者 12-13 定案）

使用者 12-13：U1 筆記、U2 AI **照發布時開放規劃**（發布前喊暫停才不開）；Astra 最高只開 high；程式檢測在功能做完後交 Astra，走查之後交 Neon

| 項目 | 誰 | effort | 規格 | worktree／分支 | 狀態 |
|---|---|---|---|---|---|
| 國考趨勢分析頁 | Neon | high | [exam-trends-plan](exam-trends-plan.md) | -d／neon-trends | ✅ 做完 2e984b7f，等 A 審（12-15） |
| 表格合併收尾 TM-1～3 | Neon | high | [table-merge-wrapup](table-merge-wrapup.md) | -c／neon-tm | ✅ 做完 9a74140c，等 A 審（12-15）；22 張等 C-2 合併後再做 |
| C-2 知識頁高風險檢查 | Neon | high | [c2-knowledge-check](c2-knowledge-check.md) | -s1／neon-c2 | ✅ 全 10 批 95 篇做完 a4ba7fc9，等 A 深入審（12-15） |
| L-1 筆記與 AI 開放準備 | Codex Astra | high | [launch-open-notes-ai](launch-open-notes-ai.md) | -h／codex-l1 | 待審，含 codex-n2d 定案補件 |
| 發布前程式檢測（只記錄） | Codex Astra | high | 交辦提示詞第 3 節 | 不需要 | ⬜ 等「功能做完了」 |
| E-3 操作走查 | Neon | medium | external-review 第三節＋本檔第四節 | 不需要 | ⬜ 等程式檢測修完 |

### 筆記第一階段交接

- L-1（12-13 Codex B：待審，分支 codex-l1，commit 145d11c5，另含 codex-n2d 補件 3287dbb8，等 A 審權限與舊資料管理）
- N-2a（12-13 Codex B：待審，分支 codex-n2a，commit d86fedd4）
- N-2b（12-13 Codex B：待審，分支 codex-n2b，commit 4daf3186）
- N-2c（12-13 Codex B：待審，分支 codex-n2c，commit 8263cc72，等 A 審編刪）
- N-2d（12-13 Codex B：待審，分支 codex-n2d，commit d1788297，含 3287dbb8，等 A 審編刪與唯讀權限）

[總報告](reports/report-batch-notes-p1.md)。公開開關與 CSP 強制執行均關閉。L-2 由 A 與使用者進行真金鑰、CSP、帳號隔離及條款適用性驗收。3400 已關閉，已清除 -h 的 .next

**給製作者**：狀態行寫在上表「狀態」欄或表下，不打勾。12-13 以前開的分支（neon-*、codex-l1）若把狀態寫進舊檔 `docs/specs/checklist-2026-12-10.md`，合併時會出現「修改／刪除」衝突：A 用 `git rm` 解掉，狀態抄到本檔

## 二、Neon 三條合併前審查（A，12-15）

- [ ] 1. C-2 抽查：[c2-收尾報告](../知識庫/c2-收尾報告.md) 第四節 64 條（⚠️ 二核修正、原信心中、⭐ 優先抽查）
- [ ] 2. C-2 日期比 Opus 知識新、要另外查證的 4 條：115/12/2 性平法（產假 14 週、陪產檢及陪產假 14 日）、依托咪酯 2026-06-27 升一級毒品、2026-09-23 學校衛生法修正、長照 3.0 出院銜接天數（51→4 天、2026 年 ≤ 2 天）
- [ ] 3. C-2 其他抽看：Bryant 牽引體重上限寫 14–16 kg（常見寫法約 12–14 kg）；「待核對」133 處一次清零，抽 10 處看來源是不是真的寫進去了
- [ ] 4. TM 抽看 report-tm 的 5 張截圖；趨勢頁看 report-trends 第六節兩點（BarPlot、預設排序）
- [ ] 5. 合併順序 `neon-c2` → `neon-tm` → `neon-trends`：衝突只在自動產生的 JSON（search.json、table-index.json、index.json、version.json、2 篇 articles），每合一條重跑 `database/scripts/export_all_static.sh` 與 `node scripts/build-knowledge.mjs`
- [ ] 6. 合併後開 server 補跑 `node scripts/check-links.mjs`（C-2 沒跑）；部署
- [ ] 7. C-2 留下的小包：`primary-immunodeficiency` 預抽 30 題有 25 題其實是 HIV/AIDS，改掛 `hiv-aids`（Neon high，動題庫標籤）
- [ ] 8. TM 剩 22 張（C-2 合併後）：照 report-tm 延後清單交 Neon high
- [ ] 9. 兒科 Ch09「兒童循環系統之解剖生理與評估」對到成人 CABG 段落（Duet R1-24）：查 chapters 對照（Neon high，可併 7）

## 三、Duet 使用者測試修正（規劃見 [duet-ut-2026-12-13](duet-ut-2026-12-13.md)）

- [ ] D1–D5 使用者決定（作答流程，要先問）：選項打亂與字母、繼續讀回到同一題、錯題答對移出提示、模擬考成績頁到詳解的路、全站用詞
- [ ] Opus 寫 UT-1（國考模擬，Astra medium）、UT-2（刷題與複習小修，Astra high）規格與提示詞；L-1 做完才開
- [ ] 發布後的 9 項已列進 feature-backlog 第二節

## 四、E-3 操作走查（合併 E-1）

- 內容 = E-1（external-review 第三節 B、C，含全新帳號）＋操作路線：作答→詳解→表格／知識頁→返回、疾病頁、返回連按 5 次、iPad 1024 寬、手機 390
- 誰：Neon medium（有瀏覽器、可讓使用者手動登入全新帳號）；Duet 4 輪已走過的流程不必重走，只回歸 UT-1、UT-2 修過的項目

## 五、待排小項

- [ ] D-4 後台改題同時存會互蓋（讀後整份寫回）、修改紀錄與待套用修改不在同一交易；只有站長一人，低優先
- [ ] U2a 使用者 dev mode 實測 → `CSP_ENFORCE` 改 true（report-u2a 最後「審查」節的三個條件）
