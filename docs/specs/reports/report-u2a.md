# U2a　用自己的 Google 金鑰問 AI 並存進筆記

2026-12-12，Codex B 製作，分支 `codex-u2a`，起點 `d0636ed4`，功能提交 `5e2c98db`。**待獨立審查**。依 [原規格](../notes-u2.md) 與 [12-12 晚間定案](../U2a-AI問答決策筆記.md) 的 C 方案製作。未合併、未部署、未改資料庫結構。僅管理員開啟 dev mode 可見，未開放學生。

## 一、改動檔案

- `src/lib/ai/config.ts` 集中模型、Google 官方來源與查詢日期、思考等級、輸出上限、價格、換算和 CSP 開關。
- `src/lib/ai/key-store.ts` 管理 UID、金鑰、時間、遮罩與 Neon 確認狀態，跨分頁接收變更。
- `src/lib/ai/prompt.ts` 組裝系統指示、題目、更正答案、詳解與問題，提供快捷提問。
- `src/lib/ai/gemini.ts` 瀏覽器直連、取消、錯誤文案、用量解析、截斷及開發用假回答。
- `src/lib/ai/usage.ts` 本機分帳號與台灣月份統計，保存模式、預算與提醒進度。
- `src/components/notes/AISettings.tsx` 處理使用須知、金鑰、預設模式和預算。
- `src/components/notes/AskAI.tsx` 題卡一問一答、Neon 確認、手動切換、估價與存檔。
- `src/components/notes/SettingsQuota.tsx` 在現有設定頁權限檢查與額度區下方接入 AI。
- `src/components/quiz/QuestionCard.tsx` 把已載入的題目交給筆記分頁，不另查題目。
- `src/components/notes/NotesProvider.tsx` 將題目傳到筆記，切題或換帳號時隔離對話。
- `src/components/notes/QuestionNotes.tsx` 將每次選存的問答新增一則，顯示來源，存不下保留回答。
- `src/components/notes/NotesBook.tsx` 收藏本預覽與展開後各則顯示來源。
- `src/lib/notes/actions.ts` 只接受布林 AI 標記，省略時沿用一般筆記。
- `src/lib/notes/repo.ts` 新增、讀取、更新回傳既有 `ai_generated`，編輯不覆寫來源。
- `src/lib/notes/collection.ts` 把符合搜尋的預覽筆記來源一併回傳。
- `src/lib/notes/export.ts` 在 Markdown 每則筆記的建立與更新時間列標示「AI 產生」。
- `src/lib/logout-cleanup.ts` 在 LogoutButton 已呼叫的清理函式中清除金鑰與 Neon 確認。
- `src/components/viewer/ViewerProvider.tsx` 接上首次身分確認、跨頁帳號變更與返回快取頁的身分核對。
- `src/components/ui/DeleteMyData.tsx` 提示刪除範圍，成功後依伺服器確認的 UID 清除本機 AI 紀錄。
- `next.config.ts` 全站新增 connect-src Report-Only，保留既有防嵌入標頭。
- `scripts/test-ai.ts` 自動檢查清除時機、提示、估價、預算及直連行為。
- `docs/specs/U2a-AI問答決策筆記.md` 記錄 C 方案定案和公開前待確認事項。
- `docs/specs/checklist-2026-12-10.md` 只更新分工表下方的狀態。
- `docs/specs/reports/report-u2a.md` 記錄驗收與限制。附件逐檔列在第二節，七份網站說明逐檔列在第七節。

## 二、規格第五節逐項驗收

### 1. 自動測試

執行下列指令，`test-ai` 10 項通過，失敗、略過均為 0。用鎖檔內的 esbuild 處理專案的 TS 匯入，未新增套件。

```sh
node_modules/.pnpm/esbuild@*/node_modules/esbuild/bin/esbuild scripts/test-ai.ts --bundle --platform=node --outfile=/private/tmp/u2a-test.cjs
node --test /private/tmp/u2a-test.cjs
node --experimental-strip-types scripts/test-account-favorites.ts
node --experimental-strip-types scripts/test-notes-format.mjs
node --experimental-strip-types scripts/test-notes-titles.mjs
```

