# U1 個人筆記（第一版）規格

> 建立：2026-12-12 Opus；使用者同日決定四件事（見第一節）
> 上層規劃：[personal-notes-plan](../../specs/personal-notes-plan.md)（第三、四、十、十一節）；這份是 U1 第一版的製作單，和規劃衝突時以這份為準
> 製作：Astra 6.3 high；審查：Opus（有資料讀寫、刪除、登入，**一定要非製作者審**，agent-workflow 第八節第 4 點）
> 公開：**只在 dev mode**（admin＋開關）看得到；使用者測夠了說可以，才改一個常數開給學生（第三節）

## 一、使用者 12-12 決定

| # | 問題 | 決定 |
|---|---|---|
| 1 | 存哪裡 | **Cloudflare D1** 新資料庫 `rnhighpass-notes`，綁主站 Worker；製作期間只用本機模擬 D1，**線上資料庫由 Opus 在部署前建立** |
| 2 | 第一版範圍 | 題目筆記＋收藏本「筆記」分頁＋額度顯示＋匯出 Markdown。知識頁段落、表格、自由筆記放第二版 |
| 3 | 格式 | 粗體、列點、4 色字（預設字色＋紅、藍、綠）；不做手寫、不放圖 |
| 4 | 一題幾則 | **可以多則**，每則各自有時間；之後 U2 的 AI 回答各存一則並標「AI 產生」 |

沿用之前的決定：只給登入者（未登入看到「登入後可以寫筆記」，不存本機）；每人 1 MB（壓縮後）、每則 8 KB；額度數字不寫死（`note_settings`）；調小時超過的人變唯讀、不刪資料

## 二、範圍

### 做

1. **U1-0 底層**：D1 schema、資料存取層、server actions、本機 dev 能連到模擬 D1、「刪除我的所有紀錄」一併刪筆記
2. **U1-a 題目筆記**：題目詳解區改分頁 `[詳解][筆記]`；筆記清單＋所見即所得編輯器；有筆記時分頁顯示「筆記 •」
3. **U1-c 收藏本「筆記」分頁＋額度＋匯出**：依科目篩選、依更新時間排序、搜尋；額度顯示（收藏本頂端、設定頁）；匯出 Markdown

### 不做（第二版以後）

- 知識頁段落、表格、自由筆記（U1-b）；schema 的 `target_type` 先留這幾種值，程式只用 `question`
- AI 問答（U2）、螢光筆（K3）、留言（U3）
- 每日備份 Worker 納入 D1（第一版靠 D1 Time Travel，Workers Paid 可回復 30 天內任一時間點；寫進隱私頁之前先問 Opus）
- 公告調整額度的 30 天機制的 UI（第一版只做「超過上限變唯讀」的判斷與提示）
- 模擬考站（`SITE_MODE=mock`）完全不出現筆記

## 三、開關（dev mode）

1. 新增 `src/lib/notes/config.ts`：`export const NOTES_PUBLIC = false;`
2. 伺服器端判斷 `canUseNotes()`：
   - `NOTES_PUBLIC === false` → 必須 `getDevMode() === true`（admin＋開關）
   - `NOTES_PUBLIC === true` → 必須已登入
   - `SITE_MODE === "mock"` 一律 false
3. **每一個 notes server action 開頭都要檢查 `canUseNotes()`**，不能只藏 UI。不符合回 `{ ok: false, reason: "not_allowed" }`，不碰 D1
4. 前端：`canUseNotes` 為 false 時，題目區完全不出現分頁列（維持現在的樣子）、收藏本不出現「筆記」分頁、設定頁不出現額度列
5. 為了之後開放時不用再改 UI：`NOTES_PUBLIC` 為 true 且未登入時，「筆記」分頁內顯示「登入後可以寫筆記」＋登入按鈕（沿用既有登入提示元件與文案風格，見 [登入提示](../../網站/提示/登入提示.md)）。這段要做，但第一版不會被看到；驗收用 `/dev/notes` 預覽

## 四、資料（D1）

### 1. 設定

