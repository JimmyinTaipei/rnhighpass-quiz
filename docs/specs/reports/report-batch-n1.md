# N-1 整批回報

2026-12-12　Codex B 製作，待 Opus 審核。基底 main `ebf54f97`，兩包依序接續，審查可看 `git diff ebf54f97..30b26f42 -- src scripts package.json pnpm-lock.yaml`

## [N-1a　Markdown 與自訂色](report-N-1a.md)

分支 `codex-n1a`，commit `2ac9cf4d`。支援即時輸入、貼上、原文編輯、兩層列點及自訂色。格式及對比測試、Chrome 互動、8 KiB 限制與 22 張截圖通過。按新增才載入的編輯器為 151.5 KiB gzip，較 U1-c 的 dev 量測多 9.8 KiB。按規格第三節保留預設色名稱，自訂色以原始 hex 匯出，站內閱讀與編輯才調整至至少 4.5:1。最近 6 色只存在裝置。無待決事項

抽查 [深色黑字](N-1a-body-dark-390.png)、[桌機選色](N-1a-custom-light-1440.png)、[錯誤提示](N-1a-invalid-dark-390.png)、[原文](N-1a-raw-light-390.png)

## [N-1b　收藏本與綠界](report-N-1b.md)

分支 `codex-n1b`，commit `30b26f42`。清單與匯出共用靜態來源標題，缺資料時保留 ID。9,210 題題號一致，補考與缺題測試通過。匯出 27 則、25 題，用 VS Code 內建渲染結果與樣式截取預覽內容區。外部深色主題的黑字依規格保留原色。五個贊助選項的 href、新分頁及自訂提示逐一核對，未測站外交易。共 12 張截圖，無待決事項

抽查 [收藏本](N-1b-book-light-390.png)、[匯出預覽](N-1b-vscode-light-1440.png)、[贊助 300 元](N-1b-support-300-1440.png)、[自訂贊助](N-1b-support-custom-390.png)

## 交接

- 兩包均通過 lint（只有 table-merge.mjs 舊 warning）、tsc、check-ui、usage-audit --strict、docs-sync-check 與筆記格式測試。共 68 頁文件對應，0 項需修正，Supabase 新增查詢 0。3,000 人估計的 D1 讀寫次數不變，明細見各包回報
- 僅在新 worktree 的本機 D1 套用既有 0001_init.sql。預覽使用假資料，Supabase 指向本機，沒有接觸線上 D1 或 Supabase。未跑正式 build、未合併、未部署
- `rnhighpass-quiz-d` 保留在 codex-n1b，3200 dev server 已關閉，.next 已刪除。兩個功能 commit 之後另提交此回報及 checklist 狀態。下一步由 Opus 依規格審核，尤其是筆記格式相容性、匯出與收藏本靜態讀取

## 審查

2026-12-12 Opus（非製作者，簡單抽查）：**通過，已合併 main**

1. 自訂色先經 `normalizeHex` 驗證才套 style，筆記內容仍無 `dangerouslySetInnerHTML` ✅
2. 綠界五個金額連結與舊網站 links.json 一致 ✅
3. 收藏本標題讀靜態題目資料，不查 Supabase ✅
4. 格式與對比測試本機重跑通過；抽看深色筆記、收藏本標題截圖 ✅
