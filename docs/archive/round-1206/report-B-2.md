# B-2 回報：刪除網頁考點筆記與考點精華

- 分支：`b-notes`（worktree：`../rnhighpass-quiz-s1`，基於 `main` `c1f69f1`）
- 範圍：刪除網頁上的考點筆記與考點精華（含資料層、搜尋、靜態檔匯出與知識庫建置）；PDF 題本（`src/app/(print)`）、分章專案 `05_knowledge_cards/*_cards.json`、所有 migration 檔皆未動。

---

## 一、改了哪些檔

### 刪除的檔案
- `src/components/notes/NoteCard.tsx`（刪除）：移除章節頁考點筆記卡元件。
- `src/lib/card-topic-match.ts`（刪除）：移除筆記卡對照小節（`matchCardsToTopics`）工具與 `NoteCardData` 型別。
- `src/data/knowledge/chapter-points.json`（刪除）：移除考點精華建置輸出。
- `content/chapter-points/README.md`、`content/chapter-points/psych-ch08-bipolar.md`（刪除）：移除考點精華來源檔（不再維護）。
- `database/scripts/lib/parse_cards.py`（刪除）：清查全倉後僅 `export_static_content.py` 與 `sync_all.py` 引用，PDF 流程在獨立分章專案中直接讀取 `_cards.json`、未引用此檔，故一併移除。
- `public/search-data/notes.json`（刪除）：移除 907 KB 的章節筆記本機搜尋包。

### 修改的檔案
- `src/app/(site)/chapters/[chapterId]/page.tsx`：移除 `NoteCard`、`getCardsByChapter`、`cards`、頁尾「其他筆記」與 `orphanCards` 區塊，空章節文案改為「這個章節還沒有題目。」。
- `src/app/(site)/chapters/@tree/[chapterId]/page.tsx`：移除 `getCardsByChapter` 與 `cards`，側欄節點樹不再依賴筆記數。
- `src/components/reading/TopicSection.tsx`：移除 `NoteCard` 渲染與 `cards` 欄位。
- `src/components/reading/ReadingSidebar.tsx`：配合 `buildSidebarChapters` 簽章移除第三個空 `Map` 參數。
- `src/components/reading/ChapterMap.tsx`：移除 `block.points` 條列、`renderPoint` 與未使用的 `hast`／`jsx-runtime` 匯入；知識庫頁面連結維持不變（留待 B-3 改為段落對照）。
- `src/lib/knowledge/chapter-map.ts`：移除 `chapter-points.json` 匯入、`MapBlock.points` 與 `ChapterMapData.hasPoints`。
- `src/lib/topic-tree.ts`：移除 `cards`、`totalCards`、`orphanCards` 與 `card-topic-match` 相依；`hasContent` 僅看主章與跨章題數。
- `src/lib/reading-nav.ts`：移除 `TreeNode.noteCount`、`SidebarChapter.noteCount`、`buildSidebarChapters` 的 `cardCounts` 參數、`buildTreeNodesFromRefs` 的 `cards` 參數與 `card-topic-match` 相依。
- `src/lib/data.ts`：移除 `getCardCountsByChapter`、`getAllChapterCardCounts`、`getCardsByChapter` 與 `KnowledgeCard` 匯入，更新 `getChapterTreeNodes`。
- `src/lib/types.ts`：移除不再使用的 `KnowledgeCard`、`CardBullet`、`TopicWithContent` 型別。
- `src/lib/content/types.ts`、`src/lib/content/index.ts`、`src/lib/content/static-source.ts`：移除 `KnowledgeCardWithBullets`、`chapter_card_counts`、`StaticChapterFile.cards` 以及 `ContentSource` 的三個筆記卡查詢函式。
- `src/lib/view-mode.ts`：更新註解，移除對「考點精華」的說明。
- `src/lib/search.ts`：從 `SEARCH_SCOPES` 移除 `{ key: "notes", label: "章節筆記" }`（舊連結 `?scope=notes` 自動退回 `all`）。
- `src/components/search/SearchApp.tsx`：移除「章節筆記」分頁、預覽與筆數上限、結果列渲染，並更新搜尋框 placeholder 與空白提示文案。
- `src/components/search/SearchBox.tsx`：移除 placeholder 中的「筆記」字樣。
- `src/lib/local-search/client.ts`、`src/lib/local-search/protocol.ts`、`src/lib/local-search/match.ts`、`src/lib/local-search/search.worker.ts`：移除 `notes.json` 下載、`NoteRow`、`NoteHit` 與章節筆記比對流程。
- `scripts/build-knowledge.mjs`：移除 `POINTS_DIR`、`MAX_POINTS`、`parseChapterPoints`、`chapter-points.json` 輸出與建置摘要中的考點精華計數。
- `scripts/verify-static-content.mjs`：移除對 `chapter_card_counts`、`getCardCountsByChapter`、`getAllChapterCardCounts`、`getCardsByChapter` 的測試，更新 `buildTreeNodesFromRefs` 呼叫。
- `database/scripts/export_static_content.py`：停止讀取與輸出 `cards`、`card_bullets`、`chapter_card_counts`（`meta.json`、`chapters/<id>.json`、`version.json`）。
- `database/scripts/export_search_index.py`：停止讀取 `ch_data["cards"]` 與輸出 `notes.json`，並在執行時自動清除殘留的 `public/search-data/notes.json`。
- `database/scripts/sync_all.py`：停止處理 `knowledge_cards`、`card_bullets`（及同源 `parse_cards` 的 `concept_nodes`、`concepts`、`concept_questions`）。
- `database/scripts/lib/common.py`、`database/README.md`：移除 `KNOWLEDGE_CARDS_DIR` 檢查與 `parse_cards.py` 文件說明。
- `public/content-data/meta.json`、`public/content-data/version.json`、`public/content-data/chapters/*.json`（162 檔）、`src/data/search-index-version.ts`：執行 `export_all_static.sh` 後更新的靜態輸出。

