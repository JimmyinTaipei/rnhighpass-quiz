# 知識頁拿掉課本來源（helium-textbook-sources）回報

> 日期：2026-12-20｜製作者：Antigravity Helium｜分支：`helium-textbook-sources`（worktree：`../rnhighpass-quiz-h`）
> 規格：`docs/specs/knowledge-remove-textbook-sources.md`

## 1. 改了哪些檔

共改動 `content/knowledge/` 下 **116 檔**（`+427 / -679` 行），另新增清理腳本 1 支、本回報與截圖 5 張、更新 `docs/specs/checklist.md` 第三節狀態行：

- `scripts/strip-textbook-sources.py`（新增）：dry-run 優先的知識頁課本出處清理腳本（預設 dry-run、`--write` 寫入、`--diff-out` 輸出對照、`--suspect-out` 輸出疑似照課本表格編排清單）
- `docs/specs/reports/report-helium-textbook-sources.md`（新增）：本回報
- `docs/specs/reports/ts-observation-communication-light-1440.png`（新增）：抽查截圖
- `docs/specs/reports/ts-dialysis-crrt-light-1440.png`（新增）：抽查截圖
- `docs/specs/reports/ts-pediatric-genitourinary-light-1440.png`（新增）：抽查截圖
- `docs/specs/reports/ts-child-growth-development-light-1440.png`（新增）：抽查截圖
- `docs/specs/reports/ts-nursing-concepts-health-light-1440.png`（新增）：抽查截圖
- `docs/specs/checklist.md`（修改）：第三節新增本包狀態行（不打勾）

### `content/knowledge/` 異動檔案清單（116 檔）

