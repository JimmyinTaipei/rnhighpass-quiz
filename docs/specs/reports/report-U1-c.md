# U1-c 收藏本、額度及匯出

2026-12-12 Astra，astra-u1-c，接續 ab935020，待 Opus 審查

## 檔案

- src/app/(site)/favorites/page.tsx　新增末尾筆記分頁，未授權的 tab=notes 退回 questions
- src/app/(site)/dev/favorites/page.tsx　預覽相同分頁、空與非空資料
- src/app/(site)/settings/page.tsx　外觀下方新增條件式額度區
- src/components/notes/BookSection.tsx　取得額度及初始篩選
- src/components/notes/NotesBook.tsx　科目、篩選、展開、分頁、返回與 Blob 下載
- src/components/notes/PreviewBook.tsx　開發用題庫搭配假筆記
- src/components/notes/SettingsQuota.tsx　伺服器判斷資格及讀額度
- src/components/notes/Quota.tsx　避免數字與單位分開換行
- src/components/quiz/QuestionCard.tsx　整批複核時把答對後的「看詳解」收合鈕也放入詳解分頁，揭曉就有分頁。用 git diff -w 看實質變更，未動作答事件、狀態與離開記錄
- src/lib/notes/access.ts　同一次公開模式 action 共用登入查驗結果
- src/lib/notes/actions.ts　收藏本查詢、下載入口，兩者都先驗權限
- src/lib/notes/collection.ts　依題聚合，按最近更新排序、純文字篩選，每頁 20 題
- src/lib/notes/export.ts　靜態資料取題幹、科目與考卷連結，處理 Markdown 跳脫、時間、色碼
- scripts/test-notes-collection.ts　300 則本機搜尋、分頁及輸出測試
- docs/specs/reports/多保命筆記-20261212.md　27 則開發樣本完整匯出
- docs/specs/reports/report-U1-a.md　補記收合時分頁位置
- docs/網站/收藏/個人筆記.md　跨頁支援表、儲存及用量
- docs/網站/收藏/收藏本.md　筆記分頁與獨立額度
- docs/網站/收藏/README.md　新增功能索引
- docs/網站/README.md　補註 D1 及 DEV
- docs/網站/同步/跟帳號走的資料.md　筆記成功儲存後的同步範圍
- docs/網站/基本運作/額度與容量.md　空間、上限與推算方式

## 驗收

`node scripts/shot.mjs --out docs/specs/reports`，每個前綴均附 -{light,dark}-{1440,390}.png

| 情境 | 截圖 | 結果 |
| --- | --- | --- |
| 收藏本 | uc-book、uc-expanded、uc-page | 25 題 27 則，第一題 3 則由舊到新，第二頁 5 題 |
| 即時篩選 | uc-search、uc-missing、uc-subject、uc-empty | 下週 12 題、無命中 0、只看生解 1 題、無筆記文案 |
| 額度 | ua-quota-a、ua-quota-b、ua-full、uc-empty、uc-book、uc-settings | 題數版與則數版、滿額、少於十則、83% 提醒及 96% 警告。設定頁暫用假用量截圖，已換回真實驗權 |
| Markdown | uc-markdown | 使用獨立 VS Code 設定檔開啟內建預覽，用 markdown.api.render 取得實際渲染 HTML，配內建 markdown.css 以 shot.mjs 重現內容區，沒有截取編輯器外框。三個色碼皆保留。深色預覽依規格仍用淺色色值，對比低於站內深色主題 |

- 檔案 [多保命筆記-20261212.md](多保命筆記-20261212.md) 依科目分組，25 個含 #q- 的完整站內連結、27 組時間。科目只剩 1 題時攔取瀏覽器 Blob，與伺服器匯出檔 SHA-256 一致（8a6d04e8206fb05e154f7e4cdc5b8d5e79cc3a101c73737edfa3bd38c169c8b6）
- 用暫時本機 POST route 執行 `testCollection(await previewNotes())`，每輪建立隨機假帳號並在 finally 清理，路由已移除。300 則、壓縮後 23,626 bytes、查詢「唯一」命中 1 題。第一輪 945、486、442、430、377 ms，中位 442 ms。第二輪 175、190、250、186、193 ms，中位 190 ms。移除題幹截斷後行尾的空格並重新輸出，第三輪 478、258、246、446、353 ms，中位 353 ms。量測包含模擬 D1 查詢、解壓、分組、搜尋和結果 JSON 序列化，不含登入、HTTP 和 Next 編譯時間，非正式 Worker 數據
- 同一腳本驗證新到舊排序、20＋5 分頁、無結果、科目、零額度、HTML 跳脫和匯出題數。兩個新 action 在開關關閉時均回 not_allowed。調整權限後再跑 U1-0 假帳號測試仍全過

## 3,000 人讀寫

| 每日假設 | 次數 | 實際 SQL | D1 估算 |
| --- | ---: | --- | --- |
| 每人 20 頁需要提示點 | 60,000 | DISTINCT、設定與例外、用量 | 約 1,824 萬列讀 |
| 每人首次展開 10 題 | 30,000 | 單題 1 查 | 3 至 15 萬列讀 |
| 每人 5 次成功增修刪 | 15,000 | 設定 1 查、batch 異動與回讀用量，觸發器同步用量 | 約 9 萬列讀、3 萬列資料寫，索引另計 |
| 每人開收藏本兩次 | 6,000 | 額度 2 查、整本 1 查 | 約 182.4 萬列讀 |
| 額外篩選、翻頁、匯出 | 每次 | 整本 1 查 | 約 300 列讀 |
| 額外開設定 | 每次 | 設定與例外、用量 | 最多 4 列讀 |

合計以 300 則、每題至多 5 則估約 2,030.4 萬列讀，不含額外操作、索引與失敗重試。按公開模式 111,000 次筆記操作加 6,000 次收藏本額度查驗約 117,000 次 Auth，另計既有頁面登入驗證。DEV 另有原 getDevMode 的管理員查驗。Supabase 無新增資料表查詢

## 差異與待決定

正式帳號未登入，收藏本用 /dev/favorites?tab=notes，畫面套共用元件與假資料，伺服器分頁搜尋另用本機 D1 實測。網址保存科目與非搜尋頁碼，避免私人筆記關鍵字寫入網址。使用 sourceLabel 的站內題號格式。請 Opus 審核，額度兩種表達先採按則

## 整批複核

- `pnpm lint` 0 error，只有 scripts/table-merge.mjs 既有 normalizeCell warning。`npx tsc --noEmit` 0 error。`node scripts/check-ui.mjs` 無新增，兩組深色宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 64 處既有呼叫，內容 0、個人 42、管理 22。`node scripts/docs-sync-check.mjs` 共 68 頁，0 項需修正，對應文件見上表。`node --experimental-strip-types scripts/test-notes-format.mjs` 回報 format: 13 checks passed
- ucheck-initial、ucheck-network 最終版題頁初始 JS 1,218,875 bytes，較基準多 4,359 bytes。編輯時新增 139,416 + 5,687 = 145,103 bytes gzip。ucheck-correct 確認答對時「看詳解」與筆記分頁同時存在。ucheck-disabled、ucheck-settings-off 無權限時沒有筆記分頁或額度
- ucheck-book、ucheck-return 從「看題目」到 /exams/105-1/BM#q-105-1_BM_001，瀏覽器返回 /dev/favorites?tab=notes。四種寬度與主題組合都成功
