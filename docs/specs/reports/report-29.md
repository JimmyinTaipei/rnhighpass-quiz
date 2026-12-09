# 批次 29 回報：178 筆表格合併 review 註記複核

- 完成日期：2026-12-09
- 規格來源：[batch-29-table-review.md](../batch-29-table-review.md)
- 工作分支：網站 `b29-table-review`（worktree `rnhighpass-quiz-n`）、分章 `main`（`/Users/jimmy/Projects/多保命護理分章`）
- 狀態：178 筆 `review` 註記已全數複核完畢並寫入 `review_done`，剩餘 `review` 為 **0 筆**；未合併至網站 `main`、未 push、未部署、未執行 `sync_all.py`。

> [!IMPORTANT]
> **硬碟空間提醒**：本機 `/System/Volumes/Data` 可用空間僅剩 **6.7 GiB**（低於規格上限門檻 10 GB），依規格第 71 行「硬碟可用空間 < 10 GB 時不跑完整建置，先回報」，本批僅執行 `node scripts/table-merge-accept.mjs --all --no-build` 與單元測試 `node --test scripts/lib/table-merge.test.mjs`，**尚未執行完整知識庫建置與 `next build`**。

---

## 一、總表

依 playbook 第七節科目順序完成 11 科（共 178 筆：`merged` 127、`rejected` 49、`keep` 2），每科皆於分章與網站 repo 各建一筆 commit：

| 順序 | 科目 | 總筆數 | 維持 | 改表 | 改方向 | 交使用者 | 分章 commit | 網站 commit |
|---:|---|---:|---:|---:|---:|---:|---|---|
| 1 | `04_微免` | 9 | 4 | 5 | 0 | 0 | `fe0c10c` | `b24a2bc0` |
| 2 | `10_精神` | 5 | 2 | 3 | 0 | 0 | `9110af0` | `4636354d` |
| 3 | `08_產科` | 11 | 3 | 8 | 0 | 0 | `0b3c41a` | `000d12a5` |
| 4 | `02_病理` | 7 | 4 | 3 | 0 | 0 | `c917589` | `7c962010` |
| 5 | `03_藥理` | 8 | 1 | 7 | 0 | 0 | `0a86dac` | `61376341` |
| 6 | `11_社區` | 11 | 4 | 7 | 0 | 0 | `2264ed0` | `4dbd6547` |
| 7 | `05_基護` | 16 | 5 | 11 | 0 | 0 | `93346be` | `bfdbda56` |
| 8 | `07_內外` | 22 | 15 | 7 | 0 | 0 | `e4abb06` | `c14cad9d` |
| 9 | `09_兒科` | 26 | 11 | 15 | 0 | 0 | `f94754c` | `2969697e` |
| 10 | `01_生解` | 24 | 16 | 8 | 0 | 0 | `703b1a6` | `8a236802` |
| 11 | `00_共用` | 39 | 26 | 13 | 0 | 0 | `b85a6a3` | `9ca12897` |
| **合計** | **11 科** | **178** | **91** | **87** | **0** | **0** | **11 commits** | **11 commits**（另含本回報 commit） |

---

## 二、改表清單（共 87 張）

> 說明：`merged` 表皆依 playbook 4.3 修改主檔（知識頁 Markdown）後執行 `node scripts/table-merge.mjs apply <pdf_id> --write` 同步回分章 JSON；`rejected`／`keep` 表則直接修改分章 PDF JSON。

### 1. `04_微免`（5 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_measles_vs_rubella` | rejected | 並列德國麻疹病毒舊稱披膜病毒科與現行馬托納病毒科（Matonaviridae） | ICTV 現行病毒分類 |
| `tbl_micro_pertussis_stages` | merged (kb) | 修正恢復期傳染力起算點為「通常已無傳染性（未治療者自陣發性咳嗽起約 3 週後無傳染力）」 | 疾管署／US CDC 百日咳指引 |
| `tbl_parasite_foodborne_helminths` | rejected | 修正廣東住血線蟲腦膜炎首選藥物為以支持療法及類固醇為主，註明驅蟲藥（Albendazole）角色具爭議 | 疾管署／US CDC |
| `tbl_vaccines_classification_and_contraindications` | rejected | 活性減毒疫苗欄區分嚴重免疫低下與無症狀 HIV（卡介苗一律禁用），載明 11 個月間隔適用高劑量 IVIG 後之 MMR／水痘 | 疾管署、`106-2_OP_058`、`109-1_OP_064` |
| `tbl_virology_oncogenic_viruses` | merged (kb) | 保留 HBV 嵌入宿主基因致細胞永生化考點，並補「亦經慢性發炎與肝硬化致癌」 | `115-2_BM_050`、同篇知識頁 |

