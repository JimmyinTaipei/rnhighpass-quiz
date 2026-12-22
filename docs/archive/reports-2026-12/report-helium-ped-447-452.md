# 09_兒科 Ch07～Ch12（447～452）章節頁製作報告

- 分支：`helium-ped-447-452`（自 `helium-ped-441-446` `e047ad73` 開出）
- 交付範圍：`content/chapter-reading/09_兒科/447.json`～`452.json` 與對應 `447/intro.md`～`452/intro.md`（皆為 `version: 1`、`status: "review"`，未填 `reviewedBy`／`reviewedAt`）
- 本科 Ch13～Ch18（453～458）：未編輯，保留骨架供第 87 節接續製作
- 受影響已放行／既有 67 章（行政 403～410、基護 385～402、精神 459～471、社區 472～486、產科 428～440）與既有 review 6 章（兒科 441～446）：**0 章**（已驗證全部 73 章 `sourceDigest` 零變動）
- 開放名單：`content/chapter-reading/approved.json` 未修改；未開 dev server、未部署、未合併

## 一、各章狀態與摘要

| 章號 | 章名 | 版本／revision | 狀態 | `sourceDigest` | 節數 | 共讀節 | 零題子節 | 精選題 | `pending` |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|
| 447 | Ch07 兒童傳染病 | v1 / `rev-447-1` | `review` | `53ebb8e1cced1bac6bb673bca933e1e995f00ee0a188ce51f61bfab019954a1e` | 14 | 0 | 2 | 18 | 0 |
| 448 | Ch08 兒童呼吸系統疾病 | v1 / `rev-448-1` | `review` | `306ba0a4ddc9ac27f0b9937574b95f0a309b2fd60bf9ad8b9f4c48ebf5f6aa60` | 18 | 1 | 1 | 29 | 0 |
| 449 | Ch09 兒童循環系統疾病 | v1 / `rev-449-1` | `review` | `fd6f89097287d06ccc9b7afe8f779cefc4995ca3bcb289aa0d6a4bc0540e0abb` | 10 | 0 | 0 | 21 | 0 |
| 450 | Ch10 兒童血液疾病 | v1 / `rev-450-1` | `review` | `2928f759b2d56cd795d8d5d82ad13602031668fd3d17982bd3023a6ea9dc6c82` | 15 | 0 | 1 | 23 | 0 |
| 451 | Ch11 兒童消化系統疾病 | v1 / `rev-451-1` | `review` | `82f619061c957c3f79e1b7bf03a15c6c313f4dc1d48fa3f6bf2dba2a48b732d7` | 18 | 0 | 3 | 23 | 0 |
| 452 | Ch12 兒童泌尿生殖系統疾病 | v1 / `rev-452-1` | `review` | `fc9735227495a27f7454ff1c04729dc76af74f4cc6e8fae2350c407dbfa23cb5` | 8 | 0 | 2 | 12 | 0 |
| **合計** | **Ch07～Ch12（6 章）** | — | **全數 `review`** | — | **83** | **1** | **9** | **126** | **0** |

## 二、調序、共讀與導讀摘要

1. **統一架構**：各章 H2 父節皆設 `items: []` 由 H3 子節承接正文，避免父節重複展開；綜合題型父子節維持 `practice-only`；所有重複引用錨點維持 `includeChildren: false`（`447` 的 `#rubella-virus`／`#enteroviruses`、`448` 的 `#otitis-media`、`452` 的 `#vur`／`#hypospadias` 皆已拆分明確子錨點，無內容重疊）
2. **447（Ch07 兒童傳染病）**：健康評估調序為「影響疾病傳播的因素與宿主感染原互動 → 預防接種 → 隔離措施」，細菌性感染完整串接猩紅熱、白喉、百日咳、破傷風與 Hib；避開附圖題 `112-1_OP_060`、送分題 `108-2_PC_064`、舊制題 `105-1_OP_067`／`110-2_MS_080`／`106-2_MS_075`
3. **448（Ch08 兒童呼吸系統疾病）**：上呼吸道調序為「急性鼻咽炎／流感 → 扁桃腺炎／中耳炎 → 哮吼／會厭炎」，下呼吸道調序為「支氣管炎／細支氣管炎（共讀 `t-8057-1` 並補 `rna-viruses#respiratory-syncytial-virus`）→ 肺炎與肺結核 → 吸入性肺炎」；避開附圖題 `110-1_OP_063`
4. **449（Ch09 兒童循環系統疾病）**：先天性心臟病調序為「非發紺型 → 發紺型 → 護理與手術護理」，解剖生理補齊 `cardiac-output#structure`、`#conduction` 與 `blood-vessels#transition`；鬱血性心臟衰竭直連 `heart-failure#pediatric`、`digoxin#pre-administration`、`#pediatric`；避開附圖題 `107-1_OP_071`、`115-1_OP_040`
5. **450（Ch10 兒童血液疾病）**：解剖生理調序為「造血器官與血球細胞 → 評估與檢查（骨髓與腰椎穿刺）→ 輸血療法」，貧血調序為「缺鐵／再生不良 → 海洋性／鐮狀 → G6PD」；血液系統癌症直連 `leukemia#types`、`cancer-treatment-toxicities#infection-prevention`、`stem-cell-transplant#donor-types`；避開承前題 `112-3_OP_023`
6. **451（Ch11 兒童消化系統疾病）**：先天性消化道疾病調序為「唇裂腭裂／胃食道逆流 → 食道閉鎖／幽門狹窄 → 巨結腸／肛門閉鎖／疝氣」；補寫 `pediatric-gi#constipation` 與 `#vomiting`；避開附圖題 `114-2_OP_047`、`105-1_OP_077` 及複選題 `106-2_OP_076`
7. **452（Ch12 兒童泌尿生殖系統疾病）**：解剖生理調序為「胚胎發展 → 泌尿與生殖系統之特性 → 評估與檢查」；`t-8095` 精選全數聚焦 VCUG／IVP（`105-2_OP_076`、`111-2_OP_073`、`113-3_OP_046`）；避開附圖題 `111-1_OP_074` 與舊敘述題 `109-1_OP_078`
8. **導讀**：6 份 `intro.md` 皆為 5 行，全數使用 `{{slug#summary|唯一行首}}` 引用知識頁原摘要，無故事或轉場語句

