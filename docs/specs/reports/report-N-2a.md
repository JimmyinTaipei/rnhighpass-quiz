# N-2a 題目 AI 預設收合

2026-12-13，B 製作，codex-n2a 接 codex-l1

## 變更

- `src/components/notes/QuestionNotes.tsx` 新增筆記旁放問 AI，沿用灰色按鈕、Sparkles 與共用觸控高度
- `src/components/notes/AskAI.tsx` 未設定金鑰時顯示精簡說明、教學與設定連結
- `docs/網站/收藏/個人筆記.md` 更新操作方式

## 驗收與差異

預設看不到輸入框，問 AI 與新增筆記並列，展開後可見模式、輸入框及快捷選項，無金鑰時只顯示引導。新增或編輯會收合面板。首次展開後用 hidden 保留未儲存回答，切題或換帳號沿用題號與帳號鍵重建。無規格差異，無待決事項

3,000 人單純展開、收合不增加 D1、Supabase 或 Google 請求，送出才由瀏覽器直連 Google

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
| 初始收合 | [light-1440](n2a-fold-light-1440.png) | [dark-1440](n2a-fold-dark-1440.png) | [light-390](n2a-fold-light-390.png) | [dark-390](n2a-fold-dark-390.png) |
| 展開面板 | [light-1440](n2a-panel-light-1440.png) | [dark-1440](n2a-panel-dark-1440.png) | [light-390](n2a-panel-light-390.png) | [dark-390](n2a-panel-dark-390.png) |
| 無金鑰引導 | [light-1440](n2a-key-light-1440.png) | [dark-1440](n2a-key-dark-1440.png) | [light-390](n2a-key-light-390.png) | [dark-390](n2a-key-dark-390.png) |

待 A 獨立審查，未合併、未部署
