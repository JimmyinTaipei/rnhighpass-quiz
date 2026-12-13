# 題目筆記第一階段交接

2026-12-13，B 製作，待 A 獨立審查。請比較 `cd20d411..codex-n2d`，包含五包與定案補件。全部公開開關、CSP_ENFORCE 均為 false。未合併、未部署、未跑整站 build，未改 D1 schema、正式 Supabase、QuestionCard.tsx、globals.css 或更新紀錄

## 各包

### [L-1](report-L-1.md)　codex-l1　145d11c5 ＋ codex-n2d　3287dbb8

加入筆記與 AI 各自的總開關和來源開關，題卡、設定、收藏本、隱私與伺服器共用規則。已核對全關、只開題目筆記、題目筆記和 AI 都開的畫面與拒絕結果。製作期間主目錄更新了舊資料權利與年齡提醒，另以末端補件實作，請一起審。為免每次進站都查 D1，關閉時從設定頁主動查詢，只有本人確有舊資料才顯示收藏本連結，僅可查閱、匯出及刪除。額度查詢最多讀 4 列，沒有額外權限 SQL。教學依官方要求列主機與萬用路徑兩筆網址。另針對明確的安全過濾結果顯示提示。待 A 確認權限、資料歸屬與例外管理入口

### [N-2a](report-N-2a.md)　codex-n2a　d86fedd4

題目 AI 預設收合，與新增筆記並列，未設金鑰時提供教學與設定。已驗證開合及無金鑰畫面，收合後保留同題回答。無規格差異，無待決事項

### [N-2b](report-N-2b.md)　codex-n2b　4daf3186

加入複製原文、選取部分儲存與所見即所得編輯，保留直接儲存。已驗證三種存法均標記 AI，選取只存問題與回答選段。剪貼簿以替身核對，手機為 Chrome 模擬，尚未實測系統選字與剪貼簿權限。無規格差異，無待決事項

### [N-2c](report-N-2c.md)　codex-n2c　8263cc72

一般與 AI 筆記共用選單、建立／更新時間及刪除確認。已驗證預設焦點、取消、確認、刪除最後一則後圓點消失，編輯後保留來源。已存卡片無問 AI、追問或重新分析。題卡支援範圍以程式核對，未逐一登入走站。無規格差異，待 A 審查寫入與刪除

### [N-2d](report-N-2d.md)　codex-n2d　d1788297 ＋ 3287dbb8

收藏本按編輯才載入 Editor，成功後就地更新內文、排序、科目、題數及額度。驗證刪除最後一則移除該題，超額能改小、改大失敗。單頁本地重算，跨頁會多執行一次既有清單查詢以補列。3,000 人各多編一次、每人 300 則且全數跨頁，估每日合計約 2,122 萬讀、3.9 萬寫。開發 demo 維持唯讀。待 A 審查資料隔離、額度與刪除

## 最終驗收

| 項目 | 結果 |
| --- | --- |
| `pnpm lint` | 0 錯誤，1 個既有警告（scripts/table-merge.mjs 第 34 行 normalizeCell） |
| `npx tsc --noEmit` | 通過 |
| `node scripts/check-ui.mjs` | 無新增違規，深色宣告一致 |
| `node scripts/supabase-usage-audit.mjs --strict` | 通過，64 處，內容表 0，個人 42，管理 22。新增 0 |
| `node scripts/docs-sync-check.mjs` | 68 頁，0 項需修正。更新個人筆記、收藏本、只存這台裝置的資料、刪除我的資料、未登入能做什麼 |
| `scripts/test-ai.ts` | 16／16 通過 |
| `scripts/test-notes-access.ts` | 10／10 通過，含 10,240 組權限情境 |
| `scripts/test-notes-book.ts` | 3／3 通過 |

三組測試各以鎖檔內 esbuild 加 `--bundle --platform=node` 輸出暫存 cjs，再執行 node --test。各包報告附 1440、390 淺深色及額外驗收畫面，共 90 張。使用 scripts/shot.mjs 獨立 Chrome、模擬登入、開發假回答及記憶體 SQLite，實際呼叫本機筆記 action，無真實金鑰或正式帳號資料。測試頁和替身已移除，3400 已關閉，-h 的 .next 已刪除

## A 接手

