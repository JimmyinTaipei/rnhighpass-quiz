# 08_產科（428～440，13 章）整科第二審報告

- 審核者：Antigravity Helium xhigh
- 審核日期：2026-12-21
- 工作區與分支：`/Users/jimmy/Projects/多保命測驗/rnhighpass-quiz-h2`／`helium-ob-review`（基於 `main` `e05b83d8`）
- 審核性質：**只審不改**；未改動任何知識頁、章節檔、導讀、題庫、元件、設定、`approved.json` 與 `preview.json`；未開 dev server、未部署、未合併
- 整科結論：**暫不放行，整科留待審（2 章通過、11 章退回）**
  - **通過（2 章）**：`428`（附 Neon 核源：`#infant-causes` 114 年死因統計直連網址）、`429`（`v2`／`rev-429-2` 摘要完全一致、19 題精選全數可解）
  - **退回（11 章）**：`430`、`431`、`432`、`433`、`434`、`435`、`436`、`437`、`438`、`439`、`440`

---

## 一、機械檢查結果

依 `docs/specs/chapter-production.md` 第八節順序執行（本機無 `pnpm`，lint 改以 `npm run lint` 執行）：

| 命令 | 結果 | 備註 |
|---|---|---|
| `npx next typegen` | 通過 | `Types generated successfully` |
| `node scripts/build-knowledge.mjs` | 通過 | 434 篇、6,337 個知識點、4,676 條連結、62 個嵌入、3,209 個考題欄位；162/162 章涵蓋；9,210 題一致 |
| `node scripts/build-chapter-reading.mjs` | 通過 | 公開 39、預覽 2；`428～440` 均無公開產物（`public/chapter-reading/428..440` 不存在，亦未列入 `approved.json`／`preview.json`） |
| `node --test scripts/chapter-skeleton.test.mjs` | 通過 | 7/7 pass、0 fail |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過 | 12-20 核帳 26 章（1,860＋543，聯集 2,182 題）、放行 39 章、未列入清單警告 0 筆 |
| `collect(project)` 13 章逐章嚴格檢查 | 通過 | 合計 67 份 artifact、**0 警告、0 空區塊**；`428～440`（含 `429` v2）JSON `sourceDigest` 與編譯產物逐字一致，`reviewedBy`/`reviewedAt` 皆未填；**13 章 `intro` 欄位皆有填入且編譯 `manifest.intro.length === 5`** |
| `npm run lint` | 通過 | 0 error；5 筆既有腳本 warning（`scripts/e3-zero-check.mjs` 4、`scripts/table-merge.mjs` 1） |
| `npx tsc --noEmit` | 通過 | 0 error |
| `python3 scripts/source-scan.py` | 通過 | `無重疊: 434`（本機無 `相關資源/` UpToDate 匯出檔，僅查形似字元） |
| `python3 scripts/normalize-punctuation.py`（10 篇異動知識頁） | 通過 | 0 檔、0 行變動、0 括號內有括號 |

---

## 二、整科逐章核帳（428～440）

核帳口徑：`public/content-data/meta.json` `chapter_question_counts` 對 `public/content-data/chapters/<id>.json`、`src/data/cross-placement.json`；H2 題數為子樹聯集，逐章對帳無兄弟重疊或 `cross_questions` 差異。