### 2. `10_精神`（3 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_psy_eating_disorders_comparison` | rejected | 修正成人極重度 BMI < 15（兒童青少年依 BMI 百分位），並區分門診每週增重 0.5–1 kg、住院可達 1.5 kg | DSM-5、飲食障礙知識頁（臺北聯醫營養部） |
| `tbl_psy_restraint_isolation` | merged (kb) | 補回每 15 分鐘探視與每 2 小時評估鬆解翻身考點，並保留「依醫囑及機構規範」但書 | `115-1_PC_010`、`113-1_PC_025`、`112-1_PC_035` |
| `tbl_psy_substance_intoxication_withdrawal` | rejected | 將酒精戒斷初期時間窗修為「停酒後 6–36 小時（最早 6–8 小時）」，對齊震顫性譫妄 48–96 小時 | 酒精使用障礙知識頁（長庚急診指引） |

### 3. `08_產科`（8 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_OB04_blood_changes` | merged (kb) | 凝血因子上升列表補回第 IX 因子（VII、VIII、IX、X） | `115-1_OP_002`、Williams Obstetrics |
| `tbl_OB10_tocolytics_magnesium` | rejected | 修正硫酸鎂機轉加入鈣離子拮抗，釐清用途以子癇前症防痙攣及 < 32 週神經保護為主、傳統安胎效果有限 | 產科藥物知識頁、ACOG |
| `tbl_obs_ch01_care_models` | merged (kb) | 補回母嬰親善不常規提供安撫／人工奶嘴考點，並加註 WHO 2018 改為衛教其使用與風險 | `115-1_OP_001`、`109-1_OP_001`、`108-2_OP_001`、`108-1_OP_002`、WHO 2018 |
| `tbl_obs_prenatal_chromosomal_tests` | rejected | 修正 CVS 週數為 10–13 週（國考常見 10–12 週）、流產風險約 0.2%，第一孕期偵測率對齊約 80–87%、高風險切點 ≥ 1/270 | 產前檢查知識頁、ACOG／國健署 |
| `tbl_OP_gestational_weight_gain` | merged (kb) | 補齊雙胞胎過重（14–23 公斤）與肥胖（11–19 公斤）建議總增重（過輕 IOM 無建議） | IOM 2009 雙胞胎暫行指引 |
| `tbl_OP07_deceleration_comparison` | merged (kb) | 移除晚期減速無指引依據之「30 分鐘內」，改為「持續或合併變異消失且無法改善 → 儘快娩出」 | ACOG 胎心音三級分類、同篇知識頁 |
| `tbl_postpartum_hemorrhage_diff` | merged (kb) | 晚期產後出血時間並列 ACOG 2017（24 小時至 12 週）與傳統／WHO 課本（至 6 週） | ACOG 2017、WHO／產科教科書 |
| `tbl_postpartum_rubin_phases` | merged (kb) | 放手期時間修為「約產後 10 天至 2 週以後」，與緊執期（至第 10 天）無縫銜接 | `112-1_OP_027`、產科教科書 |

### 4. `02_病理`（3 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_patho_anemia_classification` | rejected | 移除再生不良性貧血誤列之 HbF 升高鑑別指標（改列全血球減少、網狀紅血球下降、骨髓脂肪取代），並修正「庫欣氏」筆誤為「庫利氏」 | Robbins 病理學、貧血知識頁 |
| `tbl_patho_mi_timeline` | merged (kb) | 將心肌梗塞肉芽組織期由 7–10 天修為 7–14 天（1–2 週）以銜接 2–8 週疤痕期 | Robbins 病理學、`113-3_BM_025` |
| `tbl_patho_neurodegenerative_diseases` | keep | 補充 ALS 約 10–15% 合併額顳葉失智症之例外，避免絕對化敘述 | Robbins 病理學／UpToDate |

