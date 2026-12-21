# 10_精神 整科第二審報告（Helium xhigh）

- **日期**：2026-12-21
- **分支**：`helium-psy-review`（從 `helium-fa-review` `8d532764` 建立）
- **依據**：[chapter-production.md](../chapter-production.md) 第八節「Helium xhigh 整科第二審」、交辦第 72 節、`工作文件/精神-13章審閱單-2026-12-20.md`
- **原則**：只審不改（未更動章節檔、導讀、知識頁、題庫、程式、設定與開放清單；未開 dev server、未部署、未合併）
- **整體結論**：**整科暫留待審** — **5 章通過**（`464`、`466`、`467`、`468`、`469`）、**8 章退回**（`459`、`460`、`461`、`462`、`463`、`465`、`470`、`471`），共 **13 項阻擋問題**（全屬 **Helium 編排問題**：**11 個 H2 父錨點誤設 `includeChildren: false` 造成空區塊，漏展 44 個未另列子節〔若計入另列之 `#lithium-nursing` 與 `#behavioral-addictions` 共 46 個子標題〕**，外加精選題錯配／缺依據）。內容面 **`《精神衛生法》` 新舊制與 `《醫療法》` 第 24、106 條核心數字與官方公告吻合**（惟 `medical-violence` 缺併科罰金上限，併第 71 節交 Neon 補齊）；`schizophrenia.md` 膨脹至 **857 行、62 個標題**，另提遷移拆頁建議（只提不改）。**程式線無阻擋缺陷**。

---

## 一、整科盤點與核帳總表

機械驗證結果（2026-12-21 沿用同工作區 `main` 基準，工作樹零異動）：

- `npx next typegen`／`chapter-skeleton.test.mjs`（7／7）／`check-chapter-reading.mjs --baseline`／`collect(project)`（**0 警告**）／`npm run lint`（0 錯誤）／`npx tsc --noEmit`（0 錯誤）：**全數通過**
- `reviewedBy`／`reviewedAt`：13 章皆未填；`public/chapter-reading/` 與 `approved.json` 僅含 `403`～`410`（**精神無任何公開產物**）；`preview.json` 僅 `390`、`403`
- `meta.chapters` 科目 `10_精神` 共 **13 章**（459～471），與 `content/chapter-reading/10_精神/` 現稿及 `chapter-gaps-10_精神.md` 題數完全一致

