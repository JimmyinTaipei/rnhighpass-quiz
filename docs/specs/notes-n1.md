# N-1 筆記第一輪調整＋贊助連結

> 建立：2026-12-12 Opus；使用者 12-12 實測 U1 前提出
> 上層：[personal-notes-u1](personal-notes-u1.md)（第五節格式、第七節收藏本），這份改寫其中的格式規則；衝突時以這份為準
> 製作：Codex（GPT-6.3 Astra high）；審查：Opus（有資料格式變更，非製作者審）
> 公開：筆記仍只在 dev mode；贊助頁是公開頁，改完就對所有人生效

## 一、要做的四件事

| # | 內容 | 使用者原話 |
|---|---|---|
| 1 | 筆記支援 Markdown 輸入 | 「支援 Markdown 輸入」 |
| 2 | 筆記字的顏色可以自己改，可以輸入 hex | 「要可以自己改顏色，可以用 hex code 改」 |
| 3 | 收藏本筆記分頁每列標題改成好讀的格式 | 同意改成「113-2 內外 第 12 題」 |
| 4 | 贊助頁接上綠界連結 | 「綠界就是之前多保命網頁的那個贊助的連結」 |

## 二、Markdown

### 1. 支援的語法（存檔格式改成標準 Markdown 子集）

| 語法 | 顯示 |
|---|---|
| `# `、`## `、`### ` | 三級標題（字級用 token，比內文大一級、二級、粗體即可，不要太大） |
| `**粗體**`、`*斜體*` | 粗體、斜體 |
| `- ` 或 `* ` | 項目列點 |
| `1. ` | 編號列點 |
| 行首縮排 2 或 4 格 | 第二層列點（最多兩層） |
| `> ` | 引用（左邊一條線，用 token 色） |
| `{#RRGGBB\|文字}` | 自訂顏色（第三節） |
| 其他（表格、連結、圖片、程式碼、HTML） | 一律照原字顯示，不渲染 |

- **舊格式相容**：`{紅|…}`、`{藍|…}`、`{綠|…}` 仍要能讀（dev mode 已有的筆記），存檔時一律改寫成新格式
- 解析與序列化仍放 `src/lib/notes/format.ts`，補單元測試：每種語法來回轉換不變、舊格式讀得到、`<script>`、`[x](javascript:...)` 只會變普通文字

### 2. 輸入方式（三種都要）

1. **邊打邊轉**：在編輯器裡打 `## `、`- `、`1. `、`> ` 會自動變成標題、列點、引用；打 `**字**`、`*字*` 收尾時變粗體、斜體（ProseMirror input rules）
2. **貼上 Markdown**：貼上的純文字如果像 Markdown（有上表的語法），轉成格式；不像就照純文字貼。這是為了之後 U2 從 AI 複製回答進來
3. **Markdown 原文模式**：工具列加一個切換鈕「Aa／MD」，切到原文模式時變成一般文字框、看得到符號，可以直接改；切回來重新解析。字數上限與額度照舊

- 工具列多加：標題（下拉三級）、斜體、編號列點、引用；手機上放不下的收進「更多」
- 編輯器套件仍然只在編輯時動態載入；report 寫增加多少 KB（gzip）

## 三、自訂顏色

1. 顏色選單：預設、紅、藍、綠（維持 token）＋「**自訂…**」
2. 自訂：色盤（`<input type="color">`）＋ hex 輸入框，接受 `#RGB`、`#RRGGBB`（大小寫都可），不合法時輸入框顯示錯誤、不套用
3. 「最近用過」的自訂色最多 6 個，存在這台裝置（localStorage，屬於裝置偏好，登出不用清），點了直接套用
4. 存檔：預設三色存 `{紅|…}` 這類名稱（讓深色模式照 token 自動換）；自訂色存 `{#RRGGBB|…}`
5. **深色模式**：自訂色在深色背景上對比 < 4.5:1 時，**顯示時**自動調亮（OKLCH 提高明度直到 4.5:1），存的值不變；淺色模式同理，太淺就調暗。要有單元測試：#000000、#FFFF00、#1A73E8 在兩種模式各算一次
6. 匯出 Markdown：照存的 hex 輸出 `<span style="color:#…">`（不做對比調整）