### 5. `03_藥理`（7 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_analgesia_gout_drugs` | rejected | 修正秋水仙素懷孕敘述及 allopurinol 急性期啟動之條件但書 | 痛風用藥知識頁、ACR 2020、`114-3_BM_035`、`106-2_MS_019` |
| `tbl_analgesia_spinal_vs_epidural` | merged (kb) | 於脊髓麻醉後頭痛列補回平躺 6–8 小時考點與處置，並加註 Cochrane 2016 常規臥床未必預防頭痛之實證 | `112-3_OP_012`、`111-1_OP_012`、`111-1_OP_024`、`105-2_OP_020`、Cochrane 2016 |
| `tbl_CNS_Antiepileptic_Drugs` | rejected | 欄頭標註「（谷值參考）」並註記 phenytoin 參考範圍為總濃度 | 抗癲癇藥物知識頁 |
| `tbl_cv_digoxin_nursing` | rejected | 小兒暫停標準細分幼兒（< 80）與嬰兒（< 90–100）並加註「實際依醫囑」 | 毛地黃知識頁 |
| `tbl_endo_antithyroid_drugs` | merged (kb) | 於 PTU 格補註國考懷孕／哺乳期首選答案，並列 ATA 2016 哺乳期兩藥低劑量皆可用 | `106-2_makeup_BM_062`、ATA 2016、同篇知識頁 |
| `tbl_respiratory_asthma_drugs_classification` | rejected | 於 SABA／LABA 補註 GINA Track 1 不建議單用 SABA、低劑量 ICS-formoterol 可兼作控制與緩解 | 氣喘用藥知識頁、GINA 指引 |
| `tbl_tox_common_antidotes` | rejected | 修正巴拉刈給氧例外與腎排泄，並載明強酸鹼嚴禁洗胃／活性碳／大量稀釋 | 中毒與解毒劑知識頁、`115-2_MS_048`、`107-1_MS_073`、`106-1_MS_076` |

### 6. `11_社區`（7 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_comm_notifiable_diseases` | merged (kb) | 第四類李斯特菌症補註「（72 小時）」使 24 小時／72 小時／1 週／1 個月完整對應 | 衛福部疾管署法定傳染病分類公告 |
| `tbl_community_elderly_welfare_institutions` | rejected | 更正失智照顧型護理人員配置為每 20 人至少 1 人（原誤植 15 床），並補明各類機構主管法規與安養／養護規定 | 《老人福利機構設立標準》第 11、15、19、24 條、《護理機構分類設置標準》附表二 |
| `tbl_fitness_components` | keep | 載明國小男女皆 800 公尺、國高中職女 800／男 1,600 公尺，並補註新版仰臥捲腹 | 教育部體育署體適能檢測規範 |
| `tbl_mch_bfhi_criteria` | merged (kb) | 於不給安撫／人工奶嘴列加註「國考與我國認證基準，WHO 2018 改為衛教其使用與風險」 | `115-1_OP_001`、WHO 2018、對齊產科表 |
| `tbl_mch_cancer_screening` | rejected | 並列 114 年公費癌症篩檢新制（子抹 25–29 歲每 3 年／30 歲以上每年、乳攝 40–74 歲每 2 年）與歷屆考題舊制 | 衛福部國健署 114 年擴大癌症篩檢政策 |
| `tbl_school_env_vision_standards` | rejected | 更正教室桌面照度為 ≧ 500 Lux、黑板照度為 ≧ 750 Lux，並標註舊考題 350／500 Lux | 教育部現行設備基準、`115-1_PC_045` |
| `tbl_school_health_law_classification` | rejected | 補齊條文來源，增列成年學生通知家長須本人同意，移除第 23-1 條無明文之公辦公營限縮 | 《學校衛生法》第 7、11、12、23-1 條、《學生健康檢查實施辦法》第 6 條 |