| 章 | 章名 | 版本／狀態 | `sourceDigest` | `intro` 欄位／編譯行數 | `meta M`／`bank M`（H2 加總／聯集） | 跨章 `X`（H2 加總／聯集） | 節數（葉節） | 真零題 `0+0` | `0+X` | 共讀 `sharedAt` | 精選（同章去重） | `pending` | 空區塊 | 結論 |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 428 | 緒論 | v1 / `review` | `103d686e…cb21b`（符） | `428/intro.md`／5 | 34／34（34／34） | 2／2 | 14（9） | 2 | 0 | 1 | 16 | 0 | 0 | **通過**（附 Neon 核源） |
| 429 | 生殖系統及受孕 | **v2** / `review` | `5db0afc1…90bbf`（符） | `429/intro.md`／5 | 20／20（20／20） | 10／10 | 21（16） | 4 | 7 | 0 | 19 | 0 | 0 | **通過** |
| 430 | 妊娠期的診斷與評估 | v1 / `review` | `acc8ae5c…9edb1`（符） | `430/intro.md`／5 | 73／73（73／73） | 7／7 | 21（17） | 2 | 0 | 1 | 37 | 0 | 0 | **退回**（Neon） |
| 431 | 妊娠期婦女的生理及心理變化 | v1 / `review` | `415fb0eb…2929e`（符） | `431/intro.md`／5 | 44／44（44／44） | 5／5 | 17（14） | 2 | 0 | 6 | 27 | 0 | 0 | **退回**（Helium＋Neon） |
| 432 | 妊娠期之護理 | v1 / `review` | `bf83e703…dcb43`（符） | `432/intro.md`／5 | 44／44（44／44） | 13／13 | 20（15） | 2 | 2 | 2 | 29 | 0 | 0 | **退回**（Helium） |
| 433 | 分娩過程與娩出階段 | v1 / `review` | `32915912…bd161`（符） | `433/intro.md`／5 | 37／37（37／37） | 6／6 | 18（13） | 2 | 1 | 2 | 22 | 0 | 0 | **退回**（Helium） |
| 434 | 待產及分娩期之護理評估及護理 | v1 / `review` | `1c1396d5…9b0bd`（符） | `434/intro.md`／5 | 139／139（139／139） | 9／9 | 14（11） | 1 | 0 | 0 | 29 | 0 | 0 | **退回**（Helium） |
| 435 | 產後期之護理 | v1 / `review` | `ab364678…d600b`（符） | `435/intro.md`／5 | 180／180（180／180） | 14／14 | 24（20） | 1 | 0 | 0 | 51 | 0 | 0 | **退回**（Helium） |
| 436 | 新生兒的評估與護理 | v1 / `review` | `262f860f…439b5`（符） | `436/intro.md`／5 | 89／89（89／89） | 21／21 | 27（21） | 0 | 1 | 2 | 54 | 0 | 0 | **退回**（Helium＋Neon） |
| 437 | 高危險妊娠之護理 | v1 / `review` | `cbb8b6b2…c6565`（符） | `437/intro.md`／5 | 80／80（80／80） | 32／32 | 29（22） | 1 | 4 | 2 | 49 | 0 | 0 | **退回**（Helium＋Neon） |
| 438 | 分娩期異常之護理 | v1 / `review` | `24e0f129…a1551`（符） | `438/intro.md`／5 | 33／33（33／33） | 4／4 | 36（27） | **14**（報告誤寫 16） | 2 | 5 | 20 | 0 | 0 | **退回**（Helium＋Neon） |
| 439 | 產後期異常之護理 | v1 / `review` | `7ef67903…9491`（符） | `439/intro.md`／5 | 29／29（29／29） | 7／7 | 26（20） | 6 | 1 | 3 | 25 | 0 | 0 | **退回**（Helium＋題庫跨掛） |
| 440 | 婦科常見疾病 | v1 / `review` | `dfde27b2…7d5e1`（符） | `440/intro.md`／5 | 126／126（126／126） | 9／9 | 43（31） | 6 | 0 | 5 | 61 | 0 | 0 | **退回**（Helium） |

