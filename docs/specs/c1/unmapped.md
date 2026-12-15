# B-3 章節小節 → 知識頁段落對照：未對應與低命中人工檢視清單

> 建立：2026-12-06（B-3）
> 來源腳本：`scripts/chapter-section-map.mjs`
> 覆寫檔案：`content/knowledge/chapter-section-overrides.json`

## 盤點摘要

全站 162 章共 **789** 個小節（`chapter-outline.json` 的 H2 與獨立 H3，排除 `綜合題型` 與 0 題小節）：

- 機械比對 2 題以上落在知識頁正文段落：**735** 節
- 機械比對 **0 題**落在任何正文段落：**4** 節（已人工覆寫 3 節、待使用者確認 1 節）
- 機械比對 **僅 1 題**落在正文段落：**50** 節（機械已準確維持 24 節、已人工覆寫 21 節、待使用者確認 5 節）
- 額外補遺：因知識頁將部分考題集中放在頁尾「綜合考題」子段（`#questions-*`，不列入正文段落）導致高題數小節漏連核心段的 **3** 節，一併以 `add` 補齊
- **合計人工覆寫 27 節；待使用者確認 6 節（列於檔尾）；合併後剩餘 1 節無段落（自動退回整篇知識頁連結）**

---

## 一、機械結果 0 題命中（4 節）

| 章節小節 | 題數 | 題目重點 | 判斷結果 |
|---|---:|---|---|
| 病理-Ch08感染性疾病 > 病原體總論與比較 | 2 | 狂牛病（prion）、人類病原體大小比較 | ✅ 已覆寫：`microbial-pathogenesis#classification`、`prions#prion`、`prions#diseases`、`microbial-pathogenesis#prions` |
| 藥理-Ch11抗細菌藥物與抗感染藥 > 消毒劑和防腐劑 | 1 | 產後會陰切開坐浴溶液及其作用（`112-1_FA_028`） | ⏸ 待使用者確認（見第四節；暫維持無段落、退回整篇 `asepsis-sterilization`） |
| 兒科-Ch06瀕死兒童之護理 > 兒童對死亡的概念 | 9 | 兒童各年齡死亡概念、Nagy 發展階段、與瀕死病童溝通 | ✅ 已覆寫：`end-of-life-care#death-concept`、`end-of-life-care#talking-with-children`（原題落在 `end-of-life-care#questions-postmortem-children`） |
| 兒科-Ch06瀕死兒童之護理 > 兒童及家庭對瀕死的反應 | 6 | 青少年對死亡理解與反應、瀕死兒童生理變化 | ✅ 已覆寫：`end-of-life-care#physical-changes`、`end-of-life-care#death-concept`、`end-of-life-care#family-of-child` |

---

## 二、機械結果僅 1 題命中（50 節）

### 2-1 已人工覆寫（21 節）

