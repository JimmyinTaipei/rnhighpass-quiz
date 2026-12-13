# N-2b AI 回答的複製與儲存

2026-12-13，B 製作，codex-n2b 接 codex-n2a

## 變更

- `src/components/notes/AskAI.tsx` 可複製原始回答、只存選取文字、載入所見即所得編輯器或直接存全文。選取須完全位於同一回答
- `src/components/notes/QuestionNotes.tsx` 傳入單則上限，區分空間用盡與本次存不下，允許縮短後重試
- `src/components/notes/Editor.tsx` 讓額度提示區可省略，AI 面板已經提供提示
- `src/components/notes/AISettings.tsx` 使用須知改為只有選擇儲存的內容進入帳號
- `docs/網站/收藏/個人筆記.md` 同步三種存法與複製行為

## 驗收與差異

- 取得回答、收合再展開仍有內容。無選字時儲存選取停用。選取粗體的「判斷條件」後操作可用，儲存只含問題頭與這四個字
- 編輯器預填問題與回答。另測[刪改後儲存](n2b-edited-light-1440.png)與[直接儲存](n2b-direct-light-1440.png)，三種流程均沿用 saveNote 的 AI 新增路徑、8 KiB 及 1 MiB 檢查並保留來源
- 以剪貼簿替身核對完整 Markdown，程式在拒絕存取時提示手動複製。390 為 Chrome 模擬，未操作真機選字拉桿或系統剪貼簿授權
- 無規格差異，無待決事項。3,000 人選字、複製、開編輯器新增 D1 與 Supabase 讀寫 0。按儲存才走一次既有寫入，含觸發器 2 列，已計入 L-1 估算

## 檢查與畫面

本包 `pnpm lint src/components/notes` 通過，整批全專案 lint 見總報告。

- `npx tsc --noEmit` 通過
- `node scripts/check-ui.mjs` 無新增違規，深色宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，64 處，內容表 0，新增 0
- `node scripts/docs-sync-check.mjs` 共 68 頁，0 項需修正。連帶頁面的「待檢查」為提示，說明頁變動見上方
- 鎖檔內 esbuild 將 scripts/test-ai.ts 與 scripts/test-notes-access.ts 各以 --bundle --platform=node 打包至暫存目錄後執行 node --test，原包分別通過 15／15、10／10。定案補件後整批重跑 AI 16／16、權限 10／10、收藏本 3／3，全專案 pnpm lint 為 0 錯誤、1 個 table-merge.mjs 既有警告

`node scripts/shot.mjs --base http://127.0.0.1:3400 --out docs/specs/reports --shots <暫存清單>`，獨立 Chrome。用暫時測試頁掛載實際元件，模擬非管理員、DEV 關閉，資料層以本機記憶體 SQLite 套用既有 0001 結構與觸發器，未接正式資料庫。使用假金鑰及開發模擬回答，未實測 OAuth、真實金鑰或正式 D1。測試替身未提交

| 畫面 | 1440 淺 | 1440 深 | 390 淺 | 390 深 |
| --- | --- | --- | --- | --- |
| 選取與操作列 | [light-1440](n2b-actions-light-1440.png) | [dark-1440](n2b-actions-dark-1440.png) | [light-390](n2b-actions-light-390.png) | [dark-390](n2b-actions-dark-390.png) |
| 編輯後儲存 | [light-1440](n2b-edit-light-1440.png) | [dark-1440](n2b-edit-dark-1440.png) | [light-390](n2b-edit-light-390.png) | [dark-390](n2b-edit-dark-390.png) |
| 只存選取 | [light-1440](n2b-saved-light-1440.png) | [dark-1440](n2b-saved-dark-1440.png) | [light-390](n2b-saved-light-390.png) | [dark-390](n2b-saved-dark-390.png) |

待 A 獨立審查，未合併、未部署
