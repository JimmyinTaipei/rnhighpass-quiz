# 個人筆記、AI 問答與螢光筆總規劃（v2）

> 建立：2026-12-13（A 審查與進度負責人）；**2026-12-17 Opus**：U3 題目留言 12-17 公開（第一節）；**2026-12-16 深夜 Opus 更新**：第一～五階段全部公開、發布時程、額度與估算說明（第一節之二）、撞檔風險節移除
> 地位：取代舊版 [personal-notes-plan](personal-notes-plan.md) 的方向與排程；本檔與各階段製作規格為現行唯一依據
> 發布時程（使用者 12-16 定）：**12-25 私下分享**（朋友私訊才給網址）→ **12-31 晚上切換**（noindex、changelog）→ **2027-01-01 公開宣布**；12/20 凍結保留；U3 題目留言 12-17 已公開
> 各階段製作單：[第一階段](../archive/specs-2026-12/notes-phase-1.md)｜[第二階段](../archive/specs-2026-12/notes-phase-2.md)｜[第三階段](../archive/specs-2026-12/notes-phase-3.md)｜[第四階段](notes-phase-4.md)｜[第五階段](../archive/specs-2026-12/notes-phase-5.md)｜[公開權限與準備 L-1](../archive/specs-2026-12/launch-open-notes-ai.md)

---

## 一、現況核對（2026-12-17，線上版本 `9927627d`）

舊文件（`personal-notes-plan.md`、`personal-notes-u1.md`、`notes-u2.md`）與實際程式有落差，以下表為準：

| 項目 | 對外公開 | 開關 | 說明 |
| --- | --- | --- | --- |
| 第一～三階段個人筆記（題目／知識庫／表格／自由筆記、置頂、四色背景、AI 轉存、空間管理） | ✅ `7dcd4065` | `NOTES_PUBLIC`、`NOTES_SCOPE_PUBLIC.question／kb／table／free = true` | `0002_notes_meta.sql` 已套 |
| 題目 AI 問答 | ✅ `decd8b08` | `AI_PUBLIC`、`AI_SCOPE_PUBLIC.question = true`、`CSP_ENFORCE = true` | AI 用量跟帳號走（D1 `0004_ai_usage.sql`，`dc06933b`） |
| 第四階段：知識庫螢光筆（`K3-b0`～`b4`） | ✅ `e5fb4a1e`（12-16） | `NOTES_SCOPE_PUBLIC.highlight = true` | E3-0 重測 26/26 定位正確；`K3-b5` 螢光集中管理發布後評估 |
| 第五階段：知識庫與表格 AI（`U2-c0`～`c4`） | ✅ `1ffdc434`（12-16） | `AI_SCOPE_PUBLIC.kb／table = true` | E3-0 重測 11 次 0 逾時；第 18 節修好公式反引號、母標題問 AI、考選部答案提示後由使用者決定開放 |
| U3 題目留言（U3～U3c） | ✅ `9927627d`（12-17） | `COMMENTS_PUBLIC = true` | 規格 [comments-u3](../archive/specs-2026-12/comments-u3.md)、[u3b](../archive/specs-2026-12/comments-u3b.md)、[u3c](../archive/specs-2026-12/comments-u3c.md)；D1 `0005`～`0008`；E3-15 甲重測 17/17、乙 10/10；**留言不計入筆記 1 MiB 額度** |

### 一之二、每人額度與「還能寫幾則」估算（12-16 核對正式 D1）

- **額度沒有變**：`note_settings.quota_bytes = 1048576`（1 MiB，gzip 壓縮後）、單則上限 `note_max_bytes = 8192`；`note_quota_overrides` 0 筆（沒有人被個別調整）。筆記與螢光共用，trigger 累加到 `note_usage.bytes`
- **估算方式**（`src/lib/notes/quota.ts` 的 `estimate`）：剩餘空間 ÷ 每則平均大小
   1. 筆記少於 10 則：用固定樣本 434 bytes／則（512 字短筆記壓縮後）→ 空帳號約顯示 2,400 則
   2. 10 則以上：改用**自己的平均**（已用 bytes ÷ 則數）