## 三、14 個候選缺口分流結案表

本包 14 個候選缺口**全數結案（0 pending）**：11 個為已有段直連、3 個於唯一兒科知識頁輕量補寫獨立 H2 錨點（**無需列 Muse＋Gemini 起稿清單**）。

| 章號 | 節鍵 | 題庫位置 | 主＋跨 | 分流結果 | 落點（唯一來源） |
|---:|---|---|---:|---|---|
| 447 | `t-8044` | 傳染病兒童之健康評估>影響疾病傳播的因素與宿主感染原互動 | 0＋0 | 已有段 | `infection-control#chain-of-infection`、`epidemiology#causation-models`、`infection-control#host-resistance` |
| 447 | `t-8049` | 細菌性感染>猩紅熱、白喉、百日咳、破傷風 | 1＋0 | 已有段 | `streptococci#streptococcus-pyogenes`、`gram-positive-bacteria#corynebacterium-diphtheriae`、`gram-negative-bacteria#bordetella-pertussis`、`clostridium-botulinum-tetani#clostridium-tetani` |
| 447 | `t-8050` | 細菌性感染>侵襲性b型嗜血桿菌感染症 | 0＋0 | 已有段 | `gram-negative-bacteria#haemophilus-influenzae` |
| 448 | `t-8053` | 兒童呼吸系統之解剖生理與評估>評估與檢查 | 5＋0 | 已有段 | `respiratory-assessment#measurement`、`#adventitious`、`#pulse-oximetry`、`abg#reference-range` |
| 448 | `t-8063` | 其他常見呼吸系統疾病>囊性纖維變性 | 1＋0 | 已有段 | `single-gene-disorders#cystic-fibrosis` |
| 448 | `t-8064` | 其他常見呼吸系統疾病>過敏性鼻炎 | 1＋0 | 已有段 | `allergic-rhinitis#clinical`、`#step-therapy`、`#environment` |
| 449 | `t-8071` | 後天性心臟血管疾病>鬱血性心臟衰竭 | 4＋0 | 已有段 | `heart-failure#pediatric`、`digoxin#pre-administration`、`digoxin#pediatric` |
| 450 | `t-8074` | 兒童血液系統之解剖生理與評估>造血器官與血球細胞 | 0＋0 | 已有段 | `blood-hemostasis#hematopoiesis`、`#rbc`、`#wbc`、`#platelets` |
| 450 | `t-8080` | 血液系統腫瘤疾病>血液系統癌症 | 0＋4 | 已有段 | `leukemia#types`、`cancer-treatment-toxicities#infection-prevention`、`stem-cell-transplant#donor-types` |
| 451 | `t-8086` | 常見消化系統問題及其護理>便祕 | 0＋0 | 概念類（已補） | `pediatric-gi#constipation`、`bowel-elimination#constipation` |
| 451 | `t-8087` | 常見消化系統問題及其護理>嘔吐 | 0＋0 | 概念類（已補） | `pediatric-gi#vomiting`、`gi-drugs#antiemetics` |
| 451 | `t-8093` | 其他消化道疾病與肝膽胰疾病>寄生蟲感染 | 0＋0 | 已有段 | `helminths-ectoparasites#enterobius-vermicularis`、`#ascaris-lumbricoides` |
| 452 | `t-8096` | 兒童泌尿生殖系統之解剖生理與評估>胚胎發展 | 0＋0 | 概念類（已補） | `pediatric-genitourinary#embryology` |
| 452 | `t-8097` | 兒童泌尿生殖系統之解剖生理與評估>泌尿系統與生殖系統之特性 | 0＋0 | 已有段 | `pediatric-genitourinary#physiology` |

