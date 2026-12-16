# E3-13 修正與 E3-14 Astra 驗收（2026-12-16）

從 main（aaca4002）開 fix/chunk-reload，單一 dev server 使用 3200，已關閉並刪除本 worktree 的 .next。未合併、未部署

## 1. 變更檔案

- `src/lib/chunk-error.ts` 依錯誤名稱或指定的四種訊息判別，容許非 Error 值
- `src/app/(site)/error.tsx` 主站與知識面板提供手動重整
- `src/app/global-error.tsx` 全站錯誤提供相同出口，保留回首頁連結
- `src/app/(print)/error.tsx` 保留本機進度提示與回首頁
- `src/app/(exam)/mock-exam/error.tsx` 保留本機進度提示與回考卷列表
- `src/app/globals.css` 面板出現更新提示時隱藏同層背景，讓按鈕在首屏可見
- `docs/網站/作答/離開與存檔.md` 註明訪客重整結果與手動重載
- `docs/網站/作答/國考模擬.md` 說明更新時按鈕變化
- `docs/網站/閱讀/匯出PDF.md` 說明列印頁更新出口
- `docs/specs/reports/report-chunk-reload.md` 記錄驗收，14 張同目錄截圖逐一連結如下

## 2. E3-13-3 驗收

`pnpm dev -p 3200`，獨立 Chrome 設定檔、1440×900。沿用 `node scripts/e3-13-check.mjs 3` 的 CDP 流程，以暫存副本改用 localhost、調整編譯等待、關閉 dev 錯誤浮層並點新版按鈕。停用快取，以 Fetch 攔截 `*/_next/static/*` 的 Script 回 404，確認提示停留，再 Fetch.disable 並點「重新整理」

