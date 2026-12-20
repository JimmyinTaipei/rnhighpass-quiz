# report-helium-list-phases

> 分支：`helium-list-phases`（從 `main` 開）｜製作：Antigravity Helium（high）｜日期：2026-12-20
> 範圍：只改知識頁清單結構與建置產物、截圖、本報告，不改程式、不部署、不合併

## 1. 全站掃描結果

依規定以 `grep -rnE "^- [^：]{1,6}(前|中|後)：" content/knowledge`（並擴充檢查粗體、縮排與編號清單前綴）掃描全站 426 份 markdown：

- **修改前**：Python Unicode regex `^- [^：]{1,6}(前|中|後)：` 命中 47 檔、86 行（含非階段如 `影響預後`、`為什麼在血中`、`32 週以前` 等）；符合「**同一個階段前綴連續 2 行以上**」的僅有 **2 頁、6 組、23 行**（其餘皆為單行前綴，依規則保留原樣）。
- **修改後**：Python Unicode regex 剩餘 63 行（86 − 23 = 63，無任何連續 2 行以上的同前綴階段項）；另 macOS `grep -rnE "^- [^：]{1,6}(前|中|後)："` 因以 UTF-8 位元組計算 `{1,6}`，修改後回報 34 行。

## 2. 改了哪些頁幾處

### 實際修改（2 頁，共 6 組／23 行）

1. **`content/knowledge/lab/wbc.md`**（`## 前中後護理 {#nursing-care}`，L133–144；3 組／12 行）
   - `檢查前`：連續 4 行 → 父項 `- 檢查前` + 縮排 3 格 `1.`–`4.`
   - `檢查中`：連續 3 行 → 父項 `- 檢查中` + 縮排 3 格 `1.`–`3.`
   - `檢查後`：連續 5 行 → 父項 `- 檢查後` + 縮排 3 格 `1.`–`5.`
   - 內容文字、外部來源連結與 `[[platelet]]` 內連皆原字保留；無句尾「。」
2. **`content/knowledge/lab/chest-xray.md`**（`## 前中後護理 {#nursing-care}`，L101–111；3 組／11 行）
   - `檢查前`：連續 5 行 → 父項 `- 檢查前` + 縮排 3 格 `1.`–`5.`
   - `檢查中`：連續 3 行 → 父項 `- 檢查中` + 縮排 3 格 `1.`–`3.`
   - `檢查後`：連續 3 行 → 父項 `- 檢查後` + 縮排 3 格 `1.`–`3.`
   - 內容文字原字保留；無句尾「。」

### 指定清單中確認後保留原樣（14 頁）

| 頁面 | 命中狀況 | 處理 |
|---|---|---|
| `colorectal-cancer` | `檢查後：` 1 行 | 保留原樣 |
| `gi-diagnostic-procedures` | `檢查前：` 1 行、`檢查後：` 1 行（不相鄰） | 保留原樣 |
| `blood-hemostasis` | `檢查前：` 1 行、`檢查後：` 1 行 | 保留原樣 |
| `congenital-heart-disease` | `術前：` 1 行 | 保留原樣 |
| `gynecologic-cancers` | `術後：` 1 行 | 保留原樣 |
| `benign-gynecologic-disorders` | `術前：` 1 行、`術中：` 1 行（另 L87/L91/L109 已是無冒號父項＋縮排 3 格 `1.`） | 保留原樣 |
| `urologic-disorders` | `術前：` 1 行；L314 `- 術後：` 已是父項＋縮排 3 格 `1.`–`4.` | 保留原樣 |
| `lung-cancer` | `術後：` 1 行 | 保留原樣 |
| `hyperthyroidism` | `術後：` 1 行 | 保留原樣 |
| `osteoarthritis` | `術後：` 1 行 | 保留原樣 |
| `depressive-disorder` | `治療前：` 1 行 | 保留原樣 |
| `cardiac-catheterization` | `術前：` 1 行、`術後：` 1 行（L113–114 為 `股動脈：` 非階段前綴） | 保留原樣 |
| `dialysis-crrt` | L123 `- 術後：`、L153 `- **透析前**：`、L287 `- **術後**：` 皆已是父項＋縮排子清單 | 保留原樣 |
| `thrombolytics` | `給藥後：` 1 行 | 保留原樣 |

### 建置產物同步更新

- `node scripts/build-knowledge.mjs` 更新：`public/knowledge-data/articles/wbc.json`、`public/knowledge-data/articles/chest-xray.json`、`public/knowledge-data/search.json`、`src/data/knowledge/index.json`

### 引用確認

- 全站 grep 確認 `wbc`、`chest-xray` 之 `#nursing-care` 區塊均未被 `::embed` 或 `:::table` 引用；無 `{#id}`、`::questions`、`:::table` 變動。

## 3. 檢查結果

| 項目 | 結果 | 說明 |
|---|---|---|
| `node scripts/build-knowledge.mjs` | 通過 | 知識庫 415 篇、6,073 個知識點、4,285 條連結、62 個嵌入、3,206 個考題欄位；章節對照 660/660 H2、162/162 章涵蓋；靜態題數 9,210 題一致 |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | `12-20 核帳 26 章 1860＋543，聯集 2182 題，316 引用及 CBC 三錨七表通過`；未列入清單警告 0 筆 |
| `python3 scripts/normalize-punctuation.py`（dry-run） | 通過（無新增） | 僅回報既有的 5 檔 12 行（皆為 PDF／DOI 網址內半形 `)` 誤判，本次改動段落零命中） |
| `{#...}` 錨點集合比對（vs `main`） | 通過 | 檢查 426 份檔，差異 0 筆 |
| 1440 淺色截圖（3400 埠） | 通過 | `consoleErrors: []`、`exceptions: []`；已關掉 3400 埠並刪除 `.next` |

截圖檔案（`docs/specs/reports/`）：
- `helium-list-phases-wbc-light-1440.png`（`/learn/wbc#nursing-care`：「十、前中後護理」顯示三組父項與縮排 `1.`–`4.`／`1.`–`3.`／`1.`–`5.`，連結正常）
- `helium-list-phases-chest-xray-light-1440.png`（`/learn/chest-xray#nursing-care`：「八、前中後護理」顯示三組父項與縮排 `1.`–`5.`／`1.`–`3.`／`1.`–`3.`，下方表格正常）
- `helium-list-phases-cardiac-catheterization-light-1440.png`（`/learn/cardiac-catheterization#summary`：「一、重點摘要」單行 `術前：`、`術後：` 保留原樣，版面正常）

## 4. 順手觀察（未擴改，供 A 參考）

- `content/knowledge/lab/wbc.md` L51–55 有連續 5 行 `用途：`（非 `前/中/後` 階段前綴，不在本次範圍內未動）。
- `dialysis-crrt.md`（L123、L153、L287）與 `urologic-disorders.md`（L314）已有縮排子清單的階段父項仍帶句尾冒號「：」，因非連續重複前綴未改，若後續要統一可再清。
