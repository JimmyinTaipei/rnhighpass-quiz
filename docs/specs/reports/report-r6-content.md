# r6-content 製作回報（R6-01 產兒 66 題詳解矛盾＋R5-06／R1-24 兒科 Ch09 比較表對應修正）

> 日期：2026-12-14
> 製作者：Antigravity Neon high（B 製作）
> 分支：`r6-content`（worktree：`../rnhighpass-quiz-s1`，從 `main` `5447e9df` 開出）
> 題庫 repo（`多保命護理分章`）commit：`ed521e5`（`R6-01：修正 110-1_OP_066 延伸提醒「臍動脈→臍內側韌帶」（消除與正解前後矛盾）`）
> 範圍限制：未改前端 UI、未開 dev server、未執行 build／deploy。

---

## 1. 改了哪些檔

### A. 題庫 repo（`/Users/jimmy/Projects/多保命護理分章`，commit `ed521e5`）
- `01_exam_papers/14_obs_peds/110-1_obs_peds.md`：修正 `110-1_OP_066` 延伸提醒「臍動脈→臍外側韌帶」為「臍動脈→臍內側韌帶」，與正解原因及解剖學事實統一。
- `02_chaptered/09_兒科/Ch09_兒童循環系統疾病.md`：同步修正 `110-1_OP_066` 延伸提醒（主章分章檔）。
- `02_chaptered/01_生解/Ch07_血液、心血管與淋巴系統.md`：同步修正 `110-1_OP_066` 延伸提醒（跨章分章檔）。

### B. 網站 repo（`rnhighpass-quiz`，分支 `r6-content`）
- `src/lib/table-placement.ts`：新增純函式 `selectChapterTables`，依章節相關度篩選「本章相關比較表」總覽，排除僅由單一零星題或單一跨章題帶入的外章表。
- `src/app/(site)/chapters/[chapterId]/page.tsx`：章節頁總覽區改用 `selectChapterTables`（並自靜態快取讀取 `getTableChapterCounts()`），單題卡片維持各自完整的 `tablesByQuestion`。
- `src/app/(print)/print/questions/page.tsx`：章節來源（`source=chapter`）匯出 PDF 附表比照章節頁使用 `selectChapterTables`，避免列印附錄混入零星外章表。
- `public/content-data/papers/110-1_OP.json`、`public/content-data/chapters/449.json`、`public/content-data/chapters/331.json`、`public/content-data/version.json`、`public/search-data/q-09.json`、`src/data/search-index-version.ts`：執行 `bash database/scripts/export_all_static.sh`（含 `node scripts/build-knowledge.mjs`）重新匯出靜態題庫與搜尋索引。
- `docs/網站/閱讀/章節頁.md`、`docs/網站/閱讀/匯出PDF.md`：同步說明章節相關比較表與章節 PDF 附表之彙總規則。
- `docs/specs/checklist.md`：於第八節第 1 包補上待審狀態行（未打勾）。
- `docs/specs/reports/report-r6-content.md`：本製作回報。

---

## 2. 修正前後對照與抽查結果

### 2-1. R6-01（`110-1_OP_066` 詳解矛盾）

- **醫學事實核對**：胎兒循環構造出生後閉鎖演變為：
  - 臍靜脈 → 肝圓韌帶（ligamentum teres hepatis）
  - 臍動脈（遠端）→ **臍內側韌帶（medial umbilical ligament）**（近端維持為上膀胱動脈；臍外側襞則包覆腹壁下動靜脈，非臍動脈退化）
  - 靜脈導管 → 靜脈韌帶（ligamentum venosum）
  - 動脈導管 → 動脈韌帶（ligamentum arteriosum）
  - 卵圓孔 → 卵圓窩（fossa ovalis）
