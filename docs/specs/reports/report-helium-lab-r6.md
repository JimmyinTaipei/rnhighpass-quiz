# report-helium-lab-r6

> 分支：`helium-lab-r6`（從 `main` 開）｜製作與自審：Antigravity Helium（high）｜日期：2026-12-20
> 範圍：只改知識庫內容、建置產物、掃描報告、清單與本報告，不改程式、不部署、不合併；**依 12-20 指示不開 dev server、不截圖（併入第 51 節統一截圖）**

## 1. 改了哪些檔

### 新增知識頁（5 篇）
- `content/knowledge/lab/bone-marrow-exam.md`（源自融合版 `r6-bone-marrow-exam.md`，忽略 `r6-bone-marrow-exam-downgraded-draft.md`）：移除文末待核對清單、交回前自檢與草稿內部標記（`summary` 與內文「融合草稿」字樣）；補回 `leukemia.md` 與 `blood-hemostasis.md` 搬入的國考重點（不用肋骨脊椎、成人不選脛骨、評估骨髓壓力不是目的、胸骨第 2–3 肋間僅抽吸、兒童加壓至少 15 分鐘、第 1 小時密切觀察出血、24 小時乾燥）；保留「舊砂袋 2 小時、臥床 6–8 小時」國考舊答案＋現行院規短觀察加註；`method: invasive`、`system: hematology-immunology`、`alsoIn: [oncology]`、`group: coagulation-labs`
- `content/knowledge/lab/bronchoscopy.md`（源自 `r6-bronchoscopy.md`）：移除待核對清單與自檢，內文裸網址改為 Markdown 連結；保留 `respiratory-assessment.md` 搬入的國考重點（不常規給 atropine、不需抬高 80–90 度、不需臥床 4 小時以上、少量血絲痰不需立即通知醫師、反射恢復後可含冰塊或溫水）；`method: invasive`、`system: respiratory`（無 group）
- `content/knowledge/lab/colonoscopy.md`（源自 `r6-colonoscopy.md`）：移除待核對清單與自檢，內文裸網址改為 Markdown 連結；`#exam-points` 延遲出血與表格對齊（數日至 2 週常見、少數至 4 週），並補回 `gi-diagnostic-procedures.md` 國考 109-2_MS_013 禁忌（嚴重心絞痛、急性潰瘍性結腸炎、剛切除息肉後；便秘非禁忌）、國考 111-1_FA 左側臥（乙狀結腸鏡才用膝胸臥）、國健署 114 年 1 月擴大補助說明與低渣／清流質例子；`method: invasive`、`system: digestive`、`alsoIn: [oncology]`、`group: gi-labs`
- `content/knowledge/lab/egd.md`（源自 `r6-egd.md`）：移除待核對清單與自檢；補回 `gi-diagnostic-procedures.md` 國考重點（無放射線傷害、「無須禁食」錯、可依醫囑給 atropine 減少分泌）；`method: invasive`、`system: digestive`、`group: gi-labs`
- `content/knowledge/lab/thoracentesis.md`（源自 `r6-thoracentesis.md`）：移除待核對清單與自檢，內文裸網址改為 Markdown 連結；補回 `respiratory-assessment.md` 國考重點（不需禁食、不需常規給 atropine、術後合併症不包括凝血功能變差、術後 SpO₂ 88% 最需緊急處理）與 `chest-tube` 連結；`method: invasive`、`system: respiratory`、`alsoIn: [critical-care]`（無 group）

### 修改既有知識頁（5 篇，單一來源互連與精簡）
- `content/knowledge/lab/gi-diagnostic-procedures.md`：`#summary`、`#comparison` 胃鏡與大腸鏡兩列縮成摘要並連至 `[[egd]]`、`[[colonoscopy]]`，`#related` 補單項詳頁連結；`updated: 2026-12-20`；保留全部 8 個 `{#id}`、1 張 `kb-` 表 ID、5 個 `::questions`（`#liver-biopsy` 留待 R8 拆頁）
- `content/knowledge/disease/colorectal-cancer.md`：`#colonoscopy` 縮成 2 行摘要＋`[[colonoscopy]]`；保留全部 16 個 `{#id}`、3 張 `kb-` 表 ID、12 個 `::questions`
- `content/knowledge/care/respiratory-assessment.md`：`#bronchoscopy` 與 `#thoracentesis` 縮成 2–3 行摘要＋`[[bronchoscopy]]`、`[[thoracentesis]]`；保留全部 19 個 `{#id}`、10 張 `kb-` 表 ID、15 個 `::questions`
- `content/knowledge/disease/leukemia.md`：`#bone-marrow-aspiration` 縮成 2 行摘要＋`[[bone-marrow-exam]]`＋2 列摘要表（沿用原表 ID）；`updated: 2026-12-20`；保留全部 15 個 `{#id}`、5 張 `kb-` 表 ID、7 個 `::questions`
- `content/knowledge/physiology/blood-hemostasis.md`：`#bone-marrow-exam` 縮成 2 行摘要＋`[[bone-marrow-exam]]`＋2 列摘要表（沿用原表 ID）；`updated: 2026-12-20`；保留全部 14 個 `{#id}`、6 張 `kb-` 表 ID、9 個 `::questions`

