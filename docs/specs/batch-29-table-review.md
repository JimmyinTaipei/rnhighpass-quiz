# 批次 29：表格合併收尾 ③　178 筆 review 註記複核

- 規劃：Opus（2026-12-09）｜功能列表順位 4（[feature-backlog](../feature-backlog.md)）
- 製作：**Neon high**（醫學判斷）
- 背景與規則：[table-merge-playbook.md](table-merge-playbook.md)（**先讀第二、三、六節**，本批照同一套規則改表）、[table-merge.md](table-merge.md)
- 不合併到 main、不部署、不跑 `sync_all.py`、不 push；寫回與部署由 Opus 驗收後做。中文回報

## 一、要做什麼

12-04 表格合併時，凡是拿不準的地方都在 ledger 寫了 `review`（一句話的問題），沒有停下來等。現在逐筆處理掉

- ledger：`/Users/jimmy/Projects/多保命護理分章/tables/merge-ledger.json`，`pairs` 裡有 `review` 的共 **178 筆**（merged 127、rejected 49、keep 2）
- 各科數量見 playbook 第七節的 review 欄（微免 9、精神 5、產科 11、病理 7、藥理 8、社區 11、基護 16、內外 22、兒科 26、生解 24、共用 39）

每筆判斷屬於哪一種，照做：

| 結果 | 什麼時候 | 做什麼 |
|---|---|---|
| **維持** | 現在的表沒有錯，review 只是提醒（例如「各書說法不一，未移入」而且沒移入是對的） | 不改表 |
| **改表** | 表裡有錯、有過度簡化會誤導、或漏了考題需要的條件 | 照 playbook 4.3、4.4 改**主檔**再 `apply --write`；只用兩張表與同篇知識頁已有的內容，或有權威來源（當行標注）的事實 |
| **改方向** | rejected／keep 那筆其實應該合併，或 merged 那筆其實不該合併 | 照 playbook 3.1 重判；要還原照第九節 |
| **交使用者** | 需要使用者決定的取捨（教科書版本衝突且題庫兩種答案都有、會動到考選部答案的解讀） | 不改，寫進回報第三節 |

原則：
1. **能改就改**，交使用者的只留真的要人決定的（目標 ≤ 15 筆）
2. 考選部答案不改；詳解錯才改（照 `database/scripts/02_apply_sol.py` 流程，另列回報）
3. 不憑記憶補數字、劑量、切點；沒有來源就寫「各版本不同」或不寫
4. 一格不要變長超過兩行；表維持 ≤ 5 欄、≤ 16 列（超過要在回報說明）

## 二、ledger 怎麼記

處理完的那筆：**刪掉 `review`**，改加 `review_done`

```json
"review_done": {
  "date": "2026-12-xx",
  "result": "維持" ,
  "note": "一句話：判斷依據，改表的話改了什麼、依據哪一題或哪個來源"
}
```

- `result` 只能是 `維持`／`改表`／`改方向`／`交使用者`
- `交使用者` 的**保留 `review`**（驗收會繼續提醒），同時加 `review_done`
- 驗收腳本目前只對 `review` 發 △，不用改腳本

## 三、順序與 commit

照 playbook 第七節的科目順序（微免 → 精神 → … → 共用），**一科一組 commit**（分章、網站各一個），訊息 `C2 review：$S（維持 a、改表 b、改方向 c、交使用者 d）`

每科做完：

```bash
node scripts/table-merge.mjs check
node scripts/table-merge.mjs pairs
node scripts/table-merge.mjs report --subject $S
python3 scripts/normalize-punctuation.py
python3 scripts/source-scan.py
node scripts/table-merge-accept.mjs --subject $S --no-build
```

全部做完再跑一次完整驗收（不帶 `--no-build`）

### 工作位置

- 網站：worktree `../rnhighpass-quiz-n`，從 main 開 `b29-table-review`
  ```bash
  git -C /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz worktree add ../rnhighpass-quiz-n -b b29-table-review main
  ```
  worktree 與主工作區同一層，`../../多保命護理分章` 指到同一個分章 repo，腳本不用改
- 分章：直接在 `/Users/jimmy/Projects/多保命護理分章` 的 main 上 commit（開工前 `git status` 要乾淨）
- 硬碟可用空間 < 10 GB 時不跑完整建置，先回報

## 四、回報（`docs/specs/reports/report-29.md`，中文）

1. 總表：各科 維持／改表／改方向／交使用者 筆數，兩個 repo 的 commit hash
2. **改表清單**：PDF 表 ID、改了什麼（一句話）、依據
3. **交使用者清單**：PDF 表 ID、問題、選項 A／B 各自的後果、你的建議（用使用者看得懂的話，不寫程式名詞）
4. 有動到詳解或題目修正紀錄的另列
5. 完整驗收輸出的 △ 摘要（應該只剩「交使用者」那幾筆的 review 提醒）