- **為什麼現在估的量多很多**：測試帳號有 113 則多半是很短的測試筆記（E3-13 建的「Astra13-0xx」等），壓縮後平均約 46 bytes／則，所以估出來變成約 2 萬則。額度本身沒變，是平均變小。實際寫長筆記（含 AI 回答，常 1～4 KB）時，估算會跟著往下修
- 估算方式維持現狀（12-16 使用者決定先不改；備案是「平均至少取 434 bytes」，只改 `estimate` 一行）
- 目前正式 D1：2 位使用者有筆記、每人約 5 KB，離 1 MiB 很遠

## 二、使用者最新核心決定（優先於過去規格）

### 1. 發布策略與優先順序
- **發布**：12-25 私下分享 → 12-31 晚切換 → 2027-01-01 公開；第一～五階段與題目留言都已公開（第一節）
- **個人筆記**：盡量在正式發布前完成並開放（依階段驗收，達標即開，不等整套全部做完）。
- **題目 AI**：維持發布時開放規劃，須先完成既有驗收條件（使用者真實金鑰實測、CSP 驗證、未成年與條款確認、隱私頁與教學頁）。
- **知識庫與表格 AI**：可延後對學生公開，但**提前製作並在 DEV 模式由使用者實測驗收**。
- **分階段獨立驗收**：第一至第五階段每完成一階段即可單獨驗收並決定該來源是否公開。
- **每人空間上限**：維持預設 **1 MiB**（gzip 壓縮後），所有筆記與螢光筆共用，**不提高預設容量**。

### 2. 功能範圍摘要
- **題目筆記**：保留現有全部題卡支援範圍與「揭曉後才出現」規則；AI 入口預設收合並與「新增筆記」並列；已儲存的 AI 與一般筆記皆可編輯、刪除（刪除前確認）；已儲存 AI 回答不提供獨立問 AI／追問／重新分析；AI 回答支援複製全文、選取部分文字、編輯後儲存、只儲存選取內容；第三階段補上追加到已有筆記與加入自由筆記。
- **知識庫**：支援整篇文章筆記與個別段落筆記（優先沿用既有段落 ID、收藏與原文定位）；參考後醫題庫操作形式但不照搬，嚴格沿用護理站 UI system；**不要讓每個段落都出現一整排操作按鈕**；段落可問 AI、選取原文可問 AI（整篇文章 AI 暫緩）；提高知識庫螢光筆優先度。
- **表格**：獨立比較表（`/tables/[tableId]`）與知識庫內嵌表格（`ScrollableTable`／`TableReader`／`/tables/knowledge/[tableId]`）皆支援筆記；以**整張表格**為單位，一張表可多則；同一張表在不同入口共用筆記；放大閱讀（`TableReader`）內仍可操作；AI 針對整張表格提問；不做逐列／逐欄／儲存格筆記或部分選取；第一版不做表格螢光筆（知識頁內嵌表格保留未來例外評估）。
- **自由筆記**：標題、科目或不分類、編輯、搜尋、置頂、刪除、匯出、四種背景色；**不提供直接問 AI**，但可接收其他頁面已產生的 AI 回答；暫不做圖片、手寫、多層資料夾與公開分享。
- **螢光筆**：知識庫原文螢光與個人筆記背景色分開處理；四種固定低飽和色（柔和奶黃、薄荷綠、霧藍、淡粉紅），淺／深色模式分開設計並檢查文字對比與自訂字色搭配；**不在考題題幹、選項、原始詳解提供螢光**；知識庫螢光須具備文章修改後重新定位能力，無法確定時保留資料、不誤標到其他句子。

### 3. 明確不做（各階段共同紅線）
- 全站自由 AI 聊天
- 自由筆記直接問 AI
- 統計、弱點 AI 分析
- 已儲存 AI 回答再次問 AI、追問或重新分析
- 模擬考作答中筆記或 AI（模擬考站 `SITE_MODE=mock` 一律不支援）
- 題幹、選項、原始詳解螢光筆
- 自動讀取全部私人筆記提供給 AI
- 提高每人預設 1 MiB 容量