- `wrangler.jsonc` 主站（不是 `env.exam`）加：
  ```jsonc
  "d1_databases": [{ "binding": "NOTES_DB", "database_name": "rnhighpass-notes", "database_id": "TODO-OPUS-部署前填", "migrations_dir": "database/d1-notes/migrations" }]
  ```
  `database_id` 留佔位字串，Astra **不要**執行 `wrangler d1 create`、不要碰線上資料庫
- migration 放 `database/d1-notes/migrations/0001_init.sql`；本機用 `npx wrangler d1 migrations apply rnhighpass-notes --local`
- 型別：`cloudflare-env.d.ts`（或專案現有的 env 型別檔）加 `NOTES_DB: D1Database`

### 2. 本機 dev 怎麼連到 D1

現在 `next.config.ts` 沒有 `initOpenNextCloudflareForDev()`，`next dev` 拿不到任何綁定（`src/lib/public-data.ts` 靠 try/catch 退回讀硬碟）

1. 加 `initOpenNextCloudflareForDev()`（OpenNext 官方做法），讓 `getCloudflareContext().env.NOTES_DB` 在 dev 指向本機模擬 D1（`.wrangler/state`）
2. **不能改變現有 dev 行為**：加了之後 `ASSETS` 在 dev 也可能存在，`public-data.ts` 會改走 ASSETS 而 `.open-next/assets` 不存在 → 要確認首頁、章節頁、知識頁、搜尋在 dev 照常（必要時 `public-data.ts` 在 `NODE_ENV === "development"` 時直接讀硬碟）。驗收要附這幾頁 dev 截圖
3. 若 1、2 無法兼顧，停下來回報（第三節第 3 點的情況），不要自己換做法

### 3. 表（`0001_init.sql`）

```sql
CREATE TABLE notes (
  id           TEXT PRIMARY KEY,          -- crypto.randomUUID()
  user_id      TEXT NOT NULL,             -- Supabase auth user id
  target_type  TEXT NOT NULL CHECK (target_type IN ('question','kb','table','free')),
  target_id    TEXT NOT NULL,             -- question 用題目 id；free 用 ''
  subject      TEXT,                      -- 題目所屬科目代碼（收藏本篩選用，寫入時由伺服器從靜態資料查，不信任前端）
  body_gz      BLOB NOT NULL,             -- 內文（第五節格式）gzip 後
  body_bytes   INTEGER NOT NULL,          -- 壓縮後大小，算額度用
  ai_generated INTEGER NOT NULL DEFAULT 0,-- U2 用，第一版一律 0
  created_at   INTEGER NOT NULL,          -- epoch ms
  updated_at   INTEGER NOT NULL
);
CREATE INDEX notes_user_target  ON notes(user_id, target_type, target_id);
CREATE INDEX notes_user_updated ON notes(user_id, updated_at DESC);

CREATE TABLE note_usage (
  user_id TEXT PRIMARY KEY,
  bytes   INTEGER NOT NULL DEFAULT 0,     -- 壓縮後合計
  count   INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE note_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT INTO note_settings VALUES ('quota_bytes','1048576'), ('note_max_bytes','8192');

CREATE TABLE note_quota_overrides (user_id TEXT PRIMARY KEY, quota_bytes INTEGER NOT NULL);
```

- 欄位名稱可微調，但要保留：每列帶 `user_id`、壓縮後大小、彙總表、設定表、個人例外表
- `note_max_bytes` 算的是**未壓縮** UTF-8 位元組（8 KB ≈ 2,500 字），額度算**壓縮後**

### 4. 存取規則（審查重點）

