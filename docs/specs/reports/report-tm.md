# 表格合併收尾回報（TM-1～TM-3）

> 日期：2026-12-13｜執行者：Antigravity Neon high
> 規格：[table-merge-wrapup.md](../table-merge-wrapup.md)
> 網站 worktree／分支：`../rnhighpass-quiz-c`／`neon-tm`（TM-2 `90be37b3`、TM-3 `f04047d6`＋本回報 commit）
> 分章 repo（`多保命護理分章`）：TM-2 `ceae7b1`、TM-3 `126370c`（開工前 `git status --short` 為空）
> 成果總覽：對照表由 **384 筆（merged 294／rejected 87／keep 3）** 更新為 **389 筆（merged 320／rejected 66／keep 3）**，淨增 **+26 對合併**（TM-2：M2 併表 11 張＋M3 拆表 5→10 對；TM-3：複看改合併 5 張）；**22 張因 C-2 尚未合併延後**（TM-2 8 張、TM-3 14 張）

## 一、TM-1：100 筆 `table-merge check` 不一致查核

| 項目 | 做法 | 一句理由 |
|---|---|---|
| 原 100 筆括號不一致（12-06 遺留） | 已於先前修正並驗證通過（無需新增 commit） | 分章 repo `3e748a0`（2026-12-10）與網站 repo `c722e0ba` 已將 98 對網頁主檔重跑 `apply --write`、2 對 PDF 主檔修正半形括號並重匯靜態檔；開工基線執行 `table-merge check`（294 對全綠）、`table-merge-accept --all --no-build`（0 失敗）、`normalize-punctuation.py`（0 變動）皆全數通過 |

## 二、TM-2：一對二表格處理（28 張：M2 11 張、M3 5→10 對、M1 4 張、C-2 延後 8 張）

