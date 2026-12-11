# C2 表格合併作業手冊（給 Codex）

> 建立：2026-12-04（Opus）｜規格與背景：[table-merge.md](table-merge.md)｜試辦範例：06_行政（已完成，照著它的做法）
> 本文件是可以直接照做的步驟。每次做**一個科目**，做完跑驗收、commit，再做下一科。遇到本文件沒寫到的情況，用第三節的原則判斷，並在 ledger 的 `review` 寫下來，不要停下來等

## 一、你要做的事

網站有兩種表格，主題常常重複：

| 代號 | 是什麼 | 存在哪裡 |
|---|---|---|
| **A** | PDF 比較表（分章題本裡、掛在題目旁） | `多保命護理分章/tables/<科目>/*.json` |
| **B** | 網頁表（知識庫文章裡的 `:::table`） | `rnhighpass-quiz/content/knowledge/**/*.md` |

同主題的一對要合併成**一份內容**：選一邊當主檔，把另一邊有用的內容融合進主檔，再用工具把主檔複製到另一邊。之後兩邊逐格相同，由工具守住

- **A 併進 B**（`primary: "kb"`，預設）：融合內容寫進網頁表，PDF 表改成網頁表的內容
- **B 併進 A**（`primary: "pdf"`，少數）：融合內容寫進 PDF JSON，網頁表改成 PDF 表的內容

**合併是融合，不是聯集**：兩邊的內容不必都保留，也不必逐項細比。錯的、沒出處的、考試不考的可以刪；讓表變寬、變長卻沒幫助解題的不要加

## 二、範圍與禁止事項

**範圍**：`00_共用` 以外的 11 個科目，順序見第七節。`00_共用` 最後做，做之前先回報

**不要做**：
1. 不跑 `database/scripts/sync_all.py`、不部署、不 push（寫回資料庫與部署由 Opus 驗收後做）
2. 不手改已合併表格的副本那一邊（A 併進 B 時不手改 PDF JSON 的 `headers`、`rows`；B 併進 A 時不手改網頁表本體）。一律改主檔，再跑 `apply --write`
3. 不改 `table_id`、網頁表的容器 ID（`{#kb-…}`）、`reason` 以外的 PDF JSON 欄位
4. 不從 `apply_to_ids` 移除題目。覺得某題不再適用，就保留內容讓它適用；真的做不到，在 `review` 寫下題號與原因
5. 不憑記憶補新的事實。融合的內容只能來自這兩張表、或同一篇知識頁已有的文字。數字、劑量、切點只在兩邊一致或知識頁有來源時才寫
6. 不動「只有網頁有」的表（第三節 3.5）
7. 不改知識頁表格以外的段落，除了：表下的列點和新表重複時刪掉重複的部分、或把列點的內容搬進表格（見 06_行政 排班表）

## 三、判斷原則

### 3.1 選方向

- **預設 A 併進 B**：網頁表有來源、有題庫用語提醒、列通常較多
- **B 併進 A** 只在：PDF 表的結構明顯更貼近考題（例如有分期代號、對應的臨床例子），而網頁表內容少、沒有獨有的細節。試辦 22 對只有 1 對是 B（情境領導）
- 兩邊欄位設計差很多、硬併會變成 6 欄以上的寬表 → **不合併**（`rejected`）

### 3.2 融合什麼（主檔＝網頁時）

PDF 獨有、正確、而且對解題有幫助的才補進網頁表，優先用這些方式，**能塞進既有欄就不要加新欄**：

| PDF 有的 | 怎麼融合 | 試辦例子 |
|---|---|---|
| 英文名稱 | 加在第一欄名稱後面，`**中文**(English)` | 平衡計分卡四構面、溝通方向 |
| 判斷用的二元欄（是／否） | 可以加成新欄，表維持 ≤ 5 欄 | 病人安全事件加「接觸病人／造成傷害」 |
| 情境、適用對象 | 補進既有的「關鍵字」「例子」欄 | 照護模式補人力組成 |
| 網頁表缺的一列 | 加一列；若表下列點已寫過，搬進表並刪列點 | 排班加週期性（循環式） |
| 對策、比較對象 | 補一句在最相關的格 | 光圈效應加對策 |

