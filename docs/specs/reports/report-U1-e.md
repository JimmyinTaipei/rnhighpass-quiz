# U1-e　按來源查看空間、匯出後勾選及確認清理

2026-12-14，Codex Astra 製作，待 A 審查

## 檔案

- src/lib/notes/repo.ts 分類加總、大小分頁、交易內核對本人及版本，追加前先擋過長內容
- src/lib/notes/actions.ts 驗證刪除清單與查詢參數
- src/components/notes/SpaceManager.tsx 延後載入明細、快速篩選、匯出與確認
- src/components/notes/SettingsQuota.tsx 設定頁入口
- src/components/notes/ArchivedData.tsx 已停用資料可查明細
- src/components/notes/NotesBook.tsx 共用匯出結果、重讀清單及最後一則刪除空狀態
- src/components/notes/NotesProvider.tsx 批次刪除清除快取
- src/components/notes/AnswerTransfer.tsx 390 實拍後移動更新時間，避免截字
- scripts/test-notes-targets.mjs 跨帳號、過期與額度測試
- scripts/test-notes-book.ts 標題、科目及排序回歸
- docs/網站/收藏/個人筆記.md 分類操作與估算
- docs/網站/收藏/收藏本.md 空間管理入口
- docs/網站/基本運作/刪除我的資料.md 清除範圍
- docs/網站/基本運作/額度與容量.md 同步計量規則
- docs/網站/同步/跟帳號走的資料.md 補同步欄位
- docs/網站/UI/深色模式.md 補筆記底色
- docs/網站/管理/DEV模式.md 補驗收入口

## 驗收與用量

node scripts/test-notes-targets.mjs 共 12 組通過，含摘要單一 SQL 不讀內文、大小排序、來源篩選、跨帳號與過期整批拒絕、未登入拒絕、關閉後批次刪除及用量歸零。四組確認畫面實測焦點皆為取消

3,000 人每週各展開一次約每日 429 次，每人 300 列約 12.9 萬列。清理另讀大小排序清單，刪 N 則含 trigger 寫約 2N 列，不含索引。Supabase 新增資料表查詢 0 次

截圖 p3-space、p3-cleanup（1440、390 各淺深色）。整批最終 pnpm lint、npx tsc --noEmit、check-ui、usage-audit --strict、docs-sync-check 輸出及截圖索引見 [總報告](report-batch-notes-p3.md)

## 差異與交接

每頁與單批上限取 20 則。匯出成功啟動後才進入清理，瀏覽器無法確認檔案是否已落盤，保留手動確認提示。螢光要到第四階段才有資料，先標尚未開放與零用量。無待決設計，必須 A 獨立審查