---

## 三、權限與公開控制架構

詳見 [launch-open-notes-ai](../archive/specs-2026-12/launch-open-notes-ai.md)，核心規則如下：

1. **雙總開關＋按來源獨立開關**（建立時全數預設 `false`；12-16 起全部 `true`，見第一節）：
   - `src/lib/notes/config.ts`：保留 `NOTES_PUBLIC = false`，新增 `NOTES_SCOPE_PUBLIC = { question: false, kb: false, table: false, free: false, highlight: false }`。
   - `src/lib/ai/config.ts`：新增 `AI_PUBLIC = false` 與 `AI_SCOPE_PUBLIC = { question: false, kb: false, table: false }`（無 `free`）。
2. **生效規則（伺服器端與前端一致，伺服器端強制驗證）**：
   - `isMockOnly()` 為 true → 全部一律 `false`。
   - 管理員 DEV 模式（`getDevMode() === true`）→ 開放全部已實作來源與 AI，供驗收尚未公開的功能。
   - 一般登入使用者：
     - 筆記／螢光來源 `S`：`NOTES_PUBLIC && NOTES_SCOPE_PUBLIC[S]`
     - AI 來源 `S`：`NOTES_PUBLIC && AI_PUBLIC && NOTES_SCOPE_PUBLIC[S] && AI_SCOPE_PUBLIC[S]`
   - 未登入訪客：不讀寫 D1；僅當該來源已公開時顯示既有登入提示，未公開時完全隱藏入口。
3. **功能關閉時的已存資料權利（2026-12-13 使用者定案）**：
   - 帳號刪除（`deleteMyData`）不受任何開關影響，一律清除該帳號 D1 全部筆記、螢光與用量。
   - 若某來源曾開放（或於 DEV 建立）後關閉：內容頁隱藏入口、伺服器端禁止該來源的新增／修改／AI；使用者在收藏本／設定頁對**已存在**的該來源資料仍保有**唯讀查閱、Markdown 匯出與刪除**權利。

---

## 四、D1 Schema 沿用與 Migration 評估

目前線上與本機 D1（`database/d1-notes/migrations/0001_init.sql`）結構：
- `notes(id, user_id, target_type, target_id, subject, body_gz, body_bytes, ai_generated, created_at, updated_at)`
- `note_usage(user_id, bytes, count, updated_at)`＋三個 trigger 自動維護 `bytes`/`count`
- `note_settings(key, value)`（`quota_bytes=1048576`、`note_max_bytes=8192`）
- `note_quota_overrides(user_id, quota_bytes)`

### 各階段 Schema 需求評估（嚴格遵守：非必要不改 schema；需改動者先列規劃交使用者拍板）

| 階段 | 是否改 Schema | 做法與說明 |
| --- | --- | --- |
| 第一階段（題目筆記優化與公開準備） | **否（沿用 `0001`）** | 完全沿用現有四張表與 trigger |
| 第二階段（知識庫與表格筆記） | **否（沿用 `0001`）** | `target_type` 已預留 `'kb'`、`'table'`。`kb` 的 `target_id` 用 `<slug>`（整篇）或 `<slug>#<sectionId>`（段落）；`table` 用 `tablePairKey(id)` 正規化（已合併對統一用 `kb-...`，純 PDF 表用 `tbl_...`） |
| 第三階段（自由筆記、置頂、四色背景） | **新增 `0002_notes_meta.sql`（12-13 已核准）** | `ALTER TABLE notes ADD COLUMN title TEXT; ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0; ADD COLUMN bg_color TEXT;`（詳見 [notes-phase-3](../archive/specs-2026-12/notes-phase-3.md)）。舊資料自動相容（`NULL`/`0`），每列多約 10–30 bytes，3,000 人 × 300 則僅增約 15–25 MB。回復方式：程式忽略新欄位即可，無須刪表 |
| 第四階段（知識庫螢光筆） | **新增 `0003_highlights.sql`（12-13 已核准）** | 新增 `highlights` 表存定位結構（`slug`, `section_id`, `quote`, `prefix`, `suffix`, `start_offset`, `end_offset`, `content_hash`, `color`, `body_bytes`, `created_at`, `updated_at`），並以 trigger 累加至同一張 `note_usage.bytes` 以共用 1 MiB 額度（詳見 [notes-phase-4](notes-phase-4.md)）。回復方式：關閉 `highlight` 開關，不刪表不丟資料 |
| 第五階段（知識庫與表格 AI） | **否（沿用既有表）** | AI 瀏覽器直連不經伺服器；儲存沿用 `notes` 的 `kb`、`table`、`free` 與 `ai_generated = 1` |