- 主目錄新版規格與 checklist 尚未提交，未覆蓋或帶入本分支。狀態行在 -h 的 checklist，整合文件時請保留主目錄其他工作線的新狀態
- 公開前仍須走 L-2 的正式登入、跨帳號與刪除、真金鑰兩種模式、正式兩站 CSP、發布前走查。未切換 CSP，未更動 AI 提示詞
- 年齡告知與必勾照定案實作。[Google 條款](https://ai.google.dev/gemini-api/terms) 也限制可能由未成年人存取的服務和一般消費用途。[金鑰指引](https://ai.google.dev/gemini-api/docs/api-key) 提醒正式客戶端暴露金鑰的風險。BYOK、來源限制和 CSP 仍無法保證使用資格或阻止所有同源腳本讀取金鑰，正式開放前需核對

## 審查

2026-12-13 A（審查與進度負責人，非製作者）。**全部五包通過，附條件（不擋合併 `main`，條件屬 `L-2` 公開前驗收）**。

| 項目 | 結果 | 獨立核對摘要 |
| --- | --- | --- |
| `L-1` 權限與按來源開關 | **通過** | `NOTES_PUBLIC`、`NOTES_SCOPE_PUBLIC`、`AI_PUBLIC`、`AI_SCOPE_PUBLIC`、`CSP_ENFORCE` 均維持 `false`；`permissions.ts`＋`access.ts` 嚴格由伺服器認證身分，考場站一律 `false`；`saveNote` 在 `aiGenerated === true` 時強制檢查 AI 權限；重跑 `test-notes-access.ts` 10/10（10,240 組情境）全過 |
| `L-1` 關閉後舊資料管理 | **通過** | `withManagedNotes` 由伺服器依實際 SQL 結果判斷本人是否有舊資料，不信任前端；禁止寫入與 AI，保留收藏本唯讀查閱、Markdown 匯出與刪除；`/settings` 採「查詢已停用功能的個人資料」按需按鈕，平時 0 次 D1 查詢（備註：全關期間登入者會看到此低干擾按鈕，不露出未開放功能名稱） |
| `L-1` 教學頁、隱私頁與條款安全 | **通過** | `/guide/ai-key` 含 18 歲與五專低年級警示、實習病人個資警示、主機＋`/*` 兩條 HTTP Referrer 限制、API 限制、無教唆繞過額度說法；`privacy/page.tsx` 依開關顯示；`gemini.ts` 未關閉安全過濾並明確處理 `SAFETY` 提示；重跑 `test-ai.ts` 16/16 全過 |
| `N-2a` AI 預設收合 | **通過** | 抽查 `n2a-fold-light-1440.png`，「新增筆記」與「問 AI」並列，收合保留同題回答 |
| `N-2b` 複製、選取與編輯後儲存 | **通過** | 抽查 `n2b-actions-light-1440.png`，`AskAI.tsx` 選字限定在回答區內、雙路徑（儲存選取＋編輯後儲存）均保留 `ai_generated = 1` |
| `N-2c` 筆記編刪與來源標示 | **通過** | `SavedNote.tsx` 統一選單、刪除確認與建立／更新時間；已存 AI 筆記無問 AI／追問／重新分析入口 |
| `N-2d` 收藏本就地編刪 | **通過** | `NotesBook.tsx` 動態載入 `Editor`、`repo.ts` `DELETE ... RETURNING id` 驗證本人刪除、單頁本地重算不另查 D1、重跑 `test-notes-book.ts` 3/3 全過 |
| 紅線與專案檢查 | **通過** | 未改 D1 schema、正式 Supabase、`QuestionCard.tsx`、`globals.css`；獨立重跑 `check-ui.mjs`（0 新增）、`supabase-usage-audit.mjs --strict`（0 新增）、`docs-sync-check.mjs`（0 項需修）全過 |

**公開前條件（`L-2`，不擋合併與 DEV 部署）**：
1. 合併部署後於正式網域完成真實 Google 帳號登入、跨帳號隔離、`deleteMyData` 清除與真實 Gemini 金鑰實測（快速＋仔細）。
2. 於正式站（含 `exam.rnhighpass.com`）核對 DevTools Console 0 筆 CSP 違規後，再將 `CSP_ENFORCE` 改為 `true`。