### 7. `05_基護`（11 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_activity_pressure_injury_sites` | merged (kb) | 俯臥列補「腸骨前上棘」，輪椅列保留兩膝內側並補「膝膕處」 | `111-1_FA_046`、`106-2_FA_048` |
| `tbl_comfort_clinical_positions` | rejected | 去枕平躺列註明腰椎穿刺後平躺 6–8 小時為國考傳統說法、Cochrane 實證顯示常規臥床未必預防頭痛 | 臥位與麻醉知識頁、Cochrane 2016 |
| `tbl_comfort_oral_care_solutions` | merged (kb) | 水性優碘與 0.1–0.2% chlorhexidine 補明限黏膜／口腔專用劑型（非皮膚消毒液）並依醫囑與院內規範使用 | 口腔護理知識頁、臨床用藥安全 |
| `tbl_elimination_enema_types` | rejected | 灌洗筒高度改為 45–60 cm（台灣課本；美版 30–45 cm）並對齊溫度區間（41–43 ℃／37.8–41 ℃） | 腸道排泄知識頁、`106-1_FA_035` |
| `tbl_fa18_special_specimen_handling` | rejected | 補註血培換針頭為舊題答案（現行臨床不換針防針扎），ABG 冰浴為國考／玻璃空針原則（塑膠空針 30 分鐘內依院規可室溫送檢） | 微生物培養知識頁、`111-2_FA_051`、`105-1_FA_054` |
| `tbl_fa18_urine_collection_comparison` | rejected | U/C 補註冷藏一般不超過 24 小時，24 小時尿液改為依檢驗科規範冷藏或預置指定防腐劑 | 尿液檢查知識頁 |
| `tbl_fluid_local_complications` | merged (kb) | 靜脈炎列補註「（部分考題與後期亦見溫敷，依院內規範）」 | `110-1_MS_029`、靜脈輸液知識頁 |
| `tbl_med_injection_routes_comparison` | merged (kb) | IM 回抽格補註「（疫苗現行指引不需回抽）」 | US CDC／ACIP 預防接種指引 |
| `tbl_nur_rec_retention_period` | merged (kb) | 一般成年人列補註「（含電子病歷及死亡病人）」，確認永久保存僅限人體試驗 | 《醫療法》第 70 條、`112-2_FA_011` |
| `tbl_nutri_liquid_diets` | rejected | 移除吞嚥障礙直接適用稀全流質之高風險敘述，改註吞嚥障礙須經個別吞嚥與質地評估 | 營養評估與治療飲食知識頁 |
| `tbl_vitals_heat_illnesses` | merged (kb) | 中暑皮膚列細分為「古典中暑常無汗；運動型中暑仍可能大量出汗」 | 臨床熱急症定義、`106-1_FA_040` |

### 8. `07_內外`（7 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_emer_heat_illness` | rejected | 修正熱中暑體溫為 > 40 ℃（常達 40.5 ℃ 以上），皮膚細分古典中暑常無汗、運動型仍可能大量出汗 | 體溫知識頁、臨床熱急症定義 |
| `tbl_endo_dka_vs_hhs_vs_hypoglycemia` | rejected | 更新 DKA 血糖（≥ 200／舊版 > 250）、HCO₃⁻（< 18／舊版 < 15）、HHS 滲透壓（有效 > 300／總 > 320）及依血鉀補鉀再給 RI 原則 | 糖尿病知識頁、ADA 2024 共識 |
| `tbl_extravasation_management` | rejected | 補註敷法與解毒劑依藥品及院內規範，並釐清 Dexrazoxane 係 6 小時內靜脈輸注（非皮下注射） | 抗腫瘤藥物知識頁 |
| `tbl_neuro_bladder_types` | merged (kb) | 保留誘尿與 Credé 手法考點，並補上使用前須評估無括約肌痙攣、高膀胱壓或輸尿管逆流之安全前提 | `113-1_FA_019`、`109-2_FA_033`、`112-3_MS_001`、泌尿指引 |
| `tbl_repro_breast_cancer_hormone_therapy` | merged (kb) | 芳香環酶抑制劑對象修為「停經後婦女（停經前不可單用，須合併卵巢功能抑制才可用）」 | NCCN／ASCO 乳癌指引、`113-2_MS_033` |
| `tbl_repro_prostate_cancer_vs_bph` | rejected | 修正 PSA 欄位語氣，註明 PSA 非癌症專一性、BPH／發炎亦可能升高且早期前列腺癌可能正常，須搭配 DRE／切片鑑別 | 泌尿道疾病知識頁、臨床指引 |
| `tbl_skin_burn_phases_pathophysiology` | merged (kb) | 修正急救期（休克期）為 24–48 小時（部分教材至 48–72 小時），急性期（利尿期）為約 48–72 小時起 | `111-2_MS_047`、`109-1_MS_041`、`107-2_MS_048` |