| 章號 | 章名 | 版本／revision | 狀態 | 摘要 (`sourceDigest`) | 摘要一致 | 主＋跨（＝章合計） | 零題節※ | 主展開 | 共讀（含 `row`） | 延伸 | 表格 | 精選（含跨章） | `practice-only` | `pending` | 導讀行數 | 二審判定 |
|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 459 | Ch01 發展史及基本概念 | v1 / `rev-459-1` | review | `569007cd8303301f8ca083f0562b16c14e7e9f4562343762466b2774b7352af9` | OK | 24＋9＝33 | 14 | 30 | 4（0） | 0 | 8 | 22（6） | 0 | 0 | 5 | **退回**（R-459-1、R-459-2） |
| 460 | Ch02 倫理與法律觀 | v1 / `rev-460-1` | review | `dd2817df2a2a46d4b75d691346f732938d47a5beae6a69614dfc2c49a66b71d4` | OK | 37＋8＝45 | 4 | 13 | 3（0） | 0 | 6 | 22（4） | 0 | 0 | 4 | **退回**（R-460-1） |
| 461 | Ch03 病因、症狀、診斷與分類 | v1 / `rev-461-1` | review | `6829e13de23e936657c1d9792bbfdd96cfc87da907c446022fdd52a96fd88086` | OK | 66＋17＝83 | 7 | 27 | 4（0） | 0 | 14 | 27（7） | 0 | 0 | 4 | **退回**（R-461-1、R-461-2） |
| 462 | Ch04 治療性溝通與人際關係 | v1 / `rev-462-1` | review | `5680eb117ba231c97219f11d244163b5da4c718c87def0ff5ed4b47aa29667a6` | OK | 57＋43＝100 | 7 | 18 | 7（0） | 0 | 13 | 28（10） | 0 | 0 | 5 | **退回**（R-462-1） |
| 463 | Ch05 肌體治療 | v1 / `rev-463-1` | review | `71acf1ae19a1396e00b8138306b6b7a3b7290fb12ff66194ccc508201be2acd6` | OK | 58＋5＝63 | 4（含 1 PO） | 17 | 5（0） | 0 | 8 | 26（4） | 2 | 0 | 5 | **退回**（R-463-1） |
| 464 | Ch06 常用的治療方法 | v1 / `rev-464-1` | review | `a1ae5bb0e0f6804c7596072fda91133d7a24424f0b9a633a0dcfc74583e4bd93` | OK | 103＋11＝114 | 4 | 30 | 4（0） | 0 | 13 | 56（3） | 2 | 0 | 5 | **通過** |
| 465 | Ch07 思考障礙 | v1 / `rev-465-1` | review | `be2bf03c3cc97b35d43874d5aa4098a4312df3c6e9ba191e7e66b1e2f6cc6b08` | OK | 100＋9＝109 | 3（含 1 PO） | 17 | 3（0） | 0 | 6 | 27（3） | 2 | 0 | 5 | **退回**（R-465-1、R-465-2） |
| 466 | Ch08 雙相情緒障礙症 | v1 / `rev-466-1` | review | `c5e23eb7c313e64fefc747bc7f7fb9e8e59b2a31dea479ce5836424ba3fcf593` | OK | 89＋13＝102 | 1（PO） | 28 | 1（0） | 0 | 9 | 29（4） | 2 | 0 | 5 | **通過** |
| 467 | Ch09 焦慮、強迫與創傷壓力 | v1 / `rev-467-1` | review | `6a9aa888a1282c1a47b1b6b650c5ff969a5a8a9552388560fb9a2a1779a9a7f0` | OK | 56＋5＝61 | 2（含 1 PO） | 27 | 0（0） | 0 | 9 | 29（2） | 2 | 0 | 5 | **通過** |
| 468 | Ch10 身體症狀與解離症 | v1 / `rev-468-1` | review | `936c38313f721b151dc973b031ee67f4c59229cf7cb9c45a1cf89e5a9df799bc` | OK | 14＋3＝17 | 7（含 1 PO） | 7 | 6（0） | 0 | 3 | 14（3） | 2 | 0 | 5 | **通過** |
| 469 | Ch11 人格障礙 | v1 / `rev-469-1` | review | `cbfd4e3334f540a218089659f64032f96a963f4c784e1d6a42e8d702d0544ece` | OK | 23＋1＝24 | 7（含 1 PO） | 19 | 14（0） | 0 | 7 | 19（0） | 2 | 0 | 5 | **通過** |
| 470 | Ch12 其他精神科疾病 | v1 / `rev-470-1` | review | `0beb4da90354c916a631373c14f2ee620c1918496295abd3eb044d8b5f61e505` | OK | 152＋12＝164 | 1 | 52 | 1（0） | 0 | 20 | 49（5） | 0 | 0 | 5 | **退回**（R-470-1） |
| 471 | Ch13 危機處理與意外事件 | v1 / `rev-471-1` | review | `3f628d199b1e81df4c559a3ce52f46039cf73b0a5e4ee132a08a1cd3428b7b2f` | OK | 114＋12＝126 | 3 | 31 | 2（0） | 0 | 14 | 36（0） | 2 | 0 | 5 | **退回**（R-471-1、R-471-2、R-471-3） |
| **合計** | **13 章** | — | 全部 review | 13／13 OK | 13／13 | **893＋148＝1,041** | 64（58＋6 PO） | 316 | 54（0） | 0 | 130 | **384（51）** | 16（8 對） | **0** | 4～5 | **5 通過／8 退回** |

- ※ `零題節` 為**主章題數＝0 的葉節**（含 6 個 `綜合題型` 葉節 `practice-only`）。
- **整科題號聯集**：主章聯集 **893 題**、跨章聯集 **143 題**（跨章放置 **148 筆**）、主＋跨全科聯集 **925 題**（主跨重疊 **111 題**）。
- **結構與編譯**：0 缺節、0 多餘鍵、0 重複 `readingItemId`、0 同節重複展開、54／54 `sharedAt` 目標與來源皆一致（全科未設 `row`、未設 `extensions`、未設 `includeChildren: true`）；**惟查獲 11 個 H2 父錨點在 `includeChildren: false` 下造成空區塊（詳見第二節）**。
- **精選題總查**：全科 **384 題**均經程式比對與低命中候選擴查；**同章重複 0 筆**、每節 ≤3 題、皆在本節主／跨題庫內、0 附圖／承前／送分／`爭議核心` 題。跨章重複精選 20 題（合法，同章不重複）。
- **導讀**：13 章 `intro.md` 皆 4～5 行、皆引用 `#summary` 唯一行首、無故事語氣；唯 `460/intro.md` 第 4 行引 `schizophrenia#summary|暴力處理：` 與 Ch02 倫理與法律觀主題略偏離，建議改引強制住院或保密例外（列次要觀察）。

