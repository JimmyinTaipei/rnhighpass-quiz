# 第四階段規格：知識庫螢光筆

> 建立：2026-12-13（A 審查與進度負責人）
> 上層規劃：[notes-roadmap-v2](notes-roadmap-v2.md)
> 前置條件：第一階段 `L-1`、第二階段 `U1-b0`～`U1-b2` 已合併；建議在 `neon-c2` 合併後驗證定位穩定度；`0003_highlights.sql` 已於 2026-12-13 獲使用者核准（由 A 於部署窗口套用，製作者僅跑本機 `--local`）
> 公開策略：優先度提高，提前做好技術設計與 DEV 實測，**不急著對學生公開**（由 `NOTES_SCOPE_PUBLIC.highlight` 獨立控制）；`K3-b5` 發布後評估

---

## 一、目的

在知識庫正文提供低干擾、快速順手的四色螢光標記與選字加入筆記功能；並透過多層定位演算法確保知識頁日後勘誤、修法或標點整理後仍能精準回標，無法確定時保留原資料而不誤標錯句。

---

## 二、範圍與分包

| 包 | 分支建議 | 內容摘要 | 獨立審查 |
| --- | --- | --- | --- |
| `K3-b0` | `<who>-k3-b0` | 定位設計、純函式錨點演算法（原文＋前後文＋段落 ID＋位移＋內容版本雜湊）與文章修改壓力測試套件（無 UI、無 DB 改動） | **必須 A 審**（核心演算法與不誤標保證） |
| `K3-b1` | `<who>-k3-b1` | 知識庫正文選字工具列與四色螢光原型（柔和奶黃、薄荷綠、霧藍、淡粉紅；淺／深色 token 與對比驗證），先於 DEV 本機狀態驗證操作手感 | 可自審＋A 抽查 |
| `K3-b2` | `<who>-k3-b2` | 永久儲存、跨裝置同步與共用 1 MiB 額度（含 `0003_highlights.sql`、伺服器端存取層、`deleteMyData` 納入清除、每頁一次載入） | **必須 A 審**（`0003` migration、額度與權限） |
| `K3-b3` | `<who>-k3-b3` | 點擊已畫螢光換色／清除、單次操作復原（toast「復原」）、閱讀頁一鍵「暫時隱藏螢光」切換與失效（orphan）標記安全清單 | 可自審＋A 抽查 |
| `K3-b4` | `<who>-k3-b4` | 選字工具列新增「加入筆記」：將選取原文引用帶入該段落筆記（複用第二階段段落筆記抽屜） | 可自審＋A 抽查 |
| `K3-b5` | 發布後評估 | 螢光集中管理頁／收藏本整合與匯出（**本階段先不製作，發布後依實際用量與回饋決定**） | 屆時另立規格 |

---

## 三、明確不做

- **絕不在考題題幹、選項、原始詳解上提供螢光筆**（紅線）。
- 第一版**不做表格內容螢光筆**（知識頁內嵌表格先排除於選字螢光範圍外，保留未來例外評估）。
- 不做跨段落一次拖曳畫單筆螢光（跨段選取時提示或截斷於單一段落，確保定位穩定）。
- 嵌入區塊 `EmbeddedBlock`（`embedDepth > 0`）不直接畫螢光，避免多處重複定位衝突。
- 與第三階段 `K3-a`（個人筆記卡片背景色）分開處理、分開 token。
- 不提高每人預設 1 MiB 總額度。
- 模擬考站（`SITE_MODE=mock`）一律不支援。

---

## 四、定位演算法設計（`K3-b0` 核心要求）

知識庫文章可能因法規更新、勘誤或標點調整（如全半形、列點增刪）而修改，不能只存 DOM 路徑或純字元位移。

