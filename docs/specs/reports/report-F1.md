# F1 章節閱讀最小契約與空清單

12-20 Astra，分支 `astra-f1-chapter-contract`，實作 `236fd2d9`，待審

## 檔案

- `src/lib/chapter-reading/config.ts` 設公開關閉、DEV 開啟，註明撤章要重新發布
- `content/chapter-reading/approved.json` 建立版本 1 的空清單
- `scripts/check-chapter-reading.mjs` 依靜態章科資料核對清單、編排欄位與已核准 manifest，未列入清單的錯稿只警告
- `scripts/test-chapter-reading.mjs` 使用腳本內的模擬資料，在暫存目錄驗證後清除
- `package.json` 在 build-knowledge 與 next build 之間串接檢查，失敗即停止
- `docs/網站/閱讀/章節頁.md` 補開關與撤章說明，題數口徑、知識面板及返回規則均未變動
- `docs/specs/checklist.md` 登記待審，保留未勾選
- `docs/specs/reports/report-F1.md` 記錄驗收結果

## 驗收

- `node scripts/test-chapter-reading.mjs` 27 項全過，涵蓋空清單、合法放行、重複鍵、壞版本、未核准、缺稿、偽造清單與夾帶內容
- `node scripts/check-chapter-reading.mjs` 放行 0 章，警告 0 筆。另以暫存清單測試缺稿，結束碼 1
- `node scripts/check-ui.mjs` 沒有增加，深色模式宣告一致。未改頁面、元件或路由，未開 dev server、截圖、執行完整建置或部署
- `node scripts/supabase-usage-audit.mjs --strict` 通過。只在建置時讀靜態檔，3,000 人新增 Supabase／D1 讀寫均為 0
- `node scripts/docs-sync-check.mjs` 結束碼 0，共 85 頁，章節頁已更新。既有 3 項需修正，`docs/知識庫/` 的 `c3-30-gemini.md`、`c3-community-gemini.md`、`c3-gemini-技能.md` 缺少對應程式
- `pnpm exec tsc --noEmit` 通過，無輸出
- `pnpm lint` 在 Git 追蹤檔的乾淨副本通過，0 錯誤、5 個既有警告（e3-zero-check 4 個、table-merge 1 個）。原工作區直接跑耗盡 Node heap，排除既有 1.7 GB 的 `.open-next` 後結果相同，未移除產物

## 規格差異與待決事項

F1 無偏離。規格未逐欄定義 manifest，按第三、四節採 `public/chapter-reading/<id>/<revision>/manifest.json`，要求 chapterId、status、version、revision 一致。未產生任何稿件或公開產物，完整來源核帳、摘要重算與產物生成留給 R1。無待決事項，下一步交 A 審查
