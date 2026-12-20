# F2 章節閱讀入口與伺服器開關骨架

12-20 Neon high，分支 `neon-f2-chapter-access`，實作 `80a44a3e`，待審（權限與開關骨架，依交辦流程須由非製作者審查）

## 1. 改動檔案

- `src/lib/chapter-reading/config.ts`：新增 `CHAPTER_READING_RENDERER_READY = false`，維持總開關關閉、DEV 開啟，確保 R2 前所有章回到現有舊版畫面
- `src/lib/chapter-reading/policy.ts`：抽出無 Next.js／React 依賴的純判定層（第三節狀態表、放行清單與產物版本／revision／摘要驗證、第五節路由優先序、DEV cookie 短期回傳契約與預覽連結）
- `src/lib/chapter-reading/access.ts`：伺服器端單一存取判定（React `cache()` 單請求去重、`isMockOnly()` 隔離、`staticSource.getChapter` 存在性檢查、靜態 `approved.json` 與 `readPublicData` 產物驗證、`getDevMode()` 驗證管理員；無 `devmode=1` cookie 不查 `admins` 表）
- `src/app/(site)/chapters/[chapterId]/page.tsx`：接入 `getChapterReadingAccess` 與 `resolveChapterReadingRoute`；一般使用者完全維持舊版畫面與原有參數／錨點行為，僅管理者 DEV 顯示「預看本章」入口，進入 `?view=map&previewReading=1` 顯示「尚無預覽稿」（不讀草稿，不渲染題卡／收藏／筆記／留言／AI／`RestoreOnBack`）
- `src/app/(site)/chapters/@tree/[chapterId]/page.tsx`：共用同一請求快取的 `getChapterReadingAccess`，預覽空稿模式顯示「DEV 預覽模式・尚無預覽稿」，其餘維持原 `TopicTree`
- `src/app/(site)/subjects/[subjectId]/page.tsx`：透過 `getChapterReadingAccessMap` 批次取得同請求快取判定並傳入 `ChapterGrid`
- `src/components/subjects/ChapterGrid.tsx`：一般使用者維持原有整張連結卡片；僅管理者 DEV 另在同容器內以非巢狀獨立連結顯示「預看本章」
- `src/components/reading/ReadingSidebar.tsx`：補 DATA-2 防線，網址帶 `previewReading=1` 時跳過 `writePosition`（不覆寫本機續讀）
- `src/components/reading/ViewControls.tsx`：切換「考點總覽／題目瀏覽」時清除 `previewReading` 參數，避免殘留預覽查詢參數
- `scripts/test-chapter-reading-access.mjs`：新增可重跑自動化測試（11 項，涵蓋正式預設、無 cookie 零查表、管理員開關、非管理者與偽造 cookie／參數、模擬考站、不存在的章、清單移除單章、產物／版本／revision／摘要／renderer 失敗退回、路由優先序與靜態安全護欄）
- `docs/網站/閱讀/章節頁.md`：同步 F2 存取判定、DEV 預看入口與「尚無預覽稿」說明，並補齊對應程式清單
- `docs/specs/checklist.md`：登記 F2 待審狀態，保留未勾選
- `docs/specs/reports/report-F2.md`：記錄驗收結果與讀寫試算

## 2. 驗收結果

- **可重跑存取測試**（`node --test scripts/test-chapter-reading-access.mjs`，Node v22.19.0）：11/11 通過（182 ms）
- **F1 契約測試回歸**（`node scripts/test-chapter-reading.mjs` ＋ `node scripts/check-chapter-reading.mjs`）：27/27 通過，放行 0 章、警告 0 筆
- **本機 dev server 實測**（`pnpm dev -p 3200`，開前確認 `pgrep -fl "next dev"` 無其他行程，測完已關閉並確認無殘留）：
  - `/subjects/05_%E5%9F%BA%E8%AD%B7`（一般訪客 & 偽造 `Cookie: devmode=1`）：200，無「預看本章」、無 `previewReading=1`
  - `/chapters/390`（一般訪客）：200，保留 `data-chapter-map`，無「預看本章」與「尚無預覽稿」
  - `/chapters/390?view=map&previewReading=1`（一般訪客 & 偽造 `Cookie: devmode=1`）：200，保留 `data-chapter-map`，未進入預覽
  - `/chapters/390?view=quiz`、`/chapters/390?view=quiz&reveal=1`：200，正常呈現題目區
  - `/chapters/999999?view=map&previewReading=1`（含偽造 `Cookie: devmode=1`）：404
  - 註：本機未注入正式管理員 session cookie，管理者 DEV 開啟後進入「尚無預覽稿」與切換開關行為由 `test-chapter-reading-access.mjs` 完整覆蓋，實機登入管理員帳號走站留待 A 審查確認
