# AI 用量同步與處理時間正計時

2026-12-15 · 製作者 C（Codex Astra high）· 分支 `astra-ai-usage-sync` · 程式 commit `651db5ef` · 待 A 審查

依[規格](../ai-usage-sync.md)第二、四、六、七節完成。從 main `714ae79a` 開 g 工作樹。只在本機記憶體 SQLite 套 0001～0004，未套遠端 migration、未寫正式 Supabase 或 D1、未合併或部署。本機測試伺服器已關閉

## 修改檔案

- `database/d1-notes/migrations/0004_ai_usage.sql` 新增帳號設定與每月統計兩表，月列另存近期隨機識別碼以排除重送
- `src/lib/ai/usage.ts` 定義數字上限、台灣月份、舊版解析與依帳號清除待送的規則
- `src/lib/ai/usage-actions.ts` 用 withNotesAccount、預期帳號與 AI 權限核對身分，依伺服器 UID 讀寫、累加及取得提醒
- `src/lib/ai/usage-sync.ts` 開啟時讀取，先暫存每筆增量，成功才清除，處理搬移、補送及跨分頁協調
- `src/components/notes/AISettings.tsx` 顯示帳號用量、預算與模式，驗證預算並顯示儲存結果
- `src/components/notes/AiAskPanel.tsx` 讀預設模式、先顯示回答再同步用量，加入獨立時計及完成提示
- `src/lib/notes/db.ts` 依刪除清單長度驗證六表批次，保留 B01 預檢
- `src/components/ui/DeleteMyData.tsx` 確認視窗區分帳號設定與本機金鑰
- `src/app/(site)/privacy/page.tsx` 說明 D1 存放項目、補送及刪除範圍
- `scripts/test-ai-usage-d1.mjs` 用記憶體 SQLite 跑實際用量動作、待送流程及兩支需注入資料庫的筆記測試
- `scripts/test-ai.ts` 以舊資料測試登出保留和本人清除，月統計與門檻斷言移到 D1 測試
- `scripts/test-highlights-d1.mjs` 六表批次加入兩個帳號、多個月份，檢查只清本人
- `docs/網站/同步/跟帳號走的資料.md` 加入設定與月統計、舊資料搬移和補送
- `docs/網站/同步/只存這台裝置的資料.md` 改列本機記號與待送鍵名
- `docs/網站/同步/跨裝置數字更新.md` 在支援頁面表列出設定和問答面板的重讀時機
- `docs/網站/基本運作/刪除我的資料.md` 說明全部月份及本機清理範圍
- `docs/網站/基本運作/登入.md` 註明登出保留帳號資料與待送用量
- `docs/網站/基本運作/額度與容量.md` 區分筆記容量和 AI 預算，估算 D1 用量
- `docs/網站/收藏/個人筆記.md` 更新設定入口、預設模式、等待與結果秒數
- `docs/specs/U2a-AI問答決策筆記.md` 更新第 5 點的儲存決策
- `docs/specs/checklist.md` 第五節新增待審狀態，保留未勾選

## 驗收

以 Node 22.19.0 執行。g 工作樹已連結兩份環境檔，`pnpm install --frozen-lockfile --prefer-offline` 依鎖檔安裝完成

### 記憶體 SQLite 與回歸

```sh
mkdir -p /tmp/astra-ai-tests
node_modules/.pnpm/esbuild@*/node_modules/esbuild/bin/esbuild scripts/test-ai.ts scripts/test-notes-access.ts scripts/test-notes-book.ts --bundle --platform=node --outdir=/tmp/astra-ai-tests
node --test /tmp/astra-ai-tests/*.js scripts/test-notes-*.mjs scripts/test-highlights-d1.mjs scripts/test-ai-usage-d1.mjs
node --experimental-strip-types scripts/test-account-guard.ts
```

- 共 73 項通過、0 失敗、0 跳過。帳號守衛另 6 項通過。新腳本也實際呼叫 `test-notes-d1.ts` 的 testNotes 和 `test-notes-collection.ts` 的 testCollection，後者以 25 題樣本寫入 300 則測試筆記
- 兩個用戶端並行發動作，共用同一記憶體 SQLite。累加後快速 3、仔細 2、NT$11，80% 和 100% 競爭各回一次。單次調降預算同跨兩門檻也各一次。模式與預算並行更新不互蓋
- 台灣時間 2027-01-01 00:00 建新月列，預算與模式保留，前端指定月份無效。未登入、缺 UID、跨帳號讀寫、無效模式、無效預算或超大單筆估價遭拒
- 本人舊月與當月用量、偏好隨筆記等六表一起刪除，保留他人資料。綁定缺失時預檢擋在 RPC 前，測試中的錯誤訊息為刻意模擬
- 舊資料 3 快速、2 仔細共 5 次，失敗未標記，成功後即使重放舊鍵並重新載入仍是 5 次，第二台 0 次不蓋設定，過月只搬偏好
- D1 失敗、回應遺失、換帳號、重開面板、下一題、跨月重送及異常待送項目皆已測。失敗保留，補送成功才移除