---

## 二、驗收逐項結果

### 1. `database/scripts/lib/parse_cards.py` 清查結果
- 全倉 grep `parse_cards` 結果：僅 `database/scripts/export_static_content.py`、`database/scripts/sync_all.py` 與 `database/README.md` 有引用。
- 檢查 `src/app/(print)/`：無任何 `cards`／`NoteCard`／`knowledge_cards` 引用；PDF 題本製作位於獨立分章專案，直接讀取 `05_knowledge_cards/*_cards.json`，未使用本專案的 `database/scripts/lib/parse_cards.py`。
- 結論：安全刪除 `database/scripts/lib/parse_cards.py`（分章專案的 `_cards.json` 原封不動）。

### 2. `database/scripts/export_all_static.sh` 與章節 JSON 大小前後比較
- 指令：`bash database/scripts/export_all_static.sh`（全部 4 步通過：9,210 題、162 章、384 張比較表、15 份模擬考卷）。
- `public/content-data/chapters/`（162 個 JSON 檔）總大小：
  - **刪前**：`35,346,461 bytes`（**33.71 MB**，`du -sh` 34M）
  - **刪後**：`34,056,219 bytes`（**32.48 MB**，`du -sh` 33M）
  - **減少**：`-1,290,242 bytes`（**-1.23 MB**，**-3.65%**）
- 另減少本機搜尋包 `public/search-data/notes.json`：`928,518 bytes`（約 **907 KB**，壓縮前搜尋包合計由 11.18 MB 降至 10.03 MB）。

### 3. 知識庫建置與靜態內容完整性驗證
- `node scripts/build-knowledge.mjs`：通過（404 篇、5,870 個知識點、660/660 個有題目的 H2、162/162 章全部涵蓋、0 錯誤 0 警告）。
- `node scripts/verify-static-content.mjs`：通過（300/300 靜態檔 SHA-256 相符；資料層 30 項檢查、4,198/4,198 組全數通過；38/38 頁渲染 200／預期 307、0 失敗）。

### 4. 畫面驗收（port 3300 dev server，無頭 Chrome 1440×900）

