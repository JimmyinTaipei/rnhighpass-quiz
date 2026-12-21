# 08_產科 第二審編排阻擋項修正報告（H-1～H-10）

- 執行者：Antigravity Helium high
- 日期：2026-12-21
- 工作區與分支：`/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h`／`helium-fix-ob`（基於 `helium-fix-comm` `fac9fc12`，因第 91 節尚未合併 `main`）
- 對應審核報告：[report-ob-second-review.md](report-ob-second-review.md)
- 範圍說明：修正全部編排阻擋項 **H-1～H-10**（涵蓋 `431～440` 共 10 章，一律升版 `v1 → v2`、`rev-<id>-2`）；全部為唯讀引用既有知識頁原段與精選調整，**未更動任何知識頁、題庫、元件、設定、`approved.json`、`preview.json`、已放行 39 章或社區 15 章**。

---

## 一、H-1～H-10 逐章修正明細

| 編號 | 章號／節鍵 | 原問題 | 修正方式 | 備註 |
|---|---|---|---|---|
| **H-1** | **431** `t-7797`、`t-7786` | ① `t-7797` 精選 `111-1_OP_009`（手足適應）在 `#family`；② `t-7786` 精選 `109-1_OP_007`（圓韌帶）未見於 `#reproductive` | ① `t-7797` 新增 `t-7797-2` 共讀 `maternal-adaptation#family`（`sharedAt: "t-7796-2"`）；② `t-7786` 移除 `109-1_OP_007`，改選 **`112-2_OP_007`**（陰道分泌物／白帶酸性環境，直接對應 `#reproductive`） | `t-7786` 最終 3 題：`107-2_OP_005`、`111-2_OP_013`、`112-2_OP_007`（考點不重複） |
| **H-2** | **432** `t-7809`、`t-7811` | ① `t-7809` 精選 `107-1_OP_007`、`115-1_OP_004` 屬 `#theories`（`t-7812`）；② `t-7811` 漏連 `labor-pain-relief#non-pharmacologic` | ① `t-7809` 移除 `107-1_OP_007`、`115-1_OP_004`，保留 `108-2_OP_005`（廓清式呼吸）並改選 **`110-2_OP_012`**（過度換氣，對應 `#childbirth-preparation`）；② `t-7811` 改 `coverage: "primary"`，展開 `t-7811-1` → `labor-pain-relief#non-pharmacologic`，並保留 `t-7811-2` → `prenatal-care#childbirth-preparation`（`sharedAt: "t-7810-1"`）支撐生產球 `106-2_makeup_OP_006` | `t-7812` 維持 0 題節點（`practiceIds: []`） |
| **H-3** | **433** `t-7818` | 精選 `109-2_OP_011`（Valsalva）位於 `#responses`（`t-7820`） | 移除 `109-2_OP_011`，保留 `107-2_OP_012`、`110-1_OP_017`（2 題皆直接對應 `#powers` 且考點不重複） | 剩餘候選 `107-1_OP_010` 與 `107-2_OP_012` 考點高度重疊（皆為生理性收縮環），故不重複納入 |
| **H-4** | **434** `t-7836` | 精選 `107-2_OP_013`（硬膜外低血壓急救）在 `#neuraxial`（`t-7834-4`） | `t-7836` 保留 `t-7836-1`（`#pdph`），新增 `t-7836-2` 共讀 `anesthetics#neuraxial`（`sharedAt: "t-7834-4"`） | 同章零重複展開 |
| **H-5** | **435** `t-7846`、`t-7842` | ① `t-7846` 漏連 `breastfeeding#weaning`（支撐 `106-1_OP_023`）及 6 個子段；② `t-7842` 精選 `114-3_OP_017` 含 `t-7843` `#ovulation-menstruation` 內容 | ① `t-7846` 依知識頁原序補齊全部 7 個漏連子段（`#foremilk-hindmilk`、`#ten-steps`、`#feeding-cues`、`#plugged-duct`、`#low-supply`、`#breastfeeding-jaundice`、`#weaning`，共 14 段，皆為章內首次展開）；② `t-7842` 移除 `114-3_OP_017`，保留 `108-2_OP_035` | `t-7843` 排在 `t-7842` 之後，無法以 `sharedAt` 往前指回；移出 `114-3_OP_017` 可維持 `t-7842` 100% 本節可解 |
| **H-6** | **436** `t-7860`、`t-7869`（含 `N-2` 複核 `t-7865`、`t-7868`） | ① `t-7860` 精選 `109-1_OP_027`（IDM 低血糖）缺 `#glucose`；② `t-7869` 精選 `114-1_OP_019`（生理性體重流失 5–10%）不在 `#vital-signs`／`#classification`；③ `N-2`：`t-7868` `110-2_OP_028`（心尖脈位置）與 `t-7865` `105-2_OP_025`（第 1 天尿量數值）未明載於原段 | ① `t-7860` 新增 `t-7860-3` → `newborn-adaptation#glucose`；② `t-7869` 新增 `t-7869-3` 共讀 `newborn-adaptation#gastrointestinal`（`sharedAt: "t-7860-1"`，含生理性體重減輕 5–10%）；③ `t-7865` 移除 `105-2_OP_025`，保留 `113-2_OP_017`（第 1 天至少排尿 1 次）；④ `t-7868` 移除 `110-2_OP_028`，改選 **`113-1_OP_018`**（低位耳／胎頭變形／結膜下出血／艾柏斯坦小珠，直接對應 `#face`／`#head`） | `t-7868` 最終 3 題：`105-1_OP_027`、`108-2_OP_025`、`113-1_OP_018`（考點不重複）；`N-2` 是否補數值仍交 Neon 第 92 節評估 |
| **H-7** | **437** `t-7881`、`t-7884`、`t-7887`、`t-7888`、`t-7895`、`t-7899` | 6 處漏連與越界精選 | ① `t-7881` 新增 `t-7881-2` 共讀 `high-risk-pregnancy#risk-factors`（`sharedAt: "t-7879-1"`）；② `t-7884` 新增 `t-7884-3` → `perinatal-infections#pregnancy-vaccines`（支撐 `110-2_OP_033` MMR）；③ `t-7887` 新增 `t-7887-3` → `sexually-transmitted-infections#neisseria-gonorrhoeae`；④ `t-7888` 移除越界精選 `107-2_OP_011`（`practiceIds: []`）；⑤ `t-7895` 改 `coverage: "primary"`，保留 `t-7895-1`（`sharedAt: "t-7894-1"`）並新增 `t-7895-2` → `postpartum-complications#postpartum-hypertension`；⑥ `t-7899` 移除越界精選 `109-1_OP_032`、`113-3_OP_010`，保留 `106-2_makeup_OP_034` | `t-7884` 標題含「結核病」但 `#torch` 無對應段，屬內容缺口（已列二審 `N-7`） |
| **H-8** | **438** `t-7902`、`t-7916`、`t-7906`、`t-7914` | ① `t-7902` 精選 `107-2_OP_017`（間歇期壓力 50／正常 5–15 mmHg）在 `intrapartum-care#contractions`；② `t-7916` 精選 `113-2_OP_020`（Bandl's ring）在 `#uterine-rupture`；③ `labor-complications.md:208,233` 原段錯置 | ① `t-7902` 新增 `t-7902-2` → `intrapartum-care#contractions`；② `t-7916` 新增 `t-7916-2` 共讀 `labor-complications#uterine-rupture`（`sharedAt: "t-7904-1"`）；③ **備註**：經核查 `labor-complications.md:208`（水腦／無腦仍在 `#multiple-pregnancy`）與 `:233`（妊娠合併肌瘤仍在 `#uterine-inversion`）**尚未由 Neon 搬位**，因此 `t-7906` 維持連 `benign-gynecologic-disorders#fibroids`、`t-7914` 維持連 `pediatric-neuro#hydrocephalus`＋`#neural-tube-defects`，**不硬共讀錯誤母段**，待 Neon（第 92 節 `N-3`）搬正錨點後再評估串連 | 同章零重複展開；兩處原段錯置待第 92 節處理 |
| **H-9** | **439** `t-7939` | 精選跨章誤掛題 `115-3_OP_013`（實考產褥期便秘／會陰四度裂傷） | 移除 `115-3_OP_013`，保留 `109-1_OP_034`（該節 `M=1`，無其他產褥感染題） | 跨章誤掛本身留由題庫維護線檢視 `src/data/cross-placement.json` |
| **H-10** | **440** `t-7948`、`t-7959`、`t-7960`、`t-7967`、`t-7971`、`t-7976` | 6 處漏連／精選錯配 | ① `t-7948` 移除 `106-1_OP_037`（精液分析 0 命中），保留 `107-1_OP_039`、`111-1_OP_037`；② `t-7959` 補齊 `sexually-transmitted-infections#syphilis-stages`、`#syphilis-diagnosis`、`#syphilis-treatment`（並同步將 `t-7961-1` 的 `sharedAt` 從 `t-7959-3` 更新為 `t-7959-6`）；③ `t-7960` 補齊 `hiv-aids#diagnosis`、`#art`、`#vertical-transmission`（依原序重排為 `stages → diagnosis → opportunistic-infections → art → vertical-transmission`）；④ `t-7967` 新增 `t-7967-2` 共讀 `benign-gynecologic-disorders#laparoscopy`（`sharedAt: "t-7948-2"`）；⑤ `t-7971` 新增 `t-7971-2` → `sex-hormones#hormone-therapy`；⑥ `t-7976` 依原序補齊 `breast-cancer#staging`、`#surgery`、`#adjuvant`（共 9 段） | 全部為章內首次展開或合序共讀 |