| 表名（PDF ID／科別／題數） | 做法 | 一句理由 |
|---|---|---|
| `tbl_admin_clinical_ladder`（06_行政，10 題） | **M2 知識頁併表** → `kb-clinical-ladder-training-clinical-ladder-54999f15` | 知識頁兩張同在 `#clinical-ladder`，併成 5 欄 5 列（層級／年資／能力與教學行政／訓練重點／晉升審查）最清楚 |
| `tbl_analgesia_gout_drugs`（03_藥理，4 題） | **M2 知識頁併表** → `kb-gout-drugs-flare-0c942759` | 急性發作與降尿酸兩表相鄰且欄位相近，併成 4 欄 8 列跨分期對照表，保留 `#urate-lowering` 段落與指引 |
| `tbl_autacoids_prostaglandins_clinical_use`（03_藥理，7 題） | **M2 融合至網頁表** → `kb-antihistamines-autacoids-prostaglandin-drugs-48d51ea2` | 表下第一點即為 PDA 閉合用 NSAID，直接併入為第 7 列（3 欄 7 列）並補 Iloprost／Latanoprost 副作用 |
| `tbl_blood_heparin_vs_warfarin`（00_共用，23 題） | **M2 知識頁併表** → `kb-anticoagulants-heparin-0ccc22b8` | 知識頁 Heparin 與 Warfarin 兩表結構完全相同，併成 3 欄 8 列並排比較表，並保留 `#heparin` 與 `#warfarin` 錨點（4 篇引用不中斷） |
| `tbl_comfort_clinical_positions`（05_基護，12 題） | **M2 知識頁併表** → `kb-positioning-body-mechanics-general-positions-4247a53e` | 一般臥位與檢查治療臥位原即同為 4 欄，併為 4 欄 11 列臨床臥位總表並補上禁忌與胸墊考點 |
| `tbl_community_elderly_welfare_institutions`（11_社區，4 題） | **M2 知識頁併表** → `kb-long-term-care-institutional-3ae43768` | 同在 `#institutional` 兩張表併為 5 欄 6 列（照顧對象＋人力比＋依據），並查核校正老人福利機構設立標準條號（養護型第 16／18 條、安養第 27／29 條） |
| `tbl_community_mohw_departments`（11_社區，6 題） | **M2 知識頁併表** → `kb-health-administration-system-departments-330aa5a0` | 同在 `#central` 的 8 司與 5 署併為 4 欄 13 列對照表，符合國考常將司署混考的題型 |
| `tbl_peds_ballard_score_comparison`（00_共用，11 題） | **M2 知識頁併表** → `kb-newborn-assessment-neuromuscular-deb2b031` | 同在 `#ballard` 且共用一組題槽，併為 4 欄 13 列（保留操作做法與過期產兒特徵） |
| `tbl_resp_airway_zones`（01_生解，6 題） | **M2 融合至網頁表** → `kb-respiratory-anatomy-bronchial-tree-4a6774f5` | 原 6 題皆落在 `#bronchial-tree`，於支氣管樹表補上「傳導區／呼吸區」「解剖無效腔」「肺泡管與肺泡囊」（5 欄 6 列） |
| `tbl_sensory_inner_ear_receptors`（01_生解，2 題） | **M2 融合至網頁表** → `kb-special-senses-balance-8aa419b3` | 於平衡感受器表補入耳蝸管／柯蒂氏器列、傳導神經與 BPPV／Epley 考點（4 欄 3 列），維持外中內耳表獨立 |
| `tbl_tumor_tnm_grading_system`（02_病理，5 題） | **M2 融合至網頁表** → `kb-neoplasia-tnm-523900bf` | 將表下 c／p／yc／yp／r／a 前綴與 G1–G4 分級併入 TNM 表（3 欄 8 列），保留獨立分級與分期概念表 |
| `tbl_admin_qc_risk_tools`（06_行政，12→10 題）＋新表 `tbl_admin_rca_fmea`（2 題） | **M3 PDF 拆成兩張** → `seven-tools-bd83d7b2` 與 `rca-fmea-34e03e74` | 傳統品管七手法（10 題）與 RCA／FMEA（2 題）為兩個獨立主題，拆表並補入 4M1E、CL／UCL／LCL 與嚴重度／發生率／難檢度 |
| `tbl_admin_xy_z_theory`（06_行政，11→8 題）＋新表 `tbl_admin_modern_theories`（3 題） | **M3 PDF 拆成兩張** → `neoclassical-22956138` 與 `modern-6587574e` | X／Y 理論屬新古典（8 題）、Z 理論屬現代管理理論（3 題），依時期拆表各自對齊網頁 |
| `tbl_psy_eps_nms`（00_共用，5→4 題）＋新表 `tbl_psy_nms_differential`（2 題） | **M3 PDF 拆成兩張** → `eps-e52e204f` 與 `nms-9710f830` | EPS 四亞型（4 題）與 NMS 三症候群鑑別（2 題，其中 `110-1_PC_008` 兼考兩者故兼掛兩表）各有專表 |
| `tbl_psy_somatic_dissociative_dx`（10_精神，5 題）＋新表 `tbl_psy_dissociative_dx`（1 題） | **M3 PDF 拆成兩張** → `somatic-comparison-e12e1609` 與 `dissociative-comparison-4f7a8a8d` | 身體症狀障礙症與解離症分屬不同 H2，`106-2_makeup_PC_008` 兼考轉化症與解離症故兼掛兩表 |
| `tbl_vital_statistics_infant_maternal`（00_共用，11→9 題）＋新表 `tbl_vital_statistics_fertility`（5 題） | **M3 PDF 拆成兩張** → `maternal-infant-b780e288` 與 `fertility-479aa38d` | 婦嬰死亡指標（9 題）與出生生育指標（5 題，3 題混合考點兼掛兩表、2 題純生育率移新表）結構清楚 |
| `tbl_nutri_liquid_diets`（05_基護，9 題） | **M1 維持不合併** | 網頁質地（7 列）與成分（10 列）併表逾 17 列且混入不相關飲食，拆表則破壞紙本三類（清流質／全流質／低渣）精簡對照 |
| `tbl_parasite_foodborne_helminths`（04_微免，8 題） | **M1 維持不合併** | 網頁總覽表已 16 列含線蟲與體外寄生蟲，再加亞洲絛蟲會達 17 列且稀釋食媒性寄生蟲焦點 |
| `tbl_patho_copd_asthma_diff`（02_病理，9 題） | **M1 維持不合併** | 網頁 COPD 與氣喘分屬兩篇獨立文章，無法併表；保留紙本三病並排比較 |
| `tbl_repro_gametogenesis_meiosis`（01_生解，8 題） | **M1 維持不合併** | 網頁分屬男女生殖兩篇，且女性卵子表已與產科配對（受限於一對一規則） |

## 三、TM-3：其餘不合併表格快速複看（59 張：改合併 5 張、複看維持 40 張、C-2 延後 14 張）