- **成因**：`110-1_OP_066` 過去修正「正解為何錯」時已改為「臍內側韌帶」，但漏改同題「延伸提醒」。全題庫與知識庫同步清查後確認其餘出現「臍外側韌帶」處（`105-1_BM_008`、`114-2_BM_009`）皆為正確反例說明（「而非臍外側韌帶」），僅 `110-1_OP_066` 殘留矛盾。
- **修正前後對照**：
  - 修正前：`延伸提醒：請熟記胎兒循環結構演變：臍靜脈→肝圓韌帶、臍動脈→臍外側韌帶、靜脈導管→靜脈韌帶、動脈導管→動脈韌帶、卵圓孔→卵圓窩`
  - 修正後：`延伸提醒：請熟記胎兒循環結構演變：臍靜脈→肝圓韌帶、臍動脈→臍內側韌帶、靜脈導管→靜脈韌帶、動脈導管→動脈韌帶、卵圓孔→卵圓窩`

### 2-2. R5-06／R1-24（兒科 Ch09「本章相關比較表」對應錯誤與相鄰章節抽查）

- **根因追查**：
  - 知識庫章節對照（`src/data/knowledge/chapter-map.json`）在兒科 Ch09 僅對應 `congenital-heart-disease`、`blood-vessels`、`kawasaki-disease`、`cardiac-catheterization`，無誤配。
  - 真正的對應來源為 `src/app/(site)/chapters/[chapterId]/page.tsx` 的 `chapterTables = dedupeTables(tablesByQuestion)`：頁面先對整章所有主章題與跨章收錄題查 `tablesByQuestion`，再無條件攤平去重放進頁底「本章相關比較表」。只要章內有 **1 題**（甚至 1 題跨章題或單一選項提到其他主題）連到外章表，整張外章表就會被拉進該章總覽。
  - 兒科 Ch09（id `449`）原本 7 張比較表中，誤入的 3 張皆屬此情況：
    1. `tbl_vaccines_classification_and_contraindications`（常見疫苗分類與特殊族群接種原則，主章在兒科 Ch07，全庫 22 題）：僅由 `106-2_OP_058`（川崎氏症使用 IVIG 後疫苗延後接種選項）1 題主章題帶入。
    2. `tbl_measles_vs_rubella`（麻疹 vs 德國麻疹，主章在微免 Ch12，全庫 7 題）：僅由 `112-1_OP_064`（孕期感染德國麻疹致先天性心臟病）1 題主章題帶入。
    3. `tbl_gp_cocci_rf_vs_psgn`（GAS 感染後併發症：急性風濕熱 vs 急性腎絲球腎炎，主章在內外 Ch10，全庫 6 題）：主章 0 題，僅由 1 題跨章題 `112-2_MS_031` 帶入。
- **修正規則（`selectChapterTables`）**：
  - 保留每題卡片各自完整的 `tablesByQuestion`（例如點開 `106-2_OP_058` 詳解時仍可查閱疫苗禁忌表）。
  - 章節層級「本章相關比較表」匯總區，僅收錄符合下列任一條件的比較表：
    1. 本章（主章題＋跨章收錄題）至少有 **2 題**引用該表；或
    2. 本章為該表在全題庫中**主章引用數最高者（含並列最高且 ≥ 1 題）**，確保全庫僅 1 題或 1-1 並列的小表（如兒科 Ch13 `去皮質僵直與去大腦僵直`、兒科 Ch18 `原發性骨腫瘤`）不會從主歸屬章節消失。
- **兒科 Ch09（兒童循環系統疾病）修正前後對照（7 張 → 4 張）**：