---

## 二、升版與新版 `sourceDigest`（08_產科 13 章）

10 個異動章均依 `docs/specs/chapter-production.md` 第八節遞增 `version`（`v1 → v2`）、更新 `revision`（`rev-<id>-2`），回 `draft` 編譯取得最新 `sourceDigest` 後再改回 `review`（未填 `reviewedBy`／`reviewedAt`）：

| 章 | 版本 | Revision | 狀態 | `intro` 行數 | 精選題數 | 共讀數 | 新版 `sourceDigest` | 異動 |
|---|---|---|---|---:|---:|---:|---|---|
| 428 | v1 | `rev-428-1` | `review` | 5 | 16 | 1 | `103d686e5265…`（未改） | 未改 |
| 429 | v2 | `rev-429-2` | `review` | 5 | 19 | 0 | `5db0afc1238a…`（未改） | 未改 |
| 430 | v1 | `rev-430-1` | `review` | 5 | 37 | 1 | `acc8ae5c75c9…`（未改） | 未改 |
| **431** | **v2** | **`rev-431-2`** | `review` | 5 | 27 | 7 | `f9a0e79d57698b2db0eff416f095f756f6271fda63350fd2c477df8aa82bac8a` | H-1 |
| **432** | **v2** | **`rev-432-2`** | `review` | 5 | 28 | 2 | `ae4f01bc8aaffb3060fe4e646f63bd6449855076c0e4ce19d0d7ec98318b1a33` | H-2 |
| **433** | **v2** | **`rev-433-2`** | `review` | 5 | 21 | 2 | `cab5952090ec003a1be0cc53f0999a4a36b87d63acd8cf3f278438b5c338cf11` | H-3 |
| **434** | **v2** | **`rev-434-2`** | `review` | 5 | 29 | 1 | `d33f58d3fef5ddbe00ee54726a080b2eb7303fca1e4fc58597ccee069744f450` | H-4 |
| **435** | **v2** | **`rev-435-2`** | `review` | 5 | 50 | 0 | `38a91a9e3e3df2b86809df140d2e53888d99c3f1de02e20cc6562a7b4f52a43c` | H-5 |
| **436** | **v2** | **`rev-436-2`** | `review` | 5 | 53 | 3 | `7bfa5325b45a2bc56556a83f7cd5ab4d66744629df0be318e79d3b6537469e17` | H-6 |
| **437** | **v2** | **`rev-437-2`** | `review` | 5 | 46 | 3 | `09b6b6bba1c94ab522b039ac7e9f94047f8b5882a7d11fd7adf9a5c5e60839b5` | H-7 |
| **438** | **v2** | **`rev-438-2`** | `review` | 5 | 20 | 6 | `d12b09864a513e98e21b3c5aab6bfa2b06503e95a6a1b122184fc03d9bc8d7ca` | H-8 |
| **439** | **v2** | **`rev-439-2`** | `review` | 5 | 24 | 3 | `b0ac1e45720e6534616545819ae933d00352d6f91ee0088908265d01b3bc4f83` | H-9 |
| **440** | **v2** | **`rev-440-2`** | `review` | 5 | 60 | 6 | `ef476c838a74b834b44243ae6ffb0c41a93626b80bc266b21cbbc432411b1798` | H-10 |