### 建置產物、掃描報告與清單
- `node scripts/build-knowledge.mjs` 更新：`public/knowledge-data/`、`src/data/knowledge/`
- `python3 scripts/source-scan.py` 更新：`docs/uptodate-scan.md`
- `docs/specs/checklist.md`：第三節第 4 項「檢驗頁擴充」下新增一行狀態（不打勾）

## 2. 本包拍板與 slug 修正

1. **骨髓檢查融合版**：採 `r6-bone-marrow-exam.md` 融合版，未使用 `r6-bone-marrow-exam-downgraded-draft.md`；已清除內部編修字樣（如「融合草稿」與版本說明）
2. **砂袋與臥床**：「舊砂袋 2 小時、臥床 6–8 小時」維持國考舊答案＋現行院規短觀察加註形式
3. **站內連結 slug 修正**（依 `review-r4-r8.md` 第二節）：
   - `egd.md`：`[[anemia]]` → `[[anemias]]`、`[[gi-bleeding]]`／`[[peptic-ulcer]]` → `[[upper-gi-disorders]]`
   - `colonoscopy.md`：`[[gi-bleeding]]`／`[[inflammatory-bowel-disease]]` → `[[lower-gi-disorders]]`
   - `bronchoscopy.md`：`[[pneumothorax]]` → `[[pleural-chest-trauma]]`
   - `thoracentesis.md`：`[[pleural-effusion]]` → `[[pleural-chest-trauma#effusion]]`、`[[pneumothorax]]` → `[[pleural-chest-trauma]]`
   - `bone-marrow-exam.md`：`[[anemia]]` → `[[anemias]]`
   - 跨輪連結處理：`bone-marrow-exam.md` 與 `egd.md` 原指向 R7 尚未建立的 `[[pt-inr-aptt]]`，本分支暫改指 `[[coagulation-tests|凝血]]`（第 51 節 R7 落地後改回 `[[pt-inr-aptt|凝血]]`）

## 3. 剩餘「待核對」統計（5 篇新頁）

| 檔案 | 「待核對」出現次數 | 行數 |
| --- | ---: | ---: |
| `content/knowledge/lab/bone-marrow-exam.md` | 5 | 5 |
| `content/knowledge/lab/bronchoscopy.md` | 13 | 12 |
| `content/knowledge/lab/colonoscopy.md` | 15 | 14 |
| `content/knowledge/lab/egd.md` | 23 | 22 |
| `content/knowledge/lab/thoracentesis.md` | 23 | 21 |
| **合計** | **79** | **74** |

## 4. 檢查結果

| 項目 | 結果 | 說明 |
| --- | --- | --- |
| `node scripts/build-knowledge.mjs` | 通過 | 知識庫 427 篇、6,204 個知識點、4,523 條連結、62 個嵌入、3,206 個考題欄位；章節對照 660/660 H2、162/162 章涵蓋；靜態題數 9,210 題一致 |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | `12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過`；放行 0 章、未列入清單警告 0 筆 |
| `python3 scripts/source-scan.py` | 通過 | `{'無重疊': 427}`（本機無 `相關資源/` UpToDate 匯出檔，僅檢查形似字元） |
| `python3 scripts/normalize-punctuation.py`（dry-run） | 通過 | 本輪 10 檔 `0 個檔、0 行有變動`、`括號裡有括號(全部)(0)` |
| 既有頁 `{#id}`／`kb-` 表／`::questions` 比對 `main` | 通過 | `gi-diagnostic-procedures`（8/1/5）、`colorectal-cancer`（16/3/12）、`respiratory-assessment`（19/10/15）、`leukemia`（15/5/7）、`blood-hemostasis`（14/6/9），全部 0 遺失 |
| 同前綴清單分層檢查 | 通過 | 5 篇新頁皆無連續 2 行以上同階段前綴 |
| 截圖 | 依交辦略過 | 使用者 12-20 指示本包不開 dev server、不截圖，留到第 51 節（`helium-lab-r7r8`）統一截圖 |

## 5. 下一步

- 已 commit 至 `helium-lab-r6`，直接接著開 `helium-lab-r7r8` 執行第 51 節（檢驗第 7＋8 輪落地，並一次補截 R6＋R7＋R8 的 1440px 淺色截圖）
