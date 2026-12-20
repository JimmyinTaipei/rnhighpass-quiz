# report-helium-kb-header-right

> 分支：`helium-kb-header-right`（從 `main` 開）｜製作與自審：Antigravity Helium（high）｜日期：2026-12-20
> 範圍：只改知識頁頁首排版與對應說明文件，不碰資料讀寫

## 1. 改了哪些檔

- `src/components/learn/ArticleView.tsx`：頁首工具列（`HighlightLayer` 開關＋建議改進＋筆記＋星星）改為 `justify-end gap-x-3 gap-y-2`，圖示群組加 `mr-4 shrink-0` 對齊下方 `ExamPresence`（`p-4`）內「刷本篇相關考題」按鈕右緣；圖示限定直接子層／`FavoriteButton` 觸發鈕（`[&>button]:m-0 [&>button>svg]:size-5 [&>span>button]:m-0 [&>span>button>svg]:size-5`），避免波及 `Dialog`／`Sheet` 內按鈕
- `src/components/notes/HighlightLayer.tsx`：外層容器改 `contents`（保留 `ref={host}` 供 `closest("article")` 使用，且不更動 `Layer` 的 `key` 與資料讀取邏輯）；`Switch` 加上 `min-h-(--tap) w-fit shrink-0` 與圖示垂直置中；錯誤訊息 `<p role="alert">` 與無法定位 `<details>` 加上 `order-last basis-full min-w-0 w-full`，強制換行並維持整寬
- `docs/網站/閱讀/知識頁.md`：更新「最後核對」與頁首工具列排版規則
- `docs/網站/閱讀/知識面板.md`：更新「最後核對」與面板內頁首工具列對齊說明
- `docs/網站/收藏/個人筆記.md`：更新「最後核對」與螢光開關／錯誤／無法定位清單排版說明
- `docs/specs/checklist.md`：第一節新增第 16 項狀態（未打勾，待 A 抽查合併）
- `docs/specs/reports/report-helium-kb-header-right.md`：本報告

## 2. 驗收逐項結果

| 項目 | 結果 | 量測／說明 |
| --- | --- | --- |
| 1. 整排靠右，右緣對齊「刷本篇相關考題」按鈕右緣（1440 與 390） | 通過 | `/learn/maternal-child-health`：1440 `quizBtn.right=1163`、`fav.right=1163`（`diffRight=0`），`report.x=1023 === quizBtn.x=1023`；390 `quizBtn.right=358`、`fav.right=358`（`diffRight=0`）。無考題頁 `/learn/artificial-airway` 右緣同樣固定於 `headerRight - 16`（1440 `1163`、390 `358`） |
| 2. 點擊區與按鈕同高（至少 `var(--tap)`），圖示放大與開關垂直置中 | 通過 | 三顆圖示點擊區皆 `44×44`（`var(--tap)`，觸控裝置 `48×48`），與 `LinkButton` 外擴點擊區同高；圖示從 `18px`（`--kb-content-favorite-icon-size`）調整為 token `size-5`（`20px`），視覺份量與按鈕內圖示／文字協調，且星星右緣與「題」字右緣幾乎切齊（1440 差 2px，觸控 `48px` 時差 0px）。開關加上 `min-h-(--tap)` 覆寫預設 `min-h-(--option-h)`，模擬驗證 1440 `sw.h=44, midY=180` 與 `report`/`fav` `midY=180` 一致；390 `sw.h=44, midY=217` 與 `report`/`fav` `midY=217` 一致 |
| 3. `HighlightLayer` 錯誤訊息與無法定位 `details` 維持整寬 | 通過 | `contents`＋`order-last basis-full min-w-0 w-full`：於 `/learn/maternal-child-health` 注入同 class 節點模擬驗證，1440 `err.w=798`、`det.w=798`（與 `exam.w=798` 相同）；390 `err.w=358`、`det.w=358`（與 `exam.w=358` 相同） |
| 4. 沒有開關時三顆圖示照樣靠右不留空位 | 通過 | 訪客、螢光暫停、`isPanel` 時 `HighlightLayer` 回傳 `null` 或不渲染 `Switch`，三個圖示直接靠右對齊 `mr-4`，左側不留佔位 |
| 5. 知識面板（`isPanel`）頁首不跑版 | 通過 | 從 `/chapters/478` 點 `a[href="/k/maternal-child-health?s=overview"]` 開啟面板並捲回頂端：1440 置中彈窗 `quizRight=1169`、`favRight=1169`（`diffRight=0`），`report/note/fav` 皆寬 `44`；390 底部面板 `quizRight=358`、`favRight=358`（`diffRight=0`），無跑版或裁切 |
| 6. 只用 token，不寫死顏色與像素 | 通過 | 僅使用 `mt-2`、`mr-4`、`gap-x-3`、`gap-y-2`、`size-5`、`min-h-(--tap)`、`basis-full`、`w-full`、`min-w-0`、`order-last`、`contents`、`shrink-0`、`w-fit` |