1. 全部讀寫放 `src/lib/notes/`（例：`db.ts` 取 binding、`repo.ts` SQL、`actions.ts` server actions、`format.ts` 解析／轉換、`quota.ts` 估算）
2. `user_id` **只從伺服器取**：每個 action 先 `getCurrentUser()`，拿不到回 `not_logged_in`。**每一條 SQL 都帶 `WHERE user_id = ?`**（含更新、刪除），不接受前端傳 user_id
3. 新增／修改／刪除筆記和 `note_usage` 要在同一個 `db.batch([...])` 裡（D1 batch 是交易），彙總不能跟實際筆記對不上
4. 新增、修改前檢查：未壓縮 > `note_max_bytes` → 擋；`usage.bytes − 舊大小 + 新大小 > 該人上限` → 擋（回傳還能存幾則，給 UI 提示）。**刪除永遠允許**；超過上限的人（例如上限被調小）可以看、改小、刪、匯出，但不能新增或改大
5. 設定值（`note_settings`、個人例外）每個 request 最多讀一次（`React.cache`），不寫死在程式
6. 題目 id 要驗證存在（從靜態題目資料查），順便取得 `subject`；不存在回 `bad_target`
7. 輸入一律當純文字解析成第五節的格式，**渲染時不用 `dangerouslySetInnerHTML` 放使用者內容**

### 5. 刪除我的所有紀錄

- `deleteMyData`（`src/lib/actions.ts:864`）在 Supabase RPC 成功後，刪 D1：`DELETE FROM notes WHERE user_id=?`、`DELETE FROM note_usage WHERE user_id=?`、`DELETE FROM note_quota_overrides WHERE user_id=?`（同一個 batch）
- `user_id` 用 `runGuardedDeleteMyData` 已驗過的實際 id
- **不受 dev mode 開關影響**（任何人刪資料都要刪乾淨）；binding 不存在（例如本機沒設）時略過並 `console.warn`，不能讓刪除失敗
- D1 刪除失敗：回報錯誤訊息「筆記沒有刪除成功，請再按一次」（兩邊都可重複執行），不要吞掉
- 更新 [刪除我的資料](../../網站/基本運作/刪除我的資料.md)、隱私頁（`src/app/(site)/privacy/page.tsx`）加一句筆記也會刪；隱私頁的「筆記存哪、額度可能調整」聲明（規劃第十一節的聲明文字）**等開放給學生時才加**，這包先在 report 列出草稿

## 五、筆記格式與編輯器

### 1. 存檔格式（Markdown 子集）

- 段落、換行、`**粗體**`、`- ` 列點（只一層）
- 顏色：`{紅|文字}`、`{藍|文字}`、`{綠|文字}`；顏色內可以有粗體，顏色不能巢狀
- 其他符號一律當普通文字（使用者打 `#`、`<script>` 就顯示原字）
- 解析器、序列化器自己寫（`src/lib/notes/format.ts`），附單元測試：來回轉換不變、亂打的符號不會壞、`<`/`>` 不會變 HTML

### 2. 編輯器

- **所見即所得**，學生看不到 `**`、`{紅|…}` 這些符號
- 工具列：粗體、列點、顏色（預設／紅／藍／綠）；手機上工具列要能用手指按（≥ 44px，設計規範第十三節）
- 可以用輕量的編輯器套件（例：Tiptap 只開 Bold、BulletList、TextStyle＋Color 需要的 extension），但**要動態載入**：只在按「新增筆記」或「編輯」時才下載，不進題目頁的初始 JS。report 寫增加了多少 KB（gzip）
- 不用套件、自己用 contentEditable 也可以，但要處理貼上（只留純文字＋換行）、中文輸入法組字（composition）不重複字
- 貼上一律轉純文字；超過 8 KB 時字數提示變警告色、儲存鍵停用

### 3. 4 色字

- 在 `src/app/globals.css` 新增語意 token：`--color-note-red`、`--color-note-blue`、`--color-note-green`（淺色與深色模式各一組），白底與深色底對比都要 ≥ 4.5:1；可以參考現有 `incorrect-text`、`deep`、`correct-text` 的色相
- 寫進 [設計規範](../../網站/UI/設計規範.md) 顏色節，標明只給筆記用
- 匯出時轉成 `<span style="color:#…">文字</span>`（Markdown 允許行內 HTML，Obsidian、Notion、VS Code 預覽都看得到顏色），用淺色模式的色值

## 六、U1-a 題目「筆記」分頁

### 1. 分頁列