- 四個清除測試分別涵蓋登出、跨頁登出或換帳號、開頁確認訪客或 UID 不符、設定手動清除。另驗證不能跨帳號讀取、只顯示末四碼、延遲通知不清新帳號，以及刪除帳號紀錄時隔離其他帳號。
- 提示測空白和自訂問題、更正、多解與送分、題號、四選項、詳解 3,000 字含多碼位邊界、提問 300 字。正文超過 600 字或 MAX_TOKENS 標截斷，只有思考而無正文提示仍可能收費。
- 驗證思考估價、台灣月份、預算換月保留、80% 和 100% 各一次、同分頁一次一問、取消、錯誤不回顯原文、不重送。檢查 Neon URL、標頭、JSON 與 thinkingLevel。
- U1 回歸測試通過。帳號與收藏 3 項、筆記格式與對比、標題 4 項。Node 有既有 MODULE_TYPELESS_PACKAGE_JSON 提示。

### 2. 畫面、存檔與匯出

`pnpm dev -p 3200 -H 127.0.0.1`，以 `node scripts/shot.mjs --base http://localhost:3200 --out docs/specs/reports --shots /private/tmp/u2a-screens.json` 分兩個寬度截圖。獨立 Chrome profile，本機測試帳號，D1 本機套用既有 U1 結構。22 張均無水平溢出，console errors、exceptions 均為 0。測試用金鑰為虛構值。

| 畫面 | 1440 | 390 |
|---|---|---|
| 設定未啟用 | [u2a-empty-1440.png](u2a-empty-1440.png) | [u2a-empty-390.png](u2a-empty-390.png) |
| 筆記無金鑰 | [u2a-no-key-1440.png](u2a-no-key-1440.png) | [u2a-no-key-390.png](u2a-no-key-390.png) |
| 使用須知 | [u2a-consent-1440.png](u2a-consent-1440.png) | [u2a-consent-390.png](u2a-consent-390.png) |
| 設定已儲存 | [u2a-key-1440.png](u2a-key-1440.png) | [u2a-key-390.png](u2a-key-390.png) |
| 提問與快捷膠囊 | [u2a-ask-1440.png](u2a-ask-1440.png) | [u2a-ask-390.png](u2a-ask-390.png) |
| Neon 金額確認 | [u2a-neon-1440.png](u2a-neon-1440.png) | [u2a-neon-390.png](u2a-neon-390.png) |
| 回答與本次估價 | [u2a-reply-1440.png](u2a-reply-1440.png) | [u2a-reply-390.png](u2a-reply-390.png) |
| 截斷 | [u2a-truncated-1440.png](u2a-truncated-1440.png) | [u2a-truncated-390.png](u2a-truncated-390.png) |
| 429 | [u2a-429-1440.png](u2a-429-1440.png) | [u2a-429-390.png](u2a-429-390.png) |
| 存檔後標記 | [u2a-saved-1440.png](u2a-saved-1440.png) | [u2a-saved-390.png](u2a-saved-390.png) |
| 收藏本筆記 | [u2a-book-1440.png](u2a-book-1440.png) | [u2a-book-390.png](u2a-book-390.png) |

另實測存進本機 D1、編輯後重讀及收藏本標記。從收藏本按匯出取得 [u2a-export.md](u2a-export.md)，含 AI 標記和問答，不含金鑰。沿用 U1 的 8 KiB 原文、每人預設 1 MiB 壓縮容量和交易內檢查，未另製作滿額帳號實測。

補測 Neon 確認後記住選擇、接續截斷、429、切快速，等待後未自動重送，再按提問可取消。預算測試以 NT$1 為預算，本機預填 NT$0.77，Chrome 截取四次使用者操作觸發的 Hydrogen 請求，各回傳模擬用量 123 輸入與 333 輸出，累計至 NT$1.113296。80% 與 100% 各出現一次，超過後仍能提問，手動清金鑰後預算和統計仍在。`?aimock=1` 的示範成本不計入當月。

開發用假回答依序為正常、截斷、429。依工作流程未跑 Next 整站 build。對實際呼叫模組做 production 常數折疊及壓縮，grep 結果分別為 **0、1**，確認此模組已移除測試分支且保留正式呼叫。部署前仍可由 A 對最終產物複查。