### 3.1 改合併（5 張，涵蓋 56 題）

| 表名（PDF ID／科別／題數） | 做法 | 一句理由 |
|---|---|---|
| `tbl_cv_vaughan_williams`（03_藥理，13 題） | **A 併進 B（知識頁併表）** → `kb-antiarrhythmics-mechanism-923e8196` | 網頁同節四類表與 IA／IB／IC 表僅隔 4 行，併為 4 欄 7 列完整 Vaughan Williams 分類表（含 Adenosine／Digoxin）更好讀 |
| `tbl_neuro_sci_complications`（07_內外，9 題） | **A 併進 B（擴充一欄）** → `kb-spinal-cord-injury-spinal-neurogenic-shock-1935061f` | 網頁原為脊髓休克 vs 神經性休克 3 欄表，補入自主神經反射異常成 4 欄 5 列三症並排，直接解決高頻混淆考點 |
| `tbl_psy_eating_disorders_comparison`（10_精神，9 題） | **A 併進 B（補列融合）** → `kb-eating-disorders-comparison-30322003` | 於網頁飲食障礙症比較表補入「典型生理表徵」與「治療與護理重點」兩列（4 欄 7 列），保留嗜食症欄並完整涵蓋 9 題 |
| `tbl_psy_personality_disorders_clusters`（10_精神，8 題） | **A 併進 B（知識頁併表）** → `kb-personality-disorders-cluster-a-f291b780` | 網頁 A／B／C 三群拆成三張小表且 B 群缺照護欄，併成 4 欄 10 列十型總表（保留 `#cluster-a`／`#cluster-b`／`#cluster-c` 錨點與小節） |
| `tbl_virology_herpesviridae_family`（04_微免，17 題） | **A 併進 B（縮欄融合）** → `kb-herpesviruses-overview-2c5cdc94` | 將網頁「傳染」與「治療」併為一欄縮成 5 欄，並在病毒欄納入 α／β／γ 亞科、Cowdry A 與貓頭鷹眼考點（5 欄 7 列） |

### 3.2 複看維持不合併（40 張）