---

## 二、阻擋問題清單（退回必改，共 13 項，全屬編排退 Helium）

> [!IMPORTANT]
> 本科最關鍵的系統性缺陷是：製作者把 11 個「只有標題、正文全在 H3 子節」的 H2 父錨點全部設成 `includeChildren: false`，又未另列子錨點，導致編譯產物 `content.children: []` 且 `parts: []`（**完全空白，實際漏展 44 個未另列子節〔計入另列者 46 個子標題〕**），與行政 `R-410-1` 同型。**修正時不可盲目全部改 `includeChildren: true`**，須先檢查是否與他節已展開子錨點重疊（如括號內提醒）。

| 編號 | 章號／節鍵／錨點或題號 | 等級 | 問題與依據 | 退給 | 複驗結果 |
|---|---|---|---|---|---|
| **R-459-1** | `459` / `t-8169` / `psychodynamic-theories#freud`／精選 `115-3_PC_001` | 阻擋 | **空區塊＋精選錯配**：`#freud`（`content:0, parts:0`）漏展 **4 子節**（`#topographic`、`#structure`、`#psychosexual`、`#transference`），導致精選 `113-1_PC_013`（肛門期）缺依據；且精選 `115-3_PC_001` 考「聯繫照會之工作期」，完全不在本節（應在 `observation-communication#phases`）。 | **Helium** | 待修 |
| **R-459-2** | `459` / `t-8170`、`t-8178` / `community-mental-health#case-management`、`#resources` | 阻擋 | **空區塊（共漏展 7 子節）**：`t-8170` `#case-management` 漏展 2 子節（`#visit-levels`、`#case-management-process`）；`t-8178` `#resources` 漏展 5 子節（`#resource-selection`、`#facilities`、`#community-mh-center`、`#barriers`、`#psychiatric-emergency`）。注意 `t-8179`／`t-8180` 已有子節展開，須逐一列子錨點避免重疊。 | **Helium** | 待修 |
| **R-460-1** | `460` / `t-8191`（`護理人員本身的法律權利與責任`）/ `nursing-personnel-act#duties`、`#penalties`／精選 `108-2_PC_039`、`107-1_PC_001` | 阻擋 | **精選 2 題皆錯配／缺依據**：`108-2_PC_039`（懷疑家暴時確定安全與隱私，依據在 `family-violence#nursing-principles`）、`107-1_PC_001`（臉書／社群媒體不可公開可辨識病人資訊，依據在 `schizophrenia#patient-rights` L773），均不在 `nursing-personnel-act#duties`/`#penalties`。請改選護理人員業務責任／罰則題或補回連。 | **Helium** | 待修 |
| **R-461-1** | `461` / `t-8202` / `psychodynamic-theories#freud` | 阻擋 | **空區塊（漏展 4 子節）**：`#freud`（`content:0, parts:0`）漏展 `#topographic`、`#structure`、`#psychosexual`、`#transference`（同 `R-459-1`）。 | **Helium** | 待修 |
| **R-461-2** | `461` / `t-8203`（`生物因素、心理因素與社會文化因素`）/ `neurotransmitters-psychiatry#dopamine-pathways`、`#serotonin-clinical`／精選 `113-2_PC_024` | 阻擋 | **精選題錯配**：`113-2_PC_024` 考「暴力行為導因：幼年期常受父母忽視或虐待」，但 `t-8203` 只放神經傳導物質，漏放心理與社會文化導因（`family-violence`／`psychodynamic-theories#biopsychosocial`）。 | **Helium** | 待修 |
| **R-462-1** | `462` / `t-8214`（`112-1_PC_002`）、`t-8216`（`114-3_PC_002`） | 阻擋 | **精選 2 題缺正解依據**：`t-8214` 只展開 `schizophrenia#therapeutic-relationship`，未含「沙利文：人際關係不良帶來焦慮」（在 `psychodynamic-theories#sullivan`）；`t-8216` 只展開 `observation-communication#phases`，未含「正向情感轉移」（在 `psychodynamic-theories#transference`）。請補 `extensions`／連結或換題。 | **Helium** | 待修 |
| **R-463-1** | `463` / `t-8229`、`t-8230`、`t-8231` / `antipsychotics#agents`、`mood-stabilizers#lithium`、`antidepressants#adverse-effects` | 阻擋 | **重大空區塊（共漏展 15 子節，肌體治療核心空白）**：`t-8229` `#agents` 漏展 `#fga`、`#sga`（抗精神病藥全表消失）；`t-8230` `#lithium` 漏展藥動／血中濃度／副作用／鋰中毒／交互作用／用藥前後檢查 6 子節（`#lithium-nursing` 已單列，須逐一展開避免重疊）；`t-8231` `#adverse-effects` 漏展 SSRI/SNRI、自殺警語、停藥、血清素症候群、TCA、TCA 中毒、MAOI 共 7 子節。 | **Helium** | 待修 |
| **R-465-1** | `465` / `t-8268`（`思覺失調症>病因`）/ `schizophrenia#etiology` | 阻擋 | **整節 100% 空白（漏展 3 子節）**：`t-8268` 唯一項目 `#etiology`（`content:0, parts:0`）漏展 `#stress-vulnerability`、`#biological`、`#psychosocial`，導致 3 題精選（含 `115-3_PC_012`、`114-2_PC_006`）全無正文依據。改設 `includeChildren: true` 即可（無兄弟重複）。 | **Helium** | 待修 |
| **R-465-2** | `465` / `t-8276`（`身體層面照護`）/ `sharedAt -> #nursing-negative`／精選 `110-2_PC_014`、`109-2_PC_020` | 阻擋 | **精選 2 題錯配**：`110-2_PC_014`（拒服藥、觀察藏藥）與 `109-2_PC_020`（懷疑下毒拒食提供密封罐裝食物）正解依據位於 `schizophrenia#nursing-delusion`（L603、L606），而非 `#nursing-negative`（L615–624）。請改選身體照護（水中毒／尿失禁／便秘）題或補回連。 | **Helium** | 待修 |
| **R-470-1** | `470` / `t-8332`、`t-8336` / `dementia#manifestations`、`substance-use-disorders#substances` | 阻擋 | **重大空區塊（實際漏展 9 個未另列子節）**：`t-8332` `#manifestations` 漏展 `#cognitive-symptoms`、`#bpsd-symptoms`、`#stages`（3）；`t-8336` `#substances` 漏展鴉片／鎮靜安眠／興奮劑／解離性麻醉／迷幻與大麻／NPS（6；另 `#behavioral-addictions` 已於 `t-8338` 單列，須逐一展開避免重疊）。 | **Helium** | 待修 |
| **R-471-1** | `471` / `t-8364`（`家庭暴力對兒童的影響與預防措施`）/ `family-violence#reporting` | 阻擋 | **空區塊（漏展 2 子節）**：`#reporting`（`content:0, parts:0`）漏展 `#mandatory-reporting`（責任通報完整法規與時限）與 `#protection-order`（保護令種類與效期）。改 `includeChildren: true` 或明列兩子錨點即可。 | **Helium** | 待修 |
| **R-471-2** | `471` / `t-8358`（`自殺的心理學因素與社會文化因素`）/ `depressive-disorder#durkheim`／精選 `106-2_PC_033` | 阻擋 | **精選題與本節正文錯配**：`106-2_PC_033` 考「血清素過多引起憂鬱自殺為錯」，但 `#durkheim` 僅有涂爾幹社會學分類（206 字），未提生物學血清素假說。請補連 `neurotransmitters-psychiatry#serotonin-clinical` 或改選社會文化／心理因素題。 | **Helium** | 待修 |
| **R-471-3** | `471` / `t-8363`（`家庭暴力行為與迷思`）/ `family-violence#cycle-of-violence`、`#myths`、`#nursing-principles`／精選 `111-1_PC_034` | 阻擋 | **精選題漏掛定義型態段**：`111-1_PC_034` 考「5 歲孩童獨留在家 3 天屬**疏忽(neglect)**」，但 `疏忽與遺棄` 定義位於 `family-violence#domestic-violence`（L84），本節未掛該段（`114-3_PC_021` 亦同）。請補掛 `#domestic-violence`。 | **Helium** | 待修 |