```sh
node_modules/.pnpm/esbuild@*/node_modules/esbuild/bin/esbuild src/lib/ai/gemini.ts --bundle --platform=browser --define:process.env.NODE_ENV='"production"' --minify --outfile=/private/tmp/u2a-prod.js
grep -Ec 'aimock|這是測試回答|mockCount' /private/tmp/u2a-prod.js
grep -c 'generateContent' /private/tmp/u2a-prod.js
```

### 3. 登出與重新登入

在專用 Chrome profile 用本機 Supabase 測試端點與虛構管理員跑實際登入按鈕、callback、ViewerProvider、設定、作答、登出與重新登入。待補送作答時走「直接登出」。僅記錄 `Boolean(localStorage.getItem("ai:gemini-key:v1"))`，不印原值。

| 步驟 | 本機金鑰存在 | 畫面 |
|---|---|---|
| 尚未貼金鑰 | false | 未設定 |
| 貼入、同意並啟用 | true | ••••1234 |
| 作答存檔後回首頁，登出前 | true | 已登入 |
| 登出後重開設定 | false | AI 設定隱藏 |
| 同一帳號再登入 | false | AI 設定可見，未設定 |

真實 Supabase 專案另測 Google OAuth 整頁導向到登入畫面即止。沒有使用個人帳密或對正式 Supabase 寫入。跨分頁登出和切換 UID 另由單元測試覆蓋，未用兩個真實帳號互切。

### 4. 關閉 dev mode

相同測試帳號設 `devmode=0` 後重載，`/settings` 找不到 `#ai`。`/chapters/411/quiz?aimock=1` 作答後的問 AI 和筆記入口均為 false。假回答參數無法開啟權限。

### 5. CSP 與全站連線盤點

用 `rg` 檢查 src、public 的 fetch、XMLHttpRequest、WebSocket、sendBeacon、Worker、Supabase client 與外部網址。核對實際 dev 回應標頭，`CSP_ENFORCE=false`，未設遠端回報位置。

```http
Content-Security-Policy: frame-ancestors 'self'
Content-Security-Policy-Report-Only: connect-src 'self' https://pmeiwcksmjjnihyvuqqt.supabase.co wss://pmeiwcksmjjnihyvuqqt.supabase.co https://generativelanguage.googleapis.com
```

| 目的地 | 呼叫處與處理 |
|---|---|
| 同源 `/api/me`、`/api/tables/*`、頁面路由與 `/_next/*` | ViewerProvider、模擬考身分確認、表格、RSC、prefetch、server actions 和本機 HMR WebSocket，沿用 self |
| 同源 `/quiz-index.json?v=…`、`/content-data/papers/*`、`/content-data/disease-tags.json`、`/knowledge-data/disease-tag-articles.json` | 題目索引、接續練習、疾病索引 |
| 同源搜尋 Worker、`/search-data/*`、`/knowledge-data/search.json` | local-search/client.ts 建立 Worker，由 search.worker.ts 取搜尋包。Worker 另有執行環境，文件 connect-src 無法保證限制它所有的請求 |
| `https://pmeiwcksmjjnihyvuqqt.supabase.co`、對應 wss | Supabase Auth 與 SDK 專案來源，保留 Realtime 來源。由 NEXT_PUBLIC_SUPABASE_URL 推導。測試環境改成本機 127.0.0.1:3219 的 http 與 ws |
| `https://accounts.google.com` | 由 Supabase `/auth/v1/authorize` 導向 `/o/oauth2/v2/auth`、`/v3/signin/identifier`。屬整頁導向，不加入 connect-src |
| `https://generativelanguage.googleapis.com` | gemini.ts 直連 `/v1beta/models/<id>:generateContent`。OPTIONS 不帶金鑰，POST 僅用 x-goog-api-key，禁止轉址，省略 cookies |
| Cloudflare 分析與其他外部連線 | 程式內未見另行設定的分析 beacon、其他外站 XHR、sendBeacon 或 WebSocket。若邊緣注入同源 `/cdn-cgi/rum` 已含於 self。開發環境看不到正式站注入行為，未放寬其他網域 |
| `https://assets.local`、伺服器 proxy 和資料存取 | Worker ASSETS binding 或伺服器內部請求，非瀏覽器目的地 |