### 1. 每筆螢光必存定位欄位
- `slug`：知識頁 slug（如 `abg`）
- `section_id`：所屬段落 ID（沿用既有 `section.id`，頁首摘要用 `_intro`）
- `quote`：畫到的原文（正規化空白後，上限 400 字）
- `prefix`：前面 32 字原文
- `suffix`：後面 32 字原文
- `start_offset`、`end_offset`：該段純文字內的起始與結束字元位移
- `content_hash`：畫線當時該段落純文字的短雜湊（例如 SHA-256 前 12 碼，由建置期或執行期計算）

### 2. 重新定位階梯（嚴格不誤標原則）
1. **快速命中**：若目前段落 `content_hash` 未變且 `[start_offset, end_offset]` 內容完全等於 `quote` → 直接命中。
2. **精準上下文匹配**：在同 `section_id` 內搜尋所有等於 `quote` 的位置；若僅 1 處且前後文相似度達門檻（或僅 1 處完全相符）→ 命中；若出現多處，以 `prefix`＋`suffix` 最佳匹配且高於明確門檻者勝出（若兩處分數過近則判定**不確定**）。
3. **跨段落小幅移位檢查**：若該 `section_id` 已改名或合併，僅在同篇 `slug` 內以「`prefix + quote + suffix` 嚴格高門檻」尋找唯一候選。
4. **無法確定定位（Orphan）**：
   - **絕對不可胡亂標到其他句子！**
   - 保留 D1 原資料不自動刪除，於頁首／筆記抽屜顯示輕量「N 筆標記因文章更新無法定位」（參考後醫 `OrphanList` 概念），讓學生查看原畫線文字、複製進筆記或手動刪除。

---

## 五、D1 Migration 規劃（`0003_highlights.sql`，2026-12-13 已核准）

```sql
-- database/d1-notes/migrations/0003_highlights.sql
CREATE TABLE highlights (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL,
  slug         TEXT NOT NULL,
  section_id   TEXT NOT NULL,
  color        TEXT NOT NULL CHECK (color IN ('cream','mint','mist','blush')),
  quote        TEXT NOT NULL,
  prefix       TEXT NOT NULL,
  suffix       TEXT NOT NULL,
  start_offset INTEGER NOT NULL,
  end_offset   INTEGER NOT NULL,
  content_hash TEXT NOT NULL,
  body_bytes   INTEGER NOT NULL, -- 本筆結構 UTF-8 位元組（約 400–600 bytes），納入 1 MiB 共用額度
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
CREATE INDEX highlights_user_slug ON highlights(user_id, slug);
CREATE INDEX highlights_user_updated ON highlights(user_id, updated_at DESC);

-- 共用既有 note_usage.bytes（維持 1 MiB 總上限，不增加容量）
CREATE TRIGGER highlights_added AFTER INSERT ON highlights BEGIN
  INSERT INTO note_usage(user_id, bytes, count, updated_at)
    VALUES (NEW.user_id, NEW.body_bytes, 1, NEW.updated_at)
    ON CONFLICT(user_id) DO UPDATE SET bytes = bytes + NEW.body_bytes,
      count = count + 1, updated_at = NEW.updated_at WHERE user_id = NEW.user_id;
END;
CREATE TRIGGER highlights_changed AFTER UPDATE OF body_bytes ON highlights BEGIN
  UPDATE note_usage SET bytes = bytes - OLD.body_bytes + NEW.body_bytes,
    updated_at = NEW.updated_at WHERE user_id = NEW.user_id;
END;
CREATE TRIGGER highlights_removed AFTER DELETE ON highlights BEGIN
  UPDATE note_usage SET bytes = bytes - OLD.body_bytes, count = count - 1,
    updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER) WHERE user_id = OLD.user_id;
END;
```

- **舊資料相容**：純新增表，不修改既有 `notes` 表。
- **與 `deleteMyData` 連動**：`src/lib/actions.ts` 的 `deleteMyData` 同 batch 新增 `DELETE FROM highlights WHERE user_id = ?`。
- **回復方式**：關閉 `NOTES_SCOPE_PUBLIC.highlight = false` 即可立即停用，不影響既有筆記。

---

## 六、介面與色彩設計（參考後醫 `HighlightPalette` 形式，沿用護理 UI system）