| 表名（PDF ID／科別／題數） | 原表標題 | 做法 | 一句理由 |
|---|---|---|---|
| `tbl_blood_lymphoma_hl_vs_nhl`（07_內外，9 題） | 何杰金氏淋巴瘤（HL）vs 非何杰金氏淋巴瘤（NHL）臨床特徵對比 | 維持 rejected | 複看維持（同一知識表已在病理配對） |
| `tbl_CNS_Antiepileptic_Drugs`（03_藥理，7 題） | 常見抗癲癇藥物（AEDs）主要機轉、適應症與特異副作用比較 | 維持 rejected | 複看維持（網頁分機轉、phenytoin 專節及其他常用藥多表） |
| `tbl_comm_vector_borne_diseases`（00_共用，17 題） | 常見病媒傳染病、病原體與傳播媒介對照表 | 維持 rejected | 複看維持（同一知識表已與 `tbl_parasite_arthropod_vectors` 合併） |
| `tbl_cv_digoxin_nursing`（03_藥理，14 題） | 毛地黃（Digoxin）各年齡層評估標準、漏藥處理與中毒重點總整理 | 維持 rejected | 複看維持（網頁分給藥前評估、中毒、交互作用等四張表） |
| `tbl_elimination_enema_types`（05_基護，9 題） | 大量清潔灌腸（非保留）與保留灌腸之重點比較 | 維持 rejected | 複看維持（網頁拆成 5 張不同粒度表且原始數字口徑有別） |
| `tbl_emer_heat_illness`（07_內外，3 題） | 常見熱急症之鑑別與急救處置比較 | 維持 rejected | 複看維持（相近知識表已在基護配對；PDF 多列熱痙攣） |
| `tbl_emer_toxicology_antidotes`（07_內外，11 題） | 常見急重症中毒物質臨床特徵、禁忌與專一解毒劑對照表 | 維持 rejected | 複看維持（網頁依症候群、去污與 23 列解毒總表分節） |
| `tbl_endo_siadh_vs_di`（07_內外，6 題） | 抗利尿激素分泌不當症候群（SIADH）vs. 尿崩症（DI）鑑別比較表 | 維持 rejected | 複看維持（同一知識表已配給本章另一張同主題表） |
| `tbl_epi_rates_comparison`（11_社區，7 題） | 流行病學與生命統計核心指標（發生率 / 盛行率 / 致死率 / 死亡率）比較表 | 維持 rejected | 複看維持（網頁將比／比例／率、發生盛行例題與死亡統計分開） |
| `tbl_extravasation_management`（07_內外，7 題） | 化學治療藥物外滲（Extravasation）之分類、敷料選擇與處置原則 | 維持 rejected | 複看維持（外滲照護主表已在藥理配對） |
| `tbl_fa18_special_specimen_handling`（05_基護，8 題） | 臨床特殊檢體（血液、痰液、糞便、精液）採集與保存要點對比 | 維持 rejected | 複看維持（跨多篇檢驗／採檢文章，無單表可代） |
| `tbl_fa18_urine_collection_comparison`（05_基護，14 題） | 臨床常見尿液檢體收集方式與護理注意事項對比 | 維持 rejected | 複看維持（網頁常規尿液、導尿管與 24 小時尿液分節） |
| `tbl_fund_asepsis_comparison`（05_基護，11 題） | 內科無菌（清潔技術）vs 外科無菌（滅菌技術）綜合對比 | 維持 rejected | 複看維持（同科另一張無菌表已配對知識表） |
| `tbl_fund_fire_response_race_pass`（05_基護，6 題） | 醫院火災應變 RACE 原則與滅火器 PASS 操作對照 | 維持 rejected | 複看維持（網頁 RACE 表與四類火災滅火器表欄位結構不同） |
| `tbl_mch_cancer_screening`（11_社區，8 題） | 國民健康署婦女主要癌症篩檢政策與重點對比 | 維持 rejected | 複看維持（跨婦幼與兩癌專頁，且篩檢政策口徑獨立） |
| `tbl_measles_vs_rubella`（04_微免，7 題） | 麻疹（Measles）vs 德國麻疹（Rubella）核心考點比較表 | 維持 rejected | 複看維持（網頁出疹總表已 6 欄涵蓋 7 病，合併過寬） |
| `tbl_nur_rec_charting_systems`（05_基護，9 題） | 護理記錄格式比較（SOAPIE 系統 vs. DART 焦點記錄法） | 維持 rejected | 複看維持（網頁分概覽、SOAPIER 範例與 DART 三表） |
| `tbl_OB10_tocolytics_magnesium`（08_產科，7 題） | 常用產科安胎與抗痙攣藥物重點整理 | 維持 rejected | 複看維持（PDF 跨安胎藥、產前類固醇與子癇前症用藥） |
| `tbl_ortho_bone_tumors`（02_病理，3 題） | 常見原發性骨腫瘤之性質、好發年齡與病理特徵 | 維持 rejected | 複看維持（網頁屬兒童癌症專頁，PDF 含成人與良性骨腫瘤） |
| `tbl_patho_genetic_patterns_summary`（02_病理，13 題） | 國考常考單基因與遺傳疾病模式及致病機轉對照表 | 維持 rejected | 複看維持（網頁依 AD／AR／X-linked／染色體等分 5 表共 37 列） |
| `tbl_patho_heme_translocations`（02_病理，8 題） | 常見血液腫瘤之特徵性染色體轉位與關鍵融合基因對照表 | 維持 rejected | 複看維持（轉位散落於腫瘤概論、白血病與淋巴瘤多頁） |
| `tbl_ped_cpr_comparison`（09_兒科，11 題） | 嬰兒（< 1歲）與兒童（1歲～青春期）急救 CPR 與異物梗塞處置對照表 | 維持 rejected | 複看維持（兒童 CPR 表已與內外配對，本表另含異物梗塞） |
| `tbl_ped_poisoning_management`（09_兒科，10 題） | 兒童常見誤食毒物類型、急救禁忌與特定解毒劑對照表 | 維持 rejected | 複看維持（解毒劑與毒物症候群表已由他科配對） |
| `tbl_ped_psych_anorexia_nervosa`（09_兒科，6 題） | 青少年神經性厭食症（Anorexia Nervosa）之臨床特徵與護理照護重點 | 維持 rejected | 複看維持（PDF 為單病照護，網頁比較表已與精神科三病表合併） |
| `tbl_peds_chemo_toxicity`（09_兒科，5 題） | 兒癌常用化療藥物專一性毒性與護理對照表 | 維持 rejected | 複看維持（特異毒性表已在藥理配對） |
| `tbl_peds_exanthem_diff`（09_兒科，17 題） | 常見兒童出疹性傳染病鑑別比較表 | 維持 rejected | 複看維持（相同出疹表已在社區配對） |
| `tbl_peds_hem_genetics`（09_兒科，6 題） | 兒童常見遺傳性血液疾病之遺傳模式與臨床考點對照 | 維持 rejected | 複看維持（網頁各病分節，PDF 為多病遺傳對照） |
| `tbl_peds_inborn_metabolism`（09_兒科，4 題） | 常見小兒先天性胺基酸/有機酸代謝異常疾病重點比較 | 維持 rejected | 複看維持（相同知識表已與涵蓋較廣之代謝表配對） |
| `tbl_peds_medication_administration`（09_兒科，9 題） | 嬰幼兒給藥護理技術與年齡指引對照表 | 維持 rejected | 複看維持（多給藥途徑跨多篇且含 C-2 文章） |
| `tbl_peds_neonatal_jaundice`（09_兒科，6 題） | 新生兒生理性黃疸 vs. 病理性黃疸（含溶血型）鑑別表 | 維持 rejected | 複看維持（PDF 5 欄混合生理／病理與 ABO／Rh 兩組對比） |
| `tbl_pharmacology_diuretics_comparison`（03_藥理，6 題） | 主要利尿劑種類、作用機轉、離子代謝與臨床重點對比 | 維持 rejected | 複看維持（跨多篇利尿劑文章且 PDF 原為 7 欄） |
| `tbl_repro_gonadal_cells_regulation`（01_生解，6 題） | 睪丸與卵巢性腺細胞調控與功能對照表 | 維持 rejected | 複看維持（跨男女生殖兩篇文章） |
| `tbl_repro_prostate_cancer_vs_bph`（07_內外，3 題） | 前列腺癌 vs 良性前列腺增生（BPH）鑑別比較 | 維持 rejected | 複看維持（同一知識表已在病理科配對） |
| `tbl_resp_sputum`（07_內外，4 題） | 常見呼吸系統疾病之典型痰液特徵與臨床意義 | 維持 rejected | 複看維持（同一知識表已在基護科配對） |
| `tbl_tox_common_antidotes`（03_藥理，13 題） | 臨床常見中毒物質與特定解毒劑/處置對照表 | 維持 rejected | 複看維持（網頁解毒總表達 23 列，併入 PDF 過長） |
| `tbl_tumor_carcinogenic_microbes`（02_病理，10 題） | 常見致癌病原體（病毒／細菌／寄生蟲）與相關惡性腫瘤對照 | 維持 rejected | 複看維持（同主題表已與 04_微免配對，受限一對一規則） |
| `tbl_生解_腹主動脈分支供血`（01_生解，6 題） | 腹主動脈三大未成對分支與消化器官供血對比表 | 維持 rejected | 複看維持（同一知識表已配本章題較多的腹腔供血表） |
| `tbl_生解_血球特性對比`（01_生解，6 題） | 人體主要血球細胞型態、數量與功能對比表 | 維持 rejected | 複看維持（網頁依紅／白血球與血小板分節） |
| `tbl_生解Ch04_femoral_triangle_and_pelvic_floor`（01_生解，8 題） | 股三角（Femoral Triangle）與骨盆膈（Pelvic Diaphragm）解剖構造對比表 | 維持 rejected | 複看維持（網頁肌肉表依頭頸／軀幹／上下肢分 4 表共 33 列） |
| `tbl_生解Ch05_neurotransmitters_and_diseases`（01_生解，8 題） | 主要神經傳導物質（Dopamine, Serotonin, GABA, ACh）之傳導路徑與精神/神經疾病病理對比表 | 維持 rejected | 複看維持（網頁總覽表為 6 欄且多巴胺路徑表已與精神科配對） |