### 9. `09_兒科`（15 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_ped_cpr_comparison` | rejected | 嬰兒按壓更新為單手掌根／雙拇指環抱（註記雙指不再建議），兒童哽塞更新為 5 背擊＋5 腹戳交替（並註國考多答哈姆立克） | 心肺復甦術知識頁、2025 AHA 指引 |
| `tbl_ped_newborn_metabolic_disorders` | merged (kb) | 修正半乳糖血症飲食為「黃豆配方或無半乳糖／無乳糖特殊配方」（避免一般牛乳製無乳糖配方仍含微量半乳糖） | 兒科內分泌與代謝知識頁 |
| `tbl_ped_poisoning_management` | rejected | 修正鐵劑「早期可催吐／洗胃」為現代指引不建議自行催吐或常規洗胃（大量誤食採全腸灌洗），腐蝕物補嚴禁洗胃及不常規自行給水但書 | 兒童事故傷害知識頁、AAP／AACT 指引 |
| `tbl_ped_psych_anorexia_nervosa` | rejected | 增重目標區分門診（每週約 0.5–1 公斤）與住院（可達 1.5 公斤）並註明依個別醫療計畫 | 飲食障礙知識頁 |
| `tbl_ped_tonsillectomy_postop` | merged (kb) | 飲食列補上避免「紅／棕色飲料（免與出血混淆）」高頻考點 | `113-2_OP_042`、`111-1_OP_062` |
| `tbl_ped_upper_airway_infection` | merged (kb) | 修正會厭炎病原為「b 型流行性感冒嗜血桿菌(Hib)為主（疫苗普及後亦可見其他細菌）」 | 兒科呼吸道感染知識頁 |
| `tbl_peds_ddh_assessment` | merged (kb) | Ortolani 陽性兼列臨床精確描述（股骨頭復位之可觸及頓挫感 clunk，非良性關節喀聲 click）與考題用語「喀嗒聲」 | AAP DDH 指引 |
| `tbl_peds_exanthem_diff` | rejected | 修正德國麻疹病毒分類為馬托納病毒科（Matonaviridae，舊稱 Togavirus） | ICTV 分類、對齊微免表 |
| `tbl_peds_gi_dehydration_grading` | merged (kb) | 表頭加註「體重減少（嬰幼兒）」以明確 < 5%／5–9%／10–15% 切點適用年齡 | Wong 兒科護理學 |
| `tbl_peds_inborn_metabolism` | rejected | 修正 PKU 與 HCU 過時的「禁餵母乳」說法，改為在血中濃度監測下可搭配限量母乳 | ACMG／兒科代謝指引 |
| `tbl_peds_kawasaki_vs_rheumatic` | merged (kb) | 川崎氏症特徵補註「（不完全型條件可較少）」 | AHA 川崎氏症指引 |
| `tbl_peds_medication_administration` | rejected | 修正背臀肌禁用年齡為 3 歲以下（且國外指引兒童一般不建議背臀肌），眼藥水膏間隔補註「（依藥品仿單）」 | 注射技術知識頁 |
| `tbl_peds_neonatal_jaundice` | rejected | 換血標準改為依妊娠週數、生後小時數及危險因子對照閾值，並保留傳統足月兒考點 > 20–25 mg/dL | 新生兒疾病知識頁、AAP 2022 黃疸指引 |
| `tbl_peds_neuro_csf_comparison` | merged (kb) | 正常 CSF 白血球及蛋白質欄補註「（新生兒較高）」 | 兒科／神經感染臨床參考值 |
| `tbl_peds_vaccine_immunodeficiency` | rejected | 區分嚴重免疫低下與無症狀 HIV（BCG／OPV 一律禁用，MMR／水痘依 CD4 評估），明確類固醇 ≥ 14 天停藥 28 天及化療依專科評估 | 預防接種知識頁（疾管署 112.09 版） |