| 比較表 | 本章命中（主/跨） | 全庫題數 | 修正前 | 修正後 |
|---|---:|---:|---|---|
| 毛地黃（Digoxin）各年齡層評估標準、漏藥處理與中毒重點總整理 | 8M / 0X | 14 | 顯示 | **保留**（主章最高） |
| 兒童常見後天性心臟病對比：川崎氏病 vs 急性風濕熱 | 6M / 2X | 8 | 顯示 | **保留**（主章最高） |
| 胎兒特有循環結構與出生後轉化退化構造對比表 | 5M / 1X | 12 | 顯示 | **保留**（主章最高） |
| 前列腺素（PG）及其衍生物與抑制劑之臨床應用 | 5M / 0X | 7 | 顯示 | **保留**（主章最高） |
| 常見疫苗分類與特殊族群（孕婦、免疫缺乏）接種原則 | 1M / 0X | 22 | 顯示 | **排除**（單題外章表；單題卡保留） |
| 麻疹（Measles）vs 德國麻疹（Rubella）核心考點比較表 | 1M / 0X | 7 | 顯示 | **排除**（單題外章表；單題卡保留） |
| A族β溶血性鏈球菌（GAS）感染後併發症比較：急性風濕熱 vs 急性腎絲球腎炎 | 0M / 1X | 6 | 顯示 | **排除**（跨章單題外章表；單題卡保留） |

- **相鄰與關聯章節抽查結果（全站 162 章由 1,303 → 815 筆章節比較表連結，排除 488 筆零星單題外章表，0 章被誤清為空）**：
  - `兒科-Ch07 兒童傳染病`（9 → 7）：排除零星帶入的嬰幼兒脫水（0M/1X）、細菌/病毒性腦膜炎 CSF（1M/0X）。
  - `兒科-Ch08 兒童呼吸系統疾病`（6 → 4）：排除五大免疫球蛋白（1M/0X）、四大 ABG 酸鹼失衡（1M/0X），留 4 張純兒科呼吸表。
  - `兒科-Ch10 兒童血液疾病`（8 → 6）：排除新生兒代謝異常（0M/1X）、成人四大貧血（1M/0X）。
  - `兒科-Ch11 兒童消化系統疾病`（8 → 4）：排除腸造口（1M/0X）、ABG（1M/0X）、灌腸（1M/0X）、早產兒併發症（0M/1X），留 4 張純兒科消化表。
  - `兒科-Ch12 兒童泌尿生殖系統疾病`（8 → 2）：排除疫苗×2（0M/1X）、ABG（1M/0X）、電解質（1M/0X）、GAS（1M/0X）、透析（1M/0X），留尿道下裂（6M）與腎病症候群 vs AGN（8M）。
  - `兒科-Ch13 兒童神經系統疾病`（6 → 4）：排除胎兒頭骨分娩徑線（1M/0X）、重症肌無力危象（1M/0X），保留全庫僅 1 題之主歸屬表「去皮質僵直與去大腦僵直」及並列主章「上下運動神經元」。
  - `藥理-Ch08 心血管藥物`（14 → 6）：連帶清除了產後子宮收縮藥、產科安胎藥、瀉劑、甲狀腺、口服鐵劑等 0M/1X 外章表。
  - `病理-Ch09 心臟血管系統疾病`（9 → 3）：連帶清除了梅毒臨床分期、三大顱內出血、GAS 等單題外章表。

---

## 3. 驗收逐項結果

| 檢查項目 | 指令 | 結果摘要 |
|---|---|---|
| 題庫開工狀態 | `git -C ../多保命護理分章 status --short` | 乾淨（空輸出），修完後提交 `ed521e5` 再次確認乾淨 |
| 靜態題庫與知識庫匯出 | `bash database/scripts/export_all_static.sh`（含 `node scripts/build-knowledge.mjs`） | 10/10 步驟全數成功（9210 題、162 章、395 表、303 靜態檔） |
| 本機路徑殘留檢查 | `grep -rn "/Users/" public/content-data/` | 空輸出（通過，未引入任何 `storage_path` 本機路徑） |
| R6-01 靜態輸出檢查 | 檢查 `110-1_OP.json`、`chapters/449.json`、`chapters/331.json`、`search-data/q-09.json` | 4 處皆更新為 `臍動脈→臍內側韌帶`，無殘留 `臍外側韌帶` |
| TypeScript 型別檢查 | `npx next typegen && npx tsc --noEmit` | 0 錯誤（已於收尾刪除 `.next`） |
| ESLint | `npx eslint src/lib/table-placement.ts src/app/(site)/chapters/[chapterId]/page.tsx src/app/(print)/print/questions/page.tsx` | 0 error、0 warning |
| UI 護欄 | `node scripts/check-ui.mjs` | 0 新增、深色模式兩組宣告一致 |
| Supabase 用量稽核 | `node scripts/supabase-usage-audit.mjs --strict` | 內容表 0 處、0 新增查詢，嚴格模式通過 |
| 實測斷言（真實靜態資料） | `node` 編譯載入 `selectChapterTables` 驗證全站 162 章與 `110-1_OP_066` | 兒科 Ch09 精確回傳 4 張循環表、單題卡連結保留、全站 0 章誤清空、1 題小表與並列主章表皆保留 |