## 四、延後清單（C-2 尚未合併，共 22 張）

> 依據 `neon-c2` 分支 `docs/知識庫/c2-候選清單.md`（全 10 批 95 篇目前皆為「已寫建議、待決定」，尚未合併 `main`），凡對應知識頁在該清單內者一律跳過，避免撞檔及後續 C-2 修改數字導致 `table-merge check` 失敗。待 C-2 合併後補做：

| 所屬 | 表名（PDF ID／科別／題數） | 原表標題 | 撞檔文章 slug | C-2 批次 |
|---|---|---|---|---|
| TM-2 一對二 | `tbl_autonomic_receptors`（03_藥理，6 題） | 自律神經受體（Adrenergic & Cholinergic）分類、分佈與主要生理/藥理效應 | `autonomic-nervous-system` | 第 1 批 |
| TM-2 一對二 | `tbl_生解Ch03_fetal_skull_and_diameters`（01_生解，4 題） | 胎兒頭骨縫合線、囟門與分娩呈現徑線對比表 | `labor-process` | 第 1 批 |
| TM-2 一對二 | `tbl_epidem_study_designs`（11_社區，17 題） | 流行病學主要研究設計特性與關聯指標對照表 | `epidemiology` | 第 2 批 |
| TM-2 一對二 | `tbl_micro_sterilization_disinfection`（04_微免，8 題） | 常用物理與化學滅菌／消毒方法特性與臨床應用對照表 | `asepsis-sterilization` | 第 2 批 |
| TM-2 一對二 | `tbl_生解Ch05_motor_neuron_and_posture`（01_生解，3 題） | 上/下運動神經元損傷與去大腦/去皮質強直病理特徵對比表 | `brain-anatomy`（另一半去皮質／去大腦表） | 第 2 批 |
| TM-2 一對二 | `tbl_obs_prenatal_chromosomal_tests`（08_產科，10 題） | 常用產前胎兒染色體與遺傳診斷/篩檢工具比較 | `prenatal-assessment` | 第 4 批 |
| TM-2 一對二 | `tbl_GI_laxatives_antidiarrheal`（03_藥理，9 題） | 排便功能調節藥物（瀉劑 vs. 止瀉劑）分類與代表藥 | `gi-drugs` | 第 6 批 |
| TM-2 一對二 | `tbl_生解Ch02_epidermis_vs_dermis`（01_生解，6 題） | 皮膚表皮五層與真皮二層組織構造與細胞特性對比表 | `skin` | 第 7 批 |
| TM-3 不合併 | `tbl_endo_dka_vs_hhs_vs_hypoglycemia`（07_內外，25 題） | 糖尿病三大急性代謝併發症（DKA vs. HHS vs. 低血糖）鑑別表 | `diabetes` | 第 1 批 |
| TM-3 不合併 | `tbl_patho_intracranial_hemorrhage`（00_共用，8 題） | 三大常見顱內出血（EDH vs. SDH vs. SAH）病理、病程與臨床特徵對比 | `brain-anatomy` | 第 2 批 |
| TM-3 不合併 | `tbl_peds_vaccine_immunodeficiency`（09_兒科，8 題） | 免疫功能不全病童（AIDS、癌症化療、長期類固醇）之疫苗接種原則 | `immunization` | 第 3 批 |
| TM-3 不合併 | `tbl_vaccines_classification_and_contraindications`（04_微免，22 題） | 常見疫苗分類與特殊族群（孕婦、免疫缺乏）接種原則 | `immunization` | 第 3 批 |
| TM-3 不合併 | `tbl_blood_anemia_comparison`（07_內外，12 題） | 四大常見貧血之病因、紅血球型態與特異性表徵鑑別 | `anemias` | 第 5 批 |
| TM-3 不合併 | `tbl_patho_anemia_classification`（02_病理，13 題） | 常見貧血類型、病因與實驗室鑑別診斷對照表 | `anemias` | 第 5 批 |
| TM-3 不合併 | `tbl_substance_abuse_comparison`（03_藥理，27 題） | 常見成癮藥物與物質濫用：作用機轉、中毒與戒斷特徵比較表 | `alcohol-use-disorder` | 第 5 批 |
| TM-3 不合併 | `tbl_ms_arthritis_differential`（07_內外，8 題） | 三大常見關節炎（退化性 vs 類風濕性 vs 痛風性）鑑別比較表 | `osteoarthritis` | 第 6 批 |
| TM-3 不合併 | `tbl_psy_substance_intoxication_withdrawal`（10_精神，10 題） | 常見成癮物質之藥理特性、急性中毒與戒斷症狀對比表 | `substance-use-disorders` | 第 6 批 |
| TM-3 不合併 | `tbl_peds_bleeding_disorders`（09_兒科，7 題） | 兒童常見出血性疾病比較：血友病 vs. 急性 ITP vs. 再生不良性貧血 | `bleeding-disorders` | 第 7 批 |
| TM-3 不合併 | `tbl_respiratory_asthma_drugs_classification`（03_藥理，13 題） | 氣喘與 COPD 常用治療藥物機轉與臨床角色分類 | `asthma-drugs` | 第 7 批 |
| TM-3 不合併 | `tbl_ortho_arthritis_diff`（02_病理，8 題） | 四大常見關節炎之病因、臨床與病理特徵比較 | `rheumatoid-arthritis` | 第 8 批 |
| TM-3 不合併 | `tbl_school_env_vision_standards`（11_社區，7 題） | 學校健康物理環境與視力用眼保健標準數值對照表 | `environmental-food-hygiene` | 第 9 批 |
| TM-3 不合併 | `tbl_school_health_law_classification`（11_社區，4 題） | 學校衛生法：體格缺點矯治 vs. 慢性重大疾病照護與人力配置規範 | `school-health` | 第 9 批 |