- **全科彙總**：
  - 主章題數 `M` 加總 = **928**，聯集 = **928**
  - 跨章題數 `X` 各章加總 = **139**，聯集 = **135**（4 題跨入多章）
  - 全科 13 章 `M ∪ X` 聯集 = **985 題**
  - 精選題 `practiceIds` = **439 題**（整科去重 **431 題**；8 題為兩章間主／跨各選 1 次：`106-1_OP_001`[428/435]、`106-2_OP_011`[434/436]、`107-2_OP_011`[431/437]、`107-2_OP_017`[434/438]、`112-3_OP_022`[430/437]、`113-3_OP_010`[437/438]、`114-1_OP_024`[437/440]、`114-2_OP_023`[437/439]）
  - 跨章精選題 = **42 題**；同章重複 = **0**；附圖／承前題 = **0**
  - 共讀 `sharedAt` = **29 處**（全數指回同章較前位置且來源一致，無循環、無 `row` 欄）；`includeChildren: true` = **0 處**
  - 待補 `pending` = **0**；真零題葉節 `0+0` = **43 節**、`0+X` = **18 節**
  - `natural_key`／父子／同層 `order` 連號／同節重複展開／導讀語氣（全數 5 行 `{{slug#summary|唯一行首}}`、無故事轉場）= **全過**
  - **報告零題口徑勘誤**：`report-helium-ob-435-440.md` 對 `438` 誤將 2 節 `0+X` 跨章有題節（`t-7907` `0+1`、`t-7920` `0+1`）計入零題子節寫成 `16`（真 `0+0` 為 **14**）

---

## 三、阻擋項與退回問題明細（按責任線分類）

### A. 退 Helium（編排、漏連既有原段、精選與段落錯配、原段錯置）

