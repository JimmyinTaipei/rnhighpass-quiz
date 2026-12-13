# L-1 題目筆記和 AI 公開準備

2026-12-13，B 製作，codex-l1，基底 cd20d411。新版規格依主工作區尚未提交的 notes-roadmap-v2、launch-open-notes-ai 和 notes-phase-1 執行。未帶入主工作區的文件修改

## 變更

- `src/lib/notes/config.ts` 加入五個筆記來源開關
- `src/lib/ai/config.ts` 加入 AI 總開關和三個 AI 來源開關，保留 CSP 設定
- `src/lib/notes/permissions.ts` 共用來源、集合、訪客和關閉後資料資格判斷
- `src/lib/notes/access.ts` 每次由伺服器取得本人身分與 DEV 驗證結果，權限通過才取得 D1
- `src/lib/notes/actions.ts` 額度查集合，其餘限定題目，新增 AI 筆記再查 AI 權限
- `src/lib/notes/repo.ts` 失敗更新後的存在性查詢也限本人與題目來源
- `scripts/test-notes-access.ts` 測試 10,240 組角色、站別和公開設定
- `src/components/notes/NotesProvider.tsx` 只有題目已公開才提示訪客登入
- `src/components/notes/AskAI.tsx` 依題目 AI 權限顯示
- `src/components/notes/AISettings.tsx` 依可用 AI 來源顯示，設定及使用須知各附教學連結
- `src/components/notes/SettingsQuota.tsx` 依筆記集合權限顯示
- `src/components/ui/DeleteMyData.tsx` 依權限顯示刪除說明，既有全帳號清除流程不受開關影響
- `src/app/(site)/favorites/page.tsx` 筆記分頁依集合權限顯示
- `src/app/(site)/privacy/page.tsx` 加入筆記及 AI 說明，未公開段落限 DEV 預覽並註明
- `src/app/(site)/guide/ai-key/page.tsx` 靜態教學頁，頁尾列官方網址及查詢日
- `docs/網站/收藏/個人筆記.md` 同步權限與支援頁
- `docs/網站/同步/只存這台裝置的資料.md` 同步 AI 入口和教學
- `docs/網站/基本運作/刪除我的資料.md` 區分畫面顯示和實際清除範圍
- `docs/網站/基本運作/未登入能做什麼.md` 補訪客登入提示與靜態教學

## 驗收

- 本機暫開題目筆記與 AI 時出現題卡 AI、設定區及隱私段落。只開題目筆記時仍能讀先前儲存的 AI 筆記，沒有提問入口。全關後題卡和設定入口都隱藏，直接呼叫 getQuestionNotes、saveNote 一般與 AI 新增均回 not_allowed
- 測試涵蓋考場站、一般帳號、管理員 DEV 開關、訪客、非管理員帶 DEV 狀態，以及未配對來源不開 AI。kb、table、free、highlight 均關閉。所有公開開關已復原為 false
- 教學依 [Google Cloud 網站限制](https://cloud.google.com/docs/authentication/api-keys) 對單一子網域要求的兩種格式，補列不含斜線的主機名稱。兩筆都限本站。使用者須於 L-2 實測金鑰限制
- [Google 條款](https://ai.google.dev/gemini-api/terms) 除要求滿 18 歲，也限制可能有未成年使用者的網站，並規定專業或商業開發用途。請 A 與使用者在 L-2 先確認服務適用性。維持使用須知，不增加年齡查驗
- 關閉後的既有資料權利依細項先完成 canReadClosedData 介面與測試，僅限主站、本人已有資料且無一般存取權時的唯讀、匯出、刪除資格。未接通例外 action，待使用者確認。deleteMyData 的清除不受限

## 3,000 人每日用量估算

| 項目 | 次數 | D1 讀列估算 | D1 寫列估算 |
| --- | ---: | ---: | ---: |
| 題號和額度 | 60,000 | 18,240,000 | 0 |
| 展開一題 | 30,000 | 30,000～150,000 | 0 |
| 增修刪 | 15,000 | 約 90,000 | 30,000 |
| 收藏本含額度 | 6,000 | 1,824,000 | 0 |
| AI 另存 | 1,500 | 約 7,500 | 3,000 |
| 權限常數、教學 | 任意 | 0 | 0 |

依 U1 每人 300 則及 U2a 的假設，每日合計約 2,030 萬讀、3.3 萬寫。另一次篩選或匯出約讀 300 列，查額度最多 4 列，未含索引和重試。無新增 Supabase 資料表查詢

## 檢查與畫面

全專案 `pnpm lint` 通過，0 錯誤，僅 scripts/table-merge.mjs 第 34 行既有 normalizeCell 警告。

- `npx tsc --noEmit` 通過
- `node scripts/check-ui.mjs` 無新增違規，深色宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，64 處，內容表 0，新增 0
- `node scripts/docs-sync-check.mjs` 共 68 頁，0 項需修正。連帶頁面的「待檢查」為提示，說明頁變動見上方
- 鎖檔內 esbuild 將 scripts/test-ai.ts 與 scripts/test-notes-access.ts 各以 --bundle --platform=node 打包至暫存目錄後執行 node --test，分別通過 15／15、10／10

`node scripts/shot.mjs --base http://127.0.0.1:3400 --out docs/specs/reports --shots <暫存清單>`，獨立 Chrome。用暫時測試頁掛載實際元件，模擬非管理員、DEV 關閉，資料層以本機記憶體 SQLite 套用既有 0001 結構與觸發器，未接正式資料庫。使用假金鑰及開發模擬回答，未實測 OAuth、真實金鑰或正式 D1。測試替身未提交

| 畫面 | 1440 淺 | 1440 深 | 390 淺 | 390 深 |
| --- | --- | --- | --- | --- |
| 金鑰教學 | [light-1440](l1-guide-light-1440.png) | [dark-1440](l1-guide-dark-1440.png) | [light-390](l1-guide-light-390.png) | [dark-390](l1-guide-dark-390.png) |
| 公開隱私段落 | [light-1440](l1-privacy-light-1440.png) | [dark-1440](l1-privacy-dark-1440.png) | [light-390](l1-privacy-light-390.png) | [dark-390](l1-privacy-dark-390.png) |
| 設定含 AI | [light-1440](l1-settings-light-1440.png) | [dark-1440](l1-settings-dark-1440.png) | [light-390](l1-settings-light-390.png) | [dark-390](l1-settings-dark-390.png) |
| 題目筆記及 AI | [light-1440](l1-both-light-1440.png) | [dark-1440](l1-both-dark-1440.png) | [light-390](l1-both-light-390.png) | [dark-390](l1-both-dark-390.png) |
| 僅筆記 | [light-1440](l1-notes-light-1440.png) | [dark-1440](l1-notes-dark-1440.png) | [light-390](l1-notes-light-390.png) | [dark-390](l1-notes-dark-390.png) |
| 全關題卡 | [light-1440](l1-off-light-1440.png) | [dark-1440](l1-off-dark-1440.png) | [light-390](l1-off-light-390.png) | [dark-390](l1-off-dark-390.png) |
| 全關設定 | [light-1440](l1-settings-off-light-1440.png) | [dark-1440](l1-settings-off-dark-1440.png) | [light-390](l1-settings-off-light-390.png) | [dark-390](l1-settings-off-dark-390.png) |

待 A 獨立審查，未合併、未部署