## 四、收藏本筆記分頁的標題

- 每列標題由「105-1-基醫-1」改成「**113-2 內外 第 12 題**」：年度＋梯次、科目簡稱、題號
- 資料從靜態題目資料取（`staticSource`，不查 Supabase）；找不到時退回原本的 id
- 匯出 Markdown 的題目標題也用同一個格式

## 五、贊助頁綠界連結

舊網站（`/Users/jimmy/Projects/多保命/assets/data/links.json` 的 `sponsor`）是**每個金額各一條連結**：

| 金額 | 連結 |
|---|---|
| 100 | https://p.ecpay.com.tw/DBBBECA |
| 300 | https://p.ecpay.com.tw/D94E00C |
| 500 | https://p.ecpay.com.tw/254F3C5 |
| 1000 | https://p.ecpay.com.tw/6AD0710 |
| 自訂 | https://p.ecpay.com.tw/95CE59D |

- `src/lib/support.ts` 的單一 `SUPPORT_URL` 改成「金額 → 連結」對照；選了金額按按鈕就開對應連結（新分頁，`rel="noopener"`）
- 拿掉「贊助連結申請中」與按鈕停用狀態；選「自訂」時顯示「將前往綠界頁面，請於該頁自行輸入金額」（舊網站的文案）
- 更新 [贊助頁說明](../網站/管理/贊助頁.md) 中提到「申請中」的地方

## 六、不做

- U2（AI 問答）、知識頁段落筆記
- 其他 Markdown 語法（表格、連結、圖片、程式碼）
- 筆記的資料表結構不變；不需要 D1 migration

## 七、3,000 人用量

- 筆記：只改顯示與存檔格式，讀寫次數不變（見 personal-notes-u1 第九節）；Markdown 符號讓每則多幾個位元組，壓縮後影響可忽略
- 顏色「最近用過」只在本機
- 贊助頁：0 次資料庫讀寫，只是站外連結
- `supabase-usage-audit --strict` 0 新增

## 八、分支與熱點檔

| 包 | 分支 | 熱點檔 |
|---|---|---|
| N-1a Markdown＋自訂色 | `codex-n1a`（從 main） | `src/lib/notes/format.ts`、`src/components/notes/Editor.tsx`、`NoteBody.tsx`、`src/lib/notes/export.ts` |
| N-1b 收藏本標題＋贊助連結 | `codex-n1b`（從 codex-n1a） | `src/components/notes/NotesBook.tsx`、`src/lib/notes/collection.ts`、`src/lib/support.ts`、`src/app/(site)/support/` |

## 九、驗收

1. `pnpm lint`、`npx tsc --noEmit`、`node scripts/check-ui.mjs`、`node scripts/supabase-usage-audit.mjs --strict`、`node scripts/docs-sync-check.mjs`、筆記格式測試全過
2. 截圖（`scripts/shot.mjs --out docs/specs/reports`，1440＋390；筆記畫面淺色、深色各一）：
   1. `/dev/notes` 一則含三級標題、粗體、斜體、兩層列點、編號、引用、預設三色、兩個自訂色的筆記
   2. 編輯器：工具列、自訂色選單（色盤＋hex＋最近用過）、hex 打錯的提示、原文模式
   3. 深色模式下 #000000 自訂色的筆記（看得到字）
   4. 收藏本筆記分頁的新標題
   5. 贊助頁選 300 與選自訂的畫面
3. 匯出的 `.md` 用 VS Code 預覽截圖
4. 贊助頁 5 個金額各自開到正確的綠界網址（列出實際 href）
5. 說明頁同步更新：[個人筆記](../網站/收藏/個人筆記.md)、設計規範（筆記色）、贊助頁說明