Chrome 在開頁前啟用 CDP Log、Network、Runtime，監看 security 日誌、console 與 `securitypolicyviolation`。非 mock 的 Gemini 網路檢查在 CDP Fetch 攔截 OPTIONS 和 POST 並模擬回覆，未把測試金鑰送到 Google。檢查其餘請求未見測試金鑰。這項測試涵蓋瀏覽器 CSP 和請求組裝，未驗證 Google 實際權限、CORS、模型輸出或計費。

| 路線 | 操作 | CSP 違規 |
|---|---|---|
| 首頁 `/` | 登入後首頁、登出 | 0 |
| 章節 `/chapters/411` | 開頁 | 0 |
| 章節作答 `/chapters/411/quiz` | 測試登入、作答揭曉、筆記分頁 | 0 |
| 知識 `/learn/abg` | 開頁 | 0 |
| 搜尋 `/search?q=心臟` | Worker 搜尋，取得 755 筆 | 0 |
| 比較表 `/tables/tbl_virology_hepatitis_comparison` | 開頁 | 0 |
| 收藏本 `/favorites?tab=notes` | 展開、匯出 | 0 |
| 統計 `/stats` | 開頁 | 0 |
| 設定 `/settings` | 同意、儲存、預算、清除、關閉 DEV | 0 |
| 登入 | 真實 Google 登入頁前段及本機模擬授權回站分開測 | 0 |
| 筆記存檔 | 新增、編輯、重新載入 | 0 |
| 問 AI | 假回答、取消、429 與攔截直連 | 0 |

Report-Only **不會阻擋**。即使改強制，connect-src 也只限制部分傳送方式，同源腳本仍有機會讀取 localStorage。沒有收緊 script-src。Next 需要行內腳本，使用 nonce 會讓靜態頁變動態並增加 Worker CPU。本包沒有新增 API route、伺服器金鑰或錯誤原文記錄。

### 6. 專案檢查、說明頁與隱私草稿

檢查結果見第三、四、七節。下列為供審查的隱私文字，**未修改正式隱私頁**。

> AI 問答為選用的進階功能。金鑰只保存在這台裝置的瀏覽器，登出會清除。提問時，瀏覽器將金鑰、題目、選項、公布答案、詳解及問題直接傳給 Google。本站伺服器不接收金鑰。免費服務的內容可能由 Google 用於改善產品及人工審閱，請勿輸入病人資料、個資或機密。只有按「存進筆記」後，問答才會存入本站帳號，並可匯出或刪除。本機按帳號保存模式、預算與當月用量估價，登出或換金鑰保留。刪除所有紀錄會清除帳號筆記與這台裝置該帳號的 AI 資料，其他裝置和 Google 的資料需另行管理。費用以 Google 帳單為準。


## 三、程式檢查

| 指令 | 結果 |
|---|---|
| `pnpm lint` | 結束碼 0，0 error，僅 `scripts/table-merge.mjs:34` 既有 normalizeCell 未使用 warning |
| `npx tsc --noEmit` | 結束碼 0，無錯誤。於 dev 產生路由型別後執行 |
| `node scripts/check-ui.mjs` | 結束碼 0，沒有增加，深色模式兩組宣告一致 |
| `git diff --check` | 無空白錯誤 |

結束時已停止 3200 dev server 和 3219 本機測試端點，移除本 worktree 的 `.next`。

## 四、3,000 人用量

- 開啟已載入的問答、提問、切模式、估價與更新預算，新增本站請求 0、Supabase 查詢 0、D1 讀寫 0。每按一次提問最多一個 Google POST，可能另有 CORS 預檢，無自動降級重送。
- 假設 10% 使用者每天各存 5 則，300 × 5 = 1,500 次既有 saveNote action。每次寫 notes 與 trigger 維護 note_usage 各一列，合計約 3,000 列／日，另計索引。每次查兩項設定、至多一筆例外、寫入條件與回傳各讀一次用量，按 5 列估約 7,500 列／日，不含索引、trigger 內部掃描與失敗重試。每人預設容量不變。
- 若以上全是 U1 之外的額外存檔，U1 原估約 2,030 萬讀、3 萬寫／日，另加上述量。更多已存筆記會增加列表、篩選與匯出時實際讀取列數。
- `node scripts/supabase-usage-audit.mjs --strict` 通過，白名單外沒有任何內容表或未分類 Supabase 呼叫。儲存沿用 U1 身分檢查，無新增 Supabase 查詢或 D1 migration。