**要刪掉、不採用的**：
1. 和網頁表或題庫答案矛盾的（例：PDF 寫「隔離病房→個案護理」，題庫答案是全責）
2. 沒有出處、放錯表的（例：管理理論時期表裡的 Herzberg）
3. 書與書之間說法不一的數字（例：計畫的年限切點）
4. 考古題沒考、只是讓表更完整的列（例：焦點團體）

### 3.3 什麼時候看考古題

**只在拿不準的時候看**，不必每張表逐題看。拿不準是指：某段內容要留還是刪、兩邊說法矛盾、或 PDF 的例子看起來可疑

查一題：

```bash
cd 多保命護理分章
grep -rn -A14 "ID: 105-1_FA_073" 02_chaptered
```

看 `ques`、`ans` 與 `sol`。`ans` 是考選部答案，**不能改**；`sol` 是 AI 詳解，可能錯。有考到就保留並寫進表；沒考到就可以刪。在 ledger 的 `note` 寫上依據的題號

### 3.4 一對多、沒有候選

| 情況 | 做法 | ledger |
|---|---|---|
| 一張 PDF 表的內容在知識頁分成兩張以上的表 | 不合併 | `rejected`，`reason: "一對二：…"`，`kb` 填最接近的那張 |
| PDF 表沒有候選，或候選都不是同主題 | 照舊 | `keep`，`reason: "沒有同主題的網頁表"` |
| 沒有候選，但引用 ≥ 3 題，且知識頁有明顯對應的段落 | 放進知識頁（見 4.6） | 放好後變成一對 `merged` |

### 3.5 只有網頁有的表

不處理（規格第八節 B1）。之後另外挑

### 3.6 拿不準時

照你最好的判斷做完，並在該筆加 `"review": "要審的問題（一句話）"`。這些會集中交給審核者看。**不要因為拿不準就停下來**

## 四、每個科目的步驟

以下指令都在 `rnhighpass-quiz` 執行，node 要 22 版：

```bash
cd /Users/jimmy/Projects/多保命測驗/rnhighpass-quiz
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
S=07_內外   # 這次的科目
```

### 4.1 產生候選

```bash
node scripts/table-merge.mjs candidates --subject $S
```

輸出 `多保命護理分章/tables/merge-candidates/$S.md`：每張 PDF 表最多 3 個網頁表候選與分數。分數只是線索，**同主題要你看表判斷**

### 4.2 逐對比對、寫進 ledger

對每張 PDF 表：

```bash
node scripts/table-merge.mjs diff <pdf_id> <kb_id>
```

決定後寫進 `多保命護理分章/tables/merge-ledger.json` 的 `pairs`（每張 PDF 表一筆，**沒有候選的也要寫 keep**）：

```json
{
  "pdf": "tbl_admin_patient_safety_events",
  "kb": "kb-patient-safety-reporting-event-classification-26918048",
  "status": "approved",
  "primary": "kb",
  "suggestion": "先融合再 A",
  "reason": "網頁表有例子與來源；PDF 多了接觸病人／造成傷害兩個判斷欄",
  "note": "網頁加「接觸病人／造成傷害」兩欄",
  "decided": "2026-12-05"
}
```

| 欄位 | 寫什麼 |
|---|---|
| `status` | 要合併的先寫 `approved`（`apply --write` 會自動改成 `merged`）；不合併 `rejected`；只留 PDF `keep` |
| `primary` | `kb`（A 併進 B）或 `pdf`（B 併進 A）；`rejected`、`keep` 不用寫 |
| `suggestion` | `A 併進 B`／`先融合再 A`／`B 併進 A`／`先融合再 B`／`不合併`／`只留 PDF` |
| `reason` | 一句話：為什麼選這個方向，或為什麼不合併 |
| `note` | **做了什麼**：補了什麼、刪了什麼、依據哪一題。沒有融合就寫「直接用網頁版」 |
| `review` | 選填，拿不準時寫要審的問題 |