| 編號 | 章／節／題號或錨點 | 嚴重度 | 問題與依據 | 建議修正 |
|---|---|---|---|---|
| H-1 | **431** `t-7797`（`111-1_OP_009`）、`t-7786`（`109-1_OP_007`） | **阻擋** | ① `t-7797`（母性認同與角色轉換）精選 `111-1_OP_009`（手足用聽診器聽胎心音適應），該內容在 `maternal-adaptation#family`（`t-7796-2`），不在 `#rubin-tasks`；② `t-7786`（生殖系統）精選 `109-1_OP_007`（圓韌帶牽拉致鼠蹊痛），`maternal-adaptation#reproductive` **未提圓韌帶**（位於 `prenatal-care#later-trimesters`） | `t-7797` 補 `sharedAt: t-7796-2` 或改選 `#rubin-tasks` 可解題；`t-7786` 補連 `prenatal-care#later-trimesters` 或改選 `#reproductive` 可解題（或請 Neon 於 `#reproductive` 補圓韌帶列） |
| H-2 | **432** `t-7809`（`107-1_OP_007`、`115-1_OP_004`）、`t-7811` | **阻擋** | ① `t-7809`（拉梅茲生產法）兩題精選皆考 **Pavlov 條件反射／門閥控制理論**，解題依據在 `labor-pain-relief#theories`（`t-7812`），不在 `prenatal-care#childbirth-preparation`（`t-7810-1`）；② `t-7811`（非藥物性減痛方法）僅共讀 `t-7810-1`（無按摩／熱敷／冷敷／音樂／水療），**漏連既有 `labor-pain-relief#non-pharmacologic`** | 調整 `t-7812` 置前並讓 `t-7809` 共讀 `#theories`（或改選呼吸技巧題）；`t-7811` 補連 `labor-pain-relief#non-pharmacologic` |
| H-3 | **433** `t-7818`（`109-2_OP_011`） | **阻擋** | `t-7818`（分娩力量）精選 `109-2_OP_011`（閉氣用力 Valsalva 過長致胸內壓上升、肺靜脈回流減少），本包新補之 Valsalva 句在 **`labor-process#responses`（`t-7820`）**，不在 `labor-process#powers` | 將 `109-2_OP_011` 移至或換題（`t-7818` 改選 `#powers` 可解題，或重排後共讀 `#responses`） |
| H-4 | **434** `t-7836`（`107-2_OP_013`） | **阻擋** | `t-7836`（麻醉的合併症及護理）僅連 `anesthetics#pdph`，卻精選 `107-2_OP_013`（**硬膜外麻醉低血壓**急救），該段在 **`anesthetics#neuraxial`（`t-7834-4`）** | `t-7836` 補 `sharedAt: t-7834-4` 指回 `anesthetics#neuraxial` |
| H-5 | **435** `t-7846`（`106-1_OP_023`）、`t-7842`（`114-3_OP_017`） | **阻擋** | ① `t-7846`（餵奶）**漏連 `breastfeeding#weaning`（退奶與離乳）**，卻精選 **`106-1_OP_023`（退奶與離奶禁忌：不可排空乳房）**；同節亦漏連 `#foremilk-hindmilk`、`#ten-steps`、`#feeding-cues`、`#plugged-duct`、`#low-supply`、`#breastfeeding-jaundice` 等子段；② `t-7842`（子宮頸／陰道／會陰）精選 `114-3_OP_017`（③項排卵與月經 6–8 週位於 `t-7843` `#ovulation-menstruation`） | `t-7846` 補連 `breastfeeding#weaning`（並複核其餘子段）；`t-7842` 改選純陰道／會陰復舊題或共讀 `#ovulation-menstruation` |
| H-6 | **436** `t-7860`（`109-1_OP_027`）、`t-7869`（`114-1_OP_019`） | **阻擋** | ① `t-7860`（消化系統）精選 `109-1_OP_027`（糖尿病母親新生兒 IDM 低血糖），解題段在 **`newborn-adaptation#glucose`**（未連）；② `t-7869`（全身外形、姿勢、體重、身高評估）精選 `114-1_OP_019`（生理性體重流失 5–10%），該內容在 `newborn-adaptation#gastrointestinal`（`t-7860-1`）或 `newborn-care#weight-feeding`（`t-7873-1`），不在 `#vital-signs`／`#classification` | `t-7860` 補連 `newborn-adaptation#glucose`；`t-7869` 補 `sharedAt: t-7860-1` 或改選 `#vital-signs`/`#classification` 可解題 |
| H-7 | **437** `t-7881`、`t-7887`、`t-7895`、`t-7884`（`110-2_OP_033`）、`t-7888`（`107-2_OP_011`）、`t-7899`（`109-1_OP_032`、`113-3_OP_010`） | **阻擋** | 6 處漏連／錯配：① `t-7881`（胎兒生長遲滯 `0+2`）**漏連本包剛補 FGR/IUGR 之 `high-risk-pregnancy#risk-factors`**（`sharedAt: t-7879-1`）；② `t-7887`（性病：梅毒、淋病、愛滋病）**漏連 `sexually-transmitted-infections#neisseria-gonorrhoeae`**；③ `t-7895`（慢性高血壓與高血壓性疾病之產後護理）**漏連 `postpartum-complications#postpartum-hypertension`**；④ `t-7884` 標題含「結核病」卻無對應段，且精選 `110-2_OP_033`（MMR 活性減毒禁打／產後補打避孕）位於 `perinatal-infections#pregnancy-vaccines`；⑤ `t-7888`（甲狀腺）精選 `107-2_OP_011`（妊娠期 TBG 第 12–16 週最高）未見於 `hyperthyroidism#antithyroid-drugs`；⑥ `t-7899`（早產自我照顧）精選 **`109-1_OP_032`（34–36 週 PROM 引產）**與 **`113-3_OP_010`（臀位破水臍帶脫垂）**，均不在 `high-risk-pregnancy#preterm-risk` | 逐一補連對應原段（`t-7881`→`t-7879-1`、`t-7887`→`#neisseria-gonorrhoeae`、`t-7895`→`#postpartum-hypertension`、`t-7884`→`#pregnancy-vaccines`），並替換 `t-7888`、`t-7899` 越界精選題 |
| H-8 | **438** `t-7906`、`t-7914`、`t-7902`（`107-2_OP_017`）、`t-7916`（`113-2_OP_020`） | **阻擋** | ① **`t-7906`（子宮肌瘤）**未連報告宣稱補寫的 `labor-complications#uterine-inversion`，且把「妊娠與分娩合併子宮肌瘤」塞在**子宮內翻**段下（`labor-complications.md:233`）屬**原段錯置**；② **`t-7914`（水腦兒與無腦兒）**未連報告宣稱補寫的 `labor-complications#multiple-pregnancy`，且把水腦／無腦塞在**多胞胎**段下（`labor-complications.md:208`）屬**原段錯置**；③ `t-7902` 精選 `107-2_OP_017`（間歇期壓力 50 mmHg／正常 5–15 mmHg）在 `intrapartum-care#contractions`，不在 `#dysfunctional-labor`；④ `t-7916`（羊水栓塞）精選 `113-2_OP_020`（Bandl's 病理性收縮環）在 `labor-complications#uterine-rupture`（`t-7904`），不在 `#amniotic-fluid-embolism` | 請 Neon 將 `labor-complications.md:233` 改掛 `#uterine-problems` 或獨立 H3、`labor-complications.md:208` 獨立於 `#malpresentation` 或改移至 `pediatric-neuro`；再由 Helium 補連並修正 `t-7902`、`t-7916` 精選 |
| H-9 | **439** `t-7939`（`115-3_OP_013`） | **阻擋** | `t-7939`（產褥感染>概述）精選跨章題 **`115-3_OP_013`**，實際考**「產褥期發生便秘之最可能原因：會陰四度裂傷」**（主章在 `435 t-7848` 排泄），與 `perinatal-infections#puerperal-infection` **完全無關** | 移除 `115-3_OP_013`（改選 `109-1_OP_034` 或其他產褥感染題）；另通知題庫整理線檢查 `cross-placement.json` 誤掛 |
| H-10 | **440** `t-7948`（`106-1_OP_037`）、`t-7959`（`106-2_makeup_OP_037`）、`t-7960`（`114-1_OP_024`）、`t-7967`（`107-1_OP_036`）、`t-7971`（`105-2_OP_037`）、`t-7976`（`108-1_OP_035`） | **阻擋** | **6 處**明確漏連／精選錯配：① `t-7948`（其他檢查）精選 `106-1_OP_037`（**精液分析手淫收集**，全節 0 命中，位於 `infertility#diagnosis`）；② `t-7959`（淋病、梅毒、生殖器疱疹）**漏連 `sexually-transmitted-infections#syphilis-stages`**（及 `#syphilis-diagnosis`/`#syphilis-treatment`），卻精選 `106-2_makeup_OP_037`（梅毒二期斑丘疹）；③ `t-7960`（愛滋病）**漏連 `hiv-aids#vertical-transmission`**（及 `#diagnosis`/`#art`），卻精選 `114-1_OP_024`（HIV 母子垂直感染）；④ `t-7967`（子宮肌瘤）精選 `107-1_OP_036`（**腹腔鏡頭低腳高位**），未共讀 `t-7948-2`（`#laparoscopy`）；⑤ `t-7971`（更年期）精選 `105-2_OP_037`（HRT 副作用），未連 `sex-hormones#hormone-therapy`；⑥ `t-7976`（乳癌）**漏連 `breast-cancer#adjuvant`**（及 `#surgery`/`#staging` 等），卻精選 `108-1_OP_035`（Tamoxifen 副作用） | 逐一補連 `infertility#diagnosis`（或換題）、`#syphilis-stages`（與診斷治療）、`#vertical-transmission`、`sharedAt: t-7948-2`、`sex-hormones#hormone-therapy`、`breast-cancer#adjuvant` |