- 位置：題目作答後（`revealed` 為 true）的詳解區上方，`[詳解][筆記]` 兩個分頁，預設「詳解」；沿用 `src/components/ui/controls` 的 `Tabs`（或後醫詳解區來源分頁的樣式，以設計規範為準）
- 未作答前不顯示分頁列（不讓筆記變成偷看答案的入口）
- 「直接顯示答案」閱讀模式（`showAll`）也要有分頁
- 該題有筆記時顯示「筆記 •」（點用 accent 色），沒有不顯示
- 切換分頁不會改變題目的作答狀態、不捲動頁面
- 會出現的地方：所有用 `QuestionCard` 且會顯示詳解的頁（章節、刷題、疾病頁、知識頁題目、歷年考卷、錯題、收藏本題目）；report 列出實際有哪些頁並各附一張截圖。模擬考作答中不出現

### 2. 「筆記」分頁內容

- 這題的筆記依建立時間由舊到新列出，每則：內文、右上「…」選單（編輯、刪除）、底下小字「更新於 12/12 21:30」
- 最下面「＋新增筆記」；沒有筆記時只顯示空狀態一行「這題還沒有筆記」＋新增鈕
- 編輯中：工具列＋編輯區＋右下「取消」「儲存」（按鈕位置照設計規範第十三節）；字數提示「還能寫 N 字」接近上限才顯示
- 刪除要確認（沿用現有確認對話框元件），刪除後顯示操作結果通知「已刪除筆記」
- 儲存失敗（斷線、額度不足）：保留使用者打的字，顯示原因；額度不足時文案「筆記空間已滿，可以到收藏本匯出舊筆記後刪除」＋連結
- 用到 80% 以上時，編輯區下方顯示一行提醒（第七節的文案）

### 3. 讀取方式（避免每題都查一次）

- 新增 `NotesProvider`（client）：在 `canUseNotes` 為 true 時，**每次載入頁面最多呼叫一次** `getMyNotedQuestionIds()`（只回這個人有筆記的題目 id 集合＋額度彙總），用來顯示「筆記 •」
- 某題的筆記內文：**第一次點開「筆記」分頁時**才呼叫 `getQuestionNotes(questionId)`，同一頁面內快取；新增、修改、刪除後更新快取與 id 集合，不重新整理整頁
- `canUseNotes` 為 false 時，Provider 不發任何請求
- 可參考 `FavoritesProvider` 的做法（它也是拿一次 id 集合），但不要改到收藏的程式

## 七、U1-c 收藏本「筆記」分頁、額度、匯出

### 1. 收藏本「筆記」分頁

- `src/app/(site)/favorites/page.tsx` 的 `FavoriteTab` 加 `"notes"`（網址 `?tab=notes`），排在最後；`canUseNotes` 為 false 時這個值當成 `questions`
- 頂端：額度區塊（第 2 點）、「匯出 Markdown」按鈕
- 篩選：科目下拉（沿用收藏題目分頁的科目篩選樣式）；排序：更新時間新→舊；搜尋框（設計規範第十四節）
- 每列：題號與梯次（例「113-2 內外 第 12 題」）、科目、內文前兩行（純文字，去掉格式）、更新時間；點了展開看完整筆記，並有「看題目」連結到該題（用現有的題目連結規則，返回要回得來，見 [返回規則](../../網站/導覽/返回規則.md)）
- 一題多則時合成一列（顯示「3 則」），展開後依時間列出
- 分頁：每頁 20 題，沿用長清單規範（設計規範第十五節）／39 疾病索引用的分頁元件
- 搜尋：在伺服器端做（內文是壓縮的，不能用 SQL LIKE）——讀這個人的全部筆記、解壓縮、比對純文字，只回符合的那頁。每人最多 1 MB 壓縮資料，解壓在 Worker 裡很快；report 寫實測 300 則時的回應時間
- 空狀態：「還沒有筆記。在題目的詳解旁按「筆記」就能寫」

### 2. 額度顯示（規劃第四節「額度怎麼顯示」）