- 存檔前測　訪客在 [/chapters/411/quiz](http://localhost:3200/chapters/411/quiz) 第 1 題選 A，未交卷即 Page.reload。剩 10 題未答變回 11 題未答，A 消失。[重整前](ch-before3.jpg)／[重整後](ch-after3.jpg)
- ✅ 知識面板　選 A、看詳解、點護理緒論，/k/nursing-concepts-health 命中 10 次。顯示「網站已更新」「回首頁」「重新整理」。按下後載入 /learn/nursing-concepts-health 完整文章。[錯誤](ch-panel3.jpg)／[恢復](ch-panel-ok3.jpg)
- ✅ 換頁　選 A、交卷、點知識庫，命中 2 次。相同提示與按鈕，重整後 /learn 正常顯示搜尋與系統清單。[錯誤](ch-nav3.jpg)／[恢復](ch-nav-ok3.jpg)
- 攔截期間 Console 出現預期的 `Failed to load resource: the server responded with a status of 404 (Not Found)` 與 `[SiteError] ChunkLoadError: Failed to load chunk`。腳本點擊未產生使用者手勢，Chrome 記錄 `Blocked attempt to show a 'beforeunload' confirmation panel for a frame that never had a user gesture since its load. https://www.chromestatus.com/feature/5082396709879808`，真人操作可能需確認離開
- Node 22 以 `--experimental-strip-types` 驗證判別函式，5 個正例及 6 個反例全過。逐檔核對四頁一般錯誤仍用原文、原連結與 reset()，僅更新提示按鈕呼叫 window.location.reload()。全站、列印、模擬考未另注入 404

## 3. 檢查

- `pnpm lint` 通過，0 errors，既有警告 5 個（e3-zero-check.mjs 4 個、table-merge.mjs 1 個）
- `npx tsc --noEmit` 通過，無輸出
- `node scripts/check-ui.mjs` 通過，違規沒有增加，深色模式兩組宣告一致

## 4. 3,000 人讀寫量

判別與顯示在瀏覽器完成，新增 Supabase 查詢與寫入均 0。若每人按一次，會有 3,000 次一般頁面重載及該頁既有請求，不自動重試。`node scripts/supabase-usage-audit.mjs --strict` 通過

## 5. 規格差異

訪客未交卷答案重整後消失，主站與全站依備案改成「請重新整理頁面載入新版。已交卷的作答都已儲存」。面板錯誤與背景並列時按鈕原在 y≈1648，補上僅限此情境的 CSS 後為 y≈496

## 6. 待決定

訪客練習不記錄歷史，指定備案仍可能讓訪客以為交卷後能查回成績。建議審核時確認是否另加訪客提示。本次未改存檔機制

## 7. 文件同步

`node scripts/docs-sync-check.mjs` 結束碼 0，輸出「文件對應：共 83 頁，3 項需修正」。既有 docs/知識庫/ 下 c3-30-gemini.md、c3-community-gemini.md、c3-gemini-技能.md 缺少對應程式。離開與存檔、國考模擬、匯出PDF 均標示已更新。globals.css 連帶列出表格、元件橫向比較、動態效果、深色模式、設計規範等待檢查項目，本次未改這些功能或支援頁面範圍

## 8. E3-14 Astra（正式站，只記錄）

### A1 🟡 手機 390×844

- ✅ 從[首頁](https://quiz.rnhighpass.com/)按「學習」，直接到 [/learn](https://quiz.rnhighpass.com/learn) 並選中知識庫。[截圖](ch-learn3.jpg)
- ✅ 使用者手動登入測試帳號後逐頁確認科目控制項，預期與實際均為 select 下拉。[錯題管理](https://quiz.rnhighpass.com/mistakes)（[圖](ch-mistakes3.jpg)）、[收藏本](https://quiz.rnhighpass.com/favorites)（[圖](ch-favorites3.jpg)）、[比較表](https://quiz.rnhighpass.com/tables)（[圖](ch-tables3.jpg)）、[做題統計](https://quiz.rnhighpass.com/stats)（[圖](ch-stats3.jpg)）
- 🟡 從錯題管理按「今天該複習」進入[錯題複習](https://quiz.rnhighpass.com/quiz/review)，預期底欄亮「我的」。實際「我的」有 aria-current="page"，但作答列顯示時主選單隱藏，無法看到亮燈。與 globals.css 作答列規則一致，預期可能過時，嚴重度低。未答題或交卷。[截圖](ch-review3.jpg)
- 本項無 Console 紅字

### A2 ✅ 慢速 3G（1440×900）

[護理緒論](https://quiz.rnhighpass.com/learn/nursing-concepts-health) 載入後，以 CDP 設延遲 2,000 ms、上下行各 50,000 B/s。展開第一段「本段練習・2 題」，預期先提示再出題。約 0.44 秒時見[載入考題中…](ch-loading3.jpg)，再等 12.5 秒見[題目與選項](ch-loaded3.jpg)。符合預期，無異常、無本站新增 Console 紅字

### A3 半形括號掃描（9 題、10 處）

依規格離線掃描 `public/content-data/papers/*.json` 共 135 檔、9,210 個唯一題號，排除章節重複收錄。比照 QuestionCard 的四欄詳解，皆空才用 explanation_text，逐欄以 `/\([^()]*\p{Script=Han}[^()]*\)/gu` 比對。單查 explanation_text 亦同。預期中文用全形，實際不足 20 題，依檔名與題序全列，嚴重度低。純資料掃描無畫面與 Console，未改題

序 | 題號 | 欄位 | 命中內容
---|---|---|---
1 | 105-1_MS_065 | correct_reason | (0.8 mg/dL×1440分鐘)
2 | 106-1_FA_028 | correct_reason | (4 小時 × 60 分鐘)
3 | 106-2_makeup_BM_030 | correct_reason | (潮氣容積－無效腔容積)
4 | 106-2_makeup_FA_071 | correct_reason | (40 分鐘 / 60 分鐘)
5 | 109-2_FA_029 | correct_reason | (4 小時 × 60 分鐘)
6 | 111-1_FA_022 | wrong_options_reason | (滴數/mL × 每小時總量)
7 | 111-2_BM_021 | extra_notes | (心臟炎, carditis形似O)
8 | 114-2_MS_049 | extra_notes | (5-6公分)
9 | 115-2_MS_050 | correct_reason | (11分)、(14分)