---

## 三、審閱單調整評估（交辦第 72 節指定專項）

精神審閱單改由 AI 判斷（使用者 12-20 決定），逐章比對兩包報告「審閱單調整」與實際 JSON 後，評估如下：

| 評估面向 | 結論 | 說明 |
|---|---|---|
| **大節教學調序** | **合理** | `461` Ch03 依審閱單重排為 `1 精神狀態評估 → 5 臨床症狀 → 2 護理評估 → 3 診斷與分類 → 4 相關因素與致病理論`；`470` Ch12 依審閱單重排為 `1 認知類 → 4 老年精神衛生 → 2 物質成癮 → 3 兒少`。兩章邏輯流暢（先會談觀察再歸類、先失智譫妄再接老年精神衛生），實際 JSON `order` 已核符。 |
| **候選缺口轉「已有段」** | **大多合理，唯空區塊未驗** | 兩包將 66 處候選缺口中的 48 處改判「已有段」並指回精準錨點（如 `468` 5 處、`469` 7 處、`470` 3 處），大幅避免重複寫作，值得肯定；**但未檢查被指向的 H2 是否為空標題**，導致 `R-459-2`、`R-463-1`、`R-470-1`、`R-471-1` 等 11 處漏展。 |
| **避開已放行／已審頁** | **動機合理、後遺症明顯** | 為了不動 `admin/403–410` 與 `fundamentals/385` 的 `sourceDigest`，製作者把 Ch02 倫理衝突、法律責任、Ch03 心理測驗、記憶、DSM-5、護理診斷、Ch04 NLP、Ch13 員工反應、醫療暴力、病房意外**全部塞進 `schizophrenia.md`**。結果導致跨主題嚴重混放（詳見第四節）。建議精神整科獨立完成後，統一開一單做主題歸位重構。 |
| **子節改派與審閱單差異** | **合理** | `459` `t-8160` 改連 `community-mental-health#history-west`、`463` `t-8236–8238` 整合為 `depressive-disorder#other-somatic-therapies`、`460` `t-8191` 改連 `nursing-personnel-act#duties`/`#penalties`（但精選題未跟著換，引發 `R-460-1`）。 |
| **`461` 生物因素缺心理社會段** | **漏選** | `t-8203` 同時涵蓋生物／心理／社會文化三因素，但改派只連神經傳導物質，造成 `R-461-2`。 |
| **整體判定** | **方向正確、執行缺「編譯後內容檢查」** | 未來各科由 AI 自判審閱單時，建議固定加上腳本檢查「編譯產物有無 `content.children: []` 且 `parts: []` 之非共讀區塊」，即可杜絕同類錯誤。 |