### 4.3 融合（只有「先融合」的要做）

**主檔＝網頁**：直接改知識頁的表格。遵守第六節的寫作規則

**主檔＝PDF**：改 PDF JSON 的 `headers`、`rows`，並且**先把文字改成知識庫寫法**（全形標點、粗體、括號規則），因為這份內容會原樣寫進知識頁。可以先跑 `node scripts/table-merge.mjs md <pdf_id>` 看轉出來的樣子

### 4.4 寫入

```bash
node scripts/table-merge.mjs apply <pdf_id>            # 先看 dry-run
node scripts/table-merge.mjs apply <pdf_id> --write    # 寫入、存快照、ledger 改 merged
```

B 併進 A 時，dry-run 會列出「文字已變的格」：寫入後到知識頁看表格上下文，確認：
1. 表格標題（`title="…｜…"` 的後半）和新表頭一致，不一致就改
2. 表下的列點沒有和新表重複；重複的刪掉
3. 原本的連結（`[[slug#id]]`）需要的話補回

改了知識頁表格本體後要再跑一次 `apply <pdf_id> --write`，兩邊才會一致

### 4.5 產生對照檔與檢查

```bash
node scripts/table-merge.mjs check
node scripts/table-merge.mjs pairs
node scripts/table-merge.mjs report --subject $S
python3 scripts/normalize-punctuation.py          # dry-run，有列出就修
python3 scripts/source-scan.py
node scripts/build-knowledge.mjs
```

### 4.6 放進知識頁（只有 PDF 有、要放進去的）

1. `node scripts/table-merge.mjs md <pdf_id>` 轉成 `:::table` 語法
2. 放進 `apply_to_ids` 的題目最常落在的那篇文章、最相關的段落後面
3. 改寫成知識庫寫法；容器 ID 改成 `kb-<文章 slug>-<主題>`（小寫英數與 `-`，全站唯一），`title` 寫「文章標題｜表格主題：欄1／欄2／…」
4. ledger 該筆改成 `kb: <新 ID>`、`status: "approved"`、`primary: "kb"`，再照 4.4 寫入

### 4.7 驗收、commit

```bash
node scripts/table-merge-accept.mjs --subject $S --no-build   # 先快速看
```

修到沒有 ✗ 之後 commit **兩個 repo**（一科各一個 commit），再跑完整驗收（含建置與工作區乾淨）：

```bash
git -C ../../多保命護理分章 add tables analysis/table-merge && git -C ../../多保命護理分章 commit -m "C2：$S 表格合併"
git add content public/knowledge-data src/data && git commit -m "C2：$S 表格合併（N 對合併、M 對不合併）"
node scripts/table-merge-accept.mjs --subject $S
```

完整驗收通過才算這科完成。更新第七節的進度表（一起 commit），然後做下一科

## 五、驗收腳本檢查什麼

`scripts/table-merge-accept.mjs`，✗ 擋驗收、△ 只提醒：

| 檢查 | 結果 |
|---|---|
| 該科每張 PDF 表都在 ledger，狀態是 `merged`／`rejected`／`keep` | ✗ |
| `merged` 有 `note`、`primary`；`rejected`／`keep` 有 `reason` | ✗ |
| 有合併前快照（代表是用 `apply --write` 寫的）；`table_id` 沒變 | ✗ |
| `apply_to_ids` 少了題目卻沒記在 `analysis/題目修正紀錄.md` | ✗ |
| 網頁表每列格數和表頭一致 | ✗ |
| 表格寫作規則：句尾「。」、括號全半形、中文和括號間空白、中文旁半形 `, ; :`、中文之間半形 `/`、字面 `\n`、`➔`、西里爾／亞美尼亞字元 | ✗ |
| `check`：全站已合併的對逐格相同 | ✗ |
| `src/data/table-pairs.json` 和 ledger 一致；對照報告存在 | ✗ |
| `build-knowledge` 通過、單元測試通過、兩個 repo 沒有未 commit 的相關檔案 | ✗ |
| 標了 `review`、`apply_to_ids` 有新增或是空的、超過 5 欄、超過 16 列、中文字之間有空白 | △ |

