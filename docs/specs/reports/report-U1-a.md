# U1-a 題目筆記

2026-12-12 Astra，astra-u1-a，自 6ec15075 接續，待 Opus 審查

## 檔案

- package.json　加入 ProseMirror 基本編輯、指令、按鍵和復原套件
- pnpm-lock.yaml　鎖定相依版本
- src/app/(site)/layout.tsx　主站既有 Viewer 之下掛 NotesProvider，保留靜態頁
- src/components/notes/NotesProvider.tsx　以帳號與頁面區分快取及合併請求，分頁切換保留編輯內容
- src/components/quiz/QuestionCard.tsx　只包住原本已顯示的詳解區
- src/components/notes/QuestionNotes.tsx　第一次開啟才載入清單、選單、確認、登入提示、錯誤與重試
- src/components/notes/Editor.tsx　按新增或編輯才載入所見即所得編輯器，處理組字、貼上、格式與 UTF-8 大小
- src/components/notes/NoteBody.tsx　以 React 文字節點顯示內容，時間用台灣時區
- src/components/notes/Quota.tsx　編輯區警示及兩種額度預覽
- src/components/notes/DemoNotes.tsx　開發頁假資料
- src/app/(site)/dev/notes/page.tsx　七種狀態
- src/app/(site)/dev/quiz/page.tsx　加 ?notes=1 記憶體預覽，不記錄作答

## 驗收

未使用正式登入帳號，依規格以本機 /dev/quiz?notes=1 測試；跨頁暫把同一組假資料傳給 layout 的 Provider，驗完移除。真實登入寫入留給使用者。題卡條件沿用原 revealed、showAll 與答對收合規則，答對收合時原本先按「看詳解」。整批複核在 U1-c 將分頁移到收合鈕上方，揭曉即能切換。未改作答、計時、離開或存檔邏輯

以 `node scripts/shot.mjs --out docs/specs/reports` 擷取，下列每個前綴都有 -{light,dark}-{1440,390}.png

| 驗收 | 截圖與結果 |
| --- | --- |
| 預覽七狀態 | ua-empty、ua-some、ua-editing、ua-full、ua-guest、ua-quota-a、ua-quota-b |
| DEV 關閉／未答 | ua-off（與 U1-0 的 u10-baseline 比對）、ua-before，無筆記分頁 |
| 揭曉、切換、新增 | uaf-answer、uaf-tab、uaf-paste、uaf-saved，切換後原作答狀態仍在，儲存後有點 |
| 編輯、確認、刪除 | uaf-edited、uaf-confirm、uaf-removed，移除最後一則後點消失並有通知 |
| 輸入 | uaf-paste，貼上帶斜體和圖片的 HTML 與純文字，DOM 只剩文字，組字一次。另以 Chrome CDP Input.imeSetComposition 依次輸入 ㄅ、筆、筆記、筆記測試，Input.insertText 確認，編輯及儲存後均各見「筆記測試」一次。uap-limit，2,731 個中文字已超過 8,192 bytes，提示變色並停用儲存 |
| 章節、歷年、疾病、知識段落 | uap-chapter（411）、uap-exam（113-2/MS）、uap-disease（糖尿病，直接顯示答案）、uap-article（abg） |
| 錯題、收藏題目、搜尋 | uap-mistakes、uap-favorites（前兩者用 /dev 預覽）、uap-search（心臟） |
| 章節測驗、刷題、疾病練習、知識練習、整卷練習、錯題與收藏重做 | 共用 ChapterQuizRunner，登入限定路由以同元件 /dev/quiz 代表，見 uaf-answer 與 uaf-saved。結算錯題 WrongQuestionList 也用題卡。模擬考場不掛 Provider |

## 初始 JS 與共通檢查

- uap-network 為 Chrome Resource Timing 取得的新增請求及原檔 gzip 量測畫面。/dev/quiz?preview=1 初次 25 個 JS，U1-0 和 U1-a 分別為 1,214,516 與 1,218,765 bytes（encodedBodySize，差 4,249 bytes）。按筆記後 27 個檔案，按新增才載入 ProseMirror 139,416 bytes 與編輯器程式 5,593 bytes，共 145,009 bytes（141.6 KiB gzip）。皆為 dev，沒有跑 build
- `node --experimental-strip-types scripts/test-notes-format.mjs` 13 項通過。未使用 HTML 渲染輸入
- `pnpm lint` 僅 table-merge 舊警告。`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、`node scripts/docs-sync-check.mjs` 通過。Supabase 既有 64 處，無新增查詢。文件 67 頁 0 項需修正，跨頁支援與用量統一列在 U1-c 的個人筆記

## 3,000 人用量與待決定

每天至多 60,000 次初次揭曉拿 ID 及用量（同頁共用），30,000 次首次展開讀內文，15,000 次增修刪用本地結果更新快取，成功寫 30,000 列另計索引。未開啟者 0 次。公開模式每次 action 一次 Auth，DEV 額外沿用管理員驗證。收藏本與設定頁見整批表

可比較 ua-quota-a（按題）和 ua-quota-b（按則），正式先用按則。實機中文鍵盤及登入帳號仍請在 Opus 審核後實測