---

## 四、`schizophrenia.md` 膨脹盤點與拆頁建議（只提不改）

目前 `content/knowledge/disease/schizophrenia.md` 已達 **857 行、62 個標題**，成為全精神科的萬用收容頁（包 1 增 11 段＋包 2 增 3 段＝**+143 行**）。以下依主題歸屬提出後續重構建議（**本次只提不改**；遷移時須同步更新 `10_精神` 與括號內跨科受影響章之 `sourceDigest`）：

| 現有錨點（行號） | 性質 | 建議遷移目標 | 遷移後受影響章 |
|---|---|---|---|
| `#memory-cognition`（L249） | 通用認知與記憶症狀 | 獨立新頁 `mental-status-symptoms.md` 或併入 `dementia.md`／`assessment` 類頁 | `461`、`470` |
| `#psychological-tests`（L319） | 通用心理測驗（MMSE/MoCA/WAIS/MMPI/TAT） | 獨立新頁 `psychological-tests.md`（可同時供神經／老人／精神引用） | `461` |
| `#dsm5-classification`（L411） | 通用診斷分類系統（DSM-5/TR、取消五軸與 GAF） | `psychiatric-nursing-foundations.md` 或獨立新頁 `psychiatric-diagnosis-systems.md` | `461` |
| `#psychiatric-nursing-diagnoses`（L423） | 通用精神科護理診斷 | `psychiatric-nursing-foundations.md` 或 `nursing-process.md`（須重算 `390`） | `461` |
| `#communication-theories`（L555，含 NLP） | 通用溝通理論 | `observation-communication.md`（須重算 `387`、`462`） | `462` |
| `#delusional-disorder`（L392）、`#schizoaffective-care`（L403） | 思覺失調症類群相近疾病 | **可留** `schizophrenia.md`（屬 DSM-5 思覺失調類群），或於破 1,000 行時再拆 | `465` |
| `#nursing-self-esteem`（L625） | 思覺失調症與慢性精神病照護 | **可留**（但若拆出通用護理措施頁，可併移） | `465` |
| `#staff-reactions`（L700） | 暴力與自殺之員工心理反應 | 獨立新頁 `psychiatric-safety-crisis.md` 或 `hospital-safety-environment.md`（須重算 `410`） | `471` |
| `#medical-violence`（L713） | 醫療暴力與《醫療法》第 24、106 條 | **`hospital-safety-environment.md`**（須重算 `386`、`389`、`410`） | `471`（並可補進 `410`） |
| `#psychiatric-accidents`（L721） | 精神科病房意外事件 | **`patient-safety-environment.md`** 延伸子節或獨立 `psychiatric-safety-crisis.md` | `471` |
| `#voluntary-vs-involuntary`（L815）、`#legal-responsibility`（L830） | 精神衛生法、刑法第 19 條、民法第 14/15-1 條 | 獨立新頁 **`mental-health-law.md`**（併移原 `#law` 全段 L773–856，讓法律與疾病解耦） | `459`、`460` |
| `#ethical-dilemmas`（L840） | 精神科倫理衝突 | **`nursing-ethics-principles.md`**（須重算 `385`、`410`、`460`）或併入 `mental-health-law.md` | `460` |