| 驗收項目 | 結果 | 輸出摘要／截圖 |
|---|---|---|
| 精神 Ch08 考點地圖 `/chapters/466?view=map`（原唯一含考點精華之章節） | 通過 | `hasPointsText: false`、`mapBullets: 0`、`hasNoteWordInSidebar: false`、`kbLinks: 8`；無考點精華條列與「整理中」，知識庫頁面清單正常，側欄僅顯示題數。截圖：[b2-chapter-map.png](b2-chapter-map.png) |
| 精神 Ch08 題目檢視 `/chapters/466?view=quiz` | 通過 | 展開第一節確認無 `NoteCard`、`hasNoteCard: false`（無「考點筆記」與「其他筆記」）、`hasNoteInSummaries: false`、`hasNoteWordInSidebar: false`、`questionsVisible: 102`。截圖：[b2-chapter-quiz.png](b2-chapter-quiz.png) |
| 搜尋 `/search?q=鋰鹽` | 通過 | 分類標籤為 `["全部 65","知識庫 28","考古題 26","表格 11"]`，區塊為 `["知識庫 28 篇 · 60 處符合","考古題 26 筆","表格 11 筆"]`；`hasNotesTab: false`、`hasNotesSection: false`、`failedReqs: []`、`consoleErrs: []`（未再請求 `notes.json`）。截圖：[b2-search.png](b2-search.png) |
| 舊連結相容 `/search?scope=notes&q=鋰鹽` | 通過 | 自動退回 `全部` 分頁，網址清掉無效 `scope=notes` 參數，無報錯。 |

截圖檔案（電腦版 1440px 寬，位於 `docs/specs/round-1206/`）：
- `b2-chapter-map.png`：精神 Ch08 考點總覽（無考點精華、側欄僅顯示題數）
- `b2-chapter-quiz.png`：精神 Ch08 題目瀏覽（展開第一節無 `NoteCard`，底部無「其他筆記」）
- `b2-search.png`：搜尋「鋰鹽」（無「章節筆記」分頁與結果）

---

## 三、指令檢查

```bash
export PATH=$HOME/.nvm/versions/node/v22.19.0/bin:$PATH
npx next typegen && npx tsc --noEmit
pnpm lint
node scripts/check-ui.mjs
```

- `npx next typegen && npx tsc --noEmit`：通過（0 errors）。
- `pnpm lint`：通過（0 errors；僅既有 `scripts/table-merge.mjs` line 34 unused warning）。
- `node scripts/check-ui.mjs`：通過（且因刪除 `NoteCard.tsx`，任意字級 `5/7`、Tailwind 預設字級 `92/94` 較基準各減少 2 筆，其餘維持原基準）。

---

## 四、3,000 人時的讀寫量

- **Supabase 讀寫：0 次／人**（本包為純刪除功能，不新增任何資料庫查詢或寫入）。
- **Cloudflare Workers／靜態資產（較改動前減少）**：
  - 每位學生讀取章節頁時，靜態章節 JSON 平均減少約 3.65%（全站 162 章共減 1.23 MB），並省去 `matchCardsToTopics` 與 `NoteCard` 伺服器端計算與 HTML 序列化。
  - 每位學生首次使用搜尋時，少下載 1 份 `public/search-data/notes.json`（未壓縮 907 KB），3,000 人可省下約 3,000 次靜態資產請求與數百 MB 頻寬，Web Worker 記憶體與比對時間同步下降。

---

## 五、跟本文件不同的地方與原因

1. **未執行 `pnpm build`**：依本次交辦指示（本機 8 GB 記憶體與硬碟空間考量），改以 `npx next typegen && npx tsc --noEmit`、`pnpm lint`、`node scripts/check-ui.mjs`、`node scripts/verify-static-content.mjs` 與 port 3300 dev server 實測驗收，並在完成後關閉 dev server 與刪除 `.next`。
2. **`sync_all.py` 一併移除 `concept_nodes`、`concepts`、`concept_questions` 寫入**：這三張表與 `knowledge_cards`、`card_bullets` 同由 `parse_cards.py` 解析且已在 0020 migration 刪除（亦符合 `chapter-notes-merge.md` 第四節第 3 點），一併移除後即可乾淨刪除 `parse_cards.py` 與 `common.py` 的 `KNOWLEDGE_CARDS_DIR` 檢查。

---

## 六、需要 Opus 或使用者決定的事

- `scripts/ui-baseline.json` 本次未執行 `--update`（保留原基準，避免與其他線衝突）；若合併後希望同步收緊基準，可在 `main` 跑一次 `node scripts/check-ui.mjs --update`。
- 本包完成後，B-3（章節小節 → 知識頁段落對照）即可在無考點筆記／考點精華的乾淨基礎上接續實作。
