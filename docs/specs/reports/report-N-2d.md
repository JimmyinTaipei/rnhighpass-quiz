# N-2d 收藏本就地編輯與刪除

2026-12-13，B 製作，codex-n2d 接 codex-n2c

## 變更

- `src/components/notes/NotesBook.tsx` 重用題卡選單與刪除對話框，按編輯才以 dynamic、ssr false 載入 Editor。沿用 saveNote 和 deleteNote，成功回傳的用量同步到頂端，篩選及換頁在編輯期間鎖定
- `src/components/notes/NotesProvider.tsx` 同路徑的題卡已建立快取時一併更新，尚未載入的索引不以單題取代
- `src/lib/notes/collection.ts` 重算本頁命中、排序、來源、總題數和科目小計
- `scripts/test-notes-book.ts` 測跨頁刪除、搜尋失去命中與編輯重排
- `docs/網站/收藏/個人筆記.md` 說明就地更新與跨頁補讀
- `docs/網站/收藏/收藏本.md` 同步操作位置、超額行為及來源

## 驗收與差異

- 展開後點「⋯」編輯，實測[修改 AI 筆記](n2d-updated-light-1440.png)內容、時間與預覽更新，仍有 AI 標記且保持 3 則。確認刪除另一題的唯一筆記後，3 則變 2 則，2 題變 1 題，生解小計同步降為 1，未整頁重載
- 原有伺服器 SQL 依壓縮大小判斷是否縮小，不在前端以字數取代。超額可刪除或改小，配額失敗保留編輯內容並顯示錯誤。開發展示用的靜態 demo 保持唯讀，避免觸碰帳號資料
- scripts/test-notes-book.ts 以 esbuild 打包後 node --test 通過 3／3。沿用既有 BookSection 與 actions 的資料，未增加 SQL 種類。待 A 核對權限、編刪、額度與跨頁操作

定案補件另以記憶體 SQLite 將測試帳號額度暫設為 1 byte，驗證放大回 quota、縮小成功且保留來源，另一帳號既有資料無法修改或刪除。恢復預設測試資料後核對[可編輯狀態](n2d-quota-check-light-1440.png)。關閉後沿用額度與編輯資格的變更詳見 [L-1 補件](report-L-1.md)

## 3,000 人用量

沿用 L-1。若每人每天另改一次，增加 3,000 × 2 ＝ 6,000 寫列／日，合計約 3.9 萬。單頁純本機更新，多頁為補齊跨頁排序與空位會再讀一次既有 getNotePage。假設 3,000 次皆為多頁且每人 300 則，每日另讀約 90 萬列，連同編輯本身約為每日 2,122 萬讀列。新增 Supabase 資料表查詢 0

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
| 就地編輯 | [light-1440](n2d-edit-light-1440.png) | [dark-1440](n2d-edit-dark-1440.png) | [light-390](n2d-edit-light-390.png) | [dark-390](n2d-edit-dark-390.png) |
| 刪除確認 | [light-1440](n2d-confirm-light-1440.png) | [dark-1440](n2d-confirm-dark-1440.png) | [light-390](n2d-confirm-light-390.png) | [dark-390](n2d-confirm-dark-390.png) |
| 最後一則刪除後 | [light-1440](n2d-after-light-1440.png) | [dark-1440](n2d-after-dark-1440.png) | [light-390](n2d-after-light-390.png) | [dark-390](n2d-after-dark-390.png) |

待 A 獨立審查，未合併、未部署