> 附帶檢查：**若將通用法律、倫理、通訊、安全與測驗移出**，`schizophrenia.md` 可瘦身回約 450～500 行，重新聚焦於思覺失調症類群本體。

---

## 五、專項核對：法規、DSM-5／DSM-5-TR、藥物劑量與課本出處殘留

### 5.1 《精神衛生法》新舊制與《醫療法》第 24、106 條

| 法規／錨點 | 查核結果 | 依據與備註 |
|---|---|---|
| 《精神衛生法》111 年全文修正施行日（`psychiatric-nursing-foundations.md` L105、`schizophrenia.md` L775） | **吻合** | 111-12-14 公布、113-12-14 大部分施行、**第五章強制住院新制 115-08-01（2026/08/01）施行**（衛福部公告核符） |
| 緊急安置 5 日→7 日、強制鑑定 2 日→次日起 3 日、審查會→法院裁定（專家參審）、延長限 1 次（不得逾 60 日、期滿前 14 日聲請）（`schizophrenia.md` `#compulsory-treatment`） | **吻合** | 並正確保留舊制（102 年法）對照供歷屆國考作答 |
| 保護人與診斷證明書有效期 1–3 年（新法第 34–35 條） | **吻合** | 舊制過度授權保護人規定已刪除，但「保護人」制度仍保留（`#psychiatric-accidents` L733「通報保護人」合法有效） |
| 《醫療法》第 24、106 條（2026-08-25 三讀、2026-09-23 總統令修正公布，`schizophrenia.md#medical-violence`） | **主要罰鍰與刑期吻合；缺併科罰金上限** | 5–25 萬、3–15 萬、強暴脅迫恐嚇 6 月–5 年、公然侮辱 2 年以下、致死無期或 10 年以上、致重傷 5–12 年、毀損保護生命設備 3 年以下皆吻合；**請 Neon 在第 71 節補回**「得併科新臺幣 **30 萬元**以下罰金」（強暴脅迫／毀損設備，另毀損設備含「拘役」）及「得併科新臺幣 **20 萬元**以下罰金」（公然侮辱） |
| 《家庭暴力防治法》2023／2015 修法（`family-violence.md` `#domestic-violence`） | **吻合** | 目睹兒少納入保護令、16 歲非同居親密暴力準用、通常保護令 2 年以下每次延長 2 年以下 |

### 5.2 DSM-5 與 DSM-5-TR 用詞

- 全科 36 篇引用知識頁中，**13 處**明確標示 **`DSM-5-TR`**（如 `autism-spectrum-disorder` L76 正確區分「DSM-5-TR 不設年齡切點；國考與 DSM-IV 寫 3 歲前」；`schizophrenia` L413 同時並列 DSM-5 2013／DSM-5-TR 2022），**無誤用 DSM-IV 當現行標準**（僅 2 處提及 `DSM-IV`／`五軸`，皆為歷史修訂對照）。
- **微調建議**：`intellectual-disability.md` 已並列「智能不足（智能發展障礙症）」、`somatic-dissociative-disorders.md` 已並列「轉化症（功能性神經症狀障礙症）」，惟 `dementia.md` 標題與內文主要寫「DSM-5 稱重度認知障礙症」且部分段尚未補標 `DSM-5-TR`，可選統一。

### 5.3 藥物與劑量抽核（`463`＋跨章）