### B. 退 Neon（內容證據、題解矛盾、待核對直連網址、原段補強與用詞）

| 編號 | 檔案／錨點／題號 | 嚴重度 | 問題與查核結果 | 建議處理 |
|---|---|---|---|---|
| N-1 | **430** `t-7774` 題庫 `106-2_PC_055`（亦為 `11_社區/478` 阻擋項） | **阻擋** | `explanation_text` **三處自相矛盾**：①「正解為何對」寫「現行常規 14 次…第三期共計為 6 次」；②「⚠️ 最新法規補充」寫「第一期 2 次、第二期 4 次、第三期 8 次」（符國健署 14 次時程）；③「延伸提醒」卻寫「第一期 2 次、第二期 6 次、第三期 6 次」（錯） | 與社區 `N-1` 併案修題庫詳解：主文對齊舊制 10 次（2+2+6）解答 `C`（6 次），新制補充統一為 14 次（2+4+8），刪錯誤延伸提醒 |
| N-2 | **436** `t-7868`（`110-2_OP_028`）、`t-7865`（`105-2_OP_025`） | **中** | ① `newborn-assessment#chest-abdomen`／`#vital-signs` 未明載**新生兒心尖脈聽診位置（左鎖骨中線第 3–4 肋間）**；② `newborn-adaptation#renal` 未列**第 1 天尿量數值（約 15–60 mL/day 或 15–30 mL/kg/day）** | 核實權威來源後補入對應原段，或通知 Helium 改選現有段內可解題 |
| N-3 | `labor-complications.md:208,233` | **中** | 如 `H-8`：將水腦兒／無腦兒寫進 `#multiple-pregnancy`、將妊娠合併子宮肌瘤寫進 `#uterine-inversion`，語義歸類不當（且兩處亦未改版連結） | 調整錨點歸屬（例如新增或改掛正確母段），避免跨章引用時誤導 |
| N-4 | `hypertension.md:425` vs `postpartum-complications.md:263` | **低～中（跨頁表述差異）** | `hypertension#pregnancy` 寫「子癇仍可發生在**產後 48 小時內**」，`postpartum-complications#postpartum-hypertension` 寫「多在產後 **48 小時到 6 週**內（子癇也可能在產後發生）」；臨床兩者皆可能發生（早發與遲發） | 建議將 `hypertension.md:425` 明確改為「產後 48 小時內，甚至延遲至產後 6 週」，避免學生誤以為 48 小時後即無風險 |
| N-5 | 兩包核源單 13 行（含全庫 OB 引用頁 12 處 `待核對`） | **待核源** | **0 處國考答案被降成待核對**。本次 `search_web` 複核結果如下（詳第四節）：① `vital-statistics.md:360`（114 年死因統計大類屬實，需補衛福部統計處年報直連網址與排除極早產 `<22 週／<500 g` 註記）；② `newborn-care.md:171`（2026-07-01 納入 SMA 增為 22 項／750 元屬實，需補國健署／衛福部新聞稿直連網址）；③ `high-risk-pregnancy.md:89`（FGR 第 10 百分位，與既有 `newborn-assessment#classification` SGA `< 第 10 百分位` 一致，需補 ACOG PB 227 網址）；④ `hiv-aids.md:241`（寫「最好 6 小時內」vs `111-2_OP_035`「8–12 小時內」—台灣疾管署規範為 **6–12 小時內**，建議統一並區分低風險 4 週 vs 高風險 6 週）；⑤ `maternal-adaptation.md:131`（BUN/肌酸酐參考值）、`prenatal-assessment.md:293`（uE3／24h 雌三醇絕對切點）、`high-risk-pregnancy.md:112`（Hb／ferritin）、`hemoglobin-rbc.md:116`（MCV ≤ 80 vs < 80） | 交 Neon 依核源單逐行補齊直連網址並對齊表述 |
| N-6 | 台灣慣用詞與既有裸「課本」字樣 | **低** | ① 新補寫 10 頁**無**「同書／書名／章節／表號／頁碼」違規；② 新補 `labor-complications.md:466` 用「**粘連**」，台灣較慣用「**沾黏**」（植入性胎盤粘連型亦偶見）；既有 `benign-gynecologic-disorders.md:94,105` 用「**尿瀦留**」（台灣國考較常用「尿滯留」）；③ 既有頁殘留裸「課本」表述：`benign-gynecologic-disorders.md:175`（「分度（課本）」）、`labor-complications.md:160`、`intrapartum-fetal-monitoring.md:47,145,197`、`postpartum-care.md:75,146` 等（無書名頁碼，不屬版權違規，惟可評估統一措辭） | 併入下輪修飾 |
| N-7 | **430** `t-7773`/`t-7777`、**437** `t-7884`（結核病）、**432** `t-7800` | **低（內容厚度）** | `430 t-7773` 標題含「視診、骨盆檢查」但所連段落未單列；`430 t-7777` 標題含「胎兒手術與胎兒血友病檢查」，全庫無專段（僅 `112-1_OP_002` 血友病遺傳諮詢可解）；`437 t-7884` 標題含「結核病」而 `#torch` 未列；`432 t-7800` 精選 `115-1_OP_003` 考「忌立即刷牙／喝水」，`#first-trimester` 僅寫「乾濕分開」未寫刷牙漱口；另整科未連總覽頁 `obstetric-drugs`（非阻擋，可評估做延伸連結） | 視後續內容補強排程處理 |