## 六、知識庫寫作規則（表格內）

完整規則在 `rnhighpass-quiz/AGENTS.md` 與 `docs/positioning.md`，表格最常踩的：

1. 每格句尾不加「。」
2. 括號內有中文用全形「（）」，只有英文、數字、縮寫用半形「()」；括號旁不留空白：`**告知型**(telling)`、`**資本預算**（如購置醫療設備）`
3. 中文旁的逗號、冒號、分號用全形；中文之間的分隔用「／」或「、」，不用半形 `/`
4. 換行用 `<br>`，不用 `\n`；箭頭用 `→`
5. 關鍵字用 `**粗體**`，一格不要整句粗體
6. 縮寫第一次出現寫英文全名（同一頁已寫過就不用）
7. 中文字之間不加空白（PDF 常見「能力不足 且 意願低」，要寫成「能力不足且意願低」或「能力不足、意願低」）

## 七、科目順序與進度

依表格數由少到多。每做完一科更新這張表：

| 順序 | 科目 | PDF 表 | 狀態 | merged／rejected／keep | review | commit（分章／網站） |
|---|---|---|---|---|---|---|
| 試辦 | 06_行政 | 22 | 完成 2026-12-04 | 19／3／0 | 0 | c817ec9／335a25f |
| 1 | 04_微免 | 24 | 完成 2026-12-04 | 19／5／0 | 9 | 27b7ea5／9596b1d |
| 2 | 10_精神 | 24 | 完成 2026-12-04 | 20／4／0 | 5 | af821ac／af32dca |
| 3 | 08_產科 | 27 | 完成 2026-12-04 | 25／2／0 | 11 | c880308／522313a |
| 4 | 02_病理 | 30 | 完成 2026-12-04 | 20／8／2 | 7 | 2543f31／556e82e |
| 5 | 03_藥理 | 30 | 完成 2026-12-04 | 19／11／0 | 8 | 303c70b／d387f79 |
| 6 | 11_社區 | 32 | 完成 2026-12-04 | 24／7／1 | 11 | 43514eb／05068bf |
| 7 | 05_基護 | 35 | 完成 2026-12-04 | 27／8／0 | 16 | 29cf873／698a0f8 |
| 8 | 07_內外 | 37 | 完成 2026-12-04 | 26／11／0 | 22 | e3b3c02／37eaa83 |
| 9 | 09_兒科 | 37 | 完成 2026-12-04 | 26／11／0 | 26 | ec1a05a／8591dc6 |
| 10 | 01_生解 | 40 | 完成 2026-12-04 | 29／11／0 | 24 | 450c8db／949650b |
| 11 | 00_共用 | 46 | 完成 2026-12-04 | 40／6／0 | 39 | ac00b93／本列提交 |

## 八、每科做完的回報（中文）

1. 數字：merged／rejected／keep，其中先融合幾對、B 併進 A 幾對、放進知識頁幾張
2. `review` 清單：PDF 表 ID、一句話問題
3. 驗收輸出的 △ 摘要
4. 兩個 commit 的 hash

## 九、還原

一對做錯：還原兩邊檔案（`git checkout <commit>^ -- <檔案>`），刪掉 `analysis/table-merge/snapshots/<pdf_id>.json`，ledger 該筆改回 `approved` 重做，或改成 `rejected`
