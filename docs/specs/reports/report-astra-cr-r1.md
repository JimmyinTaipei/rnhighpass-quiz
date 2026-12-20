# 章節閱讀 R1 與 C1

12-20 Astra，`astra-cr-r1`，程式 `0b2ada3e`，待審。公開零章，renderer 關閉，未改 approved.json、原篇或題庫

## 改檔

- `content/chapter-reading/fundamentals/390.json` 排定基護讀序與 14 題，評估 2 題，表單 1 題為跨章
- `content/chapter-reading/fundamentals/390/intro.md` 引用五個原摘要條目
- `content/chapter-reading/admin/403.json` 排定行政讀序與 16 題，三學派等共讀表格用原列回跳，綜合題只留章末入口
- `content/chapter-reading/admin/403/intro.md` 從兩個原摘要引用六個條目
- `content/chapter-reading/preview.json` 只打包兩章私稿
- `scripts/lib/chapter-sources.mjs` 解來源、依賴、錨點與表格，生成大節與摘要
- `scripts/lib/chapter-reading-baseline.json` 保留審閱單計數、引用和 CBC 七鍵
- `scripts/lib/chapter-placement.mjs` 核對主跨位置及父子題組
- `scripts/verify-static-content.mjs` 全站套用位置核對
- `scripts/build-chapter-reading.mjs` 分開生成公開與私有產物，清理舊檔並輸出來源差異
- `scripts/check-chapter-reading.mjs` 驗編排、清單、產物及歷史樣本
- `scripts/test-chapter-reading.mjs` 補拒絕和撤回測例
- `scripts/build-id.mjs` 納入編譯器及私稿摘要
- `package.json` 接上 dev、build，OpenNext 沿用 build
- `.gitignore` 排除重建的章節分段與私稿
- `src/data/chapter-reading/index.json` 空公開索引
- `docs/網站/閱讀/章節頁.md` 記錄編排、反查、撤章方式
- `docs/網站/題目/新梯次匯入.md` 補匯出核對

## 驗收

- `node scripts/build-chapter-reading.mjs` 公開 0、預覽 2。基護 62＋8、10 表，行政 43＋1、11 表。兩章共 30 題，按題幹、考點、近年及無圖選取，機械檢查歸屬、張數和去重
- `node scripts/check-chapter-reading.mjs --baseline` 無警告，26 章 1,860＋543 次，聯集 2,182 題，316 引用及 CBC 三錨七表通過
- `node scripts/test-chapter-reading.mjs` 35/35，含題解變更、缺錨、主跨重疊、非法 HTML、撤章與撤預覽
- `node scripts/verify-static-content.mjs --data-only` 162 章，4,220/4,220 通過
- `pnpm lint` 零錯誤，修正本包一處未使用宣告後另跑變更腳本 ESLint 通過。既有 e3-zero-check、table-merge 五則警告。無 .next 時先跑 `pnpm exec next typegen`，再跑 `npx tsc --noEmit` 通過
- `node scripts/check-ui.mjs` 無新增，`node scripts/supabase-usage-audit.mjs --strict` 通過。3,000 人各讀十章，編譯與內容新增 Supabase、D1 讀寫均為零
- `node scripts/docs-sync-check.mjs` 85 頁，三項舊 Gemini 文件缺對應程式，已同步上述兩頁。頁面、截圖及匿名隔離隨 R2 驗

## 差異與待審

資料夾依交辦用 fundamentals、admin，subject 仍為題庫原值。章首採清單引用語法，原創文字支援純文字列點。未新增轉場。行政現況與趨勢先回指形象段的護理改革內容，標 pending，請 A 與站長確認是否補強。版本與差異比對前次本機編譯快照，乾淨環境無前版，送審仍需核對歷史版次。12-20 題數基線用明確參數檢查，避免新梯次上線後固定舊數量。沒有資料庫改動或部署