截圖檔名（位於 `docs/specs/reports/`，皆由 `scripts/shot.mjs --out docs/specs/reports` 產出，0 console errors / 0 exceptions）：

- `helium-kb-header-right-mch-light-1440.png`（`/learn/maternal-child-health`，淺色 1440）
- `helium-kb-header-right-mch-dark-1440.png`（`/learn/maternal-child-health`，深色 1440）
- `helium-kb-header-right-mch-light-390.png`（`/learn/maternal-child-health`，淺色 390）
- `helium-kb-header-right-mch-dark-390.png`（`/learn/maternal-child-health`，深色 390）
- `helium-kb-header-right-noexam-light-1440.png`（`/learn/artificial-airway`，無相關考題，淺色 1440）
- `helium-kb-header-right-noexam-dark-1440.png`（`/learn/artificial-airway`，無相關考題，深色 1440）
- `helium-kb-header-right-noexam-light-390.png`（`/learn/artificial-airway`，無相關考題，淺色 390）
- `helium-kb-header-right-noexam-dark-390.png`（`/learn/artificial-airway`，無相關考題，深色 390）
- `helium-kb-header-right-panel-light-1440.png`（從 `/chapters/478` 開啟 `maternal-child-health` 知識面板，淺色 1440）
- `helium-kb-header-right-panel-light-390.png`（從 `/chapters/478` 開啟 `maternal-child-health` 知識面板，淺色 390）

註：因目前螢光筆暫停且截圖為未登入環境，開關／錯誤訊息／無法定位 `details` 的換行與整寬驗證係在 Chrome 實頁上注入與 `HighlightLayer.tsx` 完全一致的 class 結構量測與目視確認（截圖存於對話 scratch 目錄，不放 `docs/specs/reports/`）。

## 3. 靜態檢查

- `pnpm lint`：通過（0 errors；5 warnings 皆為既有檔案 `scripts/e3-zero-check.mjs` 4 個、`scripts/table-merge.mjs` 1 個）
- `npx tsc --noEmit`：通過（0 errors）
- `node scripts/check-ui.mjs`：通過（沒有增加；hex 0/0、arbitraryText 5/5、defaultText 65/65、defaultRadius 6/6、shadow 1/1、palette 0/0、hardcodedBW 0/0、pill 0/0、clickDiv 0/0；深色模式兩組宣告一致）

## 4. 3,000 人時的讀寫量

本包僅調整 CSS 排版與前端元件外框，Supabase 與 D1 新增讀寫 **0 次**。

## 5. 跟規格不同的地方與原因