- 位置：收藏本筆記分頁頂端、設定頁新增「筆記額度」一節（`canUseNotes` 為 true 才出現）
- 只讀 `note_usage` 一列＋設定值，不掃筆記表
- 文案（數字即時算、一律無條件捨去）：
  1. 「已存 120 則筆記，用掉 35% 的空間」＋進度條（token 色；≥ 80% 提醒色、≥ 95% 警告色）
  2. 筆記 ≥ 10 則：「照你目前每則平均的長度，大約還能再存 **220 則**」
  3. 筆記 < 10 則：「短筆記大約還能存 **900 則**」（短筆記典型大小 0.5 KB 壓縮前，用實際壓縮率換算；U2 開放後再加 AI 回答那一句）
  4. 超過上限：「筆記空間已滿：可以看、匯出、刪除，暫時不能新增」
- 規劃第 4 點「還能幫幾題寫筆記」的另一種文案：**兩種都做在 `/dev/notes` 預覽頁**，截圖給使用者選，正式頁先用第 2 種

### 3. 匯出 Markdown

- 按鈕在收藏本筆記分頁頂端；匯出**全部**筆記（不受目前篩選影響），下載 `多保命筆記-YYYYMMDD.md`
- 內容：依科目分組 → 依題目（題號、梯次、題目前 40 字、站內連結完整網址）→ 各則筆記（建立／更新時間、內文 Markdown，顏色轉 span）
- 伺服器組好字串回傳，前端用 Blob 下載；超過上限唯讀的人也能匯出

## 八、`/dev/notes` 預覽頁

- 比照 `/dev/quiz`：只在 `next dev` 存在（`NODE_ENV !== "development"` → 404），**用假資料**、不連 D1、不需要登入
- 用 query 切狀態：`?state=empty|some|editing|full|guest|quota-a|quota-b`，分別顯示：無筆記、有 3 則（含三色＋粗體＋列點）、編輯中、額度已滿、未登入提示、額度文案兩種
- 給截圖驗收用；真實寫入流程由使用者在 dev mode 登入後測

## 九、3,000 人用量

假設開放後 3,000 人、每人每天開 30 題詳解、寫 5 則筆記、開收藏本筆記分頁 2 次（偏高估）

| 動作 | 次數／天 | D1 | Supabase |
|---|---|---|---|
| 頁面載入拿 id 集合＋額度 | 每人約 20 次頁面 → 60,000 | 每次讀約 1–300 列 | `auth.getUser` 1 次 |
| 點開筆記分頁 | 每人約 10 次 → 30,000 | 每次讀該題 1–5 列 | `auth.getUser` 1 次 |
| 新增／修改／刪除 | 每人 5 次 → 15,000 | batch 寫 2 列＋讀設定 | `auth.getUser` 1 次 |
| 收藏本筆記分頁、搜尋、匯出 | 每人 2 次 → 6,000 | 每次最多讀全部（約 300 列） | `auth.getUser` 1 次 |

- D1：每天約 2,000 萬列讀取以內、3 萬列寫入；Workers Paid 含每月 250 億列讀、5,000 萬列寫，遠低於上限
- 容量：每人上限 1 MB → 3,000 人最多 3 GB，在 Paid 方案 5 GB 內（單一 D1 上限 10 GB）
- **Supabase 資料庫查詢 0 新增**（只有 `auth.getUser`）；`node scripts/supabase-usage-audit.mjs --strict` 要 0 新增
- report 要用實際程式重算這張表（以程式真正發出的查詢為準）

## 十、分包與熱點檔

| 包 | 分支 | 內容 | 熱點檔 |
|---|---|---|---|
| U1-0 | `astra-u1-0`（從 main） | 第三、四、五節的格式與解析器、`/dev/notes` 骨架 | `wrangler.jsonc`、`next.config.ts`、`src/lib/public-data.ts`、`src/lib/actions.ts`（只動 deleteMyData）、`src/app/globals.css` |
| U1-a | `astra-u1-a`（從 U1-0） | 第六節 | `src/components/quiz/QuestionCard.tsx`、新 `src/components/notes/` |
| U1-c | `astra-u1-c`（從 U1-a） | 第七節、設定頁額度 | `src/app/(site)/favorites/page.tsx`、`src/app/(site)/settings/page.tsx` |

