# 進行中清單（12-14 起）

> 唯一的「進行中」清單：做完打勾、在後面寫 commit 或部署版本。**全部打勾的節，下次整理時搬到 `docs/archive/`**，不要在這裡累積歷史
> 12-14 整理：已完成的 12-13 分工、Neon 三條合併、Duet UT-0～2、筆記第一～三階段已完成包、F-3c 等 UI 一致性全部封存在 [checklist-2026-12-14](../archive/docs-2026-12/checklist-2026-12-14.md)；更早的在 [checklist-2026-12-10](../archive/docs-2026-12/checklist-2026-12-10.md)
> 順序與時程看 [launch-plan](../launch-plan.md) 第二節；提示詞在 [交辦提示詞](交辦提示詞.md)

## 一、發布前檢測與走查（使用者 12-13：功能做完交 Astra 檢測，走查交 Neon）

| 項目 | 誰 | effort | 規格 | 狀態 |
|---|---|---|---|---|
| 發布前深度檢測 1A 程式、資料流與安全（只記錄） | Codex Astra | high | 交辦提示詞 1A | ⬜ 現在可開 |
| 發布前深度檢測 1B UX 與互動流程（只記錄） | Codex Astra | high | 交辦提示詞 1B | ⬜ 現在可開 |
| 發布前深度檢測 1C UI、RWD、深色模式與效能（只記錄） | Codex Astra | medium／high | 交辦提示詞 1C | ⬜ 現在可開 |
| 1A～1C 修正 | 待派 | — | 依三份報告 | ⬜ |
| E-3 操作走查（見第四節） | Neon | medium | external-review 第三節＋本檔第四節 | ⬜ 等 1A～1C 修完、凍結前最後部署 |

**給製作者**：狀態行寫在上表「狀態」欄或表下，不打勾

## 二、C-2 收尾（A）

- [ ] 1. C-2 抽查（12-15 週二 Opus 複核）：[c2-收尾報告](../知識庫/c2-收尾報告.md) 第四節 64 條（⚠️ 二核修正、原信心中、⭐ 優先抽查）
- [ ] 2. 開 server 補跑 `node scripts/check-links.mjs`（C-2 合併後一直沒跑；之後的部署都沒補）

## 三、發布前檢查（launch-plan 第三節，先指定負責人）

- [ ] 1. Supabase Auth Redirect URL 含 `https://quiz.rnhighpass.com/**`、workers.dev、預覽網址（A 或使用者到後台看）
- [ ] 2. 隱私頁與實際收集資料一致：含 D1 筆記、AI 金鑰只存瀏覽器（可併入 1A 檢查）
- [ ] 3. R2 每日備份有前一天的檔
- [ ] 4. 手機實機 iOS Safari、Android Chrome 各走一次（使用者自己測）

## 四、E-3 操作走查（合併 E-1）

- 內容 = E-1（external-review 第三節 B、C，含全新帳號）＋操作路線：作答→詳解→表格／知識頁→返回、疾病頁、返回連按 5 次、iPad 1024 寬、手機 390
- 誰：Neon medium（有瀏覽器、可讓使用者手動登入全新帳號）；Duet 4 輪已走過的流程不必重走，回歸 UT-0～2 修過的項目與筆記整合

## 五、個人筆記、AI 問答與螢光筆（總規劃 [notes-roadmap-v2](notes-roadmap-v2.md)）

> 2026-12-13 使用者定案：正式發布目標 2027/1/1，保留 12/20 功能凍結（凍結後新需求由 A 另行確認安排）。個人筆記盡量發布前開放，題目 AI 維持發布時開放規劃，知識庫／表格 AI 與螢光筆提前於 DEV 製作驗收

### 驗收（第一～三階段都已部署 DEV）
- [ ] `L-2`：登入、權限、使用者真實金鑰實測、CSP Console 0 違規 → `CSP_ENFORCE = true`、公開前總驗收（A＋使用者簽核；紀錄表在工作區根目錄 `U2a實測紀錄-2026-12-13.md`）
- [ ] 第二階段（[notes-phase-2](notes-phase-2.md)，知識庫與表格筆記）使用者驗收 → 決定發布時是否開 `kb`、`table`
- [ ] 第三階段（[notes-phase-3](notes-phase-3.md)，自由筆記、置頂、四色、AI 轉存、空間管理）使用者驗收 → 決定是否開 `free`