## 五、給使用者抽看的 5 張合併表（含 1440 截圖）

| # | 類型 | 比較表頁路徑 | 知識頁對應表 ID | 截圖（1440） |
|---|---|---|---|---|
| 1 | TM-2 M2（共用 23 題） | `/tables/tbl_blood_heparin_vs_warfarin` | `kb-anticoagulants-heparin-0ccc22b8` | [tm-heparin-warfarin-1440.png](tm-heparin-warfarin-1440.png) |
| 2 | TM-2 M2（行政 10 題） | `/tables/tbl_admin_clinical_ladder` | `kb-clinical-ladder-training-clinical-ladder-54999f15` | [tm-clinical-ladder-1440.png](tm-clinical-ladder-1440.png) |
| 3 | TM-2 M3 拆表新表（行政 2 題） | `/tables/tbl_admin_rca_fmea` | `kb-quality-improvement-tools-rca-fmea-34e03e74` | [tm-rca-fmea-1440.png](tm-rca-fmea-1440.png) |
| 4 | TM-3 改合併（內外 9 題） | `/tables/tbl_neuro_sci_complications` | `kb-spinal-cord-injury-spinal-neurogenic-shock-1935061f` | [tm-sci-complications-1440.png](tm-sci-complications-1440.png) |
| 5 | TM-3 改合併（微免 17 題） | `/tables/tbl_virology_herpesviridae_family` | `kb-herpesviruses-overview-2c5cdc94` | [tm-herpesviruses-1440.png](tm-herpesviruses-1440.png) |