---

## 4. 3,000 人時的讀寫量

- 新增 Supabase 讀寫：**0 次**。`getTableChapterCounts()` 直接讀取常駐記憶體的靜態 `public/content-data/meta.json`，無任何資料庫查詢。

---

## 5. 跟規格不同的地方與原因

- **額外同步章節 PDF 匯出（`src/app/(print)/print/questions/page.tsx`）**：規格重點在章節頁「本章相關比較表」，但檢查 `dedupeTables` 全部呼叫點時發現章節 PDF 匯出（`source=chapter&tables=1`）也用同樣邏輯附加相關比較表，順手改為與章節頁一致的 `selectChapterTables` 規則（不影響自選題／收藏／錯題匯出），避免線上頁面與匯出 PDF 口徑不一致。
- **未動題庫 `table:` 單題關聯**：`106-2_OP_058`（川崎氏症 IVIG 與疫苗間隔）等題目在「單題詳解」情境下連結該比較表仍有學習參考價值，因此在章節匯總層過濾零星單題外章表，同時兼顧章節總覽純淨與單題詳解完整性。

---

## 6. 需要 Opus／A 或使用者決定的事

- 無阻塞決策事項。若 A 認為 `112-1_OP_064`（題幹僅考孕期感染德國麻疹致先天性心臟病，未涉麻疹比較）連單題卡都不必掛 `tbl_measles_vs_rubella`，之後可再單獨從題庫移除該單題關聯；目前在章節層已完全排除於兒科 Ch09 總覽外。
- 提醒：本包修改了題庫 repo（`多保命護理分章` commit `ed521e5`），合併部署後可視需要一併 push 題庫 repo。

---

## 7. `docs-sync-check` 輸出與已更新說明頁

- 已同步更新：
  - `docs/網站/閱讀/章節頁.md`（補記「本章相關比較表」篩選規則）
  - `docs/網站/閱讀/匯出PDF.md`（補記章節匯出附表比照章節頁規則）
- `node scripts/docs-sync-check.mjs` 結果：
  - `src/app/(site)/chapters/[chapterId]/page.tsx` → `docs/網站/閱讀/章節頁.md（已更新）`
  - `src/app/(print)/print/questions/page.tsx` → `docs/網站/閱讀/匯出PDF.md（已更新）`
  - `public/content-data/version.json` → `docs/網站/題目/題目來源.md（待檢查）`（僅因重跑靜態匯出更新雜湊，來源規則無變動）
  - `docs/知識庫/c2-*.md` 14 項缺少對應程式為既有舊警示，與本包無關。

---

## 審查

- **審查人**：A（2026-12-14）
- **結論**：**通過，已合併 `main`（`72ffc001`）**
- **逐項結果**：
  1. **R6-01（`110-1_OP_066` 延伸提醒）**：通過。解剖學事實正確（臍動脈遠端→臍內側韌帶），題庫 3 檔與靜態輸出 4 檔已同步，無 `/Users/` 殘留。
  2. **R5-06／R1-24（章節相關比較表篩選）**：通過。`selectChapterTables` 同時保留單題詳解連結與純淨章節匯總（兒科 Ch09 7 → 4 張純循環表，全站 0 章誤清），並同步套用於章節 PDF 匯出與說明頁。