| 章節小節 | 題數 | 機械結果 | 覆寫後段落與理由 |
|---|---:|---|---|
| 生解-Ch09消化系統 > 營養物質的代謝 | 1 | `older-adult-chronic-disease#lifestyle`（偏離） | `nutrition-assessment-diets#composition`、`#macronutrients`（題考高纖維飲食益處） |
| 病理-Ch05免疫系統疾病 > 免疫系統基礎與免疫反應 | 3 | 僅中 `t-lymphocytes#mhc` | 補 `immune-system-basics#innate-cells`、`#innate-vs-adaptive`、`t-lymphocytes#th-subsets`（另 2 題考先天免疫細胞與 Treg） |
| 病理-Ch08感染性疾病 > 黴菌、立克次體與非典型病原體感染 | 1 | 僅中 `hiv-aids#opportunistic-infections` | 優先加 `fungi#pneumocystis-jirovecii`，保留 `hiv-aids#opportunistic-infections`（題考肺囊蟲肺炎病理切片） |
| 病理-Ch10血液、造血與淋巴系統疾病 > 白血球與骨髓增生性疾病 | 2 | 僅中 `anemias#polycythemia` | 補 `herpesviruses#epstein-barr-virus`（另一題考感染性單核球症致病機轉） |
| 病理-Ch16內分泌系統疾病 > 副甲狀腺疾病 | 2 | 中副甲狀腺 2 段 | 補 `lung-cancer#types`（另一題考肺鱗狀細胞癌分泌 PTHrP 致高血鈣） |
| 藥理-Ch01藥理學總論與藥物動力/藥效學 > 藥物法規與重要名詞解說 | 1 | `medication-administration-principles#drug-effects` | 補 `anxiolytics-hypnotics#adverse-effects`（題考安眠藥生理／心理依賴） |
| 微免-Ch01微生物學總論與微生物控制 > 微生物學基本概念 | 2 | 僅中 `microbial-pathogenesis#koch-postulates` | 補 `microbial-pathogenesis#classification`（另一題考各類人類病原體大小比較） |
| 微免-Ch01微生物學總論與微生物控制 > 醫療照護相關感染與感染管制 | 3 | 僅中抗生素與培養 2 段（漏感染管制） | 覆寫為 `infection-control#hai`、`#hand-hygiene`、`#mdro-occupational`、`culture-and-sensitivity#interpretation` |
| 微免-Ch08其他革蘭氏陰性桿菌與弧菌 > 綠膿桿菌 | 2 | 僅中 `infection-control#hai` | 優先補 `gram-negative-bacteria#pseudomonas-aeruginosa`，保留 `infection-control#hai` |
| 基護-Ch06護理過程 > 護理計畫表單與記錄範例 | 1 | `documentation-orders#soapier` | 保留 `#soapier` 並補 `nursing-process#care-plan-form`（呼應小節標題） |
| 基護-Ch17臨終病人的護理 > 瀕死與死亡的定義 | 6 | 僅中 `cranial-nerves#brainstem-reflexes` | 覆寫為 `end-of-life-care#brain-death`、`cranial-nerve-spine-disorders#brain-death`、`cranial-nerves#brainstem-reflexes`（6 題皆考腦死判定準則） |
| 基護-Ch17臨終病人的護理 > 臨終病人之生、心理變化與護理 > 心理變化與護理措施 | 25 | 僅中 `end-of-life-care#other-psych`（1 題） | 覆寫為 `end-of-life-care#kubler-ross`、`#grief`、`#spiritual`、`#other-psych`、`#hospice-act`（原多題落在 `#questions-psych-law`） |
| 基護-Ch17臨終病人的護理 > 護理人員本身對死亡的反應 | 1 | 僅中 `turnover-absenteeism#burnout-management` | 優先補 `end-of-life-care#nurse-self-care`，保留 `turnover-absenteeism#burnout-management` |
| 基護-Ch17臨終病人的護理 > 遺體護理 | 14 | 誤中 `muscular-system#excitation-contraction` | 覆寫為 `end-of-life-care#postmortem-changes`、`#postmortem-steps`、`#postmortem-care`（原題落在 `#questions-postmortem-children`） |
| 內外-Ch11生殖系統疾病 > 女性生殖系統疾病 | 3 | 僅中 `protozoa#trichomonas-vaginalis` | 補 `sexually-transmitted-infections#vaginitis`、`gynecologic-cancers#cervical-risk`、`#cervical-screening`（另 2 題考 HPV 與子宮頸癌） |
| 產科-Ch06分娩過程與娩出階段 > 母體與胎兒對分娩的反應 | 1 | 僅中 `cardiac-output#determinants` | 優先補 `labor-process#responses`、`#second-stage`，保留 `cardiac-output#determinants`（題考第二產程 Valsalva 閉氣用力反應） |
| 產科-Ch11分娩期異常之護理 > 羊水方面的問題 | 1 | 僅中 `thrombosis-embolism-infarction#gas-amniotic-embolism` | 優先補 `labor-complications#amniotic-fluid-embolism`，保留病理段 |
| 兒科-Ch10兒童血液疾病 > 血液系統腫瘤疾病 | 4 | 僅中 `cancer-treatment-toxicities#infection-prevention` | 補 `leukemia#types`、`#manifestations`、`#nursing-cytopenia`，保留化療感染預防段 |
| 兒科-Ch14兒童免疫及肌肉骨骼系統疾病 > 兒童免疫系統疾病 | 1 | 中住院兒童與慢性病青少年 2 段 | 優先補 `sle#treatment`、`#nursing`，保留青少年心理社會 2 段（題考 14 歲 SLE 脈衝治療與心理社會照護） |
| 精神-Ch05肌體治療 > 其他肌體治療 | 1 | 誤中 `depressive-disorder#ect`＋`special-senses#retina` | 覆寫為 `depressive-disorder#psychotherapy`（該段含光照治療與 TMS）＋`special-senses#retina`（題考光照療法作用途徑） |
| 精神-Ch07思考障礙病人的護理 > 情感思覺失調症 | 1 | 誤中 `schizophrenia#delusional-disorder` | 覆寫為 `schizophrenia#spectrum`（思覺失調症類群的鑑別，含情感思覺失調症準則） |

### 2-2 機械結果已精準命中，維持不覆寫（24 節）