### 畫面與正計時

本機以實際 AISettings、AiAskPanel、專案樣式及記憶體 SQLite 動作做獨立元件驗收。登入、金鑰和回答均為測試資料，未向 Google 提問。以 `scripts/shot.mjs` 的暫存副本執行，僅延長 Chrome 啟動等待並顯示診斷輸出。命令為 `node /tmp/astra-shot-debug.mjs --base http://127.0.0.1:3786 --out docs/specs/reports --shots /tmp/astra-ai-shots.json`。未在正式登入環境或實體 iPad 驗證

| 1440 × 900 | 淺色 | 深色 |
| --- | --- | --- |
| 設定，NT$106.56／180 | [astra-ai-settings-light-1440.png](astra-ai-settings-light-1440.png) | [astra-ai-settings-dark-1440.png](astra-ai-settings-dark-1440.png) |
| 回答中 2 秒，最多 60 秒 | [astra-ai-pending-light-1440.png](astra-ai-pending-light-1440.png) | [astra-ai-pending-dark-1440.png](astra-ai-pending-dark-1440.png) |
| 本次 3 秒 | [astra-ai-reply-light-1440.png](astra-ai-reply-light-1440.png) | [astra-ai-reply-dark-1440.png](astra-ai-reply-dark-1440.png) |

- 另以 headless Chrome 模擬 D1 寫入失敗，回答仍可閱讀、待送 1 筆，重新開啟後為 0 筆。取消、逾時（測試時把計時器縮至 1.3 秒）和模擬 429 均顯示本次 1 秒。頁面 console 錯誤與未處理例外均 0
- 計時從呼叫 request 開始，收到結果或中止即停止，整秒向下取整，不進回答快取、筆記或 D1。預估 20／30 秒及逾時 60／180 秒不變。以 MutationObserver 檢查完成提示區，計時過程無更新，完成、取消、逾時各一次，未實測語音讀屏

### 靜態檢查與文件

- `pnpm exec next typegen` 後 `npx tsc --noEmit` 通過。新工作樹需先產生 PageProps
- `pnpm lint` 0 錯誤，僅 `scripts/table-merge.mjs:34` 原有 normalizeCell 警告
- `node scripts/check-ui.mjs` 無新增，深色宣告一致
- `node scripts/supabase-usage-audit.mjs --strict` 通過，64 處呼叫（內容 0、個人 42、管理 22），本包新增 0
- `node scripts/docs-sync-check.mjs` 共 83 頁，0 項需修正。已更新的七篇網站說明見上方清單。UI 元件、設計、收藏本等連帶項目未改行為，無新增 AI 來源頁
- `git diff --check` 通過

## 3,000 人的讀寫量

每次開啟 AI 設定或可用的問答面板通常 1 次 SQL 讀取。若每人每天開 10 次面板、問 10 題，約 30,000 次讀取與 30,000 次累加，每次累加另以子查詢取得偏好。這是 SQL 次數估算，實際計費列數另計。每人每月最多成功更新兩次提醒。偏好變動、首次搬移和補送另計。Supabase 沿用身分驗證，不新增資料表查詢

每人一列偏好、每月一列用量。近期重送識別碼每月每人最多 4,736 個 ASCII 字元，3,000 人全滿約 13.55 MiB／月，另計資料列與索引

## 實作選擇與限制

- 預算限制 NT$1～1,000,000 的整數，單次估價上限 NT$100（100,000,000 micro），舊版搬移最多 100,000 次並按次數限制總估價。沒有本機顯示快取，重新開啟才讀取其他裝置的改動
- 在規格兩表之外沒有新增表。月列加 `receipts` 欄位記最近 128 個隨機 UUID，避免伺服器已接受但回應遺失時重複累計。超出該月 128 筆保留範圍的遲到重送仍可能重算。真正未送達而跨月的增量，按伺服器收到時的台灣月份計入
- 其他裝置的離線暫存無法從這台刪除。瀏覽器禁止儲存且連線也失敗時，會提示無法暫存。預算或模式更新失敗會提示重試，僅用量增量自動補送

## 交 A 審查

- 隱私頁改文「AI 預設模式、每月預算、提問次數、用量估價和提醒進度會存入帳號（Cloudflare D1），不含問答內容與金鑰。」另說明暫存補送、帳號及本機刪除範圍。刪除對話框同步改為「帳號的 AI 設定與用量，以及本機 AI 金鑰」
- 請 A 審查資料寫入、六表刪除、上述文案及數值上限。無待使用者決定事項。0004 僅寫檔，A 審後須先套用再發佈依賴這兩表的程式，避免舊庫缺表導致刪除批次失敗