5 張皆於 port 3500 實拍並目視確認：皆正確顯示「出自〈知識頁〉，與知識頁的表格內容相同」、各章引用題數正確、版面無溢位、主控台 0 error／0 exception。截圖完成後已關閉 dev server 並刪除 `.next`。

## 六、驗收與指令輸出摘要

- `node scripts/table-merge.mjs check`：`✓ table-merge check：320 對已合併，全部逐格相同（對照表共 389 筆）`
- `node scripts/table-merge-accept.mjs --all`：`✓ 驗收通過：失敗 0、警告 2`（僅既有 2 筆 △ 提醒：`tbl_electrolyte_imbalances` 6 欄、`tbl_psy_defense_mechanisms` 21 列，本批 0 新增警告）
- `python3 scripts/normalize-punctuation.py`：`dry-run：0 個檔、0 行有變動`
- `python3 scripts/source-scan.py --out /tmp/tm-source-scan.md`：`{'無重疊': 404}`（0 形似字元；本機未置放 UpToDate 匯出子資料夾故僅驗證形似字元，未覆寫 `docs/uptodate-scan.md`）
- `node --test scripts/lib/table-merge.test.mjs`：7/7 pass
- `bash database/scripts/export_all_static.sh`：10/10 步驟全數通過（9210 題、389 張比較表、404 篇知識庫、660/660 有題目 H2 全部涵蓋）
- `npx tsc --noEmit`：0 error（於生成 `.next/types` 後驗證）
- **3,000 人用量**：全為靜態內容，對 Supabase 讀寫 **0 次**
- **跟規格不同處**：TM-1 原 100 筆括號不一致已於 2026-12-10（`3e748a0`／`c722e0ba`）修完，故無額外 TM-1 修改 commit；M3 拆表 5 處同步更新 `01_exam_papers` 與 `02_chaptered` 的 `table:` 參照欄位（未更動題幹、選項與考選部答案）
- **需要 A 或使用者確認的事**：請使用者抽看上方 5 張表；待 `neon-c2` 合併後再補處理第四節 22 張延後表