---

## 五、分階段總覽與相依順序

```mermaid
flowchart LR
  P1["第一階段：題目筆記完善與公開準備\nL-1 → N-2a → N-2b → N-2c → N-2d → L-2"]
  P2["第二階段：知識庫與表格筆記\nU1-b0 → U1-b1 → U1-b2 → U1-b3 → U1-b4 → U1-b5"]
  P3["第三階段：自由筆記與整理\nU1-d1 → U1-d2 → K3-a → U2-d1 → U2-d2 → U1-e"]
  P4["第四階段：知識庫螢光筆\nK3-b0 → K3-b1 → K3-b2 → K3-b3 → K3-b4 → (K3-b5)"]
  P5["第五階段：知識庫與表格 AI\nU2-c0 → U2-c1 → U2-c2 → U2-c3 → U2-c4"]
  P6["第六階段：發布後規劃"]

  P1 --> P2
  P2 --> P3
  P2 --> P4
  P2 --> P5
  P3 --> P5
  P4 --> P6
  P5 --> P6
```

| 階段 | 規格文件 | 工作包 | 目標時機 | 公開策略 | 獨立審查 |
| --- | --- | --- | --- | --- | --- |
| 第一階段 | [notes-phase-1](../archive/specs-2026-12/notes-phase-1.md) | `L-1`, `N-2a`, `N-2b`, `N-2c`, `N-2d`, `L-2` | 優先製作（12/20 前） | 發布日開放題目筆記與題目 AI（需過 L-2） | L-1、N-2c、N-2d、L-2 **必非製作者審** |
| 第二階段 | [notes-phase-2](../archive/specs-2026-12/notes-phase-2.md) | `U1-b0`～`U1-b5` | 盡量發布前完成 | 驗收通過即開放 `kb`、`table` 筆記 | U1-b0、U1-b5 **必非製作者審** |
| 第三階段 | [notes-phase-3](../archive/specs-2026-12/notes-phase-3.md) | `U1-d1`, `U1-d2`, `K3-a`, `U2-d1`, `U2-d2`, `U1-e` | 視 12/20 進度，盡量發布前或 1/1 前 | 驗收通過即開放 `free` 筆記 | `0002` migration、U1-d1、U1-e **必非製作者審** |
| 第四階段 | [notes-phase-4](notes-phase-4.md) | `K3-b0`～`K3-b5` | 提前完成技術設計與原型（不急公開） | 先在 DEV 實測，穩定後再開放 `highlight`（✅ 12-16 公開）；K3-b5 發布後評估 | `0003` migration、K3-b2 **必非製作者審** |
| 第五階段 | [notes-phase-5](../archive/specs-2026-12/notes-phase-5.md) | `U2-c0`～`U2-c4` | 提前製作、DEV 驗收 | 預設延後公開，DEV 實測完成後再決定開放（✅ 12-16 公開） | U2-c0 **必 Neon 醫學面審查**；U2-c4 **必非製作者審** |
| 第六階段 | 見本檔第六節 | 發布後延伸 | 2027/1/1 後 | 依實際使用回饋排程 | 屆時另立規格 |

---

## 六、第六階段：發布後規劃（構想保留，暫不做細部設計）

