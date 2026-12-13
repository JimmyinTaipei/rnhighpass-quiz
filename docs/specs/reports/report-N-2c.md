# N-2c 題卡筆記管理

2026-12-13，B 製作，codex-n2c 接 codex-n2b

## 變更

- `src/components/notes/SavedNote.tsx` 抽出兩種來源共用的右上選單、AI 標示、時間和刪除確認，供收藏本重用
- `src/components/notes/NoteBody.tsx` 依建立與更新時間區分時間文字
- `src/components/notes/QuestionNotes.tsx` 接共用元件，找不到編輯目標時不誤新增，預覽編輯也保留來源
- `docs/網站/收藏/個人筆記.md` 補操作位置、刪除及來源規則

## 驗收與差異

- 兩種筆記只有編輯和刪除。AI 提問在題目層級，已存卡片無提問、追問或重新分析。實測編輯 AI 內容後仍有標記，時間由建立改為更新
- Dialog 預設聚焦取消，取消未改則數。依序確認刪除兩則，出現「已刪除筆記」，[最後一則刪除後圓點消失](n2c-empty-light-1440.png)，store.update 同步替換用量
- 靜態核對 QuestionCard 第 414 行的 revealed 條件及原共用題卡路徑。章節、疾病、歷年單卷、知識頁段落練習、刷題、錯題、收藏題目及搜尋展開的掛載範圍不變。未逐條以正式帳號走站
- 3,000 人沿用 L-1 每日約 2,030 萬讀、3.3 萬寫，無新 SQL 或 Supabase 查詢。無規格差異，待 A 審核編刪與資料歸屬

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
| 一般筆記選單 | [light-1440](n2c-personal-light-1440.png) | [dark-1440](n2c-personal-dark-1440.png) | [light-390](n2c-personal-light-390.png) | [dark-390](n2c-personal-dark-390.png) |
| AI 筆記選單 | [light-1440](n2c-ai-light-1440.png) | [dark-1440](n2c-ai-dark-1440.png) | [light-390](n2c-ai-light-390.png) | [dark-390](n2c-ai-dark-390.png) |
| 刪除確認 | [light-1440](n2c-confirm-light-1440.png) | [dark-1440](n2c-confirm-dark-1440.png) | [light-390](n2c-confirm-light-390.png) | [dark-390](n2c-confirm-dark-390.png) |

待 A 獨立審查，未合併、未部署