### C. 程式線與資料管線

- **08_產科本次未觸發程式阻擋**：13 章 JSON 皆有填寫 `"intro"` 且 `collect(project)` 零警告、零空區塊。
- **沿用既有建議（非產科阻擋）**：`scripts/check-chapter-reading.mjs`（見 `11_社區` 第二審 `C-1`）仍未在磁碟存在 `<id>/intro.md` 時強制驗證 JSON 必須填寫 `"intro"`，建議程式線補上防呆。
- **資料跨掛提醒**：`src/data/cross-placement.json` 將 `115-3_OP_013`（產褥期便秘／四度裂傷）跨掛於 `439` `產褥感染>概述`，建議題庫維護時檢視移除（`438` `t-7920` 跨掛 `108-2_OP_031` 為胎心率晚期減速圖形題，亦非「胎盤病變」核心，惟 Helium 未選為精選）。

---

## 四、高風險數字、用藥與補寫抽查結果

| 領域 | 知識頁位置 | 複核結果（截至 2026-12-21） |
|---|---|---|
| **妊娠高血壓／子癇前症與 MgSO₄** | `hypertension#pregnancy`、`high-risk-pregnancy#hypertensive-disorders`、`obstetric-drugs#preeclampsia-drugs` | **核心一致**：≥140/90 定義、2025 AHA/ACC ≥160/110（15 分鐘複測、30–60 分鐘內降壓）、台灣 2022 >170/>110 急症、labetalol/nifedipine 首選、ACEI/ARB/atenolol 禁用、MgSO₄ 毒性監測（膝反射、呼吸 ≥12、尿量 ≥30 mL/h、解毒葡萄糖酸鈣）、產後禁用麥角鹼。註：`hypertension.md:425` 產後子癇時間窗見 N-4 |
| **產後出血定義與用藥** | `postpartum-complications#pph-definition`、`#four-ts`、`#uterine-atony` | **一致**：傳統陰道產 ≥500／剖腹產 ≥1,000 mL、ACOG 2017 ≥1,000 mL 或低血容徵象、WHO 2023 客觀量血（E-MOTIVE bundle）、TXA 1 g IV 產後 3 小時內（WOMAN trial）、4T 與四大子宮收縮劑禁忌（麥角鹼忌高血壓、carboprost 忌氣喘）均正確 |
| **Apgar 評分** | `newborn-assessment#apgar` | **一致**：1、5 分鐘評估，5 分鐘 <7 每 5 分鐘再評至 20 分鐘（符 2025 AHA/AAP NRP）；不用於決定是否啟動復甦；7–10／4–6／0–3 分級正確 |
| **胎心音變異／減速** | `intrapartum-fetal-monitoring#baseline`、`#variability`、`#periodic-changes`、`#intrauterine-resuscitation` | **一致**：基準線 110–160（舊 120–160 並列）、中度變異 6–25、早／晚／變異性減速與延長減速定義、三級分類與 ACOG CPG No. 10 (2025)「非低血氧母體不常規給氧」皆與現行指引相符 |
| **公費產檢與新生兒篩檢** | `maternal-child-health#prenatal`、`newborn-care#screening` | **政策正確**：公費產檢 **14 次**（2+4+8）、新生兒代謝篩檢 2026-07-01 納入 SMA 增為 **22 項／全額補助檢驗費 750 元**、滿 48 小時或進食滿 24 小時採腳跟兩側血。**缺口**：`106-2_PC_055` 詳解三處自相矛盾（N-1）；`newborn-care#screening` 缺官方公告直連網址（N-5） |
| **TORCH／GBS／HIV 垂直感染** | `perinatal-infections#prenatal-screening`、`#torch`、`#group-b-streptococcus`、`hiv-aids#vertical-transmission`、`sexually-transmitted-infections#congenital-syphilis` | **核心正確**：國健署 **GBS 35–37 週**（每胎定額補助 500 元，待產前 ≥4 小時 IV 青黴素）；梅毒第 1 與第 3 孕期（約 32 週）、生產前 30 天完成治療；HIV 病毒量 >1,000 copies/mL 擇期剖腹產、台灣建議不哺餵母乳。建議統一新生兒 zidovudine 為「出生後 **6–12 小時內**」並註低風險 4 週／高風險 6 週（N-5） |
| **嬰兒主要死亡原因（新補）** | `vital-statistics#infant-causes` | **大類一致**：依衛福部 114 年死因統計（未排除 `<22 週／<500 g` 前三大為周產期呼吸性疾患、先天性畸形變形與染色體異常、妊娠長短及胎兒生長疾患，接續事故傷害、周產期感染；排除後先天性畸形居首），待 Neon 補年報直連網址與確切數值（N-5） |
| **10 篇知識頁補寫 100% 抽核** | `git diff 59df9b2a..dcb262d7 -- content/knowledge/` | 已**全數（100%，超額覆蓋 2 成）**核讀：無新增課本出處違規、無國考答案被降成待核對；發現 `labor-complications.md:208,233` 兩處原段錯置（H-8／N-3）與「粘連」用詞微調（N-6） |