- **`antipsychotics.md`**：FGA 高效價（haloperidol、fluphenazine）／低效價（chlorpromazine、thioridazine）、SGA（clozapine、olanzapine、risperidone >4 mg/天 EPS 與泌乳素、aripiprazole D2 部分致效劑、INTEGRATE 2025 4 週評估、黑框警告失智死亡率 1.6–1.7 倍）— **全數核符**（惟 `463:t-8229` 因 `R-463-1` 未展出來！）。
- **`mood-stabilizers.md`**：鋰鹽 UpToDate 0.8–1.2 vs 台灣共識 2022 急性 0.8–1.3／維持 0.6–0.8、>1.5 中毒、≥2.5 急症、服藥後 12 小時抽血、半衰期 ~24h、腎排除、ACEI／NSAIDs／thiazide 升濃度、長期監測腎與甲狀腺、Carbamazepine HLA-B\*1502、Valproate 懷孕禁用 — **全數核符**（惟 `463:t-8230` 因 `R-463-1` 漏展 6 子節！）。
- **`antidepressants.md`**：SSRI/SNRI/TCA/MAOI、FDA 黑框警語 **25 歲以下**、停藥症候群（paroxetine/venlafaxine 明顯、fluoxetine 最少）、血清素症候群 **Hunter 準則**／24h 內／cyproheptadine、TCA 中毒 **QRS > 100 ms**／碳酸氫鈉 — **全數核符**（惟 `463:t-8231` 因 `R-463-1` 全數未展！）。
- **`anxiolytics-hypnotics.md`**：buspirone 5-HT1A 部分促效劑 2–4 週無依賴、zolpidem 四級管制、ramelteon 非管制、flumazenil 解毒劑、短效 BZD 戒斷嚴重 — **全數核符**。

### 5.4 「課本／教科書／待核對」與用語掃描

- **「課本／教科書」殘留**：36 篇引用頁共 **13 檔 31 處**（排除 `trauma-stress-disorders.md` L78 正常用詞「高點」），其中 `patient-safety-environment.md`（15 行）與 `observation-communication.md`（1 行）已列於基護二審報告，**精神獨有 11 檔 15 處**（`psychodynamic-theories.md` 4、`milieu-therapy.md` 2，`alcohol-use-disorder`、`anxiolytics-hypnotics`、`dementia`、`depressive-disorder`、`family-violence`、`hospitalized-child`、`obsessive-compulsive-disorder`、`psychiatric-nursing-foundations`、`somatic-dissociative-disorders` 各 1，皆為「教科書」或「課本」），建議併入知識庫清理單。
- **「待核對」**：共 **6 處**，全數落於兩包新補寫且**已列入第 71 節 Neon 核源單**（`depressive-disorder` L339–340、`psychiatric-nursing-foundations` L104、L112、`schizophrenia` L416、L718），**無任何國考答案被降級成「待核對」**。
- **「（同上）」殘留**：`patient-safety-environment.md` L265 1 處。
- **形似字元**：**0 筆**。

### 5.5 次要觀察（非阻擋）

| 章號／位置 | 說明 | 負責人 |
|---|---|---|
| `460/intro.md` L4 | 引用 `schizophrenia#summary|暴力處理：`，與 Ch02 倫理與法律觀主題偏離，建議改引強制住院或保密例外行 | Helium |
| `463` / `t-8240` / `111-2_PC_018` | 精選問父母問 ECT 時「詢問父母對電氣痙攣療法的期望」，`depressive-disorder#ect` 未明列溝通句，偏溝通原則 | 紀錄備查 |
| `464` / `t-8242` / `110-2_PC_028` | 物質使用動機式晤談題放在個別心理治療節（主題稍跨章，但尚屬心理治療範疇） | 紀錄備查 |
| `470` / `t-8332` / `115-3_PC_048` | 考失智症安置機構「住宿式長期照護機構」，`dementia#types`/`#differential` 未明列機構選擇（在 `community-mental-health#facilities`） | Helium／紀錄備查 |
| `459`、`460` 報告之核源單 | 併同第 71 節交 Neon 核對：`#taiwan-system`（75 年度精神醫療網）、`#taiwan-policy`（社會安全網 71 處／49 處）、`#dsm5-classification`（WHODAS 2.0 網址）、`#other-somatic-therapies`（睡眠剝削、快速安神指引）、`#medical-violence`（補併科罰金上限） | Neon（第 71 節） |

---

## 六、橫向共用原段與長表清單

### 6.1 跨章共用原段（17 組，單一來源無內容矛盾）

- 精神內部共用：`psychodynamic-theories#freud`（`459`、`461` — 皆空區塊，見 `R-459-1`／`R-461-1`）、`#sullivan`（`459`、`461`）、`#erikson`（`461`、`469`）、`#piaget`（`461`、`469`）、`milieu-therapy#rehabilitation`（`459`、`464`）、`community-mental-health#facilities`（`459`、`460`）、`schizophrenia#restraint`（`460`、`471`）、`#delusions`（`461`、`465`）、`#diagnostic-criteria`（`461`、`465`）、`#spectrum`（`461`、`465`）、`observation-communication#interview`（`461`、`462`）、`individual-cognitive-behavioral-therapy#behavior-theory`（`461`、`464`）、`group-family-therapy#family-concepts`（`461`、`464`）、`#family-patterns`（`461`、`464`）、`bipolar-disorder#diagnostic-criteria`（`465`、`466`）、`somatic-dissociative-disorders#somatic-mechanism`（`467`、`468`）、`depressive-disorder#suicide-assessment`（`470`、`471`）。
- 跨科共用：`nursing-ethics-principles`、`nursing-personnel-act`、`observation-communication`、`patient-safety-environment`、`hospital-safety-environment`、`hospitalized-child`（皆與行政／基護共用同一原檔）。

