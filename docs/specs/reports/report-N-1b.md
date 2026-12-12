# N-1b　收藏本標題與綠界連結

2026-12-12　Codex B 製作，分支 codex-n1b，接續 codex-n1a 的 2ac9cf4d，待 Opus 審查

## 檔案

- `src/lib/question-label.ts` 共用筆記題目標題，保留補考與缺資料時的原 ID
- `src/lib/notes/actions.ts` 驗權、篩選、分頁後只取該頁最多 20 個題號的靜態資料
- `src/lib/notes/collection.ts` 組合標題，清單回應不帶題幹
- `src/components/notes/NotesBook.tsx` 以新標題顯示，保留科目、則數、預覽與返回連結
- `src/components/notes/PreviewBook.tsx` 讓假資料預覽使用相同的靜態來源
- `src/lib/notes/export.ts` 匯出標題與清單共用函式
- `scripts/test-notes-titles.mjs` 一般題、補考、缺題、來源格式異常測試
- `src/lib/support.ts` 金額與付款頁一一對應
- `src/components/support/SupportAmountPicker.tsx` 啟用按鈕，依選擇切換連結及提示
- `docs/網站/收藏/個人筆記.md` 加入標題和回退規則
- `docs/網站/收藏/收藏本.md` 對齊清單和匯出說明
- `docs/網站/UI/設計規範.md` 記錄共用的題目標題函式
- `docs/網站/管理/贊助頁.md` 更新各金額操作及離站行為
- `docs/網站/管理/README.md` 更新贊助入口說明
- `docs/網站/總覽.md` 同步管理分類的贊助摘要

## 驗收

- `node --experimental-strip-types scripts/test-notes-titles.mjs` 4 項通過。另逐一讀取本機 public/content-data/papers 的 9,210 題，沒有退回 ID 的題目，標題題號均與 question_no 一致。補考例「106-2 補考 基醫 第 1 題」
- `node scripts/shot.mjs --base http://127.0.0.1:3200 --out docs/specs/reports --shots …`，以下 12 張圖。Chrome 回報 consoleErrors 和 exceptions 均空
- 收藏本 `N-1b-book-{light,dark}-{1440,390}.png`，/dev/favorites?tab=notes 使用假筆記及靜態題庫，四次均在清單讀到「113-2 內外 第 12 題」
- 匯出 `N-1b-vscode-{light,dark}-{1440,390}.png`。從「匯出 Markdown」取得實際下載 Blob（多保命筆記-20261212.md，27 則、25 個站內題目連結），以獨立 VS Code 設定檔開啟內建預覽，依 U1-c 做法使用 markdown.api.render 產生的 HTML 及內建 markdown.css，以 shot.mjs 擷取預覽內容區，未含應用程式外框。確認同一題目標題、兩層列點、編號、粗斜體、引用、三個預設色、#000000 與 #1A73E8 均保留。匯出依規格不調對比，黑字在外部深色主題會偏暗
- 贊助 `N-1b-support-{300,custom}-{1440,390}.png`。預設 300 元，依序切換五個選項，自訂提示只在選「自訂」時出現。實際 DOM 連結皆為 target="_blank"、rel="noopener"，與舊網站 assets/data/links.json 的 sponsor 一致。驗收到連結及開啟設定，沒有進行站外付款

| 選項 | 瀏覽器取得的 href |
| --- | --- |
| 100 元 | https://p.ecpay.com.tw/DBBBECA |
| 300 元 | https://p.ecpay.com.tw/D94E00C |
| 500 元 | https://p.ecpay.com.tw/254F3C5 |
| 1,000 元 | https://p.ecpay.com.tw/6AD0710 |
| 自訂 | https://p.ecpay.com.tw/95CE59D |

## 檢查與用量

- `pnpm lint` 0 錯誤，僅 table-merge.mjs 的既有 warning。`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node --experimental-strip-types scripts/test-notes-format.mjs`、`git diff --check` 通過
- `node scripts/supabase-usage-audit.mjs --strict` 通過，64 處既有呼叫，內容 0、個人 42、管理 22
- `node scripts/docs-sync-check.mjs` 共 68 頁，0 項需修正。本包更新上述六份文件，支援頁面不變。歷史更新紀錄保留當時文案
- 3,000 人按每人每日開收藏本筆記兩次，每次 300 則加最多 4 列額度相關資料，約 182.4 萬列 D1 讀取，另行篩選、翻頁或匯出各約 300 列。每頁一次批次取靜態題庫資料，6,000 頁最多 12 萬個題號，考卷檔依題號去重。匯出沿用既有靜態查詢。贊助與本包新增 DB 讀寫均為 0

## 規格與待決

無待決事項。未登入線上帳號，使用開發預覽驗證。保留筆記 DEV 限制，贊助頁維持公開
