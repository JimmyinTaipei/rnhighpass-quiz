# U1-b0 多來源資料層（B，待 A 審）

## 變更
- `src/lib/notes/targets.ts` 核對靜態 ID、父段、配對表與科目，從正文和嵌入內容收集本頁表格
- `src/lib/notes/repo.ts` 所有 CRUD 限本人與來源，更新再限目標，額度條件仍在交易內。單一 SQL 以索引精確比對整篇、段落前綴範圍與表鍵集合，連同額度回傳
- `src/lib/notes/actions.ts` 拒絕未實作來源，逐來源授權，文章與表格摘要各自檢查可用權限
- `src/components/notes/NotesProvider.tsx` 依帳號、頁面、權限建立快取，以來源和 ID 去重
- `src/components/notes/QuestionNotes.tsx` 共用編輯器與確認刪除，AI 僅限題目
- `src/components/notes/NotesBook.tsx` 配合寫入與刪除簽章
- `src/components/notes/DemoNotes.tsx` 標示題目來源
- `src/components/notes/PreviewBook.tsx` 標示題目來源
- `scripts/test-notes-book.ts` 更新測試資料來源
- `scripts/test-notes-d1.ts` 更新舊測試呼叫
- `scripts/test-notes-targets.mjs` 以記憶體 SQLite 載入原版 0001，替換身分與 binding，執行實際 actions
- `docs/網站/收藏/個人筆記.md` 記錄來源與科目
- `docs/網站/同步/跟帳號走的資料.md` 補同步範圍
- `docs/網站/基本運作/額度與容量.md` 補共用額度
- `docs/網站/基本運作/刪除我的資料.md` 補清除範圍

## 驗收
- node scripts/test-notes-targets.mjs 3/3。整篇、段落、合併考點、成對與單邊表（含中文 PDF ID）、非法 ID、跨帳號與跨目標、關閉時 not_allowed、本人刪除。摘要一次 SQL，不選 body_gz
- pnpm lint 0 錯，僅 table-merge.mjs 舊警告。next typegen 後 npx tsc --noEmit、check-ui、supabase-usage-audit --strict 通過。docs-sync-check 正常執行，68 頁中既有 14 份 c2 文件缺對應程式，本批無新增
- 無獨立介面，整合截圖與 Network 見 [總報告](report-batch-notes-p2.md)

## 用量與判斷
3,000 人每日 45,000 次摘要、24,000 次讀內文、9,000 次異動（約 18,000 寫列，索引另計），新增 Supabase 查詢 0。科目取文章第一章，配對表優先採 PDF 指定科目，無指定才回來源文章。無 schema 或旗標變更。請 A 審查授權、隔離與科目推導，無其他待決事項
