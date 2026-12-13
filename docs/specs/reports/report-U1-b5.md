# U1-b5 收藏本跨來源篩選、編刪、返回原文與 Markdown 匯出（B，待 A 審查）

## 變更
- src/app/(site)/favorites/page.tsx 傳入 noteSource
- src/components/notes/BookSection.tsx 初始化來源與伺服器可編輯清單
- src/components/notes/NotesBook.tsx 來源選單、來源及科目小計、按列授權、就地更新與返回時還原條件
- src/components/notes/NotesProvider.tsx 快取鍵與收藏本分組共用來源字典
- src/components/notes/PreviewBook.tsx 預覽沿用來源標題
- src/components/notes/QuestionNotes.tsx 引用共用來源型別
- src/lib/notes/sources.ts 共用來源型別、標籤和鍵值
- src/lib/notes/targets.ts 改用共用型別
- src/lib/notes/repo.ts 改用共用型別
- src/lib/notes/origins.ts 批次取得當頁或匯出所需的靜態標題、連結及題幹
- src/lib/notes/access.ts 把登入驗證與分來源授權分開，解除舊管理路徑對題目的依賴
- src/lib/notes/actions.ts 驗證來源、讀取本人三類資料並提供可修改來源清單。關閉且無舊資料時拒絕讀取
- src/lib/notes/collection.ts 來源和 ID 分組、篩選與局部重排
- src/lib/notes/export.ts 依科目分組，逐組註明來源，轉義標題、內文和連結
- src/lib/use-back-link.ts 站內歷史優先，無歷史時限定收藏本筆記網址與條件
- scripts/test-notes-book.ts 防止相同 ID 跨來源混組
- scripts/test-notes-targets.mjs 追加管理權限、連結、匯出與靜態表清單回歸
- docs/網站/導覽/返回規則.md 補筆記原處返回
- docs/網站/收藏/個人筆記.md 更新支援表與估算
- docs/網站/收藏/收藏本.md 更新三來源管理及網址

## 驗收
test-notes-targets 5/5，test-notes-book 4/4。另以 300 則測試資料確認每頁 20 組、搜尋及分頁。實測來源篩選、搜尋「時間軸」、段落定位與站內返回、確認刪除及 Markdown 檔名與內容。首次返回重用了舊 props，已改為還原網址條件並重測，來源仍為 kb。搜尋字串只留在元件狀態。請 A 審查舊資料權限、來源隔離、轉義及返回白名單

整合截圖隨總報告提交。[1440 淺色](u1-b5-light-1440.png)、[1440 深色](u1-b5-dark-1440.png)、[390 淺色](u1-b5-light-390.png)、[390 深色](u1-b5-dark-390.png)。本機測試身分與 SQLite，未接正式帳號。pnpm lint、npx tsc --noEmit、check-ui、supabase-usage-audit --strict、docs-sync-check 及測試以[整批驗收紀錄](report-batch-notes-p2.md)為準。文件檢查既有 14 份 C2 文件缺對應程式

## 3,000 人用量與差異
按每人 300 則，每人每日多一次來源篩選或匯出約 90 萬讀列。單頁就地編刪無需重查，多頁重排或移除已關閉來源的最後一組時需重讀。選用依科目分組、逐組標來源的匯出格式。新增 Supabase 查詢 0，無其他待決事項