## 五、與原規格不同處及原因

1. 依使用者定案與 [Google 模型](https://ai.google.dev/gemini-api/docs/models)、[思考設定](https://ai.google.dev/gemini-api/docs/thinking?generate-content=true)、[generateContent](https://ai.google.dev/api/generate-content) 改用 thinkingLevel，快速 `gemini-4-hydrogen` MEDIUM 1,924，仔細 `gemini-4-neon` HIGH 2,948，均含思考。原 900 可能在正文前用完。系統指示未另設字數上限。
2. 依 [Google 標準價格](https://ai.google.dev/gemini-api/docs/pricing) 和匯率 32，以輸入 1,500、正文 700、假設思考 1,024／2,048 tokens 估 NT$0.49／1.46。Neon 送出前提示約 NT$1.5～2，可能更高。這是估價，思考量會變動。依 C 方案不判斷訂閱、不承諾免費、不試打金鑰。錯誤由學生選快速後自行再送。
3. 新增進階使用須知和 Neon 金額確認。每次存入或換金鑰都確認須知。Neon 勾選後同一把金鑰可略過，清除、登出或換金鑰後再問。預算預設 NT$300，可調正整數。估價以 Google 回傳用量含思考按牌價累計，未扣免費額度與抵用金。沒取得用量或取消時可能低估。80%、100% 各提醒一次，無硬性停用。更新預算不重複已提醒門檻。
4. 沿用設定頁的 SettingsQuota 與登出清理共用函式，未直接改 page.tsx 或 LogoutButton。另保留獨立管理員 DEV 顯示條件，避免 U1 單獨公開時帶出 AI。刪除所有紀錄成功後清該帳號本機用量、設定及金鑰。
5. 使用 U1 小標、列點及粗體做分項對照，不加 Markdown 表格、連續追問、其他廠商或 U2b 教學。

## 六、待 A 與使用者確認的事

- A 獨立審金鑰流向、登出、帳號切換和標頭。另請 Neon high 看 `src/lib/ai/prompt.ts` 的考選部答案優先、更正與送分規則。B 未自行簽核。
- DEV 真實金鑰試用待使用者本人進行。建議同一組一般題、比較題、更正題測兩模式，記錄等待時間、實際用量、截斷與沒有正文的比例。單次估價與預算只涵蓋本機拿到用量的請求，同時使用多分頁可能有競寫，不能當成 Google 帳務上限。
- 依 [Gemini API 條款](https://ai.google.dev/gemini-api/terms) 與 [金鑰安全說明](https://ai.google.dev/gemini-api/docs/api-key)，公開前確認可能有未成年人使用的網站、學生自備金鑰、使用目的和本機儲存風險。勾選年滿 18 歲只屬聲明，未做年齡查驗。此版僅供 DEV 測試。
- A 在使用者測過、核對實際登入回站、邊緣分析與正式產物後，另決定是否將 `CSP_ENFORCE` 切 true。本次維持 false，不改正式隱私頁。

## 七、文件同步

`node scripts/docs-sync-check.mjs` 輸出「文件對應：共 68 頁，0 項需修正」，下列說明與連帶頁面已更新。

- `docs/網站/收藏/個人筆記.md` 補支援頁面表、提問、限制、儲存與用量。
- `docs/網站/收藏/收藏本.md` 補列表及匯出來源標示。
- `docs/網站/同步/只存這台裝置的資料.md` 補支援頁面表、金鑰、預算與清理時機。
- `docs/網站/同步/跟帳號走的資料.md` 區分已存筆記與本機資料。
- `docs/網站/基本運作/刪除我的資料.md` 說明 D1 筆記與本機 AI 清除範圍。
- `docs/網站/基本運作/登入.md` 補登出時的清除與保留項目。
- `docs/網站/基本運作/額度與容量.md` 區分筆記容量與本機費用提醒。

## 審查

2026-12-13 Opus（A，非製作者）。**通過，附條件**（條件不擋合併，擋「開放給學生」與「CSP 改強制」）

| 項目 | 結果 |
|---|---|
| 金鑰只在瀏覽器 | 通過：`key-store.ts` 只存 localStorage（綁 UID）；React 只拿遮罩狀態；`gemini.ts` 直連 Google，`x-goog-api-key` 標頭、`credentials: "omit"`、`redirect: "error"`；server action `saveNote` 只多一個布林 `aiGenerated`，沒有金鑰參數；輸入框 password＋autoComplete off |
| 四種清除時機 | 通過：登出（`clearLocalActivityOnLogout` 兩條路都清）、跨分頁換帳號（`reconcileKey` 帶 previous，不誤刪新帳號）、開頁 UID 不符或訪客、設定手動清除；刪除我的資料另清本機用量；`test-ai` 重跑 10/10 |
| CSP 只記錄 | 通過：`CSP_ENFORCE=false` 時 `frame-ancestors` 照舊，connect-src 走 Report-Only；強制時合成一條，不互相覆蓋 |
| dev mode 外看不到 | 通過：`AISettings`、`AskAI` 都要 `admin && devMode`；`?aimock=1` 包在 `NODE_ENV === "development"`，正式產物會被移除 |
| 用量 | 通過：問 AI 0 本站請求；存檔沿用 U1 |
| 截圖 | 抽看 reply-1440、consent-390，正常 |

條件：

1. **CSP 改強制前**：部署後在正式站 quiz.rnhighpass.com（含 exam.rnhighpass.com）開 DevTools console，走首頁、作答、知識頁、搜尋、登入、設定，確認沒有 `[Report Only] Refused to connect`（Report-Only 沒設回報網址，只看得到 console）。特別注意 Cloudflare 分析 beacon
2. **提示詞醫學面**：`src/lib/ai/prompt.ts` 的「以考選部答案為準、更正、複數正解、送分」交 Neon high 看
3. **開放學生前**：使用者用自己的金鑰在 dev mode 實測兩模式；未成年使用與 Gemini 條款（report 第六節）由使用者決定；隱私頁正式文字另包改

## 提示詞醫學面（Neon）

2026-12-13，針對 [prompt.ts](../../../src/lib/ai/prompt.ts) 對照 [notes-u2.md](../notes-u2.md) 第 2.4 節、[quiz-utils.ts](../../../src/lib/quiz-utils.ts)（`parseAcceptedAnswers`、`isBonusAnswer`）及全題庫 9,210 題（`public/content-data/papers/*.json`，與 `chapters/*.json` 一致）實際 `answer` 格式進行醫學與考試面審查。

全題庫 `answer` 分布：單一選項 9,145 題、更正題 8 題（`A(原為C)` 3、`B(原為A)` 1、`C(原為B)` 1、`C(原為D)` 1、`C(原給D)` 1、`D(原為C)` 1）、複數正解 33 題（`A or B` 7、`A or D` 7、`C or D` 6、`B or D` 6、`B or C` 3、`A or C` 2、`B OR D` 1、`B or C or D` 1）、送分題 24 題（全為 `"送分"`）。`quiz-utils.ts` 對全題庫 9,210 題之 `isValidQuestionAnswer` 失效 0 筆、`shortcuts()` 空白 0 筆；詳解最長 1,068 字（`110-2_MS_031`），未觸及 3,000 字截斷。

### 抽樣實測 `prompt(q, "")` JSON 對照（3 題更正題、2 題送分題）

| 類型 | 題號（ID） | `考選部答案` 原值 | `quiz-utils` 解析 | `shortcuts()` | `prompt(q, "")` 關鍵檢視 |
|---|---|---|---|---|---|
| 更正題 | 106-2 內外 第 30 題（`106-2_MS_030`） | `"C(原給D)"` | `["C"]` / bonus=`false` | C 為「為什麼答案是（C）？」，其餘「為什麼不是」 | JSON 保留 `"C(原給D)"` 與詳解更正說明；「原給」非「原為」，系統指示未明講括號前才是最終正解 |
| 更正題 | 112-2 基醫 第 43 題（`112-2_BM_043`） | `"C(原為B)"` | `["C"]` / bonus=`false` | C 為「為什麼答案是（C）？」，其餘「為什麼不是」 | JSON 保留 `"C(原為B)"` 與詳解更正說明；`學生問題` 為「請解釋這題為什麼選這個答案」 |
| 更正題 | 115-3 基醫 第 10 題（`115-3_BM_010`） | `"D(原為C)"` | `["D"]` / bonus=`false` | D 為「為什麼答案是（D）？」，其餘「為什麼不是」 | JSON 保留 `"D(原為C)"` 與詳解更正說明；詳解末附 AI 盲測爭議段 |
| 送分題 | 106-2 內外 第 27 題（`106-2_MS_027`） | `"送分"` | `[]` / bonus=`true` | `["為什麼這題送分？"]` | **矛盾**：`考選部答案` 為 `"送分"`，但留白時 `學生問題` 卻送出 `"請解釋這題為什麼選這個答案"` |
| 送分題 | 115-3 精社 第 37 題（`115-3_PC_037`） | `"送分"` | `[]` / bonus=`true` | `["為什麼這題送分？"]` | **矛盾**：詳解內載「原公布答案為（A），考選部更正為一律給分」，留白提問「為什麼選這個答案」易誘導 AI 硬替原答案 A 背書 |

### 逐條審查

1. **角色定位、繁體台灣用語與快捷提問語氣（`system` 第 7、9 行；`shortcuts()`）**：**通過**。定位為「護理師國考的家教」、限定繁體中文（台灣用語）並可附英文醫學名詞、快捷問題皆屬純考題解析語氣，不會誘導成臨床處置指示。
2. **「以考選部公布答案為準」與舊題新指引／修法處理（`system` 第 8 行）**：**建議改成…**
   - 現況雖已要求「先說明該答案為什麼成立，若有爭議，另起一行簡短說明，不要改口說答案錯」，但題庫涵蓋 105–115 年試題，實存多題與現行指引或修法不同（如 `105-1_BM_058` Digoxin 治療地位、`105-1_OP_054` NRP 胎便抽吸、`106-1_OP_068` PKU 飲食年限、`106-2_makeup_PC_077` 成年年齡修法），且許多題目 `現有詳解` 末尾附有「【值得注意的選項（AI生成僅供參考）】」爭議檢視。
   - **建議改成**：「以考選部公布的最終答案為準。先說明當年該答案為何成立；若有學理爭議，或現行臨床指引、台灣法規已更新，另起一行簡短加註，不要改口說考選部答案錯，也不要被詳解中的爭議討論帶離公布答案。」
3. **更正答案的解析與提示詞（`quiz-utils.ts`、`prompt.ts` 第 8、33 行）**：**解析與快捷膠囊通過；系統指示建議改成…**
   - `CORRECTION_ANSWER_RE`（`/^([A-D])\s*[(（]原/i`）對全題庫 8 題更正題（含 `C(原給D)` 與 `C(原為B)`）全數正確解析；但 `system` 僅寫「注意更正、複數正解及送分說明」，未定義格式語意，且全題庫中有 2 題更正題（`110-2_FA_065`、`113-3_PC_039`）詳解未寫明原公布選項，僅能由 `A(原為C)` 判斷，快速模式有誤讀為雙解或反讀前後順序的風險。
   - **建議改成**：在 `system` 明寫「答案如 `C(原為B)`、`C(原給D)` 時，括號前才是考選部最終更正正解，括號內為已撤銷之原公布答案，應以更正後正解說明，並簡述原答案為何不成立。」（另備註：目前題庫無「更正為複數正解」格式，未來若出現如 `A or B(原為A)`，`quiz-utils.ts` 的 `CORRECTION_ANSWER_RE` 須同步擴充。）
4. **複數正解的解析、系統指示與留白預設提問（`quiz-utils.ts`、`prompt.ts` 第 5、8、25 行）**：**解析與快捷膠囊通過；系統指示與預設提問建議改成…**
   - `OPTION_LIST_ANSWER_RE` 對全題庫 33 題複數正解（含大小寫 `B OR D` 及三解 `B or C or D`）皆正確解析，快捷膠囊亦能標出所有正解；但 `system` 使用單數「該答案」且未交代多解答法，留白提問又寫「為什麼選**這個答案**」，易讓模型只挑其一並否定其他考選部採計正解。
   - **建議改成**：
     - `system` 補明：「答案為 `A or B`、`B or C or D` 等複數正解時，所列選項均為考選部採計正解，須分別說明各正解為何成立及形成多解的原因，不可只挑一個而稱其他正解錯誤。」
     - `prompt.ts` 依題型產生預設問題（如 `defaultQuestionFor(answer)`）：複數正解留白時改為 `"請解釋這題為什麼這些選項都算正解"`。
5. **送分題的解析、快捷膠囊、`prompt()` 留白提問與系統指示（`quiz-utils.ts`、`prompt.ts` 第 5、8、19、25 行）**：**解析與快捷膠囊通過；留白提問與系統指示建議改成…（高優先）**
   - `isBonusAnswer()` 與 `shortcuts()` 對全題庫 24 題送分題均正確分流；但如上表抽樣所示，送分題留白呼叫 `prompt(q, "")` 時，JSON 同時出現 `"考選部答案": "送分"` 與 `"學生問題": "請解釋這題為什麼選這個答案"`（對應畫面「留白會直接解釋正解」），語意直接衝突，且在「不要改口說答案錯」規則下容易誘使 AI 硬選一個唯一正解。
   - **建議改成**：
     - `prompt.ts` 在 `isBonusAnswer(q.answer)` 為 `true` 時，將留白預設提問改為 `"請解釋這題為什麼送分"`（`AskAI.tsx` 留白送出與下方提示文案同步區分）。
     - `system` 補明：「答案標示送分或一律給分時，第一行直接說明本題一律給分（無單一正解）及送分原因，再整理應記住的考點，不要硬選單一正解。」
6. **臨床建議免責與防編造數值用語（`system` 第 11、14 行）**：**防編造方向通過；免責範圍與語氣建議改成…**
   - 第 11 行僅寫「僅供考試學習，不提供個人診療建議」並與排版規則併在同一句，權重偏弱。目標對象為護生與護理考生（不少人在實習或臨床工作），「診療」易被理解為醫師診斷治療，未涵蓋**實際臨床照護、給藥與護理處置決策**，也未交代學生拿真實病人數值或自身症狀提問時的回應邊界。第 14 行「不編造數字或劑量」則未涵蓋護理國考常考的檢驗參考值與法規標準。
   - **建議改成**：
     - 將免責規則獨立成行並對齊 `AISettings.tsx`：「僅供考試學習，說明時以考題與教科書原則表述，不提供個人醫療或實際臨床照護、用藥決策建議；若學生詢問真實病人處置或自身健康狀況，請明確婉拒並提醒遵循醫囑、院內規範或就醫諮詢。」
     - 第 14 行改為：「不確定就直說不確定，不編造劑量、檢驗參考值、生命徵象標準或法規條文。」
7. **純文字附圖題防臆測（`prompt()` 資料組裝與 `system`）**：**建議改成…**
   - 全題庫共有 12 題含考卷掃描圖（其中 10 題如 `105-2_BM_024`、`108-2_OP_031` 之 `選項` A–D 均為空字串 `""`），`prompt()` 目前未傳圖片也未標註缺圖，學生追問心電圖、胎心音監測或曲線標記時，模型可能臆測圖面內容。
   - **建議改成**：在 `system` 補一句「若題幹提及『如圖／下圖』或選項為空白，表示系統未提供圖片，只能依現有詳解說明，不可臆測圖中未描述的波形、標記或選項文字。」（可選：於 `prompt()` 遇掃描圖或空選項時一並在 JSON 加註未附圖提示。）

### 小結

- `quiz-utils.ts` 的答案解析與 `shortcuts()` 邏輯在全題庫 9,210 題均正確無誤，不擋 DEV 內部試用。
- **開放學生前建議優先修補**第 5 條（送分題留白提問矛盾與送分答法）、第 6 條（擴大並獨立臨床照護與真實病人免責界線）及第 2–4 條（將更正格式、複數正解與舊題新指引寫清楚），第 7 條（附圖題防臆測）可併同調整 `system` 一次補齊。