- **`pnpm exec tsc --noEmit`**：通過（0 錯誤）
- **`pnpm exec eslint --ignore-pattern ".open-next/**" --ignore-pattern ".wrangler/**"`**：通過，0 錯誤、5 個既有警告（`scripts/e3-zero-check.mjs` 4 個、`scripts/table-merge.mjs` 1 個；沿用 F1 做法排除既有 1.7 GB `.open-next` 避免 8 GB 機型 OOM）
- **`pnpm build`**：通過（`build-knowledge.mjs` → `check-chapter-reading.mjs` → `next build` 編譯與 2,243 個靜態頁生成完成）
- **`node scripts/check-ui.mjs`**：沒有增加，深色模式兩組宣告一致

## 3. 3,000 人讀寫試算（一般使用者＝0 新增）

- **Supabase**：**新增 0 次讀寫**
  - 一般訪客與學生沒有 `devmode=1` cookie：`getChapterReadingAccess` → `getChapterReadingDevAccess` → `getDevMode()` 在讀取 cookie 後立即回傳 `false`，**不呼叫 `isAdmin()`、不查 `admins` 表**
  - 公開判定只讀編譯進 Worker 的 `config.ts`、`content/chapter-reading/approved.json` 與靜態 `staticSource.getChapter`（`meta.json`），零資料庫查詢
  - `node scripts/supabase-usage-audit.mjs --strict` 通過：總計 65 處呼叫（內容表 0、個人資料 43、管理 22），白名單外 0 違規、`src/lib/chapter-reading/` 0 處呼叫
- **Cloudflare D1**：**新增 0 次讀寫**（F2 未觸及筆記、螢光筆、留言或 AI 資料表；DEV 預看空稿頁完全不掛載題卡與任何個人工具）
- **本機儲存**：DEV 預看模式在 `ReadingSidebar.tsx` 跳過 `writePosition`，且不掛載 `RestoreOnBack`，不覆寫既有續讀位置

## 4. 與規格差異與說明

1. **拆出 `src/lib/chapter-reading/policy.ts` 與 `CHAPTER_READING_RENDERER_READY = false`**：規格僅命名 `config.ts` 與 `access.ts`。為了讓可重跑測試腳本不依賴 Next.js runtime 就能完整驗證第三、五節全部狀態矩陣，同時明確落實 F2「清單命中仍須有有效產物及 renderer 才能開」，將純邏輯抽出至 `policy.ts` 並由 `access.ts` 統一匯出與封裝 React `cache()`
2. **補齊 DATA-2 的 `ReadingSidebar.tsx` 續讀阻斷與 `ViewControls.tsx` 參數清理**：規格第六節 F2 預計改檔未列這兩檔；考量 `chapters/layout.tsx` 恆掛 `ReadingSidebar`，若不攔截 `previewReading=1`，管理者點進「預看本章」仍會覆寫 `reading:position`，故一併補上最小防線
3. **本機未對正式庫登入管理員截圖**：遵守不動正式帳號／不灌測試資料原則，管理者開啟 DEV 後看到「預看本章」與「尚無預覽稿」由可重跑測試與靜態／建置檢查驗證，未附管理員登入後截圖

## 5. 需要 Opus 或使用者決定的事

- 無須新增 migration 或改動資料庫；R2 動工前仍維持既有排程（交辦第 29 節先補齊審查報告中的 5 項高嚴重度規格修訂）

## 6. `docs-sync-check` 輸出

`node scripts/docs-sync-check.mjs`：共 85 頁，3 項既有關聯待修（`docs/知識庫/c3-30-gemini.md`、`c3-community-gemini.md`、`c3-gemini-技能.md`，非本包改動）。本次改動的 9 個程式檔全數對應至 `docs/網站/閱讀/章節頁.md（已更新）`；其餘連帶頁（`題數口徑.md`、`知識面板.md`、`返回規則.md`、`目錄.md`）因 F2 未改動題數口徑、知識面板或返回規則，無需修改