- worktree：`../rnhighpass-quiz-d`、port 3200（agent-workflow 第二節；用完不要刪，等 Opus 合併後再移除）
- 開工前 `git status --short` 要空；`QuestionCard.tsx` 這段期間只分給這條線
- **8 GB Mac：一次只開一個 dev server；不跑 build、不 deploy**

## 十一、驗收

每包各自寫 `docs/specs/reports/report-<包>.md`，整批寫 `report-batch-u1.md`（agent-workflow 第四節格式）

### 共通

1. `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、`node scripts/docs-sync-check.mjs` 全過（舊 warning 除外）
2. `format.ts` 單元測試通過（指令與輸出寫進 report）
3. 截圖用 `scripts/shot.mjs --out docs/specs/reports`，**每張都要 1440 與 390 兩種寬度**；第六、七節的畫面淺色、深色各一組

### U1-0

1. 本機 D1：migration 套用成功；用一支小腳本或 dev route 走一次 新增 → 讀 → 改 → 刪，`note_usage` 每一步都對得上（貼輸出）
2. 換一個假 user_id 讀不到、改不到、刪不到別人的筆記（貼輸出）
3. 超過 8 KB、超過額度、題目 id 不存在都被擋（貼輸出）
4. `canUseNotes` 為 false 時 action 回 `not_allowed`、沒有任何 D1 查詢
5. dev 的首頁、章節頁、知識頁、搜尋照常（第四節第 2 點，截圖）
6. `deleteMyData` 會刪 D1 三張表的該人資料；binding 不存在時不報錯

### U1-a

1. `/dev/notes` 各狀態截圖
2. 實際頁面（dev mode 開、本機登入 admin 帳號；若無法登入，用 `/dev/quiz` 加假資料模式，report 說明）：答題前沒分頁列、答題後有、切換、新增三色＋粗體＋列點的筆記、編輯、刪除、「筆記 •」出現與消失
3. 中文輸入法打字不重複、貼上網頁內容只剩純文字（report 文字說明＋截圖）
4. dev mode 關掉時題目頁和現在完全一樣（截圖對照）
5. 題目頁初始 JS 沒有變大超過 5 KB（gzip）；編輯器套件只在打開編輯時載入（Network 截圖或 build 分析）

### U1-c

1. 收藏本筆記分頁：有資料、空、搜尋有結果、搜尋無結果、科目篩選、分頁
2. 額度區塊四種文案（`/dev/notes?state=quota-a|quota-b|full` 與實際頁各一）
3. 匯出的 `.md` 檔附在 report 資料夾，用 VS Code 預覽截圖看得到顏色
4. 設定頁「筆記額度」一節

### 文件

- 新增說明頁 `docs/網站/收藏/個人筆記.md`（照 docs/網站/README.md 的格式，含「支援的頁面」表與 3,000 人用量）；更新 [收藏本](../../網站/收藏/收藏本.md)、[刪除我的資料](../../網站/基本運作/刪除我的資料.md)、[額度與容量](../../網站/基本運作/額度與容量.md)、[架構](../../網站/基本運作/架構.md)（多了 D1 notes）、[跟帳號走的資料](../../網站/同步/跟帳號走的資料.md)、設計規範顏色節
- checklist（[checklist](../../specs/checklist.md)）寫狀態行，不打勾

## 十二、要停下來回報的情況

1. 第四節第 2 點：dev 綁定和現有 dev 行為無法兼顧
2. 需要改 Supabase（migration、RLS、RPC）——這包不應該需要
3. 編輯器套件動態載入後題目頁初始 JS 仍明顯變大
4. `QuestionCard.tsx` 的分頁改動會影響作答流程（例如作答事件、離開並記錄）——作答流程改什麼要先問使用者

## 十三、Opus 部署前要做的（不是 Astra 的事）

1. 使用者已同意（12-12）：`npx wrangler d1 create rnhighpass-notes` → 把 `database_id` 填進 `wrangler.jsonc`
2. `npx wrangler d1 migrations apply rnhighpass-notes --remote`
3. 確認 `env.exam` 沒有 `NOTES_DB`（模擬考站不需要）
4. 部署 → 使用者在 dev mode 實測；硬碟要 ≥ 10 GB（12-12 只剩約 3.5 GB，部署前要清）