1. **多題錯題整理及 AI 分析**：僅限學生主動勾選／選取的題目（例如每次上限 3–5 題），不自動讀取全部錯題或全部私人筆記；沿用瀏覽器直連與 C 方案估價提醒。
2. **疾病、章節筆記自動彙整**：在疾病頁與章節頁聚合顯示該疾病／章節下所有已寫的題目、知識頁與表格筆記；採即時索引查詢彙整，**不複製既有筆記、不重複計算 1 MiB 額度**。
3. **疾病及章節獨立總筆記**：視發布後學生需求決定是否開放以疾病頁或章節為 `target_id` 的總覽筆記。
4. **考前複習模式**：保留構想（集中瀏覽個人筆記、螢光與標記錯題的輕量閱讀模式）。
5. **自訂標籤、資料夾與螢光集中管理（含 K3-b5）**：依發布後實際筆記數量與回饋評估，避免早期過度設計。

---

## 七、代號對照與編號衝突檢查

已核對 `feature-backlog.md`、`checklist.md`、`personal-notes-plan.md` 與 git 歷史分支：

| 新代號 | 對應舊代號／狀態 | 是否衝突 | 備註 |
| --- | --- | --- | --- |
| `L-1`, `L-2` | `L-1` 沿用現行代號；`L-2` 新增 | 否 | 2026-10 舊代號為無連字號 `L1`、`L2`，與有連字號 `L-1`、`L-2` 清楚區隔 |
| `N-2a`～`N-2d` | 接續已上線的 `N-1`（`codex-n1a`/`n1b`） | 否 | 無占用 |
| `U1-b0`～`U1-b5` | 細分原 `personal-notes-u1.md` 預留的 `U1-b` | 否 | 原 `U1-0`、`U1-a`、`U1-c` 已上線 |
| `U1-d1`, `U1-d2`, `U1-e` | 新增（自由筆記、整理、容量管理） | 否 | 無占用 |
| `K3-a`, `K3-b0`～`K3-b5` | 細分原 `K3`（螢光筆） | 否 | `K3-a` 為個人筆記背景色，`K3-b*` 為知識庫原文螢光 |
| `U2-c0`～`U2-c4`, `U2-d1`, `U2-d2` | 接續 `U2a`、`U2a-2`、`U2b` | 否 | `U2b` 保留於 `L-1` 金鑰教學頁 |

---

## 八、跨線撞檔風險評估

12-13 列的 `neon-c2`、`neon-tm`、`neon-trends`、Duet UT-0～2 都已合併部署，風險已結案（原文見 git 歷史）。之後新工作線的熱點檔寫在各自規格（U3 留言動 `QuestionCard.tsx`，12-17 已公開結案）

---

## 九、已定案與公開前待辦（2026-12-13 全部設計項已定案）

### 已定案（2026-12-13 使用者確認）
- ✅ **功能關閉時的已存資料權利**：內容頁隱藏入口、伺服器端禁止寫入／AI；收藏本／設定頁保留既有資料的唯讀查閱、Markdown 匯出與刪除。
- ✅ **第三階段 D1 Migration（`0002_notes_meta.sql`）**：核准在 `notes` 表新增 `title`、`pinned`、`bg_color` 三欄（相容舊資料、不需回填，由 A 於部署窗口套用）。
- ✅ **第四階段 D1 Migration（`0003_highlights.sql`）**：核准新增獨立 `highlights` 表，透過 trigger 共用既有 `note_usage.bytes`（維持 1 MiB 總額度，由 A 於部署窗口套用）。
- ✅ **知識庫筆記入口形式**：頁首整篇單一按鈕開抽屜＋段落標題旁單一輕量圖示（不放整排按鈕）開同一抽屜。
- ✅ **AI 回答部分儲存（`N-2b`）**：採「拖曳選取文字 → 儲存選取」＋「編輯後儲存（進編輯器刪改再存）」雙路徑。
- ✅ **18 歲門檻與條款合規做法**：AI 定位為選用進階工具，設定頁與教學頁明確標示「未滿 18 歲（含五專低年級）請勿申請或啟用」，必勾確認，保留 `AI_PUBLIC` 獨立退路；不當作首頁主打功能。

### 公開前必走實測（L-2）
- ✅ 已完成：真實金鑰實測、CSP 0 違規，`CSP_ENFORCE = true`（`decd8b08`）