| 章節小節 | 題數 | 機械命中段落 |
|---|---:|---|
| 生解-Ch03骨骼系統與關節 > 胸廓 | 1 | `skeletal-system#thorax`（胸廓） |
| 生解-Ch10泌尿系統 > 泌尿系統總論 | 1 | `kidney-urinary-physiology#anatomy`（泌尿系統的構造） |
| 病理-Ch17骨骼、關節、軟組織與皮膚系統疾病 > 皮膚疾病 | 1 | `skin-diseases#psoriasis`（乾癬） |
| 病理-Ch18感官與神經系統疾病 > 眼睛疾病 | 1 | `eye-disorders#retinal-detachment`（視網膜剝離） |
| 藥理-Ch04止痛藥與麻醉藥物 > 頭痛用藥 | 2 | `cranial-nerve-spine-disorders#headache`（頭痛，涵蓋偏頭痛藥物） |
| 藥理-Ch07泌尿系統與利尿劑 > 男性泌尿生殖系統用藥 | 1 | `urologic-disorders#erectile-dysfunction`（勃起功能障礙用藥） |
| 微免-Ch11病毒學總論與DNA病毒 > 腺病毒 | 1 | `dna-viruses#adenovirus`（腺病毒） |
| 行政-Ch01緒論與管理理論 > 醫療組織系統 | 2 | `health-administration-system#central`、`nursing-administration-overview#health-admin` |
| 行政-Ch06財務預算與成本控制 > 控制的基本概念 | 1 | `quality-management-concepts#control`（控制的類型） |
| 內外-Ch11生殖系統疾病 > 性學、性健康與性傳染疾病 | 1 | `sexually-transmitted-infections#herpes-warts`（生殖器疱疹與尖形濕疣） |
| 產科-Ch01緒論 > 產科護理的倫理和法律觀 | 1 | `obstetric-nursing-foundations#ethics-law`（倫理與法律） |
| 產科-Ch02生殖系統及受孕 > 女性生殖系統 | 1 | `female-reproductive-system#oogenesis`（卵子生成） |
| 產科-Ch11分娩期異常之護理 > 子宮方面的問題 | 1 | `labor-complications#uterine-rupture`（子宮破裂） |
| 產科-Ch11分娩期異常之護理 > 胎兒異常與多胞胎 | 1 | `labor-complications#shoulder-dystocia`（巨嬰與肩難產） |
| 產科-Ch12產後期異常之護理 > 子宮復舊不全 | 1 | `postpartum-complications#subinvolution`（子宮復舊不全） |
| 兒科-Ch07兒童傳染病 > 細菌性感染 | 1 | `streptococci#streptococcus-pyogenes`（A 族鏈球菌，題考猩紅熱） |
| 兒科-Ch17兒童、青少年發展及心理社會健康問題之護理 > 兒童虐待 | 1 | `family-violence#child-abuse`（兒童虐待與疏忽） |
| 精神-Ch04治療性溝通與人際關係 > 觀察與記錄 | 1 | `schizophrenia#communication-extra`（補充：治療性溝通的特徵與記錄） |
| 精神-Ch10身體症狀障礙症與解離症病人的護理 > 解離症 | 1 | `somatic-dissociative-disorders#dissociative`、`psychodynamic-theories#defense-mechanisms` |
| 精神-Ch11人格障礙病人的護理 > A群人格障礙症 | 1 | `personality-disorders#cluster-a`（A 群：古怪、奇特） |
| 精神-Ch11人格障礙病人的護理 > C群人格障礙症 | 3 | `personality-disorders#cluster-c`（C 群：焦慮、害怕） |
| 社區-Ch04衛生教育與健康促進 > 社區衛生護理人員的專業功能與展望 | 1 | `community-health-nursing-intro#roles`（社區護理師的角色） |
| 社區-Ch08中老年人的護理 > 社區衛生護理人員在老人護理方面的職責 | 1 | `older-adult-chronic-disease#policy`（中老年保健政策與社區支持） |
| 社區-Ch13職業衛生與護理 > 職業健康護理之目的及意義 | 1 | `occupational-health-nursing#health-management`（健康管理與健康促進，含衛福部職場健康促進歷程） |

---

## 三、額外補齊：因知識頁「綜合考題」子段遮蔽而漏連核心段的高題數小節（3 節）

知識頁部分條目將考題集中在頁尾 `## 綜合考題 {#questions}` 底下之子段（如 `#questions-emergencies`、`#questions-psych-law`、`#questions-postmortem-children`），該區不含正文內容故腳本排除；下列 3 個高題數小節因此漏連主段落，已用 `add` 補於機械結果前方：