1. **無 `ExamPresence` 的知識頁仍保留 `mr-4`**：如 `/learn/artificial-airway` 沒有考題區塊，仍保留與有考題頁一致的右縮 `mr-4`，避免切換不同知識頁時頁首三顆圖示水平跳動 16px。
2. **`HighlightLayer` 使用 `contents`＋`order-last` 而不把圖示塞進 `Layer`**：`Layer` 帶有 `key={[viewer.userId, slug, highlight, canAsk].join(":")}`，若把三個按鈕搬進 `Layer` 會在登入狀態解析完成時重掛、可能關掉已開啟的回報面板或遺失焦點；改用 `contents`＋`order-last basis-full` 則零重掛風險、不改動 `HighlightLayer` API 與資料讀寫邏輯。代價是同時出現「無法定位 `details`」時，DOM 順序上 `details` 會在圖示前、視覺上在下方（錯誤訊息 `<p role="alert">` 不可聚焦不受影響）。
3. **圖示大小用 Tailwind token `size-5`（`20px`）而非改動 `--kb-content-favorite-icon-size`（`18px`）**：`--kb-content-favorite-icon-size` 也用於內文段落與表格工具列星號，不連帶放大內文；頁首單獨用 `size-5` 符合「只用 token，不寫死像素」且不影響正文。
4. **知識頁 `ArticleView.tsx` 選擇器縮小為直接子層**：原本 `[&_button]:m-0 [&_button>svg]:size-...` 會波及 `<ReportButton>` 的 `<Sheet>` 與 `<FavoriteButton>` 的 `<Dialog>` 內部按鈕，順手收斂為 `[&>button]` 與 `[&>span>button]`。

## 6. 需要 Opus 或使用者決定的事

- 無阻礙。合併前可抽看 `helium-kb-header-right-mch-light-1440.png`、`helium-kb-header-right-mch-light-390.png`、`helium-kb-header-right-panel-light-1440.png` 確認圖示大小（`size-5`）與右緣切齊感是否符合預期。
- 若未來螢光筆重開且希望 `details` 在 DOM 順序與視覺順序完全一致（非 `order-last`），可在那包重開時一併調整。

## 7. `docs-sync-check` 輸出與已更新的說明頁

`node scripts/docs-sync-check.mjs`（修改前／後既有提示皆為 `docs/知識庫/c3-30-gemini.md`、`c3-community-gemini.md`、`c3-gemini-技能.md` 缺少對應程式，共 85 頁 3 項需修正，與本包無關）：

- `src/components/learn/ArticleView.tsx` 命中：
  - `docs/網站/閱讀/知識頁.md`：已更新
  - `docs/網站/閱讀/知識面板.md`：已更新
  - `docs/網站/收藏/收藏知識頁.md`：本次未改收藏行為，免改
  - `docs/知識庫/與題目對照.md`：本次未改對照口徑，免改
- `src/components/notes/HighlightLayer.tsx` 命中：
  - `docs/網站/收藏/個人筆記.md`：已更新

跨頁面功能支援清單未增減。

## 審查

**自審**（2026-12-20，Antigravity Helium high；符合 `agent-workflow.md` 第八節第 4 點「只有樣式、單一元件、文件，不碰資料讀寫」）：

- 需求 1（靠右對齊按鈕右緣，1440／390）：**通過**（實測 `diffRight=0`）
- 需求 2（點擊區 ≥ `var(--tap)`、圖示放大、開關垂直置中）：**通過**（`44×44`、`size-5`、`midY` 完全一致）
- 需求 3（錯誤訊息與無法定位 `details` 整寬）：**通過**（1440 `798px`、390 `358px`，與 `ExamPresence` 同寬）
- 需求 4（無開關時三圖示靠右不留空位）：**通過**
- 需求 5（知識面板 `isPanel` 頁首不跑版）：**通過**（1440／390 實截 `diffRight=0`）
- 需求 6（只用 token，無寫死顏色與像素）：**通過**（`check-ui.mjs` 無增加）
- 靜態檢查（`lint`／`tsc`／`check-ui`／`docs-sync-check`）：**通過**