- **四種固定低飽和螢光色**（獨立於 `K3-a` 筆記背景 token，於 `globals.css` 新增 `--color-hl-cream`、`--color-hl-mint`、`--color-hl-mist`、`--color-hl-blush`，淺／深色分開設計）：
  - 柔和奶黃、薄荷綠、霧藍、淡粉紅。
  - 深色模式下使用低明度色塊＋亮字或柔和半透明襯底，確保文字對比 ≥ 4.5:1。
- **選字浮動工具列**：
  - 僅在知識庫正文（`.kb-prose`，排除 `table`、`figure`、`EmbeddedBlock`、`QuestionBlock`）選取文字時浮出。
  - 內容精簡：4 個色圓鈕（≥ 44px 觸控目標）＋「加入筆記」（`K3-b4`）＋後續第五階段才掛上的「問 AI」（`U2-c3`）。
  - 點擊已畫螢光文字：顯示輕量浮動列「換色／清除」，清除後顯示可按「復原」的 toast（5 秒內重新寫回）。
- **隱藏螢光開關**：文章工具列／更多選單提供「隱藏螢光」（純本機狀態，不刪資料），方便考前純粹閱讀。

---

## 七、讀寫、權限與 3,000 人用量

- **權限**：所有 highlights server action 走 `withNotes("highlight", ...)`；驗證 `slug` 與 `section_id` 存在於靜態知識庫索引。
- **每頁最多 1 次讀取**：開一篇知識頁時，由 `getArticleHighlights(slug)` 一次讀出該篇全部螢光（`WHERE user_id = ? AND slug = ?`），絕不按段落分別查詢。
- **3,000 人用量估算**：
  - 空間：每人平均 100 筆 × 0.5 KB ≈ 50 KB（3,000 人 ≈ 150 MB）；重度 500 筆 ≈ 250 KB（3,000 人 ≈ 750 MB），納入既有 1 MiB 共用額度內完全可控。
  - 讀取：3,000 人每人每天讀 10 篇知識頁 → 30,000 次查詢／日，每次 0–30 列（≈ 90 萬列／日）。
  - 寫入：每人每天畫／改／刪 10 筆 → 30,000 次 × 2 列 ＝ 6 萬列／日。
  - **Supabase 新增查詢：0**。

---

## 八、熱點檔與相依順序

- **熱點檔**：
  - `database/d1-notes/migrations/0003_highlights.sql`（新檔，待拍板）
  - `src/app/globals.css`（新增 4 色螢光 token）
  - `src/lib/notes/highlights-anchor.ts`、`highlights-repo.ts`、`highlights-actions.ts`（新檔）
  - `src/lib/actions.ts`（`deleteMyData` 補刪 `highlights`）
  - `src/components/learn/ArticleView.tsx`、`ArticleRenderer.tsx`、新 `src/components/notes/HighlightLayer.tsx`
- **相依順序**：`K3-b0`（先通過測試）→ `K3-b1` → `0003` migration 核准 → `K3-b2` → `K3-b3` → `K3-b4` →（發布後評估 `K3-b5`）。

---

## 九、驗收條件

1. `K3-b0` 自動化測試涵蓋至少 8 種文章變動情境：未改、前段增刪字、全半形標點改動、重複詞句消歧、段落改名、畫線文字被大幅改寫（必回 orphan 不誤標）、跨段選取阻擋、空白與換行正規化。
2. 確認考題題幹／選項／詳解、內嵌表格與獨立比較表均**無法**觸發螢光工具列。
3. 額度測試：畫螢光會正確累加 `note_usage.bytes`，達 1 MiB 上限時擋下新增但允許清除。
4. 跨裝置同步、`deleteMyData` 清乾淨、關閉 `highlight` 開關後前端完全隱藏且 server action 回 `not_allowed`。
5. 1440＋390 淺／深色截圖，驗證 4 色對比度 ≥ 4.5:1。
6. 獨立審查：`K3-b0` 與 `K3-b2` **必須由 A（非製作者）審查**。