| 章節小節 | 題數 | 機械命中題數 | 補入之核心段落 |
|---|---:|---:|---|
| 內外-Ch01緒論、老年人與瀕死護理 > 失落、哀傷與瀕死照護 | 13 | 3 | `end-of-life-care#kubler-ross`、`#grief`、`#hospice-act`、`#patient-autonomy-act` |
| 內外-Ch03癌症護理 > 癌症常見問題照護 > 常見腫瘤急症（上腔靜脈症候群、脊髓壓迫、腫瘤溶解症候群） | 16 | 8 | `cancer-treatment-toxicities#oncologic-emergencies`、`#svc-syndrome`、`#spinal-cord-compression`、`#tumor-lysis`、`#hypercalcemia` |
| 兒科-Ch06瀕死兒童之護理 > 對瀕死兒童及其家庭之護理 | 23 | 5 | `end-of-life-care#talking-with-children`、`#family-of-child`、`#last-days` |

---

## 四、待使用者確認（共 6 節）→ 12-15 使用者決定維持現狀結案

> 12-15 結案：每節只有 1 題，機械結果已連到能答該題的段落，補連效益小；下列部分錨點（如 `milieu-therapy#activity-therapy`）已不存在，日後要重做需重查

下列 6 節的小節標題與目前收錄的少數題目之間存在範圍落差，或知識庫尚無直接對應單一段落，先保留保守狀態並請使用者定案：

1. **藥理-Ch11抗細菌藥物與抗感染藥 > 消毒劑和防腐劑**（1 題，0 題命中，目前退回整篇 `asepsis-sterilization`）
   - 唯一題目：`112-1_FA_028` 考「產後會陰切開坐浴常用溶液與藥理作用」。
   - 候選方向：`asepsis-sterilization#chemical-disinfectants`（對應小節名「化學消毒劑」，但不講坐浴）或 `postpartum-care#perineal-care`（講產後溫水坐浴，但不講藥理溶液）。請確認要連哪段，或維持退回整篇。
2. **微免-Ch01微生物學總論與微生物控制 > 細菌之構造與生理**（1 題，目前維持機械結果 `cell-structure-function#organelles`、`microbial-pathogenesis#bacteria-vs-fungi`）
   - 唯一題目：`110-1_BM_065` 考「存在於動物細胞而不存在於細菌的胞器」。
   - 疑問：機械結果對應該題無誤，但小節標題涵蓋較廣，是否需要另外補連 `microbial-pathogenesis#gram-stain`、`#surface-structures`、`#growth`？
3. **微免-Ch04細菌學總論與致病機制 > 感染症之發生與宿主反應**（1 題，目前維持機械結果 `lower-gi-disorders#peritonitis`、`microbial-pathogenesis#gram-stain`）
   - 唯一題目：`108-2_MS_012` 考「腹膜炎常見致病菌」。
   - 疑問：小節標題偏向總論的 `microbial-pathogenesis#host-defense`／`#infection-stages`，但題目本身考腹膜炎致病菌，兩者落差大。請確認要改連總論段或保留現行結果。
4. **精神-Ch01精神醫學與護理的發展史及基本概念 > 精神衛生護理發展史與演進**（1 題，目前維持機械結果 `psychiatric-nursing-foundations#basic-concepts`）
   - 唯一題目：`111-2_PC_003` 考「對精神科病人應有的基本認識」，與 `#basic-concepts` 完全對應；但小節名稱寫「發展史與演進」（該頁另有 `#history`、`#nursing-history`）。請確認是否要補連 `#history`／`#nursing-history`。
5. **精神-Ch06精神科常用的治療方法 > 活動治療**（1 題，目前維持機械結果 `milieu-therapy#rehabilitation`）
   - 唯一題目：`107-1_PC_012` 考「思覺失調症精神復健計畫主要項目」，與 `#rehabilitation` 完全對應；但同篇另有 `milieu-therapy#activity-therapy` 正對小節標題「活動治療」。請確認是否要同時補連 `#activity-therapy`。
6. **社區-Ch15環境衛生與食品衛生 > 社區衛生護理人員在環境衛生工作中之職責**（1 題，目前維持機械結果 `community-assessment#community-as-partner`）
   - 唯一題目：`105-1_PC_050` 考「收集社區空氣與水質屬社區為夥伴模式的哪個次系統」，與 `#community-as-partner` 完全對應；但 `chapter-map.json` 整篇對照的是 `environmental-food-hygiene`（該頁目前無「護理人員職責」獨立段落）。請確認維持 `#community-as-partner` 即可，或另行處理。
