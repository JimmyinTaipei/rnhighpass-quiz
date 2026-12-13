# L-1 筆記與 AI 問答開放準備（交 Codex Astra high）

> 建立：2026-12-13 Opus。使用者 12-13 決定：**U1 筆記、U2 AI 問答照「發布時開放」規劃**，除非使用者在發布前喊暫停
> 這包只把「開放」準備好，**開關維持 false**；發布當天由 A 把開關改 true 再部署（喊暫停就不改，其他東西照樣上線也無害）
> 前情：[personal-notes-u1](personal-notes-u1.md)、[notes-u2](notes-u2.md)、[report-u2a](reports/report-u2a.md)（審查條件與 Neon 提示詞審查）、[U2a 決策筆記](U2a-AI問答決策筆記.md)

## 一、要做

### 1. 兩個開關

- 筆記已有 `src/lib/notes/config.ts` 的 `NOTES_PUBLIC`。新增 `src/lib/ai/config.ts` 的 `AI_PUBLIC = false`
- 規則：`NOTES_PUBLIC` true → 登入的人都能用筆記；`AI_PUBLIC` true 且 `NOTES_PUBLIC` true → 登入的人都能用 AI 問答（AI 回答要存進筆記，筆記沒開就不開 AI）。false 時維持現在的「管理員＋dev mode」
- 會動到：`AISettings.tsx`、`AskAI.tsx`、`NotesProvider.tsx`、`DeleteMyData.tsx`（刪除說明的那句）、`src/lib/notes/access.ts`；未登入維持登入說明（[未登入能做什麼](../網站/基本運作/未登入能做什麼.md)）
- 驗收：dev 環境暫時把兩個開關改 true 截圖（不 commit true），一般帳號（非管理員、dev mode 關）看得到；未登入看到登入說明；改回 false 後一般帳號看不到

### 2. U2b 金鑰教學頁

- 路由 `/guide/ai-key`；設定頁 AI 區、使用須知視窗各放一個「怎麼申請金鑰」連結
- 內容（依 Google 官方文件當下寫法，來源網址與查詢日期寫在頁尾，不憑印象）：
   1. 到 Google AI Studio 建立金鑰（附步驟，不放截圖也可以，放的話用自己截的）
   2. **把金鑰限制在本站網址**（HTTP referrer：`https://quiz.rnhighpass.com/*`）與只開 Generative Language API；這是最重要的一步，寫在最前面的提醒框
   3. 免費方案與付費方案的差別：免費的內容可能被 Google 用於改善產品；付費才有隱私保障，費用以 Google 帳單為準
   4. 在 Google Cloud 設預算提醒（站內的月預算只是估價）
   5. 金鑰外流怎麼辦：到 AI Studio 刪除重建，再回本站設定頁換新的
   6. 常見錯誤：400／401 金鑰錯、403 網址限制或沒開付費、429 額度
- 用語給護理系學生看得懂，不寫程式名詞；樣式照設計規範

### 3. 隱私頁

- `src/app/(site)/privacy/page.tsx` 新增兩段：個人筆記（存在哪：Cloudflare D1；誰看得到：只有自己；額度可能調整；刪除我的資料會一起刪；備份 30 天）與 AI 問答（用 report-u2a 第二節第 6 點的草稿，對照最終行為修正）
- 這兩段**跟著開關顯示**：開關 false 時不顯示（避免寫了還沒開放的功能）

### 4. 文件與更新紀錄

- 說明頁：個人筆記、只存這台裝置的資料、刪除我的資料、未登入能做什麼（「支援的頁面」表照實改）
- `src/data/changelog.ts` **不加**（發布當天整份清空只留「正式上線」）

## 二、不做

- 不改 CSP_ENFORCE（等使用者實測，A 另外改）
- 不改提示詞（U2a-2 已處理）、不改 D1 schema、不加新查詢
- 不做年齡查驗（維持使用須知的 18 歲聲明）

## 三、3,000 人用量

照 U1 規格第 206 行起的估算（開放後每人每天 5 則筆記，偏高估）；AI 問答本站 0 請求。report 寫一段「開放後 D1 讀寫量」對照 Cloudflare D1 Paid 額度

## 四、驗收

lint、tsc、check-ui、`supabase-usage-audit --strict`、`scripts/test-ai.ts`、docs-sync-check；截圖 1440＋390：教學頁、隱私頁（開關 true 時）、一般帳號的設定頁 AI 區與筆記分頁

## 五、熱點檔與環境

worktree `../rnhighpass-quiz-h`、分支 `codex-l1`、port 3400。熱點：`src/components/notes/*`、`src/lib/ai/config.ts`、`privacy/page.tsx`。這包登入與權限相關，**要 A 審（非製作者）**