---

## 五、橫向比對（多章共用原段、跨科共用頁與長表）

1. **與 `11_社區`（`474`、`478`、`479`、`480`、`485`）精確錨點共用（14 處）**：
   - `vital-statistics#maternal-infant`、`#fertility` ↔ `社區/474`（無衝突；`#infant-causes` 獨立 H2 不影響社區摘要）
   - `maternal-child-health#overview`、`#prenatal`、`#breastfeeding` ↔ `社區/478`（無衝突，**共用 `106-2_PC_055` 詳解矛盾需一併修**）
   - `prenatal-assessment#screening`、`#diagnostic-tests` ↔ `社區/478`（無衝突）
   - `breast-cancer#risk-factors`、`#screening` 及 `gynecologic-cancers#cervical-risk`、`#cervical-screening`、`#hpv-vaccine` ↔ `社區/478`（單一來源一致）
   - `sexually-transmitted-infections#treponema-pallidum` ↔ `社區/485`（皆須留意 `#syphilis-stages` 涵蓋範圍）
2. **產科章間共用原段（8 處）**：
   - `benign-gynecologic-disorders#fibroids`（438/440）、`high-risk-pregnancy#late-bleeding`（437/438）、`labor-complications#multiple-pregnancy`（437/438）、`labor-complications#preterm-labor`（437/438）、`labor-pain-relief#theories`（432/434）、`prenatal-assessment#diagnostic-tests`（430/437）、`prenatal-assessment#ultrasound`（430/437）、`single-gene-disorders#thalassemia`（430/437）— 單一來源架構正確，無互相複製正文
3. **手機閱讀長表提醒（≥12 列資料列，非阻擋）**：
   - `newborn-assessment#skin`（14 列）、`newborn-assessment#neuromuscular`（13 列）、`family-planning#comparison`（13 列）、`intrapartum-care#evidence-based-care`（12 列）、`labor-pain-relief#non-pharmacologic`（12 列）、`maternal-adaptation#cardiovascular`（12 列）、`prenatal-care#later-trimesters`（12 列）；預覽時請確認手機橫向捲動與標題固定體驗。
4. **目錄編號與同節展開**：全科 13 章同層 `order` 皆為連續整數、無重複展開、共讀皆無循環。