## 四、知識頁補寫明細與受影響章號保護說明

| 知識頁 | 新增錨點 | 置入位置與保護處理 | 受影響已放行／既有章 |
|---|---|---|---|
| `content/knowledge/disease/pediatric-gi.md` | `#constipation`、`#vomiting` | 置於 `## 綜合考題` 之前；避免插在既有 H2 前方造成 `#gastroenteritis`、`#biliary-atresia` 編號順移而牽動已放行章 `396`、`478`、`485` 的 `sourceDigest` | **無**（已重驗 67 章已放行＋6 章 review 皆零變動） |
| `content/knowledge/disease/pediatric-genitourinary.md` | `#embryology` | 同上，置於 `## 綜合考題` 之前；`#physiology` 等既有錨點一字未動 | **無** |

> 製作過程曾先將新 H2 插入 `pediatric-gi.md` 中段，即時由 `compile` 抓到 `478`、`485`、`396` 因外連 `pediatric-gi#gastroenteritis`／`#biliary-atresia` 的 `number` 欄位由「十三、」「十四、」變為「十五、」「十六、」導致摘要差異；改移至 `## 綜合考題` 之前後立即歸零（`PROTECTED FAILS: 0`）。建議後續各科（含第 87 節 `453`～`458`）新增 H2 時一律置於 `## 綜合考題` 之前。

## 五、驗收結果

| 檢查項目 | 結果 |
|---|---|
| `node scripts/build-knowledge.mjs` | 通過（434 篇、6,356 個知識點、4,716 條連結、62 個嵌入、3,209 考題欄位、162/162 章涵蓋、9,210 題一致） |
| `node scripts/chapter-skeleton.mjs 09_兒科 --dry-run --report` | 通過（`09_兒科 共 18 章，候選缺口 18 節`，原 32 → 18，441～452 全數歸零） |
| `node scripts/build-chapter-reading.mjs` | 通過（公開 67、預覽 2、`來源異動 [ '447'..'452' ]`） |
| `node --test scripts/chapter-skeleton.test.mjs` | 通過（7/7 pass，0 fail） |
| `node scripts/check-chapter-reading.mjs --baseline` | 通過（12-20 核帳 26 章通過、放行 67 章；447～452 **0 警告 0 空區塊**；其餘 7 筆警告皆屬未編輯之第 87 節骨架 `456`、`457`、`458`） |
| 67 章已放行＋`441`～`446` 摘要保護檢查 | 通過（`PROTECTED FAILS: 0`） |
| `collect(project)` 嚴格警告與題目稽核 | 通過（`STRICT WARNINGS: 0`、126 題 `dupP=0`、`badP=0`、`dupSrc=0`） |
| `python3 scripts/source-scan.py` | 通過（`無重疊: 434`；本機無 `相關資源/` UpToDate 匯出檔，僅查形似字元） |
| `python3 scripts/normalize-punctuation.py`（2 篇修改頁） | 通過（0 個檔、0 行變動、0 個括號內含括號） |
| `npx tsc --noEmit` | 通過（0 error） |
| `pnpm lint` | 通過（0 error；既有 5 筆 warning 皆在未改動之 `scripts/e3-zero-check.mjs`、`scripts/table-merge.mjs`） |

## 六、逐行核源單（供 Neon high 核對，共 4 行）

| # | 知識頁 | 錨點 | 原句（含數字／時程／藥物／切點） | 目前標注來源／狀態 |
|---:|---|---|---|---|
| 1 | `pediatric-gi.md` | `#constipation` | 警訊需排除器質性疾病：出生 24–48 小時未解胎便（懷疑先天性巨結腸症） | 依同頁 `#hirschsprung`（24 小時）；請核對 24–48 小時表述 |
| 2 | `pediatric-gi.md` | `#constipation` | 依醫囑使用滲透性軟便劑（如 PEG 3350、lactulose） | **待核對**兒科現行便秘指引網址 |
| 3 | `pediatric-genitourinary.md` | `#embryology` | 前腎(pronephros)：約胚胎第 4 週出現…後腎(metanephros)：約第 5 週形成…約第 9–12 週開始製造尿液排入羊水 | 與同頁 `#physiology` 一致，**待核對**標準胚胎學來源網址 |
| 4 | `pediatric-genitourinary.md` | `#embryology` | 睪丸於胎兒 7–8 個月開始經腹股溝管下降、8–9 個月進入陰囊 | 與同頁 `#cryptorchidism` 一致，**待核對** |

## 七、Muse＋Gemini 起稿清單

無（本包 14 個候選缺口均為已有段直連或輕量概念補寫，無單篇龐大缺口需另行起稿）。