### 10. `01_生解`（8 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_renal_tubule_segments` | merged (kb) | 集尿管主要分泌欄明確區分「K⁺（主細胞）、H⁺（間質細胞）」 | 腎臟生理學、同篇知識頁 |
| `tbl_repro_gametogenesis_meiosis` | rejected | 修正精原細胞誤與卵原細胞並寫於胎兒期增生之誤（改為男性青春期起終生有絲分裂、女性胎兒期增生），極體數修為 2–3 個（第一極體常退化不再分裂） | 生殖系統生理學、`105-2_OP_007` |
| `tbl_resp_airway_zones` | rejected | 區分肺泡管壁緣具少量單層立方上皮，而肺泡囊與肺泡由第一、二型肺泡細胞構成 | 呼吸系統組織學 |
| `tbl_生解_腹主動脈分支供血` | rejected | 為腹腔動脈幹（T12）、上腸繫膜動脈（L1）、下腸繫膜動脈（L3）發出高度加註「約」反映解剖變異 | 大體解剖學 |
| `tbl_生解_血球特性對比` | rejected | 移除紅血球「壽命最長」之誤（記憶淋巴球可存活數年），加註參考值依性別與檢驗室差異及淋巴球壽命範圍 | 血液生理學 |
| `tbl_生解Ch04_red_vs_white_muscle` | merged (kb) | 快肌代謝欄補註「無氧糖解為主（第 IIa 型具部分有氧能力）」 | 肌肉生理學、`111-2_BM_011`、`105-2_BM_018` |
| `tbl_生解Ch05_motor_neuron_and_posture` | rejected | 標明去皮質／去大腦強直為常見病灶定位（非單一對應），且 GCS 依實際最佳運動反應計分（M3／M2） | 神經解剖與 GCS 評估規範 |
| `tbl_生解Ch05_neurotransmitters_and_diseases` | rejected | 將思覺失調症、憂鬱症與焦慮症相關之多巴胺、單胺與 GABA 機轉改以「假說／傳導活性相對異常（非單一因果）」呈現 | 現代精神藥理學／DSM-5-TR |

### 11. `00_共用`（13 張）

| PDF 表 ID | 狀態 | 改了什麼 | 依據 |
|---|---|---|---|
| `tbl_admin_medical_waste_management` | merged (kb) | 補回感染性廢棄物現行法定貯存期限（5℃ 以上 ≤ 1 日、0–5℃ ≤ 7 日、0℃ 以下 ≤ 30 日）及廢尖銳器具滅菌後粉碎／熱處理 | 《事業廢棄物貯存清除處理方法及設施標準》、《醫療廢棄物知識頁》、`113-1_PC_038`、`114-1_FA_003` |
| `tbl_blood_heparin_vs_warfarin` | rejected | 依適應症補註 Warfarin 急性期肝素過渡、機械瓣膜 INR 目標值差異、嚴重出血優先 4F-PCC 逆轉、飲食維生素 K 採穩定攝取與孕期極少數專科例外 | 抗凝血劑知識頁、ACCP／AHA 抗凝血指引 |
| `tbl_elimination_urinary_incontinence` | merged (kb) | 滿溢性尿失禁處置欄補註「依殘尿量與病因評估」間歇性導尿 | 泌尿道疾病知識頁 |
| `tbl_glaucoma_drugs` | merged (kb) | 補列散瞳／抗膽鹼藥（非治療用）一列，明確區分閉角型禁用且非廣角型治療藥 | `115-2_BM_032`、`114-2_BM_032`、膽鹼藥物知識頁 |
| `tbl_immunology_hypersensitivity_types` | merged (kb) | 「例子」列標改為「代表例子（部分疾病涉多型機轉）」 | 過敏反應知識頁 |
| `tbl_med_pediatric_dose_rules` | merged (kb) | 補註四種公式多屬歷屆考點、臨床實際依藥品與兒童處方指引 | 給藥原則知識頁 |
| `tbl_mg_vs_cholinergic_crisis` | merged (kb) | Tensilon test 列標明「（歷屆考點；現行臨床少用，優先穩住呼吸道）」 | 膽鹼藥物知識頁、`107-1_MS_008` |
| `tbl_micro_syphilis_stages` | merged (kb) | 潛伏期補註疾管署 1 年標準（部分國際指引 2 年），三期補註神經梅毒於任何分期皆可能發生 | 衛福部疾管署／台灣 2025 梅毒指引、WHO |
| `tbl_patho_intracranial_hemorrhage` | rejected | 區分外傷性（整體最常見）與動脈瘤性 SAH、補註非顯影 CT 優先及依血腫與神經狀態決定手術 | 腦解剖知識頁、神經外科急診指引 |
| `tbl_peds_ballard_score_comparison` | rejected | 修正手臂反彈早產兒「>180°」不合理數值為「接近 180°」、修順圍巾徵象描述，並新增「判讀原則」列強調須合看 12 項總分 | 新生兒評估知識頁、New Ballard Score |
| `tbl_psy_eps_nms` | rejected | 修正 `torticolis` 拼字，依病況與醫囑調整靜坐不能與類巴金森減換藥順序、明確對比 TD 漸進調整與 NMS 立即停藥之急症差異 | 抗精神病藥物知識頁 |
| `tbl_renal_urinary_calculi` | merged (kb) | 草酸鈣列明載「飲食維持正常適量鈣、避免過量鈣補充劑」及 KUB／CT 顯影差異 | AUA／EAU 尿路結石指引、泌尿道疾病知識頁 |
| `tbl_vital_statistics_infant_maternal` | rejected | 釐清孕產婦死亡率排除意外／偶發死因及晚期孕產婦死亡定義，並列國內國考滿 28 週與 WHO 滿 22 週之周產期統計口徑 | 生命統計知識頁、WHO／衛福部定義 |