- 全科彙總：精選合計 **430 題**（整科去重 **424 題**、同章重複 **0**）、共讀 `sharedAt` **35 處**（全數指回同章較前位置且來源一致）、`includeChildren: true` **0**、`pending` **0**。

---

## 三、完整驗收結果

| 指令 | 結果 | 備註 |
|---|---|---|
| `node scripts/build-knowledge.mjs` | 通過 | 434 篇、6,338 知識點、4,677 條連結、62 嵌入、3,209 考題欄位；660/660 H2、162/162 章涵蓋；9,210 題一致 |
| `node scripts/build-chapter-reading.mjs` | 通過 | 公開 39、預覽 2、來源異動僅 `['431','432','433','434','435','436','437','438','439','440']` |
| `node --test scripts/chapter-skeleton.test.mjs` | 通過 | 7/7 通過 |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | 12-20 核帳 26 章 1,860＋543，聯集 2,182 題，316 引用及 CBC 三錨七表通過；放行 39 章，未列入清單警告 0 筆 |
| 嚴格 `collect(project)`（13 章 invariants） | 通過 | **0 警告、0 空區塊、0 `pending`、0 同章重複**、13/13 `manifest.intro` 皆為 5 行非空、`428～440` 無公開產物且不在 `approved.json`／`preview.json`、`reviewedBy`/`reviewedAt` 皆未填 |
| `npx tsc --noEmit` | 通過 | 0 錯誤 |
| `npm run lint` | 通過 | 0 錯誤、5 既有腳本警告（`e3-zero-check.mjs` 4、`table-merge.mjs` 1） |

---

## 四、後續移交

- 編排阻擋項 **H-1～H-10** 已全部結清，停等 A 複驗。
- 待第 92 節（Neon）處理完 `N-1～N-7`（特別是 `N-3` `labor-complications.md:208,233` 兩處原段搬位、`N-1` `106-2_PC_055` 詳解矛盾、`N-2` 心尖脈與尿量核實）及題庫跨掛 `115-3_OP_013` 後，再評估是否補連 `t-7906`／`t-7914`；全數結清前 `08_產科` 維持 `review` 待審、不進 `approved.json`。