### 第四階段：知識庫螢光筆（[notes-phase-4](notes-phase-4.md)，提前 DEV 實測、不急公開；`0003_highlights.sql` 已於 12-13 核准）
- [ ] `K3-b0`：定位設計與文章修改測試（必 A 審）
- [ ] `K3-b1`：知識庫正文選字與四色螢光原型
- [ ] `K3-b2`：永久儲存、跨裝置同步、共用 1 MiB 額度（必 A 審）
- [ ] `K3-b3`：清除、復原、隱藏與 orphan 安全清單
- [ ] `K3-b4`：選字加入筆記
- [ ] `K3-b5`：螢光集中管理（發布後評估）

### 第五階段：知識庫與表格 AI（[notes-phase-5](notes-phase-5.md)，提前 DEV 製作驗收、可延後公開）
- [ ] `U2-c0`：專用提示詞與醫學面審查（必 Neon high 審查＋A 審）
- [ ] `U2-c1`：知識段落 AI
- [ ] `U2-c2`：整張表格 AI
- [ ] `U2-c3`：選取知識原文 AI
- [ ] `U2-c4`：共用回答管理與儲存（必 A 審）

已定案的設計（功能關閉時的資料規則、0002／0003 核准、知識庫筆記入口、AI 部分儲存、18 歲門檻）見封存檔第五節與 [notes-roadmap-v2](notes-roadmap-v2.md) 第九節

## 六、待排小項

- [ ] D-4 後台改題同時存會互蓋（讀後整份寫回）、修改紀錄與待套用修改不在同一交易；只有站長一人，低優先

## 七、外部 AI 靜態審查修正清單（12-14，共 13 項已分級）

### 1. 直接修（真實 Bug／效能／隱私，無爭議）
- [ ] **P0-1**：10 題掃描附圖題（`option_a`～`d` 空但有 `images`）在練習模式／瀏覽頁無法作答 → `QuestionCard` 補純字母 `(A)`～`(D)`、`ChapterQuizRunner` 放寬快捷鍵條件
- [ ] **P0-3**：列印元件 `PrintQuestion.tsx` 遺漏 `question.images` → 補印題幹附圖與純字母選項
- [ ] **P1-1**：計時器每秒觸發整個作答頁 Re-render＋`ChapterQuizRunner` keydown listener 每秒重綁 → 拆獨立 `<ElapsedClock />`／`<CountdownClock />`、補 ref／依賴陣列、`sheetCells` 加 `useMemo`
- [ ] **P1-5（前半）**：靜態題庫 JSON 外洩 17 筆本機路徑 `storage_path: "/Users/jimmy/..."` → 匯出腳本剔除未使用的 `storage_path` 並重跑靜態匯出
- [ ] **P1-6**：模擬考掃描圖題誤顯示「選項尚未建檔，請先略過」＋倒數雙重 `aria-live` 衝突 → 排除有圖題目、`<header>` 倒數加 `aria-hidden="true"`
- [ ] **P1-3**：題目附圖封裝 `<ExamImage />` 補 `onError` 破圖降級提示與 `loading="lazy"`
- [ ] **P1-4**：補上 `src/app/(exam)/mock-exam/error.tsx` 與 `src/app/(print)/error.tsx` 獨立 Error Boundary
- [ ] **P2-1／P2-2／P2-3／P2-4（前半）**：無詳解空狀態提示、`ArticleRenderer` `JSON.parse(labels)` 加 `try/catch`、`AnswerSheet` 未答格補 `aria-label` 與 `—`、清理 5 份未引用舊檔 `src/data/mock-exam/114-3_*.json`

### 2. 待使用者拍板（設計／成本取捨）
- [ ] **P0-2**：模擬考交卷前 `answer` 隨 RSC Payload 傳到前端（是否為練習站刻意維持純靜態 0 請求，或主站改交卷才向伺服器取答案）
- [ ] **P1-2**：練習模式 vs 模擬考對「送分題／未答題」的正確率口徑（是否維持各自合理規則，僅在練習結果頁有未答題時並列「已答正確率」與「全卷作答率」）

### 3. 已涵蓋／想太多（不另修）
- `P1-5（後半）` `CSP_ENFORCE = false`：已排在第五節 `L-2`（真金鑰實測 0 違規後開啟）
- `P2-4（後半）` 封測 `X-Robots-Tag: noindex, nofollow`：已列在 `launch-plan.md` 第三節發布當天清單第 3 步移除