---

## 三、交使用者清單（0 筆）

本批 178 筆皆完成判定（維持 91、改表 87），**無須交使用者決定之項目（0 筆，低於上限 ≤ 15 筆）**。凡遇國考傳統考法與現行國際指引／法規不同者（如脊髓麻醉平躺 6–8 小時 vs Cochrane 2016、母嬰親善安撫奶嘴 vs WHO 2018、哺乳期 PTU vs ATA 2016、114 年癌症篩檢年齡、2025 AHA 嬰兒 CPR 與兒童哽塞、Tensilon test 等），均於表內採「並列國考考點與現行實證／新制」處理，兼顧作答拿分與臨床安全，未影響考選部官方答案判讀。

---

## 四、詳解或題目修正紀錄變動

本批未修改任何題目答案、詳解（未執行 `database/scripts/02_apply_sol.py`），亦未異動 `analysis/題目修正紀錄.md`。

---

## 五、完整驗收輸出與 △ 摘要

### 1. 各項檢查結果

| 檢查項目 | 結果 | 說明 |
|---|---|---|
| `merge-ledger.json` 覆核清零 | 通過 | 178 筆皆具 `review_done`，剩餘 `review` 為 **0 筆** |
| `node --test scripts/lib/table-merge.test.mjs` | 通過（7/7） | 全部單元測試通過 |
| `python3 scripts/normalize-punctuation.py` | 通過 | dry-run 0 檔、0 行變動；括號內套括號 0 筆 |
| `python3 scripts/source-scan.py` | 通過 | 404 篇無重疊（本機無 UpToDate 匯出檔，執行後已還原 `docs/uptodate-scan.md`） |
| `node scripts/table-merge-accept.mjs --all --no-build` | 2 筆版面 △、1 筆既有 `check` ✗ | 詳見下方說明 |
| 完整知識庫建置／`next build` | **依規格略過** | 可用硬碟空間僅 **6.7 GiB（< 10 GB）**，需清理空間後由驗收端補跑 |

### 2. 驗收 △ 摘要（共 2 筆，均為既有版面提醒，0 筆 `review` 提醒）

1. `△ 01_生解/tbl_electrolyte_imbalances`：6 欄（7 列），沿用知識頁既有電解質總覽結構，重出 PDF 時需抽看版面是否過擠。
2. `△ 10_精神/tbl_psy_defense_mechanisms`：21 列（非本批 178 筆 review 對象，為既有防衛機轉總表），PDF 可能跨頁。

**另記（本批複核範圍內其餘超過 5 欄之 `rejected` 既有表）**：
- `00_共用/tbl_patho_intracranial_hemorrhage`：3 列 × 6 欄（`rejected`，維持原 6 欄架構，已精簡內容）
- `00_共用/tbl_vital_statistics_infant_maternal`：8 列 × 6 欄（`rejected`，維持原 6 欄架構）
- `07_內外/tbl_emer_heat_illness`：3 列 × 6 欄（`rejected`，維持原 6 欄架構）
- `09_兒科/tbl_peds_exanthem_diff`：5 列 × 6 欄（`rejected`，維持原 6 欄架構）

### 3. 關於 `table-merge check` 既有 100 筆不一致之說明

- `table-merge-accept.mjs --all --no-build` 回報 `✗ check：100 個問題`，經查皆為 **2026-12-06 分章 repo（commits `62da750`..`f660939`）執行 `normalize_bank_punct.py` 將 PDF JSON 中純英文括號轉為全形 `（）`** 所遺留的既有差異，與本批（批次 29）無關。
- 開工前該差異為 **114 筆**；本批修改主檔並執行 `apply --write` 同步後已自然降至 **100 筆**，本批修改之全部 `merged` 表皆與知識頁完全同步、**零新增不一致**。
- 因修復其餘未修改表需批次重跑 `apply --write` 或調整 `normalizeCell` 比對規則，屬本批規格範圍外，留待 Opus 驗收後統一決定處理方式。