### 6.2 長表與寬表清單（預覽時手機 390px 目測重點，共 18 張）

- `460`：`nursing-personnel-act#penalties`（10×2）
- `461`：`schizophrenia#mental-status`（12×2）、`#delusions`（12×2）、`#thought-form`（11×4）、`neurotransmitters-psychiatry#dopamine-pathways`（4×5）
- `462`：`observation-communication#therapeutic-techniques`（16×2）、`schizophrenia#communication-techniques`（13×3）、`observation-communication#non-therapeutic`（13×2）
- `463`：`antipsychotics#eps`（4×5）、`mood-stabilizers#agents`（5×5）、`antidepressants#agents`（16×3）
- `464`：`group-family-therapy#curative-factors`（11×3）、`milieu-therapy#settings`（10×3）
- `465`：`schizophrenia#delusions`（12×2）
- `466`：`bipolar-disorder#mania`（12×2）、`#nursing-communication`（16×3）
- `469`：`personality-disorders#types`（10×4）
- `471`：`depressive-disorder#suicide-risk-factors`（10×2）

---

## 七、逐章判定摘要與收尾交辦

| 章號 | 判定 | 依據與後續動作 |
|---|---|---|
| **459**（Ch01） | **退回** | 修 **R-459-1**（`#freud` 展開＋`115-3_PC_001`）、**R-459-2**（`#case-management`、`#resources` 逐一展開防重疊），重算摘要 |
| **460**（Ch02） | **退回** | 修 **R-460-1**（`t-8191` `108-2_PC_039`、`107-1_PC_001`）；順改 `460/intro.md` L4，重算摘要 |
| **461**（Ch03） | **退回** | 修 **R-461-1**（`#freud` 展開）、**R-461-2**（`t-8203` `113-2_PC_024` 補心理社會導因），重算摘要 |
| **462**（Ch04） | **退回** | 修 **R-462-1**（`t-8214` `112-1_PC_002`、`t-8216` `114-3_PC_002` 補回連或換題），重算摘要 |
| **463**（Ch05） | **退回** | 修 **R-463-1**（`#agents`、`#lithium`、`#adverse-effects` 逐一展開 15 子節，注意 `#lithium-nursing` 重疊），重算摘要 |
| **464**（Ch06） | **通過** | 結構、調序、精選、共讀、補缺口與導讀合格 |
| **465**（Ch07） | **退回** | 修 **R-465-1**（`t-8268` `#etiology` 改 `includeChildren: true`）、**R-465-2**（`t-8276` 兩題錯配），重算摘要 |
| **466**（Ch08） | **通過** | 結構、精選、共讀與導讀合格 |
| **467**（Ch09） | **通過** | 結構、精選與導讀合格 |
| **468**（Ch10） | **通過** | 結構、5 處已有段歸位、精選、共讀與導讀合格 |
| **469**（Ch11） | **通過** | 結構、7 處已有段歸位、精選、共讀與導讀合格 |
| **470**（Ch12） | **退回** | 修 **R-470-1**（`t-8332` `#manifestations`、`t-8336` `#substances` 逐一展開防與 `t-8338` `#behavioral-addictions` 重疊），重算摘要 |
| **471**（Ch13） | **退回** | 修 **R-471-1**（`t-8364` `#reporting` 展開）、**R-471-2**（`t-8358` `106-2_PC_033`）、**R-471-3**（`t-8363` 補 `#domestic-violence`），重算摘要 |

- **交程式線**：無阻擋問題；建議評估在 `scripts/check-chapter-reading.mjs` 新增一項自動檢查：「非 `sharedAt` 之區塊若 `content.children.length === 0 && parts.length === 0` 即報警告或錯誤」，可一次性攔截本類 `includeChildren: false` 漏展空區塊。
- **交 Neon／A**：併入第 71 節核源單結清 6 處「待核對」與 `medical-violence` 併科罰金上限；`schizophrenia.md` 拆頁重構與 11 檔 15 處「教科書／課本」清理建議待退件修復後另開單處理。