- `content/knowledge/admin/hr-management-recruitment.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/child-growth-development.md`（+19/-27）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/community-assessment.md`（+1/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/community-mental-health.md`（+4/-4）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/documentation-orders.md`（+2/-15）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/emergency-nursing.md`（+10/-16）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/end-of-life-care.md`（+1/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/environmental-food-hygiene.md`（+4/-4）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/epidemiology.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/family-nursing.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/health-administration-system.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/health-education.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/home-care-discharge-planning.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/hospitalized-child.md`（+15/-17）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/infection-control.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/labor-pain-relief.md`（+4/-4）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/long-term-care.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/national-health-insurance.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/nursing-concepts-health.md`（+5/-17）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/nursing-process.md`（+0/-23）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/observation-communication.md`（+1/-18）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/obstetric-nursing-foundations.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/patient-safety-environment.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/pediatric-injuries.md`（+20/-26）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/pediatric-nursing-foundations.md`（+8/-8）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/postpartum-care.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/postpartum-psychosocial-adaptation.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/respiratory-assessment.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/school-health.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/care/wound-dressings.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/device/arterial-line.md`（+4/-4）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/device/artificial-airway.md`（+7/-7）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/device/central-venous-catheter.md`（+2/-6）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/device/chest-tube.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/device/dialysis-crrt.md`（+30/-39）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/device/iabp-ecmo.md`（+6/-8）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/device/mechanical-ventilation.md`（+7/-7）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/acute-kidney-injury.md`（+3/-7）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/anaphylaxis.md`（+4/-4）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/anemias.md`（+4/-4）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/ards-respiratory-failure.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/arrhythmias.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/bleeding-disorders.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/burns.md`（+5/-5）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/cancer.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/chromosomal-disorders.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/chronic-kidney-disease.md`（+3/-7）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/delirium.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/dementia.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/fractures.md`（+4/-6）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/glomerular-diseases.md`（+15/-19）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/gynecologic-cancers.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/hyperthyroidism.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/liver-cirrhosis.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/parathyroid-disorders.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/pediatric-genitourinary.md`（+11/-13）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/pediatric-musculoskeletal.md`（+5/-5）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/peripheral-vascular-disease.md`（+10/-20）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/pleural-chest-trauma.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/pneumonia.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/pressure-injury.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/shock.md`（+8/-14）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/skin-diseases.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/stroke.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/thyroid-nodules-cancer.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/upper-gi-disorders.md`（+2/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/urologic-disorders.md`（+18/-27）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/disease/valvular-heart-disease.md`（+3/-9）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/drug/antidotes.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/drug/gi-drugs.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/drug/hematinics.md`（+4/-4）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/drug/pituitary-hormones.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/lab/abg.md`（+1/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/lab/blood-glucose.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/lab/calcium-phosphate.md`（+6/-6）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/lab/coagulation-tests.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/lab/gi-diagnostic-procedures.md`（+5/-5）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/lab/liver-function.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/lab/renal-function-tests.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/lab/urinalysis.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/lab/urologic-diagnostic-procedures.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/autonomic-nervous-system.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/b-lymphocytes.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/blood-hemostasis.md`（+10/-11）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/blood-vessels.md`（+6/-6）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/brain-anatomy.md`（+4/-6）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/cardiac-output.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/coronary-circulation.md`（+5/-5）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/cranial-nerves.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/edema-shock.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/fluid-electrolytes.md`（+4/-8）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/gas-exchange-transport.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/gi-anatomy-physiology.md`（+8/-8）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/immunoglobulins-hla.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/inflammation-repair.md`（+3/-31）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/kidney-urinary-physiology.md`（+6/-6）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/labor-process.md`（+1/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/liver-biliary-pancreas.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/respiratory-anatomy.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/skeletal-system.md`（+3/-8）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/skin.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/special-senses.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/t-lymphocytes.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/physiology/ventilation-mechanics.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/admission-discharge-specimens.md`（+2/-11）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/bandaging.md`（+1/-10）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/bowel-elimination.md`（+1/-20）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/cpr.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/enteral-parenteral-nutrition.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/heat-cold-therapy.md`（+2/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/hygiene-comfort-care.md`（+0/-2）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/injections.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/medication-administration-principles.md`（+1/-1）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/non-parenteral-medication.md`（+4/-4）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/oxygen-therapy.md`（+3/-3）：移除課本／原文書／表號／同書等出處標注
- `content/knowledge/procedure/urinary-elimination.md`（+3/-20）：移除課本／原文書／表號／同書等出處標注

> 注：分類統計：`admin` 1、`care` 29、`device` 7、`disease` 31、`drug` 4、`lab` 9、`physiology` 23、`procedure` 12。frontmatter 的 `sources` 欄位確認**未渲染於頁面**（`scripts/build-knowledge.mjs` 未讀取 `data.sources`），全數保留作內部紀錄。

## 2. 驗收逐項結果（規格 1～6）

### 驗收 1：`grep -rn "同書" content/knowledge` 只剩非出處內容敘述
- **結果**：通過（排除 frontmatter 後僅剩 **1 條**）
- 保留清單：
  - `content/knowledge/admin/nurse-staffing-policy.md:134`：「不同書對功能彈性、時間彈性的歸類略有差異，**以考選部公告答案與題幹用字為準**」— 為內容差異敘述，非出處標注。

### 驗收 2：`grep -rnE "(表|技術|圖) ?[0-9]+-[0-9]+" content/knowledge` 剩下的逐條說明
- **結果**：通過（排除 frontmatter 後僅剩 **1 條**）
- 保留清單：
  - `content/knowledge/disease/bleeding-disorders.md:147`：`來源：[WFH 血友病指引第 3 版表 2-1](https://doi.org/10.1111/hae.14046)` — 為國際血友病聯盟（WFH）具名臨床指引＋DOI 連結，依規格保留。

### 驗收 3：`grep -rnE "《|華杏|Robbins|Guyton|Williams|OpenStax|ICU Book" content/knowledge`（排除 frontmatter）剩下的逐條說明
- **結果**：通過（共 110 行）
  - **法規／指引／政府與官方文件 `《...》`**：**102 行**（含《醫療法》《護理人員法》《精神衛生法》《傳染病防治法》《學校衛生法》《飲用水水質標準》《國民體適能檢測實施辦法》《專科護理師分科及甄審辦法》《2025 衛生福利政策白皮書》《2022 第 2 型糖尿病臨床照護指引》《精實輸血手冊》等），依規格保留。
  - **其他 8 行（逐條說明）**：
    1. `content/knowledge/admin/conflict-change-management.md:71`：`**Robbins 五階段**` — 管理學衝突理論名稱（Stephen Robbins），非 Robbins 病理學課本。
    2. `content/knowledge/care/emergency-nursing.md:221`：`WHO《Guidelines for the management of snakebites》2nd ed. 2016，6.7.4` — WHO 臨床指引，依規格保留。
    3. `content/knowledge/care/psychodynamic-theories.md:148`：`年齡切分各書略有不同（例如 OpenStax 的口腔期為 0–1 歲、肛門期 1–3 歲）` — 說明各書年齡切分差異的舉例敘述，非單純出處（見第 6 節，請 A 決定是否改寫成不點名 OpenStax）。
    4. `content/knowledge/drug/antiarrhythmics.md:26`：`Vaughan Williams` — 抗心律不整藥分類名稱。
    5. `content/knowledge/drug/antiarrhythmics.md:55`：`Vaughan Williams 分類與作用機轉` — 同上，表格標題。
    6. `content/knowledge/physiology/blood-pressure-regulation.md:210`：`（Guyton 模型）` — 腎臟長期調節血壓的生理學模型名稱，非課本出處。
    7. `content/knowledge/procedure/non-parenteral-medication.md:40`：`[Doyle & McCutcheon《Clinical Procedures for Safer Patient Care》6.5](https://med.libretexts.org/...)` — 具網址之開放護理操作手冊（LibreTexts），依規格「有網址或具名機構的來源」暫留（見第 6 節請 A 確認）。
    8. `content/knowledge/procedure/non-parenteral-medication.md:158`：同上（具網址之 LibreTexts 操作手冊），暫留請 A 確認。

### 驗收 4：沒有空列點、空括號、行尾多餘標點；`git diff --stat` 範圍
- **空列點**：0 處
- **空括號**：0 處
- **殘留來源標點（`（；`／`；）`／`；：`／`來源：` 後接空白或標點）**：0 處
- **`normalize-punctuation.py`（dry-run，未執行 `--write`）**：僅剩 **1 個檔、1 行**，即已知會改壞 DOI 網址括號的 `content/knowledge/disease/schizophrenia.md:387`。原本因刪除中文書名後變成純英文全形括號的 6 處（`hospitalized-child.md:156`、`community-mental-health.md:257`、`anaphylaxis.md:122`、`shock.md:48`、`hematinics.md:129`、`peripheral-vascular-disease.md:114`）已手動改為半形 `()`。
- **`source-scan.py`**：`{'無重疊' : 404}`（無西里爾／形似字元；註：`相關資源/` 不在此 worktree，故僅做形似字元掃描）。
- **`git diff --stat` 範圍**：commit 只含 `content/knowledge/`、`scripts/strip-textbook-sources.py`、`docs/specs/reports/`（本報告與 5 張截圖）與 `docs/specs/checklist.md`（狀態行）。`build-knowledge.mjs` 產生的 `public/knowledge-data/`、`src/data/knowledge/index.json` 及 `source-scan.py` 產生的 `docs/uptodate-scan.md` 已在截圖完成後還原（比照最近一次 Neon C-3 commit `b8741c80` 慣例，見第 6 節）。

### 驗收 5：`node scripts/build-knowledge.mjs` 通過＋抽 5 頁截圖
- **`node scripts/build-knowledge.mjs` 輸出**：
  - `知識庫:404 篇、5867 個知識點、4035 條連結、62 個嵌入、3206 個考題欄位`
  - `章節對照:401 篇有寫、涵蓋 660/660 個有題目的 H2、162/162 章全部涵蓋`
  - `靜態內容檢查:version.json 與 quiz-index.json 題數一致(9210 題)`
- **截圖抽查（1440×900 淺色，`scripts/shot.mjs --out docs/specs/reports`，`consoleErrors: []`、`exceptions: []`）**：
  - `ts-observation-communication-light-1440.png`（`/learn/observation-communication`）：排版與列點正常，無「來源：同書」殘留
  - `ts-dialysis-crrt-light-1440.png`（`/learn/dialysis-crrt`）：導言與圖表正常，無《內外科護理學》／ICU Book 殘留
  - `ts-pediatric-genitourinary-light-1440.png`（`/learn/pediatric-genitourinary`）：特性列點與每日尿量敘述乾淨，無（同書）／（同書 表 11-1 整理）殘留
  - `ts-child-growth-development-light-1440.png`（`/learn/child-growth-development`）：導言與發展原則乾淨，無（華杏）殘留
  - `ts-nursing-concepts-health-light-1440.png`（`/learn/nursing-concepts-health`）：導言與學者表格渲染正常，無空列點

### 驗收 6：3,000 人用量
- 純靜態知識庫 Markdown 內容清理，零 API、零資料庫、零新增查詢。

## 3. `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`

- `npx tsc --noEmit`：通過（exit code 0，無錯誤）
- `pnpm lint`：通過（`0 errors, 5 warnings`，皆為既有檔案 `scripts/e3-zero-check.mjs` 4 處與 `scripts/table-merge.mjs` 1 處）
- `node scripts/check-ui.mjs`：通過（全部項目「沒有增加」，深色模式兩組宣告一致）

## 4. 3,000 人時的讀寫量

純靜態 Markdown 內容修改（未動任何前端元件、API、Supabase 或 D1 讀寫邏輯），3,000 人使用時**不增加任何讀寫量**。

## 5. 跟規格不同的地方與原因

- 規格驗收 4 寫「`git diff --stat` 只有 `content/knowledge/` 和新腳本」，另依使用者交辦指示於本分支一併 commit `docs/specs/reports/report-helium-textbook-sources.md`、5 張截圖與 `docs/specs/checklist.md` 第三節狀態行。`build-knowledge.mjs` 生成的 `public/knowledge-data/`、`src/data/knowledge/index.json` 與 `docs/uptodate-scan.md` 已還原未納入 commit（與最近 C-3 `b8741c80` 一致）。
- 人工修正階段把部分原本寫「華杏寫…」「課本寫…（華杏內外上冊）」「*The ICU Book* 5e 指出…」而需保留醫學差異對照的句子，改寫為「舊說法為…」「傳統教學…」「部分國內教材…」「現行實務不建議…」等中性敘述，**未改動醫學數值與考點**。
- 另有數行將 `（華杏）` 或 `（《實用兒科護理》）` 移除後，原本同括號內留存的純英文來源（如 `Vessey & Mahon 1990`、`WAO 2020`、`ACC/AHA 2024` 等）依寫作格式補充一併轉為半形括號 `()`。

## 6. 需要 Opus（A）或使用者決定的事

1. **合併部署時請重建靜態知識庫**：本分支未 commit `public/knowledge-data/` 與 `src/data/knowledge/index.json`（比照 C-3 `b8741c80`）；合併 main 後部署前請執行 `node scripts/build-knowledge.mjs`（`pnpm cf:upload` 若會先跑 build-knowledge 則自動涵蓋）。
2. **`content/knowledge/procedure/non-parenteral-medication.md:40,158` 的 LibreTexts 連結**：`[Doyle & McCutcheon《Clinical Procedures for Safer Patient Care》6.5](https://med.libretexts.org/...)` 為具網址的開放教科書，目前依「有網址或具名機構的來源」暫留；若希望連開放教科書也拿掉請告知。
3. **`content/knowledge/care/psychodynamic-theories.md:148`**：內文寫「年齡切分各書略有不同（例如 OpenStax 的口腔期為 0–1 歲、肛門期 1–3 歲）」，為說明差異舉例；若希望不點名 `OpenStax`，可改寫為「部分原文教材」。
4. **疑似照課本表格編排的項目（下節 121 處）**：已依規格刪去表號／圖號／技術號出處，建議後續排 Neon 依自己的分類與順序重編，避免表達結構相似的版權風險。
5. **`content/knowledge/care/pediatric-injuries.md:191`**：原句留有編輯備忘「`毒理與解毒劑總表在第 17 輪 17b 補完`」，本包不動內容僅移除前方 `華杏表 16-3 整理；`，後續可決定是否刪除該備忘字樣。
6. **`content/knowledge/procedure/bowel-elimination.md:362`**：原句為 `- 來源：兒科灌腸細節留產兒輪`，本包移除 `來源：` 保留備忘 `- 兒科灌腸細節留產兒輪`，後續可決定是否刪除。

## 7. `docs-sync-check` 輸出與說明頁更新

- `node scripts/docs-sync-check.mjs`：`文件對應：共 85 頁，3 項需修正`（皆為既有的 `docs/知識庫/c3-30-gemini.md`、`c3-community-gemini.md`、`c3-gemini-技能.md` 缺少對應程式，本包未新增缺漏）。
- 本包不涉及任何跨頁面功能增減，無須更新說明頁。

## 8. 疑似照課本表格編排清單（供後續 Neon 改編）

以下列出本包移除出處前，原標注為「表 X-X 整理」「依同書表…」「圖 X-X」「技術 X-X」「課本整理」等共 **121 筆**紀錄（行號為**修改前**行號，方便回查 git 歷史）：

| 檔案 | 行號 | 原寫的表號／圖號／技術號 |
|---|---|---|
| `content/knowledge/admin/hr-management-recruitment.md` | 84 | 課本整理 |
| `content/knowledge/care/child-growth-development.md` | 113 | 華杏表 1-10 |
| `content/knowledge/care/child-growth-development.md` | 143 | 華杏圖 1-5 |
| `content/knowledge/care/child-growth-development.md` | 166 | 華杏表 1-11 |
| `content/knowledge/care/child-growth-development.md` | 168 | 華杏表 1-11 |
| `content/knowledge/care/child-growth-development.md` | 174 | 華杏表 1-11 |
| `content/knowledge/care/child-growth-development.md` | 212 | 華杏表 1-15 |
| `content/knowledge/care/child-growth-development.md` | 246 | 華杏表 1-12、1-13、1-14 |
| `content/knowledge/care/child-growth-development.md` | 284 | 華杏表 4-2 |
| `content/knowledge/care/child-growth-development.md` | 309 | 華杏表 4-4 |
| `content/knowledge/care/child-growth-development.md` | 332 | 華杏表 4-3 |
| `content/knowledge/care/child-growth-development.md` | 344 | 華杏表 1-17 |
| `content/knowledge/care/community-mental-health.md` | 221 | 課本表 18-1 |
| `content/knowledge/care/community-mental-health.md` | 257 | 課本整理 |
| `content/knowledge/care/community-mental-health.md` | 281 | 課本整理 |
| `content/knowledge/care/documentation-orders.md` | 148 | 同書、表 4-1 |
| `content/knowledge/care/documentation-orders.md` | 169 | 同書表 4-1 |
| `content/knowledge/care/documentation-orders.md` | 189 | 同書、表 4-2 |
| `content/knowledge/care/emergency-nursing.md` | 254 | 內外上冊表 6-24 |
| `content/knowledge/care/environmental-food-hygiene.md` | 58 | 課本表 25-12 |
| `content/knowledge/care/environmental-food-hygiene.md` | 171 | 課本表 25-12 |
| `content/knowledge/care/environmental-food-hygiene.md` | 173 | 課本表 25-12 |
| `content/knowledge/care/family-nursing.md` | 235 | 課本圖 19-2 |
| `content/knowledge/care/family-nursing.md` | 237 | 課本圖 19-2 |
| `content/knowledge/care/health-administration-system.md` | 111 | 課本整理 |
| `content/knowledge/care/health-education.md` | 161 | 華杏《社區衛生護理學》第 4 章表 4-4 |
| `content/knowledge/care/health-education.md` | 162 | 課本表 4-4 |
| `content/knowledge/care/health-education.md` | 163 | 課本表 4-5 |
| `content/knowledge/care/home-care-discharge-planning.md` | 112 | 課本整理 |
| `content/knowledge/care/hospitalized-child.md` | 94 | 華杏表 4-1 |
| `content/knowledge/care/hospitalized-child.md` | 127 | 華杏表 4-1 |
| `content/knowledge/care/hospitalized-child.md` | 191 | 華杏表 4-10 |
| `content/knowledge/care/long-term-care.md` | 112 | 課本圖 16-2 |
| `content/knowledge/care/national-health-insurance.md` | 187 | 課本整理 |
| `content/knowledge/care/nursing-concepts-health.md` | 110 | 同書、表 1-2 |
| `content/knowledge/care/nursing-concepts-health.md` | 129 | 同書、表 1-3 |
| `content/knowledge/care/nursing-concepts-health.md` | 180 | 課本表 1-4 |
| `content/knowledge/care/nursing-concepts-health.md` | 183 | 同書、表 1-4 |
| `content/knowledge/care/nursing-concepts-health.md` | 233 | 同書表 1-5 |
| `content/knowledge/care/nursing-concepts-health.md` | 254 | 同書、表 1-6 |
| `content/knowledge/care/nursing-concepts-health.md` | 276 | 同書表 1-1 |
| `content/knowledge/care/nursing-concepts-health.md` | 289 | 同書、表 1-7 |
| `content/knowledge/care/nursing-process.md` | 101 | 同書表 6-2 |
| `content/knowledge/care/nursing-process.md` | 176 | 同書、表 6-3 |
| `content/knowledge/care/nursing-process.md` | 198 | 同書、表 6-7 |
| `content/knowledge/care/nursing-process.md` | 215 | 同書表 6-6 |
| `content/knowledge/care/nursing-process.md` | 281 | 同書、表 6-9 |
| `content/knowledge/care/nursing-process.md` | 336 | 同書、表 6-10 |
| `content/knowledge/care/observation-communication.md` | 317 | 同書、表 3-3 |
| `content/knowledge/care/observation-communication.md` | 361 | 同書表 3-4 |
| `content/knowledge/care/pediatric-injuries.md` | 98 | 華杏表 16-1 |
| `content/knowledge/care/pediatric-injuries.md` | 112 | 華杏表 16-2 |
| `content/knowledge/care/pediatric-injuries.md` | 193 | 華杏表 16-3 |
| `content/knowledge/care/pediatric-injuries.md` | 268 | 華杏表 16-7 |
| `content/knowledge/care/postpartum-care.md` | 154 | 課本表 12-3 |
| `content/knowledge/care/postpartum-psychosocial-adaptation.md` | 96 | 課本整理 |
| `content/knowledge/device/arterial-line.md` | 80 | 內外上冊圖 10-20 |
| `content/knowledge/device/central-venous-catheter.md` | 209 | 內外上冊表 10-5 |
| `content/knowledge/device/dialysis-crrt.md` | 89 | 《內外科護理學》表 19-19 |
| `content/knowledge/device/dialysis-crrt.md` | 185 | 《內外科護理學》表 19-20 |
| `content/knowledge/device/dialysis-crrt.md` | 227 | 《內外科護理學》表 19-21、19-22 |
| `content/knowledge/device/dialysis-crrt.md` | 255 | 《內外科護理學》表 19-23 |
| `content/knowledge/disease/acute-kidney-injury.md` | 80 | 《內外科護理學》表 19-13 |
| `content/knowledge/disease/acute-kidney-injury.md` | 83 | 同上表 19-12 |
| `content/knowledge/disease/burns.md` | 131 | 內外下冊表 21-14 |
| `content/knowledge/disease/burns.md` | 313 | 內外下冊表 21-20 |
| `content/knowledge/disease/chronic-kidney-disease.md` | 81 | 課本的護理指導重點（表 19-16 |
| `content/knowledge/disease/chronic-kidney-disease.md` | 83 | 課本的護理指導重點（表 19-16 |
| `content/knowledge/disease/chronic-kidney-disease.md` | 104 | 《內外科護理學》表 19-17 |
| `content/knowledge/disease/chronic-kidney-disease.md` | 183 | 《內外科護理學》表 19-18 |
| `content/knowledge/disease/dementia.md` | 216 | 華杏《社區衛生護理學》表 16-4 |
| `content/knowledge/disease/fractures.md` | 264 | 《內外科護理學》表 17-15 |
| `content/knowledge/disease/glomerular-diseases.md` | 89 | 《實用兒科護理》表 11-4 |
| `content/knowledge/disease/glomerular-diseases.md` | 100 | 《內外科護理學》表 19-9 |
| `content/knowledge/disease/liver-cirrhosis.md` | 162 | 課本整理 |
| `content/knowledge/disease/liver-cirrhosis.md` | 164 | 課本整理 |
| `content/knowledge/disease/pediatric-genitourinary.md` | 66 | 同書 表 11-1 |
| `content/knowledge/disease/pediatric-musculoskeletal.md` | 108 | 華杏《兒科護理學》第 14 章表 14-2 |
| `content/knowledge/disease/peripheral-vascular-disease.md` | 78 | 內外上冊表 11-12 |
| `content/knowledge/disease/peripheral-vascular-disease.md` | 98 | 內外上冊表 11-4 |
| `content/knowledge/disease/peripheral-vascular-disease.md` | 135 | 內外上冊與表 11-8 |
| `content/knowledge/disease/pressure-injury.md` | 126 | 課本表 8-8 |
| `content/knowledge/disease/pressure-injury.md` | 128 | 課本表 8-8 |
| `content/knowledge/disease/shock.md` | 86 | 內外上冊表 6-19 |
| `content/knowledge/disease/skin-diseases.md` | 69 | 華杏《成人內外科護理學》下冊表 21-3 |
| `content/knowledge/disease/urologic-disorders.md` | 110 | 《內外科護理學》表 19-28、19-29 |
| `content/knowledge/disease/urologic-disorders.md` | 201 | 《內外科護理學》表 20-14 |
| `content/knowledge/disease/urologic-disorders.md` | 226 | 華杏《內外科護理學》表 20-15 |
| `content/knowledge/disease/urologic-disorders.md` | 367 | 《內外科護理學》表 19-27 |
| `content/knowledge/disease/valvular-heart-disease.md` | 78 | 內外上冊與表 10-18 |
| `content/knowledge/drug/hematinics.md` | 129 | 《實用基本護理學》下冊表 18-4 |
| `content/knowledge/lab/coagulation-tests.md` | 58 | 《內外科護理學》上冊表 12-1 |
| `content/knowledge/lab/liver-function.md` | 65 | 華杏《內外科護理學》下冊表 16-7 |
| `content/knowledge/lab/urinalysis.md` | 54 | 《實用基本護理學》表 15-2、《內外科護理學》表 19-7 |
| `content/knowledge/physiology/blood-hemostasis.md` | 151 | 《兒科護理學》表 9-1 |
| `content/knowledge/physiology/fluid-electrolytes.md` | 153 | 《兒科護理學》表 10-8 |
| `content/knowledge/physiology/fluid-electrolytes.md` | 196 | 《內外科護理學》表 3-1 |
| `content/knowledge/physiology/skeletal-system.md` | 171 | 《內外科護理學》表 17-1 |
| `content/knowledge/physiology/skeletal-system.md` | 351 | 《內外科護理學》表 17-2 |
| `content/knowledge/procedure/admission-discharge-specimens.md` | 178 | 同書技術 18-6 |
| `content/knowledge/procedure/admission-discharge-specimens.md` | 192 | 同書技術 18-6 |
| `content/knowledge/procedure/bandaging.md` | 79 | 同書、技術 16-3 |
| `content/knowledge/procedure/bandaging.md` | 118 | 同書、技術 16-1 |
| `content/knowledge/procedure/bandaging.md` | 141 | 同書技術 16-1 |
| `content/knowledge/procedure/bandaging.md` | 155 | 同書技術 16-2 |
| `content/knowledge/procedure/bowel-elimination.md` | 316 | 同書、表 15-4、15-5 |
| `content/knowledge/procedure/bowel-elimination.md` | 359 | 同書技術 15-1 |
| `content/knowledge/procedure/bowel-elimination.md` | 369 | 同書技術 15-2 |
| `content/knowledge/procedure/bowel-elimination.md` | 393 | 同書、技術 15-3 |
| `content/knowledge/procedure/cpr.md` | 151 | 兒科課本表 16-8 |
| `content/knowledge/procedure/cpr.md` | 181 | 內外上冊表 6-16 |
| `content/knowledge/procedure/enteral-parenteral-nutrition.md` | 182 | 課本技術 12-3 |
| `content/knowledge/procedure/heat-cold-therapy.md` | 48 | 課本表 11-1 |
| `content/knowledge/procedure/heat-cold-therapy.md` | 119 | 課本表 11-3 |
| `content/knowledge/procedure/hygiene-comfort-care.md` | 73 | 課本表 7-1 |
| `content/knowledge/procedure/urinary-elimination.md` | 216 | 技術 15-5 |
| `content/knowledge/procedure/urinary-elimination.md` | 250 | 同書、表 15-3 |
| `content/knowledge/procedure/urinary-elimination.md` | 271 | 同書、表 15-4、技術 15-4 |
| `content/knowledge/procedure/urinary-elimination.md` | 295 | 同書技術 15-4、15-5 |
| `content/knowledge/procedure/urinary-elimination.md` | 315 | 同書、技術 15-5 |
| `content/knowledge/procedure/urinary-elimination.md` | 333 | 同書、技術 15-6 |
